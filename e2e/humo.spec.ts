import { expect, test } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  ARCHIVO_CLAVES,
  VISTA_PREVIA,
  capturar,
  celdasDelLibro,
  clasificarTodo,
  comprobarPestañasCompletas,
  elegirPi,
  conteosDeSintesis,
  exportInventado,
  guardaDeLocalhost,
  ingresar,
  irAMisSecciones,
  omitirProteccion,
  porcentajeDeP6,
  todasLasCeldas,
} from "./comun";

// Spec 005 (T046). Desde US-49 el R-17 sale solo con el análisis por indicador declarado, así que la carga con error
// deja el R-17 deshabilitado en P4 y con 409 en la ruta 7, y el reemplazo con el export correcto recorre «Cómo va su
// sección», escribe la causa y la acción de cada PI, declara y descarga un R-17 con un párrafo por PI en A y en B (SC-007).
// Corre contra la vista previa de develop después del despliegue del Back de la spec 005 (T062).
// Prueba de humo de P1 a P4 con la API real sobre un clúster desechable (api_local.sh) o contra la vista previa de
// develop. Las contraseñas se leen de ABET_CLAVES_ARCHIVO (e2e/comun.ts). Datos inventados. Necesita una API recién
// arrancada, porque la carga de la 410 se hace una sola vez (la huella repetida responde 200 y no recorre P4 con el
// rechazo).
const EXPORT_SIN_NIVEL = exportInventado("EXPORT_SIN_NIVEL", "export_inventado_410_sin_nivel.xlsx");
// Corte 2 (T085). El export correcto de la 410 reemplaza a la carga con el rechazo de fila del primer test.
const EXPORT_CORRECTO = exportInventado("EXPORT_CORRECTO", "sintetico_20262_450002_410.xlsx");
const DIR_CAPTURAS = process.env.DIR_CAPTURAS ?? "";
// Contra una vista previa de Vercel (T075), la base de Neon no tiene a docente.varias, así que el caso del 403 lo hace
// docente411, que tampoco tiene la 410 a su cargo.
const AJENO = VISTA_PREVIA
  ? { correo: "docente411@example.invalid", secciones: 1, captura: "P2_mis_secciones_docente411.png" }
  : { correo: "docente.varias@example.invalid", secciones: 3, captura: "P2_mis_secciones_docente_varias.png" };

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

let seccion410 = "";

// Spec 005. Los textos de prueba de la 410 (spec.md del Back), los tres OM, y los textos de pantalla de P4.
const TEXTOS_410: Record<string, { causa: string; accion: string }> = {
  "5.1": { causa: "La entrega coincidió con la semana de parciales.", accion: "Mover la entrega a la semana 10 y revisar el avance en clase." },
  "5.2": { causa: "Los grupos no recibieron la rúbrica antes de la entrega.", accion: "Publicar la rúbrica en la semana 8." },
  "5.3": { causa: "El trabajo en equipo se evaluó solo al final.", accion: "Revisar el trabajo en equipo en dos avances." },
};
const R17_SIN_DECLARAR = "El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.";
const R17_409 = "Complete la causa y la acción de cada indicador en la página de la carga antes de descargar el R-17.";

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
});

test("docente410 recorre P1, P2, P3 y P4", async ({ page }) => {
  await ingresar(page, "docente410@example.invalid");
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13 «Mi siguiente paso»; se abre P2 «Mis secciones» antes de buscar la tarjeta.
  await irAMisSecciones(page);

  // P2. La 410 de 450002, sin carga todavía.
  const tarjeta = page.getByRole("listitem").filter({ hasText: "450002" });
  await expect(tarjeta).toHaveCount(1);
  await expect(tarjeta).toContainText("410");
  await expect(tarjeta).toContainText("5.3");
  await capturar(page, "P2_mis_secciones_docente410.png");

  const respuesta = await page.request.get("/api/secciones");
  expect(respuesta.status()).toBe(200);
  const lista = (await respuesta.json()) as { seccion_id: string; numero: string; curso_codigo?: string }[];
  expect(lista).toHaveLength(1);
  seccion410 = String(lista[0].seccion_id);

  // P3. Subida del export con una celda sin nivel en la fila 3.
  await tarjeta.getByRole("button", { name: "Subir export" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  await page.locator("#archivo").setInputFiles(EXPORT_SIN_NIVEL);
  await capturar(page, "P3_subir_export.png");
  await page.getByRole("button", { name: "Subir", exact: true }).click();

  // P4. 11 leídas, 10 aceptadas, 1 rechazada, el rechazo de la fila 3 y el aviso de 5.3.
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("11 filas leídas, 10 aceptadas y 1 rechazada")).toBeVisible();

  const rechazos = page.getByRole("region", { name: "Rechazos" });
  await expect(rechazos).toContainText("Fila 3, PI 5.2, valor que no es un nivel de 1 a 4. La fila completa queda fuera, también de 5.1 y 5.3.");
  const avisos = page.getByRole("region", { name: "Avisos" });
  await expect(avisos).toContainText("PI 5.3. La columna declara 20 puntos y sus niveles están entre 1 y 4. Se cargó igual.");
  await capturar(page, "P4_resultado_con_rechazo_y_aviso.png");

  // Spec 005, US-49. Sin declaración, P4 deja el R-17 deshabilitado y la ruta 7 responde 409.
  await expect(page.getByRole("region", { name: "Cómo va su sección" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Descargar R-17" })).toBeDisabled();
  await expect(page.getByText(R17_SIN_DECLARAR)).toBeVisible();
  const carga = /#\/cargas\/(\d+)$/.exec(page.url())?.[1] ?? "";
  expect(carga).not.toBe("");
  const r17 = await page.request.get(`/api/cargas/${carga}/r17.xlsx`);
  expect(r17.status()).toBe(409);
  expect(await r17.json()).toEqual({ detail: R17_409 });
});

test(`${AJENO.correo} ve solo sus secciones y recibe 403 en la 410`, async ({ page }) => {
  await ingresar(page, AJENO.correo);
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13 «Mi siguiente paso»; se abre P2 «Mis secciones» antes de buscar la tarjeta.
  await irAMisSecciones(page);
  await expect(page.getByRole("listitem").filter({ hasText: "Subir export" })).toHaveCount(AJENO.secciones);
  await capturar(page, AJENO.captura);

  expect(seccion410).not.toBe("");
  const r = await page.request.post(`/api/secciones/${seccion410}/cargas`, {
    multipart: {
      archivo: { name: "x.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: readFileSync(EXPORT_SIN_NIVEL) },
    },
  });
  expect(r.status()).toBe(403);
  expect(await r.json()).toEqual({ detail: "La sección no está a su cargo." });
});

test("docente410 reemplaza en P5 la carga con el rechazo de fila por el export correcto", async ({ page }) => {
  await ingresar(page, "docente410@example.invalid");

  // P5. La 410 de 450002 tiene vigente la carga con error que subió el primer test.
  const cabecera = page.getByRole("banner");
  await cabecera.getByRole("button", { name: "Cargas", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cargas" })).toBeVisible();
  const seccion = page.getByRole("region").filter({ hasText: /450002 .*sección 410, / });
  await expect(seccion).toHaveCount(1);
  const vigente = seccion.getByRole("listitem").filter({ hasText: "Vigente" });
  await expect(vigente).toHaveCount(1);
  await vigente.getByRole("button", { name: "Reemplazar carga" }).click();

  // P3 en modo reemplazo, con el export correcto.
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  await expect(page.getByText(/^Reemplaza a la carga \d+, la publicada de esta sección\.$/)).toBeVisible();
  await page.locator("#archivo").setInputFiles(EXPORT_CORRECTO);
  await page.getByRole("button", { name: "Subir", exact: true }).click();

  // P4. La carga nueva, sin rechazos.
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("11 filas leídas, 11 aceptadas y 0 rechazadas")).toBeVisible();

  // Spec 005, US-46. Los tres PI de la 410 en rojo, con sus cifras del R-17 (escenario 1 de US-45).
  const comoVa = page.getByRole("region", { name: "Cómo va su sección" });
  for (const [pi, fraccion, logro] of [["5.1", "7 de 11", "63,6 %"], ["5.2", "7 de 11", "63,6 %"], ["5.3", "8 de 11", "72,7 %"]]) {
    const fila = comoVa.getByRole("row").filter({ has: page.getByRole("rowheader", { name: pi, exact: true }) });
    await expect(fila).toContainText(fraccion);
    await expect(fila).toContainText(logro);
    await expect(fila).toContainText("Debajo de la meta");
  }

  // Spec 005, US-47 y US-48. Un bloque por PI con su hallazgo y el rótulo de la OM, y el borrador que se guarda solo. La
  // carga con error del primer test no tiene texto, así que la carga nueva no hereda nada (US-54).
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  // Spec 017, T054. Una categoría en la causa y otra en la acción de cada PI, antes de los textos, porque «Guardar declaración» las exige.
  await clasificarTodo(analisis);
  for (const pi of ["5.1", "5.2", "5.3"]) {
    const bloque = await elegirPi(analisis, pi);
    await expect(bloque.getByRole("heading", { name: `${pi} · Oportunidad de mejora` })).toBeVisible();
    const logro = pi === "5.3" ? "72,7" : "63,6";
    await expect(bloque.getByText(`${pi}: ${logro} % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.`, { exact: true })).toBeVisible();
    await bloque.getByLabel("Causa probable").fill(TEXTOS_410[pi].causa);
    await bloque.getByLabel("Acción de mejora").fill(TEXTOS_410[pi].accion);
  }
  await analisis.getByLabel("Acción de mejora").last().blur();
  await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Descargar R-17" })).toBeDisabled();
  await capturar(page, "P4_analisis_por_indicador.png");
  await comprobarPestañasCompletas(analisis);
  await analisis.getByRole("button", { name: "Guardar declaración" }).click();
  await expect(analisis.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
  await expect(analisis.getByText("Propuesta", { exact: true })).toHaveCount(3);

  // R-17 de la carga nueva, con un párrafo por PI en los recuadros A (B29) y B (B34), en el orden del plan (US-50).
  const descarga = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar R-17" }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toMatch(/^R017_450002_410_2026-2.*\.xlsx$/);
  const libro = readFileSync(await archivo.path());
  expect(libro.subarray(0, 2).toString()).toBe("PK");
  const recuadros = celdasDelLibro(libro, "Cursos de Carrera", ["B29", "B34"]);
  const parrafos = (que: "causa" | "accion") =>
    ["5.1", "5.2", "5.3"].map((pi) => `PI ${pi} · Oportunidad de mejora\n${TEXTOS_410[pi][que]}`).join("\n\n");
  expect(recuadros.B29).toBe(parrafos("causa"));
  expect(recuadros.B34).toBe(parrafos("accion"));
  // Con el nombre que fija la API, porque herramientas_neon/revisar_r17.py coteja su sufijo _PROVISIONAL con el título.
  if (DIR_CAPTURAS) {
    const carpeta = path.join(DIR_CAPTURAS, "reemplazo");
    mkdirSync(carpeta, { recursive: true });
    await archivo.saveAs(path.join(carpeta, archivo.suggestedFilename()));
  }

  // P5 otra vez, con la carga nueva vigente y la anterior reemplazada.
  await cabecera.getByRole("button", { name: "Cargas", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cargas" })).toBeVisible();
  await expect(seccion.getByText(/^Vigente, reemplaza a la carga \d+$/)).toBeVisible();
  await expect(seccion.getByText(/^Reemplazada por la carga \d+$/)).toBeVisible();
  await capturar(page, "P5_cargas_reemplazo.png");
});

// Spec 004 (T043). P6 muestra las cifras del R-17 de la carga vigente de la 410, la del reemplazo del test anterior, y el
// profesor ajeno no ve la 410 en su P6. En la vista previa el ajeno es docente411, porque docente.varias no existe en Neon.
const BLOQUE_II = [24, 25, 26];
const LOGRADO = "¡Felicidades! Logró alcanzar el indicador. Lo animamos a seguir mejorando con nuevas iniciativas.";

test("docente410 ve en P6 las cifras del R-17 de su carga de la 410", async ({ page }) => {
  await ingresar(page, "docente410@example.invalid");
  await page.getByRole("banner").getByRole("button", { name: "Ver mis logros por SO" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)" })).toBeVisible();
  const secciones = page.getByRole("region", { name: "Secciones" });
  await expect(secciones).toContainText("Resultados provisionales.");
  // Spec 005, J-32. P6 lleva a P4, el único lugar del R-17, que ya tiene la declaración del test anterior.
  await secciones.getByRole("button", { name: "Ver el resultado de la carga de la sección 410 de 450002" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  const enlace = page.getByRole("link", { name: "Descargar R-17" });
  await expect(enlace).toBeVisible();
  const destino = (await enlace.getAttribute("href")) ?? "";
  expect(destino).toMatch(/^\/api\/cargas\/\d+\/r17\.xlsx$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)" })).toBeVisible();

  // El R-17 de esa misma carga, con el bloque II en B24:H26 de la hoja «Cursos de Carrera».
  const libro = await page.request.get(destino);
  expect(libro.status()).toBe(200);
  const celdas = celdasDelLibro(
    Buffer.from(await libro.body()),
    "Cursos de Carrera",
    BLOQUE_II.flatMap((f) => [`B${f}`, `E${f}`, `G${f}`, `H${f}`]),
  );
  const so5 = page.getByRole("region", { name: "SO 5" });
  for (const fila of BLOQUE_II) {
    const pi = celdas[`B${fila}`];
    expect(pi, `B${fila}`).toMatch(/^5\.\d+$/);
    const logro = Math.round(1000 * Number(celdas[`E${fila}`])) / 10;
    const metaDelLibro = Math.round(1000 * Number(celdas[`G${fila}`])) / 10;
    const estado = celdas[`H${fila}`] === LOGRADO ? "En la meta" : "Debajo de la meta";
    const enP6 = so5.getByRole("listitem").filter({ hasText: `${pi} · Sección 410 de 450002 · ` });
    await expect(enP6).toHaveCount(1);
    await expect(enP6.locator("p").first()).toHaveText(
      new RegExp(`^${pi!.replace(".", "\\.")} · Sección 410 de 450002 · ${porcentajeDeP6(logro)} \\(\\d+ de \\d+\\) · ${estado}$`),
    );
    await expect(enP6).toContainText(`Meta ${metaDelLibro.toFixed(0)} %`);
  }
  await capturar(page, "P6_mis_logros_docente410.png");
});

test(`${AJENO.correo} no ve la 410 en su P6`, async ({ page }) => {
  await ingresar(page, AJENO.correo);
  await page.getByRole("banner").getByRole("button", { name: "Ver mis logros por SO" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)" })).toBeVisible();
  const secciones = page.getByRole("region", { name: "Secciones" });
  await expect(secciones).toBeVisible();
  await expect(secciones.getByRole("listitem")).toHaveCount(AJENO.secciones);
  await expect(page.getByRole("main")).not.toContainText("Sección 410 de 450002");
  const respuesta = await page.request.get("/api/resultados");
  expect(respuesta.status()).toBe(200);
  const cuerpo = (await respuesta.json()) as { secciones: { seccion_id: number; numero: string; asignatura: { codigo: string } }[] };
  expect(cuerpo.secciones.map((s) => String(s.seccion_id))).not.toContain(seccion410);
  expect(cuerpo.secciones.some((s) => s.numero === "410" && s.asignatura.codigo === "450002")).toBe(false);
  await capturar(page, AJENO.captura.replace("P2_mis_secciones", "P6_mis_logros"));
});

// Spec 017, T056 (US-156 y FR-058). Humo de la clasificación y de la síntesis: el profesor inventado de la 410 clasifica los tres
// PI, declara, y la coordinación inventada descarga el R-18 y lee «Resumen por categorías». Corre solo con HUMO_017=1, sobre una API
// local recién arrancada (scripts/api_local.sh del Back, clúster desechable) y con --grep "US-156", porque sube la carga de la
// 410 y declara una sola vez. EXIGIR_CLASIFICACION («0» o «1») es el mismo valor con que arrancó la API. La cuenta de la
// coordinación es coordinacion@example.invalid, la que crea api_local.sh.
// Una declaración no se borra, así que con HUMO_017=1 la guarda de localhost corre al cargar este archivo: si URL_FRONT o
// URL_API no son de esta máquina, Playwright termina con el error antes de abrir el navegador y no corre ninguna prueba.
const HUMO_017 = process.env.HUMO_017 === "1";
const EXIGIR = process.env.EXIGIR_CLASIFICACION ?? "";
if (HUMO_017) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
  if (!["0", "1"].includes(EXIGIR)) throw new Error("EXIGIR_CLASIFICACION debe ser 0 o 1, el valor con que arrancó la API local.");
}
const COORDINACION = "coordinacion@example.invalid";
// coordinacion@example.invalid tiene alcance de carrera en la base de api_local.sh, así que llega a «Avance del registro»;
// la expresión admite también la llegada de una cuenta con alcance de curso.
const LLEGADA_COORDINACION = /^(Avance del registro( del curso)?|Secciones (de la carrera|del curso))$/;
// Spec 022, T355. P8 ofrece «Ver el R-18 del curso», que lleva a P12, y la descarga es «Descargar el R-18» de P12.
const ENTRADA_R18 = "Ver el R-18 del curso";
const BOTON_R18 = "Descargar el R-18";
const ESPERA_R18 = 30_000;

test.describe("US-156 · Guarda del humo de la clasificación", () => {
  test("La guarda acepta solo localhost, 127.0.0.1 y ::1 y no repite la dirección rechazada", async () => {
    expect(guardaDeLocalhost({}).ok).toBe(true);
    expect(guardaDeLocalhost({ URL_FRONT: "http://localhost:5173", URL_API: "http://127.0.0.1:8000" }).ok).toBe(true);
    expect(guardaDeLocalhost({ URL_FRONT: "http://[::1]:5173" }).ok).toBe(true);
    for (const malo of ["https://abet-ulima-front.vercel.app", "http://localhost.example.com:5173", "http://192.168.1.5:5173", "no es una url"]) {
      const r = guardaDeLocalhost({ URL_FRONT: malo });
      expect(r.ok, malo).toBe(false);
      if (!r.ok) {
        expect(r.mensaje).toContain("URL_FRONT");
        expect(r.mensaje).not.toContain(malo);
      }
    }
    const api = guardaDeLocalhost({ URL_FRONT: "http://localhost:5173", URL_API: "https://api.example.com" });
    expect(api.ok).toBe(false);
    if (!api.ok) expect(api.mensaje).toContain("URL_API");
  });
});

test.describe("US-156 · Del borrador clasificado al R-18 con síntesis", () => {
  test.skip(!HUMO_017, "Corre solo con HUMO_017=1 sobre una API local recién arrancada.");
  test.describe.configure({ mode: "serial" });

  let carga = "";

  test("docente410 sube el export correcto y abre P4 con la carga PUBLICADA", async ({ page }) => {
    await ingresar(page, "docente410@example.invalid");
    // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13 «Mi siguiente paso»; se abre P2 «Mis secciones» antes de buscar la tarjeta.
    await irAMisSecciones(page);
    const tarjeta = page.getByRole("listitem").filter({ hasText: "450002" });
    await expect(tarjeta).toHaveCount(1);
    await tarjeta.getByRole("button", { name: "Subir export" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
    await page.locator("#archivo").setInputFiles(EXPORT_CORRECTO);
    await page.getByRole("button", { name: "Subir", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
    await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
    carga = /#\/cargas\/(\d+)$/.exec(page.url())?.[1] ?? "";
    expect(carga).not.toBe("");
  });

  test("Con la exigencia encendida un PI sin clasificar no se declara desde la pantalla", async ({ page }) => {
    test.skip(EXIGIR !== "1", "Solo con EXIGIR_CLASIFICACION igual a 1.");
    const declaraciones: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && new URL(r.url()).pathname.endsWith("/mejora/declaracion")) declaraciones.push(r.url());
    });
    await ingresar(page, "docente410@example.invalid");
    await page.goto(`/#/cargas/${carga}`);
    const analisis = page.getByRole("region", { name: "Análisis por indicador" });
    await clasificarTodo(analisis);
    // La acción de 5.3 queda sin categoría.
    const accion53 = (await elegirPi(analisis, "5.3")).getByRole("group", { name: /^Categorías de la acción de / });
    await accion53.getByRole("checkbox", { name: "Metodología", exact: true }).uncheck();
    await expect(accion53.getByRole("checkbox", { checked: true })).toHaveCount(0);
    for (const pi of ["5.1", "5.2", "5.3"]) {
      const bloque = await elegirPi(analisis, pi);
      await bloque.getByLabel("Causa probable").fill(TEXTOS_410[pi].causa);
      await bloque.getByLabel("Acción de mejora").fill(TEXTOS_410[pi].accion);
    }
    await analisis.getByLabel("Acción de mejora").last().blur();
    await expect(analisis.getByRole("button", { name: "Guardar declaración" })).toBeDisabled();
    expect(declaraciones, "peticiones POST a la declaración").toEqual([]);
  });

  test("docente410 clasifica los tres PI, declara y ve la declaración con sus insignias", async ({ page }) => {
    const respuestas: number[] = [];
    page.on("response", (r) => {
      if (r.request().method() === "POST" && new URL(r.url()).pathname.endsWith("/mejora/declaracion")) respuestas.push(r.status());
    });
    await ingresar(page, "docente410@example.invalid");
    await page.goto(`/#/cargas/${carga}`);
    const analisis = page.getByRole("region", { name: "Análisis por indicador" });
    await clasificarTodo(analisis);
    // 5.1. «Alumnos» en la causa (de clasificarTodo) y «Metodología» y «Contenido» en la acción.
    const accion51 = (await elegirPi(analisis, "5.1")).getByRole("group", { name: /^Categorías de la acción de / });
    await accion51.getByRole("checkbox", { name: "Contenido", exact: true }).check();
    for (const pi of ["5.1", "5.2", "5.3"]) {
      const bloque = await elegirPi(analisis, pi);
      await bloque.getByLabel("Causa probable").fill(TEXTOS_410[pi].causa);
      await bloque.getByLabel("Acción de mejora").fill(TEXTOS_410[pi].accion);
    }
    await analisis.getByLabel("Acción de mejora").last().blur();
    await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
    await comprobarPestañasCompletas(analisis);
    await analisis.getByRole("button", { name: "Guardar declaración" }).click();
    await expect(analisis.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
    expect(respuestas, "respuestas de la declaración").toEqual([201]);

    await elegirPi(analisis, "5.1");
    const insignias51 = analisis.getByRole("group", { name: "Categorías declaradas de 5.1" });
    await expect(insignias51.getByText("Alumnos", { exact: true })).toBeVisible();
    await expect(insignias51.getByText("Metodología", { exact: true })).toBeVisible();
    await expect(insignias51.getByText("Contenido", { exact: true })).toBeVisible();
    for (const pi of ["5.2", "5.3"]) {
      await elegirPi(analisis, pi);
      const insignias = analisis.getByRole("group", { name: `Categorías declaradas de ${pi}` });
      await expect(insignias.getByText("Alumnos", { exact: true })).toBeVisible();
      await expect(insignias.getByText("Metodología", { exact: true })).toBeVisible();
    }
    await capturar(page, "P4_declaracion_con_insignias_017.png");
  });

  test("La coordinación descarga el R-18 y «Resumen por categorías» cuenta las categorías declaradas", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Resumen (del curso|de la carrera)$/ }).click();
    // Cambio del 2026-12-18 (spec 026, T822, AD-453). Sin un curso elegido, la coordinación de la carrera lee «Resumen de la carrera»; con uno, «Resumen del curso».
    await expect(page.getByRole("heading", { level: 1, name: /^Resumen (del curso|de la carrera)$/ })).toBeVisible();
    // P8 nuevo: el periodo es el de la cabecera, que debe ser 2026-2, y el curso se elige en el segmentador «CURSO» con su clave
    // (data-clave es el código de la asignatura; el rótulo es su nombre). Escribir el hash tras abrir P8 desde el menú no vale: la
    // memoria del tablero repone lo que P8 tenía y no el curso del enlace. Con un solo curso y un solo periodo a la vista, P8 ofrece
    // la entrada al R-18.
    const periodo = page.getByLabel("Periodo");
    if (await periodo.count()) await periodo.selectOption("2026-2");
    await page.locator('[data-segmentador="CURSO"]').locator('[data-clave="450002"]').click();
    await expect(page.getByRole("button", { name: ENTRADA_R18 })).toBeVisible({ timeout: ESPERA_R18 });
    await page.getByRole("button", { name: ENTRADA_R18 }).click();
    await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: BOTON_R18 })).toBeVisible({ timeout: ESPERA_R18 });

    const descarga = page.waitForEvent("download", { timeout: ESPERA_R18 });
    await page.getByRole("button", { name: BOTON_R18 }).click();
    const archivo = await descarga;
    const libro = readFileSync(await archivo.path());
    expect(libro.subarray(0, 2).toString()).toBe("PK");
    // Como el R-17 del reemplazo, el R-18 queda junto a las capturas, con el nombre que fija la API, para revisarlo a mano.
    if (DIR_CAPTURAS) {
      const carpeta = path.join(DIR_CAPTURAS, "sintesis");
      mkdirSync(carpeta, { recursive: true });
      await archivo.saveAs(path.join(carpeta, archivo.suggestedFilename()));
    }

    const conteos = conteosDeSintesis(todasLasCeldas(libro, "Resumen por categorías"), "5.1");
    const causas = conteos["Oportunidad de mejora · Causas"];
    const acciones = conteos["Oportunidad de mejora · Acciones"];
    expect(causas["Alumnos"], "Alumnos en las causas de 5.1").toBe("1");
    expect(causas["Metodología"], "Metodología en las causas de 5.1").toBe("0");
    expect(causas["Sin clasificar"], "Sin clasificar en las causas de 5.1").toBe("0");
    expect(causas["Textos"], "Textos en las causas de 5.1").toBe("1");
    expect(acciones["Metodología"], "Metodología en las acciones de 5.1").toBe("1");
    expect(acciones["Contenido"], "Contenido en las acciones de 5.1").toBe("1");
    expect(acciones["Alumnos"], "Alumnos en las acciones de 5.1").toBe("0");
    expect(conteos["Buena práctica · Causas"]["Textos"], "Textos de buena práctica en 5.1").toBe("0");
  });
});
