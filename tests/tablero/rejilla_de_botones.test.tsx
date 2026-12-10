import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SegmentadorDeMosaicos, rejillaDeBotones } from "../../src/componentes/tablero/Segmentadores";

// Spec 011, enmienda del 2026-12-09. En el lienzo fijo, el segmentador de mosaico sigue al segmentador de botones de Power BI sin
// formato propio, como los del .pbix de Stefanny: tantas columnas como valores, hasta 3, y tantas filas a la vista como hagan falta,
// hasta 3. Los esperados salen de las capturas del tablero, contados a mano: un PI solo ocupa todo el ancho, los 3 niveles de P10 van
// en una fila, las 9 competencias de P10 en 3 por 3 y los 18 profesores de P8 en 3 columnas con 3 filas a la vista.

describe("Rejilla del segmentador de botones", () => {
  it.each([
    [1, 1, 1],
    [2, 2, 1],
    [3, 3, 1],
    [4, 3, 2],
    [7, 3, 3],
    [9, 3, 3],
    [18, 3, 3],
  ])("%i valores van en %i columnas y %i filas a la vista", (valores, columnas, filas) => {
    expect(rejillaDeBotones(valores)).toEqual({ columnas, filas });
  });

  it("Sin valores no pide una rejilla de 0 columnas, que dejaría al CSS con una plantilla inválida", () => {
    expect(rejillaDeBotones(0)).toEqual({ columnas: 1, filas: 1 });
  });

  it("El segmentador escribe su rejilla en las variables del CSS y deja la apilada en la que pide la pantalla", () => {
    const opciones = ["G3", "G4"].map((clave) => ({ clave, etiqueta: clave, elegida: false }));
    const { container } = render(<SegmentadorDeMosaicos titulo="Competencia" opciones={opciones} alElegir={vi.fn()} columnas={3} />);
    const rejilla = container.querySelector<HTMLElement>(".tablero-mosaicos")!;
    expect(rejilla.dataset.columnas).toBe("2");
    expect(rejilla.dataset.filas).toBe("1");
    expect(rejilla.style.getPropertyValue("--columnas-fijas")).toBe("2");
    expect(rejilla.style.getPropertyValue("--filas-fijas")).toBe("1");
    expect(rejilla.style.getPropertyValue("--rejilla-apilada")).toBe("repeat(3, minmax(0, 1fr))");
    // Ya no fija la plantilla en el estilo en línea, que pisaría la del lienzo fijo.
    expect(rejilla.style.gridTemplateColumns).toBe("");
  });
});
