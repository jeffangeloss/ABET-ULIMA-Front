// Escenarios @delegado_a_vitest de US-373 en specs/027-trabajos-de-los-alumnos/aceptacion/quien_falta.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP14, asignar, CODIGOS, cuenta, datos410, observarGuardado, pdf, plantilla450002, textoDeCuenta } from "./comun";

observarGuardado();

describe("US-373 · La pantalla cuenta y avisa a quién le falta su trabajo", () => {
  it("La cuenta dice cuántos evaluados tienen su trabajo", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 5) }, { archivo: pdf("b.pdf"), codigos: CODIGOS.slice(5, 10) }]);
    const region = cuenta();
    expect(region).toHaveAttribute("role", "status");
    expect(region).toHaveAttribute("aria-atomic", "true");
    expect(within(region).getByText("10 de 11 evaluados con su trabajo")).toBeInTheDocument();
  });

  it.each([
    [1, "Falta el trabajo de 1 evaluado, 99000011."],
    [3, "Falta el trabajo de 3 evaluados, 99000009, 99000010, 99000011."],
  ])("El aviso nombra a quien falta (%i faltan)", async (faltan, aviso) => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 11 - faltan) }]);
    expect(within(cuenta()).getByText(aviso)).toBeInTheDocument();
  });

  it("Con todos y las piezas obligatorias el estado es Completo", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS }]);
    expect(within(cuenta()).getByText("Completo")).toBeInTheDocument();
    expect(within(cuenta()).getByText("Están todas las piezas obligatorias de todos los evaluados.")).toBeInTheDocument();
    expect(within(cuenta()).queryByText("Incompleto")).toBeNull();
  });

  it("Una pieza obligatoria sin cubrir deja Incompleto aunque todos estén ligados", async () => {
    const a = await abrirP14(datos410({ plantilla: plantilla450002() }));
    await asignar(a, [
      { archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 9), pieza: "Trabajo" },
      { archivo: pdf("b.pdf"), codigos: CODIGOS, pieza: "Bitácora" },
    ]);
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
    expect(within(cuenta()).getByText("Incompleto")).toBeInTheDocument();
    expect(within(cuenta()).getByText("Falta la pieza Trabajo de 2 evaluados.")).toBeInTheDocument();
  });

  it("La pieza no obligatoria no cambia el estado", async () => {
    const a = await abrirP14(datos410({ plantilla: plantilla450002() }));
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS, pieza: "Trabajo" }]);
    expect(within(cuenta()).getByText("Completo")).toBeInTheDocument();
    expect(textoDeCuenta()).not.toContain("Bitácora");
  });

  it("La pantalla nunca dice revisado", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS }]);
    expect(within(cuenta()).getByText("Completo")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/revisad[oa]/i);
  });

  it("Una sección sin evaluados no ofrece descargar ni guardar", async () => {
    await abrirP14(datos410({ seccion_id: 414, numero: "414", carga_id: 4141, evaluados: [] }));
    expect(screen.getByText("La sección no tiene alumnos evaluados, así que no hay trabajos que juntar.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar el avance" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Descargar los trabajos ordenados" })).toBeNull();
  });
});
