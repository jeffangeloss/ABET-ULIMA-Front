import { expect, test, type Locator, type Page } from "@playwright/test";
import { simularApi } from "./api_simulada";
import { fila, seccion } from "../tests/respuestas_tablero";
import type { RespuestaTablero } from "../src/servicios/tablero";

// Enmienda del 2026-12-10 de la spec 011, P8. Jefferson: «PI se ve comprimido y profesor muy grande». Con 6 PI la caja «PI» del
// lienzo fijo (77 de alto en el .pbix) cortaba la segunda fila de mosaicos y la de «PROFESOR» (387) daba un solo mosaico enorme. La
// caja del PI crece a 180 y la de PROFESOR baja a 284, que terminan donde terminaba PROFESOR (733), así que SECCIÓN no se mueve.
// Corre con la API simulada y el Vite que levanta playwright.config.ts: npx playwright test e2e/p8_cajas_pi_y_profesor.spec.ts --project otros.

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SEIS = ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];
const NUEVE = ["1.1", "1.2", "1.3", "2.1", "2.2", "2.3", "7.1", "7.2", "7.3"];

/** Dos cursos inventados de Ambiental en 2026-2, cada uno con una sección y un solo profesor: uno con 6 PI y otro con 9. */
const tablero: RespuestaTablero = {
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  carreras: [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }],
  secciones: [
    seccion("2026-2", "990001", "Curso Inventado Seis", "401", ["Profesor Inventado Uno"]),
    seccion("2026-2", "990002", "Curso Inventado Nueve", "402", ["Profesor Inventado Dos"]),
  ],
  filas: [
    ...SEIS.map((pi) => fila(0, [0, 1, 2, 2], { carrera: "AMB", so: Number(pi.split(".")[0]), pi })),
    ...NUEVE.map((pi) => fila(1, [1, 1, 2, 1], { carrera: "AMB", so: Number(pi.split(".")[0]), pi })),
  ],
};

async function abrirP8(page: Page, curso: string) {
  await simularApi(page, "director_ambiental", { tablero });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resumen del curso", exact: true })).toBeVisible();
  await page.locator('[data-segmentador="CURSO"]').getByRole("button", { name: curso }).click();
}

/** La caja del lienzo que contiene un segmentador. */
const cajaDe = (page: Page, titulo: string): Locator => page.locator(`[data-segmentador="${titulo}"]`).locator("xpath=..");

async function caja(l: Locator) {
  const c = await l.boundingBox();
  expect(c, "la caja se dibuja").not.toBeNull();
  return c!;
}

for (const ancho of [1240, 1366, 1920]) {
  for (const [curso, pis] of [
    ["Curso Inventado Seis", SEIS],
    ["Curso Inventado Nueve", NUEVE],
  ] as const) {
    test(`${ancho} px, ${pis.length} PI: cada mosaico del PI cabe entero en su caja`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
      await abrirP8(page, curso);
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
      if (process.env.CAPTURAS_P8) await page.screenshot({ path: `${process.env.CAPTURAS_P8}/p8_${ancho}_${pis.length}pi.png` });
    });
  }

  test(`${ancho} px: PI, PROFESOR y SECCIÓN no se pisan y PROFESOR es más baja que antes`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
    await abrirP8(page, "Curso Inventado Seis");
    const lienzo = await caja(page.locator(".tablero-lienzo"));
    const pi = await caja(cajaDe(page, "PI"));
    const profesor = await caja(cajaDe(page, "PROFESOR"));
    const seccionCaja = await caja(cajaDe(page, "SECCIÓN"));
    expect(pi.y + pi.height, "el PI termina antes que PROFESOR").toBeLessThanOrEqual(profesor.y + 0.5);
    expect(profesor.y + profesor.height, "PROFESOR termina antes que SECCIÓN").toBeLessThanOrEqual(seccionCaja.y + 0.5);
    // En el lienzo de 1080, PROFESOR medía 387 y ahora 284: menos de 300 de cada 1080.
    expect(profesor.height / lienzo.height, "PROFESOR ya no es la caja de 387").toBeLessThan(300 / 1080);
    // SECCIÓN sigue en y = 755 del lienzo.
    expect(Math.abs((seccionCaja.y - lienzo.y) / lienzo.height - 755 / 1080), "SECCIÓN no se mueve").toBeLessThan(0.002);
  });
}
