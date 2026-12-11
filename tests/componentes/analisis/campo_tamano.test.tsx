// Pedido de Jefferson del 2026-12-11: «tamaño predeterminado de todos los cuadros». Los campos de causa y acción de P4 y P12 abren con
// los renglones que ocupa su tope, así que el texto permitido se ve entero sin estirar la esquina. Esperados calculados a mano con 90
// caracteres por renglón. Solo datos inventados.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Campo, renglonesDelCampo } from "../../../src/componentes/analisis/Campo";

const nada = () => {};

describe("renglonesDelCampo · los renglones salen del tope", () => {
  it.each([
    [561, 7], // seis PI en el R-17: 561 / 90 = 6,2
    [800, 9], // el tope de P12 y de P4 sin tope del servidor: 800 / 90 = 8,9
    [271, 4], // un carácter más que tres renglones justos
    [270, 3], // tres renglones justos
  ])("con un tope de %i caracteres abre con %i renglones", (tope, renglones) => {
    expect(renglonesDelCampo(tope)).toBe(renglones);
  });

  it.each([0, 1, 100, 180])("nunca baja de 3 renglones, ni con un tope de %i", (tope) => {
    expect(renglonesDelCampo(tope)).toBe(3);
  });
});

describe("Campo · el cuadro abre del tamaño de su tope", () => {
  it("con el tope de seis PI abre con 7 renglones y no con los 3 de antes", () => {
    render(<Campo id="c-41" rotulo="Causa probable" tope={561} valor="" alCambiar={nada} alSalir={nada} />);
    const cuadro = screen.getByLabelText("Causa probable");
    expect(cuadro).toHaveAttribute("rows", "7");
    expect(cuadro).not.toHaveAttribute("rows", "3");
  });

  it("dos campos con el mismo tope miden lo mismo, escritos o vacíos", () => {
    render(
      <>
        <Campo id="c-51" rotulo="Causa del logro" tope={800} valor={"x".repeat(700)} alCambiar={nada} alSalir={nada} />
        <Campo id="a-51" rotulo="Buena práctica" tope={800} valor="" alCambiar={nada} alSalir={nada} />
      </>,
    );
    expect(screen.getByLabelText("Causa del logro")).toHaveAttribute("rows", "9");
    expect(screen.getByLabelText("Buena práctica")).toHaveAttribute("rows", "9");
  });
});
