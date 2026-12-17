import { expect, test, type Page } from "@playwright/test";
import { indicadores31, resultados701, simularApi } from "./api_simulada";

// Regresión de US-221. P6 conserva la frase de alumnos al pasar P4 a pestañas.
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SECCION_701 = "5643 Química General, sección 701, 2026-1";

/** Abre «Resultado de la carga» de la 701 desde «Mis secciones» y espera «Cómo va su sección». */
async function irAlResultado(page: Page) {
  await page.goto("/");
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); P2 se abre desde el menú.
  await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Mis secciones", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mis secciones", exact: true })).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: SECCION_701 }).getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Cómo va su sección" })).toBeVisible();
}

const FRASE_DE_6_1 = "Le faltó 1 alumno para llegar a la meta.";

const LLEGA = { alumnos_para_la_meta: 18, faltan_para_la_meta: 0, pasa_la_meta_por: 0 };
async function prepararApiConUnoQueLlega(page: Page) {
  const api = await simularApi(page, "docente701");
  const llega = {
    ...indicadores31.indicadores[0],
    pi: "6.2",
    estudiantes_por_nivel: [2, 2, 10, 8] as [number, number, number, number],
    logrados: 18,
    pct_sobre_calificados: 81.8,
    pct_sobre_total: 81.8,
    en_meta: true,
    semaforo: "VERDE" as const,
    ...LLEGA,
  };
  await page.route("**/api/cargas/31/indicadores", (ruta) =>
    ruta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ...indicadores31, indicadores: [indicadores31.indicadores[0], llega] }),
    }),
  );
  await page.route(/\/api\/resultados/, (ruta) => {
    const seccion = resultados701.secciones[0];
    const { semaforo: _s, hallazgo: _h, tipo_registro: _t, ...piDeLogros } = llega as typeof llega & { hallazgo?: string; tipo_registro?: string };
    return ruta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ...resultados701, secciones: [{ ...seccion, pi: ["6.1", "6.2"], indicadores: [seccion.indicadores[0], { ...piDeLogros, so: 6 }] }] }),
    });
  });
  return api;
}

test("P6 escribe la frase solo en el PI que no llega a la meta (US-221)", async ({ page }) => {
  const api = await prepararApiConUnoQueLlega(page);
  await irAlResultado(page);
  await page.getByRole("button", { name: "Ver mis logros por SO" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)", exact: true })).toBeVisible();
  const filas = page.getByRole("region", { name: "SO 6" }).getByRole("listitem");
  const noLlega = filas.filter({ hasText: /^6\.1 · / });
  const llega = filas.filter({ hasText: /^6\.2 · / });
  await expect(noLlega.locator("[data-frase-alumnos]")).toHaveText(FRASE_DE_6_1);
  await expect(llega).toHaveCount(1);
  await expect(llega.locator("[data-frase-alumnos]")).toHaveCount(0);
  expect(api.sinRespuesta).toEqual([]);
});
