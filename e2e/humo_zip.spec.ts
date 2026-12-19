import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ARCHIVO_CLAVES, capturar, celdasDelLibro, clasificarTodo, comprobarPestañasCompletas, elegirPi, ingresar, irAMisSecciones, omitirProteccion } from "./comun";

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
//
// Cambio del 2026-12-15 (enmienda de J-196 de la spec 024, FR-263 y FR-268). El .zip por SO ya no sale sin el R-18, y con la 703 y
// la 704 sin carga el R-18 de 5643 no se puede armar (R17_PENDIENTES). Desde el Back 0.19.0 este humo comprueba en P7 el rechazo
// con su motivo, sin ningún archivo guardado y sin el botón hacia P12, y que la ruta 7 sigue entregando el R-17 de la 701 y la 702
// con el SO 6. Ya no descarga el .zip ni usa DIR_DESCARGAS. Las entradas del .zip de 5643 con las cuatro secciones las prueba
// zip_por_so.feature del Back, y las de un .zip con R-18, e2e/humo_zip_por_so.spec.ts.

const PERIODO = "2026-1";
const ASIGNATURA = "5643";
const CURSO = "5643 Química General";
const COORDINACION = "coordinador.quimica@example.invalid";
const DOCENTE_701 = "docente701@example.invalid";
const DOCENTE_702 = "docente702@example.invalid";
const EXPORTS = process.env.EXPORTS_QUIMICA ?? "";
// Spec 024. 5643 mide solo el SO 6 (PI 6.1), y el .zip lleva el SO en su nombre (filename* de la cabecera, J-193 y J-194).
const SO = 6;
const BOTON = `Descargar el .zip del SO ${SO}`;
const HOJA_R17 = "Cursos de Carrera";
const R17_DE_SECCIONES = [701, 702].map(
  (n) => `${n}/R017_${ASIGNATURA}_${n}_${PERIODO}_SO${SO}_PROVISIONAL.xlsx`,
);
// Enmienda del 2026-12-15 de J-196. El rechazo de la ruta 19 con so=6 es el prefijo de FR-263 y el motivo de la ruta 22 para R17_PENDIENTES.
const CABECERA_R18 = "R17_PENDIENTES";
const RECHAZO =
  `El .zip del SO ${SO} necesita el R-18 del curso. Faltan R-17 del curso en el periodo (completos 2 de 4). El R-18 se arma cuando todos están completos.`;
const AYUDA =
  "Cada .zip trae el R-18 de su SO, así que el análisis del curso debe estar declarado antes de descargarlo. Suba cada .zip en el Portafolio de Medición, dentro de la carpeta del curso en la carpeta de su SO. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta.";
const TEXTOS = {
  causa: "La entrega coincidió con la semana de parciales.",
  accion: "Mover la entrega a la semana 10 y revisar el avance en clase.",
};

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
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13 «Mi siguiente paso»; se abre P2 «Mis secciones» antes de buscar la tarjeta.
  await irAMisSecciones(page);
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
});

test("La 701 y la 702 suben su export y declaran su análisis, y la 703 y la 704 siguen sin carga", async ({ page }) => {
  await subirYDeclarar(page, DOCENTE_701, "701");
  await subirYDeclarar(page, DOCENTE_702, "702");
});

test("Con la 703 y la 704 sin carga, el .zip del SO 6 no sale y P7 dice por qué", async ({ page }) => {
  const descargas: string[] = [];
  page.on("download", (d) => descargas.push(d.suggestedFilename()));
  await ingresar(page, COORDINACION, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  await expect(bloque).toHaveCount(1);
  // El bloque cuenta los R-17 listos con la ruta 17 y dice por qué falta cada uno de los otros.
  await expect(bloque).toContainText("2 de 4 secciones con R-17 listo.");
  await expect(bloque.getByRole("listitem").filter({ hasText: /^703 · / })).toContainText("Sin carga publicada.");
  await expect(bloque.getByRole("listitem").filter({ hasText: /^704 · / })).toContainText("Sin carga publicada.");
  await expect(bloque).toContainText(AYUDA);
  await expect(bloque).not.toContainText("que lleva el mismo nombre del .zip");
  // Con el campo so de la ruta 17 ya no hay botón del curso, solo uno por SO, y nada se dice antes de pedir el .zip.
  await expect(bloque.getByRole("button", { name: "Descargar los R-17 del curso (.zip)" })).toHaveCount(0);
  await expect(bloque.getByRole("button", { name: /^Descargar el \.zip del SO/ })).toHaveCount(1);
  await expect(bloque.getByRole("alert")).toHaveCount(0);
  await expect(bloque).toContainText("Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.");
  // Sin D-63 cerrada, ningún enlace sale del bloque.
  await expect(bloque.getByRole("link")).toHaveCount(0);
  await capturar(page, "P7_zip.png");

  const boton = bloque.getByRole("button", { name: BOTON });
  await expect(boton).toBeEnabled();
  const respuestaZip = page.waitForResponse((r) => r.url().includes("/api/resumen-curso/r17.zip"));
  await boton.click();
  // La cabecera X-ABET-R18 llega sin Access-Control-Expose-Headers, porque la API y el Front comparten origen (AD-399).
  const pedido = await respuestaZip;
  expect(new URL(pedido.url()).searchParams.get("so"), "so de la ruta 19").toBe(String(SO));
  expect(pedido.status()).toBe(409);
  expect(pedido.headers()["x-abet-r18"], "X-ABET-R18").toBe(CABECERA_R18);
  expect(pedido.headers()["content-disposition"], "Content-Disposition").toBeUndefined();
  expect(pedido.headers()["content-type"] ?? "").not.toContain("zip");
  // P7 escribe el motivo sin reescribirlo. Cambio del 2026-12-18 (spec 025, AD-476 y FR-347): la tarjeta trae siempre un solo «Ver el
  // R-18 del curso», el fijo de su cabecera, y el rechazo no suma otro bajo el error.
  await expect(bloque.getByRole("alert")).toHaveText(RECHAZO);
  await expect(boton).toBeEnabled();
  await expect(bloque.getByRole("button", { name: "Ver el R-18 del curso" })).toHaveCount(1);
  await capturar(page, "P7_zip_rechazado.png");
  expect(descargas, "archivos guardados").toEqual([]);

  // FR-268. El R-17 de cada sección con su R-17 listo sigue en la ruta 7 con el mismo so, con la misma carrera en B6.
  const ruta4 = (await (await page.request.get(`/api/secciones?periodo=${PERIODO}`)).json()) as {
    numero: string;
    carga_id: number | null;
  }[];
  for (const [i, numero] of ["701", "702"].entries()) {
    const cargaId = ruta4.find((s) => s.numero === numero)?.carga_id;
    expect(cargaId, `carga publicada de la ${numero}`).toBeTruthy();
    const ruta7 = await page.request.get(`/api/cargas/${cargaId}/r17.xlsx?so=${SO}`);
    expect(ruta7.status(), `ruta 7 de la ${numero}`).toBe(200);
    expect(ruta7.headers()["content-disposition"] ?? "").toContain(path.basename(R17_DE_SECCIONES[i]));
    const libro = Buffer.from(await ruta7.body());
    expect(libro.subarray(0, 2).toString(), `R-17 de la ${numero} es un libro`).toBe("PK");
    expect(celdasDelLibro(libro, HOJA_R17, ["B6"]).B6).toBe("Carrera de Ingeniería Industrial");
  }
});

test("Una segunda pulsación da el mismo rechazo y tampoco guarda nada", async ({ page }) => {
  const descargas: string[] = [];
  page.on("download", (d) => descargas.push(d.suggestedFilename()));
  await ingresar(page, COORDINACION, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  const respuestaZip = page.waitForResponse((r) => r.url().includes("/api/resumen-curso/r17.zip"));
  await bloque.getByRole("button", { name: BOTON }).click();
  expect((await respuestaZip).status()).toBe(409);
  await expect(bloque.getByRole("alert")).toHaveText(RECHAZO);
  expect(descargas, "archivos guardados").toEqual([]);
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
