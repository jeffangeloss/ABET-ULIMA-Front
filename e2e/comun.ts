import { expect, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import { inflateRawSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { archivoDeCorreo, fragmentoDelArchivo } from "./humo_activacion_local";
import { celdasDeLaHoja, nombresDeHojas, type CeldaTipada } from "./lectura_del_libro";

// Ayudas comunes de las pruebas de humo (e2e/humo.spec.ts, e2e/humo_csv.spec.ts y e2e/humo_quimica.spec.ts). Las
// contraseñas se leen del archivo temporal de ABET_CLAVES_ARCHIVO (líneas "correo clave") que imprimen api_local.sh del
// Back o herramientas_neon/asignar_claves.py; nunca se escriben en el repositorio ni en las capturas. Datos inventados.
const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const ARCHIVO_CLAVES = process.env.ABET_CLAVES_ARCHIVO ?? "";
const CAPTURAS = process.env.DIR_CAPTURAS ?? "";
// Contra una vista previa de Vercel, URL_FRONT empieza con https (T075 y T076 de la spec 003).
export const VISTA_PREVIA = (process.env.URL_FRONT ?? "").startsWith("https://");
// La clave de omisión de la protección de Vercel va solo en las peticiones del navegador, por context.route, que el
// registro de llamadas de page.request no muestra. Su respuesta deja la cookie de omisión, que también usa page.request.
const OMISION = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";

/**
 * Ruta de un export inventado del Back: la de la variable de entorno o la de tests/datos_inventados/ de ABET-ULIMA-Back.
 * Esa carpeta es hermana del Front (../../ABET-ULIMA-Back desde e2e/) o, desde una copia en wt/<copia>/, la que está dos
 * niveles arriba de la copia (../../../ABET-ULIMA-Back desde e2e/). Si ninguna existe, queda la antigua ../../back/.
 */
export function exportInventado(variable: string, nombre: string): string {
  const candidatas = ["../../ABET-ULIMA-Back", "../../../ABET-ULIMA-Back", "../../back"].map((c) =>
    path.resolve(AQUI, c, "tests/datos_inventados"),
  );
  return process.env[variable] ?? path.join(candidatas.find((c) => existsSync(c)) ?? candidatas[2], nombre);
}

/** Si el archivo de contraseñas trae la del correo (api_local.sh no se la asigna a todos los usuarios de prueba). */
export function hayClave(correo: string): boolean {
  return ARCHIVO_CLAVES !== "" && readFileSync(ARCHIVO_CLAVES, "utf8").split("\n").some((l) => l.startsWith(`${correo} `));
}

export function clave(correo: string): string {
  const linea = readFileSync(ARCHIVO_CLAVES, "utf8")
    .split("\n")
    .find((l) => l.startsWith(`${correo} `));
  if (!linea) throw new Error(`Sin contraseña para el usuario de prueba ${correo}`);
  return linea.slice(correo.length + 1).trim();
}

export async function capturar(page: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await page.screenshot({ path: path.join(CAPTURAS, nombre), fullPage: true });
}

/**
 * Espera la pantalla de llegada de un ingreso.
 */
async function esperarLlegada(page: Page, llegada: string | RegExp) {
  // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353 y AD-491): toda cuenta COORDINADOR llega a P13 «Mi siguiente paso». Si el humo pide
  // P7 o P2 como llegada, se espera P13 y la pantalla pedida se abre desde el menú, con el rótulo que la cuenta tenga.
  const pide = (texto: string) => (typeof llegada === "string" ? llegada === texto : llegada.test(texto));
  if (!pide("Mi siguiente paso")) {
    await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
    const menu = page.getByRole("navigation", { name: "Menú principal" });
    for (const rotulo of ["Avance del registro del curso", "Avance del registro", "Secciones del curso", "Secciones de la carrera"].filter(pide)) {
      const boton = menu.getByRole("button", { name: rotulo, exact: true });
      if ((await boton.count()) > 0) {
        await boton.click();
        break;
      }
    }
  }
  await expect(page.getByRole("heading", { level: 1, name: llegada })).toBeVisible();
}

/**
 * P1. Ingresa con la contraseña del archivo de claves y espera la pantalla de llegada, P13 «Mi siguiente paso» por omisión.
 * Spec 008 (T053). La coordinación del curso llega a P7 o, sin la etapa B, a P2 «Secciones del curso».
 * Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada por omisión pasa de P2 «Mis secciones» a P13 «Mi siguiente paso»
 * (FR-291); quien necesite P2 la abre después con `irAMisSecciones`, y la coordinación que no dicta sigue pasando su llegada.
 */
export async function ingresar(page: Page, correo: string, llegada: string | RegExp = "Mi siguiente paso") {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Ingreso" })).toBeVisible();
  if (correo.startsWith("docente410")) await capturar(page, "P1_ingreso.png");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill(clave(correo));
  await page.getByRole("button", { name: "Ingresar" }).click();
  await esperarLlegada(page, llegada);
}

/**
 * Cambio del 2026-12-19 (spec 025, entrega 2, FR-353 y AD-491). Abre P7 «Avance del registro» (o «del curso») desde el menú, para los
 * humos que ya están dentro de la aplicación y esperan P7 después de la llegada, que es P13.
 */
export async function irAlAvance(page: Page) {
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Avance del registro/ }).click();
  await expect(page.getByRole("main").getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
}

/**
 * Spec 025 (T702). Abre P2 «Mis secciones» desde el menú, para los humos que parten de la lista de secciones del profesor
 * y ya no la encuentran al llegar, porque la llegada es P13 «Mi siguiente paso».
 */
export async function irAMisSecciones(page: Page) {
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Mis secciones", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeVisible();
}

/**
 * Spec 023 (T464). Entra con una cuenta inventada de profesor y abre P3, «Subir export», desde la tarjeta de su sección
 * en P2. Solo acepta cuentas de example.invalid, porque los humos que la usan escriben una carga.
 */
export async function abrirSubirExport(page: Page, correo: string, seccion: string, periodo: string) {
  expect(correo.toLowerCase().endsWith("@example.invalid"), "La cuenta debe ser de example.invalid").toBe(true);
  await ingresar(page, correo);
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13, así que la tarjeta de la sección se busca en P2.
  await irAMisSecciones(page);
  const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: `sección ${seccion}, ${periodo}` });
  await expect(tarjeta).toHaveCount(1);
  await tarjeta.getByRole("button", { name: "Subir export" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
}

/**
 * Spec 008 (T053). Cabeceras de omisión para un contexto de peticiones sin navegador (request.newContext), que
 * context.route no alcanza. Vacías fuera de una vista previa o sin la clave.
 */
export function cabecerasDeOmision(): Record<string, string> {
  return VISTA_PREVIA && OMISION ? { "x-vercel-protection-bypass": OMISION, "x-vercel-set-bypass-cookie": "true" } : {};
}

/** Agrega la clave de omisión a las peticiones del navegador hacia la vista previa, si la hay. */
export async function omitirProteccion(context: BrowserContext) {
  if (!VISTA_PREVIA || !OMISION) return;
  const origen = new URL(process.env.URL_FRONT ?? "").origin;
  await context.route(`${origen}/**`, (ruta) =>
    ruta.continue({
      headers: { ...ruta.request().headers(), "x-vercel-protection-bypass": OMISION, "x-vercel-set-bypass-cookie": "true" },
    }),
  );
}

// Spec 004 (T043). Lectura mínima de celdas del R-17 descargado, sin una dependencia nueva, para comparar P6 con el libro.

function partesDelZip(datos: Buffer): Map<string, Buffer> {
  let fin = datos.length - 22;
  while (fin >= 0 && datos.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("El R-17 descargado no es un zip");
  const partes = new Map<string, Buffer>();
  let p = datos.readUInt32LE(fin + 16);
  for (let i = 0; i < datos.readUInt16LE(fin + 10); i++) {
    if (datos.readUInt32LE(p) !== 0x02014b50) throw new Error("El directorio del zip del R-17 está dañado");
    const metodo = datos.readUInt16LE(p + 10);
    const comprimido = datos.readUInt32LE(p + 20);
    const [largoNombre, largoExtra, largoComentario] = [28, 30, 32].map((d) => datos.readUInt16LE(p + d));
    const local = datos.readUInt32LE(p + 42);
    const nombre = datos.subarray(p + 46, p + 46 + largoNombre).toString("utf8");
    const inicio = local + 30 + datos.readUInt16LE(local + 26) + datos.readUInt16LE(local + 28);
    const crudo = datos.subarray(inicio, inicio + comprimido);
    partes.set(nombre, metodo === 8 ? inflateRawSync(crudo) : crudo);
    p += 46 + largoNombre + largoExtra + largoComentario;
  }
  return partes;
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function textoXml(xml: string): string {
  const unido = [...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join("");
  return unido.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTIDADES[e]);
}

function atributo(etiqueta: string, nombre: string): string | undefined {
  return new RegExp(`\\s${nombre}="([^"]*)"`).exec(etiqueta)?.[1];
}

/** Valor de texto de cada celda pedida de una hoja del libro, con las cadenas compartidas resueltas. */
export function celdasDelLibro(datos: Buffer, hoja: string, celdas: string[]): Record<string, string | null> {
  const partes = partesDelZip(datos);
  const leer = (nombre: string) => partes.get(nombre)?.toString("utf8") ?? "";
  const etiqueta = [...leer("xl/workbook.xml").matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((e) => atributo(e, "name") === hoja);
  if (!etiqueta) throw new Error(`El R-17 no tiene la hoja ${hoja}`);
  const id = atributo(etiqueta, "r:id");
  const relacion = [...leer("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)]
    .map((m) => m[0])
    .find((e) => atributo(e, "Id") === id);
  const destino = (atributo(relacion ?? "", "Target") ?? "").replace(/^\/?(xl\/)?/, "");
  const compartidas = [...leer("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textoXml(m[1]));
  const xml = leer(`xl/${destino}`);
  const valores: Record<string, string | null> = {};
  for (const celda of celdas) {
    const c = new RegExp(`<c\\b[^>]*\\sr="${celda}"[^>]*?(?:/>|>([\\s\\S]*?)</c>)`).exec(xml);
    const tipo = c ? atributo(c[0], "t") : undefined;
    const v = c?.[1] ? /<v>([^<]*)<\/v>/.exec(c[1])?.[1] : undefined;
    valores[celda] = !c || (v === undefined && tipo !== "inlineStr") ? null
      : tipo === "s" ? compartidas[Number(v)]
      : tipo === "inlineStr" ? textoXml(c[1] ?? "")
      : v ?? null;
  }
  return valores;
}

/**
 * Spec 008 (T053). Cada celda con valor de una hoja del libro, por su referencia, para comparar dos R-17 celda por celda.
 */
export function todasLasCeldas(datos: Buffer, hoja: string): Record<string, string | null> {
  const partes = partesDelZip(datos);
  const leer = (nombre: string) => partes.get(nombre)?.toString("utf8") ?? "";
  const etiqueta = [...leer("xl/workbook.xml").matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((e) => atributo(e, "name") === hoja);
  const id = atributo(etiqueta ?? "", "r:id");
  const relacion = [...leer("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)]
    .map((m) => m[0])
    .find((e) => atributo(e, "Id") === id);
  const destino = (atributo(relacion ?? "", "Target") ?? "").replace(/^\/?(xl\/)?/, "");
  const referencias = [...leer(`xl/${destino}`).matchAll(/<c\b[^>]*\sr="([A-Z]+[0-9]+)"/g)].map((m) => m[1]);
  return celdasDelLibro(datos, hoja, referencias);
}

// Spec 022, T356. La lectura tipada del R-18 oficial vive en e2e/lectura_del_libro.ts, sin Node ni Playwright, para que Vitest la pruebe.
// Estas dos funciones solo le dan las partes del zip ya leídas, y la guarda de localhost sigue importándose de aquí.
export { exportsFaltantes, guardaDeLocalhost } from "./guarda_de_localhost";
export { celdaEnLaFilaDe, celdaExpone, fechaDeCelda, filasDonde, type CeldaTipada } from "./lectura_del_libro";

function textosDelZip(datos: Buffer): Map<string, string> {
  return new Map([...partesDelZip(datos)].map(([nombre, parte]) => [nombre, parte.toString("utf8")]));
}

/** Los nombres de las hojas del libro, en el orden en que el libro las lista. */
export function hojasDelLibro(datos: Buffer): string[] {
  return nombresDeHojas(textosDelZip(datos));
}

/** Cada celda con valor de una hoja, con su tipo (texto o número) y su formato de número. */
export function celdasTipadas(datos: Buffer, hoja: string): Record<string, CeldaTipada> {
  return celdasDeLaHoja(textosDelZip(datos), hoja);
}

/**
 * Spec 022, T356. Qué control tiene el foco, si lo trae por el teclado (`:focus-visible`) y si dibuja el anillo de foco, que es un contorno
 * de al menos 2 px (MASTER.md, «Anillo de foco»). Null si el foco está en el documento.
 */
export async function controlEnfocado(page: Page): Promise<{ control: string; focoVisible: boolean; anillo: boolean } | null> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el === null || el === document.body) return null;
    const estilo = getComputedStyle(el);
    const rotulo = el.getAttribute("aria-label") ?? el.id ?? "";
    return {
      control: `${el.tagName.toLowerCase()}${rotulo === "" ? "" : `: ${rotulo}`}`,
      focoVisible: el.matches(":focus-visible"),
      anillo: estilo.outlineStyle !== "none" && Number.parseFloat(estilo.outlineWidth) >= 2,
    };
  });
}

/** Spec 022, T356. Pone el foco al comienzo del documento, como al llegar con el teclado, y pulsa Tab hasta que el foco cae en el control. */
export async function tabularHasta(page: Page, control: Locator, maximo = 40): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  // El clic en (1, 1) cae sobre la franja del borde de la página y mueve allí el punto de partida del Tab.
  await page.mouse.click(1, 1);
  for (let i = 0; i < maximo; i++) {
    await page.keyboard.press("Tab");
    if (await control.evaluate((el) => el === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Con ${maximo} pulsaciones de Tab el foco no llegó al control.`);
}

/** Spec 022, T356. El ancho desplazable de la página y su ancho visible: el primero no debe superar al segundo. */
export async function anchoDeLaPagina(page: Page): Promise<{ scrollWidth: number; clientWidth: number }> {
  return page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
}

/** «81,8 %», como escribe P6 el porcentaje de un decimal. */
export function porcentajeDeP6(valor: number): string {
  return `${valor.toFixed(1).replace(".", ",")} %`;
}

export async function elegirPi(analisis: Locator, pi: string) {
  const lista = analisis.getByRole("tablist");
  if (await lista.count() > 0) {
    const pestaña = lista.getByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
    await pestaña.click();
    await expect(pestaña).toHaveAttribute("aria-selected", "true");
  }
  const panel = analisis.locator(`[data-pi="${pi}"]`);
  await expect(panel).toBeVisible();
  return panel;
}

export async function comprobarPestañasCompletas(analisis: Locator) {
  const pestañas = analisis.getByRole("tab");
  const sinDato = analisis.getByRole("tab", { name: / Sin dato$/ });
  const completas = analisis.getByRole("tab", { name: / Completo$/ });
  await expect(completas.or(sinDato)).toHaveCount(await pestañas.count());
}

/**
 * Spec 017, T054. Marca una categoría en la causa («Alumnos») y otra en la acción («Metodología») de cada PI con registro de
 * la región «Análisis por indicador», porque con las casillas de la 017 «Guardar declaración» las exige y, con
 * EXIGIR_CLASIFICACION igual a 1, la ruta 16 también. Con un Back anterior a la 017 P4 no pinta casillas y no hace nada.
 * Se llama antes de escribir los textos, para que el guardado del último campo lleve las categorías.
 */
export async function clasificarTodo(analisis: Locator) {
  // La región se pinta cuando la ruta 14 responde, así que se espera a ella y a sus bloques antes de contar los grupos.
  await expect(analisis).toBeVisible();
  const bloques = analisis.locator("[data-pi]");
  await expect(bloques.first(), "bloques de PI en «Análisis por indicador»").toBeAttached();
  const n = await bloques.count();
  for (let i = 0; i < n; i++) {
    const bloque = await elegirPi(analisis, (await bloques.nth(i).getAttribute("data-pi"))!);
    const causa = bloque.getByRole("group", { name: /^Categorías de la causa de / });
    if ((await causa.count()) === 0) continue;
    await causa.getByRole("checkbox", { name: "Alumnos", exact: true }).check();
    const accion = bloque.getByRole("group", { name: /^Categorías de la acción de / });
    await accion.getByRole("checkbox", { name: "Metodología", exact: true }).check();
    await expect(causa.getByRole("checkbox", { checked: true }).first()).toBeChecked();
    await expect(accion.getByRole("checkbox", { checked: true }).first()).toBeChecked();
  }
}

/**
 * Spec 005, J-32. P4 ofrece «Descargar R-17» solo con la declaración del profesor (causa y acción por PI). Si la carga
 * ya tiene declaración vigente, el enlace ya está y no se declara de nuevo; si no, se clasifican y se llenan los PI con textos
 * inventados (spec 017, T054).
 */
export async function declararSiHaceFalta(page: Page) {
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  // Cambio del 2026-12-17. Desde la spec 024 (US-319) una carga de dos SO o más ofrece «Descargar el R-17 del SO N» por SO, y este
  // humo ya fallaba en develop con la carga de los SO 4 y 5 de p4_pestanas.spec.ts. Basta el primer enlace del R-17.
  const enlace = page.getByRole("link", { name: /^Descargar (el )?R-17/ }).first();
  const boton = page.getByRole("button", { name: "Descargar R-17" });
  await expect(enlace.or(boton)).toBeVisible();
  if (await enlace.isVisible()) return;
  const bloques = analisis.locator("[data-pi]");
  const n = await bloques.count();
  expect(n, "bloques de PI en «Análisis por indicador»").toBeGreaterThan(0);
  await clasificarTodo(analisis);
  for (let i = 0; i < n; i++) {
    const pi = (await bloques.nth(i).getAttribute("data-pi"))!;
    const bloque = await elegirPi(analisis, pi);
    const campos = bloque.getByRole("textbox");
    if (await campos.count() === 0) continue;
    await campos.nth(0).fill(`Causa inventada del PI ${pi} para la prueba de humo.`);
    await campos.nth(1).fill(`Acción inventada del PI ${pi} para la prueba de humo.`);
  }
  await comprobarPestañasCompletas(analisis);
  await analisis.getByRole("button", { name: "Guardar declaración" }).click();
  await expect(analisis.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
  await expect(enlace).toBeVisible();
}

/**
 * Spec 017, T056, y spec 022 (la hoja «Síntesis por PI» pasó a «Resumen por categorías», que conserva el cuadro de conteos). Conteos del bloque de un PI, buscados por rótulos y sin direcciones fijas. La fila
 * cuya columna A es «Conteo por categoría del PI <pi>» trae en la misma fila las cabeceras de las columnas, y las cuatro
 * filas de debajo (A «Oportunidad de mejora · Causas», «… · Acciones», «Buena práctica · Causas» y «… · Acciones») traen los
 * conteos. Devuelve fila de conteo -> cabecera -> valor.
 */
export function conteosDeSintesis(celdas: Record<string, string | null>, pi: string): Record<string, Record<string, string | null>> {
  const referencias = Object.keys(celdas);
  const filaDe = (r: string) => Number(/\d+$/.exec(r)?.[0]);
  const columnaDe = (r: string) => r.replace(/\d+$/, "");
  const titulo = referencias.find((r) => columnaDe(r) === "A" && celdas[r] === `Conteo por categoría del PI ${pi}`);
  if (!titulo) throw new Error(`«Resumen por categorías» no tiene la fila «Conteo por categoría del PI ${pi}»`);
  const fila = filaDe(titulo);
  const cabeceras = referencias.filter((r) => filaDe(r) === fila && columnaDe(r) !== "A" && celdas[r]);
  const rotulos = ["Oportunidad de mejora · Causas", "Oportunidad de mejora · Acciones", "Buena práctica · Causas", "Buena práctica · Acciones"];
  const resultado: Record<string, Record<string, string | null>> = {};
  for (const rotulo of rotulos) {
    const celda = referencias.find((r) => columnaDe(r) === "A" && filaDe(r) > fila && filaDe(r) <= fila + rotulos.length && celdas[r] === rotulo);
    if (!celda) throw new Error(`«Resumen por categorías» no tiene la fila «${rotulo}» bajo el conteo del PI ${pi}`);
    resultado[rotulo] = Object.fromEntries(cabeceras.map((c) => [celdas[c] as string, celdas[`${columnaDe(c)}${filaDe(celda)}`] ?? null]));
  }
  return resultado;
}

// Spec 018, T055 y US-174. Ayudas del humo de la activación (e2e/humo_activacion.spec.ts). Las contraseñas de abajo son
// valores de prueba inventados y solo viven en la base desechable de scripts/api_local.sh del Back.

/** Carpeta del Back que trae db/herramientas/generar_enlaces.py: BACK_DIR o la carpeta hermana ABET-ULIMA-Back. */
function carpetaDelBack(): string {
  const candidatas = ["../../ABET-ULIMA-Back", "../../../ABET-ULIMA-Back"].map((c) => path.resolve(AQUI, c));
  return process.env.BACK_DIR ?? candidatas.find((c) => existsSync(path.join(c, "db/herramientas"))) ?? candidatas[1];
}

/**
 * Python del entorno que uv arma en el Back (.venv), por su ruta absoluta, para no buscar el programa en el PATH (regla
 * S4036 de SonarCloud). generar_enlaces.py usa solo la biblioteca estándar, y api_local.sh, que el humo necesita arriba,
 * ya dejó ese entorno armado.
 */
function pythonDelBack(carpeta: string): string {
  const python = path.resolve(carpeta, ".venv", "bin", "python");
  if (!existsSync(python)) {
    throw new Error(`Falta ${python}. Arranque antes scripts/api_local.sh en el Back, que arma su entorno con uv.`);
  }
  return python;
}

/** Todos los .txt bajo la carpeta de salida de generar_enlaces.py, con su texto. */
function archivosDeLaCorrida(carpeta: string): { ruta: string; texto: string }[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = path.join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return archivosDeLaCorrida(ruta);
    return nombre.endsWith(".txt") ? [{ ruta, texto: readFileSync(ruta, "utf8") }] : [];
  });
}

/**
 * Corre «generar_enlaces.py --local --aplicar --incluir-con-clave --salida <carpeta temporal>» contra la base desechable de
 * api_local.sh y devuelve el fragmento «#/activar/<token>» de cada correo. La bandera deja pasar también a las cuentas que
 * api_local.sh ya dejó con contraseña. Cada corrida anula los enlaces pendientes de esas cuentas. La carpeta temporal queda
 * fuera de git y se borra al terminar, y ni la salida ni los errores del humo repiten un token ni una dirección.
 */
export function generarEnlaces(correos: string[]): Record<string, string> {
  const back = carpetaDelBack();
  const python = pythonDelBack(back);
  const salida = mkdtempSync(path.join(os.tmpdir(), "enlaces_humo_"));
  try {
    execFileSync(
      python,
      ["-I", "db/herramientas/generar_enlaces.py", "--local", "--correos", correos.join(","), "--incluir-con-clave", "--aplicar", "--salida", salida],
      { cwd: back, env: process.env, stdio: ["ignore", "ignore", "pipe"] },
    );
    const archivos = archivosDeLaCorrida(salida);
    return Object.fromEntries(
      correos.map((c) => [c, fragmentoDelArchivo(archivos.find((a) => a.ruta === archivoDeCorreo(archivos, c))!.texto).fragmento]),
    );
  } catch (falla) {
    // El código ENLACES_* de la herramienta es lo único útil. El resto de la salida podría traer un enlace.
    const salidaDeErrores = String((falla as { stderr?: Buffer }).stderr ?? "");
    const codigo = /ENLACES_[A-Z_]+/.exec(salidaDeErrores)?.[0];
    throw new Error(`generar_enlaces.py no generó los enlaces${codigo ? ` (${codigo})` : ""}. Revise que la API local y su base desechable estén arriba y que BACK_DIR apunte al Back con la herramienta.`);
  } finally {
    rmSync(salida, { recursive: true, force: true });
  }
}

/** P11. Escribe la contraseña en los dos campos y pulsa «Activar cuenta». */
export async function activarEnPantalla(page: Page, contrasena: string) {
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(contrasena);
  await page.getByLabel("Repita la contraseña", { exact: true }).fill(contrasena);
  await page.getByRole("button", { name: "Activar cuenta" }).click();
}

/**
 * P1. Ingresa con una contraseña dada, sin leerla del archivo de claves, y espera la pantalla de llegada.
 * Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada por omisión es P13 «Mi siguiente paso» (FR-291).
 */
export async function ingresarConClave(page: Page, correo: string, contrasena: string, llegada: string | RegExp = "Mi siguiente paso") {
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill(contrasena);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await esperarLlegada(page, llegada);
}

// Spec 024 (T560). Ayudas de los humos del .zip (humo_zip y humo_zip_por_so), movidas desde e2e/humo_zip.spec.ts.
export interface EntradaZip {
  nombre: string;
  utf8: boolean;
  datos: Buffer;
}

/** Lee el .zip por su directorio central, sin dependencias, con el nombre, la marca UTF-8 y los bytes de cada entrada. */
export function entradasDelZip(zip: Buffer): EntradaZip[] {
  let fin = zip.length - 22;
  while (fin >= 0 && zip.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("La descarga no es un .zip");
  const entradas: EntradaZip[] = [];
  let p = zip.readUInt32LE(fin + 16);
  for (let i = 0; i < zip.readUInt16LE(fin + 10); i++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error("El directorio central del .zip está dañado");
    const bandera = zip.readUInt16LE(p + 8);
    const metodo = zip.readUInt16LE(p + 10);
    const comprimido = zip.readUInt32LE(p + 20);
    const [largoNombre, largoExtra, largoComentario] = [28, 30, 32].map((d) => zip.readUInt16LE(p + d));
    const local = zip.readUInt32LE(p + 42);
    const nombre = zip.subarray(p + 46, p + 46 + largoNombre).toString("utf8");
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const crudo = zip.subarray(inicio, inicio + comprimido);
    entradas.push({ nombre, utf8: (bandera & 0x800) !== 0, datos: metodo === 8 ? inflateRawSync(crudo) : crudo });
    p += 46 + largoNombre + largoExtra + largoComentario;
  }
  return entradas;
}

/** Verdadero si la ruta, o una carpeta que la contiene, es la raíz de un clon de git. */
export function dentroDeUnRepositorio(ruta: string): boolean {
  let actual = existsSync(ruta) ? realpathSync(ruta) : path.resolve(ruta);
  for (;;) {
    if (existsSync(path.join(actual, ".git"))) return true;
    const arriba = path.dirname(actual);
    if (arriba === actual) return false;
    actual = arriba;
  }
}
