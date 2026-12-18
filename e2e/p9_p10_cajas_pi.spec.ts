import { expect, test, type Page } from "@playwright/test";
import { simularApi } from "./api_simulada";
import { comprobarCajasSinPisarse, comprobarMosaicosDelPi, comprobarRotulosCompletos, verConAncho } from "./cajas_del_lienzo";
import { fila, seccion } from "../tests/respuestas_tablero";
import type { RespuestaTablero } from "../src/servicios/tablero";

// Enmienda del 2026-12-11 de la spec 011, P9 y P10. Jefferson, con una captura de P9: «PI está muy comprimido». Es lo mismo que se corrigió en P8 el
// 2026-12-10 (e2e/p8_cajas_pi_y_profesor.spec.ts). Cambio del 2026-12-18 (spec 026, T822). El lienzo fijo de 16:9 con las cajas del PI, PROFESOR,
// Nivel Asignatura y Competencia medidas en proporción de 1080 salió con el tablero por rol, así que ya no se miden «Competencia no se mueve» ni «conserva su
// alto del .pbix». Además P10 ya no lleva el mosaico del PI (AD-452: una sola pieza por nivel del curso en el plan y competencia). Lo que queda: en P9, cada
// mosaico del PI cabe entero en su caja con 6 y con 9 PI, y en P9 y en P10 las cajas del riel no se pisan ni salen del lienzo.
// Corre con la API simulada y el Vite que levanta playwright.config.ts: npx playwright test e2e/p9_p10_cajas_pi.spec.ts --project otros.

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SEIS = ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];
const NUEVE = ["1.1", "1.2", "1.3", "2.1", "2.2", "2.3", "7.1", "7.2", "7.3"];

const CURSO_LARGO = "Principios de Ingeniería Sostenible Aplicada";

/** Un curso inventado de Ambiental en 2026-2, con una sección, un solo profesor y estos PI, y otro de nombre largo, el del humo, que alarga la lista de CURSO. */
function tableroCon(pis: readonly string[]): RespuestaTablero {
  return {
    carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
    carreras: [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }],
    secciones: [seccion("2026-2", "990001", "Curso Inventado", "401", ["Profesor Inventado Uno"]), seccion("2026-2", "990003", CURSO_LARGO, "413", ["Profesor Inventado Setecientos Uno"])],
    filas: [...pis.map((pi) => fila(0, [0, 1, 2, 2], { carrera: "AMB", so: Number(pi.split(".")[0]), pi })), fila(1, [0, 1, 2, 2], { carrera: "AMB", so: Number(pis[0].split(".")[0]), pi: pis[0] })],
  };
}

const PANTALLAS = {
  P9: { menu: "Histórico por curso", titulo: "Histórico por curso" },
  P10: { menu: "Competencias por nivel del curso en el plan", titulo: "Competencias por nivel del curso en el plan" },
} as const;

async function abrir(page: Page, pantalla: keyof typeof PANTALLAS, pis: readonly string[]) {
  await simularApi(page, "director_ambiental", { tablero: tableroCon(pis) });
  await page.goto("/");
  const { menu, titulo } = PANTALLAS[pantalla];
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: menu, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: titulo, exact: true })).toBeVisible();
  await expect(page.locator('[data-componente="lienzo"]')).toBeVisible();
}

for (const ancho of [1240, 1366, 1920]) {
  for (const pis of [SEIS, NUEVE]) {
    test(`P9, ${ancho} px, ${pis.length} PI: cada mosaico del PI cabe entero en su caja`, async ({ page }) => {
      await verConAncho(page, ancho);
      await abrir(page, "P9", pis);
      await comprobarMosaicosDelPi(page, pis);
      if (process.env.CAPTURAS_P9_P10) await page.screenshot({ path: `${process.env.CAPTURAS_P9_P10}/P9_${ancho}_${pis.length}pi.png` });
    });
  }

  test(`P9, ${ancho} px: las cajas del riel no se pisan`, async ({ page }) => {
    await verConAncho(page, ancho);
    await abrir(page, "P9", SEIS);
    await comprobarCajasSinPisarse(page, 3);
  });

  test(`P10, ${ancho} px: las cajas del riel no se pisan y no hay mosaico del PI`, async ({ page }) => {
    await verConAncho(page, ancho);
    await abrir(page, "P10", SEIS);
    await comprobarCajasSinPisarse(page, 3);
    await expect(page.locator('[data-segmentador="PI"]')).toHaveCount(0);
    if (process.env.CAPTURAS_P9_P10) await page.screenshot({ path: `${process.env.CAPTURAS_P9_P10}/P10_${ancho}.png` });
  });
}

// Los rótulos largos se leen enteros. En P9 y en P10 la casilla de CURSO con el nombre largo del humo se lee entera, en dos líneas como mucho y sin «…», con el nombre completo en su nombre
// accesible, y la página no se desplaza de lado ni a 375 ni a 1366 px.
for (const ancho of [375, 1366]) {
  for (const pantalla of ["P9", "P10"] as const) {
    test(`${pantalla}, ${ancho} px: la casilla de CURSO se lee entera, sin «…» y sin desplazamiento lateral`, async ({ page }) => {
      await verConAncho(page, ancho);
      await abrir(page, pantalla, SEIS);
      // P10 no ofrece el mosaico de CURSO (AD-452): solo se exige que su riel no desplace la página.
      if (pantalla === "P9") await comprobarRotulosCompletos(page, "CURSO", [CURSO_LARGO]);
      else await expect(page.locator('[data-segmentador="CURSO"]')).toHaveCount(0);
      const documento = await page.evaluate(() => ({ ancho: document.documentElement.scrollWidth, ventana: document.documentElement.clientWidth }));
      expect(documento.ancho, "la página no se desplaza de lado").toBeLessThanOrEqual(documento.ventana);
    });
  }
}
