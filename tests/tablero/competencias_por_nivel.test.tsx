// Spec 011, enmienda del 2026-12-09. P10 replica «Resumen Competencias - Nivel» del tablero: US-183.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CompetenciasPorNivel } from "../../src/pantallas/CompetenciasPorNivel";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import { conExtras, fila, seccion, seccionDeAmbiental, tableroAmbiental } from "../respuestas_tablero";
import { abrir, filasDeGrafico, mosaico, mosaicos, segmentador, tablaDeSecciones, visual } from "./ayuda_pantallas";

const LIENZO = /Tablero de Resumen Competencias - Nivel/;
const abrirP10 = () => abrir(<CompetenciasPorNivel />, tableroAmbiental, LIENZO);

describe("US-183 · P10 replica «Resumen Competencias - Nivel»", () => {
  it("La tabla de P10 ordena por porcentaje y colorea según el rango", async () => {
    const usuario = userEvent.setup();
    await abrirP10();
    await usuario.click(mosaico("Periodo", "2026-2"));
    await usuario.click(mosaico("Competencia", "G4"));
    const { filas, total } = tablaDeSecciones();
    expect(filas.map((celdas) => celdas.map((c) => c.textContent))).toEqual([
      ["5674 · 401", "Profesor Inventado Cuatrocientos Uno", "9", "3,30", "90,0 % Tramo alto del rango"],
      ["450002 · 413", "Profesor Inventado Cuatrocientos Trece", "12", "3,07", "80,0 % Tramo bajo del rango"],
      ["6511 · 401", "Profesor Inventado Seiscientos", "3", "2,80", "60,0 % Tramo bajo del rango"],
    ]);
    expect(filas.map((celdas) => celdas[4].className.match(/bg-tablero-[a-z-]+/)?.[0])).toEqual([
      "bg-tablero-rango-alto",
      "bg-tablero-rango-bajo",
      "bg-tablero-rango-bajo",
    ]);
    expect(total.map((c) => c.textContent)).toEqual(["Total", "", "24", "3,10", "80,0 %"]);
    expect(screen.getByRole("columnheader", { name: "% Alumnos 3-4" })).toHaveAttribute("aria-sort", "descending");
  });

  it("Las barras de secciones ponen primero el periodo con más secciones aprobadas", async () => {
    const usuario = userEvent.setup();
    await abrirP10();
    await usuario.click(mosaico("Competencia", "G4"));
    const barras = visual("Secciones Aprobadas y Secciones No Aprobadas por Periodo");
    expect(within(barras).getByText("por Periodo")).toBeInTheDocument();
    expect(filasDeGrafico(barras)).toEqual([
      ["2026-2", "2", "1"],
      ["2024-2", "0", "1"],
    ]);
    expect(filasDeGrafico(visual("Alumnos Aprobados y Alumnos Desaprobados por Periodo"))).toEqual([
      ["2026-2", "24", "6"],
      ["2024-2", "9", "6"],
    ]);
  });

  it("empieza con todos los segmentadores sin elegir y sin la franja, el botón del R-18 ni selector de curso", async () => {
    await abrirP10();
    expect([...document.querySelectorAll("[data-segmentador]")].map((e) => e.getAttribute("data-segmentador"))).toEqual([
      "Periodo",
      "SO",
      "PI",
      "Nivel Asignatura",
      "Competencia",
    ]);
    for (const grupo of ["Periodo", "SO", "PI", "Nivel Asignatura", "Competencia"]) {
      for (const b of within(segmentador(grupo)).getAllByRole("button")) expect(b).toHaveAttribute("aria-pressed", "false");
    }
    expect(mosaicos("Periodo")).toEqual(["2024-2", "2026-2"]);
    expect(mosaicos("Nivel Asignatura")).toEqual(["Inicial", "Refuerzo"]);
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    // Todas las filas a la vista: la 450002 · 413 de 2024-2 y 2026-2 es una sola fila, como en Power BI, y con la 5674 y la 6511 son tres.
    expect(tablaDeSecciones().filas).toHaveLength(3);
  });

  it("el color de la tabla cuando todas las filas valen lo mismo cae en el tramo alto", async () => {
    const usuario = userEvent.setup();
    await abrirP10();
    await usuario.click(mosaico("Periodo", "2024-2"));
    const { filas } = tablaDeSecciones();
    expect(filas).toHaveLength(1);
    expect(filas[0][4].className).toMatch(/bg-tablero-rango-alto/);
    expect(filas[0][4]).toHaveTextContent("Tramo alto del rango");
  });
});

describe("US-183 · La tabla de P10 agrupa por lo que se ve", () => {
  it("sin periodo elegido, la misma sección y profesor de dos periodos es una sola fila con los conteos sumados", async () => {
    await abrirP10();
    const { filas, total } = tablaDeSecciones();
    const fila413 = filas.filter((celdas) => celdas[0].textContent === "450002 · 413");
    // 2024-2 [1, 5, 6, 3] (9 de 15) y 2026-2 con tres PI (12 de 15): 21 de 30, con S = 87 y N = 30.
    expect(fila413).toHaveLength(1);
    expect(fila413[0].slice(1, 4).map((c) => c.textContent)).toEqual(["Profesor Inventado Cuatrocientos Trece", "21", "2,90"]);
    expect(fila413[0][4].textContent).toMatch(/^70,0 %/);
    expect(total.map((c) => c.textContent).slice(0, 3)).toEqual(["Total", "", "37"]);
  });
});

describe("US-183 · Una sección sin logrados se escribe «Sin dato»", () => {
  const PROFESOR = "Profesor Inventado Uno";
  const sinLogrados: RespuestaTablero = {
    carrera: { codigo: null, nombre: null },
    carreras: [{ codigo: "IND", nombre: "Industrial inventada" }],
    secciones: [seccion("2026-1", "99001001", "Curso Inventado", "414", [PROFESOR]), seccion("2025-2", "99001001", "Curso Inventado", "415", [PROFESOR])],
    filas: [fila(0, [0, 2, 2, 1], { nivelEsperado: null, meta: null }), fila(1, [0, 1, 2, 2])],
  };

  it("la celda de alumnos aprobados no escribe 0 cuando ninguna fila de la sección trae logrados", async () => {
    await abrir(<CompetenciasPorNivel />, sinLogrados, LIENZO);
    const { filas, total } = tablaDeSecciones();
    const celdas414 = filas.find((celdas) => celdas[0].textContent === "414")!.map((c) => c.textContent);
    expect(celdas414.slice(2, 4)).toEqual(["Sin dato", "2,80"]);
    expect(celdas414[4]).toMatch(/^Sin dato/);
    expect(filas.find((celdas) => celdas[0].textContent === "415")![2].textContent).toBe("4");
    expect(total[2].textContent).toBe("4");
  });

  it("el total dice «Sin dato» si ninguna sección visible trae logrados", async () => {
    const usuario = userEvent.setup();
    await abrir(<CompetenciasPorNivel />, sinLogrados, LIENZO);
    await usuario.click(mosaico("Periodo", "2026-1"));
    expect(tablaDeSecciones().total[2].textContent).toBe("Sin dato");
  });
});

describe("US-183 · Las barras de P10 se ordenan por su medida y no por el periodo", () => {
  // 2023-2 trae una sección aprobada (10 de 10) y 2022-2 ninguna aprobada con más alumnos aprobados (18 de 30) que 2023-2 y 2024-2.
  const conPeriodosAntiguos = conExtras(tableroAmbiental, [seccionDeAmbiental("2023-2", [0, 0, 5, 5]), seccionDeAmbiental("2022-2", [0, 12, 12, 6])]);

  it("Las barras de secciones ponen primero el periodo con más secciones aprobadas aunque sea más antiguo", async () => {
    const usuario = userEvent.setup();
    await abrir(<CompetenciasPorNivel />, conPeriodosAntiguos, LIENZO);
    await usuario.click(mosaico("Competencia", "G4"));
    // Aprobadas: 2026-2 con 2, 2023-2 con 1, y 2024-2 y 2022-2 con 0, que empatan y van del más reciente al más antiguo.
    expect(filasDeGrafico(visual("Secciones Aprobadas y Secciones No Aprobadas por Periodo"))).toEqual([
      ["2026-2", "2", "1"],
      ["2023-2", "1", "0"],
      ["2024-2", "0", "1"],
      ["2022-2", "0", "1"],
    ]);
  });

  it("la barra al 100 % ordena por alumnos aprobados, que no es el orden de las secciones aprobadas", async () => {
    const usuario = userEvent.setup();
    await abrir(<CompetenciasPorNivel />, conPeriodosAntiguos, LIENZO);
    await usuario.click(mosaico("Competencia", "G4"));
    expect(filasDeGrafico(visual("Alumnos Aprobados y Alumnos Desaprobados por Periodo"))).toEqual([
      ["2026-2", "24", "6"],
      ["2022-2", "18", "12"],
      ["2023-2", "10", "0"],
      ["2024-2", "9", "6"],
    ]);
  });
});

describe("US-183 · La franja de cifras provisionales en P10", () => {
  it("P10 muestra la franja sobre el lienzo, una sola vez y fuera de todo visual, cuando una fila es provisional", async () => {
    const { lienzo } = await abrirP10();
    const franja = screen.getByText(/^Cifras provisionales\./);
    expect(screen.getAllByText(/Cifras provisionales/)).toHaveLength(1);
    expect(lienzo).not.toContainElement(franja);
  });

  it("no la muestra si ninguna fila a la vista es provisional", async () => {
    const definitivo = { ...tableroAmbiental, filas: tableroAmbiental.filas.map((f) => ({ ...f, provisional: false })) };
    await abrir(<CompetenciasPorNivel />, definitivo, LIENZO);
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
  });
});
