import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { ROTULOS } from "../src/servicios/mejora";
import { anchoDeLaPagina, celdaEnLaFilaDe, celdaExpone, celdasTipadas, clasificarTodo, controlEnfocado, elegirPi, filasDonde, ingresar, tabularHasta } from "./comun";

// Spec 022, T356 y US-287. Los pasos de pantalla y de lectura del humo del R-18 oficial (e2e/humo_r18.spec.ts, bloque de HUMO_022). Cada
// función es un paso de humo_r18_oficial.feature del Back. Solo datos inventados, con las cuentas de la base local de api_local.sh.

export const PERIODO = "2026-2";
export const ENTRADA_R18 = "Ver el R-18 del curso";
export const BOTON_R18 = "Descargar el R-18";
export const ESPERA = 30_000;
const VIEWPORT_POR_DEFECTO = { width: 1100, height: 900 };
/**
 * Las pantallas a las que llega la coordinación, P7 o P2. Cambio del 2026-12-17 (spec 025, FR-291): la coordinación que dicta en el
 * periodo vigente llega a P13 «Mi siguiente paso», así que también vale ese título.
 */
export const LLEGADA_COORDINACION = /^(Avance del registro( del curso)?|Secciones (de la carrera|del curso)|Mi siguiente paso)$/;

/** «dd/mm/yyyy» del día de hoy en hora de Lima, el que escribe P12 en «Declarado el» y el libro en D14. */
export function hoyEnLima(): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "America/Lima", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
}

/** Las fechas que valen como «hoy» en una prueba que pudo cruzar la medianoche de Lima: la del comienzo y la de ahora. */
export function fechasDeHoy(inicio: string): string[] {
  return [...new Set([inicio, hoyEnLima()])];
}

/** Las contraseñas salen del archivo de ABET_CLAVES_ARCHIVO. Un contexto nuevo por cuenta, para no mezclar sesiones, y se cierra al terminar. */
export async function comoUsuario<T>(
  browser: Browser,
  baseURL: string | undefined,
  correo: string,
  llegada: string | RegExp,
  paso: (page: Page) => Promise<T>,
  viewport = VIEWPORT_POR_DEFECTO,
): Promise<T> {
  const contexto = await browser.newContext({ baseURL, viewport });
  try {
    const page = await contexto.newPage();
    await ingresar(page, correo, llegada);
    return await paso(page);
  } finally {
    await contexto.close();
  }
}

/** La causa y la acción de un PI, sea oportunidad de mejora («Causa probable», «Acción de mejora») o buena práctica (sus rótulos propios). */
export function camposDelPi(bloque: Locator): { causa: Locator; accion: Locator } {
  const rotulos = (que: "causa" | "accion") => new RegExp(Object.values(ROTULOS).map((r) => r[que].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"));
  return { causa: bloque.getByRole("textbox", { name: rotulos("causa") }), accion: bloque.getByRole("textbox", { name: rotulos("accion") }) };
}

/** P3. La cuenta de un profesor sube el export de su única sección del curso y llega a P4 con la carga publicada. Devuelve el número de la carga. */
export async function subirCarga(page: Page, asignatura: string, export_: string): Promise<string> {
  const tarjeta = page.getByRole("listitem").filter({ hasText: asignatura });
  await expect(tarjeta).toHaveCount(1);
  await tarjeta.getByRole("button", { name: "Subir export" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  await page.locator("#archivo").setInputFiles(export_);
  await page.getByRole("button", { name: "Subir", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
  const carga = /#\/cargas\/(\d+)$/.exec(page.url())?.[1] ?? "";
  expect(carga, "número de la carga en la dirección").not.toBe("");
  return carga;
}

/**
 * P4. El profesor declara el R-17 de su sección: clasifica cada PI (clasificarTodo), escribe la causa y la acción, espera al borrador guardado
 * y pulsa «Guardar declaración». Los textos son los mismos en todos los PI de la carga, que en el humo es solo el 5.1.
 */
export async function declararR17(page: Page, textos: { causa: string; accion: string }): Promise<void> {
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  await clasificarTodo(analisis);
  const bloques = analisis.locator("[data-pi]");
  const pis: string[] = [];
  for (let i = 0; i < (await bloques.count()); i++) pis.push((await bloques.nth(i).getAttribute("data-pi"))!);
  expect(pis, "PI de la carga en P4").toContain("5.1");
  for (const pi of pis) {
    const { causa, accion } = camposDelPi(await elegirPi(analisis, pi));
    await causa.fill(textos.causa);
    await accion.fill(textos.accion);
    await accion.blur();
  }
  await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
  await analisis.getByRole("button", { name: "Guardar declaración" }).click();
  await expect(analisis.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
}

/**
 * P12. La coordinación clasifica la causa y la acción de cada PI del curso con las mismas casillas que el profesor en P4 (enmienda de J-173
 * del 2026-12-11, K6): comprueba que el PI trae sus ocho casillas, sin marcar, y marca «Alumnos» en la causa y «Metodología» en la acción de
 * cada uno con clasificarTodo. Se llama antes de escribir los textos del curso, para que el guardado del último campo lleve las listas, y
 * porque «Guardar declaración» y la ruta 31 las exigen.
 */
export async function clasificarElCurso(analisis: Locator, pi: string): Promise<void> {
  const panel = await elegirPi(analisis, pi);
  await expect(panel.getByRole("checkbox"), `casillas de categoría del PI ${pi} en P12`).toHaveCount(8);
  await expect(panel.getByRole("checkbox", { checked: true }), `casillas marcadas del PI ${pi} antes de clasificar`).toHaveCount(0);
  await clasificarTodo(analisis);
  await expect(panel.getByRole("group", { name: `Categorías de la causa de ${pi}`, exact: true }).getByRole("checkbox", { checked: true })).toHaveCount(1);
  await expect(panel.getByRole("group", { name: `Categorías de la acción de ${pi}`, exact: true }).getByRole("checkbox", { checked: true })).toHaveCount(1);
}

/**
 * P12. La coordinación declara el R-18 del curso abierto (spec 025, enmienda del 2026-12-18, T956): clasifica cada PI con clasificarTodo,
 * escribe la causa y la acción de cada uno, espera al borrador guardado y pulsa «Guardar declaración». Termina con el aviso tras declarar.
 * Los textos son los mismos en todos los PI del curso.
 */
export async function declararR18(page: Page, curso: string, textos: { causa: string; accion: string }): Promise<void> {
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  await clasificarTodo(analisis);
  const bloques = analisis.locator("[data-pi]");
  const pis: string[] = [];
  for (let i = 0; i < (await bloques.count()); i++) pis.push((await bloques.nth(i).getAttribute("data-pi"))!);
  expect(pis.length, `PI del curso ${curso} en P12`).toBeGreaterThan(0);
  for (const pi of pis) {
    const { causa, accion } = camposDelPi(await elegirPi(analisis, pi));
    await causa.fill(textos.causa);
    await accion.fill(textos.accion);
    await accion.blur();
  }
  await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
  await analisis.getByRole("button", { name: "Guardar declaración" }).click();
  await expect(page.getByRole("main").getByText(`Declaró el R-18 del curso ${curso}. Ya puede descargarlo.`, { exact: true })).toBeVisible({ timeout: ESPERA });
}

/**
 * P8 y P12. La coordinación abre «Resumen del curso» desde el menú, deja el curso a la vista (el segmentador «CURSO» solo si P8 no ofrece
 * ya la entrada) y pulsa «Ver el R-18 del curso». Comprueba que P12 pide la ruta 29 con el periodo y la asignatura, espera a que deje la espera
 * y diga cuántas secciones tienen el R-17 listo.
 */
export async function abrirP12DesdeP8(page: Page, asignatura: string): Promise<void> {
  const periodo = page.getByLabel("Periodo");
  if (await periodo.count()) await periodo.selectOption(PERIODO);
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Resumen (del curso|de la carrera)$/ }).click();
  // Cambio del 2026-12-18 (spec 026, T822, AD-453). Sin un curso elegido, la coordinación de la carrera lee «Resumen de la carrera»; con uno, «Resumen del curso».
  await expect(page.getByRole("heading", { level: 1, name: /^Resumen (del curso|de la carrera)$/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible({ timeout: ESPERA });
  const entrada = page.getByRole("button", { name: ENTRADA_R18 });
  // Con un solo curso a la vista la entrada ya está, y pulsar su clave en el segmentador la quitaría. Con varios, se elige el curso.
  if (!(await entrada.isVisible())) await page.locator('[data-segmentador="CURSO"]').locator(`[data-clave="${asignatura}"]`).click();
  await expect(entrada).toBeVisible({ timeout: ESPERA });
  // El escenario del .feature también pide que P12 pida la ruta 29 con el periodo de la cabecera y la asignatura del curso.
  const pedida = page.waitForRequest(
    (r) => {
      const url = new URL(r.url());
      return url.pathname === "/api/r18" && url.searchParams.get("periodo") === PERIODO && url.searchParams.get("asignatura") === asignatura;
    },
    { timeout: ESPERA },
  );
  await entrada.click();
  await pedida;
  await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`#/r18\\?asignatura=${asignatura}$`));
  await expect(page.getByText("Cargando el R-18 del curso")).toHaveCount(0, { timeout: ESPERA });
  await expect(page.getByText(/ con R-17 listo\.$/).or(page.getByText("Ninguna sección del curso tiene R-17 listo."))).toBeVisible();
}

/** P12. Pulsa «Descargar el R-18» y devuelve el nombre del archivo y su contenido. */
export async function descargarR18(page: Page): Promise<{ nombre: string; libro: Buffer }> {
  const descarga = page.waitForEvent("download", { timeout: ESPERA });
  await page.getByRole("button", { name: BOTON_R18 }).click();
  const archivo = await descarga;
  const libro = readFileSync(await archivo.path());
  expect(libro.subarray(0, 2).toString(), "el R-18 es un libro de Excel (zip)").toBe("PK");
  return { nombre: archivo.suggestedFilename(), libro };
}

/**
 * Las cajas del logo, el menú y el título de la pantalla abierta, para compararlas entre P7 y P12 (e2e/ancho_estable.spec.ts). Se miden en
 * coordenadas del documento y no de la ventana, para que el desplazamiento que dejó la pantalla anterior no cambie la medida.
 */
export async function cajasDeLaCabecera(page: Page): Promise<Record<"logo" | "menu" | "titulo", { x: number; y: number }>> {
  const caja = (l: Locator) =>
    l.evaluate((el) => {
      const c = el.getBoundingClientRect();
      return { x: c.x + window.scrollX, y: c.y + window.scrollY };
    });
  return {
    logo: await caja(page.locator("header img[alt='Universidad de Lima']")),
    menu: await caja(page.getByRole("navigation", { name: "Menú principal" })),
    titulo: await caja(page.getByRole("main").getByRole("heading", { level: 1 })),
  };
}

/** El contenido del marco, entre el relleno lateral de la cabecera, y la caja del `main`: lo que mide el ancho y el centrado de una columna. */
export async function columnaDelContenido(page: Page): Promise<{ ancho: number; izquierda: number; derecha: number }> {
  const cabecera = await page.locator("header > div").boundingBox();
  const principal = await page.getByRole("main").boundingBox();
  if (!cabecera || !principal) throw new Error("No se puede medir la cabecera ni el contenido.");
  const marco = { izquierda: cabecera.x + 16, derecha: cabecera.x + cabecera.width - 16 };
  return { ancho: principal.width, izquierda: principal.x - marco.izquierda, derecha: marco.derecha - (principal.x + principal.width) };
}

/**
 * P7 y después P12 de un curso, por su fragmento, a un ancho de pantalla. La página no se desplaza a lo ancho en P12, el logo, el menú y el
 * título están en el mismo lugar en las dos (1 px de tolerancia), en 1100 y 1920 px el contenido de P12 mide 768 px como máximo y queda
 * centrado en el marco (J-162), y con Tab el foco se ve, con su anillo, en los dos campos de texto y en «Guardar declaración». El formulario
 * debe estar abierto y completo, porque un botón deshabilitado no recibe el foco.
 */
export async function revisarP12AAncho(page: Page, { width, height }: { width: number; height: number }, asignatura: string): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto("/#/avance");
  await expect(page.getByRole("main").getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
  await expect(page.getByRole("main").locator('[data-componente="esqueleto"]')).toHaveCount(0);
  const p7 = await cajasDeLaCabecera(page);

  await page.goto(`/#/r18?asignatura=${asignatura}`);
  await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
  await expect(page.getByText("Cargando el R-18 del curso")).toHaveCount(0);
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  await expect(analisis).toBeVisible();
  const p12 = await cajasDeLaCabecera(page);

  const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
  expect(scrollWidth, `la página no se desplaza a lo ancho en P12 a ${width} px`).toBeLessThanOrEqual(clientWidth);
  for (const parte of ["logo", "menu", "titulo"] as const) {
    expect(Math.abs(p12[parte].x - p7[parte].x), `${parte}, izquierda, P7 contra P12 a ${width} px`).toBeLessThanOrEqual(1);
    expect(Math.abs(p12[parte].y - p7[parte].y), `${parte}, arriba, P7 contra P12 a ${width} px`).toBeLessThanOrEqual(1);
  }

  if (width > 768) {
    const columna = await columnaDelContenido(page);
    expect(columna.ancho, `ancho del contenido de P12 a ${width} px`).toBeLessThanOrEqual(768 + 1);
    expect(columna.izquierda, `la columna no queda pegada a la izquierda a ${width} px`).toBeGreaterThan(8);
    expect(Math.abs(columna.izquierda - columna.derecha), `mismo espacio libre a cada lado a ${width} px`).toBeLessThanOrEqual(1);
  }

  const campos = analisis.getByRole("textbox");
  await expect(campos, "los dos campos del análisis del curso").toHaveCount(2);
  const declarar = analisis.getByRole("button", { name: "Guardar declaración" });
  await expect(declarar, "«Guardar declaración» habilitado, con el análisis completo").toBeEnabled();
  for (const [nombre, control] of [["el campo de la causa", campos.nth(0)], ["el campo de la acción", campos.nth(1)], ["«Guardar declaración»", declarar]] as const) {
    await tabularHasta(page, control);
    expect(await controlEnfocado(page), `foco en ${nombre} a ${width} px`).toMatchObject({ focoVisible: true, anillo: true });
  }
}

// --- Lectura del libro, por rótulos y no por direcciones fijas ------------------------------------------------------------------------

export const HOJAS_R18 = ["I_y_II", "III_y_IV", "Resumen por categorías", "Constancia"];
export const ROTULO_PORCENTAJE = "Porcentaje de cumplimiento del indicador de desempeño (PI)";
const TOLERANCIA = 1e-4;

/** Las cifras de la fila de una sección del bloque del PI 5.1 de «I_y_II»: F, G, H e I, buscadas por el número de la sección. */
export function cifrasDeLaSeccion(celdas: ReturnType<typeof celdasTipadas>, seccion: string): number[] {
  return ["F", "G", "H", "I"].map((columna) => Number(celdaEnLaFilaDe(celdas, "B", seccion, columna)?.valor));
}

export function esperarCifras(actual: number[], esperado: number[], donde: string) {
  expect(actual, donde).toHaveLength(esperado.length);
  esperado.forEach((e, i) => expect(Math.abs(actual[i] - e), `${donde}, cifra ${i + 1} (${actual[i]} contra ${e})`).toBeLessThanOrEqual(TOLERANCIA));
}

/** «III_y_IV». La fila del PI 5.1 (logro, meta y plan de acción) y los cuadros A y B, cada uno con el texto que declaró la coordinación o el profesor. */
export function revisarSeccionIII(libro: Buffer, esperado: { logro: number; plan: string; causa: string; accion: string; rotulo?: string }) {
  const celdas = celdasTipadas(libro, "III_y_IV");
  esperarCifras(
    [celdaEnLaFilaDe(celdas, "B", "5.1", "F")?.valor, celdaEnLaFilaDe(celdas, "B", "5.1", "G")?.valor].map(Number),
    [esperado.logro, 0.8],
    "logro y meta del PI 5.1 en «III_y_IV»",
  );
  expect(celdaEnLaFilaDe(celdas, "B", "5.1", "H")?.valor ?? "", "plan de acción del PI 5.1").toMatch(new RegExp(`^${esperado.plan}`));
  const texto = (c: { tipo: string; valor: string }) => c.tipo === "texto";
  const rotuloA = filasDonde(celdas, (c) => texto(c) && c.valor.startsWith("A. Identifique las causas principales que pudieron influir en no alcanzar el indicador"));
  const rotuloB = filasDonde(celdas, (c) => texto(c) && c.valor.startsWith("B. Proponga acciones concretas que permitan superar las causas identificadas y/o mejorar el resultado del indicador"));
  expect(rotuloA, "rótulo del cuadro A").toHaveLength(1);
  expect(rotuloB, "rótulo del cuadro B").toHaveLength(1);
  const deTipo = esperado.rotulo === undefined ? [] : filasDonde(celdas, (c) => texto(c) && c.valor.includes(esperado.rotulo!));
  // El renglón de cada PI lleva su rótulo en la misma celda que el texto o en la fila de arriba.
  const conRotulo = (fila: number) => esperado.rotulo === undefined || deTipo.includes(fila) || deTipo.includes(fila - 1);
  const causa = filasDonde(celdas, (c) => texto(c) && c.valor.includes(esperado.causa));
  const accion = filasDonde(celdas, (c) => texto(c) && c.valor.includes(esperado.accion));
  expect(causa, "la causa aparece una vez, en el cuadro A").toHaveLength(1);
  expect(accion, "la acción aparece una vez, en el cuadro B").toHaveLength(1);
  expect(causa[0], "la causa va debajo del rótulo del cuadro A").toBeGreaterThan(rotuloA[0]);
  expect(causa[0], "la causa va encima del rótulo del cuadro B").toBeLessThan(rotuloB[0]);
  expect(accion[0], "la acción va debajo del rótulo del cuadro B").toBeGreaterThan(rotuloB[0]);
  expect(conRotulo(causa[0]), "el renglón de la causa lleva el rótulo del PI").toBe(true);
  expect(conRotulo(accion[0]), "el renglón de la acción lleva el rótulo del PI").toBe(true);
}

/** Ninguna celda de ninguna hoja, de texto o numérica, trae un correo ni un número de 8 dígitos de un estudiante. Dice qué celdas, sin repetir su texto. */
export function revisarQueNoExpone(libro: Buffer) {
  for (const hoja of HOJAS_R18) {
    const celdas = celdasTipadas(libro, hoja);
    const expuestas = Object.keys(celdas).filter((r) => celdaExpone(celdas[r]));
    expect(expuestas, `celdas de «${hoja}» con un correo o un número de 8 dígitos`).toEqual([]);
  }
}

