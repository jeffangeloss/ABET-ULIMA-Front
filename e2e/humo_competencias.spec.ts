import { expect, test, type Locator, type Page } from "@playwright/test";
import { ARCHIVO_CLAVES, ingresar, omitirProteccion } from "./comun";
import { modoDelHumo011 } from "./humo_011_variables";

// Humo de P10 «Competencias por estadío» (spec 011, T045, US-103 y US-104), con la cifra de pantalla_competencias.feature y de
// datos_de_demostracion.feature del Back. Corre primero contra scripts/api_local.sh del Back (sin --quimica, que no trae la
// demostración) y el Front de Vite del 5173, con
//   bash scripts/e2e.sh e2e/humo_competencias.spec.ts
// y ABET_CLAVES_ARCHIVO, la ruta del archivo de contraseñas que imprime api_local.sh. Solo lee, no sube nada.
//
// Contra la vista previa de la demostración (URL_FRONT de https, VERCEL_AUTOMATION_BYPASS_SECRET y ABET_CLAVES_ARCHIVO de esa
// rama) afirma 2024-2, que siembra la demostración, y 2026-2 solo con HUMO_011_CON_2026_2=1, que el dueño pone si la siembra no
// omitió 450002, 6511 y 5674 en ese periodo (SC-003). No guarda capturas ni escribe lo que la página muestra.

const CARRERA = "coordinacion@example.invalid";
const COORDINACION_CURSO = "coordinador.quimica@example.invalid";
const DOCENTE_701 = "docente701@example.invalid";
const LLEGADA_CARRERA = /^(Avance del registro|Secciones de la carrera)$/;
const LLEGADA_CURSO = /^(Avance del registro del curso|Secciones del curso)$/;
const PROFESOR_TRECE = "Profesor Inventado Cuatrocientos Trece";
const { vistaPrevia, con2026_2 } = modoDelHumo011(process.env);

const frase = (logrados: number, calificados: number, pct: string) =>
  `${logrados} de ${calificados} mediciones en el nivel esperado o superior (${pct} %)`;

async function abrirP10(page: Page) {
  await ingresar(page, CARRERA, LLEGADA_CARRERA);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await menu.getByRole("button", { name: "Competencias por estadío" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Competencias por estadío" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Competencias por estadío" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("region", { name: "Matriz de competencias" })).toBeVisible();
}

/** Las tres celdas de estadío de una competencia en la matriz, en el orden INICIAL, REFUERZO y LOGRADO. */
const celdasDe = (page: Page, codigo: string): Locator =>
  page
    .getByRole("region", { name: "Matriz de competencias" })
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: new RegExp(`^${codigo}(?!\\d)`) }) })
    .getByRole("cell");

/** La fila de un periodo de la tabla «Valores por periodo» de la competencia. */
const filaDeValores = (page: Page, competencia: string, periodo: string): Locator =>
  page
    .getByRole("region", { name: `Valores por periodo de ${competencia}` })
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: periodo, exact: true }) });

async function elegirPeriodo(page: Page, periodo: string) {
  await page.getByRole("combobox", { name: "Periodo" }).selectOption(periodo);
  await expect(page.getByText(new RegExp(`^AMB Ingeniería Ambiental, periodo ${periodo}$`))).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
});

test.describe("API local con los datos de la demostración", () => {
  test.skip(vistaPrevia, "Las cifras de 2026-2, el filtro de profesor y los gráficos se verifican solo contra la API local.");

  test("La coordinación de la carrera ve G4 con 60,0 %, 80,0 % y 90,0 % por estadío, sin la palabra «alumnos»", async ({ page }) => {
    await abrirP10(page);
    await expect(page.getByText("AMB Ingeniería Ambiental, periodo 2026-2")).toBeVisible();
    await expect(page.getByText("Cada medición es el nivel de un estudiante en un PI.")).toBeVisible();
    const g4 = celdasDe(page, "G4");
    await expect(g4).toHaveCount(3);
    const esperado = [
      [frase(3, 5, "60,0"), "Debajo de la meta"],
      [frase(12, 15, "80,0"), "En la meta"],
      [frase(9, 10, "90,0"), "En la meta"],
    ];
    for (const [i, textos] of esperado.entries()) {
      for (const texto of textos) await expect(g4.nth(i), `G4, celda ${i + 1}: ${texto}`).toContainText(texto);
      await expect(g4.nth(i).locator("[data-barra='celda']")).toHaveAttribute("aria-hidden", "true");
    }
    await expect(page.getByRole("rowheader", { name: /^G4 · SO 5 · PI 5\.1, 5\.2 y 5\.3/ })).toBeVisible();
    // Una competencia sin SO asociado dice que no se mide, y una celda sin mediciones no dibuja barra.
    await expect(celdasDe(page, "G1")).toHaveText(["Sin SO asociado"]);
    await expect(celdasDe(page, "G3").nth(1)).toContainText("Sin medición en el periodo");
    await expect(celdasDe(page, "G3").nth(1).locator("[data-barra]")).toHaveCount(0);
    // El borrador de reglas de la demostración da cifras provisionales, que la franja dice una sola vez.
    await expect(page.getByText("Cifras provisionales.")).toHaveCount(1);
    const principal = await page.getByRole("main").innerText();
    expect(principal).not.toMatch(/alumnos?\b/i);
    expect(principal).not.toMatch(/@|example\.invalid/i);
  });

  test("El detalle de G4 en REFUERZO trae su sección, su profesor y sus cinco secciones sin carga, y devuelve el foco", async ({ page }) => {
    await abrirP10(page);
    const celda = page.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO/ });
    await celda.click();
    await expect(celda).toHaveAttribute("aria-expanded", "true");
    const titulo = page.getByRole("heading", { level: 3, name: "G4 en REFUERZO, 2026-2" });
    await expect(titulo).toBeFocused();
    const detalle = page.locator("section", { has: titulo });
    await expect(detalle).toContainText(frase(12, 15, "80,0"));
    await expect(detalle).toContainText("Promedio de calificación 3,07 de 4");
    await expect(detalle).toContainText("1 de 1 sección publicada en la meta");
    await expect(detalle).toContainText("5 secciones sin carga publicada");
    for (const pi of ["PI 5.1", "PI 5.2", "PI 5.3"]) await expect(detalle).toContainText(pi);
    const tabla = detalle.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
    await expect(tabla.getByRole("row")).toHaveCount(7);
    // La sección con cifras va primero, con su asignatura, su profesor y el color del porcentaje, y las demás dicen que no tienen carga.
    const primera = tabla.getByRole("row").nth(1);
    for (const texto of ["450002", "413", PROFESOR_TRECE, "12 de 15 mediciones", "80,0 %", "En la meta"]) await expect(primera).toContainText(texto);
    await expect(tabla.locator("[data-rango]")).toHaveCount(1);
    await expect(tabla.getByRole("row").filter({ hasText: "Sin carga publicada" })).toHaveCount(5);
    await detalle.getByRole("button", { name: "Cerrar el detalle" }).click();
    await expect(detalle).toHaveCount(0);
    await expect(celda).toBeFocused();
  });

  test("En 2024-2 G4 trae 9 de 15 mediciones en REFUERZO y nada en los otros estadíos", async ({ page }) => {
    await abrirP10(page);
    await elegirPeriodo(page, "2024-2");
    const g4 = celdasDe(page, "G4");
    await expect(g4.nth(1)).toContainText(frase(9, 15, "60,0"));
    await expect(g4.nth(1)).toContainText("Debajo de la meta");
    await expect(g4.nth(0)).toContainText("Sin medición en el periodo");
    await expect(g4.nth(2)).toContainText("Sin medición en el periodo");
    await page.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO/ }).click();
    await expect(page.getByRole("region", { name: "G4 en REFUERZO, 2024-2" })).toContainText("Promedio de calificación 2,73 de 4");
    await expect(page.getByRole("combobox", { name: "Profesor" }).locator("option")).toHaveText(["Todos", PROFESOR_TRECE]);
  });

  test("La evolución de G4 dibuja sus tres gráficos por estadío y su tabla de valores con 2024-2 antes que 2026-2", async ({ page }) => {
    await abrirP10(page);
    await expect(page.getByText("Elija una competencia para ver su evolución por periodo.")).toBeVisible();
    await page.getByRole("combobox", { name: "Competencia" }).selectOption("G4");
    const valores = page.getByRole("region", { name: "Valores por periodo de G4" });
    await expect(valores).toBeVisible();
    await expect(valores.getByRole("rowheader")).toHaveText(["2024-2", "2026-2"]);
    const antes = filaDeValores(page, "G4", "2024-2").getByRole("cell");
    await expect(antes.nth(0)).toContainText("Sin medición en el periodo");
    await expect(antes.nth(1)).toContainText(frase(9, 15, "60,0"));
    // SC-003: los promedios salen del oráculo del Back (oraculo_011.md): 41/15 = 2,73; 14/5 = 2,80; 46/15 = 3,07; 33/10 = 3,30.
    await expect(antes.nth(1)).toContainText("Promedio 2,73");
    await expect(antes.nth(2)).toContainText("Sin medición en el periodo");
    const despues = filaDeValores(page, "G4", "2026-2").getByRole("cell");
    await expect(despues.nth(0)).toContainText(frase(3, 5, "60,0"));
    await expect(despues.nth(0)).toContainText("Promedio 2,80");
    await expect(despues.nth(1)).toContainText(frase(12, 15, "80,0"));
    await expect(despues.nth(1)).toContainText("Promedio 3,07");
    await expect(despues.nth(2)).toContainText(frase(9, 10, "90,0"));
    await expect(despues.nth(2)).toContainText("Promedio 3,30");

    // Un bloque por estadío, con el área del promedio, las barras al 100 % y las barras de secciones, todas con la cifra escrita.
    await expect(page.getByRole("heading", { level: 3 })).toHaveText(["INICIAL", "REFUERZO", "LOGRADO", "Valores por periodo"]);
    const estadios = page.getByRole("heading", { level: 3, name: "REFUERZO", exact: true }).locator("xpath=..");
    await expect(estadios.locator("figure")).toHaveCount(3);
    const areas = estadios.locator("figure").nth(0).locator("svg [data-valor]");
    expect(await areas.allTextContents()).toEqual(["3,07", "2,73"]);
    const filas = estadios.locator("figure").nth(1).locator("[data-fila]");
    await expect(filas).toHaveText([/^2026-2.*12 logradas \(80,0 %\) y 3 desaprobadas \(20,0 %\) de 15 mediciones/, /^2024-2.*9 logradas \(60,0 %\) y 6 desaprobadas \(40,0 %\) de 15 mediciones/]);
    expect(await estadios.locator("figure").nth(2).locator("svg [data-valor]").allTextContents()).toEqual(["1", "0", "0", "1"]);
    for (const svg of await page.locator("figure svg").all()) await expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  test("El filtro «Profesor» pide las rutas 24 y 25 con el mismo nombre y «Todos» lo quita", async ({ page }) => {
    const pedidas: string[] = [];
    page.on("request", (r) => {
      const { pathname, search } = new URL(r.url());
      if (pathname.startsWith("/api/resumen-carrera/competencias")) pedidas.push(`${pathname}${search}`);
    });
    await abrirP10(page);
    await page.getByRole("combobox", { name: "Competencia" }).selectOption("G4");
    await expect(page.getByRole("region", { name: "Valores por periodo de G4" })).toBeVisible();
    const filtro = page.getByRole("combobox", { name: "Profesor" });
    await expect(filtro.locator("option")).toHaveText([
      "Todos",
      "Profesor Inventado Cuatrocientos Diez",
      "Profesor Inventado Cuatrocientos Once",
      PROFESOR_TRECE,
      "Profesor Inventado Lenguaje Cuatrocientos Uno",
      "Profesor Inventado Proyectos Cuatrocientos Uno",
      "Profesor Inventado Varias",
    ]);
    pedidas.length = 0;

    await filtro.focus();
    await filtro.selectOption({ label: PROFESOR_TRECE });
    await expect(page.getByText(`Cifras actualizadas para ${PROFESOR_TRECE}.`, { exact: true })).toBeAttached();
    // Con la 413 solo queda REFUERZO de 2026-2, y la tabla de valores conserva 2024-2.
    const g4 = celdasDe(page, "G4");
    await expect(g4.nth(0)).toContainText("Sin medición en el periodo");
    await expect(g4.nth(1)).toContainText(frase(12, 15, "80,0"));
    await expect(g4.nth(2)).toContainText("Sin medición en el periodo");
    await expect(filaDeValores(page, "G4", "2026-2").getByRole("cell").nth(0)).toContainText("Sin medición en el periodo");
    await expect(filaDeValores(page, "G4", "2026-2").getByRole("cell").nth(1)).toContainText(frase(12, 15, "80,0"));
    await expect(filtro).toBeFocused();

    await filtro.selectOption("");
    await expect(page.getByText("Cifras actualizadas para Todos.", { exact: true })).toBeAttached();
    await expect(celdasDe(page, "G4").nth(0)).toContainText(frase(3, 5, "60,0"));
    await expect(filtro).toBeFocused();

    const nombre = encodeURIComponent(PROFESOR_TRECE).replace(/%20/g, "+");
    expect([...pedidas].sort()).toEqual(
      [
        `/api/resumen-carrera/competencias?periodo=2026-2&profesor=${nombre}`,
        `/api/resumen-carrera/competencias/evolucion?competencia=G4&profesor=${nombre}`,
        "/api/resumen-carrera/competencias?periodo=2026-2",
        "/api/resumen-carrera/competencias/evolucion?competencia=G4",
      ].sort(),
    );
  });

  test("Las rutas 24 y 25 traen su lista cerrada de claves y solo la coordinación de la carrera las alcanza", async ({ page }) => {
    await ingresar(page, CARRERA, LLEGADA_CARRERA);
    const r24 = await page.request.get("/api/resumen-carrera/competencias?periodo=2026-2");
    expect(r24.status()).toBe(200);
    const matriz = (await r24.json()) as { competencias: { estadios: { asignaturas: { secciones: object[] }[] }[] }[] };
    expect(Object.keys(matriz).sort()).toEqual(["carrera", "competencias", "periodo", "profesores"]);
    expect(Object.keys(matriz.competencias[3]).sort()).toEqual(["codigo", "estadios", "nombre", "pis", "so"]);
    expect(Object.keys(matriz.competencias[3].estadios[1]).sort()).toEqual([
      "asignaturas", "calificados", "conteo_secciones", "desaprobados", "en_meta", "estadio", "logrados", "mediciones_por_nivel", "meta_pct",
      "nivel_esperado", "pct_sobre_calificados", "pis", "promedio_nivel", "provisional", "sin_evidencia",
    ]);
    const r25 = await page.request.get("/api/resumen-carrera/competencias/evolucion?competencia=G4");
    expect(r25.status()).toBe(200);
    const evolucion = (await r25.json()) as { periodos: { estadios: object[] }[] };
    expect(Object.keys(evolucion).sort()).toEqual(["carrera", "competencia", "periodos", "profesores"]);
    expect(JSON.stringify([matriz, evolucion])).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    // La coordinación de un curso no ve el botón y, si abre #/competencias, lee que las competencias son de la carrera.
    await ingresar(page, COORDINACION_CURSO, LLEGADA_CURSO);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Competencias por estadío" })).toHaveCount(0);
    const pedidas: string[] = [];
    page.on("request", (peticion) => {
      if (peticion.url().includes("/api/resumen-carrera/")) pedidas.push(peticion.url());
    });
    await page.goto("/#/competencias");
    await expect(page.getByText("Las competencias son de la coordinación de la carrera.")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Profesor" })).toHaveCount(0);
    expect(pedidas).toEqual([]);
    const fuera = await page.request.get("/api/resumen-carrera/competencias?periodo=2026-2");
    expect(await fuera.json()).toEqual({ periodo: "2026-2", carrera: { codigo: null, nombre: null }, profesores: [], competencias: [] });
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    await ingresar(page, DOCENTE_701);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Competencias por estadío" })).toHaveCount(0);
    for (const ruta of ["/api/resumen-carrera/competencias?periodo=2026-2", "/api/resumen-carrera/competencias/evolucion?competencia=G4"]) {
      const prohibida = await page.request.get(ruta);
      expect(prohibida.status()).toBe(403);
      expect(await prohibida.json()).toMatchObject({ detail: "Esta página es de la Coordinación." });
    }
    await page.goto("/#/competencias");
    await expect(page.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeVisible();
  });
});

test.describe("Vista previa de la demostración", () => {
  test.skip(!vistaPrevia, "Corre solo con URL_FRONT de https.");

  test("En 2024-2 G4 trae 9 de 15 mediciones en REFUERZO y su evolución lo escribe", async ({ page }) => {
    await abrirP10(page);
    await elegirPeriodo(page, "2024-2");
    const g4 = celdasDe(page, "G4");
    await expect(g4.nth(1)).toContainText(frase(9, 15, "60,0"));
    await expect(g4.nth(1)).toContainText("Debajo de la meta");
    await expect(g4.nth(0)).toContainText("Sin medición en el periodo");
    await expect(g4.nth(2)).toContainText("Sin medición en el periodo");
    await page.getByRole("combobox", { name: "Competencia" }).selectOption("G4");
    await expect(page.getByRole("region", { name: "Valores por periodo de G4" })).toBeVisible();
    const antes = filaDeValores(page, "G4", "2024-2").getByRole("cell");
    await expect(antes.nth(1)).toContainText(frase(9, 15, "60,0"));
    await expect(antes.nth(1)).toContainText("Promedio 2,73");
  });

  test("En 2026-2 G4 trae 60,0 %, 80,0 % y 90,0 % si la siembra cargó Ambiental", async ({ page }) => {
    test.skip(!con2026_2, "HUMO_011_CON_2026_2 no es 1: la siembra omitió 450002, 6511 o 5674 en 2026-2 (SC-003).");
    await abrirP10(page);
    await elegirPeriodo(page, "2026-2");
    const g4 = celdasDe(page, "G4");
    await expect(g4.nth(0)).toContainText(frase(3, 5, "60,0"));
    await expect(g4.nth(1)).toContainText(frase(12, 15, "80,0"));
    await expect(g4.nth(2)).toContainText(frase(9, 10, "90,0"));
    await page.getByRole("combobox", { name: "Competencia" }).selectOption("G4");
    const despues = filaDeValores(page, "G4", "2026-2").getByRole("cell");
    await expect(despues.nth(0)).toContainText("Promedio 2,80");
    await expect(despues.nth(1)).toContainText(frase(12, 15, "80,0"));
    await expect(despues.nth(1)).toContainText("Promedio 3,07");
    await expect(despues.nth(2)).toContainText("Promedio 3,30");
  });
});
