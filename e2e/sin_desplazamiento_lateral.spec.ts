import { expect, test } from "@playwright/test";
import { simularApi } from "./api_simulada";
import { tableroCarrera } from "../tests/respuestas_tablero";

// Spec 026, T830. accesibilidad_del_tablero.feature, «La página no se desplaza de lado a ningún ancho»: la coordinación de la carrera Industrial abre
// el resumen a 1366, a 768 y a 375 px y el ancho del documento no pasa del ancho de la ventana. jsdom deja todo ancho en cero, así que solo un navegador
// lo mide. La API es la simulada de e2e/api_simulada.ts con la ruta 28 sustituida por la de Industrial de tests/respuestas_tablero.ts (cursos 999103 a
// 999105, profesores «Profesor Inventado …»). Corre con
//   PUERTO_VISUAL=5198 npx playwright test e2e/sin_desplazamiento_lateral.spec.ts --project=otros

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

/** La ruta 28 de Industrial con sus secciones en 2026-2, el periodo que la cuenta simulada de la carrera abre por omisión. */
const industrialEn20262 = { ...tableroCarrera, secciones: tableroCarrera.secciones.map((s) => ({ ...s, periodo: "2026-2" })) };

const ANCHOS = [
  { width: 1366, height: 900 },
  { width: 768, height: 1024 },
  { width: 375, height: 812 },
] as const;

test("La página no se desplaza de lado a ningún ancho", async ({ page }) => {
  // La cuenta de la coordinación de la carrera de la simulada es la del Director; su tablero lleva los datos de Industrial.
  const api = await simularApi(page, "director_ambiental", { tablero: industrialEn20262 });
  for (const { width, height } of ANCHOS) {
    await test.step(`${width} px`, async () => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen de la carrera", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Resumen de la carrera", exact: true })).toBeVisible();
      await expect(page.locator('[data-componente="lienzo"]')).toBeVisible();
      // Las tres piezas de la carrera sin curso (la tarjeta, una barra por curso y «SO y sus indicadores») están dibujadas antes de medir.
      await expect(page.locator("figure[data-visual]")).toHaveCount(3);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      expect(clientWidth, `la ventana mide ${width} px`).toBeGreaterThan(0);
      expect(scrollWidth, `a ${width} px el ancho del documento no pasa del de la ventana`).toBeLessThanOrEqual(clientWidth);
    });
  }
  expect(api.sinRespuesta).toEqual([]);
});
