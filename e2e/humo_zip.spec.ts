import { expect, test, type Page } from "@playwright/test";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { inflateRawSync } from "node:zlib";
import { ARCHIVO_CLAVES, capturar, celdasDelLibro, clasificarTodo, comprobarPestañasCompletas, elegirPi, ingresar, omitirProteccion, todasLasCeldas } from "./comun";

// Humo de P7 «Avance del registro del curso» con la descarga del .zip de los R-17 (spec 012, T050, US-112), con el escenario
// @playwright «El humo descarga el .zip desde P7» de pantalla_zip_en_p7.feature del Back. Corre contra la API local de
//   bash scripts/api_local.sh --sin-https --quimica
// del Back, que siembra en su clúster desechable la 701 a la 704 de 5643 en 2026-1 con su plan y las contraseñas de
// docente701 a docente703 y de la coordinación, y contra el Vite que levanta playwright.config.ts. Variables.
// ABET_CLAVES_ARCHIVO (el archivo temporal que imprime api_local.sh), EXPORTS_QUIMICA (la carpeta del generador de US-74
// con manifiesto.json y los exports inventados de la 701 y la 702), DIR_CAPTURAS y DIR_RESULTADOS. La descarga se guarda en
// una carpeta temporal nueva fuera de todo repositorio (DIR_DESCARGAS, o una de mkdtemp) y la prueba se detiene si la ruta
// cae dentro de un clon de git. Solo datos inventados: el .zip no trae correos, nombres de personas ni códigos.
//
// El «Dado» del escenario lo arma la prueba por la pantalla, como el humo de Química: docente701 y docente702 suben su export
// y declaran el análisis de su PI, así que la 701 y la 702 quedan con su R-17 listo y la 703 y la 704 sin carga publicada.

const PERIODO = "2026-1";
const ASIGNATURA = "5643";
const CURSO = "5643 Química General";
const COORDINACION = "coordinador.quimica@example.invalid";
const DOCENTE_701 = "docente701@example.invalid";
const DOCENTE_702 = "docente702@example.invalid";
const EXPORTS = process.env.EXPORTS_QUIMICA ?? "";
// Nombre de la ruta 19 desde la enmienda del 2026-12-15 (filename* de la cabecera, D-62 cerrada).
const NOMBRE_ZIP = "5643 QUÍMICA GENERAL.zip";
const BOTON = "Descargar los R-17 del curso (.zip)";
const HOJA_R17 = "Cursos de Carrera";
const ENTRADAS_ESPERADAS = [701, 702].map(
  (n) => `${n}/R017_${ASIGNATURA}_${n}_${PERIODO}_PROVISIONAL.xlsx`,
);
const TEXTOS = {
  causa: "La entrega coincidió con la semana de parciales.",
  accion: "Mover la entrega a la semana 10 y revisar el avance en clase.",
};

interface EntradaZip {
  nombre: string;
  utf8: boolean;
  datos: Buffer;
}

/** Lee el .zip por su directorio central, sin dependencias, con el nombre, la marca UTF-8 y los bytes de cada entrada. */
function entradasDelZip(zip: Buffer): EntradaZip[] {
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
function dentroDeUnRepositorio(ruta: string): boolean {
  let actual = existsSync(ruta) ? realpathSync(ruta) : path.resolve(ruta);
  for (;;) {
    if (existsSync(path.join(actual, ".git"))) return true;
    const arriba = path.dirname(actual);
    if (arriba === actual) return false;
    actual = arriba;
  }
}

const DESCARGAS = process.env.DIR_DESCARGAS ?? mkdtempSync(path.join(tmpdir(), "abet_humo_zip_"));

/** Docente: P2 a P4 hasta la carga PUBLICADA, y la causa y la acción de cada PI declaradas, con el R-17 ya descargable. */
async function subirYDeclarar(page: Page, correo: string, seccion: string) {
  const manifiesto = JSON.parse(readFileSync(path.join(EXPORTS, "manifiesto.json"), "utf8")) as {
    periodo: string;
    asignatura: string;
    exports: { seccion: string; archivo: string; filas: number }[];
  };
  expect(manifiesto.periodo, "periodo del manifiesto").toBe(PERIODO);
  expect(manifiesto.asignatura, "asignatura del manifiesto").toBe(ASIGNATURA);
  const exp = manifiesto.exports.find((e) => e.seccion === seccion);
  if (!exp) throw new Error(`El manifiesto no trae la sección ${seccion}`);

  await ingresar(page, correo);
  const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: `sección ${seccion}, ${PERIODO}` });
  await tarjeta.getByRole("button", { name: "Subir export" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  await page.locator("#archivo").setInputFiles(path.join(EXPORTS, exp.archivo));
  await page.getByRole("button", { name: "Subir", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
  await expect(page.getByText(`${exp.filas} filas leídas, ${exp.filas} aceptadas y 0 rechazadas`)).toBeVisible();

  // Sin declaración el R-17 no se entrega (BR-R17-12). Con la causa y la acción de cada PI, sí.
  await expect(page.getByRole("button", { name: "Descargar R-17" })).toBeDisabled();
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  const bloques = analisis.locator("[data-pi]");
  expect(await bloques.count(), "bloques de PI de la carga").toBeGreaterThan(0);
  // Spec 017, T054. Una categoría en la causa y otra en la acción de cada PI, antes de los textos.
  await clasificarTodo(analisis);
  for (let i = 0; i < (await bloques.count()); i++) {
    const bloque = await elegirPi(analisis, (await bloques.nth(i).getAttribute("data-pi"))!);
    const campos = bloque.getByRole("textbox");
    if (await campos.count() === 0) continue;
    await campos.nth(0).fill(TEXTOS.causa);
    await campos.nth(1).fill(TEXTOS.accion);
  }
  await analisis.getByRole("textbox").last().blur();
  await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
  await comprobarPestañasCompletas(analisis);
  await analisis.getByRole("button", { name: "Guardar declaración" }).click();
  await expect(analisis.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Descargar R-17" })).toBeVisible();
  await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();
}

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
  expect(EXPORTS, "falta EXPORTS_QUIMICA, la carpeta del generador de US-74").not.toBe("");
  // La descarga nunca cae dentro de un repositorio, que es público (D-10).
  expect(dentroDeUnRepositorio(DESCARGAS), `la carpeta de descargas ${DESCARGAS} está dentro de un repositorio`).toBe(false);
});

test.afterAll(() => {
  if (!process.env.DIR_DESCARGAS) rmSync(DESCARGAS, { recursive: true, force: true });
});

test("La 701 y la 702 suben su export y declaran su análisis, y la 703 y la 704 siguen sin carga", async ({ page }) => {
  await subirYDeclarar(page, DOCENTE_701, "701");
  await subirYDeclarar(page, DOCENTE_702, "702");
});

test("El humo descarga el .zip desde P7", async ({ page }) => {
  await ingresar(page, COORDINACION, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  await expect(bloque).toHaveCount(1);
  // El bloque cuenta los R-17 listos con la ruta 17 y dice por qué falta cada uno de los otros.
  await expect(bloque).toContainText("2 de 4 secciones con R-17 listo.");
  await expect(bloque.getByRole("listitem").filter({ hasText: /^703 · / })).toContainText("Sin carga publicada.");
  await expect(bloque.getByRole("listitem").filter({ hasText: /^704 · / })).toContainText("Sin carga publicada.");
  await expect(bloque).toContainText(
    "Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las secciones.",
  );
  await expect(bloque).toContainText("Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.");
  // Sin D-63 cerrada, ningún enlace sale del bloque.
  await expect(bloque.getByRole("link")).toHaveCount(0);
  await capturar(page, "P7_zip.png");

  const boton = bloque.getByRole("button", { name: BOTON });
  await expect(boton).toBeEnabled();
  const descarga = page.waitForEvent("download");
  await boton.click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe(NOMBRE_ZIP);
  const destino = path.join(DESCARGAS, archivo.suggestedFilename());
  await archivo.saveAs(destino);
  await expect(boton).toBeEnabled();

  const zip = readFileSync(destino);
  expect(zip.subarray(0, 2).toString()).toBe("PK");
  const entradas = entradasDelZip(zip);
  console.log(`ENTRADAS DEL ZIP (${entradas.length}):\n${entradas.map((e) => e.nombre).join("\n")}`);
  // Las de la 701 y la 702 dentro de su carpeta de sección, sin carpeta de periodo ni de curso, en ese orden, y ninguna más.
  expect(entradas.map((e) => e.nombre)).toEqual(ENTRADAS_ESPERADAS);
  // Desde la enmienda del 2026-12-15 las entradas son ASCII («701/R017_…»), y zipfile marca UTF-8 solo un nombre fuera de
  // ASCII. Antes cada entrada llevaba «Sección» y salía marcada.
  expect(entradas.map((e) => e.nombre).every((n) => /^[\x20-\x7e]+$/.test(n)), "entradas en ASCII").toBe(true);
  expect(entradas.every((e) => e.utf8 || /^[\x20-\x7e]+$/.test(e.nombre)), "un nombre fuera de ASCII va marcado UTF-8").toBe(true);
  for (const e of entradas) {
    expect(e.nombre.startsWith("/") || e.nombre.includes("\\") || e.nombre.split("/").includes(".."), e.nombre).toBe(false);
    expect(e.nombre.endsWith("/"), "sin entradas de carpeta").toBe(false);
    expect(e.datos.subarray(0, 2).toString(), `${e.nombre} es un libro`).toBe("PK");
  }
  // Ningún nombre trae correos, nombres de personas ni números de ocho cifras (BR-ZIP de la spec).
  const nombres = entradas.map((e) => e.nombre).join("\n");
  expect(nombres).not.toMatch(/@|Profesor Inventado|\d{8}/);

  // Cada entrada es el mismo R-17 que da la ruta 7 de su carga, con la misma carrera en B6.
  const ruta4 = (await (await page.request.get(`/api/secciones?periodo=${PERIODO}`)).json()) as {
    numero: string;
    carga_id: number | null;
  }[];
  for (const [i, numero] of ["701", "702"].entries()) {
    const cargaId = ruta4.find((s) => s.numero === numero)?.carga_id;
    expect(cargaId, `carga publicada de la ${numero}`).toBeTruthy();
    const ruta7 = await page.request.get(`/api/cargas/${cargaId}/r17.xlsx`);
    expect(ruta7.status(), `ruta 7 de la ${numero}`).toBe(200);
    expect(ruta7.headers()["content-disposition"] ?? "").toContain(`R017_${ASIGNATURA}_${numero}_${PERIODO}_PROVISIONAL.xlsx`);
    const delZip = entradas[i].datos;
    expect(celdasDelLibro(delZip, HOJA_R17, ["B6"]).B6).toBe("Carrera de Ingeniería Industrial");
    expect(todasLasCeldas(delZip, HOJA_R17)).toEqual(todasLasCeldas(Buffer.from(await ruta7.body()), HOJA_R17));
  }
});

test("Una segunda descarga trae las mismas entradas en el mismo orden", async ({ page }) => {
  await ingresar(page, COORDINACION, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  const descarga = page.waitForEvent("download");
  await bloque.getByRole("button", { name: BOTON }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe(NOMBRE_ZIP);
  const entradas = entradasDelZip(readFileSync(await archivo.path()));
  expect(entradas.map((e) => e.nombre)).toEqual(ENTRADAS_ESPERADAS);
});

test("El profesor no ve el botón ni la ruta 19 le responde, y sin sesión responde 401", async ({ page, request }) => {
  await ingresar(page, DOCENTE_701);
  await expect(page.getByRole("button", { name: BOTON })).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("button", { name: /Avance/ })).toHaveCount(0);
  const ruta = `/api/resumen-curso/r17.zip?periodo=${PERIODO}&asignatura=${ASIGNATURA}`;
  const prohibida = await page.request.get(ruta);
  expect(prohibida.status()).toBe(403);
  expect(await prohibida.json()).toEqual({ detail: "Esta página es de la Coordinación." });
  expect(prohibida.headers()["content-type"] ?? "").not.toContain("zip");

  const sinSesion = await request.get(ruta);
  expect(sinSesion.status()).toBe(401);
  expect(await sinSesion.json()).toEqual({ detail: "La sesión venció. Ingrese otra vez." });
});

test("Un curso fuera del alcance de la coordinación responde 409 y no entrega ningún .zip", async ({ page }) => {
  await ingresar(page, COORDINACION, "Avance del registro del curso");
  const ajeno = await page.request.get(`/api/resumen-curso/r17.zip?periodo=${PERIODO}&asignatura=450002`);
  expect(ajeno.status()).toBe(409);
  expect(await ajeno.json()).toEqual({ detail: "Ninguna sección del curso tiene R-17 listo en el periodo." });
  expect(ajeno.headers()["content-type"] ?? "").not.toContain("zip");
});
