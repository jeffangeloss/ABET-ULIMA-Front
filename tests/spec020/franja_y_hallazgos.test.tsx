// Spec 020, US-220 y US-227. Escenarios @delegado_a_vitest de franja_y_hallazgos.feature y de constancia_y_enlaces.feature (la Constancia) del
// Back. Cada «it» lleva el título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Avance } from "../../src/pantallas/Avance";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { HistoricoPorProfesor } from "../../src/pantallas/HistoricoPorProfesor";
import { CompetenciasPorNivel } from "../../src/pantallas/CompetenciasPorNivel";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { json, simularApi } from "../ayudas";
import type { Avance as RespuestaAvance } from "../../src/servicios/tipos";
import { constanciaConError, resultados410, usuarioCoordinacionCarrera, usuarioProfesor } from "../respuestas";
import { indicadores410 } from "../respuestas_mejora";
import { constancia412, indicadores412Meta } from "../respuestas_meta";
import { tableroAmbiental, tableroQuimica } from "../respuestas_tablero";
import { abrir as abrirTablero } from "../tablero/ayuda_pantallas";
import { comoVa, montarP4, vaAntes } from "../spec015/comun";

const constancia410 = { ...constanciaConError, carga_id: 7 };
const NO_USAR = /No usar como evidencia oficial/;
const BORRADOR = "Resultados provisionales. Las reglas de la carrera aún no están aprobadas.";
const INCOMPLETO =
  "Resultados provisionales. Las reglas de la carrera están aprobadas, pero no definen todos los parámetros que usan estos resultados.";
const FRANJA_P7 =
  "Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.";
/** P7 de la coordinación de Ambiental en 2026-2 con la 410 de 450002 publicada y su R-17 provisional listo. */
const AVANCE_450002: RespuestaAvance = {
  periodo: "2026-2",
  conteo: { secciones: 1, PUBLICADA: 1, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 },
  secciones: [
    {
      seccion_id: 1,
      asignatura: { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" },
      numero: "410",
      etapa: "PUBLICADA",
      carga_id: 7,
      r17: { listo: true, motivo: null, provisional: true },
    },
  ],
};

describe("US-220 · La franja y los hallazgos hablan de las reglas de la carrera", () => {
  it.each([
    { pantalla: "«Resultado de la carga» de esa carga" },
    { pantalla: "«Mis logros por Student Outcome (SO)»" },
  ])("Con las reglas en borrador, la franja de P4 y la de P6 no traen el código del conjunto ($pantalla)", async ({ pantalla }) => {
    let franja: HTMLElement;
    if (pantalla.startsWith("«Resultado")) {
      montarP4(constancia410, indicadores410);
      const seccion = within(await comoVa());
      franja = seccion.getByText(/^Resultados provisionales\./);
      expect(vaAntes(seccion.getByRole("table"), franja)).toBe(true);
      expect(vaAntes(franja, seccion.getByText(/^Verde:/))).toBe(true);
      expect(franja).not.toHaveClass("border-aviso-borde");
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
    const seccion = within(await comoVa());
    const franja = seccion.getByText(/^Resultados provisionales\./);
    expect(vaAntes(seccion.getByRole("table"), franja)).toBe(true);
    expect(vaAntes(franja, seccion.getByText(/^Verde:/))).toBe(true);
    expect(franja).not.toHaveClass("border-aviso-borde");
    expect(franja.textContent).toBe(INCOMPLETO);
    expect(franja.textContent).not.toMatch(/R-PRUEBA-INCOMPLETO|conjunto/);
    expect(franja.textContent).not.toMatch(NO_USAR);
  });

  it("La franja de P7 no cambia", async () => {
    simularApi({ "GET /api/avance?periodo=2026-2": json(200, AVANCE_450002) });
    render(<Avance usuario={usuarioCoordinacionCarrera} periodo="2026-2" alVerCarga={vi.fn()} />);
    const curso = within(await screen.findByRole("region", { name: "450002 Principios de Ingeniería Sostenible" }));
    const franja = curso.getByText(/^Estos R-17 son provisionales\./);
    expect(franja.textContent).toBe(FRANJA_P7);
    expect(franja.closest("[data-componente='aviso']")).not.toBeNull();
    // La franja de P4 y P6 de la 020 no reemplaza a la de P7.
    expect(curso.queryByText(/^Resultados provisionales\./)).toBeNull();
  });

  it.each([
    { pantalla: "Resumen del curso" },
    { pantalla: "Histórico por profesor" },
    { pantalla: "Competencias por nivel del curso en el plan" },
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
