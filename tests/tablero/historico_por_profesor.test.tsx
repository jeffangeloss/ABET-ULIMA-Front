// Spec 011, enmienda del 2026-12-09. P9 replica «Histórico por Profesor» del tablero: US-182, US-184, US-185 y US-186.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HistoricoPorProfesor } from "../../src/pantallas/HistoricoPorProfesor";
import { fila, PROFESOR_TRES, PROFESOR_UNO, PROFESOR_VARIAS, seccion, tableroAmbiental, tableroConVarias, tableroQuimica } from "../respuestas_tablero";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import { abrir, filasDeGrafico, mosaico, mosaicos, segmentador, visual } from "./ayuda_pantallas";

const LIENZO = /Tablero de Histórico por Profesor/;
const AREA = "Promedio de CALIFICACIÓN por Periodo";
const LINEAS = "Alumnos Aprobados y Alumnos Desaprobados por Periodo";

describe("US-182 · P9 replica «Histórico por Profesor»", () => {
  it("El área del promedio y las líneas de aprobados recorren los periodos", async () => {
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    const area = visual(AREA);
    expect(within(area).getByText("por Periodo")).toBeInTheDocument();
    expect(filasDeGrafico(area)).toEqual([
      ["2026-1", "3,07"],
      ["2025-2", "2,75"],
      ["2025-1", "2,70"],
    ]);
    expect(filasDeGrafico(visual(LINEAS))).toEqual([
      ["2026-1", "12", "3"],
      ["2025-2", "8", "4"],
      ["2025-1", "6", "4"],
    ]);
    expect(area.querySelector("polygon")).not.toBeNull();
    expect(area.querySelectorAll("circle[data-periodo]")).toHaveLength(3);
  });

  it("El área ordena los periodos por promedio y las líneas por alumnos aprobados, de mayor a menor", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    // Con el profesor 701 el orden por medida (2026-1, 2025-1, 2025-2) no es el cronológico descendente (2026-1, 2025-2, 2025-1).
    await usuario.click(mosaico("PROFESOR", PROFESOR_UNO));
    expect(filasDeGrafico(visual(AREA))).toEqual([
      ["2026-1", "3,40"],
      ["2025-1", "3,20"],
      ["2025-2", "3,00"],
    ]);
    expect(filasDeGrafico(visual(LINEAS))).toEqual([
      ["2026-1", "5", "0"],
      ["2025-1", "4", "1"],
      ["2025-2", "3", "1"],
    ]);
  });

  it("Elegir un profesor deja solo sus secciones en los dos gráficos", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    await usuario.click(mosaico("PROFESOR", PROFESOR_TRES));
    expect(mosaico("PROFESOR", PROFESOR_TRES)).toHaveAttribute("aria-pressed", "true");
    expect(filasDeGrafico(visual(AREA))).toEqual([["2026-1", "2,60"]]);
    expect(filasDeGrafico(visual(LINEAS))).toEqual([["2026-1", "3", "2"]]);
  });

  it("con un solo periodo dibuja solo los marcadores, sin línea ni área", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    await usuario.click(mosaico("PROFESOR", PROFESOR_TRES));
    const area = visual(AREA);
    expect(area.querySelectorAll("circle[data-periodo]")).toHaveLength(1);
    expect(area.querySelector("polygon")).toBeNull();
    expect(area.querySelector("polyline")).toBeNull();
  });

  it("P9 muestra solo los segmentadores y los dos gráficos del tablero", async () => {
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    expect([...document.querySelectorAll("[data-segmentador]")].map((e) => e.getAttribute("data-segmentador"))).toEqual([
      "AÑO, CICLO",
      "CURSO",
      "PI",
      "PROFESOR",
      "Competencia",
      "Nivel",
    ]);
    expect(screen.getAllByRole("figure").map((f) => f.getAttribute("data-visual"))).toEqual(["area", "lineas"]);
    expect(screen.queryByRole("table", { name: "Secciones" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Secciones" })).toBeNull();
  });

  it("con el curso de P7 empieza con CURSO elegido y sin ningún periodo elegido", async () => {
    await abrir(<HistoricoPorProfesor asignaturaInicial="5643" />, tableroQuimica, LIENZO);
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "true");
    const grupo = within(segmentador("AÑO, CICLO"));
    for (const periodo of ["2025-1", "2025-2", "2026-1"]) expect(grupo.getByRole("checkbox", { name: periodo })).toHaveAttribute("aria-checked", "false");
    expect(filasDeGrafico(visual(AREA))).toHaveLength(3);
  });
});

describe("US-184 · P9, lo elegido que deja de encajar", () => {
  it("Lo elegido que deja de encajar sigue visible y deja los visuales sin datos", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroConVarias, LIENZO);
    // El estado se alcanza por la interfaz: marcar 2025-1 y 2026-1, elegir Varias (que dicta solo en 2026-1) y desmarcar 2026-1.
    const periodos = within(segmentador("AÑO, CICLO"));
    await usuario.click(periodos.getByRole("checkbox", { name: "2025-1" }));
    await usuario.click(periodos.getByRole("checkbox", { name: "2026-1" }));
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    expect(periodos.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    await usuario.click(periodos.getByRole("checkbox", { name: "2026-1" }));
    expect(periodos.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "false");
    expect(periodos.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    expect(mosaico("PROFESOR", PROFESOR_VARIAS)).toHaveAttribute("aria-pressed", "true");
    expect(mosaicos("PROFESOR")).toContain(PROFESOR_VARIAS);
    const sinDatos = screen.getAllByText("No hay datos para lo elegido.");
    expect(sinDatos).toHaveLength(2);
    expect(within(visual(AREA)).getByText("No hay datos para lo elegido.")).toBeInTheDocument();
    expect(within(visual(LINEAS)).getByText("No hay datos para lo elegido.")).toBeInTheDocument();
  });

  it("elegir a «Varias» deja a «AÑO, CICLO» solo con el periodo donde dicta, que es lo que dejan los demás", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroConVarias, LIENZO);
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    const grupo = within(segmentador("AÑO, CICLO"));
    expect(grupo.queryByRole("checkbox", { name: "2025-1" })).toBeNull();
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toBeInTheDocument();
  });
});

describe("US-185 · Segmentador jerárquico de año y ciclo", () => {
  it("Marcar un año elige sus ciclos y desmarcar un ciclo deja el otro", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    const grupo = within(segmentador("AÑO, CICLO"));
    await usuario.click(grupo.getByRole("checkbox", { name: "2025" }));
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025-2" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "false");
    await usuario.click(grupo.getByRole("checkbox", { name: "2025-2" }));
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025-2" })).toHaveAttribute("aria-checked", "false");
    expect(grupo.getByRole("checkbox", { name: "2025" })).toHaveAttribute("aria-checked", "mixed");
    expect(filasDeGrafico(visual(AREA))).toEqual([["2025-1", "2,70"]]);
  });

  it("el chevron cierra y abre los ciclos de un año, y todos nacen abiertos", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    const grupo = within(segmentador("AÑO, CICLO"));
    const chevron = grupo.getByRole("button", { name: "Ciclos de 2025" });
    expect(chevron).toHaveAttribute("aria-expanded", "true");
    await usuario.click(chevron);
    expect(chevron).toHaveAttribute("aria-expanded", "false");
    expect(grupo.queryByRole("checkbox", { name: "2025-1" })).toBeNull();
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toBeInTheDocument();
  });
});

describe("US-186 · Segmentador de texto de competencia en P9", () => {
  it("El texto filtra por la competencia que contiene lo escrito", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroAmbiental, LIENZO);
    const campo = screen.getByRole("textbox", { name: "Texto de Competencia" });
    expect(campo).toHaveAttribute("placeholder", "Escriba la competencia");
    const estado = () => within(segmentador("Competencia")).getByRole("status");
    expect(estado()).toHaveTextContent("8 filas");

    await usuario.type(campo, "g3{Enter}");
    expect(estado()).toHaveTextContent("1 fila");
    expect(estado()).not.toHaveTextContent("1 filas");
    expect(filasDeGrafico(visual(AREA))).toEqual([["2026-2", "2,40"]]);

    await usuario.clear(campo);
    await usuario.type(campo, "{Enter}");
    expect(estado()).toHaveTextContent("8 filas");
  });

  it("también se aplica con la flecha, sin distinguir mayúsculas, y nada cambia mientras no se aplica", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor />, tableroAmbiental, LIENZO);
    await usuario.type(screen.getByRole("textbox", { name: "Texto de Competencia" }), "G4");
    expect(within(segmentador("Competencia")).getByRole("status")).toHaveTextContent("8 filas");
    await usuario.click(screen.getByRole("button", { name: "Aplicar el texto de Competencia" }));
    expect(within(segmentador("Competencia")).getByRole("status")).toHaveTextContent("7 filas");
  });
});

describe("US-182 · Un periodo sin logrados no dibuja puntos en 0", () => {
  it("las líneas de aprobados omiten el periodo sin logrados y lo dicen «Sin dato»", async () => {
    const datos: RespuestaTablero = {
      carrera: { codigo: null, nombre: null },
      carreras: [{ codigo: "IND", nombre: "Industrial inventada" }],
      secciones: [seccion("2026-1", "99001001", "Curso Inventado", "414", ["Profesor Inventado Uno"]), seccion("2025-2", "99001001", "Curso Inventado", "415", ["Profesor Inventado Uno"])],
      filas: [fila(0, [0, 2, 2, 1], { nivelEsperado: null, meta: null }), fila(1, [0, 1, 2, 2])],
    };
    await abrir(<HistoricoPorProfesor />, datos, LIENZO);
    expect(filasDeGrafico(visual(LINEAS))).toEqual([
      ["2025-2", "4", "1"],
      ["2026-1", "Sin dato", "Sin dato"],
    ]);
    // Un punto por periodo con dato y ninguno del periodo sin dato.
    expect(visual(LINEAS).querySelectorAll("circle[data-periodo]")).toHaveLength(2);
  });
});

describe("US-182 · La franja de cifras provisionales en P9", () => {
  it("P9 muestra la franja sobre el lienzo, una sola vez y fuera de todo visual, cuando una fila es provisional", async () => {
    const { lienzo } = await abrir(<HistoricoPorProfesor />, tableroQuimica, LIENZO);
    const franja = screen.getByText(/^Cifras provisionales\./);
    expect(screen.getAllByText(/Cifras provisionales/)).toHaveLength(1);
    expect(lienzo).not.toContainElement(franja);
    expect(franja.compareDocumentPosition(lienzo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("no la muestra si ninguna fila a la vista es provisional", async () => {
    const definitivo = { ...tableroQuimica, filas: tableroQuimica.filas.map((f) => ({ ...f, provisional: false })) };
    await abrir(<HistoricoPorProfesor />, definitivo, LIENZO);
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
  });

  it("la barra sobre el lienzo existe siempre, con o sin franja, para que el lienzo no se mueva", async () => {
    const usuario = userEvent.setup();
    const parcial = { ...tableroQuimica, filas: tableroQuimica.filas.map((f, i) => ({ ...f, provisional: i === 0 })) };
    const { lienzo } = await abrir(<HistoricoPorProfesor />, parcial, LIENZO);
    const barra = document.querySelector('[data-componente="barra-del-lienzo"]');
    expect(barra).not.toBeNull();
    expect(screen.queryByText(/Cifras provisionales/)).not.toBeNull();
    // Solo la fila 0 (la 701 de 2025-1) es provisional: sin ella a la vista la franja se va y la barra sigue en el mismo lugar.
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2026-1" }));
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toBe(barra);
    expect(barra!.nextElementSibling).toBe(lienzo.parentElement);
  });
});
