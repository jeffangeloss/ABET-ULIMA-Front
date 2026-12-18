import { expect, test, type Locator, type Page } from "@playwright/test";
import { ARCHIVO_CLAVES, capturar, clave, ingresar, omitirProteccion } from "./comun";
import { modoDelHumo011 } from "./humo_011_variables";

// Humo del tablero de la spec 011 (enmienda del 2026-12-09): P8 «Resumen del curso» (US-180 y US-181), P9 «Histórico por profesor»
// (US-182) y P10 «Competencias por nivel» (US-183 y US-184). Las tres pantallas leen la ruta 28 una sola vez. Corre primero contra
// scripts/api_local.sh del Back y el Front de Vite del 5173, con
//   bash scripts/e2e.sh e2e/humo_tablero.spec.ts
// y ABET_CLAVES_ARCHIVO, la ruta del archivo de contraseñas que imprime api_local.sh (líneas «correo clave»). P8 lee las cargas de la
// 701 a la 703 que publica el ensayo de 5643 en 2026-1 de api_local.sh sin --quimica (con --quimica las sube antes
// e2e/humo_quimica.spec.ts) y compara la tabla y su fila Total con la ruta 20 y con el R-17 (ruta 13) de cada sección publicada. Solo
// lee, no sube nada. Corrió por primera vez contra la API local el 2026-12-09, con api_local.sh --sin-https y sin --quimica: 8 pruebas
// pasan y las 3 de la vista previa se omiten. Como la 701, la 702 y la 703 tienen 5 alumnos cada una, el 3,07 del Total no distingue
// el promedio ponderado del promedio de promedios; esa diferencia la cuidan tests/tablero/total_ponderado.test.tsx y los vectores de
// tests/tablero/vectores_redondeo.json.
//
// Contra la vista previa de la demostración (URL_FRONT de https) P9 solo afirma 2025-1 y 2025-2, que siembra la demostración, y P10
// afirma 2024-2 y, con HUMO_011_CON_2026_2=1, 2026-2 (SC-003). P8 corre solo en local.
//
// Cambio del 2026-12-18 (spec 026, T822). El tablero por rol (AD-443, AD-450 y FR-315) retiró de P8, P9 y P10 «Promedio Nota», «% Profesores Aprobados», la
// tabla con fila Total, el gráfico de columnas, la torta, el área y las líneas de aprobados, así que este humo ya no las cuenta: P8 cruza el porcentaje con
// nivel 3 o 4 con la ruta 20 y con el R-17 (la tarjeta y las filas de «Por profesor y sección»), P9 lee los gráficos pequeños por profesor y P10 la pieza
// única por nivel del curso en el plan y competencia. La ruta 28 trae ahora `indicadores` y la alcanza también el profesor, con sus secciones y sin nombres
// de docentes: su 403 pasa a su vista. El recorrido de las cuatro vistas y el cruce por cuenta están en e2e/humo_026.spec.ts.

const PERIODO = "2026-1";
const ASIGNATURA = "5643";
const COORDINACION = "coordinador.quimica@example.invalid";
const DOCENTE_701 = "docente701@example.invalid";
const LLEGADA_COORDINACION = /^(Avance del registro del curso|Secciones del curso)$/;
const CARRERA = "coordinacion@example.invalid";
const LLEGADA_CARRERA = /^(Avance del registro|Secciones de la carrera)$/;
const { vistaPrevia, con2026_2 } = modoDelHumo011(process.env);

/** Lo que el humo de P8 lee de cada sección de la ruta 20. */
interface SeccionDelResumen {
  numero: string;
  carga_id: number | null;
  pct_sobre_calificados: number | null;
  promedio_nivel: number | null;
}

/** Lo que el humo de P8 lee de cada PI de la ruta 20: sus secciones y las cifras del curso. */
interface IndicadorDelResumen {
  pi: string;
  secciones: SeccionDelResumen[];
  curso: { promedio_nivel: number | null; pct_sobre_calificados: number | null };
}

/** Las filas de la tabla oculta de una pieza, como listas de celdas. */
async function filasDe(pieza: Locator): Promise<string[][]> {
  return pieza.locator("table tbody tr").evaluateAll((filas) => filas.map((f) => [...f.querySelectorAll("th, td")].map((c) => (c.textContent ?? "").trim())));
}

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
});

// ---------------- P8 ----------------

test.describe("P8 · API local con la siembra de Química", () => {
  test.skip(vistaPrevia, "P8 se verifica solo contra la API local.");

  test("La coordinación del curso abre «Resumen del curso» y ve el tablero con una fila por sección", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    const menu = page.getByRole("navigation", { name: "Menú principal" });
    await menu.getByRole("button", { name: "Resumen del curso", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Resumen del curso", exact: true })).toBeVisible();
    await expect(menu.getByRole("button", { name: "Resumen del curso", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
    // La coordinación del curso alcanza una sola carrera, así que no hay selector de carrera.
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveCount(0);
    // Cambio del 2026-12-18 (spec 026, T822). Antes eran seis visuales; con un solo PI y varios profesores son la tarjeta de la meta y «Por profesor y sección».
    await expect(page.getByRole("figure")).toHaveCount(2);
    await expect(page.locator("figure[data-visual]")).toHaveCount(2);
    await expect(page.locator('figure[data-visual="meta"]')).toHaveCount(1);
    await expect(page.locator('figure[data-visual="por-profesor-y-seccion"]')).toHaveCount(1);
    // Una sola lectura de la ruta 28 y ningún correo en el tablero.
    const principal = await page.getByRole("main").innerText();
    expect(principal).not.toMatch(/@|example\.invalid/i);
    await capturar(page, "P8_coordinacion_quimica.png");
  });

  test("Las cifras de P8 coinciden con la ruta 20 y el porcentaje de cada sección con su R-17", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    // P8 nace con el periodo de la cabecera: se fija 2026-1, el de la siembra, para que las filas sean las de la ruta 20. Con varios
    // periodos la cabecera trae un selector «Periodo» (su nombre accesible suma el periodo elegido, por eso el patrón y no el nombre
    // exacto) y con uno solo escribe «Periodo 2026-1»: en los dos casos se afirma 2026-1 y, si es otro, el humo falla aquí y no lee
    // la fila de otro periodo.
    const cabecera = page.getByRole("banner");
    const selectorDePeriodo = cabecera.getByRole("combobox", { name: /^Periodo/ });
    if (await selectorDePeriodo.count()) {
      await selectorDePeriodo.selectOption(PERIODO);
      await expect(selectorDePeriodo).toHaveValue(PERIODO);
    } else {
      await expect(cabecera.getByText(`Periodo ${PERIODO}`, { exact: true })).toBeVisible();
    }
    const ruta20 = await page.request.get(`/api/resumen-curso?periodo=${PERIODO}&asignatura=${ASIGNATURA}`);
    expect(ruta20.status()).toBe(200);
    const resumen = (await ruta20.json()) as { indicadores: IndicadorDelResumen[] };
    const indicador = resumen.indicadores.find((i) => i.pi === "6.1");
    expect(indicador, "la ruta 20 trae el PI 6.1 de la siembra").toBeDefined();
    if (!indicador) return;
    const publicadas = indicador.secciones.filter((x) => x.carga_id !== null);
    expect(publicadas.length, "secciones con carga publicada. Corra antes e2e/humo_quimica.spec.ts").toBeGreaterThan(0);
    // Las cifras del curso del escenario: 3,07 y 80,0 (cálculo del contrato, no promedio de promedios).
    expect(indicador.curso.promedio_nivel).toBe(3.07);
    expect(indicador.curso.pct_sobre_calificados).toBe(80);

    const menu = page.getByRole("navigation", { name: "Menú principal" });
    await menu.getByRole("button", { name: "Resumen del curso", exact: true }).click();
    await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
    // Cambio del 2026-12-18 (spec 026, T822, AD-450). Sin segmentadores el porcentaje con nivel 3 o 4 de la tarjeta es el del curso en la ruta 20, y
    // el de cada sección de «Por profesor y sección» el de su fila y su R-17. «Promedio Nota» y el 3,07 salieron de P8 (AD-443), aunque la ruta 20
    // sigue trayendo promedio_nivel, que se afirma arriba como parte de la ruta 20.
    const tarjeta = page.locator('figure[data-visual="meta"]');
    const cifrasDeLaTarjeta = await filasDe(tarjeta);
    const porcentajeDelCurso = `${indicador.curso.pct_sobre_calificados!.toFixed(1).replace(".", ",")} %`;
    expect(cifrasDeLaTarjeta.find((f) => f[0] === "Con nivel 3 o 4")?.[1], "la tarjeta dice el porcentaje del curso de la ruta 20").toBe(porcentajeDelCurso);
    expect(cifrasDeLaTarjeta.find((f) => f[0] === "Con nivel 3 o 4")?.[1]).toBe("80,0 %");
    await expect(tarjeta.locator("[data-cifra]")).toHaveText(porcentajeDelCurso);

    const profesoresPorSeccion = new Map<string, string>(
      ((await (await page.request.get("/api/tablero")).json()) as { secciones: { periodo: string; numero: string; profesores: string[] }[] }).secciones
        .filter((s) => s.periodo === PERIODO)
        .map((s) => [s.numero, s.profesores[0]]),
    );
    const filas = await filasDe(page.locator('figure[data-visual="por-profesor-y-seccion"]'));
    expect(filas, "una fila por sección publicada").toHaveLength(publicadas.length);
    for (const seccion of publicadas) {
      const fila = filas.find((f) => f[0] === `${profesoresPorSeccion.get(seccion.numero)}, sección ${seccion.numero}`);
      expect(fila, `fila de la sección ${seccion.numero}`).toBeDefined();
      // Ruta 20: pct_sobre_calificados con uno decimal y coma.
      expect(fila![1]).toBe(`${seccion.pct_sobre_calificados!.toFixed(1).replace(".", ",")} %`);

      // El R-17 de la carga publicada, ruta 13, trae el mismo porcentaje del PI.
      const r17 = await page.request.get(`/api/cargas/${seccion.carga_id}/indicadores`);
      expect(r17.status()).toBe(200);
      const cuerpo = (await r17.json()) as { indicadores: { pi: string; pct_sobre_calificados: number | null }[] };
      const delPi = cuerpo.indicadores.find((i) => i.pi === indicador.pi);
      expect(delPi?.pct_sobre_calificados, `R-17 de la sección ${seccion.numero}`).toBe(seccion.pct_sobre_calificados);
    }

    // Lo que salió de P8 no vuelve: ni «Promedio Nota» ni el 3,07, ni una tabla con fila Total.
    const principal = await page.getByRole("main").innerText();
    expect(principal).not.toMatch(/Promedio Nota|3,07/);
    await expect(page.getByRole("figure", { name: "Promedio Nota", exact: true })).toHaveCount(0);
    await expect(page.getByRole("rowheader", { name: "Total", exact: true })).toHaveCount(0);
  });

  test("La ruta 20 trae solo su lista cerrada de claves y el profesor no la alcanza", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    const r = await page.request.get(`/api/resumen-curso?periodo=${PERIODO}&asignatura=${ASIGNATURA}`);
    expect(r.status()).toBe(200);
    const cuerpo = (await r.json()) as {
      indicadores: { curso: object; secciones: object[] }[];
    };
    expect(Object.keys(cuerpo).sort()).toEqual(["asignatura", "indicadores", "periodo"]);
    const indicador = cuerpo.indicadores[0];
    expect(Object.keys(indicador).sort()).toEqual(
      ["conteo_secciones", "curso", "meta_pct", "nivel_esperado", "pi", "provisional", "secciones", "so"],
    );
    expect(Object.keys(indicador.curso).sort()).toEqual(
      ["calificados", "en_meta", "estudiantes_por_nivel", "logrados", "pct_sobre_calificados", "promedio_nivel", "sin_evidencia", "total"],
    );
    expect(indicador.secciones).toHaveLength(4);
    expect(JSON.stringify(cuerpo)).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Ingreso" })).toBeVisible();
    await page.getByLabel("Correo").fill(DOCENTE_701);
    await page.getByLabel("Contraseña", { exact: true }).fill(clave(DOCENTE_701));
    await page.getByRole("button", { name: "Ingresar" }).click();
    // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291).
    await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso", exact: true })).toHaveCount(0);
    const prohibida = await page.request.get(`/api/resumen-curso?periodo=${PERIODO}&asignatura=${ASIGNATURA}`);
    expect(prohibida.status()).toBe(403);
    expect(await prohibida.json()).toMatchObject({ detail: "Esta página es de la Coordinación." });
  });

});

// ---------------- P9 ----------------

const PROFESOR_UNO = "Profesor Inventado Setecientos Uno";
const PROFESOR_DOS = "Profesor Inventado Setecientos Dos";
const PROFESOR_TRES = "Profesor Inventado Setecientos Tres";

async function abrirP9(page: Page) {
  await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await menu.getByRole("button", { name: "Histórico por profesor", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Histórico por profesor", exact: true })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Histórico por profesor", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("group", { name: "Tablero de Histórico por Profesor" })).toBeVisible();
}

/**
 * Las filas de la tabla de cifras de un gráfico pequeño, sin su encabezado, como listas de texto de celdas. La tabla de cada profesor
 * lleva su nombre en el pie `<caption>`, que dice «{título de la pieza}, {profesor}».
 */
async function cifrasDe(page: Page, profesor: string): Promise<string[][]> {
  const tabla = page.locator('figure[data-visual="pequenos"] table').filter({ has: page.locator("caption", { hasText: new RegExp(`, ${profesor}$`) }) });
  await expect(tabla, `una tabla de ${profesor}`).toHaveCount(1);
  return tabla.locator("tbody tr").evaluateAll((filas) => filas.map((f) => [...f.querySelectorAll("th, td")].map((c) => c.textContent ?? "")));
}

test.describe("P9 · API local con los datos de la demostración", () => {
  test.skip(vistaPrevia, "Las cifras de 2026-1 y el filtro de profesor se verifican solo contra la API local.");

  // Cambio del 2026-12-18 (spec 026, T822). Antes «ve los tres periodos por promedio y por aprobados, con solo sus dos gráficos» y el área y las líneas de
  // aprobados salieron de P9 (AD-443). Ahora es una sola pieza de gráficos pequeños, uno por profesor con su porcentaje con nivel 3 o 4 por periodo.
  test("La coordinación del curso ve un gráfico pequeño por profesor con su porcentaje con nivel 3 o 4 por periodo", async ({ page }) => {
    await abrirP9(page);
    await expect(page.getByRole("figure")).toHaveCount(1);
    await expect(page.locator('figure[data-visual="pequenos"]')).toHaveCount(1);
    expect(await cifrasDe(page, PROFESOR_UNO)).toEqual([["2025-1", "80,0 %", "En la meta"], ["2025-2", "75,0 %", "Debajo de la meta"], ["2026-1", "100,0 %", "En la meta"]]);
    expect(await cifrasDe(page, PROFESOR_DOS)).toEqual([["2025-1", "40,0 %", "Debajo de la meta"], ["2025-2", "80,0 %", "En la meta"], ["2026-1", "80,0 %", "En la meta"]]);
    expect(await cifrasDe(page, PROFESOR_TRES)).toEqual([["2025-2", "33,3 %", "Debajo de la meta"], ["2026-1", "60,0 %", "Debajo de la meta"]]);
    // Ni el promedio ni los aprobados: salieron de P9.
    const principal = await page.getByRole("main").innerText();
    expect(principal).not.toMatch(/Promedio de CALIFICACIÓN|Alumnos Aprobados|Alumnos Desaprobados/i);
    // Ningún correo en la página, fuera del de la cuenta que ingresó en la cabecera.
    expect(principal).not.toMatch(/@|example\.invalid/i);
  });

  test("Elegir un profesor deja su histórico en una línea y elegir otra vez el mismo vuelve a todos", async ({ page }) => {
    await abrirP9(page);
    const tablas = page.locator('figure[data-visual="pequenos"] table');
    await expect(tablas).toHaveCount(3);
    const profesor = page.locator('[data-segmentador="PROFESOR"]').getByRole("button", { name: PROFESOR_UNO, exact: true });
    await profesor.click();
    await expect(profesor).toHaveAttribute("aria-pressed", "true");
    // Con un solo profesor a la vista el curso es de uno (AD-441): los gráficos pequeños pasan a una sola línea, con los periodos de ese profesor.
    await expect(page.locator('figure[data-visual="pequenos"]')).toHaveCount(0);
    const linea = page.locator('figure[data-visual="linea"]');
    await expect(linea).toHaveCount(1);
    expect((await filasDe(linea)).map((f) => f[0])).toEqual(["2025-1", "2025-2", "2026-1"]);
    await profesor.click();
    await expect(profesor).toHaveAttribute("aria-pressed", "false");
    await expect(tablas).toHaveCount(3);
  });

  test("La ruta 28 trae su lista cerrada de claves y el profesor la alcanza solo con sus secciones y sin nombres", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    const r = await page.request.get("/api/tablero");
    expect(r.status()).toBe(200);
    const cuerpo = (await r.json()) as object;
    // Cambio del 2026-12-18 (spec 026, FR-310): la ruta 28 suma `indicadores`.
    expect(Object.keys(cuerpo).sort()).toEqual(["carrera", "carreras", "filas", "indicadores", "secciones"]);
    expect(JSON.stringify(cuerpo)).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    await ingresar(page, DOCENTE_701);
    // Cambio del 2026-12-18 (spec 026, FR-308 y FR-309). El 403 del profesor pasó a su vista: la ruta 28 lo deja pasar con sus secciones, `profesores`
    // vacía en cada una, y el menú le ofrece «Resumen de mis secciones» e «Histórico de mis secciones» y no el «Histórico por profesor» de la coordinación.
    const menu = page.getByRole("navigation", { name: "Menú principal" });
    await expect(menu.getByRole("button", { name: "Histórico por profesor", exact: true })).toHaveCount(0);
    await expect(menu.getByRole("button", { name: "Histórico de mis secciones", exact: true })).toBeVisible();
    const propia = await page.request.get("/api/tablero");
    expect(propia.status()).toBe(200);
    const delProfesor = (await propia.json()) as { secciones: { asignatura: string; numero: string; profesores: string[] }[] };
    expect(delProfesor.secciones.length).toBeGreaterThan(0);
    for (const seccion of delProfesor.secciones) expect(seccion.profesores, `profesores de la sección ${seccion.numero}`).toEqual([]);
    expect(JSON.stringify(delProfesor)).not.toMatch(/Profesor Inventado|@|subida_por|nombre_archivo|sha256/i);
    // Un profesor que abre #/historico lee su pantalla, y no la de la coordinación.
    await page.goto("/#/historico");
    await expect(page.getByRole("heading", { level: 1, name: "Histórico de mis secciones", exact: true })).toBeVisible();
  });
});

test.describe("P9 · Vista previa de la demostración", () => {
  test.skip(!vistaPrevia, "Corre solo con URL_FRONT de https.");

  // Cambio del 2026-12-18 (spec 026, T822). Antes afirmaba 2025-2 con 2,75 y 2025-1 con 2,70, el promedio que salió de P9. Las cifras por profesor de la
  // vista previa no se leyeron contra esa base, así que solo se afirma que la pieza trae periodos de la demostración.
  test("La coordinación del curso ve los periodos 2025-1 y 2025-2 en los gráficos pequeños", async ({ page }) => {
    await abrirP9(page);
    await expect(page.locator('figure[data-visual="pequenos"]')).toHaveCount(1);
    const periodos = await page.locator('figure[data-visual="pequenos"] table tbody th').allTextContents();
    expect(periodos.filter((p) => /^2025-[12]$/.test(p)).length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------- P10 ----------------

const ROTULO_P10 = "Competencias por nivel del curso en el plan";

async function abrirP10(page: Page) {
  await ingresar(page, CARRERA, LLEGADA_CARRERA);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await menu.getByRole("button", { name: ROTULO_P10, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: ROTULO_P10, exact: true })).toBeVisible();
  await expect(menu.getByRole("button", { name: ROTULO_P10, exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("group", { name: "Tablero de Resumen Competencias - Nivel" })).toBeVisible();
}

const segmentador = (page: Page, nombre: string) => page.locator(`[data-segmentador="${nombre}"]`);
/** Las filas de la pieza única de P10, que ordena de más lejos a más cerca de la meta (AD-444). */
const filasDeP10 = (page: Page) => filasDe(page.locator('figure[data-visual="competencias"]'));


test.describe("P10 · API local con los datos de la demostración", () => {
  test.skip(vistaPrevia, "Las cifras de 2026-2 y el color por rango se verifican solo contra la API local.");

  // Cambio del 2026-12-18 (spec 026, T822, AD-452). Antes «G4 en 2026-2 ordena la tabla por porcentaje, con color por rango y un Total» y la tabla con
  // fila Total, el color por rango y las cuatro piezas salieron de P10. Ahora es una sola pieza por nivel del curso en el plan y competencia, de más lejos
  // a más cerca de la meta, y sin el mosaico del PI ni el de SO.
  test("G4 en 2026-2 ordena la pieza única de menor a mayor porcentaje, sin tabla Total", async ({ page }) => {
    await abrirP10(page);
    // Empieza con todos los mosaicos sin elegir y sin selector de carrera, porque la cuenta alcanza una sola.
    for (const nombre of ["AÑO, CICLO", "Nivel del curso en el plan", "Competencia"]) {
      await expect(segmentador(page, nombre), `mosaico ${nombre}`).toBeVisible();
      await expect(segmentador(page, nombre).locator("[aria-pressed=true], [aria-checked=true]")).toHaveCount(0);
    }
    await expect(segmentador(page, "PI")).toHaveCount(0);
    await expect(segmentador(page, "SO")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveCount(0);
    await segmentador(page, "AÑO, CICLO").getByText("2026", { exact: true }).click();
    await segmentador(page, "Competencia").getByRole("button", { name: "G4", exact: true }).click();
    await expect(page.locator('figure[data-visual="competencias"]')).toHaveCount(1);
    await expect(page.getByRole("figure")).toHaveCount(1);
    expect(await filasDeP10(page)).toEqual([
      ["Inicial, G4 Trabajo colaborativo", "60,0 %", "Debajo de la meta"],
      ["Refuerzo, G4 Trabajo colaborativo", "80,0 %", "En la meta"],
      ["Logrado, G4 Trabajo colaborativo", "90,0 %", "En la meta"],
    ]);
    await expect(page.getByRole("rowheader", { name: "Total", exact: true })).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(/Promedio Nota|Profesores Aprobados|Aprobados y Desaprobados/i);
  });

  test("La ruta 28 trae su lista cerrada de claves y solo la coordinación de la carrera ve P10", async ({ page }) => {
    await ingresar(page, CARRERA, LLEGADA_CARRERA);
    const r28 = await page.request.get("/api/tablero");
    expect(r28.status()).toBe(200);
    const cuerpo = (await r28.json()) as { filas: object[] };
    expect(Object.keys(cuerpo).sort()).toEqual(["carrera", "carreras", "filas", "indicadores", "secciones"]);
    expect(JSON.stringify(cuerpo)).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    // La coordinación de un curso no ve el botón y, si abre #/competencias, lee que las competencias son de la carrera.
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: ROTULO_P10, exact: true })).toHaveCount(0);
    await page.goto("/#/competencias");
    await expect(page.getByText("Las competencias son de la coordinación de la carrera.")).toBeVisible();
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    // Cambio del 2026-12-18 (spec 026, FR-308). El profesor alcanza la ruta 28 (200, con sus secciones y sin nombres) y su vista es la suya: tampoco
    // tiene P10, y si abre #/competencias lee la misma frase.
    await ingresar(page, DOCENTE_701);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: ROTULO_P10, exact: true })).toHaveCount(0);
    const propia = await page.request.get("/api/tablero");
    expect(propia.status()).toBe(200);
    await page.goto("/#/competencias");
    await expect(page.getByText("Las competencias son de la coordinación de la carrera.")).toBeVisible();
  });
});

test.describe("P10 · Vista previa de la demostración", () => {
  test.skip(!vistaPrevia, "Corre solo con URL_FRONT de https.");

  test("En 2024-2 la pieza de G4 trae una combinación con su porcentaje", async ({ page }) => {
    await abrirP10(page);
    await segmentador(page, "AÑO, CICLO").getByText("2024", { exact: true }).click();
    await segmentador(page, "Competencia").getByRole("button", { name: "G4", exact: true }).click();
    const filas = await filasDeP10(page);
    expect(filas.some((f) => /^\d+,\d %$/.test(f[1]))).toBe(true);
  });

  test("En 2026-2 G4 trae 90,0 %, 80,0 % y 60,0 % si la siembra cargó Ambiental", async ({ page }) => {
    test.skip(!con2026_2, "La siembra pudo omitir las asignaturas de 2026-2: ponga HUMO_011_CON_2026_2=1 para afirmarlo.");
    await abrirP10(page);
    await segmentador(page, "AÑO, CICLO").getByText("2026", { exact: true }).click();
    await segmentador(page, "Competencia").getByRole("button", { name: "G4", exact: true }).click();
    const porcentajes = (await filasDeP10(page)).map((f) => f[1]);
    for (const pct of ["90,0 %", "80,0 %", "60,0 %"]) expect(porcentajes).toContain(pct);
  });
});
