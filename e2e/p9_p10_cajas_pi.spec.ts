import { expect, test, type Locator, type Page } from "@playwright/test";
import { simularApi } from "./api_simulada";
import { fila, seccion } from "../tests/respuestas_tablero";
import type { RespuestaTablero } from "../src/servicios/tablero";

// Enmienda del 2026-12-11 de la spec 011, P9 y P10. Jefferson, con una captura de P9: «PI está muy comprimido». Es lo mismo que se
// corrigió en P8 el 2026-12-10 (e2e/p8_cajas_pi_y_profesor.spec.ts): la caja «PI» del lienzo fijo (76 de alto en P9 y 86 en P10)
// no da dos filas de mosaicos de 24 px y corta la segunda. La caja del PI pasa a 180 en las dos pantallas. En P9, PROFESOR cede ese
// alto y sigue terminando en 798, así que Competencia no se mueve. En P10, Nivel Asignatura y Competencia bajan lo mismo que crece el
// PI, con su alto de siempre, y Competencia termina en 947, dentro del lienzo de 1080.
// Corre con la API simulada y el Vite que levanta playwright.config.ts: npx playwright test e2e/p9_p10_cajas_pi.spec.ts --project otros.

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SEIS = ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];
const NUEVE = ["1.1", "1.2", "1.3", "2.1", "2.2", "2.3", "7.1", "7.2", "7.3"];

/** Un curso inventado de Ambiental en 2026-2, con una sección, un solo profesor y estos PI. */
function tableroCon(pis: readonly string[]): RespuestaTablero {
  return {
    carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
    carreras: [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }],
    secciones: [seccion("2026-2", "990001", "Curso Inventado", "401", ["Profesor Inventado Uno"])],
    filas: pis.map((pi) => fila(0, [0, 1, 2, 2], { carrera: "AMB", so: Number(pi.split(".")[0]), pi })),
  };
}

const PANTALLAS = [
  { nombre: "P9", menu: "Histórico por profesor" },
  { nombre: "P10", menu: "Competencias por nivel" },
] as const;

async function abrir(page: Page, menu: string, pis: readonly string[]) {
  await simularApi(page, "director_ambiental", { tablero: tableroCon(pis) });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: menu }).click();
  await expect(page.getByRole("heading", { level: 1, name: menu, exact: true })).toBeVisible();
}

/** La caja del lienzo que contiene un segmentador. */
const cajaDe = (page: Page, titulo: string): Locator => page.locator(`[data-segmentador="${titulo}"]`).locator("xpath=..");

async function caja(l: Locator) {
  const c = await l.boundingBox();
  expect(c, "la caja se dibuja").not.toBeNull();
  return c!;
}

/** Dónde queda una medida del lienzo de 1080, en proporción de su alto. */
const enElLienzo = (y: number, lienzo: { y: number; height: number }) => (y - lienzo.y) / lienzo.height;

for (const ancho of [1240, 1366, 1920]) {
  for (const pantalla of PANTALLAS) {
    for (const pis of [SEIS, NUEVE]) {
      test(`${pantalla.nombre}, ${ancho} px, ${pis.length} PI: cada mosaico del PI cabe entero en su caja`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
        await abrir(page, pantalla.menu, pis);
        const lienzoFijo = await page.locator(".tablero-lienzo").evaluate((e) => getComputedStyle(e).position);
        expect(lienzoFijo, "el lienzo es el fijo de 16:9").toBe("relative");

        const pi = await caja(cajaDe(page, "PI"));
        const mosaicos = page.locator('[data-segmentador="PI"]').getByRole("button");
        await expect(mosaicos).toHaveCount(pis.length);
        for (let i = 0; i < pis.length; i++) {
          const m = await caja(mosaicos.nth(i));
          expect(m.height, `${pis[i]} no baja de 24 px`).toBeGreaterThanOrEqual(23.5);
          expect(m.y, `${pis[i]} empieza dentro de la caja`).toBeGreaterThanOrEqual(pi.y - 0.5);
          expect(m.y + m.height, `${pis[i]} termina dentro de la caja`).toBeLessThanOrEqual(pi.y + pi.height + 0.5);
        }
        const rejilla = page.locator('[data-segmentador="PI"] .tablero-mosaicos');
        const desborde = await rejilla.evaluate((e) => e.scrollHeight - e.clientHeight);
        expect(desborde, "la rejilla del PI no esconde filas").toBeLessThanOrEqual(1);
        if (process.env.CAPTURAS_P9_P10) {
          await page.screenshot({ path: `${process.env.CAPTURAS_P9_P10}/${pantalla.nombre}_${ancho}_${pis.length}pi.png` });
        }
      });
    }
  }

  test(`P9, ${ancho} px: PI, PROFESOR y Competencia no se pisan y Competencia no se mueve`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
    await abrir(page, "Histórico por profesor", SEIS);
    const lienzo = await caja(page.locator(".tablero-lienzo"));
    const pi = await caja(cajaDe(page, "PI"));
    const profesor = await caja(cajaDe(page, "PROFESOR"));
    const competencia = await caja(cajaDe(page, "Competencia"));
    expect(pi.y + pi.height, "el PI termina antes que PROFESOR").toBeLessThanOrEqual(profesor.y + 0.5);
    expect(profesor.y + profesor.height, "PROFESOR termina antes que Competencia").toBeLessThanOrEqual(competencia.y + 0.5);
    // PROFESOR medía 455 de cada 1080 y ahora 351.
    expect(profesor.height / lienzo.height, "PROFESOR ya no es la caja de 455").toBeLessThan(360 / 1080);
    expect(Math.abs(enElLienzo(competencia.y, lienzo) - 813 / 1080), "Competencia sigue en 813").toBeLessThan(0.002);
  });

  test(`P10, ${ancho} px: PI, Nivel Asignatura y Competencia no se pisan y caben en el lienzo`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
    await abrir(page, "Competencias por nivel", SEIS);
    const lienzo = await caja(page.locator(".tablero-lienzo"));
    const pi = await caja(cajaDe(page, "PI"));
    const nivel = await caja(cajaDe(page, "Nivel Asignatura"));
    const competencia = await caja(cajaDe(page, "Competencia"));
    expect(pi.y + pi.height, "el PI termina antes que Nivel Asignatura").toBeLessThanOrEqual(nivel.y + 0.5);
    expect(nivel.y + nivel.height, "Nivel Asignatura termina antes que Competencia").toBeLessThanOrEqual(competencia.y + 0.5);
    expect(competencia.y + competencia.height, "Competencia termina dentro del lienzo").toBeLessThanOrEqual(lienzo.y + lienzo.height + 0.5);
    // Nivel Asignatura y Competencia conservan su alto del .pbix (116 y 313 de cada 1080).
    expect(Math.abs(nivel.height / lienzo.height - 116 / 1080), "Nivel Asignatura conserva su alto").toBeLessThan(0.002);
    expect(Math.abs(competencia.height / lienzo.height - 313 / 1080), "Competencia conserva su alto").toBeLessThan(0.002);
  });
}
