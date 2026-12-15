import { expect, test, type Page } from "@playwright/test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ARCHIVO_CLAVES, capturar, dentroDeUnRepositorio, entradasDelZip, celdasDelLibro, clasificarTodo, comprobarPestañasCompletas, elegirPi, ingresar, omitirProteccion, todasLasCeldas } from "./comun";

// Humo de P7 «Avance del registro del curso» con la descarga del .zip de los R-17 (spec 012, T050, US-112), con el escenario
// @playwright «El humo descarga el .zip desde P7» de pantalla_zip_en_p7.feature del Back. Spec 024 (T560). Con el Back nuevo la
// ruta 17 trae `so` y P7 ofrece un botón por SO, así que 5643, que mide solo el SO 6, trae «Descargar el .zip del SO 6», un .zip
// con « (SO 6)» en su nombre, los R-17 con solo los PI del SO y las carpetas del Portafolio (contrato, sección 23.4). Corre contra la API local de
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
// Spec 024. 5643 mide solo el SO 6 (PI 6.1), y el .zip lleva el SO en su nombre (filename* de la cabecera, J-193 y J-194).
const SO = 6;
const NOMBRE_ZIP = `5643 QUÍMICA GENERAL (SO ${SO}).zip`;
const BOTON = `Descargar el .zip del SO ${SO}`;
const HOJA_R17 = "Cursos de Carrera";
const R17_DE_SECCIONES = [701, 702].map(
  (n) => `${n}/R017_${ASIGNATURA}_${n}_${PERIODO}_SO${SO}_PROVISIONAL.xlsx`,
);
// Las carpetas del Portafolio de abet_carga/r17_zip.py del Back, en su orden. La 703 y la 704 no tienen R-17 listo, así que el
// R-18 del curso no se puede armar (R17_PENDIENTES) y su carpeta no va. 5643 es de Industrial, que no tiene rúbricas en el
// sistema, así que «Rúbricas» trae su LEAME.txt, y la encuesta y el plan de mejora traen el suyo.
const CARPETA_RUBRICAS = "Rúbricas";
const CARPETA_ENCUESTA = "Encuesta de Percepción del SO de la Asignatura";
const CARPETA_PLAN = "Plan de Mejora (si se requiere)";
const ENTRADAS_ESPERADAS = [
  ...R17_DE_SECCIONES,
  `${CARPETA_RUBRICAS}/LEAME.txt`,
  `${CARPETA_ENCUESTA}/LEAME.txt`,
  `${CARPETA_PLAN}/LEAME.txt`,
];
const LEAME_DE_RUBRICAS =
  "Las rúbricas de este SO todavía no están en el sistema. Suba aquí la rúbrica general y las específicas del curso.";
const LEAME_DE_ENCUESTA =
  "Esta carpeta es para la encuesta de percepción del SO de la asignatura. Blackboard no crea carpetas vacías, por eso viene con este archivo. Puede borrarlo.";
const LEAME_DEL_PLAN =
  "Esta carpeta es para el plan de mejora, si se requiere. Blackboard no crea carpetas vacías, por eso viene con este archivo. Puede borrarlo.";
const CABECERA_R18 = "R17_PENDIENTES";
const AVISO_R18 = `Este .zip no trae el R-18 del SO ${SO}, porque el R-18 del curso todavía no se puede descargar. Vea el motivo en «Ver el resumen del curso» y luego en «Ver el R-18 del curso».`;
const AYUDA =
  "Suba cada .zip en el Portafolio de Medición, dentro de la carpeta del curso en la carpeta de su SO. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta.";
const TEXTOS = {
  causa: "La entrega coincidió con la semana de parciales.",
  accion: "Mover la entrega a la semana 10 y revisar el avance en clase.",
};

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
  await expect(bloque).toContainText(AYUDA);
  await expect(bloque).not.toContainText("que lleva el mismo nombre del .zip");
  // Con el campo so de la ruta 17 ya no hay botón del curso, solo uno por SO, y el aviso del R-18 espera a que se pida el .zip.
  await expect(bloque.getByRole("button", { name: "Descargar los R-17 del curso (.zip)" })).toHaveCount(0);
  await expect(bloque.getByRole("button", { name: /^Descargar el \.zip del SO/ })).toHaveCount(1);
  await expect(bloque.getByRole("status").filter({ hasText: /^Este \.zip no trae el R-18/ })).toHaveCount(0);
  await expect(bloque).toContainText("Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.");
  // Sin D-63 cerrada, ningún enlace sale del bloque.
  await expect(bloque.getByRole("link")).toHaveCount(0);
  await capturar(page, "P7_zip.png");

  const boton = bloque.getByRole("button", { name: BOTON });
  await expect(boton).toBeEnabled();
  const descarga = page.waitForEvent("download");
  const respuestaZip = page.waitForResponse((r) => r.url().includes("/api/resumen-curso/r17.zip"));
  await boton.click();
  const archivo = await descarga;
  // La cabecera X-ABET-R18 llega sin Access-Control-Expose-Headers, porque la API y el Front comparten origen (AD-399).
  const pedido = await respuestaZip;
  expect(new URL(pedido.url()).searchParams.get("so"), "so de la ruta 19").toBe(String(SO));
  expect(pedido.headers()["x-abet-r18"], "X-ABET-R18").toBe(CABECERA_R18);
  expect(archivo.suggestedFilename()).toBe(NOMBRE_ZIP);
  const destino = path.join(DESCARGAS, archivo.suggestedFilename());
  await archivo.saveAs(destino);
  await expect(boton).toBeEnabled();
  // El R-18 no va en el .zip, y la región de estado junto al botón lo dice.
  await expect(bloque.getByText(AVISO_R18)).toBeVisible();

  const zip = readFileSync(destino);
  expect(zip.subarray(0, 2).toString()).toBe("PK");
  const entradas = entradasDelZip(zip);
  console.log(`ENTRADAS DEL ZIP (${entradas.length}):\n${entradas.map((e) => e.nombre).join("\n")}`);
  // Las de la 701 y la 702 dentro de su carpeta de sección, sin carpeta de periodo ni de curso, y después las carpetas del
  // Portafolio en su orden, sin la del R-18 y sin ninguna más.
  expect(entradas.map((e) => e.nombre)).toEqual(ENTRADAS_ESPERADAS);
  // Los R-17 son ASCII («701/R017_…») y zipfile marca UTF-8 solo un nombre fuera de ASCII, como «Rúbricas».
  expect(R17_DE_SECCIONES.every((n) => /^[\x20-\x7e]+$/.test(n)), "R-17 en ASCII").toBe(true);
  expect(entradas.every((e) => e.utf8 || /^[\x20-\x7e]+$/.test(e.nombre)), "un nombre fuera de ASCII va marcado UTF-8").toBe(true);
  expect(entradas.filter((e) => !/^[\x20-\x7e]+$/.test(e.nombre)).length, "entradas con tilde").toBeGreaterThan(0);
  for (const e of entradas) {
    expect(e.nombre.startsWith("/") || e.nombre.includes("\\") || e.nombre.split("/").includes(".."), e.nombre).toBe(false);
    expect(e.nombre.endsWith("/"), "sin entradas de carpeta").toBe(false);
  }
  for (const e of entradas.filter((x) => x.nombre.endsWith(".xlsx"))) {
    expect(e.datos.subarray(0, 2).toString(), `${e.nombre} es un libro`).toBe("PK");
  }
  // Los tres LEAME.txt van en UTF-8 con BOM (AD-401) y dicen para qué es su carpeta.
  const leame = (carpeta: string) => entradas.find((e) => e.nombre === `${carpeta}/LEAME.txt`)!.datos;
  for (const [carpeta, texto] of [[CARPETA_RUBRICAS, LEAME_DE_RUBRICAS], [CARPETA_ENCUESTA, LEAME_DE_ENCUESTA], [CARPETA_PLAN, LEAME_DEL_PLAN]]) {
    expect([...leame(carpeta).subarray(0, 3)], `BOM de ${carpeta}`).toEqual([0xef, 0xbb, 0xbf]);
    expect(leame(carpeta).subarray(3).toString("utf8"), `LEAME de ${carpeta}`).toBe(texto);
  }
  // Ningún nombre trae correos, nombres de personas ni números de ocho cifras (BR-ZIP de la spec).
  const nombres = entradas.map((e) => e.nombre).join("\n");
  expect(nombres).not.toMatch(/@|Profesor Inventado|\d{8}/);

  // Cada entrada es el mismo R-17 que da la ruta 7 de su carga con el mismo so, con la misma carrera en B6.
  const ruta4 = (await (await page.request.get(`/api/secciones?periodo=${PERIODO}`)).json()) as {
    numero: string;
    carga_id: number | null;
  }[];
  for (const [i, numero] of ["701", "702"].entries()) {
    const cargaId = ruta4.find((s) => s.numero === numero)?.carga_id;
    expect(cargaId, `carga publicada de la ${numero}`).toBeTruthy();
    const ruta7 = await page.request.get(`/api/cargas/${cargaId}/r17.xlsx?so=${SO}`);
    expect(ruta7.status(), `ruta 7 de la ${numero}`).toBe(200);
    expect(ruta7.headers()["content-disposition"] ?? "").toContain(`R017_${ASIGNATURA}_${numero}_${PERIODO}_SO${SO}_PROVISIONAL.xlsx`);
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
  await expect(page.getByRole("button", { name: /^Descargar el \.zip del SO/ })).toHaveCount(0);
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
