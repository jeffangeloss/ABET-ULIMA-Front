// Escenarios @delegado_a_vitest de US-378 en specs/027-trabajos-de-los-alumnos/aceptacion/teclado_y_avisos.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP14, asignar, casilla, CODIGOS, cuenta, datos410, elegir, GUARDAR, observarGuardado, pdf, tarjetaDe } from "./comun";

observarGuardado();

/** Pulsa Tab hasta que el foco llega a `destino`, y devuelve cuántos Tab hicieron falta. */
async function tabHasta(a: Awaited<ReturnType<typeof abrirP14>>, destino: HTMLElement) {
  for (let i = 1; i <= 60; i++) {
    await a.usuario.tab();
    if (document.activeElement === destino) return i;
  }
  throw new Error("El foco no llegó al destino");
}

describe("US-378 · Teclado y avisos", () => {
  it("Los códigos se marcan con Tab y la barra espaciadora", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: [] }]);
    (document.activeElement as HTMLElement | null)?.blur();
    await tabHasta(a, casilla(0, CODIGOS[0]));
    await a.usuario.keyboard(" ");
    expect(casilla(0, CODIGOS[0])).toBeChecked();
    // Con Tab sigue por la casilla de cada código del archivo, en su orden.
    const vistos = [CODIGOS[0]];
    for (let i = 1; i < CODIGOS.length; i++) {
      await a.usuario.tab();
      vistos.push((document.activeElement as HTMLInputElement).getAttribute("aria-label")!.slice(0, 8));
    }
    expect(vistos).toEqual(CODIGOS);
  });

  it("La cuenta se anuncia como estado", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: [] }]);
    await tabHasta(a, casilla(0, CODIGOS[0]));
    await a.usuario.keyboard(" ");
    expect(cuenta()).toHaveAttribute("role", "status");
    expect(cuenta()).toHaveTextContent("1 de 11 evaluados con su trabajo");
  });

  it("Los rechazos y los errores se anuncian como alerta", async () => {
    const a = await abrirP14(datos410(), { "POST /api/secciones/410/trabajos/revision": () => Promise.reject(new TypeError("red inventada")) });
    const grande = pdf("grande.pdf");
    Object.defineProperty(grande, "size", { value: 100 * 1024 * 1024 + 1 });
    await elegir(a, [grande]);
    expect(within(await screen.findByRole("alert")).getByText("Pasa de 100 MB.")).toBeInTheDocument();
    await a.usuario.click(screen.getByRole("button", { name: GUARDAR }));
    const alertas = await screen.findAllByRole("alert");
    expect(alertas.map((x) => x.textContent).join("|")).toContain("El servicio no respondió. Intente de nuevo.");
    expect(alertas.map((x) => x.textContent).join("|")).toContain("Pasa de 100 MB.");
  });

  it("Cada casilla nombra el código y el archivo abreviado", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("archivo_a.pdf"), codigos: [] }]);
    const nombre = casilla(0, "99000004").getAttribute("aria-label")!;
    expect(nombre).toContain("99000004");
    expect(nombre).toContain("archiv….pdf");
    expect(screen.getByRole("checkbox", { name: /99000004.*archiv….pdf/ })).toBe(casilla(0, "99000004"));
    // Ningún control queda sin nombre accesible.
    for (const rol of ["button", "checkbox", "combobox"] as const) {
      const todos = screen.getAllByRole(rol);
      expect(screen.getAllByRole(rol, { name: /./ })).toHaveLength(todos.length);
    }
    for (const entrada of document.querySelectorAll("input[type=file]")) expect(entrada.getAttribute("aria-label")).toMatch(/./);
    expect(tarjetaDe(0).getByRole("combobox", { name: /Pieza/ })).toBeInTheDocument();
  });

  it("El foco se ve en cada control", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: [] }]);
    (document.activeElement as HTMLElement | null)?.blur();
    const enfocables: HTMLElement[] = [];
    for (let i = 0; i < 40; i++) {
      await a.usuario.tab();
      const actual = document.activeElement as HTMLElement;
      if (actual === document.body || enfocables.includes(actual)) break;
      enfocables.push(actual);
    }
    expect(enfocables.length).toBeGreaterThan(14);
    for (const el of enfocables) {
      // jsdom no carga el CSS de Tailwind: se comprueba la clase que dibuja el contorno, la del control o la de la zona que lo envuelve.
      const propio = /(^|\s)focus-visible:outline-2(\s|$)/.test(el.className);
      const delaZona = el instanceof HTMLInputElement && el.type === "file" && /peer-focus-visible:outline-2/.test(el.nextElementSibling?.className ?? "");
      expect(propio || delaZona, `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent}`).toBe(true);
    }
  });
});
