// antes_de_declarar.feature de la spec 025 (US-332, FR-295), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { borradorClasificado } from "../spec022/analisis_comun";
import { abrirP12DelCurso, abrirP4, analisisDe, coordinacionCurso, cursoCon, direccionAmb, esperarTitulo, listaLa, lineaDelPaso, profesor999002, publicada } from "./comun";

const ANTES_R17 = "Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.";
const ANTES_R18 = "Al declarar, el R-18 queda listo para descargar. Si después cambia un texto, declare de nuevo.";
const TRES_LISTAS = [listaLa("901"), listaLa("902"), listaLa("903")];
const antesDelBoton = (linea: HTMLElement, boton: HTMLElement) => (linea.compareDocumentPosition(boton) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

const p4Completa = () =>
  abrirP4({ usuario: profesor999002, seccion: "999002/901", secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"]) } });

describe("US-332 · Lo que pasa al declarar, antes de declarar", () => {
  it("P4 explica qué pasa al declarar el R-17", async () => {
    p4Completa();
    const boton = await screen.findByRole("button", { name: "Guardar declaración" });
    expect(screen.getByText(ANTES_R17)).toBeInTheDocument();
    expect(boton).toHaveAccessibleDescription(ANTES_R17);
    // Lo que no debe pasar: la línea del R-18 en P4, o la línea repetida.
    expect(screen.queryByText(ANTES_R18)).toBeNull();
    expect(screen.getAllByText(ANTES_R17)).toHaveLength(1);
  });

  it("P12 explica qué pasa al declarar el R-18", async () => {
    abrirP12DelCurso({ usuario: coordinacionCurso(), cursos: { "999001": cursoCon(TRES_LISTAS, { borrador: borradorClasificado(3, "Causa inventada.", "Acción inventada.") }) } });
    const boton = await screen.findByRole("button", { name: "Guardar declaración" });
    expect(screen.getByText(ANTES_R18)).toBeInTheDocument();
    expect(boton).toHaveAccessibleDescription(ANTES_R18);
    expect(screen.queryByText(ANTES_R17)).toBeNull();
  });

  it("La línea va antes del botón en el orden de lectura", async () => {
    p4Completa();
    const boton = await screen.findByRole("button", { name: "Guardar declaración" });
    expect(antesDelBoton(screen.getByText(ANTES_R17), boton)).toBe(true);
    // Lo que no debe pasar: que el botón vaya antes que la línea.
    expect(antesDelBoton(boton, screen.getByText(ANTES_R17))).toBe(false);
  });

  it("La coordinación de la carrera no ve la línea de declarar", async () => {
    abrirP12DelCurso({ usuario: direccionAmb, cursos: { "999001": cursoCon(TRES_LISTAS, { puede_editar: false }) } });
    await esperarTitulo("R-18 del curso");
    await waitFor(() => expect(lineaDelPaso()).not.toBeNull());
    expect(await screen.findByRole("heading", { level: 2, name: "Análisis por indicador" })).toBeInTheDocument();
    expect(screen.queryByText(/^Al declarar, el R-18 queda listo para descargar\./)).toBeNull();
    expect(screen.queryByRole("button", { name: "Guardar declaración" })).toBeNull();
  });
});
