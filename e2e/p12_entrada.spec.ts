import { expect, test, type Page } from "@playwright/test";
import { fila, seccion } from "../tests/respuestas_tablero";
import type { RespuestaTablero } from "../src/servicios/tablero";
import { simularApi } from "./api_simulada";
import { anchoDeLaPagina, controlEnfocado, tabularHasta } from "./comun";
import { abrirP12DesdeP8, camposDelPi, clasificarElCurso, revisarP12AAncho } from "./humo_r18_oficial";

// Spec 022, T356 y US-279. El escenario @playwright de p12_entrada_y_estados.feature (specs/022-r18-oficial/aceptacion/ del Back): la entrada
// «Ver el R-18 del curso» de P8 se alcanza con el teclado y no desplaza la página a lo ancho. Corre con la API simulada de
// e2e/api_simulada.ts y el Vite que levanta playwright.config.ts, en el proyecto «otros»: npx playwright test e2e/p12_entrada.spec.ts.
// Solo datos inventados.

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const ENTRADA = "Ver el R-18 del curso";
const ANCHOS = [
  { width: 375, height: 812 },
  { width: 1100, height: 900 },
  { width: 1920, height: 1080 },
] as const;

/** 999001 del 2026-2 con sus secciones 901 a 903, el único curso a la vista, para que P8 ofrezca la entrada sin elegir nada. */
const tablero999001: RespuestaTablero = {
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  carreras: [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }],
  secciones: ["901", "902", "903"].map((n, i) => seccion("2026-2", "999001", "Curso de prueba de varias secciones", n, [`Profesor Inventado Novecientos ${["Uno", "Dos", "Tres"][i]}`])),
  filas: [0, 1, 2].map((i) => fila(i, [1, 2, 3, 4], { carrera: "AMB", so: 5, pi: "5.1" })),
};

/** El Director de Ambiental, que es COORDINADOR de la carrera y ve el periodo 2026-2, abre «Resumen de la carrera» (P8), el rótulo fijo de su menú. */
async function abrirP8(page: Page) {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen de la carrera", exact: true }).click();
  // R26-004 y AD-453. Sin un curso elegido, la coordinación de la carrera lee «Resumen de la carrera» en el título.
  await expect(page.getByRole("heading", { level: 1, name: "Resumen de la carrera", exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
  await expect(page.getByRole("button", { name: ENTRADA })).toBeVisible();
}

test.describe("US-279 · La entrada a P12 desde P8 con el teclado", () => {
  test("La entrada de P8 se alcanza con el teclado y no desplaza la página en 375, 1100 y 1920 px", async ({ page }) => {
    const api = await simularApi(page, "director_ambiental", { tablero: tablero999001 });
    for (const { width, height } of ANCHOS) {
      await test.step(`${width} px`, async () => {
        await page.setViewportSize({ width, height });
        await abrirP8(page);
        const entrada = page.getByRole("button", { name: ENTRADA });

        // El foco llega al botón con Tab y el anillo de foco se ve.
        await tabularHasta(page, entrada);
        const enfocado = await controlEnfocado(page);
        expect(enfocado, `foco en el botón a ${width} px`).toMatchObject({ control: "button", focoVisible: true, anillo: true });

        // El ancho desplazable de la página no supera su ancho visible.
        const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
        expect(scrollWidth, `la página no se desplaza a lo ancho a ${width} px`).toBeLessThanOrEqual(clientWidth);

        // Con Enter el botón abre P12 de 999001, con el periodo de la cabecera.
        const pedidasAntes = api.pedidas.length;
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(/#\/r18\?asignatura=999001$/);
        await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
        await expect(page.getByRole("region", { name: "Análisis por indicador" })).toBeVisible();
        expect(api.pedidas.slice(pedidasAntes).some((r) => r.startsWith("GET /api/r18?periodo=2026-2&asignatura=999001"))).toBe(true);
      });
    }
    expect(api.sinRespuesta).toEqual([]);
  });
});

// Spec 022, T356. La medición de P12 del humo (e2e/humo_r18.spec.ts, escenario del ancho) corre aquí contra la API simulada, para que sus
// comprobaciones del ancho, de la cabecera y del foco se prueben sin la API local. No es un escenario del .feature.
test.describe("T356 · Las mediciones del humo de P12", () => {
  for (const ancho of ANCHOS) {
    test(`pasan con la API simulada a ${ancho.width} px`, async ({ page }) => {
      const api = await simularApi(page, "director_ambiental");
      await page.goto("/");
      await page.goto("/#/r18?asignatura=999001");
      const analisis = page.getByRole("region", { name: "Análisis por indicador" });
      await clasificarElCurso(analisis, "5.1");
      const { causa, accion } = camposDelPi(analisis.locator('[data-pi="5.1"]'));
      await causa.fill("Causa inventada del curso.");
      await accion.fill("Acción inventada del curso.");
      await accion.blur();
      await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
      await revisarP12AAncho(page, ancho, "999001");
      expect(api.sinRespuesta).toEqual([]);
    });
  }
});

// Spec 022, T356. El paso del humo que abre P12 desde P8 (abrirP12DesdeP8) también exige la petición de la ruta 29 con el periodo y la
// asignatura. Aquí corre contra la API simulada, con el curso 999001 como único curso a la vista.
test.describe("T356 · El paso que abre P12 desde P8", () => {
  test("pide la ruta 29 con el periodo de la cabecera y la asignatura del curso", async ({ page }) => {
    const api = await simularApi(page, "director_ambiental", { tablero: tablero999001 });
    await page.goto("/");
    await abrirP12DesdeP8(page, "999001");
    expect(api.pedidas.some((r) => r.startsWith("GET /api/r18?periodo=2026-2&asignatura=999001"))).toBe(true);
    expect(api.sinRespuesta).toEqual([]);
  });
});
