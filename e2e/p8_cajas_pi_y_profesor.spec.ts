import { expect, test, type Page } from "@playwright/test";
import { simularApi } from "./api_simulada";
import { abrirElRiel, comprobarCajasSinPisarse, comprobarMosaicosDelPi, comprobarRotulosCompletos, verConAncho } from "./cajas_del_lienzo";
import { fila, seccion } from "../tests/respuestas_tablero";
import type { RespuestaTablero } from "../src/servicios/tablero";

// Enmienda del 2026-12-10 de la spec 011, P8. Jefferson: «PI se ve comprimido y profesor muy grande». Con 6 PI la caja «PI» cortaba la segunda fila de
// mosaicos. Cambio del 2026-12-18 (spec 026, T822). El lienzo fijo de 16:9 con cajas medidas en proporción de 1080 (PI de 180, PROFESOR de 284 y SECCIÓN en
// 755) salió con el tablero por rol, así que ya no se mide «PROFESOR es más baja que antes» ni «SECCIÓN no se mueve». Lo que queda es lo que pedía
// Jefferson: cada mosaico del PI cabe entero en su caja con 6 y con 9 PI, y las cajas del riel (CURSO, AÑO, PI, PROFESOR, SECCIÓN…) no se pisan.
// Corre con la API simulada y el Vite que levanta playwright.config.ts: npx playwright test e2e/p8_cajas_pi_y_profesor.spec.ts --project otros.

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SEIS = ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];
const NUEVE = ["1.1", "1.2", "1.3", "2.1", "2.2", "2.3", "7.1", "7.2", "7.3"];

const CURSO_LARGO = "Principios de Ingeniería Sostenible Aplicada";
const PROFESORES_LARGOS = ["Profesor Inventado Setecientos Uno", "Profesor Inventado Setecientos Dos"];

/**
 * Dos cursos inventados de Ambiental en 2026-2, cada uno con una sección y un solo profesor: uno con 6 PI y otro con 9. Un tercero con el nombre
 * largo del humo y dos profesores de nombre largo, para que el riel ofrezca el mosaico de PROFESOR y se lea el rótulo entero de CURSO y de PROFESOR.
 */
const tablero: RespuestaTablero = {
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  carreras: [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }],
  secciones: [
    seccion("2026-2", "990001", "Curso Inventado Seis", "401", ["Profesor Inventado Uno"]),
    seccion("2026-2", "990002", "Curso Inventado Nueve", "402", ["Profesor Inventado Dos"]),
    seccion("2026-2", "990003", CURSO_LARGO, "413", [PROFESORES_LARGOS[0]]),
    seccion("2026-2", "990003", CURSO_LARGO, "414", [PROFESORES_LARGOS[1]]),
  ],
  filas: [
    ...SEIS.map((pi) => fila(0, [0, 1, 2, 2], { carrera: "AMB", so: Number(pi.split(".")[0]), pi })),
    ...NUEVE.map((pi) => fila(1, [1, 1, 2, 1], { carrera: "AMB", so: Number(pi.split(".")[0]), pi })),
    fila(2, [1, 1, 2, 1], { carrera: "AMB", so: 5, pi: "5.1" }),
    fila(3, [0, 1, 2, 2], { carrera: "AMB", so: 5, pi: "5.1" }),
  ],
};

async function abrirP8(page: Page, curso: string) {
  await simularApi(page, "director_ambiental", { tablero });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen de la carrera", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resumen de la carrera", exact: true })).toBeVisible();
  // Bajo 768 px el riel espera detrás de «Filtros (N)».
  await abrirElRiel(page);
  // CURSO es una lista de casillas (Tile slicer de lista): elegir un curso suma las cajas PROFESOR y SECCIÓN.
  await page.locator('[data-segmentador="CURSO"]').getByText(curso, { exact: true }).click();
}

for (const ancho of [1240, 1366, 1920]) {
  for (const [curso, pis] of [
    ["Curso Inventado Seis", SEIS],
    ["Curso Inventado Nueve", NUEVE],
  ] as const) {
    test(`${ancho} px, ${pis.length} PI: cada mosaico del PI cabe entero en su caja`, async ({ page }) => {
      await verConAncho(page, ancho);
      await abrirP8(page, curso);
      await comprobarMosaicosDelPi(page, pis);
      if (process.env.CAPTURAS_P8) await page.screenshot({ path: `${process.env.CAPTURAS_P8}/p8_${ancho}_${pis.length}pi.png` });
    });
  }

  test(`${ancho} px: CURSO, AÑO, PI, PROFESOR y SECCIÓN no se pisan`, async ({ page }) => {
    await verConAncho(page, ancho);
    await abrirP8(page, "Curso Inventado Seis");
    await comprobarCajasSinPisarse(page, 5);
  });
}

// Los rótulos largos del riel, los de los nombres del humo, se leen enteros en dos líneas como mucho, con el nombre completo en el nombre accesible
// del control y sin desplazamiento lateral de la página ni a 375 ni a 1366 px. Lo que no debe pasar: un «…» a mitad de palabra o una línea escondida.
for (const ancho of [375, 1366]) {
  test(`${ancho} px: los rótulos de CURSO y de PROFESOR se leen enteros, sin «…» y sin desplazamiento lateral`, async ({ page }) => {
    await verConAncho(page, ancho);
    await abrirP8(page, CURSO_LARGO);
    await expect(page.locator('[data-segmentador="PROFESOR"]')).toBeVisible();
    await comprobarRotulosCompletos(page, "CURSO", [CURSO_LARGO]);
    await comprobarRotulosCompletos(page, "PROFESOR", PROFESORES_LARGOS);
    await expect(page.locator('[data-componente="riel"]')).not.toContainText("…");
  });
}
