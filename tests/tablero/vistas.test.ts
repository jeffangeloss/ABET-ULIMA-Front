// Spec 011, US-180 a US-183. Lo que dibujan P8, P9 y P10, calculado sobre las filas visibles, sin pantalla.
import { describe, expect, it } from "vitest";
import { elegir } from "./ayuda_estado";
import { estadoInicial, registrosDe, visibles } from "../../src/servicios/segmentadores";
import {
  columnasPorProfesorYPi,
  contarSecciones,
  ordenarPeriodos,
  porPeriodo,
  tablaDeSecciones,
  tonosPorRango,
} from "../../src/servicios/tablero_vistas";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import {
  fila,
  PROFESOR_CUATRO,
  PROFESOR_DOS,
  PROFESOR_TRES,
  PROFESOR_UNO,
  PROFESOR_VARIAS,
  tableroAmbiental,
  tableroConTrece,
  tableroConVarias,
  tableroQuimica,
  seccion,
  tableroSinMeta,
} from "../respuestas_tablero";

const q2026 = (r = tableroQuimica) => visibles(registrosDe(r), estadoInicial({ periodo: ["2026-1"] }));

describe("tablaDeSecciones de P8", () => {
  it("ordena por profesor descendente, calcula cada sección y la fila Total, y marca la meta", () => {
    const { filas, total } = tablaDeSecciones(q2026(), true, "profesor");
    expect(filas.map((f) => [f.etiqueta, f.profesores, f.promedio, f.porcentaje, f.enMeta])).toEqual([
      ["701", PROFESOR_UNO, 340, 1000, true],
      ["703", PROFESOR_TRES, 260, 600, false],
      ["702", PROFESOR_DOS, 320, 800, true],
    ]);
    expect([total.promedio, total.porcentaje]).toEqual([307, 800]);
  });

  it("nombra a una sección sin profesor «(En blanco)» y a una con dos, separados por coma", () => {
    const { filas } = tablaDeSecciones(q2026(tableroConVarias), true, "profesor");
    expect(filas.find((f) => f.etiqueta === "705")!.profesores).toBe("(En blanco)");
    expect(filas.find((f) => f.etiqueta === "706")!.profesores).toBe(`${PROFESOR_VARIAS}, ${PROFESOR_UNO}`);
  });

  it("deja sin veredicto a la sección sin meta y suma el total de todas las filas", () => {
    const { filas } = tablaDeSecciones(q2026(tableroSinMeta), true, "profesor");
    expect(filas.find((f) => f.etiqueta === "707")).toMatchObject({ porcentaje: 800, meta: null, enMeta: null });
  });

  it("suma logrados y calificados: 25 de 31 en el total y 13 de 16 en la 705", () => {
    const { filas, total } = tablaDeSecciones(q2026(tableroConTrece), true, "profesor");
    expect(total.porcentaje).toBe(806);
    expect(filas.find((f) => f.etiqueta === "705")!.porcentaje).toBe(813);
  });

  it("de P10 ordena por porcentaje descendente con los nulos al final y suma los alumnos aprobados", () => {
    const e = estadoInicial({ periodo: ["2026-2"], competencia: ["G4"] });
    const { filas, total } = tablaDeSecciones(visibles(registrosDe(tableroAmbiental), e), false, "porcentaje");
    expect(filas.map((f) => [f.etiqueta, f.aprobados, f.promedio, f.porcentaje])).toEqual([
      ["5674 · 401", 9, 330, 900],
      ["450002 · 413", 12, 307, 800],
      ["6511 · 401", 3, 280, 600],
    ]);
    expect([total.aprobados, total.promedio, total.porcentaje]).toEqual([24, 310, 800]);
  });
});

describe("columnasPorProfesorYPi de P8", () => {
  it("ordena a los profesores por su promedio de mayor a menor, con una columna por PI", () => {
    const columnas = columnasPorProfesorYPi(q2026(), []);
    expect(columnas.categorias.map((c) => [c.profesor, c.valores["6.1"]])).toEqual([
      [PROFESOR_UNO, 340],
      [PROFESOR_DOS, 320],
      [PROFESOR_TRES, 260],
    ]);
    expect(columnas.pis).toEqual(["6.1"]);
  });

  it("suma una sección con dos profesores a cada uno de los dos, y una sin profesor a «(En blanco)»", () => {
    const columnas = columnasPorProfesorYPi(q2026(tableroConVarias), []);
    const nombres = columnas.categorias.map((c) => c.profesor);
    expect(nombres).toContain(PROFESOR_VARIAS);
    expect(nombres).toContain("(En blanco)");
    // PROFESOR_UNO suma su 701 [0,0,3,2] y su 706 [0,1,2,2]: S = 17 + 16, N = 10, promedio 3,30.
    expect(columnas.categorias.find((c) => c.profesor === PROFESOR_UNO)!.valores["6.1"]).toBe(330);
    expect(columnas.categorias.find((c) => c.profesor === PROFESOR_VARIAS)!.valores["6.1"]).toBe(320);
  });

  it("con un profesor elegido solo dibuja a los elegidos aunque la sección tenga otro", () => {
    const e = estadoInicial({ periodo: ["2026-1"], profesor: [PROFESOR_UNO] });
    const enVista = visibles(registrosDe(tableroConVarias), e);
    expect(columnasPorProfesorYPi(enVista, [PROFESOR_UNO]).categorias.map((c) => c.profesor)).toEqual([PROFESOR_UNO]);
  });
});

describe("contarSecciones", () => {
  it("cuenta las aprobadas y las no aprobadas y deja fuera a las que no tienen veredicto", () => {
    expect(contarSecciones(q2026())).toEqual({ aprobadas: 2, noAprobadas: 1, porcentajeAprobadas: 6667, porcentajeNoAprobadas: 3333 });
    const sinMeta = contarSecciones(q2026(tableroSinMeta));
    expect(sinMeta.aprobadas + sinMeta.noAprobadas).toBe(3);
  });

  it("devuelve porcentajes nulos sin ninguna sección con veredicto", () => {
    expect(contarSecciones([])).toEqual({ aprobadas: 0, noAprobadas: 0, porcentajeAprobadas: null, porcentajeNoAprobadas: null });
  });
});

describe("porPeriodo", () => {
  it("resume cada periodo con su promedio, sus alumnos y sus secciones", () => {
    const todos = visibles(registrosDe(tableroQuimica), estadoInicial());
    const periodos = porPeriodo(todos);
    expect(periodos.map((p) => [p.periodo, p.promedio, p.aprobados, p.desaprobados])).toEqual([
      ["2025-1", 270, 6, 4],
      ["2025-2", 275, 8, 4],
      ["2026-1", 307, 12, 3],
    ]);
    expect(periodos.find((p) => p.periodo === "2026-1")).toMatchObject({ aprobadas: 2, noAprobadas: 1 });
  });
});

describe("tonosPorRango de P10", () => {
  it("corta en el mínimo más el 80 % del rango: con 60,0, 80,0 y 90,0 el corte es 84,0 y solo 90,0 va en el tramo alto", () => {
    expect(tonosPorRango([900, 800, 600])).toEqual(["rango-alto", "rango-bajo", "rango-bajo"]);
  });

  it("un valor exactamente en el corte va en el tramo alto", () => {
    // Mínimo 0, máximo 1000: el corte es 800.
    expect(tonosPorRango([1000, 800, 799, 0])).toEqual(["rango-alto", "rango-alto", "rango-bajo", "rango-bajo"]);
  });

  it("con una sola fila o con todas iguales, todas van en el tramo alto, y un nulo va sin color", () => {
    expect(tonosPorRango([700])).toEqual(["rango-alto"]);
    expect(tonosPorRango([700, 700, 700])).toEqual(["rango-alto", "rango-alto", "rango-alto"]);
    expect(tonosPorRango([null, 900, 100])).toEqual([null, "rango-alto", "rango-bajo"]);
    expect(tonosPorRango([null])).toEqual([null]);
    expect(tonosPorRango([])).toEqual([]);
  });
});

describe("ordenarPeriodos", () => {
  it("ordena de mayor a menor, deja los nulos al final y desempata con el periodo más reciente primero", () => {
    const base = { aprobadas: 0, noAprobadas: 0, porcentajeAprobadas: null, porcentajeNoAprobadas: null, aprobados: 0, desaprobados: 0 };
    const periodos = [
      { ...base, periodo: "2024-2", promedio: 300 },
      { ...base, periodo: "2025-1", promedio: null },
      { ...base, periodo: "2026-1", promedio: 300 },
      { ...base, periodo: "2025-2", promedio: 350 },
    ];
    expect(ordenarPeriodos(periodos, (p) => p.promedio).map((p) => p.periodo)).toEqual(["2025-2", "2026-1", "2024-2", "2025-1"]);
  });
});

describe("elegir de las pruebas", () => {
  it("el estado de ayuda elige un valor como un clic", () => {
    expect(elegir(estadoInicial(), "pi", "6.1").elegidos.pi).toEqual(["6.1"]);
  });
});

// Hallazgo 5: la tabla agrupa como Power BI, por lo que se ve (la etiqueta de la sección y el texto de sus profesores).
describe("tablaDeSecciones agrupa por lo que se ve", () => {
  it("la misma sección en varios periodos es una sola fila con los conteos sumados", () => {
    const todos = visibles(registrosDe(tableroQuimica), estadoInicial());
    const { filas, total } = tablaDeSecciones(todos, true, "profesor");
    // 701 con [0,1,2,2], [0,1,2,1] y [0,0,3,2]: S = 45, N = 14 y 12 de 14 en el nivel 3 o 4.
    // 702 con [1,2,2,0], [0,1,3,1] y [0,1,2,2]: S = 42, N = 15 y 10 de 15.
    expect(filas.filter((f) => f.etiqueta === "701").map((f) => [f.profesores, f.promedio, f.porcentaje, f.aprobados])).toEqual([[PROFESOR_UNO, 321, 857, 12]]);
    expect(filas.filter((f) => f.etiqueta === "702").map((f) => [f.profesores, f.promedio, f.porcentaje, f.aprobados])).toEqual([[PROFESOR_DOS, 280, 667, 10]]);
    // La 703 la dictan dos profesores en dos periodos: son dos filas, porque el texto de PROFESOR difiere.
    expect(filas.filter((f) => f.etiqueta === "703").map((f) => f.profesores)).toEqual([PROFESOR_TRES, PROFESOR_CUATRO]);
    expect(filas).toHaveLength(4);
    expect(new Set(filas.map((f) => f.clave)).size).toBe(4);
    // El Total no cambia: suma las filas de todos los periodos.
    expect(total.aprobados).toBe(12 + 10 + 1 + 3);
  });

  it("el rango de color de P10 cuenta cada fila agrupada una sola vez", () => {
    const todos = visibles(registrosDe(tableroQuimica), estadoInicial());
    const { filas } = tablaDeSecciones(todos, true, "porcentaje");
    expect(filas.map((f) => [f.etiqueta, f.porcentaje])).toEqual([
      ["701", 857],
      ["702", 667],
      ["703", 600],
      ["703", 333],
    ]);
  });
});

// Hallazgo 6: sin logrados en ninguna fila no hay alumnos aprobados ni desaprobados: son «sin dato» y no 0.
describe("alumnos aprobados sin logrados", () => {
  const PROFESOR = "Profesor Inventado Uno";
  const sinLogrados: RespuestaTablero = {
    carrera: { codigo: null, nombre: null },
    carreras: [{ codigo: "IND", nombre: "Industrial inventada" }],
    secciones: [
      seccion("2026-1", "99001001", "Curso Inventado", "414", [PROFESOR]),
      seccion("2025-2", "99001001", "Curso Inventado", "415", [PROFESOR]),
    ],
    // La 414 no trae nivel esperado ni logrados; la 415 llega a 4 de 5 con el nivel esperado 3.
    filas: [fila(0, [0, 2, 2, 1], { nivelEsperado: null, meta: null }), fila(1, [0, 1, 2, 2])],
  };

  it("la fila de una sección sin logrados no escribe 0 y el total suma solo las secciones con dato", () => {
    const { filas, total } = tablaDeSecciones(visibles(registrosDe(sinLogrados), estadoInicial()), true, "porcentaje");
    expect(filas.find((f) => f.etiqueta === "414")).toMatchObject({ aprobados: null, promedio: 280, porcentaje: null });
    expect(filas.find((f) => f.etiqueta === "415")).toMatchObject({ aprobados: 4 });
    expect(total.aprobados).toBe(4);
  });

  it("un periodo sin logrados en ninguna fila trae aprobados y desaprobados nulos, y otro con ellos los suma", () => {
    const periodos = porPeriodo(visibles(registrosDe(sinLogrados), estadoInicial()));
    expect(periodos.map((p) => [p.periodo, p.aprobados, p.desaprobados])).toEqual([
      ["2025-2", 4, 1],
      ["2026-1", null, null],
    ]);
  });

  it("sin ninguna fila con logrados, el total de aprobados también es nulo", () => {
    const solo414 = visibles(registrosDe(sinLogrados), estadoInicial({ periodo: ["2026-1"] }));
    expect(tablaDeSecciones(solo414, true, "porcentaje").total.aprobados).toBeNull();
  });

  it("ordenarPeriodos deja al final los periodos sin aprobados", () => {
    const periodos = porPeriodo(visibles(registrosDe(sinLogrados), estadoInicial()));
    expect(ordenarPeriodos(periodos, (p) => p.aprobados).map((p) => p.periodo)).toEqual(["2025-2", "2026-1"]);
  });
});
