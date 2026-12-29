import { expect, test } from "@playwright/test";
import { simularApi } from "./api_simulada";

// Escenario @playwright de tarjeta_de_ingreso.feature (spec 014 del Back, enmienda del 2026-12-10, US-288 y FR-014): P1 como el
// ingreso de IQBF. La API es la simulada de e2e/api_simulada.ts, sin sesión, y las medidas salen de getBoundingClientRect y de
// getComputedStyle, así que no dependen de la letra instalada.

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const NARANJA_MARCA = "rgb(255, 81, 23)";

for (const { ancho, alto } of [
  { ancho: 375, alto: 812 },
  { ancho: 1280, alto: 800 },
]) {
  test(`La tarjeta queda centrada y sin desborde (${ancho}, ${alto})`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    const api = await simularApi(page, "ninguna");
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Ingreso", exact: true })).toBeAttached();
    await expect(page.getByLabel("Correo institucional", { exact: true })).toBeVisible();

    const m = await page.evaluate(() => {
      const caja = (e: Element) => e.getBoundingClientRect();
      const tarjeta = document.querySelector('[data-componente="tarjeta-de-ingreso"]')!;
      const franja = document.querySelector('[data-componente="franja-de-ingreso"]')!;
      const fila = [...tarjeta.querySelector("img")!.parentElement!.children].map((e) => caja(e));
      const controles = [...tarjeta.querySelectorAll("input, button")].map((e) => [e.id || e.textContent, caja(e).height] as const);
      const t = caja(tarjeta);
      return {
        tarjeta: { ancho: t.width, izquierda: t.left, derecha: innerWidth - t.right, arriba: t.top, abajo: innerHeight - t.bottom },
        anchoInterior: tarjeta.clientWidth,
        franja: { ancho: caja(franja).width, alto: caja(franja).height, color: getComputedStyle(franja).backgroundColor },
        fila: { arriba: fila.map((r) => r.top), abajo: fila.map((r) => r.bottom), derecha: Math.max(...fila.map((r) => r.right)) },
        tarjetaDerecha: t.right,
        controles,
        desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        cabecera: document.querySelector("header") !== null,
      };
    });

    expect(m.tarjeta.ancho).toBeLessThanOrEqual(480);
    expect(Math.abs(m.tarjeta.izquierda - m.tarjeta.derecha)).toBeLessThanOrEqual(1);
    expect(Math.abs(m.tarjeta.arriba - m.tarjeta.abajo)).toBeLessThanOrEqual(1);
    // El logo, la línea y la sigla en una sola fila: todas las cajas se cruzan en vertical y la fila no pasa de la tarjeta.
    expect(Math.max(...m.fila.arriba)).toBeLessThan(Math.min(...m.fila.abajo));
    expect(m.fila.derecha).toBeLessThanOrEqual(m.tarjetaDerecha);
    expect(m.franja).toEqual({ ancho: m.anchoInterior, alto: 4, color: NARANJA_MARCA });
    expect(m.controles.map(([nombre]) => nombre)).toEqual(["correo", "contrasena", "Mostrar", "Ingresar", "Usar código por correo"]);
    for (const [nombre, altura] of m.controles) expect(altura, String(nombre)).toBeGreaterThanOrEqual(44);
    // Lo que no debe pasar: el desplazamiento de lado, la cabecera común o una ruta sin respuesta.
    expect(m.desborde).toBe(0);
    expect(m.cabecera).toBe(false);
    expect(api.sinRespuesta).toEqual([]);
  });
}
