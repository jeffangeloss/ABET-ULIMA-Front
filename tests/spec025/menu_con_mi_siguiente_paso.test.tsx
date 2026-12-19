// menu_con_mi_siguiente_paso.feature de la spec 025 (US-327), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Usuario } from "../../src/servicios/tipos";
import { abrir, coordinacionCurso, direccionAmb, entradaDelMenu, esperarP13, profesor901, sinExport } from "./comun";

const menu = () => within(screen.getByRole("navigation", { name: "Menú principal" }));
/** El rótulo visible de la entrada, sin el número del conteo ni el texto para el lector. */
const visibles = () =>
  menu()
    .getAllByRole("button")
    .map((b) => (b.querySelector("[data-rotulo]")?.textContent ?? b.textContent ?? "").trim());

const DE_HOY_PROFESOR = ["Mis secciones", "Cargas", "Ver mis logros por SO", "Resumen de mis secciones", "Histórico de mis secciones"];
const DE_HOY_CURSO = ["Secciones del curso", "Cargas", "Ver los logros por SO del curso", "Avance del registro del curso", "Resumen del curso", "Histórico por profesor"];
const DE_HOY_CARRERA = [
  "Secciones de la carrera",
  "Cargas",
  "Ver los logros por SO de la carrera",
  "Avance del registro",
  "Resumen de la carrera",
  "Histórico por curso",
  "Competencias por nivel del curso en el plan",
];
const directorDoble: Usuario = {
  correo: "director.doble@example.invalid",
  rol: "COORDINADOR",
  alcance: { tipo: "CARRERA", carreras: ["AMB"], asignaturas: ["999001"] },
  dicta_en_periodo_vigente: true,
  coordina_en_periodo_vigente: ["999001"],
};

describe("«Mi siguiente paso» en el menú, sin quitar ninguna entrada", () => {
  it("El menú del profesor empieza con «Mi siguiente paso»", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901")] });
    await esperarP13();
    expect(visibles()).toEqual(["Mi siguiente paso", ...DE_HOY_PROFESOR]);
  });

  it.each([
    { perfil: "profesor.901", usuario: profesor901, deHoy: DE_HOY_PROFESOR, conEntrada: true },
    { perfil: "coordinacion.curso que dicta la 999001/902", usuario: coordinacionCurso(), deHoy: DE_HOY_CURSO, conEntrada: true },
    { perfil: "coordinacion.curso sin secciones propias", usuario: coordinacionCurso(["999001"], false), deHoy: DE_HOY_CURSO, conEntrada: true },
    { perfil: "direccion.amb", usuario: direccionAmb, deHoy: DE_HOY_CARRERA, conEntrada: true },
    { perfil: "una cuenta COORDINADOR que dicta, coordina 999001 y tiene la carrera AMB", usuario: directorDoble, deHoy: DE_HOY_CARRERA, conEntrada: true },
  ])("Cada perfil conserva sus entradas de hoy en el mismo orden", async ({ usuario, deHoy, conEntrada }) => {
    abrir({ usuario, secciones: [] });
    await screen.findByRole("heading", { level: 1, name: conEntrada ? "Mi siguiente paso" : /Avance del registro/ });
    expect(visibles().filter((r) => r !== "Mi siguiente paso")).toEqual(deHoy);
    expect(visibles().includes("Mi siguiente paso")).toBe(conEntrada);
  });

  it("La entrada se marca como la página actual en P13", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901")] });
    await esperarP13();
    expect(entradaDelMenu()).toHaveAttribute("aria-current", "page");
    expect(menu().getAllByRole("button", { current: "page" })).toEqual([entradaDelMenu()]);
  });

  // Cambio del 2026-12-19 (J-201, entrega 2, y AD-491). El menú suma «Mi siguiente paso» para toda cuenta COORDINADOR.
  it("La coordinación que no dicta ve la entrada desde la entrega 2", async () => {
    abrir({ usuario: direccionAmb });
    await esperarP13();
    expect(visibles()).toEqual(["Mi siguiente paso", ...DE_HOY_CARRERA]);
    expect(entradaDelMenu()).toHaveAttribute("aria-current", "page");
    // «Avance del registro» sigue en su lugar de hoy y sin la marca de página actual.
    expect(menu().getByRole("button", { name: "Avance del registro" })).not.toHaveAttribute("aria-current");
  });
});
