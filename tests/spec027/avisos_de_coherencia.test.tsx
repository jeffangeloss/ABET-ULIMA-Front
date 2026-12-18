// Escenarios @delegado_a_vitest de US-374 en specs/027-trabajos-de-los-alumnos/aceptacion/avisos_de_coherencia.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados, con la 801 del curso 999201 de Industrial.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP14, asignar, codigo, datos801, DESCARGAR, descargar, observarGuardado, pdf, archivo } from "./comun";

observarGuardado();

const [c1, c2, c3, c4] = [1, 2, 3, 4].map(codigo);
const avisos = () => screen.queryAllByRole("status").map((s) => s.textContent ?? "");

describe("US-374 · Avisos de coherencia", () => {
  it("Una pieza por alumno con varios códigos avisa", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [{ archivo: pdf("informe.pdf"), codigos: [c1, c2, c3, c4], pieza: "Informe" }]);
    expect(screen.getByText("La pieza Informe va por alumno y este archivo tiene 4 alumnos.")).toBeInTheDocument();
  });

  it("Una pieza por grupo con un solo código se acepta", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [{ archivo: pdf("bitacora.pdf"), codigos: [c1], pieza: "Bitácora" }]);
    expect(avisos().filter((t) => t.includes("Bitácora"))).toEqual([]);
    expect(screen.queryByText(/La pieza Bitácora va por/)).toBeNull();
  });

  it("Un código en dos archivos de la misma pieza avisa", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [
      { archivo: pdf("uno.pdf"), codigos: [c3], pieza: "Informe" },
      { archivo: pdf("dos.pdf"), codigos: [c3], pieza: "Informe" },
    ]);
    expect(screen.getAllByText("99000003 está en dos archivos de la pieza Informe.")).toHaveLength(1);
  });

  it("Un tipo que la pieza no pide avisa", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [{ archivo: archivo("clase.mp4", "video inventado"), codigos: [c1], pieza: "Informe" }]);
    expect(screen.getByText("El curso no pide archivos .mp4 en la pieza Informe.")).toBeInTheDocument();
  });

  it("Integrantes distintos entre piezas avisan", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [
      { archivo: pdf("informe.pdf"), codigos: [c1, c2, c3], pieza: "Informe" },
      { archivo: pdf("bitacora.pdf"), codigos: [c1, c2, c4], pieza: "Bitácora" },
    ]);
    expect(screen.getByText("Los integrantes no coinciden con los del mismo grupo en la pieza Bitácora.")).toBeInTheDocument();
  });

  it("Ningún aviso impide descargar", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [
      { archivo: archivo("clase.mp4", "video inventado"), codigos: [c1, c2, c3], pieza: "Informe" },
      { archivo: pdf("segundo.pdf"), codigos: [c3], pieza: "Informe" },
      { archivo: pdf("bitacora.pdf"), codigos: [c1, c2, c4], pieza: "Bitácora" },
    ]);
    for (const texto of [
      "La pieza Informe va por alumno y este archivo tiene 3 alumnos.",
      "99000003 está en dos archivos de la pieza Informe.",
      "El curso no pide archivos .mp4 en la pieza Informe.",
      "Los integrantes no coinciden con los del mismo grupo en la pieza Bitácora.",
    ]) {
      expect(screen.getByText(texto)).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: DESCARGAR })).toBeEnabled();
    const { entradas } = await descargar(a);
    expect(entradas.some((e) => e.nombre === "indice.csv")).toBe(true);
    // AD-462: {1,2,3} y {1,2,4} comparten el menor código y el tamaño, y el primero va antes por sus códigos; el de un alumno lleva su código.
    expect(entradas.map((e) => e.nombre).filter((n) => /801_(G\d|\d{8})_/.test(n) && !n.includes("_Rubrica_")).sort()).toEqual([
      "801/801_99000003_Informe.pdf", "801/801_G1_Informe.mp4", "801/801_G2_Bitacora.pdf",
    ]);
  });
});
