// Escenarios @delegado_a_vitest de US-379 en specs/027-trabajos-de-los-alumnos/aceptacion/aviso_antes_de_salir.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP14, asignar, CODIGOS, descargar, marcar, MSG_AVISO_SALIDA, observarGuardado, pdf } from "./comun";

observarGuardado();

/** Dispara beforeunload y dice si el evento se canceló. */
function salir(): boolean {
  const evento = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(evento);
  return evento.defaultPrevented;
}

const tres = () => [
  { archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 4) },
  { archivo: pdf("b.pdf"), codigos: CODIGOS.slice(4, 8) },
  { archivo: pdf("c.pdf"), codigos: CODIGOS.slice(8) },
];

describe("US-379 · Aviso antes de salir", () => {
  it("Con asignaciones sin descargar el navegador pide confirmar", async () => {
    const a = await abrirP14();
    await asignar(a, tres());
    expect(salir()).toBe(true);
  });

  it("Después de descargar no pide nada", async () => {
    const a = await abrirP14();
    await asignar(a, tres());
    await descargar(a);
    expect(salir()).toBe(false);
  });

  it("Un cambio después de descargar vuelve a pedir", async () => {
    const a = await abrirP14();
    await asignar(a, tres());
    await descargar(a);
    expect(salir()).toBe(false);
    await a.usuario.click(screen.getAllByRole("checkbox", { name: /^99000001, archivo/ })[1]);
    expect(salir()).toBe(true);
    // Y el mismo cambio, deshecho a mano, también cuenta como cambio: pide hasta una nueva descarga.
    await marcar(a, 2, [CODIGOS[0]]);
    expect(salir()).toBe(true);
  });

  it("Sin archivos no pide nada", async () => {
    await abrirP14();
    expect(salir()).toBe(false);
  });

  it("La pantalla dice antes que lo asignado se pierde si no se descarga", async () => {
    await abrirP14();
    const aviso = screen.getByText(MSG_AVISO_SALIDA);
    const zona = screen.getByLabelText("Elegir archivos");
    expect(aviso.compareDocumentPosition(zona) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
