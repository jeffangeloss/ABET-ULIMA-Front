// T054 de la spec 018 del Back. Escenarios @delegado_a_vitest de ingreso_orienta.feature (US-166). Solo datos inventados.
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Ingreso } from "../../src/pantallas/Ingreso";

const PARRAFO =
  "Si recibió un enlace para activar su cuenta, ábralo desde ese correo. " +
  "Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.";
const TEXTO_ANTERIOR = "Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera.";

describe("US-166 · P1 orienta a quien no tiene contraseña sin revelar cuentas", () => {
  it("P1 menciona el enlace y a la coordinación", () => {
    render(<Ingreso alIngresar={vi.fn()} />);
    const formulario = screen.getByRole("button", { name: "Ingresar" }).closest("form")!;
    const parrafo = screen.getByText(PARRAFO);
    expect(parrafo).toAppearAfter(formulario);
    // El texto anterior ya no aparece solo, como párrafo propio.
    expect(screen.queryByText(TEXTO_ANTERIOR)).toBeNull();
    // Sin correos, números ni nombres de personas, y sin enlace: es texto.
    expect(parrafo.textContent).not.toMatch(/@|\d/);
    expect(parrafo.querySelector("a")).toBeNull();
  });

  it("El párrafo nuevo no cambia los rótulos ni el orden de foco de P1", () => {
    render(<Ingreso alIngresar={vi.fn()} />);
    const parrafo = screen.getByText(PARRAFO);
    // A 375 px no se desborda: el párrafo se parte en líneas dentro de la tarjeta y no fija un ancho propio (US-288 de la spec 014).
    expect(parrafo.closest('[data-componente="tarjeta-de-ingreso"]')).not.toBeNull();
    expect(parrafo.className).not.toMatch(/whitespace-nowrap|\bw-\[|max-w-/);
    // Los rótulos y el orden de foco son los de US-288: Correo institucional, Contraseña, Mostrar e Ingresar. El párrafo no suma nada enfocable.
    expect(screen.getByLabelText("Correo institucional")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    const enfocables = [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')];
    expect(enfocables.map((e) => e.id || e.textContent)).toEqual(["correo", "contrasena", "Mostrar", "Ingresar"]);
  });
});
