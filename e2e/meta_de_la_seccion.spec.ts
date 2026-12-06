import { expect, test, type Page } from "@playwright/test";
import { simularApi } from "./api_simulada";

// Escenarios @playwright de la spec 015 en specs/015-alumnos-para-la-meta/aceptacion/respuesta_de_la_meta.feature del Back
// (US-125 y US-128). Cada prueba lleva el título de su escenario. La API es la simulada de e2e/api_simulada.ts, con datos
// inventados, y su carga 31 es la 701 de 5643, con 22 alumnos calificados, 17 logrados y la meta en el 18. La 412 de 450002
// no está en esa API: el escenario de colores forzados usa la tarjeta de 6.1 de la 701, que trae un cuadrito faltante y
// cuatro vacíos, los dos estados que debe distinguir, y el mismo dibujo de la 412.

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const SECCION_701 = "5643 Química General, sección 701, 2026-1";

/** Abre «Resultado de la carga» de la 701 con la API simulada y devuelve las rutas sin respuesta, que deben quedar vacías. */
async function abrirResultado(page: Page) {
  const api = await simularApi(page, "docente701");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Mis secciones", exact: true })).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: SECCION_701 }).getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Cómo va su sección" })).toBeVisible();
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
        - paragraph: "Le faltó 1 alumno: la meta pedía 18."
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
    await page.getByRole("heading", { name: "Cómo va su sección" }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("region", { name: "Tabla de niveles por PI" })).toBeFocused();
    expect(api.sinRespuesta).toEqual([]);
  });

  test("El dibujo se distingue con colores forzados y sus marcas llegan a 3 a 1", async ({ page }) => {
    const api = await abrirResultado(page);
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
    // La marca de la meta es el borde derecho de 8 px del cuadrito 18, del color de la tinta.
    expect(normal.faltante.anchoDerecho).toBe("8px");
    expect(sobre(normal.faltante.colorDerecho), "borde grueso de la meta").toBeGreaterThanOrEqual(3);
    expect(normal.faltante.estilo).toBe("double");
    expect(normal.vacio.estilo).toBe("solid");
    expect(normal.alto).toBe(16);
    expect(api.sinRespuesta).toEqual([]);
  });
});
