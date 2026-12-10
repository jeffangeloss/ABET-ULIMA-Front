// Spec 011, AD-242. El estado de los segmentadores es una función pura: un clic elige solo ese valor, Ctrl o Cmd suma o quita
// uno, y las opciones de cada segmentador salen de las filas que dejan los demás, más lo que él mismo tiene elegido.
import { describe, expect, it } from "vitest";
import {
  esUnCurso,
  estadoDeAnio,
  estadoInicial,
  opciones,
  registrosDe,
  transicion,
  visibles,
  type Estado,
} from "../../src/servicios/segmentadores";
import { EN_BLANCO } from "../../src/servicios/tablero";
import {
  fila,
  PROFESOR_DOS,
  PROFESOR_UNO,
  PROFESOR_VARIAS,
  seccion,
  tableroAmbiental,
  tableroConVarias,
  tableroQuimica,
} from "../respuestas_tablero";
import type { RespuestaTablero } from "../../src/servicios/tablero";

const quimica = registrosDe(tableroQuimica);
const ambiental = registrosDe(tableroAmbiental);
const elegir = (e: Estado, segmentador: "seccion" | "profesor" | "periodo" | "pi" | "curso" | "nivel" | "competencia" | "so", valor: string, suma = false) =>
  transicion(e, { tipo: "elegir", segmentador, valor, suma });
const claves = (e: Estado, registros: ReturnType<typeof registrosDe>, s: Parameters<typeof opciones>[2]) =>
  opciones(registros, e, s).map((o) => o.clave);

describe("transicion", () => {
  it("un clic elige solo ese valor y un clic en el único elegido vuelve a todos", () => {
    let e = elegir(estadoInicial(), "profesor", "A");
    expect(e.elegidos.profesor).toEqual(["A"]);
    e = elegir(e, "profesor", "B");
    expect(e.elegidos.profesor).toEqual(["B"]);
    e = elegir(e, "profesor", "B");
    expect(e.elegidos.profesor).toEqual([]);
  });

  it("Ctrl o Cmd con clic suma o quita un valor sin tocar los demás", () => {
    let e = elegir(estadoInicial(), "seccion", "a");
    e = elegir(e, "seccion", "b", true);
    expect(e.elegidos.seccion).toEqual(["a", "b"]);
    e = elegir(e, "seccion", "a", true);
    expect(e.elegidos.seccion).toEqual(["b"]);
    e = elegir(e, "seccion", "b");
    expect(e.elegidos.seccion).toEqual([]);
  });

  it("un clic sin Ctrl en un elegido, con varios elegidos, deja solo ese", () => {
    let e = elegir(estadoInicial(), "seccion", "a");
    e = elegir(e, "seccion", "b", true);
    e = elegir(e, "seccion", "b");
    expect(e.elegidos.seccion).toEqual(["b"]);
  });

  it("marcar un año suma sus ciclos, desmarcar un ciclo quita solo ese y desmarcar el año los quita todos", () => {
    let e = transicion(estadoInicial(), { tipo: "periodos", periodos: ["2025-1", "2025-2"], marcar: true });
    expect(e.elegidos.periodo).toEqual(["2025-1", "2025-2"]);
    e = transicion(e, { tipo: "periodos", periodos: ["2025-2"], marcar: false });
    expect(e.elegidos.periodo).toEqual(["2025-1"]);
    expect(estadoDeAnio(["2025-1", "2025-2"], e.elegidos.periodo)).toBe("mixto");
    e = transicion(e, { tipo: "periodos", periodos: ["2025-1", "2025-2"], marcar: false });
    expect(e.elegidos.periodo).toEqual([]);
    expect(estadoDeAnio(["2025-1", "2025-2"], e.elegidos.periodo)).toBe("vacio");
    expect(estadoDeAnio(["2025-1", "2025-2"], ["2025-2", "2025-1"])).toBe("marcado");
  });

  it("el texto se aplica recortado y no toca lo elegido en los mosaicos", () => {
    const e = transicion(elegir(estadoInicial(), "pi", "6.1"), { tipo: "texto", texto: "  g3 " });
    expect(e.texto).toBe("g3");
    expect(e.elegidos.pi).toEqual(["6.1"]);
  });

  it("no cambia el estado de entrada", () => {
    const antes = estadoInicial();
    elegir(antes, "pi", "6.1");
    expect(antes).toEqual(estadoInicial());
  });
});

describe("opciones y filas visibles", () => {
  it("cada segmentador ofrece los valores que dejan los demás, en orden ascendente", () => {
    expect(claves(estadoInicial(), quimica, "periodo")).toEqual(["2025-1", "2025-2", "2026-1"]);
    const e = elegir(estadoInicial(), "periodo", "2025-1");
    expect(claves(e, quimica, "profesor")).toEqual([PROFESOR_DOS, PROFESOR_UNO]);
    // Su propia elección no lo limita: sigue ofreciendo los tres periodos.
    expect(claves(e, quimica, "periodo")).toEqual(["2025-1", "2025-2", "2026-1"]);
  });

  it("lo elegido que ya no encaja sigue ofrecido y elegido", () => {
    const registros = registrosDe(tableroConVarias);
    const e = elegir(elegir(estadoInicial(), "profesor", PROFESOR_VARIAS), "periodo", "2025-1");
    const profesores = opciones(registros, e, "profesor");
    expect(profesores.map((o) => [o.clave, o.elegida])).toEqual([
      [PROFESOR_DOS, false],
      [PROFESOR_UNO, false],
      [PROFESOR_VARIAS, true],
    ]);
    expect(visibles(registros, e)).toEqual([]);
  });

  it("una sección con varios profesores cuenta para cada uno y una sin profesor cuenta como «(En blanco)»", () => {
    const registros = registrosDe(tableroConVarias);
    const porVarias = visibles(registros, elegir(estadoInicial(), "profesor", PROFESOR_VARIAS));
    expect(porVarias.map((r) => r.seccion.numero)).toEqual(["706"]);
    const porUno = visibles(registros, elegir(estadoInicial(), "profesor", PROFESOR_UNO));
    expect(porUno.map((r) => `${r.seccion.periodo} ${r.seccion.numero}`)).toEqual(["2025-1 701", "2025-2 701", "2026-1 701", "2026-1 706"]);
    const claves = opciones(registros, estadoInicial(), "profesor").map((o) => o.clave);
    expect(claves[0]).toBe(EN_BLANCO);
    const sinProfesor = visibles(registros, elegir(estadoInicial(), "profesor", EN_BLANCO));
    expect(sinProfesor.map((r) => r.seccion.numero)).toEqual(["705"]);
  });

  it("una fila sin competencias es una entrada con competencia y nivel «(En blanco)»", () => {
    expect(opciones(quimica, estadoInicial(), "competencia")).toEqual([{ clave: EN_BLANCO, etiqueta: EN_BLANCO, elegida: false }]);
    expect(opciones(quimica, estadoInicial(), "nivel")).toEqual([{ clave: EN_BLANCO, etiqueta: EN_BLANCO, elegida: false }]);
  });

  it("la competencia y el nivel se comparan en la misma entrada de la fila", () => {
    const mezclada = {
      ...tableroAmbiental,
      filas: [
        fila(0, [0, 1, 2, 2], { competencias: [{ codigo: "G4", estadio: "REFUERZO" }, { codigo: "G3", estadio: "INICIAL" }] }),
      ],
      secciones: [tableroAmbiental.secciones[1]],
    };
    const registros = registrosDe(mezclada);
    // G4 es REFUERZO y G3 es INICIAL: no existe una entrada G4 con nivel Inicial.
    const g4Inicial = elegir(elegir(estadoInicial(), "competencia", "G4"), "nivel", "Inicial");
    expect(visibles(registros, g4Inicial)).toEqual([]);
    const g4Refuerzo = elegir(elegir(estadoInicial(), "competencia", "G4"), "nivel", "Refuerzo");
    expect(visibles(registros, g4Refuerzo)).toHaveLength(1);
    // Con G4 elegida, «Nivel» solo ofrece Refuerzo, y con Inicial elegido, «Competencia» solo ofrece G3.
    expect(claves(elegir(estadoInicial(), "competencia", "G4"), registros, "nivel")).toEqual(["Refuerzo"]);
    expect(claves(elegir(estadoInicial(), "nivel", "Inicial"), registros, "competencia")).toEqual(["G3"]);
  });

  it("el texto de la competencia filtra por «contiene» sin distinguir mayúsculas y un campo vacío vuelve a todas", () => {
    const e = transicion(estadoInicial(), { tipo: "texto", texto: "g3" });
    expect(visibles(ambiental, e).map((r) => r.fila.pi)).toEqual(["3.1"]);
    expect(visibles(ambiental, transicion(e, { tipo: "texto", texto: "" }))).toHaveLength(ambiental.length);
    expect(visibles(ambiental, transicion(e, { tipo: "texto", texto: "G" }))).toHaveLength(ambiental.length);
  });

  it("los niveles se rotulan Inicial, Refuerzo y Logrado, y los números, los periodos y los PI van en orden natural", () => {
    expect(claves(estadoInicial(), ambiental, "nivel")).toEqual(["Inicial", "Refuerzo"]);
    expect(claves(estadoInicial(), ambiental, "competencia")).toEqual(["G3", "G4"]);
    expect(claves(estadoInicial(), ambiental, "pi")).toEqual(["3.1", "5.1", "5.2", "5.3"]);
    expect(claves(estadoInicial(), ambiental, "so")).toEqual(["3", "5"]);
  });

  it("la sección se rotula con su número si todas las filas visibles son de un curso, y con el curso si hay más", () => {
    expect(esUnCurso(quimica)).toBe(true);
    expect(esUnCurso(ambiental)).toBe(false);
    expect(opciones(quimica, estadoInicial(), "seccion").map((o) => o.etiqueta)).toEqual(["701", "702", "703"]);
    expect(opciones(ambiental, estadoInicial(), "seccion").map((o) => o.etiqueta)).toEqual(["5674 · 401", "6511 · 401", "450002 · 413"]);
    // La misma sección de tres periodos es una sola opción.
    expect(opciones(quimica, estadoInicial(), "seccion")).toHaveLength(3);
  });

  it("el curso se ofrece con su nombre y su elección filtra por el código", () => {
    expect(opciones(ambiental, estadoInicial(), "curso").map((o) => [o.clave, o.etiqueta])).toEqual([
      ["450002", "Principios de Ingeniería Sostenible"],
      ["5674", "Química Ambiental"],
      ["6511", "Sistemas Ambientales"],
    ]);
    expect(visibles(ambiental, elegir(estadoInicial(), "curso", "6511")).map((r) => r.seccion.asignatura)).toEqual(["6511", "6511"]);
  });

  it("un curso elegido que no está en los datos se ofrece con su código", () => {
    const e = elegir(estadoInicial(), "curso", "9999");
    expect(opciones(quimica, e, "curso").find((o) => o.clave === "9999")).toEqual({ clave: "9999", etiqueta: "9999", elegida: true });
  });
});

// Hallazgos 2 y 7 de la revisión: las etiquetas de un segmentador salen de las filas que dan sus opciones, no de las que dejan todos.
const sinCarrera = { carrera: { codigo: null, nombre: null }, carreras: [{ codigo: "IND", nombre: "Industrial inventada" }] };
const PROFESOR = "Profesor Inventado Uno";

describe("etiquetas de los segmentadores con varios cursos", () => {
  const dosCursosConElMismoNumero: RespuestaTablero = {
    ...sinCarrera,
    secciones: [
      seccion("2026-1", "99005674", "Curso Inventado A", "401", [PROFESOR]),
      seccion("2026-1", "99006511", "Curso Inventado B", "401", [PROFESOR]),
      seccion("2026-1", "99007000", "Curso Inventado C", "501", [PROFESOR]),
    ],
    filas: [fila(0, [0, 1, 2, 2]), fila(1, [0, 1, 2, 2]), fila(2, [0, 1, 2, 2])],
  };
  const registros = registrosDe(dosCursosConElMismoNumero);
  const etiquetas = (e: Estado) => opciones(registros, e, "seccion").map((o) => [o.etiqueta, o.elegida]);

  it("elegir una sección conserva el código del curso mientras las opciones sean de varios cursos", () => {
    expect(etiquetas(estadoInicial())).toEqual([
      ["99005674 · 401", false],
      ["99006511 · 401", false],
      ["99007000 · 501", false],
    ]);
    const una = elegir(estadoInicial(), "seccion", "99005674|401");
    expect(etiquetas(una)).toEqual([
      ["99005674 · 401", true],
      ["99006511 · 401", false],
      ["99007000 · 501", false],
    ]);
    const dos = elegir(una, "seccion", "99006511|401", true);
    expect(etiquetas(dos).map(([etiqueta]) => etiqueta)).toEqual(["99005674 · 401", "99006511 · 401", "99007000 · 501"]);
  });

  it("con las filas de una sección elegida que ya no encaja, su opción sigue con el código del curso", () => {
    const e = elegir(elegir(estadoInicial(), "seccion", "99005674|401"), "curso", "99007000");
    expect(etiquetas(e)).toEqual([
      ["99005674 · 401", true],
      ["99007000 · 501", false],
    ]);
  });

  it("si todas las opciones son de un solo curso, la sección se rotula con su número", () => {
    const e = elegir(estadoInicial(), "curso", "99005674");
    expect(etiquetas(e)).toEqual([["401", false]]);
  });
});

describe("un curso elegido sin filas en lo filtrado", () => {
  const datos: RespuestaTablero = {
    ...sinCarrera,
    secciones: [
      seccion("2025-1", "99000001", "Curso Inventado C", "701", [PROFESOR]),
      seccion("2026-2", "99000002", "Curso Inventado A", "701", [PROFESOR]),
      seccion("2026-2", "99000003", "Curso Inventado B", "701", [PROFESOR]),
    ],
    filas: [fila(0, [0, 1, 2, 2]), fila(1, [0, 1, 2, 2]), fila(2, [0, 1, 2, 2])],
  };

  it("se rotula con su nombre, que está en otro periodo, y se ordena entre los nombres", () => {
    const e = estadoInicial({ periodo: ["2026-2"], curso: ["99000001"] });
    expect(opciones(registrosDe(datos), e, "curso").map((o) => [o.clave, o.etiqueta, o.elegida])).toEqual([
      ["99000002", "Curso Inventado A", false],
      ["99000003", "Curso Inventado B", false],
      ["99000001", "Curso Inventado C", true],
    ]);
  });
});

describe("el periodo de la cabecera", () => {
  it("reemplaza solo lo elegido en el periodo y deja los demás segmentadores y el texto", () => {
    let e = elegir(estadoInicial({ periodo: ["2025-1", "2025-2"] }), "profesor", "A");
    e = transicion(e, { tipo: "texto", texto: "g4" });
    const nuevo = transicion(e, { tipo: "cabecera", periodo: "2026-1" });
    expect(nuevo.elegidos.periodo).toEqual(["2026-1"]);
    expect(nuevo.elegidos.profesor).toEqual(["A"]);
    expect(nuevo.texto).toBe("g4");
    expect(e.elegidos.periodo).toEqual(["2025-1", "2025-2"]);
  });

  it("sin periodo en la cabecera deja el periodo sin elegir", () => {
    expect(transicion(estadoInicial({ periodo: ["2025-1"] }), { tipo: "cabecera", periodo: undefined }).elegidos.periodo).toEqual([]);
  });
});
