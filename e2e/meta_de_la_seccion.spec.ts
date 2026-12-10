import { expect, test, type Page } from "@playwright/test";
import { indicadores31, resultados701, simularApi } from "./api_simulada";

// Escenarios @playwright de la spec 015 en specs/015-alumnos-para-la-meta/aceptacion/respuesta_de_la_meta.feature del Back
// (US-125 y US-128). Cada prueba lleva el título de su escenario. La API es la simulada de e2e/api_simulada.ts, con datos
// inventados, y su carga 31 es la 701 de 5643, con 22 alumnos calificados, 17 logrados y la meta en el 18. La 412 de 450002
// no está en esa API: el escenario de colores forzados usa la tarjeta de 6.1 de la 701, que trae un cuadrito faltante y
// cuatro vacíos, los dos estados que debe distinguir, y el mismo dibujo de la 412.

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SECCION_701 = "5643 Química General, sección 701, 2026-1";

/** Las tres cifras de la meta de 6.1 que la API simulada manda: la meta pide 18, y la 701 llega con 17 y le falta 1. */
interface Meta {
  alumnos_para_la_meta: number;
  faltan_para_la_meta: number;
  pasa_la_meta_por: number;
}
const META_DE_LA_701: Meta = { alumnos_para_la_meta: 18, faltan_para_la_meta: 1, pasa_la_meta_por: 0 };

/** Instala la API simulada de la 701 y, si se pide, una ruta 13 con otras cifras de la meta para 6.1, que se leen en cada pedido. */
async function prepararApi(page: Page, cifras?: { meta: Meta }) {
  const api = await simularApi(page, "docente701");
  if (cifras) {
    await page.route("**/api/cargas/31/indicadores", (ruta) =>
      ruta.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ...indicadores31, indicadores: [{ ...indicadores31.indicadores[0], ...cifras.meta }] }),
      }),
    );
  }
  return api;
}

/** Abre «Resultado de la carga» de la 701 desde «Mis secciones» y espera «Cómo va su sección». */
async function irAlResultado(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Mis secciones", exact: true })).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: SECCION_701 }).getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Cómo va su sección" })).toBeVisible();
}

/** Prepara la API simulada de la 701 y abre «Resultado de la carga». Devuelve las rutas sin respuesta, que deben quedar vacías. */
async function abrirResultado(page: Page) {
  const api = await prepararApi(page);
  await irAlResultado(page);
  return api;
}

/** Razón de contraste de WCAG 2.2 entre dos colores «rgb(r, g, b)» de getComputedStyle. */
function contraste(a: string, b: string): number {
  const luz = (rgb: string) => {
    const [r, g, v] = (rgb.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map((n) => Number(n) / 255);
    const canal = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(v);
  };
  const [claro, oscuro] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

/** Lo que dibuja el navegador en el borde y el relleno de un cuadrito de cada estado de la tarjeta de 6.1. */
async function estilosDeLosCuadritos(page: Page) {
  return page.evaluate(() => {
    const tarjeta = document.querySelector<HTMLElement>('[data-tarjeta-pi="6.1"]')!;
    const leer = (el: Element) => {
      const e = getComputedStyle(el);
      return {
        fondo: e.backgroundColor,
        estilo: e.borderTopStyle,
        ancho: e.borderTopWidth,
        color: e.borderTopColor,
        anchoDerecho: e.borderRightWidth,
        colorDerecho: e.borderRightColor,
      };
    };
    const cuadrito = (estado: string, conMeta = false) => {
      const el = Array.from(tarjeta.querySelectorAll(`[data-cuadrito="${estado}"]`)).find((c) => c.hasAttribute("data-meta") === conMeta);
      if (!el) throw new Error(`Sin un cuadrito ${estado}`);
      return leer(el);
    };
    return {
      fondoDeLaTarjeta: getComputedStyle(tarjeta).backgroundColor,
      lleno: cuadrito("lleno"),
      faltante: cuadrito("faltante", true),
      vacio: cuadrito("vacio"),
      alto: tarjeta.querySelector("[data-cuadrito]")!.getBoundingClientRect().height,
    };
  });
}

/** La caja de la barra de la meta de 6.1, la del cuadrito que la lleva y la del siguiente de su fila, y sus fondos. */
async function medirLaMarca(page: Page) {
  return page.evaluate(() => {
    const tarjeta = document.querySelector<HTMLElement>('[data-tarjeta-pi="6.1"]')!;
    const marcas = tarjeta.querySelectorAll<HTMLElement>("[data-marca-meta]");
    const marca = marcas[0];
    const cuadrito = marca.parentElement!;
    const siguiente = cuadrito.nextElementSibling as HTMLElement | null;
    const caja = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height };
    };
    return {
      marcas: marcas.length,
      cuadritoConMarca: Number(cuadrito.dataset.numero),
      estado: cuadrito.dataset.cuadrito,
      marca: caja(marca),
      cuadrito: caja(cuadrito),
      siguiente: siguiente && siguiente.dataset.fila === cuadrito.dataset.fila ? caja(siguiente) : null,
      tarjeta: caja(tarjeta),
      fondoDeLaMarca: getComputedStyle(marca).backgroundColor,
      fondoDeLaTarjeta: getComputedStyle(tarjeta).backgroundColor,
    };
  });
}

test.describe("US-125 y US-128 · La respuesta de la meta en el navegador", () => {
  test("A 375 px la respuesta de la meta cabe sin desplazar la página a lo ancho", async ({ page }) => {
    const api = await abrirResultado(page);
    await page.setViewportSize({ width: 375, height: 812 });
    const tarjeta = page.locator('[data-tarjeta-pi="6.1"]');
    await expect(tarjeta).toBeVisible();
    // La tarjeta y su dibujo caben en el ancho, y la página no se desplaza de lado.
    const cajas = await page.evaluate(() => {
      const t = document.querySelector<HTMLElement>('[data-tarjeta-pi="6.1"]')!;
      const r = t.querySelector<HTMLElement>("[data-rejilla]")!.getBoundingClientRect();
      const c = t.getBoundingClientRect();
      return {
        tarjetaDerecha: c.right,
        tarjetaIzquierda: c.left,
        rejillaDerecha: r.right,
        filas: new Set(Array.from(t.querySelectorAll<HTMLElement>("[data-cuadrito]")).map((q) => q.dataset.fila)).size,
        documento: document.documentElement.scrollWidth,
        cuerpo: document.body.scrollWidth,
        ventana: document.documentElement.clientWidth,
      };
    });
    expect(cajas.tarjetaIzquierda).toBeGreaterThanOrEqual(0);
    expect(cajas.tarjetaDerecha).toBeLessThanOrEqual(cajas.ventana);
    expect(cajas.rejillaDerecha).toBeLessThanOrEqual(cajas.tarjetaDerecha);
    expect(cajas.filas).toBe(3);
    expect(cajas.documento, "ancho del documento").toBeLessThanOrEqual(cajas.ventana);
    expect(cajas.cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(cajas.ventana);

    // El estado, la cifra y la frase se leen en ese orden en el árbol de accesibilidad, sin el dibujo.
    await expect(tarjeta).toMatchAriaSnapshot(`
      - listitem:
        - heading "PI 6.1" [level=3]
        - paragraph: No llegó a la meta de 80 %
        - paragraph: 17 de 22 alumnos en nivel 3 o más (77,3 %).
        - paragraph: Le faltó 1 alumno para llegar a la meta.
    `);
    // Con el teclado: nada dentro de la tarjeta recibe el foco, y el primer elemento enfocable de «Cómo va su sección» es
    // la tabla de niveles, que va después de las tarjetas.
    await expect(tarjeta.locator("a, button, input, select, textarea, [tabindex]")).toHaveCount(0);
    const orden = await page.evaluate(() => {
      const y = (s: string) => document.querySelector(s)!.getBoundingClientRect().top;
      const t = '[data-tarjeta-pi="6.1"]';
      return [y(`${t} [data-estado]`), y(`${t} [data-cifra]`), y(`${t} [data-frase]`), y(`${t} [data-rejilla]`)];
    });
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
    // El Tab arranca del último elemento enfocable antes de «Cómo va su sección» y el siguiente foco es la tabla de niveles,
    // sin pasar por nada de las tarjetas.
    await page.evaluate(() => {
      const seccion = document.querySelector('[aria-labelledby="titulo-como-va"]')!;
      const enfocables = Array.from(document.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'));
      const antes = enfocables.filter((el) => Boolean(el.compareDocumentPosition(seccion) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (antes.length === 0) throw new Error("Sin un elemento enfocable antes de «Cómo va su sección»");
      antes[antes.length - 1].focus();
    });
    await page.keyboard.press("Tab");
    await expect(page.getByRole("region", { name: "Tabla de niveles por PI" })).toBeFocused();
    expect(api.sinRespuesta).toEqual([]);
  });

  test("El dibujo se distingue con colores forzados y sus marcas llegan a 3 a 1", async ({ page }) => {
    const cifras = { meta: META_DE_LA_701 };
    const api = await prepararApi(page, cifras);
    await irAlResultado(page);
    await expect(page.locator('[data-tarjeta-pi="6.1"] [data-cuadrito]')).toHaveCount(22);

    // Con colores forzados el sistema quita los fondos, así que cada estado se distingue por su borde: el lleno lo rellena
    // con 8 px, el faltante lleva borde doble de 4 px y el vacío uno de 1 px.
    await page.emulateMedia({ forcedColors: "active" });
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
    const forzado = await estilosDeLosCuadritos(page);
    const firma = (e: { estilo: string; ancho: string }) => `${e.estilo} ${e.ancho}`;
    expect(firma(forzado.faltante)).toBe("double 4px");
    expect(firma(forzado.vacio)).toBe("solid 1px");
    expect(firma(forzado.lleno)).toBe("solid 8px");
    expect(new Set([firma(forzado.lleno), firma(forzado.faltante), firma(forzado.vacio)]).size).toBe(3);

    // Sin colores forzados, el relleno y los bordes de los cuadritos dan al menos 3 a 1 contra el fondo de la tarjeta.
    await page.emulateMedia({ forcedColors: "none" });
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(false);
    const normal = await estilosDeLosCuadritos(page);
    expect(normal.fondoDeLaTarjeta).toBe("rgb(255, 255, 255)");
    const sobre = (color: string) => contraste(color, normal.fondoDeLaTarjeta);
    expect(sobre(normal.lleno.fondo), "relleno del lleno").toBeGreaterThanOrEqual(3);
    expect(sobre(normal.lleno.color), "borde del lleno").toBeGreaterThanOrEqual(3);
    expect(sobre(normal.faltante.color), "borde doble del faltante").toBeGreaterThanOrEqual(3);
    expect(sobre(normal.vacio.color), "borde del vacío").toBeGreaterThanOrEqual(3);
    expect(normal.faltante.estilo).toBe("double");
    expect(normal.vacio.estilo).toBe("solid");
    expect(normal.alto).toBe(16);

    // La barra de la meta es una pieza propia en el hueco a la derecha del cuadrito, así que se ve igual sobre un faltante
    // (la 701, meta en el 18), sobre un lleno (meta en el 15) y sobre un lleno al final de la fila (meta en el 10).
    const casos: Array<{ nombre: string; meta: Meta; numero: number; estado: string }> = [
      { nombre: "faltante", meta: META_DE_LA_701, numero: 18, estado: "faltante" },
      { nombre: "lleno", meta: { alumnos_para_la_meta: 15, faltan_para_la_meta: 0, pasa_la_meta_por: 2 }, numero: 15, estado: "lleno" },
      { nombre: "lleno al final de la fila", meta: { alumnos_para_la_meta: 10, faltan_para_la_meta: 0, pasa_la_meta_por: 7 }, numero: 10, estado: "lleno" },
    ];
    for (const caso of casos) {
      cifras.meta = caso.meta;
      for (const forzados of [false, true]) {
        await page.emulateMedia({ forcedColors: forzados ? "active" : "none" });
        await irAlResultado(page);
        const m = await medirLaMarca(page);
        const donde = `${caso.nombre}${forzados ? " con colores forzados" : ""}`;
        expect(m.cuadritoConMarca, donde).toBe(caso.numero);
        expect(m.marcas, `marcas en la tarjeta, ${donde}`).toBe(1);
        expect(m.estado, donde).toBe(caso.estado);
        // La caja entera cabe en el hueco: no toca el cuadrito ni el siguiente de su fila, y queda centrada en él.
        expect(m.marca.left, `izquierda, ${donde}`).toBeGreaterThanOrEqual(m.cuadrito.right + 1);
        if (m.siguiente) expect(m.marca.right, `derecha, ${donde}`).toBeLessThanOrEqual(m.siguiente.left - 1);
        else expect(m.marca.right, `derecha, ${donde}`).toBeLessThanOrEqual(m.tarjeta.right);
        expect(Math.abs(m.marca.left - m.cuadrito.right - 3), `blanco a la izquierda, ${donde}`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(m.marca.right - m.cuadrito.right - 7), `blanco a la derecha, ${donde}`).toBeLessThanOrEqual(0.5);
        // Es más alta que el cuadrito, 3 px arriba y abajo.
        expect(m.marca.height, `alto, ${donde}`).toBeGreaterThan(m.cuadrito.height);
        expect(m.cuadrito.top - m.marca.top, `arriba, ${donde}`).toBeCloseTo(3, 0);
        expect(m.marca.bottom - m.cuadrito.bottom, `abajo, ${donde}`).toBeCloseTo(3, 0);
        if (forzados) expect(m.fondoDeLaMarca, `fondo con colores forzados, ${donde}`).not.toBe(m.fondoDeLaTarjeta);
        else expect(contraste(m.fondoDeLaMarca, m.fondoDeLaTarjeta), `contraste, ${donde}`).toBeGreaterThanOrEqual(3);
      }
    }
    expect(api.sinRespuesta).toEqual([]);
  });
});

// Spec 020, US-221 y AD-305. La sección que llega a la meta va sin frase de alumnos y conserva su rejilla, y la que no llega dice
// cuántos alumnos le faltaron. La respuesta de la 31 suma un 6.2 que llega a la meta, con 18 de 22 alumnos.
const LLEGA = { alumnos_para_la_meta: 18, faltan_para_la_meta: 0, pasa_la_meta_por: 0 };
const FRASE_DE_6_1 = "Le faltó 1 alumno para llegar a la meta.";

/** La API simulada de la 701 con un 6.1 que no llega y un 6.2 que llega, en las rutas 12 y 13. */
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

for (const ancho of [375, 1100]) {
  test(`A <ancho> px la tarjeta que llega y la que no llega se leen sin desplazar la página a lo ancho (${ancho})`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 812 });
    const api = await prepararApiConUnoQueLlega(page);
    await irAlResultado(page);
    const noLlega = page.locator('[data-tarjeta-pi="6.1"]');
    const llega = page.locator('[data-tarjeta-pi="6.2"]');
    await expect(noLlega.locator("[data-frase]")).toHaveText(FRASE_DE_6_1);
    await expect(llega.locator("[data-frase]")).toHaveCount(0);
    await expect(llega).toContainText("Llegó a la meta de 80 %");
    // Las dos dibujan su rejilla de 22 cuadritos, y la leyenda con sus cuatro significados va antes de las tarjetas.
    await expect(noLlega.locator("[data-cuadrito]")).toHaveCount(22);
    await expect(llega.locator("[data-cuadrito]")).toHaveCount(22);
    await expect(page.locator("[data-leyenda-rejilla]")).toHaveCount(1);
    await expect(page.locator("[data-leyenda-rejilla] li")).toHaveText([
      "Alumno que llegó al nivel esperado",
      "Alumno que a la sección le faltó para llegar a la meta",
      "Otro alumno que no llegó al nivel esperado",
      "Alumno con el que la sección llega a la meta",
    ]);
    const medidas = await page.evaluate(() => {
      const arriba = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().top;
      return {
        leyendaAntes: arriba("[data-leyenda-rejilla]") < arriba('[data-tarjeta-pi="6.1"]'),
        documento: document.documentElement.scrollWidth,
        cuerpo: document.body.scrollWidth,
        ventana: document.documentElement.clientWidth,
        tarjetaDerecha: Math.max(...Array.from(document.querySelectorAll<HTMLElement>("[data-tarjeta-pi]")).map((t) => t.getBoundingClientRect().right)),
        leyendaDerecha: document.querySelector<HTMLElement>("[data-leyenda-rejilla]")!.getBoundingClientRect().right,
      };
    });
    expect(medidas.leyendaAntes).toBe(true);
    expect(medidas.documento, "ancho del documento").toBeLessThanOrEqual(medidas.ventana);
    expect(medidas.cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(medidas.ventana);
    expect(medidas.tarjetaDerecha).toBeLessThanOrEqual(medidas.ventana);
    expect(medidas.leyendaDerecha).toBeLessThanOrEqual(medidas.ventana);
    expect(api.sinRespuesta).toEqual([]);
  });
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
