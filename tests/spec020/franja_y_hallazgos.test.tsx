// Spec 020, US-220 y US-227. Escenarios @delegado_a_vitest de franja_y_hallazgos.feature y de constancia_y_enlaces.feature (la Constancia) del
// Back. Cada «it» lleva el título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { HistoricoPorProfesor } from "../../src/pantallas/HistoricoPorProfesor";
import { CompetenciasPorNivel } from "../../src/pantallas/CompetenciasPorNivel";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { json, simularApi } from "../ayudas";
import { constanciaConError, resultados410, usuarioProfesor } from "../respuestas";
import { indicadores410 } from "../respuestas_mejora";
import { constancia412, indicadores412Meta } from "../respuestas_meta";
import { tableroAmbiental, tableroQuimica } from "../respuestas_tablero";
import { abrir as abrirTablero } from "../tablero/ayuda_pantallas";
import { comoVa, montarP4 } from "../spec015/comun";

const constancia410 = { ...constanciaConError, carga_id: 7 };
const NO_USAR = /No usar como evidencia oficial/;
const BORRADOR = "Resultados provisionales. Las reglas de la carrera aún no están aprobadas.";
const INCOMPLETO =
  "Resultados provisionales. Las reglas de la carrera están aprobadas, pero no definen todos los parámetros que usan estos resultados.";

describe("US-220 · La franja y los hallazgos hablan de las reglas de la carrera", () => {
  it.each([
    { pantalla: "«Resultado de la carga» de esa carga" },
    { pantalla: "«Mis logros por Student Outcome (SO)»" },
  ])("Con las reglas en borrador, la franja de P4 y la de P6 no traen el código del conjunto ($pantalla)", async ({ pantalla }) => {
    let franja: HTMLElement;
    if (pantalla.startsWith("«Resultado")) {
      montarP4(constancia410, indicadores410);
      franja = within(await comoVa()).getByText(/^Resultados provisionales\./);
    } else {
      simularApi({ "GET /api/resultados": json(200, resultados410) });
      render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
      franja = within(await screen.findByRole("region", { name: "Secciones" })).getByText(/^Resultados provisionales\./);
    }
    expect(franja).toHaveTextContent(BORRADOR);
    expect(franja.textContent).toBe(BORRADOR);
    expect(franja.textContent).not.toMatch(/R-2026-BORRADOR|conjunto/);
    expect(franja.textContent).not.toMatch(NO_USAR);
  });

  it("Con las reglas aprobadas e incompletas, la franja lo dice sin el código del conjunto", async () => {
    montarP4(constancia410, { ...indicadores410, provisional: true, conjunto_reglas: "R-PRUEBA-INCOMPLETO", conjunto_reglas_estado: "APROBADO" });
    const franja = within(await comoVa()).getByText(/^Resultados provisionales\./);
    expect(franja.textContent).toBe(INCOMPLETO);
    expect(franja.textContent).not.toMatch(/R-PRUEBA-INCOMPLETO|conjunto/);
    expect(franja.textContent).not.toMatch(NO_USAR);
  });

  it.each([
    { pantalla: "Resumen del curso" },
    { pantalla: "Histórico por profesor" },
    { pantalla: "Competencias por nivel" },
  ])("La franja del tablero dice lo mismo sin la orden de no usar ($pantalla)", async ({ pantalla }) => {
    const [elemento, respuesta, lienzo] =
      pantalla === "Resumen del curso"
        ? [<ResumenCurso key="p8" periodo="2026-1" asignaturaInicial="5643" />, tableroQuimica, /Tablero de Resumen Curso/]
        : pantalla === "Histórico por profesor"
          ? [<HistoricoPorProfesor key="p9" />, tableroQuimica, /Tablero de Histórico por Profesor/]
          : [<CompetenciasPorNivel key="p10" />, tableroAmbiental, /Tablero de Resumen Competencias - Nivel/];
    await abrirTablero(elemento as React.ReactElement, respuesta as typeof tableroQuimica, lienzo as RegExp);
    const franja = screen.getByText(/^Cifras provisionales\./);
    expect(franja.textContent).toBe(
      "Cifras provisionales. Las reglas de la carrera aún no están aprobadas o no definen todos los parámetros que usan estas cifras.",
    );
    expect(franja.textContent).not.toMatch(NO_USAR);
  });
});

describe("US-227 · La Constancia y el R-17 dicen de dónde salen sus datos sin jerga técnica", () => {
  it("La Constancia de P4 dice la huella del archivo y el conjunto provisional en minúsculas", async () => {
    montarP4({ ...constancia412, provisional: true, conjunto_reglas: "R-2026-BORRADOR", conjunto_reglas_estado: "BORRADOR" }, indicadores412Meta);
    await comoVa();
    const constancia = screen.getByRole("region", { name: "Constancia" });
    const terminos = within(constancia).getAllByRole("term").map((t) => t.textContent);
    expect(terminos).toContain("Huella del archivo (SHA-256)");
    expect(terminos).not.toContain("Huella SHA-256");
    const dd = (rotulo: string) => within(constancia).getAllByRole("term").find((t) => t.textContent === rotulo)!.nextElementSibling;
    expect(dd("Conjunto de reglas")).toHaveTextContent(/^R-2026-BORRADOR \(provisional\)$/);
    expect(constancia).not.toHaveTextContent("(PROVISIONAL)");
  });
});
