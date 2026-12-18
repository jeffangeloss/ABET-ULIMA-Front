// Spec 011, AD-243. Los segmentadores se usan con teclado y con lector de pantalla: Ctrl, Cmd o Mayús con Enter o Espacio suman o
// quitan un valor, una instrucción y un aviso de estado lo dicen, y si se quita el botón que tiene el foco, el foco no cae al documento.
import { render, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HistoricoPorProfesor, TableroHistorico } from "../../src/pantallas/HistoricoPorProfesor";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { estadoInicial } from "../../src/servicios/segmentadores";
import { PROFESOR_UNO, PROFESOR_VARIAS, tableroConVarias, tableroQuimica } from "../respuestas_tablero";
import { abrir, mosaico, mosaicos, segmentador } from "./ayuda_pantallas";

const LIENZO_P8 = /Tablero de Resumen Curso/;
const LIENZO_P9 = /Tablero de Histórico por Profesor/;
const abrirP8 = () => abrir(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" />, tableroQuimica, LIENZO_P8);
const estado = (grupo: string) => within(segmentador(grupo)).getByRole("status");
const elegidos = (grupo: string) => within(segmentador(grupo)).getAllByRole("button").filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent);

describe("US-184 · Los segmentadores con teclado y lector de pantalla", () => {
  it("Mayús, Ctrl o Cmd con Enter suman o quitan un valor sin soltar los demás", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    mosaico("SECCIÓN", "701").focus();
    await usuario.keyboard("{Enter}");
    expect(elegidos("SECCIÓN")).toEqual(["701"]);
    mosaico("SECCIÓN", "702").focus();
    await usuario.keyboard("{Shift>}{Enter}{/Shift}");
    expect(elegidos("SECCIÓN")).toEqual(["701", "702"]);
    mosaico("SECCIÓN", "703").focus();
    await usuario.keyboard("{Control>}{Enter}{/Control}");
    expect(elegidos("SECCIÓN")).toEqual(["701", "702", "703"]);
    mosaico("SECCIÓN", "701").focus();
    await usuario.keyboard("{Meta>}{Enter}{/Meta}");
    expect(elegidos("SECCIÓN")).toEqual(["702", "703"]);
  });

  it("Mayús con Espacio también suma, y un Espacio solo elige ese valor", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    mosaico("SECCIÓN", "701").focus();
    await usuario.keyboard(" ");
    mosaico("SECCIÓN", "702").focus();
    await usuario.keyboard("{Shift>} {/Shift}");
    expect(elegidos("SECCIÓN")).toEqual(["701", "702"]);
    mosaico("SECCIÓN", "703").focus();
    await usuario.keyboard(" ");
    expect(elegidos("SECCIÓN")).toEqual(["703"]);
  });

  it("la lista de CURSO también suma con Mayús y Enter", async () => {
    const usuario = userEvent.setup();
    await abrir(<ResumenCurso periodo="2026-1" />, tableroQuimica, LIENZO_P8);
    mosaico("CURSO", "Química General").focus();
    await usuario.keyboard("{Shift>}{Enter}{/Shift}");
    expect(elegidos("CURSO")).toEqual(["Química General"]);
    await usuario.keyboard("{Shift>}{Enter}{/Shift}");
    expect(elegidos("CURSO")).toEqual([]);
  });

  it("cada segmentador trae su instrucción en aria-describedby y un aviso de estado con cuántos valores quedan elegidos", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    const boton = mosaico("SECCIÓN", "701");
    const instruccion = document.getElementById(boton.getAttribute("aria-describedby") ?? "");
    expect(instruccion).not.toBeNull();
    expect(instruccion!.textContent).toMatch(/Ctrl o Cmd con clic, o Mayús con Enter o Espacio, suma o quita un valor/);
    expect(instruccion!.className).toMatch(/sr-only/);
    expect(estado("SECCIÓN")).toHaveTextContent("Ningún valor elegido: se muestran todos.");
    await usuario.click(boton);
    expect(estado("SECCIÓN")).toHaveTextContent("1 valor elegido.");
    await usuario.keyboard("{Shift>}");
    mosaico("SECCIÓN", "702").focus();
    await usuario.keyboard("{Enter}{/Shift}");
    expect(estado("SECCIÓN")).toHaveTextContent("2 valores elegidos.");
  });
});

// Cambio del 2026-12-18 (spec 026, T795, tabla «Qué ve cada cuenta»): el mosaico PROFESOR de P9 es de la coordinación del curso y de la carrera con un curso
// elegido; las pruebas de foco abren P9 con la vista CURSO, que lo ofrece de entrada.
describe("US-184 · El foco no cae al documento cuando el valor elegido desaparece", () => {
  /** Varias y solo 2025-1: la opción de Varias y la de 2025-1 existen solo porque están elegidas. */
  async function conVariasYSoloEl2025(usuario: ReturnType<typeof userEvent.setup>) {
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroConVarias, LIENZO_P9);
    const periodos = within(segmentador("AÑO, CICLO"));
    await usuario.click(periodos.getByRole("checkbox", { name: "2025-1" }));
    await usuario.click(periodos.getByRole("checkbox", { name: "2026-1" }));
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    await usuario.click(periodos.getByRole("checkbox", { name: "2026-1" }));
  }

  it("al desmarcar con Espacio un profesor que ya no encaja, el foco pasa al mosaico vecino", async () => {
    const usuario = userEvent.setup();
    await conVariasYSoloEl2025(usuario);
    expect(mosaico("PROFESOR", PROFESOR_VARIAS)).toHaveAttribute("aria-pressed", "true");
    mosaico("PROFESOR", PROFESOR_VARIAS).focus();
    await usuario.keyboard(" ");
    expect(within(segmentador("PROFESOR")).queryByRole("button", { name: PROFESOR_VARIAS })).toBeNull();
    expect(document.activeElement).toBe(mosaico("PROFESOR", PROFESOR_UNO));
  });

  it("con un clic y Ctrl sobre ese mosaico el foco también queda en el segmentador", async () => {
    const usuario = userEvent.setup();
    await conVariasYSoloEl2025(usuario);
    await usuario.keyboard("{Control>}");
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    await usuario.keyboard("{/Control}");
    expect(document.activeElement).not.toBe(document.body);
    expect(segmentador("PROFESOR").contains(document.activeElement)).toBe(true);
  });

  // Cambio del 2026-12-18 (spec 026, T795 y T802): sin ningún profesor que ofrecer, el modelo quita la caja PROFESOR del riel (tabla «Qué ve cada cuenta»), así
  // que el foco ya no pasa al grupo de ese segmentador, que no existe, sino al riel. Lo que no debe pasar: que caiga al documento.
  it("si desaparece el único mosaico del segmentador, la caja sale del riel y el foco pasa al riel", async () => {
    const usuario = userEvent.setup();
    render(<TableroHistorico vista="CURSO" datos={tableroConVarias} estadoInicial={estadoInicial({ profesor: [PROFESOR_VARIAS], periodo: ["2027-1"] })} />);
    expect(mosaicos("PROFESOR")).toEqual([PROFESOR_VARIAS]);
    mosaico("PROFESOR", PROFESOR_VARIAS).focus();
    await usuario.keyboard(" ");
    expect(document.querySelector('[data-segmentador="PROFESOR"]')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(document.querySelector('[data-componente="riel"]'));
  });

  it("al desmarcar el único ciclo de un año que ya no tiene datos, el foco pasa al año o ciclo vecino", async () => {
    const usuario = userEvent.setup();
    await conVariasYSoloEl2025(usuario);
    const periodos = within(segmentador("AÑO, CICLO"));
    expect(periodos.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    periodos.getByRole("checkbox", { name: "2025-1" }).focus();
    await usuario.keyboard(" ");
    expect(periodos.queryByRole("checkbox", { name: "2025-1" })).toBeNull();
    expect(periodos.queryByRole("checkbox", { name: "2025" })).toBeNull();
    expect(document.activeElement).toBe(periodos.getByRole("checkbox", { name: "2026" }));
  });
});
