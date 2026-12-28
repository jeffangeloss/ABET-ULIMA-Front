import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conIndicadores, fila, seccion } from "../tests/respuestas_tablero";
import { simularApi } from "./api_simulada";
import { abrirElRiel, cajaDe } from "./cajas_del_lienzo";

// La extensión cambia el zoom de página de Chromium. El ancho CSS disminuye y la interfaz se redistribuye.
const test = base.extend<{ paginaConZoom: (ancho: number) => Promise<Page> }>({
  paginaConZoom: async ({ playwright, baseURL }, usar) => {
    const extension = await mkdtemp(join(tmpdir(), "abet-21-zoom-"));
    try {
      await writeFile(join(extension, "manifest.json"), JSON.stringify({
        manifest_version: 3,
        name: "Zoom de prueba ABET",
        version: "1.0",
        background: { service_worker: "zoom.js" },
      }));
      await writeFile(join(extension, "zoom.js"), "chrome.runtime.onInstalled.addListener(() => {});");
      let contexto: Awaited<ReturnType<typeof playwright.chromium.launchPersistentContext>> | undefined;
      try {
        await usar(async (ancho) => {
          contexto = await playwright.chromium.launchPersistentContext("", {
            channel: "chromium",
            ignoreDefaultArgs: ["--disable-extensions"],
            args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
            baseURL,
            viewport: { width: ancho, height: 900 },
          });
          const pagina = contexto.pages()[0];
          await abrir(pagina);
          const escala = await pagina.evaluate(() => devicePixelRatio);
          const worker = contexto.serviceWorkers()[0] ?? await contexto.waitForEvent("serviceworker", { timeout: 5_000 });
          await worker.evaluate(async () => {
            const { chrome } = globalThis as unknown as {
              chrome: { tabs: { query: (filtro: { active: boolean }) => Promise<Array<{ id: number }>>; setZoom: (id: number, zoom: number) => Promise<void> } };
            };
            const [pestana] = await chrome.tabs.query({ active: true });
            await chrome.tabs.setZoom(pestana.id, 2);
          });
          await expect.poll(() => pagina.evaluate(() => devicePixelRatio)).toBe(escala * 2);
          expect(await pagina.evaluate(() => innerWidth)).toBe(ancho / 2);
          await abrirElRiel(pagina);
          return pagina;
        });
      } finally {
        await contexto?.close();
      }
    } finally {
      await rm(extension, { recursive: true, force: true });
    }
  },
});

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const pis = Array.from({ length: 21 }, (_, i) => `${Math.floor(i / 3) + 1}.${i % 3 + 1}`);
const descripcion = "Identifica condiciones del entorno de ensayo y documenta los criterios utilizados para comparar los resultados de una prueba de laboratorio. Explica las diferencias observadas y propone una verificación adicional.";

const tablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  secciones: [
    seccion("2026-2", "999001", "Laboratorio inventado", "401", ["Profesor Inventado Uno"]),
    seccion("2026-2", "999001", "Laboratorio inventado", "402", ["Profesor Inventado Dos"]),
  ],
  filas: pis.flatMap((pi) => [0, 1].map((s) => fila(s, [0, 1, 2, 2], { so: Number(pi[0]), pi }))),
}, ["7.3"]);
for (const indicador of tablero.indicadores ?? []) {
  if (indicador.pi_descripcion) indicador.pi_descripcion = descripcion;
}

async function abrir(page: Page, ruta = "historico") {
  await simularApi(page, "coordinacion_curso", { tablero });
  await page.goto(`/#/${ruta}`);
  if (ruta === "historico") await expect(page.getByRole("heading", { name: "Histórico por profesor", exact: true })).toBeVisible();
  await abrirElRiel(page);
}

const desborde = (elemento: Locator) => elemento.evaluate((e) => ({
  ancho: [e.scrollWidth, e.clientWidth],
  alto: [e.scrollHeight, e.clientHeight],
}));

async function medirGlobo(globo: Locator, texto = descripcion) {
  await expect(globo).toHaveText(texto);
  return globo.evaluate((e) => {
    const { left, right, top, bottom } = e.getBoundingClientRect();
    const ventana = window.visualViewport!;
    const limites = [ventana.offsetLeft, ventana.offsetTop, ventana.offsetLeft + ventana.width, ventana.offsetTop + ventana.height];
    const rect = [left, top, right, bottom].map(Math.round);
    const visible = [[left + 2, top + 2], [right - 2, bottom - 2]].every(([x, y]) =>
      e.contains(document.elementFromPoint(x, y)),
    );
    const { fontFamily, fontSize, fontWeight, lineHeight, textTransform, letterSpacing, wordSpacing, textAlign } = getComputedStyle(e);
    return {
      rect,
      limites: limites.map(Math.round),
      visible,
      ancho: [e.scrollWidth, e.clientWidth],
      alto: [e.scrollHeight, e.clientHeight],
      tipografia: { fontFamily, fontSize, fontWeight, lineHeight, textTransform, letterSpacing, wordSpacing, textAlign },
    };
  });
}

test.describe.configure({ mode: "parallel" });

for (const ancho of [1440, 768, 390]) {
  for (const zoom of [1, 2]) {
    test(`ABET-21 · P9 a ${ancho} px y ${zoom * 100} % · el PI y su descripción caben`, async ({ page: paginaNormal, paginaConZoom }) => {
      const page = zoom === 2 ? await paginaConZoom(ancho) : paginaNormal;
      if (zoom === 1) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await abrir(page);
      }
      const caja = cajaDe(page, "PI");
      const rejilla = caja.locator(".tablero-mosaicos");
      const botones = rejilla.getByRole("button");
      const globo = page.getByRole("tooltip");
      await expect(botones).toHaveCount(pis.length);
      const cerrado = { caja: await desborde(caja), rejilla: await desborde(rejilla) };
      await botones.nth(pis.length - 2).hover();
      const abierto = { caja: await desborde(caja), rejilla: await desborde(rejilla), globo: await medirGlobo(globo) };
      console.log(JSON.stringify({ ancho, zoom, cerrado, abierto }));
      const fuenteDelTablero = await page.locator(".tablero-contenedor").evaluate((e) => getComputedStyle(e).fontFamily);
      await expect.soft(globo).toHaveCSS("font-family", fuenteDelTablero);
      for (const medida of [cerrado.caja, cerrado.rejilla, abierto.caja, abierto.rejilla, abierto.globo]) {
        expect.soft(medida.ancho[0], "sin desborde horizontal").toBe(medida.ancho[1]);
        expect.soft(medida.alto[0], "sin desborde vertical").toBe(medida.alto[1]);
      }
      const { rect, limites, visible } = abierto.globo;
      expect.soft(rect[0], "borde izquierdo").toBeGreaterThanOrEqual(limites[0]);
      expect.soft(rect[1], "borde superior").toBeGreaterThanOrEqual(limites[1]);
      expect.soft(rect[2], "borde derecho").toBeLessThanOrEqual(limites[2]);
      expect.soft(rect[3], "borde inferior").toBeLessThanOrEqual(limites[3]);
      expect.soft(visible, "el recuadro no recorta el globo").toBe(true);
      expect((await botones.last().boundingBox())!.y).toBeGreaterThan((await botones.first().boundingBox())!.y);
      await page.keyboard.press("Escape");
      await expect(globo).toHaveCount(0);
    });
  }
}

test("P9 · el puntero pasa al globo y Escape lo cierra", async ({ page }) => {
  await abrir(page);
  const mosaico = cajaDe(page, "PI").getByRole("button", { name: "1.1", exact: true });
  const globo = page.getByRole("tooltip");
  await mosaico.hover();
  const origen = (await mosaico.boundingBox())!;
  const destino = (await globo.boundingBox())!;
  await page.mouse.move(origen.x + origen.width / 2, destino.y + 3, { steps: 8 });
  await expect(globo).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(globo).toHaveCount(0);
});

test("P9 · Tab muestra la descripción con foco visible y Escape conserva el foco", async ({ page }) => {
  await abrir(page);
  const mosaico = cajaDe(page, "PI").getByRole("button", { name: "1.1", exact: true });
  const globo = page.getByRole("tooltip");
  await mosaico.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(mosaico).toBeFocused();
  await expect(mosaico).toHaveCSS("outline-width", "2px");
  await expect(mosaico).toHaveCSS("outline-style", "solid");
  await expect(mosaico).toHaveAccessibleDescription(new RegExp(descripcion.replaceAll(".", "\\.")));
  await expect(globo).toHaveText(descripcion);
  await page.keyboard.press("Escape");
  await expect(globo).toHaveCount(0);
  await expect(mosaico).toBeFocused();
  const sinDescripcion = cajaDe(page, "PI").getByRole("button", { name: "7.3", exact: true });
  await sinDescripcion.focus();
  await expect(globo).toHaveCount(0);
});

test.describe("P9 con toque", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("el toque muestra la descripción, aplica el filtro y tocar fuera cierra el globo", async ({ page }) => {
    await abrir(page);
    const mosaico = cajaDe(page, "PI").getByRole("button", { name: "1.1", exact: true });
    const globo = page.getByRole("tooltip");
    await mosaico.tap();
    await expect(mosaico).toHaveAttribute("aria-pressed", "true");
    expect((await medirGlobo(globo)).visible).toBe(true);
    await cajaDe(page, "PI").getByText("PI", { exact: true }).tap();
    await expect(globo).toHaveCount(0);
    await expect(mosaico).toHaveAttribute("aria-pressed", "true");
  });
});

test("P9 · el globo prefiere el espacio libre en los bordes superior e inferior", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await abrir(page);
  const mosaico = cajaDe(page, "PI").getByRole("button", { name: "7.2", exact: true });
  const globo = page.getByRole("tooltip");
  for (const arriba of [8, 630]) {
    await mosaico.evaluate((e, y) => window.scrollBy(0, e.getBoundingClientRect().top - y), arriba);
    await mosaico.hover();
    const { rect, visible } = await medirGlobo(globo);
    expect(visible).toBe(true);
    const boton = (await mosaico.boundingBox())!;
    if (arriba === 8) expect(rect[1]).toBeGreaterThanOrEqual(Math.floor(boton.y + boton.height));
    else expect(rect[3]).toBeLessThanOrEqual(Math.ceil(boton.y));
    await page.mouse.move(0, 0);
    await expect(globo).toHaveCount(0);
  }
});

test("P8 · el filtro PI y las etiquetas de las barras muestran la descripción completa", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await abrir(page, "resumen");
  await page.getByRole("checkbox", { name: "2026-2", exact: true }).check();
  const globo = page.getByRole("tooltip");
  const mosaico = cajaDe(page, "PI").getByRole("button", { name: "1.1", exact: true });
  await mosaico.hover();
  expect((await medirGlobo(globo)).visible).toBe(true);
  await page.keyboard.press("Escape");
  const etiqueta = page.locator('[data-etiqueta-fila="1.1"]').getByText("PI 1.1", { exact: true });
  await etiqueta.hover();
  expect((await medirGlobo(globo, `PI 1.1. ${descripcion}`)).visible).toBe(true);
  await page.keyboard.press("Escape");
  await expect(globo).toHaveCount(0);
});
