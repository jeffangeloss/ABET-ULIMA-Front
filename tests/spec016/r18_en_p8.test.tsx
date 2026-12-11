// Escenarios @delegado_a_vitest de US-132 en specs/016-r18-y-doble-rol/aceptacion/r18_en_p8.feature del Back (T042), ajustados por la
// spec 022 (T355, FR-174). P8 ya no descarga el R-18 propuesto: su botón «Descargar el R-18 del curso (propuesta)» y su aviso pasaron
// a «Ver el R-18 del curso», que lleva a P12, y la descarga con su espera, su error y su nombre de archivo viven ahora en P12
// (tests/spec022/descarga.test.tsx). Lo que sigue prueba lo que queda de US-132 en P8: dónde está la entrada, cuándo no, y que no
// llama a la ruta 22. La ruta 28 es la simulada de siempre. Solo datos inventados.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { json, simularApi } from "../ayudas";
import { tableroAmbiental } from "../respuestas_tablero";

const BOTON = "Ver el R-18 del curso";

function simularP8() {
  return simularApi({ "GET /api/tablero": json(200, tableroAmbiental) });
}

async function abrirP8(alVerR18 = vi.fn()) {
  render(<ResumenCurso periodo="2026-2" asignaturaInicial="450002" alVerR18={alVerR18} />);
  return { alVerR18, boton: await screen.findByRole("button", { name: BOTON }) };
}

describe("US-132 · La entrada al R-18 desde P8", () => {
  it("La coordinación ve en P8 la entrada a P12 y no el botón del R-18 propuesto ni su aviso", async () => {
    simularP8();
    const { boton } = await abrirP8();
    expect(boton).toBeEnabled();
    expect(boton).toHaveTextContent(BOTON);
    expect(boton).not.toHaveAttribute("aria-describedby");
    // Es un botón secundario, no el principal.
    expect(boton.className).toContain("border-tinta");
    expect(boton.className).not.toContain("bg-institucional");
    expect(screen.queryByRole("button", { name: "Descargar el R-18 del curso (propuesta)" })).toBeNull();
    expect(screen.queryByText("Este formato es una propuesta y no es la plantilla oficial del R-18 de la carrera.")).toBeNull();
    expect(document.querySelector("[data-componente='estado-r18']")).toBeNull();
  });

  it("pulsar la entrada abre P12 del curso y no pide la ruta 22", async () => {
    const { falso } = simularP8();
    const { boton, alVerR18 } = await abrirP8();
    await userEvent.click(boton);
    expect(alVerR18).toHaveBeenCalledExactlyOnceWith("450002");
    expect(falso.mock.calls.map(([url]) => String(url))).toEqual(["/api/tablero"]);
  });

  it("sin periodo y sin curso elegido no hay entrada", async () => {
    const { falso } = simularP8();
    render(<ResumenCurso alVerR18={vi.fn()} />);
    await screen.findByRole("group", { name: "Tablero de Resumen Curso" });
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    expect(falso.mock.calls.map(([url]) => String(url)).filter((u) => u.includes("r18"))).toEqual([]);
  });

  it("mientras la ruta 28 no responde no hay entrada", async () => {
    simularP8();
    render(<ResumenCurso periodo="2026-2" asignaturaInicial="450002" alVerR18={vi.fn()} />);
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    await screen.findByRole("button", { name: BOTON });
  });

  it("la entrada no trae correos, códigos de estudiante ni la palabra undefined", async () => {
    simularP8();
    await abrirP8();
    const cuerpo = document.body.textContent ?? "";
    expect(cuerpo).not.toMatch(/@/);
    expect(cuerpo).not.toMatch(/undefined|NaN|null/);
    expect(within(document.body).queryByText(/\b\d{8}\b/)).toBeNull();
  });

  it("al elegir otro curso la entrada lleva al curso elegido y no al anterior", async () => {
    simularP8();
    const { boton, alVerR18 } = await abrirP8();
    // Elegir otro curso en el segmentador CURSO deja el botón de ese curso.
    await userEvent.click(within(document.querySelector('[data-segmentador="CURSO"]') as HTMLElement).getByRole("button", { name: /Sistemas Ambientales/ }));
    const otro = screen.getByRole("button", { name: BOTON });
    expect(otro).toBeEnabled();
    await userEvent.click(otro);
    expect(alVerR18).toHaveBeenCalledExactlyOnceWith("6511");
    expect(boton).toBeDefined();
  });
});
