import { expect, type Locator, type Page } from "@playwright/test";

// Lo que comparten las pruebas de las cajas del riel de P8, P9 y P10 (e2e/p8_cajas_pi_y_profesor.spec.ts y e2e/p9_p10_cajas_pi.spec.ts): la caja de un
// segmentador, su medida, la comprobación de que los mosaicos del PI caben enteros y la de que las cajas del riel no se pisan.
// Cambio del 2026-12-18 (spec 026, T822). El lienzo fijo de 16:9 y sus cajas medidas en proporción de 1080 salieron (`.tablero-lienzo`): el riel es hoy
// una columna de cajas de `Riel.tsx`, con la caja del segmentador como padre de su `[data-segmentador]`, y lo que importa es que cada mosaico quepa
// en su caja y que las cajas no se monten unas sobre otras.

/** Una ventana de ese ancho, con alto de sobra para el lienzo de 16:9 y lo que va encima. */
export async function verConAncho(page: Page, ancho: number) {
  await page.setViewportSize({ width: ancho, height: Math.round((ancho * 9) / 16) + 300 });
}

/** La caja del riel que contiene un segmentador. */
export const cajaDe = (page: Page, titulo: string): Locator => page.locator(`[data-segmentador="${titulo}"]`).locator("xpath=..");

export async function caja(l: Locator) {
  const c = await l.boundingBox();
  expect(c, "la caja se dibuja").not.toBeNull();
  return c!;
}

/** Cada mosaico del PI cabe entero en su caja, mide al menos 24 px de alto y la rejilla no esconde filas por debajo del tope de la caja. */
export async function comprobarMosaicosDelPi(page: Page, pis: readonly string[]) {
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

/** Las cajas del riel, en el orden en que van, no se pisan ni se salen del contenedor del lienzo. */
export async function comprobarCajasSinPisarse(page: Page, minimo: number) {
  const cajas = await page.locator("[data-componente='riel'] > div").evaluateAll((es) =>
    es.map((e) => {
      const r = e.getBoundingClientRect();
      return { nombre: e.querySelector("[data-segmentador]")?.getAttribute("data-segmentador") ?? "", x: r.left, y: r.top, w: r.width, h: r.height };
    }),
  );
  expect(cajas.length, "cajas del riel").toBeGreaterThanOrEqual(minimo);
  for (const [i, a] of cajas.entries()) {
    for (const b of cajas.slice(i + 1)) {
      const ancho = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const alto = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      expect(ancho > 1 && alto > 1, `«${a.nombre}» pisa a «${b.nombre}»`).toBe(false);
    }
  }
  const lienzo = await caja(page.locator('[data-componente="lienzo"]'));
  for (const c of cajas) {
    expect(c.x, `«${c.nombre}» empieza dentro del lienzo`).toBeGreaterThanOrEqual(lienzo.x - 0.5);
    expect(c.x + c.w, `«${c.nombre}» termina dentro del lienzo`).toBeLessThanOrEqual(lienzo.x + lienzo.width + 0.5);
  }
}

/** Bajo 768 px de contenedor el riel espera detrás de «Filtros (N)»: se abre para leer y medir sus mosaicos. */
export async function abrirElRiel(page: Page) {
  await expect(page.getByRole("group", { name: /^Tablero de / })).toBeVisible();
  const filtros = page.getByRole("button", { name: /^Filtros \(\d+\)$/ });
  if ((await filtros.count()) > 0 && (await filtros.getAttribute("aria-expanded")) === "false") await filtros.click();
}

/**
 * Los rótulos largos del riel se leen enteros. Cada control de `nombres` (el mosaico de PROFESOR o la casilla de CURSO) se halla por su nombre
 * accesible completo, parte su rótulo en hasta dos líneas, no lo corta con «…» y no esconde ni una línea (ningún texto sobra de su caja), y la página no
 * se desplaza de lado. Con un nombre que cabe en dos líneas, la prueba falla si el rótulo queda cortado a mitad de palabra.
 */
export async function comprobarRotulosCompletos(page: Page, segmentador: string, nombres: readonly string[]) {
  await abrirElRiel(page);
  for (const nombre of nombres) {
    const control = page.locator(`[data-segmentador="${segmentador}"]`).getByRole("button", { name: nombre, exact: true });
    await expect(control, `«${nombre}» se halla por su nombre accesible completo`).toHaveCount(1);
    await control.scrollIntoViewIfNeeded();
    const medida = await control.evaluate((el) => {
      // El elemento que parte el rótulo en líneas: el propio mosaico o, en la lista, el texto que va junto al cuadrito.
      const texto = [el, ...el.querySelectorAll<HTMLElement>("span")].filter((e) => (e.textContent ?? "").trim() === (el.textContent ?? "").trim()).pop()!;
      const estilo = getComputedStyle(texto);
      const lineaDe = Number.parseFloat(estilo.lineHeight) || Number.parseFloat(estilo.fontSize) * 1.25;
      return {
        sobra: texto.scrollHeight - texto.clientHeight,
        // Las líneas del texto: el alto de la caja sin su relleno ni su borde, entre el alto de una línea.
        lineas: Math.round(
          (texto.getBoundingClientRect().height -
            ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((suma, k) => suma + Number.parseFloat((estilo as unknown as Record<string, string>)[k]), 0)) /
            lineaDe,
        ),
        puntos: estilo.textOverflow === "ellipsis",
        visible: (texto.innerText ?? "").includes("…"),
        ancho: el.scrollWidth - el.clientWidth,
      };
    });
    expect(medida.sobra, `«${nombre}» no esconde ninguna línea`).toBeLessThanOrEqual(1);
    expect(medida.lineas, `«${nombre}» ocupa a lo sumo dos líneas`).toBeLessThanOrEqual(2);
    expect(medida.puntos, `«${nombre}» no se corta con puntos suspensivos`).toBe(false);
    expect(medida.visible, `«${nombre}» no lleva «…»`).toBe(false);
    expect(medida.ancho, `«${nombre}» no se desplaza de lado`).toBeLessThanOrEqual(1);
  }
  const documento = await page.evaluate(() => ({ ancho: document.documentElement.scrollWidth, ventana: document.documentElement.clientWidth }));
  expect(documento.ancho, "la página no se desplaza de lado").toBeLessThanOrEqual(documento.ventana);
}
