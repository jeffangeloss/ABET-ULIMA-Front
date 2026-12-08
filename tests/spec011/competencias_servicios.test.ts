import { describe, expect, it } from "vitest";
import { seccionesDeLaCelda } from "../../src/servicios/evolucion";
import { mediciones, medicionesEnElNivel, seccionesEnLaMeta, seccionesSinCarga } from "../../src/servicios/formato";
import { puedeVerCompetencias, ROTULO_COMPETENCIAS } from "../../src/servicios/rotulos";
import { usuarioCoordinacionCarrera, usuarioCoordinacionCurso, usuarioDocente701 } from "../respuestas";
import { asignaturaDeCelda, g4Refuerzo, seccionDeCelda, seccionSinCargaDeCelda } from "../respuestas_competencias";

// US-103 de la spec 011 (FR-011 y AD-109). Las ayudas puras de P10: la unidad «mediciones», las frases de sección que comparten
// P8, P9 y P10, la tabla única de secciones de una celda y quién ve la pantalla. Ninguna recalcula una cifra (BR-RESULTADOS-11).

describe("US-103 · mediciones, seccionesEnLaMeta y seccionesSinCarga", () => {
  it("mediciones usa el singular con uno y el plural con cero y con varios, y nunca dice «alumnos»", () => {
    expect(mediciones(1)).toBe("1 medición");
    expect(mediciones(0)).toBe("0 mediciones");
    expect(mediciones(15)).toBe("15 mediciones");
  });

  it("seccionesEnLaMeta dice cuántas de las publicadas están en la meta, con el plural de P8", () => {
    expect(seccionesEnLaMeta(1, 1)).toBe("1 de 1 sección publicada en la meta");
    expect(seccionesEnLaMeta(2, 3)).toBe("2 de 3 secciones publicadas en la meta");
    expect(seccionesEnLaMeta(0, 0)).toBe("0 de 0 secciones publicadas en la meta");
  });

  it("seccionesSinCarga cuenta las secciones que faltan, con singular y plural", () => {
    expect(seccionesSinCarga(1)).toBe("1 sección sin carga publicada");
    expect(seccionesSinCarga(5)).toBe("5 secciones sin carga publicada");
  });
});

describe("US-103 · seccionesDeLaCelda ordena entre asignaturas (FR-011)", () => {
  it("junta las secciones de todas las asignaturas con su asignatura, por porcentaje descendente y nulos al final", () => {
    const filas = seccionesDeLaCelda([
      asignaturaDeCelda("450002", "Principios de Ingeniería Sostenible", [
        seccionDeCelda("413", 12, 15, 80.0, 3.07, true, []),
        seccionSinCargaDeCelda("410"),
      ]),
      asignaturaDeCelda("450010", "Gestión Sostenible de Residuos", [seccionDeCelda("401", 9, 10, 90.0, 3.3, true, []), seccionDeCelda("402", 3, 5, 60.0, 2.5, false, [])]),
    ]);
    expect(filas.map((f) => `${f.asignatura.codigo}-${f.numero}`)).toEqual(["450010-401", "450002-413", "450010-402", "450002-410"]);
    expect(filas[0].asignatura).toEqual({ codigo: "450010", nombre: "Gestión Sostenible de Residuos" });
    expect(filas.map((f) => f.pct_sobre_calificados)).toEqual([90.0, 80.0, 60.0, null]);
  });

  it("a igual porcentaje desempata por código de asignatura y después por número de sección, también entre nulos", () => {
    const filas = seccionesDeLaCelda([
      asignaturaDeCelda("5674", "Curso B", [seccionDeCelda("402", 4, 5, 80.0, 3, true, []), seccionSinCargaDeCelda("410")]),
      asignaturaDeCelda("450002", "Curso A", [seccionDeCelda("413", 4, 5, 80.0, 3, true, []), seccionDeCelda("99", 4, 5, 80.0, 3, true, []), seccionSinCargaDeCelda("411")]),
    ]);
    // El número se compara como número: la 99 va antes que la 413.
    expect(filas.map((f) => `${f.asignatura.codigo}-${f.numero}`)).toEqual(["450002-99", "450002-413", "5674-402", "450002-411", "5674-410"]);
  });

  it("un cero es un porcentaje y no un nulo, y la lista que recibe no cambia de orden", () => {
    const original = [asignaturaDeCelda("450002", "A", [seccionSinCargaDeCelda("410"), seccionDeCelda("411", 0, 5, 0, 1, false, [])])];
    const copia = JSON.parse(JSON.stringify(original));
    expect(seccionesDeLaCelda(original).map((f) => f.numero)).toEqual(["411", "410"]);
    expect(original).toEqual(copia);
  });

  it("la celda G4 en REFUERZO deja la 413 primera y las cinco sin carga detrás, por asignatura y número", () => {
    const filas = seccionesDeLaCelda(g4Refuerzo.asignaturas);
    expect(filas.map((f) => `${f.asignatura.codigo}-${f.numero}`)).toEqual(["450002-413", "450002-410", "450002-411", "450002-412", "450010-410", "450010-412"]);
  });

  it("una celda sin asignaturas da una lista vacía", () => {
    expect(seccionesDeLaCelda([])).toEqual([]);
  });
});

describe("US-103 · P10 en el menú solo de la coordinación de la carrera", () => {
  it("el rótulo es «Competencias por estadío»", () => {
    expect(ROTULO_COMPETENCIAS).toBe("Competencias por estadío");
  });

  it("la coordinación de la carrera la ve, y la del curso y el profesor no", () => {
    expect(puedeVerCompetencias(usuarioCoordinacionCarrera)).toBe(true);
    expect(puedeVerCompetencias({ correo: "coord@example.invalid", rol: "COORDINADOR" })).toBe(true);
    expect(puedeVerCompetencias(usuarioCoordinacionCurso)).toBe(false);
    expect(puedeVerCompetencias(usuarioDocente701)).toBe(false);
  });
});

describe("US-103 · medicionesEnElNivel", () => {
  it("escribe la cifra de una celda con la unidad «mediciones» y el porcentaje con coma", () => {
    expect(medicionesEnElNivel(12, 15, 80)).toBe("12 de 15 mediciones en el nivel esperado o superior (80,0 %)");
    expect(medicionesEnElNivel(1, 1, 100)).toBe("1 de 1 medición en el nivel esperado o superior (100,0 %)");
  });
});
