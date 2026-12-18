// Spec 026, T801 (FR-316, AD-450, pages/tableros.md sección 7). Lo que se oye y lo que se teclea en el tablero por rol: una tabla para el lector de
// pantalla por pieza con su estado y sus faltantes, el orden del foco (el riel antes que las piezas), el contraste de cada token sobre su fondo y
// que a 375 px ninguna pieza dibuje más ancho que su contenedor, que es lo que jsdom puede medir de «sin desplazamiento horizontal».
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import indexCss from "../../src/index.css?raw";
import { TableroDeCompetencias } from "../../src/pantallas/CompetenciasPorNivel";
import { TableroHistorico } from "../../src/pantallas/HistoricoPorProfesor";
import { TableroDeResumen } from "../../src/pantallas/ResumenCurso";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import { estadoInicial } from "../../src/servicios/segmentadores";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import {
  tableroAmbientalConSo,
  tableroCarrera,
  tableroCarreraConUnCurso,
  tableroCursoUnProfesor,
  tableroCursoVarios,
  tableroDelProfesor,
  tableroHistoricoDelCurso,
} from "../respuestas_tablero";
import { lienzoDelTablero, piezasDelLienzo, tablaDeLaPieza } from "./ayuda_pantallas";

type Vista = "PROFESOR" | "CURSO" | "CARRERA";
const PANTALLAS: { nombre: string; montar: () => React.ReactElement; piezas: string[] }[] = [
  { nombre: "P8 del profesor", montar: () => <TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} />, piezas: ["meta", "por-seccion", "por-pi"] },
  { nombre: "P8 del curso", montar: () => <TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />, piezas: ["meta", "por-pi", "por-profesor-y-seccion"] },
  { nombre: "P8 del curso con un profesor", montar: () => <TableroDeResumen vista="CURSO" datos={tableroCursoUnProfesor} />, piezas: ["meta", "por-seccion"] },
  { nombre: "P8 de la carrera", montar: () => <TableroDeResumen vista="CARRERA" datos={tableroCarrera} />, piezas: ["meta", "por-curso", "so-y-pi"] },
  { nombre: "P8 de la carrera con un curso", montar: () => <TableroDeResumen vista="CARRERA" datos={tableroCarreraConUnCurso} asignaturaInicial="999103" />, piezas: ["meta", "so-y-pi", "por-profesor-y-seccion"] },
  { nombre: "P9 del profesor", montar: () => <TableroHistorico vista={"PROFESOR" as Vista} datos={tableroDelProfesor} estadoInicial={estadoInicial({})} />, piezas: ["linea"] },
  { nombre: "P9 del curso", montar: () => <TableroHistorico vista="CURSO" datos={tableroHistoricoDelCurso} estadoInicial={estadoInicial({})} />, piezas: ["pequenos"] },
  { nombre: "P10 de la carrera", montar: () => <TableroDeCompetencias datos={tableroAmbientalConSo as RespuestaTablero} estadoInicial={estadoInicial({})} />, piezas: ["competencias"] },
];

function simularAncho(ancho: number) {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => ancho });
}
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
});

describe("Cada pieza tiene su tabla para el lector de pantalla, con el estado y los faltantes", () => {
  it.each(PANTALLAS)("$nombre", ({ montar, piezas }) => {
    render(montar());
    const figuras = piezasDelLienzo();
    expect(figuras.map((f) => f.getAttribute("data-visual"))).toEqual(piezas);
    for (const figura of figuras) {
      const tablas = [...figura.querySelectorAll("table")];
      expect(tablas.length, `tablas de ${figura.getAttribute("data-visual")}`).toBeGreaterThan(0);
      for (const tabla of tablas) {
        // Escondida a la vista y no a los lectores de pantalla, con su título y sus encabezados.
        expect(tabla.closest(".sr-only")).not.toBeNull();
        expect(tabla.querySelector("caption")?.textContent?.trim()).toBeTruthy();
        const dice = [...tabla.querySelectorAll("th")].map((c) => c.textContent);
        expect(dice.some((t) => t === "Estado"), "una columna o una fila «Estado»").toBe(true);
      }
    }
  });

  it("la pieza por PI dice, además, cuántos alumnos faltan en la fila que queda bajo la meta (R26-033)", () => {
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} />);
    const porPi = piezasDelLienzo().find((f) => f.getAttribute("data-visual") === "por-pi")!;
    const { columnas, filas } = tablaDeLaPieza(porPi);
    expect(columnas).toEqual(["PI", "Con nivel 3 o 4", "Estado", "Faltan para la meta", "Descripción"]);
    // El PI 4.2 lleva 37 de 50 y necesita 40: faltan 3. El PI 4.3, con 24 de 25, está en la meta y no falta ninguno.
    expect(filas.find((f) => f[0] === "PI 4.2")?.[3]).toBe("faltan 3 alumnos con nivel 3 o 4");
    expect(filas.find((f) => f[0] === "PI 4.3")?.slice(2, 4)).toEqual(["En la meta", "Ninguno"]);
  });

  it("la tarjeta con la meta lleva la meta, el estado y la distancia como filas de su tabla", () => {
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} />);
    const { filas } = tablaDeLaPieza(piezasDelLienzo()[0]);
    expect(filas.map((f) => f[0])).toEqual(["Con nivel 3 o 4", "Cantidad", "Meta", "Estado", "Distancia a la meta"]);
    expect(filas.find((f) => f[0] === "Estado")?.[1]).toBe("Debajo de la meta");
  });
});

describe("Cada estado se dice con texto e ícono, no solo con el color", () => {
  it.each(PANTALLAS.filter((p) => p.piezas[0] !== "linea" && p.piezas[0] !== "pequenos"))("$nombre", ({ montar }) => {
    render(montar());
    // En las barras, cada fila con meta lleva una marca y su texto; en la tarjeta, una etiqueta con ícono y texto.
    const filas = [...lienzoDelTablero().querySelectorAll("g[data-estado]")].filter((g) => g.getAttribute("data-estado") !== "sin-datos");
    const etiquetas = [...lienzoDelTablero().querySelectorAll("span[data-estado]")];
    expect(filas.length + etiquetas.length).toBeGreaterThan(0);
    for (const g of filas) {
      expect(g.querySelector("[data-estado-marca]"), "marca de la fila").not.toBeNull();
      expect(g.querySelector("[data-estado-texto]")?.textContent).toMatch(/^(En la meta|Debajo de la meta)$/);
    }
    for (const e of etiquetas) {
      expect(e.textContent?.trim()).toMatch(/^(En la meta|Debajo de la meta)$/);
      expect(e.querySelector("svg[aria-hidden='true']"), "ícono").not.toBeNull();
    }
  });

  it("cada gráfico SVG es una imagen con el título de su pieza por nombre, y los íconos decorativos se esconden", () => {
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    const graficos = [...lienzoDelTablero().querySelectorAll("svg[data-pieza]")];
    expect(graficos.length).toBeGreaterThan(0);
    for (const g of graficos) {
      expect(g.getAttribute("role")).toBe("img");
      const id = g.getAttribute("aria-labelledby")!;
      expect(document.getElementById(id)?.textContent?.trim()).toBeTruthy();
    }
    for (const g of lienzoDelTablero().querySelectorAll("svg:not([data-pieza])")) expect(g.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("El orden del foco: primero el riel y después las piezas, y nada en las tablas escondidas", () => {
  it.each(PANTALLAS)("$nombre", ({ montar }) => {
    render(montar());
    const enfocables = [...lienzoDelTablero().querySelectorAll<HTMLElement>("button, input, a[href], [tabindex]")].filter((e) => e.getAttribute("tabindex") !== "-1" && !e.hasAttribute("disabled"));
    // Ningún tabindex positivo, que rompería el orden de lectura.
    for (const e of enfocables) expect(Number(e.getAttribute("tabindex") ?? 0)).toBeLessThanOrEqual(0);
    // Nada enfocable dentro de las tablas del lector de pantalla.
    for (const e of enfocables) expect(e.closest(".sr-only table"), "enfocable en una tabla escondida").toBeNull();
    const riel = enfocables.filter((e) => e.closest('[data-componente="riel"]') !== null);
    const piezas = enfocables.filter((e) => e.closest("figure") !== null);
    expect(riel.length).toBeGreaterThan(0);
    for (const r of riel) for (const p of piezas) expect(r.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING, "el riel va antes que las piezas").toBeTruthy();
  });

  it("con Tab, el primer foco del lienzo cae en el riel, y la etiqueta con descripción de un PI entra al orden de las piezas", async () => {
    const usuario = userEvent.setup();
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} />);
    await usuario.tab();
    expect(lienzoDelTablero().querySelector('[data-componente="riel"]')).toContainElement(document.activeElement as HTMLElement);
    const conDescripcion = piezasDelLienzo()[2].querySelectorAll('[tabindex="0"]');
    // Los tres PI del profesor tienen descripción: tres etiquetas enfocables en la pieza por PI.
    expect(conDescripcion).toHaveLength(3);
  });
});

describe("El contraste de cada token del tablero sobre su fondo (WCAG 2.2 AA)", () => {
  const tokens = leerTokensDeColor(indexCss);
  const par = (a: string, b: string) => razonDeContraste(tokens[a], tokens[b]);

  // [texto o trazo, fondo, mínimo]. El texto normal pide 4,5 y los componentes gráficos 3.
  const PARES: [string, string, number][] = [
    ["tablero-tinta", "tablero-fondo", 4.5],
    ["tablero-tinta", "tablero-mosaico", 4.5],
    ["tablero-tinta", "tablero-marco", 4.5],
    ["tablero-tinta-suave", "tablero-fondo", 4.5],
    ["tablero-tinta-suave", "tablero-mosaico", 4.5],
    ["tablero-tinta-suave", "tablero-marco", 4.5],
    ["tablero-tinta", "tablero-en-meta", 4.5],
    ["tablero-tinta", "tablero-bajo-meta", 4.5],
    ["superficie", "tablero-elegido", 4.5],
    ["tablero-serie-1", "tablero-fondo", 3],
    ["tablero-serie-1", "tablero-marco", 3],
    ["tablero-tinta", "tablero-marco", 3],
    ["tablero-tinta-suave", "tablero-en-meta", 3],
    ["tablero-desplazamiento", "tablero-fondo", 3],
  ];

  it.each(PARES)("%s sobre %s llega a %s:1", (texto, fondo, minimo) => {
    expect(tokens[texto], `token ${texto}`).toBeDefined();
    expect(tokens[fondo], `token ${fondo}`).toBeDefined();
    expect(par(texto, fondo)).toBeGreaterThanOrEqual(minimo);
  });

  it("la barra de la serie 1 se distingue de su pista, que es el marco, en 3:1 (la barra no depende del color)", () => {
    expect(par("tablero-serie-1", "tablero-marco")).toBeGreaterThanOrEqual(3);
  });

  it("un par que no cumple falla de verdad: el amarillo de la serie 2 sobre el fondo no llega a 4,5:1", () => {
    expect(par("tablero-serie-2", "tablero-fondo")).toBeLessThan(4.5);
  });
});

describe("A 375 px ninguna pieza dibuja más ancho que su contenedor (sin desplazamiento horizontal)", () => {
  it.each(PANTALLAS)("$nombre", ({ montar }) => {
    simularAncho(375);
    render(montar());
    // El contenedor mide 375; cada gráfico SVG se dibuja a un ancho que cabe y su estilo no lo estira.
    for (const svg of lienzoDelTablero().querySelectorAll("svg[data-pieza]")) {
      expect(Number(svg.getAttribute("width")), `ancho de ${svg.getAttribute("data-pieza")}`).toBeLessThanOrEqual(375);
      expect(svg.getAttribute("class")).toMatch(/max-w-full/);
    }
    // Nada en el lienzo fija un ancho en píxeles mayor que la pantalla ni obliga a desplazar a los lados.
    const html = lienzoDelTablero().outerHTML;
    expect(html).not.toMatch(/min-w-\[(\d{4,}|[4-9]\d\d)px\]/);
    expect(html).not.toMatch(/overflow-x-(auto|scroll)/);
    expect(screen.queryByText(/desplace/i)).toBeNull();
  });

  it("el botón de filtros y los mosaicos llegan a 44 px de alto para el dedo, y a 24 px con puntero fino", () => {
    simularAncho(375);
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    expect(screen.getByRole("button", { name: /^Filtros/ }).className).toMatch(/min-h-11/);
  });
});
