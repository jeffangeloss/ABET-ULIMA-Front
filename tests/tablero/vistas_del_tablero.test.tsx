// Spec 026, T795 a T797 (US-340 a US-356, AD-448). P8, P9 y P10 dibujan, por vista, las piezas del modelo `armarPantalla`: la del profesor, la de la
// coordinación del curso con varios profesores y con uno, y la de la coordinación de la carrera sin y con un curso elegido. Los esperados salen de los
// comentarios de las semillas de tests/respuestas_tablero.ts, hechos a mano, y no de las funciones que se prueban.
import { render, screen } from "@testing-library/react";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import { describe, expect, it } from "vitest";
import { TableroDeCompetencias } from "../../src/pantallas/CompetenciasPorNivel";
import { TableroHistorico } from "../../src/pantallas/HistoricoPorProfesor";
import { TableroDeResumen } from "../../src/pantallas/ResumenCurso";
import { estadoInicial } from "../../src/servicios/segmentadores";
import {
  conIndicadores,
  fila,
  PROF,
  QUIMICA_999,
  seccion,
  tableroAmbientalConSo,
  tableroCarrera,
  tableroCarreraConUnCurso,
  tableroCursoUnProfesor,
  tableroCursoVarios,
  tableroDelProfesor,
  tableroDelProfesorConNombres,
  tableroHistoricoDelCurso,
  tableroProfesorConUnPeriodo,
} from "../respuestas_tablero";
import { lienzoDelTablero, lineaDeContexto, mosaicosDelRiel, piezasDelLienzo, tablaDeLaPieza, textoVisible } from "./ayuda_pantallas";

const TARJETA_VARIOS_PI = "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
const TARJETA_UN_PI = "Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
const figura = (nombre: string | RegExp) => screen.getByRole("figure", { name: nombre });

describe("P8 del profesor (R26-001, US-340)", () => {
  it("dibuja la tarjeta de la meta, las secciones y los PI, con el riel de periodo y PI y sin nombres de docentes", () => {
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} />);
    expect(screen.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeInTheDocument();
    expect(lineaDeContexto()).toBe("Química General, todos los periodos, secciones 601, 701 y 702.");
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI"]);
    expect(piezasDelLienzo()).toHaveLength(3);
    // 18 + 22 + 24 + 20 + 15 + 15 = 114 logrados de 5 filas de 25 y una de 20, o sea 145 calificaciones.
    const tarjeta = figura(TARJETA_VARIOS_PI);
    expect(textoVisible(tarjeta)).toContain("114 de 145 calificaciones, cada alumno cuenta una vez por indicador");
    expect(textoVisible(tarjeta)).toContain("78,6 %");
    expect(textoVisible(tarjeta)).toContain("Faltan 1,4 puntos para la meta.");
    expect(textoVisible(tarjeta)).toContain("1 de 3 secciones llegó a la meta.");
    // 702: 35 de 50, 601: 15 de 20, 701: 64 de 75; de la más lejana de la meta a la más cercana.
    const secciones = figura(/La sección 702 · 2026-1 es la más lejana de la meta/);
    expect(tablaDeLaPieza(secciones).filas).toEqual([
      ["Sección 702 · 2026-1", "70,0 %", "Debajo de la meta"],
      ["Sección 601 · 2025-1", "75,0 %", "Debajo de la meta"],
      ["Sección 701 · 2026-1", "85,3 %", "En la meta"],
    ]);
    // 4.2: 37 de 50, 4.1: 53 de 70, 4.3: 24 de 25. Al 4.2 y al 4.1 les faltan 3 alumnos.
    const indicadores = figura(/El PI 4.2 es el más bajo/);
    expect(tablaDeLaPieza(indicadores).filas.map((f) => f.slice(0, 4))).toEqual([
      ["PI 4.2", "74,0 %", "Debajo de la meta", "faltan 3 alumnos con nivel 3 o 4"],
      ["PI 4.1", "75,7 %", "Debajo de la meta", "faltan 3 alumnos con nivel 3 o 4"],
      ["PI 4.3", "96,0 %", "En la meta", "Ninguno"],
    ]);
  });

  it("no escribe ningún nombre de docente aunque el Back los mande, ni la pieza «Por profesor y sección»", () => {
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesorConNombres} />);
    expect(document.body.textContent).not.toMatch(/Profesor Inventado/);
    expect(screen.queryByRole("figure", { name: /Por profesor y sección/ })).toBeNull();
    expect(document.querySelector('[data-segmentador="PROFESOR"]')).toBeNull();
  });

  it("no ofrece la entrada al R-18 del curso, que es de la coordinación", () => {
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} alVerR18={() => undefined} />);
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
  });
});

describe("P8 de la coordinación del curso con varios profesores (US-341)", () => {
  it("dibuja la tarjeta, los PI y los profesores con sus secciones debajo, con los mosaicos de profesor y de sección", () => {
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    expect(lineaDeContexto()).toBe("Química General, todos los periodos, con 8 secciones y 4 profesores.");
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "PROFESOR", "SECCIÓN"]);
    expect(piezasDelLienzo()).toHaveLength(3);
    // 136 + 144 + 152 + 152 + 168 + 168 + 160 + 144 = 1224 de 1600, y 3 de las 8 secciones llegan al 80 %.
    const tarjeta = figura(TARJETA_VARIOS_PI);
    expect(textoVisible(tarjeta)).toContain("1224 de 1600 calificaciones");
    expect(textoVisible(tarjeta)).toContain("76,5 %");
    expect(textoVisible(tarjeta)).toContain("Faltan 3,5 puntos para la meta.");
    expect(textoVisible(tarjeta)).toContain("3 de 8 secciones llegaron a la meta.");
    // El PI 4.1 lleva 644 de 800 y el 4.2 580 de 800; al 4.2 le faltan 60 alumnos para 640.
    expect(tablaDeLaPieza(figura(/El PI 4.2 es el más bajo/)).filas.map((f) => f.slice(0, 4))).toEqual([
      ["PI 4.2", "72,5 %", "Debajo de la meta", "faltan 60 alumnos con nivel 3 o 4"],
      ["PI 4.1", "80,5 %", "En la meta", "Ninguno"],
    ]);
    // El Uno dicta la 301 y la 302 (136 y 144 de 200): 280 de 400 (70,0 %), con sus dos secciones debajo.
    const porProfesor = figura(/Por profesor y sección/);
    const filas = tablaDeLaPieza(porProfesor).filas;
    expect(filas[0].slice(0, 3)).toEqual([PROF.uno, "70,0 %", "Debajo de la meta"]);
    expect(filas.slice(1, 3).map((f) => f.slice(0, 2))).toEqual([
      ["Sección 301", "68,0 %"],
      ["Sección 302", "72,0 %"],
    ]);
    expect(textoVisible(porProfesor)).toContain("con las secciones de cada profesor debajo");
  });
});

describe("P8 de la coordinación del curso con un solo profesor (US-341, AD-441)", () => {
  it("dibuja la tarjeta en alumnos y las secciones, sin la pieza de profesores ni el mosaico PROFESOR", () => {
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoUnProfesor} />);
    expect(lineaDeContexto()).toBe("Química Orgánica, todos los periodos, 4 secciones, las 4 de Profesor Inventado Uno.");
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "SECCIÓN"]);
    expect(piezasDelLienzo()).toHaveLength(2);
    expect(screen.queryByRole("figure", { name: /Por profesor y sección/ })).toBeNull();
    // 74 + 74 + 78 + 74 = 300 de 400 alumnos; con un solo PI cuenta alumnos y faltan 20 para 320.
    const tarjeta = figura(TARJETA_UN_PI);
    expect(textoVisible(tarjeta)).toContain("300 de 400 alumnos");
    expect(textoVisible(tarjeta)).toContain("75,0 %");
    expect(textoVisible(tarjeta)).toContain("Faltan 5,0 puntos para la meta, 20 alumnos más con nivel 3 o 4.");
    expect(textoVisible(tarjeta)).toContain("Ninguna de las 4 secciones llegó a la meta.");
    expect(screen.queryByRole("figure", { name: /El PI .* es el más bajo/ })).toBeNull();
  });
});

describe("P8 de la coordinación de la carrera (US-342)", () => {
  it("sin curso elegido dibuja la tarjeta, los cursos y los SO con sus PI, y no ofrece profesor ni sección", () => {
    render(<TableroDeResumen vista="CARRERA" datos={tableroCarrera} />);
    expect(lineaDeContexto()).toBe("Ingeniería Industrial, todos los periodos. Cubre los 3 cursos con resultados, con 15 secciones y 11 profesores.");
    expect(mosaicosDelRiel()).toEqual(["CURSO", "AÑO, CICLO", "PI", "Nivel del curso en el plan", "Competencia"]);
    expect(piezasDelLienzo()).toHaveLength(3);
    // 1230 + 1110 + 1050 = 3390 de 4500; un curso de tres (999103) y 7 de 15 secciones llegan a la meta.
    const tarjeta = figura(TARJETA_VARIOS_PI);
    expect(textoVisible(tarjeta)).toContain("3390 de 4500 calificaciones");
    expect(textoVisible(tarjeta)).toContain("75,3 %");
    expect(textoVisible(tarjeta)).toContain("1 de 3 cursos llegó a la meta.");
    expect(textoVisible(tarjeta)).toContain("7 de 15 secciones llegaron a la meta.");
    expect(tablaDeLaPieza(figura(/es el curso más lejano de la meta/)).filas).toEqual([
      ["Termodinámica Inventada", "70,0 %", "Debajo de la meta"],
      ["Mecánica Inventada", "74,0 %", "Debajo de la meta"],
      ["Física I", "82,0 %", "En la meta"],
    ]);
    // El PI 1.1 lleva 980 de 1500, el 1.2 1130 y el 4.1 1280: el SO 1 suma 2110 de 3000.
    const soYPi = figura(/SO y sus indicadores/);
    expect(tablaDeLaPieza(soYPi).filas.map((f) => f.slice(0, 3))).toEqual([
      ["SO 1", "70,3 %", "Debajo de la meta"],
      ["PI 1.1", "65,3 %", "Debajo de la meta"],
      ["PI 1.2", "75,3 %", "Debajo de la meta"],
      ["SO 4 (PI 4.1)", "85,3 %", "En la meta"],
    ]);
  });

  it("con un curso elegido suma los mosaicos de profesor y de sección y dibuja los profesores con su sección", () => {
    render(<TableroDeResumen vista="CARRERA" datos={tableroCarreraConUnCurso} asignaturaInicial="999103" />);
    expect(lineaDeContexto()).toBe("Ingeniería Industrial, Física I, todos los periodos, con 5 secciones y 5 profesores.");
    expect(mosaicosDelRiel()).toEqual(["CURSO", "AÑO, CICLO", "PI", "Nivel del curso en el plan", "Competencia", "PROFESOR", "SECCIÓN"]);
    expect(piezasDelLienzo()).toHaveLength(3);
    // 270 + 255 + 240 + 240 + 225 = 1230 de 1500 (82,0 %) y 4 de 5 secciones en la meta.
    const tarjeta = figura(TARJETA_VARIOS_PI);
    expect(textoVisible(tarjeta)).toContain("1230 de 1500 calificaciones");
    expect(textoVisible(tarjeta)).toContain("Supera la meta por 2,0 puntos.");
    expect(textoVisible(tarjeta)).toContain("4 de 5 secciones llegaron a la meta.");
    const filas = tablaDeLaPieza(figura(/Por profesor y sección/)).filas.map((f) => f.slice(0, 2));
    expect(filas[0]).toEqual([`${PROF.cinco}, sección 305`, "75,0 %"]);
    expect(filas).toHaveLength(5);
  });
});

describe("P9 por vista (US-343 a US-345)", () => {
  it("del profesor dibuja una línea con su título R26-015 y la meta", () => {
    render(<TableroHistorico vista="PROFESOR" datos={tableroDelProfesor} estadoInicial={estadoInicial({})} />);
    expect(screen.getByRole("group", { name: "Tablero de Histórico por Profesor" })).toBeInTheDocument();
    expect(piezasDelLienzo()).toHaveLength(1);
    // 2025-1: 15 de 20 (75,0 %). 2026-1: 99 de 125 (79,2 %). Sube 4,2 puntos.
    const linea = figura(/Su resultado subió 4,2 puntos entre 2025-1 y 2026-1/);
    expect(tablaDeLaPieza(linea).filas).toEqual([
      ["2025-1", "75,0 %", "Debajo de la meta"],
      ["2026-1", "79,2 %", "Debajo de la meta"],
    ]);
    expect(textoVisible(linea)).toContain("Meta 80 %");
    expect(document.body.textContent).not.toMatch(/Profesor Inventado/);
  });

  it("de la coordinación del curso dibuja un gráfico pequeño por profesor con la misma escala", () => {
    render(<TableroHistorico vista="CURSO" datos={tableroHistoricoDelCurso} estadoInicial={estadoInicial({})} />);
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "PROFESOR"]);
    // El Uno sube de 70 a 76 y a 76, el Dos de 70 a 76 y el Tres baja de 82 a 80: suben 2 de 3.
    const pequenos = figura(/2 de 3 profesores con más de un periodo subieron entre su primer y su último periodo/);
    expect(textoVisible(pequenos)).toContain("todos con la misma escala de 60 % a 100 %");
    for (const nombre of [PROF.uno, PROF.dos, PROF.tres]) expect(pequenos).toHaveTextContent(nombre);
  });

  it("de la carrera con un solo periodo por curso dibuja una fila compacta por curso con su estado y ninguna caja de gráfico", () => {
    render(<TableroHistorico vista="CARRERA" datos={tableroCarrera} estadoInicial={estadoInicial({})} />);
    expect(mosaicosDelRiel()).toEqual(["CURSO", "AÑO, CICLO", "PI"]);
    const pequenos = figura(/Ningún curso tiene más de un periodo con estos filtros/);
    // Sin ningún curso con más de un periodo, la pieza son solo las filas compactas, una por curso y con su estado.
    const filas = Array.from(pequenos.querySelectorAll("[data-fila-compacta]")).map((f) => f.textContent);
    expect(filas).toEqual([
      "Física I solo tiene datos en 2026-1, con 82,0 %.En la meta",
      "Mecánica Inventada solo tiene datos en 2026-1, con 74,0 %.Debajo de la meta",
      "Termodinámica Inventada solo tiene datos en 2026-1, con 70,0 %.Debajo de la meta",
    ]);
    // Lo que no debe pasar: la frase vieja ni una caja de gráfico por curso.
    expect(textoVisible(pequenos)).not.toContain("Hace falta más de un periodo");
    expect(pequenos.querySelectorAll("[data-grafico-pequeno]")).toHaveLength(0);
  });

  it("del profesor con un solo periodo escribe R26-016 y no dibuja la línea", () => {
    render(<TableroHistorico vista="PROFESOR" datos={tableroProfesorConUnPeriodo} estadoInicial={estadoInicial({ periodo: ["2026-1"] })} />);
    expect(document.body).toHaveTextContent("Solo hay resultados de un periodo con el filtro de año y ciclo. Quítelo para ver la evolución.");
    expect(lienzoDelTablero().querySelector("polyline, path[data-serie='linea']")).toBeNull();
  });

  it("del profesor sin ningún periodo con datos trae solo el título, sin la frase de un periodo ni la línea", () => {
    // Revisión T831 del 2026-12-18. Dos periodos con filas y ninguna calificación: el título dice que no hay periodos con datos, y la frase de un
    // solo periodo, que antes salía igual, lo contradecía.
    const sinDatos = conIndicadores({
      carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
      carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
      secciones: [seccion("2025-1", "999101", "Química General", "301", []), seccion("2026-1", "999101", "Química General", "302", [])],
      filas: [fila(0, [0, 0, 0, 0], { carrera: "IND", so: 4, pi: "4.1" }), fila(1, [0, 0, 0, 0], { carrera: "IND", so: 4, pi: "4.1" })],
    });
    render(<TableroHistorico vista="PROFESOR" datos={sinDatos} estadoInicial={estadoInicial({})} />);
    const vacia = figura(/No hay periodos con datos/);
    expect(textoVisible(vacia)).not.toMatch(/Solo hay resultados de un periodo|Hacen falta dos/);
    expect(vacia.querySelector("svg, [data-estado]")).toBeNull();
  });

  it("del profesor con un solo periodo marca el estado del valor con el punto de la leyenda y su texto", () => {
    // 2026-1: 76, 74 y 78 de 100 son 228 de 300, o sea 76,0 %, debajo de la meta de 80 %.
    const { unmount } = render(<TableroHistorico vista="PROFESOR" datos={tableroProfesorConUnPeriodo} estadoInicial={estadoInicial({ periodo: ["2026-1"] })} />);
    const bajo = figura(/Su resultado llega a 76,0 % en 2026-1/);
    const estadoBajo = bajo.querySelector("[data-estado]");
    expect(estadoBajo).toHaveAttribute("data-estado", "bajo-meta");
    expect(estadoBajo).toHaveTextContent("Debajo de la meta");
    expect(estadoBajo?.querySelector('[data-punto-de-estado="bajo-meta"]')).not.toBeNull();
    // La leyenda de puntos usa el mismo punto, y el estado no lleva el contorno de un Status badge.
    expect(document.querySelector('[data-punto-de-leyenda="bajo-meta"]')).not.toBeNull();
    expect(estadoBajo?.className).not.toMatch(/border|rounded/);
    unmount();
    // 90 de 100 llega a la meta.
    const llega = conIndicadores({
      carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
      carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
      secciones: [seccion("2026-1", "999101", "Química General", "301", [])],
      filas: [fila(0, [0, 10, 90, 0], { carrera: "IND", so: 4, pi: "4.1" })],
    });
    render(<TableroHistorico vista="PROFESOR" datos={llega} estadoInicial={estadoInicial({})} />);
    const alto = figura(/Su resultado llega a 90,0 % en 2026-1/);
    expect(alto.querySelector("[data-estado]")).toHaveAttribute("data-estado", "en-meta");
    expect(alto.querySelector("[data-estado]")).toHaveTextContent("En la meta");
    expect(alto.querySelector('[data-punto-de-estado="en-meta"]')).not.toBeNull();
  });

  it("del profesor con dos periodos no repite el estado fuera de la línea", () => {
    render(<TableroHistorico vista="PROFESOR" datos={tableroDelProfesor} estadoInicial={estadoInicial({})} />);
    expect(figura(/Su resultado subió 4,2 puntos entre 2025-1 y 2026-1/).querySelector("[data-estado]")).toBeNull();
  });
});

describe("P10 por vista (US-346, R26-028)", () => {
  it("de la carrera dibuja una sola pieza de barras con el nivel del curso en el plan y la competencia", () => {
    render(<TableroDeCompetencias datos={tableroAmbientalConSo} estadoInicial={estadoInicial({})} />);
    expect(screen.getByRole("group", { name: "Tablero de Resumen Competencias - Nivel" })).toBeInTheDocument();
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "Nivel del curso en el plan", "Competencia"]);
    expect(piezasDelLienzo()).toHaveLength(1);
    const barras = figura(/es la combinación más lejana de la meta/);
    expect(textoVisible(barras)).toContain("Inicial, Refuerzo y Logrado son el nivel del curso en el plan de estudios, no el del alumno.");
    // Inicial G8: 7 de 10, Refuerzo G4: 33 de 45, Logrado G2: 7 de 9 e Inicial G3: 4 de 5 (nivel esperado 2).
    const filas = tablaDeLaPieza(barras).filas.filter((f) => f[1] !== "" && /\d/.test(f[1]));
    expect(filas.map((f) => f.slice(0, 3))).toEqual([
      ["Inicial, G8 Comportamiento ético", "70,0 %", "Debajo de la meta"],
      ["Refuerzo, G4 Trabajo colaborativo", "73,3 %", "Debajo de la meta"],
      ["Logrado, G2 Solución de problemas", "77,8 %", "Debajo de la meta"],
      ["Inicial, G3", "80,0 %", "En la meta"],
    ]);
  });
});

describe("T830 · La tarjeta redondea a la décima, con la mitad hacia arriba", () => {
  /** profesor.701 con la 999101/701 en 2026-1 y un solo PI, el 4.1, con `logrados` de 2000 alumnos con nivel 3 o 4. */
  const unPi = (logrados: number): RespuestaTablero =>
    conIndicadores({
      carrera: { codigo: null, nombre: null },
      carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
      secciones: [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      filas: [fila(0, [0, 2000 - logrados, logrados, 0], { carrera: "IND", so: 4, pi: "4.1" })],
    });

  it("Un 79,95 % se escribe 80,0 % y llega a la meta", () => {
    // 1599 de 2000 es (2000 · 1599 + 2000) / 4000 = 800, o sea 80,0 %, justo la meta: 79,95 % redondea hacia arriba.
    render(<TableroDeResumen vista="PROFESOR" datos={unPi(1599)} />);
    const tarjeta = figura(TARJETA_UN_PI);
    expect(textoVisible(tarjeta)).toContain("80,0 %");
    expect(textoVisible(tarjeta)).toContain("Llega justo a la meta.");
    expect(textoVisible(tarjeta)).toContain("1599 de 2000 alumnos");
    expect(textoVisible(tarjeta)).toContain("En la meta");
    // La barra llega al 80 %, que es donde cae la marca de la meta, y la cifra dibujada es la misma.
    expect(tarjeta.querySelector("text[data-cifra]")?.textContent).toBe("80,0 %");
    expect(Number(tarjeta.querySelector("[data-barra]")!.getAttribute("width"))).toBeCloseTo(Number(tarjeta.querySelector("[data-pista]")!.getAttribute("width")) * 0.8, 1);
    // Con un solo PI no hay pieza por indicador ni fila del PI 4.1: nada en la pantalla dice cuántos alumnos faltan, y la tarjeta no queda debajo de la meta.
    expect(piezasDelLienzo().map((f) => f.getAttribute("data-visual"))).toEqual(["meta"]);
    expect(lienzoDelTablero().textContent).not.toMatch(/falta/i);
    expect(tarjeta.textContent).not.toMatch(/Debajo de la meta|Supera la meta/);
    expect(lienzoDelTablero().textContent).not.toMatch(/79,9|79,95/);
  });

  it("un alumno menos, 1598 de 2000, se escribe 79,9 % y queda debajo de la meta (lo que no debe pasar)", () => {
    // (2000 · 1598 + 2000) / 4000 = 799,5, y la décima entera es 799: 79,9 %, que no llega a 80,0.
    render(<TableroDeResumen vista="PROFESOR" datos={unPi(1598)} />);
    const tarjeta = figura(TARJETA_UN_PI);
    expect(textoVisible(tarjeta)).toContain("79,9 %");
    expect(textoVisible(tarjeta)).toContain("Debajo de la meta");
    expect(textoVisible(tarjeta)).not.toContain("Llega justo a la meta.");
  });
});
