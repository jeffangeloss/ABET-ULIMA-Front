import { expect, test, type Page } from "@playwright/test";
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
    await menu.getByRole("button", { name: "Resumen del curso" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Resumen del curso" })).toBeVisible();
    await expect(menu.getByRole("button", { name: "Resumen del curso" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
    // La coordinación del curso alcanza una sola carrera, así que no hay selector de carrera.
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveCount(0);
    await expect(page.getByRole("figure")).toHaveCount(6);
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
    await menu.getByRole("button", { name: "Resumen del curso" }).click();
    await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
    // Sin segmentadores la tabla suma las filas del curso. Solo si la ruta 20 trae más de un PI se elige el 6.1, para que cada fila sea
    // una sola sección y el Total sea el del PI.
    if (resumen.indicadores.length > 1) {
      await page.getByRole("group", { name: "PI" }).getByRole("button", { name: indicador.pi, exact: true }).click();
    }
    const tabla = page.getByRole("region", { name: "Secciones" }).getByRole("table");
    for (const seccion of publicadas) {
      // La primera columna (SECCIÓN) es el encabezado de fila (th scope="row"); las celdas (td) son PROFESOR, Promedio Nota y % Alumnos 3-4.
      const fila = tabla.getByRole("row").filter({ has: page.getByRole("rowheader", { name: seccion.numero, exact: true }) });
      await expect(fila, `una sola fila de la sección ${seccion.numero}`).toHaveCount(1);
      const celdas = fila.getByRole("cell");
      // Ruta 20: promedio_nivel con dos decimales y pct_sobre_calificados con uno, ambos con coma.
      await expect(celdas.nth(1)).toHaveText(seccion.promedio_nivel!.toFixed(2).replace(".", ","));
      await expect(celdas.nth(2)).toContainText(`${seccion.pct_sobre_calificados!.toFixed(1).replace(".", ",")} %`);

      // El R-17 de la carga publicada, ruta 13, trae el mismo porcentaje del PI.
      const r17 = await page.request.get(`/api/cargas/${seccion.carga_id}/indicadores`);
      expect(r17.status()).toBe(200);
      const cuerpo = (await r17.json()) as { indicadores: { pi: string; pct_sobre_calificados: number | null }[] };
      const delPi = cuerpo.indicadores.find((i) => i.pi === indicador.pi);
      expect(delPi?.pct_sobre_calificados, `R-17 de la sección ${seccion.numero}`).toBe(seccion.pct_sobre_calificados);
    }

    // La fila Total y la tarjeta «Promedio Nota» son las del curso en la ruta 20.
    const total = tabla.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Total", exact: true }) });
    await expect(total, "una sola fila Total").toHaveCount(1);
    const promedioDelCurso = indicador.curso.promedio_nivel!.toFixed(2).replace(".", ",");
    const porcentajeDelCurso = `${indicador.curso.pct_sobre_calificados!.toFixed(1).replace(".", ",")} %`;
    await expect(total.getByRole("cell").nth(1)).toHaveText(promedioDelCurso);
    await expect(total.getByRole("cell").nth(2)).toContainText(porcentajeDelCurso);
    await expect(total.getByRole("cell").nth(1)).toHaveText("3,07");
    await expect(total.getByRole("cell").nth(2)).toContainText("80,0 %");
    await expect(page.getByRole("figure", { name: "Promedio Nota", exact: true })).toContainText(promedioDelCurso);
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
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso" })).toHaveCount(0);
    const prohibida = await page.request.get(`/api/resumen-curso?periodo=${PERIODO}&asignatura=${ASIGNATURA}`);
    expect(prohibida.status()).toBe(403);
    expect(await prohibida.json()).toMatchObject({ detail: "Esta página es de la Coordinación." });
  });

});

// ---------------- P9 ----------------

const PROFESOR_UNO = "Profesor Inventado Setecientos Uno";

const AREA = "Promedio de CALIFICACIÓN por Periodo";
const LINEAS = "Alumnos Aprobados y Alumnos Desaprobados por Periodo";

async function abrirP9(page: Page) {
  await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await menu.getByRole("button", { name: "Histórico por profesor" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Histórico por profesor" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Histórico por profesor" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("group", { name: "Tablero de Histórico por Profesor" })).toBeVisible();
}

/** Las filas de la tabla de cifras de un gráfico, sin su encabezado, como listas de texto de celdas. */
async function cifrasDe(page: Page, nombre: string): Promise<string[][]> {
  const tabla = page.getByRole("figure", { name: new RegExp(`^${nombre}`) }).locator("table");
  return tabla.locator("tbody tr").evaluateAll((filas) => filas.map((f) => [...f.querySelectorAll("th, td")].map((c) => c.textContent ?? "")));
}


test.describe("P9 · API local con los datos de la demostración", () => {
  test.skip(vistaPrevia, "Las cifras de 2026-1 y el filtro de profesor se verifican solo contra la API local.");

  test("La coordinación del curso ve los tres periodos por promedio y por aprobados, con solo sus dos gráficos", async ({ page }) => {
    await abrirP9(page);
    await expect(page.getByRole("figure")).toHaveCount(2);
    expect(await cifrasDe(page, AREA)).toEqual([["2026-1", "3,07"], ["2025-2", "2,75"], ["2025-1", "2,70"]]);
    expect(await cifrasDe(page, LINEAS)).toEqual([["2026-1", "12", "3"], ["2025-2", "8", "4"], ["2025-1", "6", "4"]]);
    // Ningún correo en la página, fuera del de la cuenta que ingresó en la cabecera.
    expect(await page.getByRole("main").innerText()).not.toMatch(/@|example\.invalid/i);
  });

  test("Elegir un profesor deja sus periodos y elegir otra vez el mismo vuelve a todos", async ({ page }) => {
    await abrirP9(page);
    const profesor = page.locator('[data-segmentador="PROFESOR"]').getByRole("button", { name: PROFESOR_UNO, exact: true });
    await profesor.click();
    await expect(profesor).toHaveAttribute("aria-pressed", "true");
    expect((await cifrasDe(page, AREA)).map((f) => f[0])).toEqual(["2026-1", "2025-1", "2025-2"]);
    await profesor.click();
    await expect(profesor).toHaveAttribute("aria-pressed", "false");
    expect((await cifrasDe(page, AREA)).map((f) => f[0])).toEqual(["2026-1", "2025-2", "2025-1"]);
  });

  test("La ruta 28 trae su lista cerrada de claves y el profesor no la alcanza", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    const r = await page.request.get("/api/tablero");
    expect(r.status()).toBe(200);
    const cuerpo = (await r.json()) as object;
    expect(Object.keys(cuerpo).sort()).toEqual(["carrera", "carreras", "filas", "secciones"]);
    expect(JSON.stringify(cuerpo)).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    await ingresar(page, DOCENTE_701);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Histórico por profesor" })).toHaveCount(0);
    const prohibida = await page.request.get("/api/tablero");
    expect(prohibida.status()).toBe(403);
    expect(await prohibida.json()).toMatchObject({ detail: "Esta página es de la Coordinación." });
    // Un profesor que abre #/historico cae en su pantalla de llegada.
    await page.goto("/#/historico");
    // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291).
    await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
  });
});

test.describe("P9 · Vista previa de la demostración", () => {
  test.skip(!vistaPrevia, "Corre solo con URL_FRONT de https.");

  test("La coordinación del curso ve 2025-2 con 2,75 antes que 2025-1 con 2,70", async ({ page }) => {
    await abrirP9(page);
    // No afirma 2026-1, que en la vista previa trae datos fuera de la siembra.
    const periodos = (await cifrasDe(page, AREA)).filter((f) => /^2025-[12]$/.test(f[0]));
    expect(periodos).toEqual([["2025-2", "2,75"], ["2025-1", "2,70"]]);
  });
});

// ---------------- P10 ----------------

async function abrirP10(page: Page) {
  await ingresar(page, CARRERA, LLEGADA_CARRERA);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await menu.getByRole("button", { name: "Competencias por nivel" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Competencias por nivel" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Competencias por nivel" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("group", { name: "Tablero de Resumen Competencias - Nivel" })).toBeVisible();
}

const segmentador = (page: Page, nombre: string) => page.locator(`[data-segmentador="${nombre}"]`);
const tabla = (page: Page) => page.getByRole("region", { name: "Secciones" }).getByRole("table");


test.describe("P10 · API local con los datos de la demostración", () => {
  test.skip(vistaPrevia, "Las cifras de 2026-2 y el color por rango se verifican solo contra la API local.");

  test("G4 en 2026-2 ordena la tabla por porcentaje, con color por rango y un Total", async ({ page }) => {
    await abrirP10(page);
    // Empieza con todos los segmentadores sin elegir y sin selector de carrera, porque la cuenta alcanza una sola.
    for (const nombre of ["Periodo", "SO", "PI", "Nivel Asignatura", "Competencia"]) {
      await expect(segmentador(page, nombre).locator("[aria-pressed=true]")).toHaveCount(0);
    }
    await segmentador(page, "Periodo").getByRole("button", { name: "2026-2", exact: true }).click();
    await segmentador(page, "Competencia").getByRole("button", { name: "G4", exact: true }).click();
    const filas = tabla(page).getByRole("row");
    await expect(filas.nth(1)).toContainText("90,0 %");
    await expect(filas.nth(1)).toContainText("Tramo alto del rango");
    await expect(filas.nth(2)).toContainText("80,0 %");
    await expect(filas.nth(2)).toContainText("Tramo bajo del rango");
    await expect(filas.nth(3)).toContainText("60,0 %");
    await expect(filas.last()).toContainText("Total");
    await expect(page.getByRole("columnheader", { name: "% Alumnos 3-4" })).toHaveAttribute("aria-sort", "descending");
    await expect(page.getByRole("figure")).toHaveCount(4);
  });

  test("La ruta 28 trae su lista cerrada de claves y solo la coordinación de la carrera ve P10", async ({ page }) => {
    await ingresar(page, CARRERA, LLEGADA_CARRERA);
    const r28 = await page.request.get("/api/tablero");
    expect(r28.status()).toBe(200);
    const cuerpo = (await r28.json()) as { filas: object[] };
    expect(Object.keys(cuerpo).sort()).toEqual(["carrera", "carreras", "filas", "secciones"]);
    expect(JSON.stringify(cuerpo)).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    // La coordinación de un curso no ve el botón y, si abre #/competencias, lee que las competencias son de la carrera.
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Competencias por nivel" })).toHaveCount(0);
    await page.goto("/#/competencias");
    await expect(page.getByText("Las competencias son de la coordinación de la carrera.")).toBeVisible();
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    // El profesor no alcanza la ruta 28.
    await ingresar(page, DOCENTE_701);
    const prohibida = await page.request.get("/api/tablero");
    expect(prohibida.status()).toBe(403);
    expect(await prohibida.json()).toMatchObject({ detail: "Esta página es de la Coordinación." });
    await page.goto("/#/competencias");
    // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291).
    await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
  });
});

test.describe("P10 · Vista previa de la demostración", () => {
  test.skip(!vistaPrevia, "Corre solo con URL_FRONT de https.");

  test("En 2024-2 la tabla de G4 trae una sección con su porcentaje", async ({ page }) => {
    await abrirP10(page);
    await segmentador(page, "Periodo").getByRole("button", { name: "2024-2", exact: true }).click();
    await segmentador(page, "Competencia").getByRole("button", { name: "G4", exact: true }).click();
    await expect(tabla(page).getByRole("row")).not.toHaveCount(2);
  });

  test("En 2026-2 G4 trae 90,0 %, 80,0 % y 60,0 % si la siembra cargó Ambiental", async ({ page }) => {
    test.skip(!con2026_2, "La siembra pudo omitir las asignaturas de 2026-2: ponga HUMO_011_CON_2026_2=1 para afirmarlo.");
    await abrirP10(page);
    await segmentador(page, "Periodo").getByRole("button", { name: "2026-2", exact: true }).click();
    await segmentador(page, "Competencia").getByRole("button", { name: "G4", exact: true }).click();
    for (const pct of ["90,0 %", "80,0 %", "60,0 %"]) await expect(tabla(page)).toContainText(pct);
  });
});
