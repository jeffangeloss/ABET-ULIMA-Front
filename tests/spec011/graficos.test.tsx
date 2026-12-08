import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GraficoDeArea, GraficoDeBarras, LeyendaDeSeries, type CategoriaDeArea, type CategoriaDeBarras } from "../../src/componentes/Graficos";
import { TRAMOS } from "../../src/pantallas/ResumenCurso";

// US-101 de la spec 011 (FR-011, AD-109 y J-114). Los gráficos son SVG dibujados en el Front, sin biblioteca, con la cifra
// escrita sobre cada punto o barra. El SVG se oculta al lector de pantalla y una lista sr-only dice lo mismo en texto.

const AREA: CategoriaDeArea[] = [
  { rotulo: "2026-1", valor: 3.07, lectura: "2026-1, promedio 3,07 de 4" },
  { rotulo: "2025-2", valor: 2.75, lectura: "2025-2, promedio 2,75 de 4" },
  { rotulo: "2025-1", valor: 2.7, lectura: "2025-1, promedio 2,70 de 4" },
];

const BARRAS: CategoriaDeBarras[] = [
  { rotulo: "2026-1", aprobados: 12, desaprobados: 3, sinDato: "", lectura: "2026-1, 12 aprobados y 3 desaprobados" },
  { rotulo: "2025-2", aprobados: 8, desaprobados: 4, sinDato: "", lectura: "2025-2, 8 aprobados y 4 desaprobados" },
  { rotulo: "2025-1", aprobados: 6, desaprobados: 4, sinDato: "", lectura: "2025-1, 6 aprobados y 4 desaprobados" },
];

function svgDe(figura: HTMLElement): SVGSVGElement {
  return figura.querySelector("svg") as SVGSVGElement;
}

describe("US-101 · GraficoDeArea", () => {
  function dibujar(categorias = AREA) {
    render(<GraficoDeArea titulo="Promedio de calificación por periodo" orden="Periodos ordenados de mayor a menor promedio." categorias={categorias} />);
    return screen.getByRole("figure");
  }

  it("dibuja un figure con su título y su orden visibles y escribe el promedio de cada punto en el orden recibido", () => {
    const figura = dibujar();
    const leyenda = within(figura).getByText("Promedio de calificación por periodo");
    expect(leyenda.closest("figcaption")).toHaveTextContent("Periodos ordenados de mayor a menor promedio.");
    const valores = Array.from(figura.querySelectorAll("svg [data-valor]"), (n) => n.textContent);
    expect(valores).toEqual(["3,07", "2,75", "2,70"]);
    const rotulos = Array.from(figura.querySelectorAll("svg [data-rotulo]"), (n) => n.textContent);
    expect(rotulos).toEqual(["2026-1", "2025-2", "2025-1"]);
    expect(figura.querySelectorAll("svg circle[data-punto]")).toHaveLength(3);
  });

  it("oculta el SVG al lector de pantalla y deja la lista de texto con el mismo orden", () => {
    const figura = dibujar();
    const svg = svgDe(figura);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    const lista = within(figura).getByRole("list");
    expect(lista).toHaveClass("sr-only");
    expect(within(lista).getAllByRole("listitem").map((li) => li.textContent)).toEqual(AREA.map((c) => c.lectura));
    expect(within(figura).queryByRole("img")).toBeNull();
  });

  it("mide 48 px más 88 por periodo, sin estirarse, y con tres periodos no necesita región desplazable", () => {
    const figura = dibujar();
    expect(svgDe(figura)).toHaveAttribute("width", String(48 + 88 * 3));
    expect(within(figura).queryByRole("region")).toBeNull();
  });

  it("con cuatro periodos o más va dentro de una región desplazable con nombre y foco por teclado", () => {
    const cuatro = [...AREA, { rotulo: "2024-2", valor: 2.5, lectura: "2024-2, promedio 2,50 de 4" }];
    const figura = dibujar(cuatro);
    expect(svgDe(figura)).toHaveAttribute("width", String(48 + 88 * 4));
    const region = within(figura).getByRole("region", { name: "Promedio de calificación por periodo" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("overflow-x-auto");
  });

  it("un promedio nulo deja el hueco al final con «Sin dato», sin punto y sin dibujarlo como cero", () => {
    const figura = dibujar([...AREA.slice(0, 2), { rotulo: "2025-1", valor: null, lectura: "2025-1, sin promedio" }]);
    expect(figura.querySelectorAll("svg circle[data-punto]")).toHaveLength(2);
    expect(figura.querySelector("svg circle[data-punto='2025-1']")).toBeNull();
    const sinDato = figura.querySelector("svg [data-sin-dato='2025-1']");
    expect(sinDato).toHaveTextContent("Sin dato");
    expect(within(figura).getAllByRole("listitem").map((li) => li.textContent)).toContain("2025-1, sin promedio");
    // El área cubre solo los dos puntos con dato: su borde llega hasta el x del segundo punto.
    const borde = figura.querySelector("svg [data-linea]") as SVGElement;
    expect(borde.getAttribute("points")?.trim().split(/\s+/)).toHaveLength(2);
  });

  it("un solo periodo con dato dibuja el punto y su valor, sin área ni borde", () => {
    const figura = dibujar([{ rotulo: "2026-1", valor: 3.07, lectura: "2026-1, promedio 3,07 de 4" }]);
    expect(figura.querySelectorAll("svg circle[data-punto]")).toHaveLength(1);
    expect(figura.querySelector("svg [data-area]")).toBeNull();
    expect(figura.querySelector("svg [data-linea]")).toBeNull();
    expect(figura.querySelector("svg [data-valor]")).toHaveTextContent("3,07");
  });

  it("con dos o más puntos seguidos dibuja el área y su borde de 2 px", () => {
    const figura = dibujar();
    expect(figura.querySelector("svg [data-area]")).not.toBeNull();
    expect(figura.querySelector("svg [data-linea]")).toHaveAttribute("stroke-width", "2");
  });

  it("el punto más alto queda más arriba que el más bajo, sobre una escala fija de 1 a 4", () => {
    const figura = dibujar();
    const cy = (periodo: string) => Number(figura.querySelector(`svg circle[data-punto='${periodo}']`)?.getAttribute("cy"));
    expect(cy("2026-1")).toBeLessThan(cy("2025-2"));
    expect(cy("2025-2")).toBeLessThan(cy("2025-1"));
    const rejilla = Array.from(figura.querySelectorAll("svg [data-eje-y]"), (n) => n.textContent);
    expect(rejilla).toEqual(["4", "3", "2", "1"]);
  });
});

describe("US-101 · GraficoDeBarras y LeyendaDeSeries", () => {
  function dibujar(categorias = BARRAS) {
    render(<GraficoDeBarras titulo="Alumnos aprobados y desaprobados por periodo" orden="Periodos ordenados de mayor a menor número de aprobados." categorias={categorias} />);
    return screen.getByRole("figure");
  }

  it("escribe encima de cada barra su cifra en el orden recibido, aprobados y desaprobados de cada periodo", () => {
    const figura = dibujar();
    const valores = Array.from(figura.querySelectorAll("svg [data-valor]"), (n) => n.textContent);
    expect(valores).toEqual(["12", "3", "8", "4", "6", "4"]);
    expect(figura.querySelectorAll("svg rect[data-serie='aprobados']")).toHaveLength(3);
    expect(figura.querySelectorAll("svg rect[data-serie='desaprobados']")).toHaveLength(3);
    expect(svgDe(figura)).toHaveAttribute("aria-hidden", "true");
    expect(within(figura).getAllByRole("listitem").map((li) => li.textContent)).toEqual(BARRAS.map((c) => c.lectura));
  });

  it("la altura de cada barra es proporcional a su cifra entre 0 y el mayor conteo, sin eje y", () => {
    const figura = dibujar();
    const altos = Array.from(figura.querySelectorAll("svg rect[data-serie]"), (r) => Number(r.getAttribute("height")));
    // 12, 3, 8, 4, 6, 4 sobre un máximo de 12.
    const unidad = altos[0] / 12;
    expect(altos.map((a) => Math.round(a / unidad))).toEqual([12, 3, 8, 4, 6, 4]);
    expect(figura.querySelector("svg [data-eje-y]")).toBeNull();
  });

  it("las dos series se distinguen por la forma: aprobados sólida y desaprobados hueca con borde de 2 px", () => {
    const figura = dibujar();
    const aprobados = figura.querySelector("svg rect[data-serie='aprobados']") as SVGElement;
    const desaprobados = figura.querySelector("svg rect[data-serie='desaprobados']") as SVGElement;
    expect(aprobados.getAttribute("class")).toContain("fill-dato");
    expect(desaprobados.getAttribute("class")).toContain("fill-superficie");
    expect(desaprobados.getAttribute("stroke")).toBe(TRAMOS.debajo);
    expect(desaprobados.getAttribute("stroke-width")).toBe("2");
    expect(aprobados.getAttribute("stroke")).toBeNull();
  });

  it("un cero es un dato: la barra mide 0 y escribe su «0», sin tomarse por un nulo", () => {
    const figura = dibujar([{ rotulo: "2026-1", aprobados: 5, desaprobados: 0, sinDato: "", lectura: "2026-1, 5 aprobados y 0 desaprobados" }]);
    const hueca = figura.querySelector("svg rect[data-serie='desaprobados']") as SVGElement;
    expect(hueca.getAttribute("height")).toBe("0");
    expect(Array.from(figura.querySelectorAll("svg [data-valor]"), (n) => n.textContent)).toEqual(["5", "0"]);
    expect(figura.querySelector("svg [data-sin-dato]")).toBeNull();
  });

  it("un periodo sin dato no dibuja barras y escribe su motivo, también sin 0", () => {
    const figura = dibujar([
      ...BARRAS.slice(0, 2),
      { rotulo: "2025-1", aprobados: null, desaprobados: null, sinDato: "Sin carga publicada", lectura: "2025-1, sin carga publicada" },
    ]);
    expect(figura.querySelectorAll("svg rect[data-serie]")).toHaveLength(4);
    expect(figura.querySelector("svg [data-sin-dato='2025-1']")).toHaveTextContent("Sin carga publicada");
    expect(Array.from(figura.querySelectorAll("svg [data-valor]"), (n) => n.textContent)).toEqual(["12", "3", "8", "4"]);
    expect(within(figura).getAllByRole("listitem").map((li) => li.textContent)).toContain("2025-1, sin carga publicada");
  });

  it("mide 48 px más 88 por periodo y pasa a una región con nombre desde el cuarto periodo", () => {
    expect(svgDe(dibujar())).toHaveAttribute("width", String(48 + 88 * 3));
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("con cuatro periodos o más va dentro de una región desplazable con nombre", () => {
    const cuatro = [...BARRAS, { rotulo: "2024-2", aprobados: 2, desaprobados: 2, sinDato: "", lectura: "2024-2, 2 aprobados y 2 desaprobados" }];
    dibujar(cuatro);
    expect(screen.getByRole("region", { name: "Alumnos aprobados y desaprobados por periodo" })).toHaveAttribute("tabindex", "0");
  });

  it("la leyenda nombra cada serie con su muestra dibujada como la barra, sólida y hueca", () => {
    render(
      <LeyendaDeSeries
        series={[
          { texto: "Aprobados, en el nivel esperado o superior", hueca: false },
          { texto: "Desaprobados, debajo del nivel esperado", hueca: true },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => i.textContent)).toEqual(["Aprobados, en el nivel esperado o superior", "Desaprobados, debajo del nivel esperado"]);
    const solida = items[0].querySelector("[data-muestra]") as HTMLElement;
    const hueca = items[1].querySelector("[data-muestra]") as HTMLElement;
    expect(solida).toHaveAttribute("aria-hidden", "true");
    expect(solida).toHaveClass("bg-dato");
    expect(hueca).toHaveClass("bg-superficie");
    expect(hueca).toHaveStyle({ borderColor: TRAMOS.debajo, borderWidth: "2px" });
    expect(solida).not.toHaveClass("bg-superficie");
  });
});
