import { expect, test, type Page } from "@playwright/test";
import { ARCHIVO_CLAVES, ingresar, omitirProteccion } from "./comun";
import { modoDelHumo011 } from "./humo_011_variables";

// Humo de P9 «Evolución del curso» (spec 011, T045, US-101), con la cifra de pantalla_evolucion_del_curso.feature y de
// datos_de_demostracion.feature del Back. Corre primero contra scripts/api_local.sh del Back (sin --quimica, que no trae
// la demostración) y el Front de Vite del 5173, con
//   bash scripts/e2e.sh e2e/humo_evolucion.spec.ts
// y ABET_CLAVES_ARCHIVO, la ruta del archivo de contraseñas que imprime api_local.sh. Solo lee, no sube nada.
//
// Contra la vista previa de la demostración (URL_FRONT de https, VERCEL_AUTOMATION_BYPASS_SECRET y ABET_CLAVES_ARCHIVO de esa
// rama) solo afirma 2025-1 y 2025-2, que siembra la demostración. No afirma la fila de 2026-1, porque 5643 en 2026-1 trae allí
// datos que la siembra no controla (sembrar_demostracion.py nunca la carga), ni guarda capturas ni escribe lo que la página muestra.

const COORDINACION = "coordinador.quimica@example.invalid";
const DOCENTE_701 = "docente701@example.invalid";
const LLEGADA_COORDINACION = /^(Avance del registro del curso|Secciones del curso)$/;
const PROFESOR_UNO = "Profesor Inventado Setecientos Uno";
const { vistaPrevia } = modoDelHumo011(process.env);

const frase = (logrados: number, calificados: number, pct: string) =>
  `${logrados} de ${calificados} alumnos en el nivel esperado o superior (${pct} %)`;

/** El elemento de la lista de periodos con el h3 del periodo dado. */
const filaDe = (page: Page, periodo: string) =>
  page
    .getByRole("list", { name: /^Periodos del PI 6\.1/ })
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 3, name: periodo, exact: true }) });

const periodosEnPantalla = (page: Page) => page.getByRole("heading", { level: 3 }).allTextContents();

async function abrirP9(page: Page) {
  await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await menu.getByRole("button", { name: "Evolución del curso" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Evolución del curso" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Evolución del curso" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 2, name: "PI 6.1 del SO 6" })).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
});

test.describe("API local con los datos de la demostración", () => {
  test.skip(vistaPrevia, "Las cifras de 2026-1 y el filtro de profesor se verifican solo contra la API local.");

  test("La coordinación del curso ve 80,0 %, 66,7 % y 60,0 % en ese orden, con sus gráficos", async ({ page }) => {
    await abrirP9(page);
    await expect(page.getByText("5643 Química General, todos los periodos de su cuenta")).toBeVisible();
    expect(await periodosEnPantalla(page)).toEqual(["2026-1", "2025-2", "2025-1"]);

    const lista = [
      ["2026-1", frase(12, 15, "80,0"), "En la meta", "2 de 3 secciones publicadas en la meta", "1 sección sin carga publicada", "Promedio de calificación 3,07 de 4"],
      ["2025-2", frase(8, 12, "66,7"), "Debajo de la meta", "1 de 3 secciones publicadas en la meta", "1 alumno sin evidencia", "Promedio de calificación 2,75 de 4"],
      ["2025-1", frase(6, 10, "60,0"), "Debajo de la meta", "1 de 2 secciones publicadas en la meta", "Promedio de calificación 2,70 de 4"],
    ];
    for (const [periodo, ...frases] of lista) {
      for (const texto of frases) await expect(filaDe(page, periodo), `${periodo}: ${texto}`).toContainText(texto);
    }

    // Los dos gráficos son dibujos ocultos al lector de pantalla, con la cifra escrita y los periodos en el orden de su valor.
    const figuras = page.locator("figure");
    await expect(figuras).toHaveCount(2);
    for (const i of [0, 1]) {
      const svg = figuras.nth(i).locator("svg");
      await expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(await svg.locator("[data-rotulo]").allTextContents()).toEqual(["2026-1", "2025-2", "2025-1"]);
    }
    expect(await figuras.nth(0).locator("svg [data-valor]").allTextContents()).toEqual(["3,07", "2,75", "2,70"]);
    expect(await figuras.nth(1).locator("svg [data-valor]").allTextContents()).toEqual(["12", "3", "8", "4", "6", "4"]);
    await expect(figuras.nth(1).locator("svg [data-serie]")).toHaveCount(6);
    await expect(page.getByText("2025-2, 8 aprobados y 4 desaprobados")).toBeAttached();

    // El conjunto de reglas de la demostración es un borrador: la franja lo dice una sola vez.
    await expect(page.getByText("Cifras provisionales.")).toHaveCount(1);

    // Ningún correo en la página, fuera del de la cuenta que ingresó en la cabecera.
    expect(await page.getByRole("main").innerText()).not.toMatch(/@|example\.invalid/i);
  });

  test("La lista de periodos abre la tabla de secciones con el color por rango y la 704 sin carga", async ({ page }) => {
    await abrirP9(page);
    const detalle = filaDe(page, "2026-1").locator("details");
    await expect(detalle).not.toHaveAttribute("open", /.*/);
    await detalle.locator("summary").click();
    const tabla = page.getByRole("region", { name: "Secciones de 2026-1 del PI 6.1" });
    await expect(tabla).toBeVisible();
    // Las secciones van en el orden de la API, y solo las que tienen porcentaje llevan color por rango.
    await expect(tabla.getByRole("rowheader")).toHaveText(["701", "702", "703", "704"]);
    await expect(tabla.getByRole("row").nth(1)).toContainText("100,0 %");
    await expect(tabla.getByRole("row").nth(4)).toContainText("Sin carga publicada");
    await expect(tabla.locator("[data-rango]")).toHaveCount(3);
    await expect(tabla.getByRole("row").nth(4).locator("[data-rango]")).toHaveCount(0);
    await expect(tabla.getByRole("row").nth(1)).toContainText(PROFESOR_UNO);
  });

  test("El filtro «Profesor» pide la ruta 23 con el nombre, reordena los periodos y «Todos» lo quita", async ({ page }) => {
    const pedidas: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/resumen-curso/evolucion")) pedidas.push(new URL(r.url()).search);
    });
    await abrirP9(page);
    const filtro = page.getByRole("combobox", { name: "Profesor" });
    expect(await filtro.locator("option").allTextContents()).toEqual([
      "Todos",
      "Profesor Inventado Setecientos Dos",
      "Profesor Inventado Setecientos Tres",
      PROFESOR_UNO,
    ]);

    await filtro.focus();
    await filtro.selectOption({ label: PROFESOR_UNO });
    await expect(page.getByText(`Cifras actualizadas para ${PROFESOR_UNO}.`, { exact: true })).toBeAttached();
    // Con un solo profesor las cifras son las de su sección y el orden sigue el porcentaje: 100,0 %, 80,0 % y 75,0 %.
    expect(await periodosEnPantalla(page)).toEqual(["2026-1", "2025-1", "2025-2"]);
    await expect(filaDe(page, "2026-1")).toContainText(frase(5, 5, "100,0"));
    await expect(filaDe(page, "2025-1")).toContainText(frase(4, 5, "80,0"));
    await expect(filaDe(page, "2025-2")).toContainText(frase(3, 4, "75,0"));
    const figuras = page.locator("figure");
    expect(await figuras.nth(0).locator("svg [data-rotulo]").allTextContents()).toEqual(["2026-1", "2025-1", "2025-2"]);
    expect(await figuras.nth(0).locator("svg [data-valor]").allTextContents()).toEqual(["3,40", "3,20", "3,00"]);
    expect(await figuras.nth(1).locator("svg [data-valor]").allTextContents()).toEqual(["5", "0", "4", "1", "3", "1"]);
    // El selector no se desmontó: conserva el foco y sus opciones.
    await expect(filtro).toBeFocused();
    expect(await filtro.locator("option").count()).toBe(4);

    await filtro.selectOption("");
    await expect(page.getByText("Cifras actualizadas para Todos.", { exact: true })).toBeAttached();
    expect(await periodosEnPantalla(page)).toEqual(["2026-1", "2025-2", "2025-1"]);
    await expect(filaDe(page, "2026-1")).toContainText(frase(12, 15, "80,0"));
    await expect(filtro).toBeFocused();

    const asignatura = "?asignatura=5643";
    expect(pedidas).toEqual([asignatura, `${asignatura}&profesor=${encodeURIComponent(PROFESOR_UNO).replace(/%20/g, "+")}`, asignatura]);
  });

  test("La ruta 23 trae su lista cerrada de claves y el profesor no la alcanza", async ({ page }) => {
    await ingresar(page, COORDINACION, LLEGADA_COORDINACION);
    const r = await page.request.get("/api/resumen-curso/evolucion?asignatura=5643");
    expect(r.status()).toBe(200);
    const cuerpo = (await r.json()) as {
      indicadores: { periodos: { curso: object; secciones: object[] }[] }[];
    };
    expect(Object.keys(cuerpo).sort()).toEqual(["asignatura", "indicadores", "profesores"]);
    const indicador = cuerpo.indicadores[0];
    expect(Object.keys(indicador).sort()).toEqual(["periodos", "pi", "so"]);
    expect(Object.keys(indicador.periodos[0]).sort()).toEqual(
      ["conteo_secciones", "curso", "meta_pct", "nivel_esperado", "periodo", "provisional", "secciones"],
    );
    expect(JSON.stringify(cuerpo)).not.toMatch(/@|subida_por|nombre_archivo|sha256/i);
    // Un curso fuera del alcance no trae cifras ni nombre.
    const ajeno = await page.request.get("/api/resumen-curso/evolucion?asignatura=450002");
    expect(ajeno.status()).toBe(200);
    expect(await ajeno.json()).toEqual({ asignatura: { codigo: "450002", nombre: null }, profesores: [], indicadores: [] });
    await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

    await ingresar(page, DOCENTE_701);
    await expect(page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Evolución del curso" })).toHaveCount(0);
    const prohibida = await page.request.get("/api/resumen-curso/evolucion?asignatura=5643");
    expect(prohibida.status()).toBe(403);
    expect(await prohibida.json()).toMatchObject({ detail: "Esta página es de la Coordinación." });
    // Un profesor que abre #/evolucion cae en su pantalla de llegada.
    await page.goto("/#/evolucion");
    await expect(page.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeVisible();
  });
});

test.describe("Vista previa de la demostración", () => {
  test.skip(!vistaPrevia, "Corre solo con URL_FRONT de https.");

  test("La coordinación del curso ve 2025-2 con 66,7 % antes que 2025-1 con 60,0 %", async ({ page }) => {
    await abrirP9(page);
    // No afirma 2026-1, que en la vista previa trae datos fuera de la siembra, ni lee la lista de profesores ni guarda capturas.
    const periodos = (await periodosEnPantalla(page)).filter((p) => /^2025-[12]$/.test(p));
    expect(periodos).toEqual(["2025-2", "2025-1"]);
    await expect(filaDe(page, "2025-2")).toContainText(frase(8, 12, "66,7"));
    await expect(filaDe(page, "2025-2")).toContainText("Debajo de la meta");
    await expect(filaDe(page, "2025-2")).toContainText("1 alumno sin evidencia");
    // SC-003: el promedio de 2025-2 es 33/12 = 2,75 (oraculo_011.md del Back).
    await expect(filaDe(page, "2025-2")).toContainText("Promedio de calificación 2,75 de 4");
    await expect(filaDe(page, "2025-1")).toContainText(frase(6, 10, "60,0"));
    await expect(filaDe(page, "2025-1")).toContainText("Promedio de calificación 2,70 de 4");
    await expect(filaDe(page, "2025-1")).toContainText("1 de 2 secciones publicadas en la meta");
  });
});
