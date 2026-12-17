import { expect, test, type Page } from "@playwright/test";
import { simularApi } from "./api_simulada";
import { declararSiHaceFalta } from "./comun";
import { descripcion23, seisPI } from "../tests/spec021/datos";
import { constancia412 } from "../tests/respuestas_meta";

// Escenarios @playwright de US-240, US-242, US-243 y US-247 en specs/021-p4-tabla-y-pestanas/aceptacion del Back.
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

async function abrir(page: Page, width = 375, p4: "ambiental" | "industrial" = "ambiental") {
  await page.setViewportSize({ width, height: 900 });
  const api = await simularApi(page, "docente701", { p4 });
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): el profesor llega a P13; estas pruebas parten de P2 y la abren por su fragmento.
  await page.goto("/#/secciones");
  await page.getByRole("button", { name: "Ver resultado", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado de la carga" })).toBeVisible();
  return api;
}

async function sinDesplazamiento(page: Page) {
  await expect.poll(() => page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth)
    - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

test("La descripción más larga cabe a 375 px sin desplazar la página a lo ancho", async ({ page }) => {
  await abrir(page, 375, "industrial");
  const bloque = page.locator('[data-pi="2.3"]');
  const descripcion = bloque.getByText(descripcion23, { exact: true });
  await expect(bloque.getByRole("heading", { name: /^2\.3 · / })).toBeVisible();
  await expect(descripcion).toBeVisible();
  expect(descripcion23).toHaveLength(240);
  expect(await descripcion.evaluate((el) => {
    const rango = document.createRange();
    rango.selectNodeContents(el);
    return Array.from(rango.getClientRects()).every((linea) => linea.left >= 0 && linea.right <= document.documentElement.clientWidth);
  })).toBe(true);
  await sinDesplazamiento(page);
});

test("A 375 y 1100 px «Cómo va su sección» dibuja la barra del logro y la página no se desplaza a lo ancho", async ({ page }) => {
  await abrir(page);
  const seccion = page.getByRole("region", { name: "Cómo va su sección" });
  const tabla = seccion.getByRole("table", { name: "Niveles y semáforo por PI" });
  for (const width of [375, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(tabla.getByRole("rowheader")).toHaveCount(6);
    await expect(seccion.locator("[data-tarjeta-pi], [data-rejilla], [data-cuadrito]")).toHaveCount(0);
    const tarjetas = seccion.locator("[data-logro-pi]");
    await expect(tarjetas).toHaveCount(6);
    for (const tarjeta of await tarjetas.all()) {
      const caja = await tarjeta.boundingBox();
      const barra = await tarjeta.locator('[data-barra="logro"]').boundingBox();
      expect(caja && barra && barra.x >= caja.x && barra.x + barra.width <= caja.x + caja.width).toBe(true);
    }
    const desplazable = seccion.getByRole("region", { name: "Tabla de niveles por PI" });
    expect(await desplazable.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
      return el.scrollWidth <= el.clientWidth || el.scrollLeft > 0;
    })).toBe(true);
    if (width === 375) expect(await desplazable.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await sinDesplazamiento(page);
  }
});

// Spec 021, J-181. El esqueleto reserva tres cajas con la forma de la tarjeta del logro y la de la tabla. Su alto sale de una
// tarjeta típica (la que lleva la frase de los alumnos que faltaron, 4.2 en la API simulada) y no puede alejarse más de 24 px.
for (const width of [375, 1100]) {
  test(`A ${width} px el esqueleto de «Cómo va su sección» reserva el alto de una tarjeta del logro`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const clave = `GET /api/cargas/${constancia412.carga_id}/indicadores`;
    const api = await simularApi(page, "docente701", { p4: "ambiental", retener: [clave] });
    // Cambio del 2026-12-17 (spec 025, T702/FR-301): el profesor llega a P13; estas pruebas parten de P2 y la abren por su fragmento.
    await page.goto("/#/secciones");
    await page.getByRole("button", { name: "Ver resultado", exact: true }).click();
    const esqueleto = page.locator('[data-componente="esqueleto-meta"]');
    await expect(esqueleto).toBeVisible();
    await expect(esqueleto.locator('[data-caja="logro"]')).toHaveCount(3);
    await expect(esqueleto.locator('[data-caja="tabla"]')).toHaveCount(1);
    const delEsqueleto = await esqueleto.locator('[data-caja="logro"]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    await sinDesplazamiento(page);
    api.soltar();
    const tarjeta = page.locator('[data-logro-pi="4.2"]');
    await expect(tarjeta).toBeVisible();
    await expect(esqueleto).toHaveCount(0);
    const real = (await tarjeta.boundingBox())!.height;
    info.annotations.push({ type: "alto", description: `esqueleto ${delEsqueleto.join(", ")} px, tarjeta real 4.2 ${real} px` });
    for (const alto of delEsqueleto) expect(Math.abs(alto - real), `esqueleto ${alto} px contra tarjeta ${real} px`).toBeLessThan(24);
    await sinDesplazamiento(page);
  });
}

test("A 375 px las pestañas bajan de renglón sin desplazar la página y miden 44 px de alto", async ({ page }) => {
  await abrir(page);
  const tabs = page.getByRole("tab");
  const panel = page.getByRole("tabpanel", { name: "4.1" });
  await expect(tabs).toHaveCount(6);
  const medir = () => tabs.evaluateAll((els) => els.map((el) => {
    const { x, y, height, width } = el.getBoundingClientRect();
    return { x, y: y + window.scrollY, height, width };
  }));
  const antes = await medir();
  expect(new Set(antes.map((r) => r.y)).size).toBeGreaterThan(1);
  expect(antes.every((r) => r.height >= 44)).toBe(true);
  await panel.getByRole("textbox").nth(0).fill("Causa del grupo.");
  await panel.getByRole("textbox").nth(1).fill("Acción para el grupo.");
  for (const grupo of await panel.getByRole("group", { name: /^Categorías de / }).all()) await grupo.getByRole("checkbox", { name: "Contenido" }).check();
  await expect(tabs.first()).toHaveAccessibleName("4.1 Completo");
  expect(await medir()).toEqual(antes);
  await sinDesplazamiento(page);
  await page.emulateMedia({ forcedColors: "active" });
  await expect(tabs.first()).toHaveCSS("text-decoration-line", "underline");
  await expect(tabs.nth(1)).toHaveCSS("text-decoration-line", "none");
});

test("Los humos que declaran eligen la pestaña de cada PI", async ({ page }) => {
  const api = await abrir(page, 1100);
  await expect(page.getByRole("tab")).toHaveCount(6);
  const declaracion = page.waitForResponse((r) => r.url().endsWith("/mejora/declaracion") && r.request().method() === "POST");
  await declararSiHaceFalta(page);
  await expect(page.getByRole("tab", { name: /Completo$/ })).toHaveCount(6);
  const respuesta = await declaracion;
  expect(respuesta.status()).toBe(201);
  expect((await respuesta.json()).indicadores.map(({ pi }: { pi: string }) => pi)).toEqual(seisPI.indicadores.map((i) => i.pi));
  expect(api.sinRespuesta).toEqual([]);
});

test("A 375 px las cifras van sobre los campos sin desplazar la página a lo ancho", async ({ page }) => {
  await abrir(page);
  const panel = page.getByRole("tabpanel", { name: "4.1" });
  const cifras = panel.locator("dl").filter({ hasText: "Nivel 1" });
  const campo = panel.getByRole("textbox").first();
  await expect(cifras).toBeVisible();
  await expect(campo).toBeVisible();
  const caja = (await cifras.boundingBox())!;
  expect(caja.y + caja.height).toBeLessThan((await campo.boundingBox())!.y);
  await sinDesplazamiento(page);
});
