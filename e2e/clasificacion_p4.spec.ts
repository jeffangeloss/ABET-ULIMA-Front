import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { simularApi, type Clasificacion } from "./api_simulada";
import { clasificarTodo, declararSiHaceFalta } from "./comun";

// Escenario @playwright de US-148 en specs/017-clasificacion-y-sintesis/aceptacion/p4_clasifica.feature del Back (T052 y
// T064). La API es la simulada de e2e/api_simulada.ts con datos inventados, así que basta el Front de Vite que levanta
// playwright.config.ts. Con DIR_CAPTURAS, cada estado deja su captura de la región «Análisis por indicador», fuera del repo.

const ANCHOS = [375, 1100] as const;
const SECCION_701 = "5643 Química General, sección 701, 2026-1";
const CATEGORIAS = ["Contenido", "Metodología", "Alumnos", "Articulación curricular"];

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

/** Abre P4 de la 31 de la 701 con lo que trae la ruta 14 y devuelve la región del análisis. */
async function abrirP4(page: Page, clasificacion: Clasificacion, ancho: number, opciones: { declarar422?: boolean } = {}) {
  await page.setViewportSize({ width: ancho, height: 900 });
  const api = await simularApi(page, "docente701", { clasificacion, ...opciones });
  await page.goto("/");
  await page.getByRole("listitem").filter({ hasText: SECCION_701 }).getByRole("button", { name: "Ver resultado" }).click();
  const region = page.getByRole("region", { name: "Análisis por indicador" });
  await expect(region).toBeVisible();
  return { api, region };
}

async function sinDesplazamientoLateral(page: Page) {
  const { documento, cuerpo, ventana } = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    cuerpo: document.body.scrollWidth,
    ventana: document.documentElement.clientWidth,
  }));
  expect(documento, "ancho del documento").toBeLessThanOrEqual(ventana);
  expect(cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(ventana);
}

async function capturar(region: ReturnType<Page["getByRole"]>, nombre: string) {
  const carpeta = process.env.DIR_CAPTURAS;
  if (!carpeta) return;
  mkdirSync(carpeta, { recursive: true });
  await region.screenshot({ path: path.join(carpeta, nombre) });
}

for (const ancho of ANCHOS) {
  test.describe(`US-148 · P4 clasifica a ${ancho} px`, () => {
    test(`A ${ancho} px los grupos de casillas no desplazan la página a lo ancho y se recorren con el teclado`, async ({ page }) => {
      const { api, region } = await abrirP4(page, "vacia", ancho);
      await sinDesplazamientoLateral(page);
      await capturar(region, `p4_despues_${ancho}_sin_marcar.png`);

      // Cada casilla es un objetivo de 44 px como mínimo, y cada grupo trae sus cuatro categorías en el orden del catálogo.
      for (const campo of ["causa", "acción"]) {
        const grupo = region.getByRole("group", { name: `Categorías de la ${campo} de 6.1` });
        const casillas = grupo.getByRole("checkbox");
        await expect(casillas).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
          const fila = grupo.locator("label").nth(i);
          await expect(fila).toHaveText(CATEGORIAS[i]);
          const caja = (await fila.boundingBox())!;
          expect(caja.height, `alto de «${CATEGORIAS[i]}» en la ${campo}`).toBeGreaterThanOrEqual(44);
          expect(caja.width, `ancho de «${CATEGORIAS[i]}» en la ${campo}`).toBeGreaterThanOrEqual(44);
        }
      }

      // El teclado recorre las casillas en orden, con su nombre y su ayuda, y el foco se ve.
      await region.getByLabel("Causa probable").focus();
      await page.keyboard.press("Tab");
      for (let i = 0; i < 4; i++) {
        const foco = await page.evaluate(() => {
          const el = document.activeElement as HTMLInputElement;
          const ayuda = document.getElementById(el.getAttribute("aria-describedby") ?? "");
          return { nombre: el.labels?.[0]?.textContent, ayuda: ayuda?.textContent ?? "", contorno: getComputedStyle(el).outlineStyle };
        });
        expect(foco.nombre).toBe(CATEGORIAS[i]);
        expect(foco.ayuda).toContain("Describa el grupo, sin nombres, códigos ni correos de estudiantes.");
        expect(foco.contorno).not.toBe("none");
        if (i < 3) await page.keyboard.press("Tab");
      }
      await page.keyboard.press("Tab");
      await expect(region.getByLabel("Acción de mejora")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox").first()).toBeFocused();

      // Marcar una casilla no desplaza la página, y con colores forzados las casillas siguen a la vista.
      await region.getByRole("group", { name: "Categorías de la causa de 6.1" }).getByRole("checkbox", { name: "Alumnos" }).check();
      await page.emulateMedia({ forcedColors: "active" });
      await expect(region.getByRole("group", { name: "Categorías de la causa de 6.1" }).getByRole("checkbox", { name: "Alumnos" })).toBeChecked();
      await sinDesplazamientoLateral(page);
      expect(api.sinRespuesta).toEqual([]);
    });

    test(`A ${ancho} px la declaración con sus insignias y el aviso de la declaración sin clasificar no desplazan la página`, async ({ page }) => {
      const { api, region } = await abrirP4(page, "declaracion_sin_clasificar", ancho);
      await expect(region.getByText("Su declaración no tiene clasificación. Clasifique y declare de nuevo.")).toBeVisible();
      await expect(region.getByText("Sin clasificar")).toHaveCount(1);
      await sinDesplazamientoLateral(page);
      await capturar(region, `p4_despues_${ancho}_declaracion_sin_clasificar.png`);

      const clasificada = await abrirP4(page, "declaracion", ancho);
      const declarado = clasificada.region.getByRole("group", { name: "Categorías declaradas de 6.1" });
      await expect(declarado.getByRole("listitem")).toHaveText(["Alumnos", "Contenido", "Metodología"]);
      await sinDesplazamientoLateral(page);
      await capturar(clasificada.region, `p4_despues_${ancho}_declaracion_clasificada.png`);
      expect(api.sinRespuesta).toEqual([]);
    });

    test(`A ${ancho} px el 422 de la clasificación y lo que falta marcar se leen sin desplazar la página`, async ({ page }) => {
      const { region } = await abrirP4(page, "borrador", ancho, { declarar422: true });
      const declarar = region.getByRole("button", { name: "Guardar declaración" });
      await expect(declarar).toBeEnabled();
      await region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox", { name: "Contenido" }).uncheck();
      await region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox", { name: "Metodología" }).uncheck();
      await expect(declarar).toBeDisabled();
      await expect(region.getByText("Falta clasificar la acción de 6.1.")).toBeVisible();
      await capturar(region, `p4_despues_${ancho}_falta_clasificar.png`);
      await region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox", { name: "Contenido" }).check();
      await expect(declarar).toBeEnabled();
      await declarar.click();
      await expect(region.getByRole("alert")).toHaveText("Clasifique la causa y la acción de cada indicador con al menos una categoría.");
      await sinDesplazamientoLateral(page);
    });
  });
}

test.describe("US-148 · Los humos que declaran marcan una categoría en cada campo", () => {
  test("clasificarTodo marca una categoría en la causa y otra en la acción de cada PI, y declararSiHaceFalta declara", async ({ page }) => {
    const cuerpos: unknown[] = [];
    const { api, region } = await abrirP4(page, "vacia", 1100);
    page.on("request", (r) => r.method() === "PUT" && cuerpos.push(r.postDataJSON()));
    await clasificarTodo(region);
    const causa = region.getByRole("group", { name: "Categorías de la causa de 6.1" });
    const accion = region.getByRole("group", { name: "Categorías de la acción de 6.1" });
    await expect(causa.getByRole("checkbox", { name: "Alumnos" })).toBeChecked();
    await expect(causa.getByRole("checkbox", { checked: true })).toHaveCount(1);
    await expect(accion.getByRole("checkbox", { name: "Metodología" })).toBeChecked();
    await expect(accion.getByRole("checkbox", { checked: true })).toHaveCount(1);
    await declararSiHaceFalta(page);
    await expect(region.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
    expect(cuerpos.length, "guardados antes de declarar").toBeGreaterThan(0);
    expect(cuerpos.at(-1)).toMatchObject({ indicadores: [{ pi: "6.1", categorias_causa: ["ALUMNOS"], categorias_accion: ["METODOLOGIA"] }] });
    expect(api.sinRespuesta).toEqual([]);
  });

  test("con un Back anterior a la 017 clasificarTodo no hace nada y el PUT no trae categorías", async ({ page }) => {
    const cuerpos: unknown[] = [];
    const { api, region } = await abrirP4(page, "anterior", 1100);
    page.on("request", (r) => r.method() === "PUT" && cuerpos.push(r.postDataJSON()));
    await clasificarTodo(region);
    await expect(region.getByRole("checkbox")).toHaveCount(0);
    await declararSiHaceFalta(page);
    expect(JSON.stringify(cuerpos)).not.toContain("categorias");
    expect(api.sinRespuesta).toEqual([]);
  });
});
