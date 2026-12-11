import { expect, type Locator, type Page } from "@playwright/test";

// Lo que comparten las pruebas de las cajas del lienzo fijo de P8, P9 y P10 (e2e/p8_cajas_pi_y_profesor.spec.ts y
// e2e/p9_p10_cajas_pi.spec.ts): la caja de un segmentador, su medida y la comprobación de que los mosaicos del PI caben enteros.

/** Una ventana de ese ancho, con alto de sobra para el lienzo de 16:9 y lo que va encima. */
export async function verConAncho(page: Page, ancho: number) {
  await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
}

/** La caja del lienzo que contiene un segmentador. */
export const cajaDe = (page: Page, titulo: string): Locator => page.locator(`[data-segmentador="${titulo}"]`).locator("xpath=..");

export async function caja(l: Locator) {
  const c = await l.boundingBox();
  expect(c, "la caja se dibuja").not.toBeNull();
  return c!;
}

/** En el lienzo fijo, cada mosaico del PI cabe entero en su caja, mide al menos 24 px y la rejilla no esconde filas. */
export async function comprobarMosaicosDelPi(page: Page, pis: readonly string[]) {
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
}
