import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  BarraAlCien,
  GraficoCircular,
  GraficoDeColumnas,
  GraficoDeLineas,
  elementoDeLeyenda,
  estiloDeSerie,
} from "../../src/componentes/tablero/Graficos";
import { Lienzo } from "../../src/componentes/tablero/Lienzo";
import { TablaDelTablero } from "../../src/componentes/tablero/TablaDelTablero";
import { Leyenda } from "../../src/componentes/tablero/Visual";
import { paresDeComponente, paresDeTexto } from "../../src/componentes/estilos";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import indexCss from "../../src/index.css?raw";
import { CompetenciasPorNivel } from "../../src/pantallas/CompetenciasPorNivel";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { tableroAmbiental, tableroQuimica } from "../respuestas_tablero";
import { abrir, visual } from "./ayuda_pantallas";

// Los gráficos y la tabla del tablero (spec 011, AD-243): colores de las series, señal que no depende del color, ejes de la barra al 100 %,
// torta con rótulos enteros y encabezados de fila. Los esperados están escritos a mano, sin llamar a las funciones del código.

const tokens = leerTokensDeColor(indexCss);

afterEach(() => {
  cleanup();
  delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
  delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
});

/** Simula el tamaño de un elemento, que jsdom deja en 0: `medida` recibe el elemento y devuelve su ancho y su alto. */
function simularTamanos(medida: (el: HTMLElement) => { ancho: number; alto: number }) {
  const observadores: Array<() => void> = [];
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: function (this: HTMLElement) { return medida(this).ancho; } });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: function (this: HTMLElement) { return medida(this).alto; } });
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
    constructor(cb: () => void) {
      observadores.push(cb);
    }
    observe() {}
    disconnect() {}
  };
  // Un cambio de tamaño de la ventana: cada observador vuelve a medir, como lo haría el navegador.
  return () => act(() => observadores.forEach((cb) => cb()));
}

/** La región desplazable de `Medido`, que es la que se mide desde el arreglo de las barras del 2026-12-11. */
const esMedido = (el: HTMLElement) => el.getAttribute("role") === "region" && el.className.includes("tablero-desplazable");

const DATAS_COLORES_DEL_PBIX = [
  "#426871", "#d2b04c", "#a3623a", "#c25a3d", "#c39b6a", "#016e51", "#998f85", "#ffa500", "#87acb6", "#b8a901", "#fdb15d", "#f48459",
];

describe("Series del tablero · colores del tema Frontier, sin opacidad y con borde donde no llegan a 3 a 1", () => {
  it("Las doce series siguen el orden de dataColors del .pbix y la trece vuelve a la uno", () => {
    DATAS_COLORES_DEL_PBIX.forEach((hex, i) => {
      expect(estiloDeSerie(i).relleno).toBe(`fill-tablero-serie-${i + 1}`);
      expect(tokens[`tablero-serie-${i + 1}`], `token de la serie ${i + 1}`).toBe(hex);
    });
    expect(estiloDeSerie(12)).toEqual(estiloDeSerie(0));
    expect(estiloDeSerie(13)).toEqual(estiloDeSerie(1));
    expect(estiloDeSerie(25)).toEqual(estiloDeSerie(1));
  });

  it("Toda serie cuyo relleno queda bajo 3 a 1 contra el fondo lleva un borde que llega a 3 a 1, y las demás no lo necesitan", () => {
    // Calculado a mano con la fórmula de WCAG: bajo 3 a 1 contra #F9F7F2 quedan la 2 (1,95), la 5 (2,39), la 7 (2,96), la 8 (1,84),
    // la 9 (2,28), la 10 (2,25), la 11 (1,69) y la 12 (2,37).
    const sinBorde = [1, 3, 4, 6];
    const conBorde = [2, 5, 7, 8, 9, 10, 11, 12];
    for (let i = 0; i < 12; i += 1) {
      const e = estiloDeSerie(i);
      const relleno = tokens[`tablero-serie-${i + 1}`];
      const razonDelRelleno = razonDeContraste(relleno, tokens["tablero-fondo"]);
      if (sinBorde.includes(i + 1)) {
        expect(razonDelRelleno, `relleno de la serie ${i + 1}`).toBeGreaterThanOrEqual(3);
        expect(e.borde, `borde de la serie ${i + 1}`).toBeUndefined();
      } else {
        expect(conBorde).toContain(i + 1);
        expect(razonDelRelleno, `relleno de la serie ${i + 1}`).toBeLessThan(3);
        expect(e.borde, `borde de la serie ${i + 1}`).toMatch(/^stroke-tablero-serie-\d+-borde$/);
        const nombre = e.borde!.replace("stroke-", "");
        expect(tokens[nombre], `token ${nombre}`).toBeDefined();
        expect(razonDeContraste(tokens[nombre], tokens["tablero-fondo"]), `borde de la serie ${i + 1}`).toBeGreaterThanOrEqual(3);
        // El borde queda comprobado en estilos.ts, que la prueba de contraste de tests/spec014 recorre.
        expect(paresDeComponente.some(([m, f]) => m === nombre && f === "tablero-fondo"), `${nombre} en paresDeComponente`).toBe(true);
      }
    }
  });

  it("Cada clase de color de una serie existe como token y ninguna serie usa opacidad", () => {
    for (let i = 0; i < 12; i += 1) {
      const e = estiloDeSerie(i);
      for (const clase of [e.relleno, e.trazo, e.borde].filter((c): c is string => c !== undefined)) {
        expect(tokens[clase.replace(/^(fill|stroke)-/, "")], clase).toBeDefined();
      }
      expect(Object.keys(e)).not.toContain("opacidad");
    }
  });

  it("Cinco PI en P8 dibujan cinco columnas de colores distintos, sin fill-opacity, y las de bajo contraste con su borde de 1 px", () => {
    const series = ["PI 1", "PI 2", "PI 3", "PI 4", "PI 5"];
    const { container } = render(
      <GraficoDeColumnas idTitulo="t" nombre="Promedio" unidad="Profesor" series={series} categorias={[{ nombre: "Profesor 99001", valores: [300, 290, 280, 270, 260] }]} />,
    );
    const columnas = [...container.querySelectorAll("rect[data-serie]")];
    expect(columnas).toHaveLength(5);
    const rellenos = columnas.map((r) => r.getAttribute("class")!.split(" ").find((c) => c.startsWith("fill-"))!);
    expect(rellenos).toEqual(["fill-tablero-serie-1", "fill-tablero-serie-2", "fill-tablero-serie-3", "fill-tablero-serie-4", "fill-tablero-serie-5"]);
    for (const r of columnas) expect(r.hasAttribute("fill-opacity")).toBe(false);
    expect(columnas.map((r) => r.getAttribute("stroke-width"))).toEqual(["0", "1", "0", "0", "1"]);
    expect(columnas[4].getAttribute("class")).toContain("stroke-tablero-serie-5-borde");
  });

  it("El punto de la leyenda lleva el mismo borde que su serie y no usa opacidad", () => {
    const elementos = ["a", "b", "c", "d", "e"].map((n, i) => elementoDeLeyenda(n, i));
    const { container } = render(<Leyenda elementos={elementos} />);
    const puntos = [...container.querySelectorAll("circle")];
    expect(puntos.map((p) => p.getAttribute("class")!)).toEqual([
      "fill-tablero-serie-1 stroke-transparent",
      "fill-tablero-serie-2 stroke-tablero-serie-2-borde",
      "fill-tablero-serie-3 stroke-transparent",
      "fill-tablero-serie-4 stroke-transparent",
      "fill-tablero-serie-5 stroke-tablero-serie-5-borde",
    ]);
    for (const p of puntos) expect(p.hasAttribute("fill-opacity")).toBe(false);
  });
});

describe("Colores forzados · cada marca conserva su contorno de 1 px", () => {
  it("Los tramos, las columnas y la tajada de la serie uno llevan stroke-width 1 con colores forzados, aunque su strokeWidth sea 0", () => {
    const forzado = "forced-colors:[stroke-width:1]";
    const { container } = render(
      <>
        <GraficoDeColumnas idTitulo="a" nombre="Columnas" unidad="Profesor" series={["PI 1"]} categorias={[{ nombre: "Profesor 99001", valores: [300] }]} />
        <BarraAlCien idTitulo="b" nombre="Barra" unidad="Total" nombreA="Aprobados" nombreB="Desaprobados" filas={[{ a: 4, b: 1 }]} />
        <GraficoCircular idTitulo="c" nombre="Torta" unidad="Estado" rebanadas={[{ nombre: "Aprobadas", valor: 2, rotulo: "2 (66,67 %)" }, { nombre: "No aprobadas", valor: 1, rotulo: "1 (33,33 %)" }]} />
        <GraficoCircular idTitulo="d" nombre="Torta sola" unidad="Estado" rebanadas={[{ nombre: "Aprobadas", valor: 3, rotulo: "3 (100,00 %)" }]} />
      </>,
    );
    const marcas = [...container.querySelectorAll("rect[data-serie], path[data-serie], circle[data-serie]")];
    expect(marcas.length).toBeGreaterThanOrEqual(6);
    for (const m of marcas) {
      expect(m.getAttribute("class"), m.outerHTML).toContain(forzado);
      expect(m.getAttribute("class"), m.outerHTML).toContain("forced-colors:stroke-[CanvasText]");
    }
    // El de la serie uno de la barra, con strokeWidth 0, es justo el que quedaba sin contorno.
    const aprobados = container.querySelector('rect[data-serie="aprobados"]')!;
    expect(aprobados.getAttribute("stroke-width")).toBe("0");
    expect(aprobados.getAttribute("class")).toContain(forzado);
  });
});

describe("BarraAlCien · eje y alto mínimo", () => {
  const filas = [{ a: 4, b: 1 }];
  const barra = (conEje?: boolean) => (
    <BarraAlCien idTitulo="t" nombre="Alumnos Aprobados y Alumnos Desaprobados" unidad="Total" nombreA="Alumnos Aprobados" nombreB="Alumnos Desaprobados" filas={filas} conEje={conEje} />
  );
  const rotulosDelEje = (c: HTMLElement) => [...c.querySelectorAll("svg text")].map((t) => t.textContent);

  it("Por omisión dibuja «0 %», «50 %» y «100 %» abajo", () => {
    const { container } = render(barra());
    expect(rotulosDelEje(container)).toEqual(["0 %", "50 %", "100 %"]);
  });

  it("Con conEje en falso no dibuja el eje y la barra usa todo el alto", () => {
    const { container } = render(barra(false));
    expect(rotulosDelEje(container)).toEqual([]);
    const y = Number(container.querySelector('rect[data-serie="aprobados"]')!.getAttribute("y"));
    // Alto del SVG 300 en jsdom: sin eje la barra de 8 px queda centrada en 300, y con el eje de 24 px queda 12 px más arriba.
    expect(y).toBeCloseTo((300 - 8) / 2, 5);
    const conEje = render(barra(true)).container.querySelector('rect[data-serie="aprobados"]')!;
    expect(Number(conEje.getAttribute("y"))).toBeCloseTo((300 - 24 - 8) / 2, 5);
  });

  it("En una caja baja la barra conserva su alto, queda dentro del SVG y la región se desplaza hacia abajo", () => {
    // Medido de 23 px de alto, como la caja de P10 a 1440 px: antes la banda salía negativa y la barra caía fuera del SVG.
    simularTamanos((el) => (esMedido(el) ? { ancho: 600, alto: 23 } : { ancho: 0, alto: 0 }));
    const { container } = render(barra(true));
    const svg = container.querySelector("svg")!;
    const altoDelSvg = Number(svg.getAttribute("height"));
    // Con eje: 24 px del eje más 14 px de la fila (8 de barra y 6 de aire).
    expect(altoDelSvg).toBe(38);
    const aprobados = container.querySelector('rect[data-serie="aprobados"]')!;
    const y = Number(aprobados.getAttribute("y"));
    const alto = Number(aprobados.getAttribute("height"));
    expect(alto).toBeGreaterThan(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y + alto).toBeLessThanOrEqual(altoDelSvg - 24);
    expect(within(container).getByRole("region", { name: /desplazable/ }).className).toContain("overflow-y-auto");
  });

  it("Sin eje, una caja de 23 px alcanza para la barra y no hay desplazamiento vertical", () => {
    simularTamanos((el) => (esMedido(el) ? { ancho: 600, alto: 23 } : { ancho: 0, alto: 0 }));
    const { container } = render(barra(false));
    expect(Number(container.querySelector("svg")!.getAttribute("height"))).toBe(23);
    const aprobados = container.querySelector('rect[data-serie="aprobados"]')!;
    expect(Number(aprobados.getAttribute("y"))).toBeCloseTo((23 - 8) / 2, 5);
    expect(within(container).getByRole("region", { name: /desplazable/ }).className).toContain("overflow-y-hidden");
  });

  it("Con dos periodos cada fila conserva sus 14 px aunque la caja mida menos", () => {
    simularTamanos((el) => (esMedido(el) ? { ancho: 600, alto: 20 } : { ancho: 0, alto: 0 }));
    const { container } = render(<BarraAlCien idTitulo="t" nombre="Barra" unidad="Periodo" nombreA="A" nombreB="B" conEje={false} filas={[{ nombre: "2026-1", a: 3, b: 1 }, { nombre: "2025-2", a: 2, b: 2 }]} />);
    expect(Number(container.querySelector("svg")!.getAttribute("height"))).toBe(28);
    const ys = [...container.querySelectorAll('rect[data-serie="aprobados"]')].map((r) => Number(r.getAttribute("y")));
    expect(ys).toEqual([3, 17]);
  });

  it("Una fila sin ningún dato (null) no dibuja barra y la tabla del lector dice «Sin dato»", () => {
    const { container } = render(
      <BarraAlCien idTitulo="t" nombre="Barra" unidad="Periodo" nombreA="A" nombreB="B" filas={[{ nombre: "2026-1", a: 3, b: 1 }, { nombre: "2025-2", a: null, b: null }]} />,
    );
    expect(container.querySelectorAll('rect[data-serie="aprobados"]')).toHaveLength(1);
    const celdas = within(screen.getByRole("table", { name: /cifras$/ })).getAllByRole("row").map((fila) => [...fila.querySelectorAll("th, td")].map((c) => c.textContent));
    expect(celdas[2]).toEqual(["2025-2", "Sin dato", "Sin dato"]);
  });
});

describe("GraficoCircular · los rótulos caben entre 0 y el ancho", () => {
  const rebanadas = [
    { nombre: "Aprobadas", valor: 2, rotulo: "2 (66,67 %)" },
    { nombre: "No aprobadas", valor: 1, rotulo: "1 (33,33 %)" },
  ];
  /** Verdana a 12 px: el dígito mide 0,636 em, 7,63 px, el carácter más ancho de «2 (66,67 %)». */
  const ANCHO_DE_DIGITO = 7.63;

  function montar(anchoDelMarco: number) {
    let anchoDelMedido = 0;
    const remedir = simularTamanos((el) => {
      if (el.hasAttribute("data-torta")) return { ancho: anchoDelMarco, alto: 380 };
      if (esMedido(el)) {
        const marco = el.closest("[data-torta]") as HTMLElement;
        // Con la leyenda al lado le quitan unos 140 px (más que los 116 que calcula el código); debajo, todo el ancho.
        anchoDelMedido = marco.dataset.disposicion === "al-lado" ? anchoDelMarco - 140 : anchoDelMarco;
        return { ancho: anchoDelMedido, alto: marco.dataset.disposicion === "al-lado" ? 380 : 300 };
      }
      return { ancho: 0, alto: 0 };
    });
    const vista = render(<GraficoCircular idTitulo="t" nombre="Secciones Aprobadas y Secciones No Aprobadas" unidad="Estado" rebanadas={rebanadas} />);
    remedir();
    remedir();
    return { ...vista, anchoDelMedido: () => anchoDelMedido };
  }

  for (const ancho of [270, 300, 375, 435, 437, 468, 662, 900, 1400]) {
    it(`Con un marco de ${ancho} px cada rótulo cabe entre 0 y el ancho de la torta`, () => {
      const { container, anchoDelMedido } = montar(ancho);
      const svg = container.querySelector("svg")!;
      const anchoDelSvg = Number(svg.getAttribute("width"));
      expect(anchoDelSvg).toBe(anchoDelMedido());
      const textos = [...svg.querySelectorAll("text")];
      expect(textos.map((t) => t.textContent).sort()).toEqual(["1 (33,33 %)", "2 (66,67 %)"]);
      for (const t of textos) {
        const x = Number(t.getAttribute("x"));
        const largo = t.textContent!.length * ANCHO_DE_DIGITO;
        const [desde, hasta] = t.getAttribute("text-anchor") === "end" ? [x - largo, x] : [x, x + largo];
        expect(desde, `«${t.textContent}» empieza en ${desde} con ${anchoDelSvg} de ancho`).toBeGreaterThanOrEqual(0);
        expect(hasta, `«${t.textContent}» termina en ${hasta} con ${anchoDelSvg} de ancho`).toBeLessThanOrEqual(anchoDelSvg);
      }
    });
  }

  it("La leyenda va al lado mientras a la torta le queden 320 px y debajo si no", () => {
    // Leyenda estimada en 116 px: con 436 px de marco quedan 320 para la torta.
    expect(montar(437).container.querySelector("[data-torta]")!.getAttribute("data-disposicion")).toBe("al-lado");
    cleanup();
    const debajo = montar(435).container.querySelector("[data-torta]")!;
    expect(debajo.getAttribute("data-disposicion")).toBe("debajo");
    expect(debajo.className).toContain("flex-col");
  });

  it("La torta crece con el ancho: el radio sale del rótulo y no queda fijo en 40 px", () => {
    const radio = (ancho: number) => {
      const { container } = montar(ancho);
      const r = Number(container.querySelector("path[data-serie]")!.getAttribute("d")!.match(/A([\d.]+),/)![1]);
      cleanup();
      return r;
    };
    // Sin la cuenta del rótulo el radio era max(ancho / 2 - 120, 40); ahora con 900 px de marco y la leyenda al lado es 380 - 32 - 83,6 = 264,4 o el tope del alto.
    expect(radio(900)).toBeGreaterThan(100);
    expect(radio(468)).toBeGreaterThan(radio(300));
    expect(radio(300)).toBeGreaterThanOrEqual(12);
  });
});

describe("GraficoDeLineas · eje de conteo de alumnos", () => {
  const marcasY = (c: HTMLElement) => [...c.querySelectorAll("svg text")].slice(0, 12).map((t) => t.textContent).filter((t) => /^-?\d+(,\d+)?$/.test(t ?? ""));

  it("Con 5 aprobados y 0 desaprobados el eje parte de 0, sin negativos ni medios alumnos", () => {
    const { container } = render(
      <GraficoDeLineas idTitulo="t" nombre="Alumnos" unidad="Periodo" conLeyenda categorias={["2026-1"]} formatoDeValor={String} series={[{ nombre: "Alumnos Aprobados", valores: [5] }, { nombre: "Alumnos Desaprobados", valores: [0] }]} />,
    );
    expect(marcasY(container).slice(0, 6)).toEqual(["0", "1", "2", "3", "4", "5"]);
  });

  it("El área del promedio sigue con decimales: 3,11 rotula «2,6» a «3,6» con un decimal", () => {
    const { container } = render(
      <GraficoDeLineas idTitulo="t" nombre="Promedio" unidad="Periodo" conLeyenda={false} categorias={["2026-1"]} formatoDeValor={String} series={[{ nombre: "Promedio", area: true, valores: [3.11] }]} />,
    );
    expect(marcasY(container).slice(0, 6)).toEqual(["2,6", "2,8", "3,0", "3,2", "3,4", "3,6"]);
  });
});

describe("Medido · la barra de lado sale solo si el gráfico no cabe (arreglo del 2026-12-11)", () => {
  // Jefferson, con capturas de P8 y P9: «estas barras de movimiento no se ven muy bien». El SVG medía el ancho redondeado de la caja
  // y la desbordaba por menos de un píxel, así que el navegador ponía una barra de lado que no desplazaba nada y tapaba «2026-2».
  const lineas = <GraficoDeLineas idTitulo="t" nombre="Promedio" unidad="Periodo" conLeyenda={false} categorias={["2026-2"]} formatoDeValor={String} series={[{ nombre: "Promedio", area: true, valores: [3.06] }]} />;
  const region = (c: HTMLElement) => within(c).getByRole("region", { name: "Promedio, desplazable" });

  it("Con el lienzo ancho la región no tiene barra de lado y el SVG mide lo que deja libre la región, sin su barra vertical", () => {
    // 600 es el clientWidth de la región, que ya resta la barra vertical si la hay; su caja mediría 611.
    simularTamanos((el) => (esMedido(el) ? { ancho: 600, alto: 300 } : { ancho: 611, alto: 300 }));
    const { container } = render(lineas);
    expect(region(container).className).toContain("overflow-x-hidden");
    expect(region(container).className).not.toContain("overflow-x-auto");
    expect(Number(container.querySelector("svg")!.getAttribute("width"))).toBe(600);
  });

  it("Con el lienzo estrecho y un gráfico más ancho que la región, la región se desplaza de lado y el SVG conserva su ancho mínimo", () => {
    // Lienzo de 375 px: el gráfico de líneas pide 480 px y la región tiene 343.
    simularTamanos((el) => (el.dataset.componente === "lienzo" ? { ancho: 375, alto: 600 } : esMedido(el) ? { ancho: 343, alto: 280 } : { ancho: 0, alto: 0 }));
    const { container } = render(<Lienzo nombre="Tablero">{lineas}</Lienzo>);
    expect(region(container).className).toContain("overflow-x-auto");
    expect(Number(container.querySelector("svg")!.getAttribute("width"))).toBe(480);
  });

  it("Con el lienzo estrecho y un gráfico que cabe, tampoco hay barra de lado", () => {
    simularTamanos((el) => (el.dataset.componente === "lienzo" ? { ancho: 600, alto: 600 } : esMedido(el) ? { ancho: 568, alto: 280 } : { ancho: 0, alto: 0 }));
    const { container } = render(<Lienzo nombre="Tablero">{lineas}</Lienzo>);
    expect(region(container).className).toContain("overflow-x-hidden");
    expect(Number(container.querySelector("svg")!.getAttribute("width"))).toBe(568);
  });
});

describe("TablaDelTablero · encabezados de fila y señal que no depende del color", () => {
  const columnas = [{ titulo: "SECCIÓN" }, { titulo: "PROFESOR" }, { titulo: "% Alumnos 3-4", derecha: true }];
  const filas = [
    { clave: "701", celdas: [{ texto: "701" }, { texto: "Profesor 99001" }, { texto: "90,0 %", tono: "en-meta" as const }] },
    { clave: "702", celdas: [{ texto: "702" }, { texto: "Profesor 99002" }, { texto: "60,0 %", tono: "bajo-meta" as const }] },
    { clave: "703", celdas: [{ texto: "703" }, { texto: "Profesor 99003" }, { texto: "95,0 %", tono: "rango-alto" as const }] },
    { clave: "704", celdas: [{ texto: "704" }, { texto: "Profesor 99004" }, { texto: "50,0 %", tono: "rango-bajo" as const }] },
    { clave: "705", celdas: [{ texto: "705" }, { texto: "Profesor 99005" }, { texto: "Sin dato" }] },
  ];
  const total = [{ texto: "Total" }, { texto: "" }, { texto: "70,0 %" }];
  const tabla = () => render(<TablaDelTablero nombre="Secciones" columnas={columnas} filas={filas} total={total} />);

  it("La primera celda de cada fila y la del Total son encabezados de fila", () => {
    tabla();
    const t = screen.getByRole("table", { name: "Secciones" });
    const cuerpo = [...t.querySelectorAll("tbody tr")].map((tr) => tr.firstElementChild!);
    expect(cuerpo.map((c) => [c.tagName, c.getAttribute("scope"), c.textContent])).toEqual([
      ["TH", "row", "701"], ["TH", "row", "702"], ["TH", "row", "703"], ["TH", "row", "704"], ["TH", "row", "705"],
    ]);
    const pie = t.querySelector("tfoot tr")!.firstElementChild!;
    expect([pie.tagName, pie.getAttribute("scope"), pie.textContent]).toEqual(["TH", "row", "Total"]);
    expect(pie.className).toContain("font-bold");
    expect(cuerpo[0].className).toContain("font-normal");
    // Un lector de pantalla ve «701» como encabezado de fila de la celda del porcentaje.
    expect(within(t).getByRole("rowheader", { name: "701" })).toBeInTheDocument();
    expect(within(t).getByRole("rowheader", { name: "Total" })).toBeInTheDocument();
    // Las demás siguen como celdas de datos.
    expect(t.querySelectorAll("tbody td")).toHaveLength(10);
  });

  it("Las celdas debajo de la meta y del tramo bajo llevan un borde izquierdo de 3 px en tinta, y las demás no", () => {
    tabla();
    const celdaDe = (texto: string) => screen.getByText(texto, { selector: "td", exact: false });
    for (const texto of ["60,0 %", "50,0 %"]) {
      expect(celdaDe(texto).className, texto).toContain("border-l-[3px]");
      expect(celdaDe(texto).className, texto).toContain("border-l-tablero-tinta");
    }
    for (const texto of ["90,0 %", "95,0 %", "Sin dato"]) expect(celdaDe(texto).className, texto).not.toContain("border-l");
  });

  it("Cada celda con tono lleva en su title el mismo texto que el sr-only, y una sin tono no lleva title", () => {
    tabla();
    const celdaDe = (texto: string) => screen.getByText(texto, { selector: "td", exact: false });
    expect(celdaDe("90,0 %").getAttribute("title")).toBe("En la meta");
    expect(celdaDe("60,0 %").getAttribute("title")).toBe("Debajo de la meta");
    expect(celdaDe("95,0 %").getAttribute("title")).toBe("Tramo alto del rango");
    expect(celdaDe("50,0 %").getAttribute("title")).toBe("Tramo bajo del rango");
    expect(celdaDe("Sin dato").hasAttribute("title")).toBe(false);
    expect(celdaDe("60,0 %").querySelector(".sr-only")!.textContent).toBe(" Debajo de la meta");
  });
});

describe("Tokens del tablero · sin los del diseño borrado", () => {
  it("rango-bajo y rango-alto sin tablero- ya no existen en la hoja, ni en los pares de texto, ni su comentario", () => {
    expect(Object.keys(tokens).filter((n) => /^rango-/.test(n))).toEqual([]);
    expect(indexCss).not.toMatch(/--color-rango-/);
    expect(indexCss).not.toContain("p9-evolucion.md");
    expect(indexCss).not.toMatch(/tramo del curso de P8/);
    expect(paresDeTexto.filter(([t, f]) => /^rango-/.test(t) || /^rango-/.test(f))).toEqual([]);
    // Los del tablero siguen: la tabla de P10 los usa.
    expect(tokens["tablero-rango-alto"]).toBe("#67a897");
    expect(tokens["tablero-rango-bajo"]).toBe("#da9c8b");
  });
});

describe("BarraAlCien · el eje de las pantallas (hallazgo 26)", () => {
  const EJE = /^(0|50|100) %$/;
  const rotulosDelEje = (figura: HTMLElement) => [...figura.querySelectorAll("svg text")].map((t) => t.textContent ?? "").filter((t) => EJE.test(t));

  it("P10 dibuja su barra al 100 % sin el eje «0 %, 50 %, 100 %», como el visual del tablero con el eje apagado", async () => {
    await abrir(<CompetenciasPorNivel />, tableroAmbiental, /Tablero de Resumen Competencias - Nivel/);
    const barra = visual("Alumnos Aprobados y Alumnos Desaprobados por Periodo");
    expect(barra.querySelector("rect[data-serie='aprobados']")).not.toBeNull();
    expect(rotulosDelEje(barra)).toEqual([]);
  });

  it("P8 dibuja su barra al 100 % con el eje «0 %, 50 %, 100 %»", async () => {
    await abrir(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" />, tableroQuimica, /Tablero de Resumen Curso/);
    const barra = visual("Alumnos Aprobados y Alumnos Desaprobados");
    expect(rotulosDelEje(barra)).toEqual(["0 %", "50 %", "100 %"]);
  });
});
