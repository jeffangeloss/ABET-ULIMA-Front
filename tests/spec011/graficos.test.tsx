import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  BarraAlCien,
  GraficoDeArea,
  GraficoDeBarras,
  LeyendaDeSeries,
  type CategoriaDeArea,
  type CategoriaDeBarras,
  type FilaDeBarraAlCien,
} from "../../src/componentes/Graficos";
import { COLORES } from "../../src/pantallas/MisLogros";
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

describe("US-104 · GraficoDeBarras y LeyendaDeSeries con los colores de la meta", () => {
  const SECCIONES: CategoriaDeBarras[] = [
    { rotulo: "2026-2", aprobados: 1, desaprobados: 0, sinDato: "", lectura: "2026-2, 1 sección en la meta y 0 debajo de la meta" },
    { rotulo: "2024-2", aprobados: 0, desaprobados: 1, sinDato: "", lectura: "2024-2, 0 secciones en la meta y 1 debajo de la meta" },
  ];
  const colores = { solida: COLORES.enMeta, hueca: COLORES.debajo };

  it("con colores propios la serie sólida se rellena con el verde de la meta y la hueca lleva el borde ámbar de 2 px", () => {
    render(<GraficoDeBarras titulo="Secciones en la meta y debajo de la meta por periodo" orden="Periodos ordenados de mayor a menor número de secciones en la meta." categorias={SECCIONES} colores={colores} />);
    const solida = document.querySelector("svg rect[data-serie='aprobados']") as SVGElement;
    const hueca = document.querySelector("svg rect[data-serie='desaprobados']") as SVGElement;
    expect(solida.getAttribute("fill")).toBe(COLORES.enMeta);
    expect(solida.getAttribute("class") ?? "").not.toContain("fill-dato");
    expect(hueca.getAttribute("stroke")).toBe(COLORES.debajo);
    expect(hueca.getAttribute("stroke-width")).toBe("2");
    expect(hueca.getAttribute("class")).toContain("fill-superficie");
    expect(Array.from(document.querySelectorAll("svg [data-valor]"), (n) => n.textContent)).toEqual(["1", "0", "0", "1"]);
  });

  it("sin colores propios conserva el azul de los datos y el gris de P9", () => {
    render(<GraficoDeBarras titulo="t" orden="o" categorias={SECCIONES} />);
    expect((document.querySelector("svg rect[data-serie='aprobados']") as SVGElement).getAttribute("class")).toContain("fill-dato");
    expect((document.querySelector("svg rect[data-serie='desaprobados']") as SVGElement).getAttribute("stroke")).toBe(TRAMOS.debajo);
  });

  it("la leyenda dibuja cada muestra con el color de su serie, sólida y hueca", () => {
    render(
      <LeyendaDeSeries
        series={[
          { texto: "Secciones en la meta", hueca: false, color: COLORES.enMeta },
          { texto: "Secciones debajo de la meta", hueca: true, color: COLORES.debajo },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    const solida = items[0].querySelector("[data-muestra]") as HTMLElement;
    const hueca = items[1].querySelector("[data-muestra]") as HTMLElement;
    expect(solida).toHaveStyle({ backgroundColor: COLORES.enMeta });
    expect(solida).not.toHaveClass("bg-dato");
    expect(hueca).toHaveStyle({ borderColor: COLORES.debajo, borderWidth: "2px" });
  });
});

describe("US-104 · BarraAlCien", () => {
  const FILAS: FilaDeBarraAlCien[] = [
    { rotulo: "2026-2", logradas: 12, desaprobadas: 3, calificadas: 15, pctLogradas: 80.0, metaPct: 80, sinDato: "" },
    { rotulo: "2024-2", logradas: 9, desaprobadas: 6, calificadas: 15, pctLogradas: 60.0, metaPct: 80, sinDato: "" },
  ];

  function dibujar(filas = FILAS) {
    render(
      <BarraAlCien
        titulo="Mediciones logradas y desaprobadas por periodo"
        orden="Cada barra suma el 100 % de las mediciones calificadas. Periodos ordenados de mayor a menor número de logradas."
        filas={filas}
        leyenda={<LeyendaDeSeries series={[{ texto: "Logradas, en el nivel esperado o superior", hueca: false }, { texto: "Desaprobadas, debajo del nivel esperado", hueca: false, color: TRAMOS.debajo }]} />}
      />,
    );
    return screen.getByRole("figure", { name: "Mediciones logradas y desaprobadas por periodo" });
  }

  it("dibuja un figure con su título y su orden visibles y una fila por periodo en el orden recibido", () => {
    const figura = dibujar();
    expect(within(figura).getByText("Mediciones logradas y desaprobadas por periodo").closest("figcaption")).toHaveTextContent(
      "Cada barra suma el 100 % de las mediciones calificadas. Periodos ordenados de mayor a menor número de logradas.",
    );
    const filas = within(figura).getAllByRole("listitem").filter((li) => li.hasAttribute("data-fila"));
    expect(filas.map((f) => f.getAttribute("data-fila"))).toEqual(["2026-2", "2024-2"]);
  });

  it("escribe en HTML las logradas y las desaprobadas con su porcentaje y el total de mediciones", () => {
    dibujar();
    expect(screen.getByText("12 logradas (80,0 %) y 3 desaprobadas (20,0 %) de 15 mediciones")).toBeInTheDocument();
    expect(screen.getByText("9 logradas (60,0 %) y 6 desaprobadas (40,0 %) de 15 mediciones")).toBeInTheDocument();
    expect(screen.getAllByText("Meta 80 %")).toHaveLength(2);
  });

  it("el SVG es un rectángulo de 100 por 16 sin texto, oculto al lector de pantalla y que se estira al ancho", () => {
    const figura = dibujar();
    const svg = figura.querySelector("svg") as SVGSVGElement;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg).toHaveAttribute("viewBox", "0 0 100 16");
    expect(svg).toHaveAttribute("preserveAspectRatio", "none");
    expect(svg.querySelector("text")).toBeNull();
  });

  it("el tramo de logradas mide su porcentaje, el de desaprobadas el resto, y la línea de la meta cae en su porcentaje", () => {
    const figura = dibujar();
    const [primera] = Array.from(figura.querySelectorAll("li[data-fila]"));
    const logradas = primera.querySelector("rect[data-tramo='logradas']") as SVGElement;
    const desaprobadas = primera.querySelector("rect[data-tramo='desaprobadas']") as SVGElement;
    expect(Number(logradas.getAttribute("x"))).toBe(0);
    expect(Number(logradas.getAttribute("width"))).toBe(80);
    expect(Number(desaprobadas.getAttribute("x"))).toBe(80);
    expect(Number(desaprobadas.getAttribute("width"))).toBeCloseTo(20);
    expect(logradas.getAttribute("class")).toContain("fill-dato");
    expect(desaprobadas.getAttribute("fill")).toBe(TRAMOS.debajo);
    const meta = primera.querySelector("line[data-meta]") as SVGElement;
    expect(meta.getAttribute("x1")).toBe("80");
    const segunda = Array.from(figura.querySelectorAll("li[data-fila]"))[1];
    expect(Number((segunda.querySelector("rect[data-tramo='logradas']") as SVGElement).getAttribute("width"))).toBe(60);
  });

  it("sin meta no dibuja la línea ni escribe «Meta», y la desaprobada hueca de los colores forzados lleva su borde", () => {
    const figura = dibujar([{ ...FILAS[0], metaPct: null }]);
    expect(figura.querySelector("line[data-meta]")).toBeNull();
    expect(screen.queryByText(/^Meta /)).toBeNull();
    const desaprobadas = figura.querySelector("rect[data-tramo='desaprobadas']") as SVGElement;
    expect(desaprobadas.getAttribute("class")).toContain("forced-colors:stroke-[CanvasText]");
  });

  it("una fila sin medición no lleva barra y dice por qué, sin porcentaje", () => {
    const figura = dibujar([
      FILAS[0],
      { rotulo: "2024-2", logradas: null, desaprobadas: null, calificadas: 0, pctLogradas: null, metaPct: null, sinDato: "Sin medición en el periodo" },
      { rotulo: "2023-2", logradas: null, desaprobadas: null, calificadas: 4, pctLogradas: null, metaPct: null, sinDato: "Sin nivel esperado definido" },
    ]);
    const filas = Array.from(figura.querySelectorAll("li[data-fila]"));
    expect(filas[1].querySelector("svg")).toBeNull();
    expect(filas[1]).toHaveTextContent("Sin medición en el periodo");
    expect(filas[1].textContent).not.toContain("%");
    expect(filas[2].querySelector("svg")).toBeNull();
    expect(filas[2]).toHaveTextContent("Sin nivel esperado definido");
  });

  it("un cero de desaprobadas es un dato: el tramo mide 0 y la frase escribe «0 desaprobadas (0,0 %)»", () => {
    const figura = dibujar([{ rotulo: "2026-2", logradas: 5, desaprobadas: 0, calificadas: 5, pctLogradas: 100, metaPct: 80, sinDato: "" }]);
    expect(screen.getByText("5 logradas (100,0 %) y 0 desaprobadas (0,0 %) de 5 mediciones")).toBeInTheDocument();
    expect(Number((figura.querySelector("rect[data-tramo='desaprobadas']") as SVGElement).getAttribute("width"))).toBe(0);
  });

  it("escribe el singular con una sola medición", () => {
    dibujar([{ rotulo: "2026-2", logradas: 1, desaprobadas: 0, calificadas: 1, pctLogradas: 100, metaPct: null, sinDato: "" }]);
    expect(screen.getByText("1 lograda (100,0 %) y 0 desaprobadas (0,0 %) de 1 medición")).toBeInTheDocument();
  });

  it("lleva la leyenda que recibe debajo de las filas y nunca la palabra «alumnos»", () => {
    const figura = dibujar();
    expect(within(figura).getByText("Logradas, en el nivel esperado o superior")).toBeInTheDocument();
    expect(figura.textContent).not.toMatch(/alumno/i);
  });
});
