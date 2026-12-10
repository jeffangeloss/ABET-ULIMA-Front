import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { simularApi, type OpcionesDeLaApi } from "./api_simulada";

// Spec 016, T042 y T043. El botón del R-18 de P8 y el «Subir export» de P2 según puede_subir, vistos en el navegador a 375 y a
// 1100 px con la API simulada de e2e/api_simulada.ts y datos inventados, así que basta el Front de Vite que levanta
// playwright.config.ts. Las capturas de T054 salen solo si CAPTURAS_016 trae una carpeta, que debe estar fuera del repositorio.

const ANCHOS = [375, 1100] as const;
const ALTO = 812;
const BOTON = "Descargar el R-18 del curso (propuesta)";
const AVISO = "Este formato es una propuesta y no es la plantilla oficial del R-18 de la carrera.";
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

/** El Director abre «Resumen del curso» desde el menú y elige el curso 450002 del 2026-2, que es cuando P8 ofrece el R-18. */
async function abrirP8(page: Page, opciones: OpcionesDeLaApi = {}) {
  const api = await simularApi(page, "director_ambiental", opciones);
  await page.goto("/");
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resumen del curso", exact: true })).toBeVisible();
  await page.locator('[data-segmentador="CURSO"]').getByRole("button", { name: /Principios de Ingeniería Sostenible/ }).click();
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

test.describe("US-132 · El botón del R-18 en P8", () => {
  for (const ancho of ANCHOS) {
    test(`P8 ofrece el botón del R-18 con su aviso y sin desplazar la página (${ancho} px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrirP8(page);
      const boton = page.getByRole("button", { name: BOTON });
      await expect(boton).toBeVisible();
      await expect(page.getByText(AVISO)).toBeVisible();
      const caja = (await boton.boundingBox())!;
      expect(caja.height).toBeGreaterThanOrEqual(40);
      expect(caja.x).toBeGreaterThanOrEqual(0);
      expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
      await sinDesplazamientoLateral(page);
      await capturar(page, "P8_despues", ancho);
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  test("El clic descarga el libro con el nombre de la API y pide solo la ruta 22 con GET", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: ALTO });
    const api = await abrirP8(page);
    const descarga = page.waitForEvent("download");
    await page.getByRole("button", { name: BOTON }).click();
    expect((await descarga).suggestedFilename()).toBe("R018_450002_2026-2_PROPUESTA.xlsx");
    expect(api.pedidas.filter((r) => r.includes("r18.xlsx"))).toEqual(["GET /api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002"]);
    expect(api.sinRespuesta).toEqual([]);
  });

  for (const ancho of ANCHOS) {
    test(`Mientras se arma el libro el botón dice «Preparando el R-18…» y está deshabilitado (${ancho} px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrirP8(page, { r18: "lento" });
      await page.getByRole("button", { name: BOTON }).click();
      const preparando = page.getByRole("button", { name: "Preparando el R-18…" });
      await expect(preparando).toBeDisabled();
      await expect(page.locator("[data-componente='estado-r18']")).toHaveText("Preparando el R-18…");
      await sinDesplazamientoLateral(page);
      await capturar(page, "P8_preparando", ancho);
      const descarga = page.waitForEvent("download");
      api.soltarR18();
      await descarga;
      await expect(page.getByRole("button", { name: BOTON })).toBeEnabled();
      await expect(page.locator("[data-componente='estado-r18']")).toHaveText("");
    });

    test(`Un 409 de la ruta 22 se dice dentro de P8 y el botón vuelve a quedar habilitado (${ancho} px)`, async ({ page }) => {
      const detail = "Ninguna sección del curso tiene una carga publicada para el R-18.";
      await page.setViewportSize({ width: ancho, height: ALTO });
      await abrirP8(page, { r18: { status: 409, detail } });
      await page.getByRole("button", { name: BOTON }).click();
      await expect(page.getByRole("alert")).toHaveText(detail);
      await expect(page.getByRole("button", { name: BOTON })).toBeEnabled();
      await sinDesplazamientoLateral(page);
      await capturar(page, "P8_error_409", ancho);
    });
  }

  test("El foco llega al botón con el teclado y se ve", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: ALTO });
    await abrirP8(page);
    const boton = page.getByRole("button", { name: BOTON });
    await boton.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(boton).toBeFocused();
    const contorno = await boton.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(contorno).not.toBe("none");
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
