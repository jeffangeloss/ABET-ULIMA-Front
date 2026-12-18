import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { simularApi, type OpcionesDeLaApi } from "./api_simulada";

// Spec 016, T042 y T043, ajustados por la spec 022 (T355). La entrada al R-18 de P8, la descarga de P12 y el «Subir export» de P2 según puede_subir, vistos en el navegador a 375 y a
// 1100 px con la API simulada de e2e/api_simulada.ts y datos inventados, así que basta el Front de Vite que levanta
// playwright.config.ts. Las capturas de T054 salen solo si CAPTURAS_016 trae una carpeta, que debe estar fuera del repositorio.

const ANCHOS = [375, 1100] as const;
const ALTO = 812;
// Spec 022, T355. P8 ya no descarga: su botón «Descargar el R-18 del curso (propuesta)» pasó a «Ver el R-18 del curso», que lleva a P12,
// y la descarga («Descargar el R-18», con el nombre oficial, sin _PROPUESTA) vive en P12.
const ENTRADA = "Ver el R-18 del curso";
const BOTON = "Descargar el R-18";
const NOMBRE_DEL_LIBRO = "R018_450002_2026-2.xlsx";
const CAPTURAS = process.env.CAPTURAS_016 ?? "";

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

async function capturar(page: Page, nombre: string, ancho: number) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await page.screenshot({ path: path.join(CAPTURAS, `${nombre}_${ancho}.png`), fullPage: true });
}

async function sinDesplazamientoLateral(page: Page) {
  const m = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    cuerpo: document.body.scrollWidth,
    ventana: document.documentElement.clientWidth,
  }));
  expect(m.documento, "ancho del documento").toBeLessThanOrEqual(m.ventana);
  expect(m.cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(m.ventana);
}

/** El Director abre «Resumen de la carrera» desde el menú y elige el curso 450002 del 2026-2, que es cuando P8 ofrece la entrada al R-18. */
async function abrirP8(page: Page, opciones: OpcionesDeLaApi = {}) {
  const api = await simularApi(page, "director_ambiental", opciones);
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen de la carrera", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resumen de la carrera", exact: true })).toBeVisible();
  // Cambio del 2026-12-18 (spec 026, T822). Bajo 768 px el riel se pliega detrás de «Filtros (N)»: se abre antes de elegir el curso.
  await expect(page.getByRole("group", { name: /^Tablero de / })).toBeVisible();
  const filtros = page.getByRole("button", { name: /^Filtros \(\d+\)$/ });
  if ((await filtros.count()) > 0 && (await filtros.getAttribute("aria-expanded")) === "false") await filtros.click();
  await page.locator('[data-segmentador="CURSO"]').getByRole("button", { name: /Principios de Ingeniería Sostenible/ }).click();
  await expect(page.getByRole("button", { name: ENTRADA })).toBeVisible();
  return api;
}

/** Spec 022. Pulsa la entrada de P8 y espera a P12 de 450002 con la descarga a la vista. */
async function abrirP12(page: Page, opciones: OpcionesDeLaApi = {}) {
  const api = await abrirP8(page, opciones);
  await page.getByRole("button", { name: ENTRADA }).click();
  await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: BOTON })).toBeVisible();
  return api;
}

async function abrirP2(page: Page) {
  const api = await simularApi(page, "director_ambiental");
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Secciones de la carrera" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Secciones de la carrera", exact: true })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  return api;
}

test.describe("US-132 · La entrada al R-18 en P8 y su descarga en P12", () => {
  for (const ancho of ANCHOS) {
    test(`P8 ofrece «Ver el R-18 del curso» sin aviso, sin pedir el R-18 y sin desplazar la página (${ancho} px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrirP8(page);
      const boton = page.getByRole("button", { name: ENTRADA });
      await expect(boton).toBeVisible();
      await expect(page.getByText(/propuesta/i)).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Descargar/ })).toHaveCount(0);
      const caja = (await boton.boundingBox())!;
      expect(caja.height).toBeGreaterThanOrEqual(40);
      expect(caja.x).toBeGreaterThanOrEqual(0);
      expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
      await sinDesplazamientoLateral(page);
      await capturar(page, "P8_despues", ancho);
      // P8 no pide la ruta 22 ni la 29 mientras no se pulsa el botón.
      expect(api.pedidas.filter((r) => /\/api\/(r18|resumen-curso\/r18)/.test(r))).toEqual([]);
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  test("El clic abre P12 con el periodo de la cabecera y la clave del curso, y no descarga nada", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: ALTO });
    const api = await abrirP12(page);
    await expect(page).toHaveURL(/#\/r18\?asignatura=450002$/);
    // StrictMode repite el efecto de P12 en el Vite de desarrollo, así que se comparan las peticiones distintas.
    expect([...new Set(api.pedidas.filter((r) => r.includes("/api/r18")))]).toEqual(["GET /api/r18?periodo=2026-2&asignatura=450002"]);
    expect(api.pedidas.filter((r) => r.includes("r18.xlsx"))).toEqual([]);
    await sinDesplazamientoLateral(page);
    expect(api.sinRespuesta).toEqual([]);
  });

  test("El clic en «Descargar el R-18» descarga el libro con el nombre oficial y pide solo la ruta 22 con GET", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: ALTO });
    const api = await abrirP12(page);
    const descarga = page.waitForEvent("download");
    await page.getByRole("button", { name: BOTON }).click();
    const nombre = (await descarga).suggestedFilename();
    expect(nombre).toBe(NOMBRE_DEL_LIBRO);
    expect(nombre).not.toMatch(/_PROPUESTA/);
    expect(api.pedidas.filter((r) => r.includes("r18.xlsx"))).toEqual(["GET /api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002"]);
    expect(api.sinRespuesta).toEqual([]);
  });

  for (const ancho of ANCHOS) {
    test(`Mientras se arma el libro el botón dice «Preparando el R-18…» y está deshabilitado (${ancho} px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrirP12(page, { r18: "lento" });
      await page.getByRole("button", { name: BOTON }).click();
      const preparando = page.getByRole("button", { name: "Preparando el R-18…" });
      await expect(preparando).toBeDisabled();
      await expect(page.locator("[data-componente='estado-r18']")).toHaveText("Preparando el R-18…");
      await sinDesplazamientoLateral(page);
      await capturar(page, "P12_preparando", ancho);
      const descarga = page.waitForEvent("download");
      api.soltarR18();
      await descarga;
      await expect(page.getByRole("button", { name: BOTON })).toBeEnabled();
      await expect(page.locator("[data-componente='estado-r18']")).toHaveText("");
    });

    test(`Un 409 de la ruta 22 se dice debajo del botón de P12 y el botón vuelve a quedar habilitado (${ancho} px)`, async ({ page }) => {
      const detail = "Faltan R-17 del curso en el periodo (completos 0 de 1). El R-18 se arma cuando todos están completos.";
      await page.setViewportSize({ width: ancho, height: ALTO });
      await abrirP12(page, { r18: { status: 409, detail } });
      await page.getByRole("button", { name: BOTON }).click();
      await expect(page.getByRole("alert")).toHaveText(detail);
      await expect(page.getByRole("button", { name: BOTON })).toBeEnabled();
      await sinDesplazamientoLateral(page);
      await capturar(page, "P12_error_409", ancho);
    });
  }

  test("El foco llega a la entrada de P8 con el teclado y se ve", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: ALTO });
    await abrirP8(page);
    const boton = page.getByRole("button", { name: ENTRADA });
    await boton.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(boton).toBeFocused();
    const contorno = await boton.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(contorno).not.toBe("none");
    // Con Enter abre P12.
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/r18\?asignatura=450002$/);
  });
});

test.describe("US-135 · «Subir export» en P2 según puede_subir", () => {
  for (const ancho of ANCHOS) {
    test(`P2 de la coordinación ofrece «Subir export» solo en la sección que dicta (${ancho} px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrirP2(page);
      const dicta = page.getByRole("listitem").filter({ hasText: "450004 Curso Inventado de Prueba, sección 410" });
      const lee = page.getByRole("listitem").filter({ hasText: "450002 Principios de Ingeniería Sostenible, sección 410" });
      await expect(dicta.getByRole("button", { name: "Subir export" })).toBeVisible();
      await expect(lee.getByRole("button", { name: "Subir export" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Subir export" })).toHaveCount(1);
      await sinDesplazamientoLateral(page);
      await capturar(page, "P2_despues", ancho);
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  test("«Subir export» de la sección que dicta abre P3 de 450004 sección 410", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: ALTO });
    await abrirP2(page);
    await page.getByRole("button", { name: "Subir export" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Subir export", exact: true })).toBeVisible();
    await expect(page.getByText("450004 Curso Inventado de Prueba, sección 410, 2026-2")).toBeVisible();
  });
});
