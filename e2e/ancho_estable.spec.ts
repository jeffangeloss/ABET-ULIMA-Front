import { expect, test, type Locator } from "@playwright/test";
import { ROTULO_COMPETENCIAS, rotuloDeLogros, tituloDeLogros } from "../src/servicios/rotulos";
import { usuarioDirector } from "../tests/respuestas_r18";
import { simularApi } from "./api_simulada";

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

async function cajaDe(elemento: Locator) {
  const caja = await elemento.boundingBox();
  if (!caja) throw new Error(`No se puede medir ${elemento}.`);
  return caja;
}

for (const { width, height } of [
  { width: 375, height: 812 },
  { width: 1100, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`Los paneles conservan la alineación y no desbordan la página a ${width}×${height} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const api = await simularApi(page, "director_ambiental");
    await page.goto("/");

    const menu = page.locator('nav[aria-label="Menú principal"]');
    const botones = menu.getByRole("button");
    await expect(botones).toHaveCount(7);
    await expect(menu.getByRole("button", { name: ROTULO_COMPETENCIAS })).toBeVisible();
    const principal = page.getByRole("main");
    let referencia: Record<string, number> | undefined;

    for (const rotulo of await botones.allTextContents()) {
      const nombre = rotulo.trim();
      await test.step(nombre, async () => {
        const boton = menu.getByRole("button", { name: nombre, exact: true });
        await boton.click();
        await expect(boton).toHaveAttribute("aria-current", "page");
        const titulo = principal.getByRole("heading", {
          level: 1,
          name: nombre === rotuloDeLogros(usuarioDirector) ? tituloDeLogros(usuarioDirector) : nombre,
          exact: true,
        });
        await expect(titulo).toBeVisible();
        await expect(principal.locator('[data-componente="esqueleto"]')).toHaveCount(0);

        const cabecera = await cajaDe(page.locator("header > div"));
        const medidas = {
          "izquierda de la cabecera": cabecera.x,
          "ancho de la cabecera": cabecera.width,
          "izquierda del menú": (await cajaDe(menu)).x,
          "izquierda del contenido": (await cajaDe(principal)).x,
          "izquierda del título": (await cajaDe(titulo)).x,
        };
        referencia ??= medidas;
        for (const [borde, medida] of Object.entries(medidas)) {
          expect(Math.abs(medida - referencia[borde]), borde).toBeLessThanOrEqual(1);
        }

        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth, "la página no se desplaza a lo ancho").toBeLessThanOrEqual(clientWidth);
      });
    }
    expect(api.sinRespuesta).toEqual([]);
  });
}
