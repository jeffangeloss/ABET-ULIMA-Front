// Spec 026, T793. El modelo de cada pantalla del tablero por rol (`armarPantalla`), con una prueba por cada fila R26 de la tabla de textos
// del plan que usa el modelo. Solo datos inventados (semillas de tests/respuestas_tablero.ts y las de este archivo). Todo esperado está escrito
// a mano con la aritmética del contrato 17.3 (porcentaje en décimas `floor((2000 L + C) / (2 C))`), y ninguno sale de la función que se
// prueba. Cada bloque dice la cuenta que hizo.
import { describe, expect, it } from "vitest";
import {
  armarPantalla,
  lineaDeCuenta,
  ROTULOS_DE_MOSAICOS,
  type ModeloDeLaPantalla,
  type Pieza,
  type PiezaAnidada,
  type PiezaDeBarras,
  type PiezaDeLinea,
  type PiezaDePequenos,
  type PiezaMeta,
} from "../../src/servicios/piezas_del_tablero";
import type { VistaDelTablero } from "../../src/servicios/rotulos";
import { estadoInicial, type Estado } from "../../src/servicios/segmentadores";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import {
  conIndicadores,
  fila,
  FISICA_999,
  ORGANICA_999,
  PROF,
  QUIMICA_999,
  seccion,
  tableroAmbientalConSo,
  tableroCarrera,
  tableroCarreraConUnCurso,
  tableroCursoConSinProfesorYCompartida,
  tableroCursoUnProfesor,
  tableroCursoVarios,
  tableroDelProfesor,
  tableroDelProfesorConNombres,
  tableroHistoricoDelCurso,
  tableroMetasDistintas,
  tableroProfesorConUnPeriodo,
  tableroQuimica,
  tableroUnoYTresProfesores,
  tableroVacio,
} from "../respuestas_tablero";

type Pantalla = "P8" | "P9" | "P10";

function armar(vista: VistaDelTablero, pantalla: Pantalla, respuesta: RespuestaTablero, estado: Estado = estadoInicial()): ModeloDeLaPantalla {
  return armarPantalla({ vista, pantalla, respuesta, estado });
}
const en = (...elegidos: Parameters<typeof estadoInicial>) => estadoInicial(...elegidos);
const ids = (m: ModeloDeLaPantalla) => m.piezas.map((p) => p.id);
function pieza<T extends Pieza["tipo"]>(m: ModeloDeLaPantalla, id: string, tipo: T): Extract<Pieza, { tipo: T }> {
  const p = m.piezas.find((x) => x.id === id);
  if (p === undefined || p.tipo !== tipo) throw new Error(`La pantalla no trae la pieza ${id} de tipo ${tipo}: trae ${ids(m).join(", ")}`);
  return p as Extract<Pieza, { tipo: T }>;
}
const meta = (m: ModeloDeLaPantalla): PiezaMeta => pieza(m, "meta", "meta");
const etiquetas = (p: PiezaDeBarras | PiezaAnidada) => p.filas.map((f) => f.etiqueta);

/** Niveles de 100 calificados con `n` en el nivel 3. */
const de100 = (n: number): [number, number, number, number] => [0, 100 - n, n, 0];

/** Una respuesta de un profesor o de un curso con las secciones y las filas dadas y la lista `indicadores`. */
function resp(secciones: ReturnType<typeof seccion>[], filas: ReturnType<typeof fila>[], carrera = { codigo: null as string | null, nombre: null as string | null }): RespuestaTablero {
  return conIndicadores({ carrera, carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }], secciones, filas });
}
const IND = { carrera: "IND", so: 4 };

/** Una sección de 999101 en 2026-1 con dos PI de 100 calificados y `logradas` de 200 en total, repartidas casi por igual. */
function conLogradas(logradas: number): RespuestaTablero {
  const a = Math.ceil(logradas / 2);
  return resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(a), { ...IND, pi: "4.1" }), fila(0, de100(logradas - a), { ...IND, pi: "4.2" })]);
}

describe("US-346 · R26-005 a R26-009, la tarjeta de la meta", () => {
  it.each([
    // 149 de 200 es floor((298000 + 200) / 400) = 745, o sea 74,5 %, y la meta es 800: faltan 55 décimas.
    { logradas: 149, cifra: "74,5 %", distancia: "Faltan 5,5 puntos para la meta.", estado: "Debajo de la meta", enMeta: false },
    // 168 de 200 es (336000 + 200) / 400 = 840,5, o sea 84,0 %: sobra 40 décimas.
    { logradas: 168, cifra: "84,0 %", distancia: "Supera la meta por 4,0 puntos.", estado: "En la meta", enMeta: true },
    // 160 de 200 es (320000 + 200) / 400 = 800,5, o sea 80,0 %: justo.
    { logradas: 160, cifra: "80,0 %", distancia: "Llega justo a la meta.", estado: "En la meta", enMeta: true },
  ])("R26-007 a R26-009 · con $logradas de 200 la tarjeta dice «$distancia»", ({ logradas, cifra, distancia, estado, enMeta }) => {
    const t = meta(armar("PROFESOR", "P8", conLogradas(logradas), en({ periodo: ["2026-1"] })));
    expect(t.cifra).toBe(cifra);
    expect(t.distancia).toBe(distancia);
    expect(t.estado).toBe(estado);
    expect(t.enMeta).toBe(enMeta);
    expect(t.metaDecimas).toBe(800);
    // No escribe un conteo de alumnos ni de calificaciones que faltan.
    expect(t.distancia).not.toMatch(/alumno|calificaci/);
  });

  it("R26-005 y R26-006 · con varios PI se titula «Calificaciones…» y el denominador dice que cada alumno cuenta una vez por indicador", () => {
    const t = meta(armar("PROFESOR", "P8", conLogradas(149)));
    expect(t.titulo).toBe("Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)");
    expect(t.denominador).toBe("149 de 200 calificaciones, cada alumno cuenta una vez por indicador");
    expect(t.titulo).not.toMatch(/^Alumnos/);
  });

  it("R26-005, R26-007 y R26-037 · con un solo PI se titula «Alumnos…», dice «18 de 25 alumnos» y cuántos alumnos más faltan", () => {
    // 18 de 25 es (36000 + 25) / 50 = 720,5, o sea 72,0 %: faltan 80 décimas. La meta pide ceil(25 · 1599 / 2000) = ceil(19,99) = 20, o sea 2 más.
    const r = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, [1, 6, 10, 8], { ...IND, pi: "4.1" })]);
    const t = meta(armar("CURSO", "P8", r));
    expect(t.titulo).toBe("Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)");
    expect(t.denominador).toBe("18 de 25 alumnos");
    expect(t.distancia).toBe("Faltan 8,0 puntos para la meta, 2 alumnos más con nivel 3 o 4.");
  });

  it("R26-007 · con un solo alumno más lo dice en singular, y con varios PI nunca escribe alumnos más", () => {
    // 79 de 100 es (158000 + 100) / 200 = 790,5, o sea 79,0 %. Pide 80 de 100: 1 alumno.
    const uno = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(79), { ...IND, pi: "4.1" })]);
    expect(meta(armar("CURSO", "P8", uno)).distancia).toBe("Faltan 1,0 puntos para la meta, 1 alumno más con nivel 3 o 4.");
    expect(meta(armar("PROFESOR", "P8", conLogradas(149))).distancia).not.toMatch(/alumnos? más/);
  });

  it("R26-037 · un solo alumno y una sola calificación se escriben en singular", () => {
    const uno = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, [0, 0, 1, 0], { ...IND, pi: "4.1" })]);
    expect(meta(armar("CURSO", "P8", uno)).denominador).toBe("1 de 1 alumno");
  });

  it("Un 79,95 % se escribe 80,0 % y llega a la meta, y su fila no dice cuántos faltan", () => {
    // 1599 de 2000: (3198000 + 2000) / 4000 = 800. El PI 4.2 llega con 100 de 100 y hace que haya pieza por indicador.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, [0, 401, 1599, 0], { ...IND, pi: "4.1" }), fila(0, [0, 0, 100, 0], { ...IND, pi: "4.2" })],
    );
    const m = armar("PROFESOR", "P8", r);
    const fila41 = pieza(m, "por-pi", "barras").filas.find((f) => f.etiqueta === "PI 4.1")!;
    expect(fila41.cifra).toBe("80,0 %");
    expect(fila41.enMeta).toBe(true);
    expect(fila41.faltan).toBeNull();
  });

  it("R26-027 y AD-445 · con metas distintas la tarjeta lo dice y no dibuja marca, estado ni distancia, y ninguna otra pieza dibuja marca", () => {
    const m = armar("CURSO", "P8", tableroMetasDistintas);
    const t = meta(m);
    expect(t.metasDistintas).toBe("Los resultados elegidos tienen metas distintas. Elija un curso o un periodo.");
    expect(t.metaDecimas).toBeNull();
    expect(t.estado).toBeNull();
    expect(t.enMeta).toBeNull();
    expect(t.distancia).toBeNull();
    expect(t.lineas).toEqual([]);
    expect(m.leyenda).toBeNull();
    for (const p of m.piezas) {
      if (p.tipo === "barras" || p.tipo === "anidada") {
        expect(p.metaDecimas).toBeNull();
        for (const f of p.filas) {
          expect(f.enMeta).toBeNull();
          expect(f.estado).toBeNull();
          expect(f.faltan).toBeNull();
        }
      }
    }
  });

  it("Con una sola meta, o sin metas distintas, la tarjeta no escribe el texto de R26-027", () => {
    expect(meta(armar("CURSO", "P8", tableroCursoVarios)).metasDistintas).toBeNull();
  });
});

describe("US-346 · el resumen del profesor", () => {
  const P8 = (estado: Estado = en({ periodo: ["2026-1"] }), respuesta = tableroDelProfesor) => armar("PROFESOR", "P8", respuesta, estado);

  it("Las piezas, en orden: la tarjeta, una barra por sección y una por PI", () => {
    expect(ids(P8())).toEqual(["meta", "por-seccion", "por-pi"]);
  });

  it("La tarjeta suma las filas de 2026-1: 99 de 125 calificaciones, 79,2 % y 0,8 puntos de la meta", () => {
    // 18 + 22 + 24 + 20 + 15 = 99 de 125. (198000 + 125) / 250 = 792,5, o sea 79,2 %. 800 - 792 = 8 décimas.
    const t = meta(P8());
    expect(t.cifra).toBe("79,2 %");
    expect(t.denominador).toBe("99 de 125 calificaciones, cada alumno cuenta una vez por indicador");
    expect(t.distancia).toBe("Faltan 0,8 puntos para la meta.");
  });

  it("R26-010 · la línea de la tarjeta cuenta las secciones que llegaron, en singular cuando es una", () => {
    // 701: 64 de 75, (128000 + 75) / 150 = 853,8, 85,3 %. 702: 35 de 50, (70000 + 50) / 100 = 700,5, 70,0 %.
    expect(meta(P8()).lineas).toEqual(["1 de 2 secciones llegó a la meta."]);
  });

  it("R26-014 y R26-012 · la pieza por sección va de más lejos a más cerca de la meta y su título nombra la sección más lejana sin su cifra", () => {
    const p = pieza(P8(), "por-seccion", "barras");
    expect(etiquetas(p)).toEqual(["Sección 702", "Sección 701"]);
    expect(p.filas.map((f) => f.cifra)).toEqual(["70,0 %", "85,3 %"]);
    expect(p.filas.map((f) => f.estado)).toEqual(["Debajo de la meta", "En la meta"]);
    expect(p.titulo).toBe("La sección 702 es la más lejana de la meta");
    expect(p.titulo).not.toMatch(/70,0|%/);
    expect(p.subtitulo).toBe("De menor a mayor porcentaje");
    expect(p.metaDecimas).toBe(800);
  });

  it("R26-014, R26-013 y R26-033 · la pieza por PI nombra el más bajo, ordena de menor a mayor y dice cuántos alumnos con nivel 3 o 4 faltan", () => {
    // 4.1: 38 de 50 es (76000 + 50) / 100 = 760,5, 76,0 %, y pide ceil(50 · 1599 / 2000) = 40, o sea 2. 4.2: 37 de 50 es 74,0 % y faltan 3.
    // 4.3: 24 de 25 es (48000 + 25) / 50 = 960,5, 96,0 %.
    const p = pieza(P8(), "por-pi", "barras");
    expect(etiquetas(p)).toEqual(["PI 4.2", "PI 4.1", "PI 4.3"]);
    expect(p.filas.map((f) => f.cifra)).toEqual(["74,0 %", "76,0 %", "96,0 %"]);
    expect(p.filas.map((f) => f.faltan)).toEqual(["faltan 3 alumnos con nivel 3 o 4", "faltan 2 alumnos con nivel 3 o 4", null]);
    expect(p.titulo).toBe("El PI 4.2 es el más bajo");
    expect(p.subtitulo).toBe("De menor a mayor porcentaje");
  });

  it("R26-033 · un solo alumno que falta se escribe «falta 1 alumno con nivel 3 o 4»", () => {
    // 15 de 20 en 4.1 es (30000 + 20) / 40 = 750,5, 75,0 %. Pide ceil(20 · 1599 / 2000) = 16, o sea 1.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, [0, 5, 15, 0], { ...IND, pi: "4.1" }), fila(0, [0, 0, 20, 0], { ...IND, pi: "4.2" })],
    );
    expect(pieza(armar("PROFESOR", "P8", r), "por-pi", "barras").filas.find((f) => f.etiqueta === "PI 4.1")?.faltan).toBe("falta 1 alumno con nivel 3 o 4");
  });

  it("AD-442 · los faltantes de un PI salen de sus calificaciones sumadas y no de sumar los de cada sección", () => {
    // 6 de 10 y 9 de 10 en el PI 4.1: 15 de 20 es 75,0 %, pide 16, falta 1. Por sección: pedía 8 de 10 en cada una, o sea 2 y 0, que suman 2.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999101", QUIMICA_999, "702", [])],
      [
        fila(0, [0, 4, 6, 0], { ...IND, pi: "4.1" }),
        fila(1, [0, 1, 9, 0], { ...IND, pi: "4.1" }),
        fila(0, [0, 0, 10, 0], { ...IND, pi: "4.2" }),
        fila(1, [0, 0, 10, 0], { ...IND, pi: "4.2" }),
      ],
    );
    const f41 = pieza(armar("PROFESOR", "P8", r), "por-pi", "barras").filas.find((f) => f.etiqueta === "PI 4.1")!;
    expect(f41.cifra).toBe("75,0 %");
    expect(f41.faltan).toBe("falta 1 alumno con nivel 3 o 4");
    expect(f41.faltan).not.toBe("faltan 2 alumnos con nivel 3 o 4");
  });

  it("Los faltantes solo van en las filas de un PI: ninguna fila de sección, de curso, de profesor ni de SO los lleva", () => {
    for (const [vista, respuesta, estado] of [
      ["PROFESOR", tableroDelProfesor, en({ periodo: ["2026-1"] })],
      ["CURSO", tableroCursoVarios, en()],
      ["CARRERA", tableroCarrera, en()],
    ] as const) {
      for (const p of armar(vista, "P8", respuesta, estado).piezas) {
        if ((p.tipo === "barras" || p.tipo === "anidada") && p.id !== "por-pi") for (const f of p.filas) expect(f.faltan, `${vista} ${p.id} ${f.etiqueta}`).toBeNull();
      }
    }
  });

  it("Un PI sin calificaciones dice «Sin datos», no dibuja barra y no dice cuántos faltan", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, de100(70), { ...IND, pi: "4.1" }), fila(0, [0, 0, 0, 0], { ...IND, pi: "4.5" })],
    );
    const f45 = pieza(armar("PROFESOR", "P8", r), "por-pi", "barras").filas.find((f) => f.etiqueta === "PI 4.5")!;
    expect(f45.cifra).toBe("Sin datos");
    expect(f45.decimas).toBeNull();
    expect(f45.faltan).toBeNull();
    expect(f45.enMeta).toBeNull();
  });

  it("Con una sola sección no hay pieza por sección ni línea de secciones, y el título habla en singular", () => {
    const m = P8(en({ periodo: ["2026-1"], seccion: ["999101|701"] }));
    expect(ids(m)).toEqual(["meta", "por-pi"]);
    expect(meta(m).lineas).toEqual([]);
    expect(m.titulo).toBe("Resumen de mi sección");
    // 701: 64 de 75 es 85,3 %, y el PI 4.1 con 18 de 25 pide 20, o sea 2, como dice el feature.
    expect(meta(m).distancia).toBe("Supera la meta por 5,3 puntos.");
    const p = pieza(m, "por-pi", "barras");
    expect(etiquetas(p)).toEqual(["PI 4.1", "PI 4.2", "PI 4.3"]);
    expect(p.filas[0].faltan).toBe("faltan 2 alumnos con nivel 3 o 4");
    expect(p.filas[2].faltan).toBeNull();
    expect(p.titulo).toBe("El PI 4.1 es el más bajo");
  });

  it("R26-031 · con dos o más secciones el título es «Resumen de mis secciones»", () => {
    expect(P8().titulo).toBe("Resumen de mis secciones");
  });

  it("Con dos periodos elegidos hay una barra por sección con su periodo", () => {
    const p = pieza(P8(en({ periodo: ["2025-1", "2026-1"] })), "por-seccion", "barras");
    expect(etiquetas(p)).toEqual(["Sección 702 · 2026-1", "Sección 601 · 2025-1", "Sección 701 · 2026-1"]);
    // 601 es 15 de 20, 75,0 %.
    expect(p.filas.map((f) => f.cifra)).toEqual(["70,0 %", "75,0 %", "85,3 %"]);
  });

  it("Con un solo PI elegido no hay pieza por indicador y la tarjeta habla de alumnos", () => {
    // 4.1 en 2026-1: 18 de 25 y 20 de 25, 38 de 50, 76,0 %, que pide 40: 2 alumnos más.
    const m = P8(en({ periodo: ["2026-1"], pi: ["4.1"] }));
    expect(ids(m)).toEqual(["meta", "por-seccion"]);
    expect(meta(m).titulo).toBe("Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)");
    expect(meta(m).denominador).toBe("38 de 50 alumnos");
    expect(meta(m).distancia).toBe("Faltan 4,0 puntos para la meta, 2 alumnos más con nivel 3 o 4.");
  });

  it("R26-020 · la línea de contexto dice el curso, el periodo y las secciones, sin el nombre del profesor", () => {
    expect(P8().contexto).toBe("Química General, periodo 2026-1, secciones 701 y 702.");
    expect(P8(en({ periodo: ["2026-1"], seccion: ["999101|701"] })).contexto).toBe("Química General, periodo 2026-1, sección 701.");
  });

  it("El riel del profesor ofrece solo periodo y PI, con los rótulos de R26-023", () => {
    const m = P8();
    expect(m.mosaicos).toEqual(["periodo", "pi"]);
    expect(m.mosaicos.map((s) => ROTULOS_DE_MOSAICOS[s])).toEqual(["AÑO, CICLO", "PI"]);
    expect(armar("PROFESOR", "P9", tableroDelProfesor).mosaicos).toEqual(["periodo", "pi"]);
  });
});

describe("US-345 y AD-454 · el profesor no ve nombres, SO ni competencias", () => {
  const pantallas: Pantalla[] = ["P8", "P9", "P10"];

  it.each(pantallas)("%s · aunque un Back mal hecho mande nombres de docentes, el modelo del profesor no escribe ninguno", (pantalla) => {
    const m = armar("PROFESOR", pantalla, tableroDelProfesorConNombres);
    const texto = JSON.stringify(m);
    expect(texto).not.toContain("Profesor Inventado");
    expect(texto).not.toContain("Ajeno");
    expect(texto).not.toContain("Sin profesor asignado");
  });

  it("La prueba de arriba es sensible: la vista de la coordinación del curso sí escribe los nombres de los mismos datos", () => {
    expect(JSON.stringify(armar("CURSO", "P8", tableroDelProfesorConNombres))).toContain("Profesor Inventado Uno");
  });

  it("Ninguna pieza del profesor lleva SO ni competencias, y el riel no ofrece profesor, sección, curso, nivel ni competencia", () => {
    const texto = JSON.stringify(armar("PROFESOR", "P8", tableroDelProfesor, en({ periodo: ["2026-1"] }))).replace("leyendaDeCompetencias", "");
    expect(texto).not.toMatch(/SO \d/);
    expect(texto).not.toMatch(/Competencia/);
    for (const s of ["profesor", "seccion", "curso", "nivel", "competencia", "so"] as const) expect(armar("PROFESOR", "P8", tableroDelProfesor).mosaicos).not.toContain(s);
    expect(armar("PROFESOR", "P8", tableroDelProfesor).leyendaDeCompetencias).toBe(false);
  });

  it("El globo de un PI del profesor trae solo la descripción del PI, y la de un SO nunca aparece", () => {
    const p = pieza(armar("PROFESOR", "P8", tableroDelProfesor, en({ periodo: ["2026-1"] })), "por-pi", "barras");
    expect(p.filas.map((f) => f.descripcion)).toEqual([
      ["PI 4.2. Descripción inventada del PI 4.2."],
      ["PI 4.1. Descripción inventada del PI 4.1."],
      ["PI 4.3. Descripción inventada del PI 4.3."],
    ]);
  });
});

describe("US-348 · el resumen del curso con varios profesores", () => {
  const P8 = (estado: Estado = en({ periodo: ["2026-1"] }), respuesta = tableroCursoVarios) => armar("CURSO", "P8", respuesta, estado);

  it("Las piezas, en orden: la tarjeta, una barra por PI y «Por profesor y sección»", () => {
    expect(ids(P8())).toEqual(["meta", "por-pi", "por-profesor-y-seccion"]);
    expect(pieza(P8(), "por-profesor-y-seccion", "anidada").nombre).toBe("Por profesor y sección");
  });

  it("R26-021 y R26-022 · el título de la pantalla y la línea de contexto del curso", () => {
    expect(P8().titulo).toBe("Resumen del curso");
    expect(P8().contexto).toBe("Química General, periodo 2026-1, con 8 secciones y 4 profesores.");
  });

  it("R26-010 · la tarjeta cuenta 3 de 8 secciones, con 76,5 % y 3,5 puntos de la meta", () => {
    // Secciones de 200: 136, 144, 152, 152, 168, 168, 160, 144. Llegan 168, 168 y 160. En total 1224 de 1600: (2448000 + 1600) / 3200 = 765,5.
    const t = meta(P8());
    expect(t.lineas).toEqual(["3 de 8 secciones llegaron a la meta."]);
    expect(t.cifra).toBe("76,5 %");
    expect(t.denominador).toBe("1224 de 1600 calificaciones, cada alumno cuenta una vez por indicador");
    expect(t.distancia).toBe("Faltan 3,5 puntos para la meta.");
  });

  it("AD-444 y J-210 · los profesores van de más lejos a más cerca de la meta y el empate va por nombre, con sus secciones debajo", () => {
    // Uno 280 de 400 (70,0 %), Dos y Tres 152 de 200 (76,0 %), Cuatro 640 de 800 (80,0 %).
    const p = pieza(P8(), "por-profesor-y-seccion", "anidada");
    expect(p.filas.map((f) => [f.etiqueta, f.nivel, f.cifra])).toEqual([
      ["Profesor Inventado Uno", 0, "70,0 %"],
      ["Sección 301", 1, "68,0 %"],
      ["Sección 302", 1, "72,0 %"],
      ["Profesor Inventado Dos, sección 303", 0, "76,0 %"],
      ["Profesor Inventado Tres, sección 304", 0, "76,0 %"],
      ["Profesor Inventado Cuatro", 0, "80,0 %"],
      ["Sección 308", 1, "72,0 %"],
      ["Sección 307", 1, "80,0 %"],
      ["Sección 305", 1, "84,0 %"],
      ["Sección 306", 1, "84,0 %"],
    ]);
    expect(p.subtitulo).toBe("De menor a mayor porcentaje, con las secciones de cada profesor debajo");
    expect(p.titulo).toBe("Profesor Inventado Uno es el más lejano de la meta");
    expect(p.titulo).not.toMatch(/70,0|%/);
  });

  it("Ninguna fila de profesor o de sección dice «faltan»", () => {
    const p = pieza(P8(), "por-profesor-y-seccion", "anidada");
    expect(p.filas.every((f) => f.faltan === null)).toBe(true);
    expect(`${p.titulo} ${p.subtitulo}`).not.toMatch(/falta/);
  });

  it("La pieza por PI del curso de 8 secciones: 4.2 con 580 de 800 es 72,5 % y faltan 60 alumnos", () => {
    // 4.1: 644 de 800 es (1288000 + 800) / 1600 = 805,5, 80,5 %. 4.2: (1160000 + 800) / 1600 = 725,5. Pide ceil(800 · 1599 / 2000) = 640.
    const p = pieza(P8(), "por-pi", "barras");
    expect(p.filas.map((f) => [f.etiqueta, f.cifra, f.faltan])).toEqual([
      ["PI 4.2", "72,5 %", "faltan 60 alumnos con nivel 3 o 4"],
      ["PI 4.1", "80,5 %", null],
    ]);
    expect(p.titulo).toBe("El PI 4.2 es el más bajo");
  });

  it("El riel de la coordinación del curso ofrece periodo, PI, profesor y sección", () => {
    expect(P8().mosaicos).toEqual(["periodo", "pi", "profesor", "seccion"]);
    expect(armar("CURSO", "P9", tableroCursoVarios).mosaicos).toEqual(["periodo", "pi", "profesor"]);
    expect(P8().leyendaDeCompetencias).toBe(false);
  });

  it("R26-024 · una sección sin profesor sale como «Sin profesor asignado, sección 309» y cuenta como un grupo más", () => {
    const m = P8(en({ periodo: ["2026-1"] }), tableroCursoConSinProfesorYCompartida);
    const p = pieza(m, "por-profesor-y-seccion", "anidada");
    const raiz = p.filas.filter((f) => f.nivel === 0).map((f) => f.etiqueta);
    expect(raiz).toContain("Sin profesor asignado, sección 309");
    // Uno, Dos, Tres, Cuatro y el grupo sin profesor son cinco grupos. La línea de contexto cuenta solo los cuatro nombres reales.
    expect(raiz).toHaveLength(5);
    expect(m.contexto).toBe("Química General, periodo 2026-1, con 10 secciones y 4 profesores.");
    const i = p.filas.findIndex((f) => f.etiqueta === "Sin profesor asignado, sección 309");
    expect(p.filas[i + 1]?.nivel === 1).toBe(false);
  });

  it("Una sección con dos profesores sale debajo de los dos", () => {
    const p = pieza(P8(en({ periodo: ["2026-1"] }), tableroCursoConSinProfesorYCompartida), "por-profesor-y-seccion", "anidada");
    const debajo = (profesor: string) => {
      const i = p.filas.findIndex((f) => f.nivel === 0 && f.etiqueta.startsWith(profesor));
      const hijas: string[] = [];
      for (let k = i + 1; k < p.filas.length && p.filas[k].nivel === 1; k++) hijas.push(p.filas[k].etiqueta);
      return hijas;
    };
    expect(debajo("Profesor Inventado Uno")).toContain("Sección 310");
    expect(debajo("Profesor Inventado Cuatro")).toContain("Sección 310");
    expect(debajo("Profesor Inventado Dos")).not.toContain("Sección 310");
  });
});

describe("US-349 y AD-441 · un curso con un solo profesor se ve como curso", () => {
  const P8 = (respuesta: RespuestaTablero, estado: Estado) => armar("CURSO", "P8", respuesta, estado);

  it("R26-021 · dos secciones del mismo profesor no traen «Por profesor y sección» sino una barra por sección, y la línea nombra al profesor", () => {
    // 801: 78 de 100 y 802: 74 de 100 en 2026-1. 152 de 200 es 76,0 %, pide 160: faltan 8 alumnos.
    const m = P8(tableroCursoUnProfesor, en({ periodo: ["2026-1"] }));
    expect(ids(m)).toEqual(["meta", "por-seccion"]);
    expect(m.contexto).toBe("Química Orgánica, periodo 2026-1, 2 secciones, las dos de Profesor Inventado Uno.");
    expect(etiquetas(pieza(m, "por-seccion", "barras"))).toEqual(["Sección 802", "Sección 801"]);
    expect(meta(m).distancia).toBe("Faltan 4,0 puntos para la meta, 8 alumnos más con nivel 3 o 4.");
    expect(meta(m).lineas).toEqual(["Ninguna de las 2 secciones llegó a la meta."]);
    expect(m.mosaicos).toEqual(["periodo", "pi", "seccion"]);
  });

  it("Elegir un profesor en el riel cambia la vista a la del curso y el mosaico del profesor sigue ahí para quitarlo", () => {
    const m = P8(tableroCursoVarios, en({ periodo: ["2026-1"], profesor: [PROF.cuatro] }));
    expect(ids(m)).toEqual(["meta", "por-seccion", "por-pi"]);
    expect(etiquetas(pieza(m, "por-seccion", "barras"))).toEqual(["Sección 308", "Sección 307", "Sección 305", "Sección 306"]);
    expect(m.contexto).toBe("Química General, periodo 2026-1, 4 secciones, las 4 de Profesor Inventado Cuatro.");
    expect(m.mosaicos).toContain("profesor");
  });

  it("Un periodo con un profesor y otro con tres cambian de vista al elegirlos", () => {
    const solo = P8(tableroUnoYTresProfesores, en({ periodo: ["2025-1"] }));
    expect(ids(solo)).not.toContain("por-profesor-y-seccion");
    // Con un solo profesor en las filas, el riel no ofrece el mosaico del profesor.
    expect(solo.mosaicos).not.toContain("profesor");
    const tres = P8(tableroUnoYTresProfesores, en({ periodo: ["2026-1"] }));
    expect(ids(tres)).toContain("por-profesor-y-seccion");
    expect(tres.mosaicos).toContain("profesor");
  });

  it("Una sección sin profesor junto a la de un profesor da dos grupos", () => {
    const m = P8(tableroCursoConSinProfesorYCompartida, en({ periodo: ["2026-1"], seccion: ["999101|301", "999101|309"] }));
    const p = pieza(m, "por-profesor-y-seccion", "anidada");
    // La 301 de Profesor Inventado Uno es 136 de 200, 68,0 %, y la 309 sin profesor es 80 de 100, 80,0 %.
    expect(p.filas.map((f) => f.etiqueta)).toEqual(["Profesor Inventado Uno, sección 301", "Sin profesor asignado, sección 309"]);
  });

  it("Dos secciones del mismo profesor y una sin profesor siguen siendo dos grupos y no un solo profesor", () => {
    const m = P8(tableroCursoConSinProfesorYCompartida, en({ periodo: ["2026-1"], seccion: ["999101|301", "999101|302", "999101|309"] }));
    expect(ids(m)).toContain("por-profesor-y-seccion");
  });

  it("R26-032 y AD-453 · el histórico del curso con un solo profesor se titula «Histórico del curso», y con varios «Histórico por profesor»", () => {
    expect(armar("CURSO", "P9", tableroCursoUnProfesor).titulo).toBe("Histórico del curso");
    expect(armar("CURSO", "P9", tableroCursoVarios).titulo).toBe("Histórico por profesor");
    expect(armar("CURSO", "P8", tableroCursoVarios).titulo).toBe("Resumen del curso");
  });
});

describe("US-351 a US-353 · la coordinación de la carrera", () => {
  const P8 = (estado: Estado = en({ periodo: ["2026-1"] }), respuesta = tableroCarrera) => armar("CARRERA", "P8", respuesta, estado);

  it("R26-004 · sin curso elegido los títulos son «Resumen de la carrera» e «Histórico por curso»", () => {
    expect(P8().titulo).toBe("Resumen de la carrera");
    expect(armar("CARRERA", "P9", tableroCarrera).titulo).toBe("Histórico por curso");
  });

  it("R26-022 · la línea de contexto dice el alcance de la carrera", () => {
    expect(P8().contexto).toBe(
      "Ingeniería Industrial, periodo 2026-1. Cubre los 3 cursos con resultados, con 15 secciones y 11 profesores.",
    );
  });

  it("R26-022 · con un solo curso habla en singular y la tarjeta no cuenta cursos", () => {
    const m = P8(en({ periodo: ["2026-1"] }), tableroCarreraConUnCurso);
    expect(m.contexto).toBe(
      "Ingeniería Industrial, periodo 2026-1. Cubre el único curso con resultados, con 5 secciones y 5 profesores.",
    );
    expect(meta(m).lineas).toEqual(["4 de 5 secciones llegaron a la meta."]);
  });

  it("R26-011 y R26-010 · la tarjeta cuenta 1 de 3 cursos y 7 de 15 secciones, con 75,3 % y 4,7 puntos de la meta", () => {
    // Cursos: 1230, 1110 y 1050 de 1500 (82,0, 74,0 y 70,0 %). Secciones que llegan: 4, 2 y 1. Total 3390 de 4500: (6780000 + 4500) / 9000 = 753,8.
    const t = meta(P8());
    expect(t.lineas).toEqual(["1 de 3 cursos llegó a la meta.", "7 de 15 secciones llegaron a la meta."]);
    expect(t.cifra).toBe("75,3 %");
    expect(t.distancia).toBe("Faltan 4,7 puntos para la meta.");
    expect(t.denominador).toBe("3390 de 4500 calificaciones, cada alumno cuenta una vez por curso e indicador");
  });

  it("Las piezas sin curso elegido: la tarjeta, una barra por curso y «SO y sus indicadores»", () => {
    expect(ids(P8())).toEqual(["meta", "por-curso", "so-y-pi"]);
  });

  it("AD-444 · los cursos van de más lejos a más cerca de la meta, con el nombre del curso y su título sin cifras", () => {
    const p = pieza(P8(), "por-curso", "barras");
    expect(p.filas.map((f) => [f.etiqueta, f.cifra, f.estado])).toEqual([
      ["Termodinámica Inventada", "70,0 %", "Debajo de la meta"],
      ["Mecánica Inventada", "74,0 %", "Debajo de la meta"],
      [FISICA_999, "82,0 %", "En la meta"],
    ]);
    expect(p.titulo).toBe("Termodinámica Inventada es el curso más lejano de la meta");
    expect(p.subtitulo).toBe("De menor a mayor porcentaje");
  });

  it("US-352 · «SO y sus indicadores» lleva los PI de cada SO debajo, con sus descripciones, y un SO con un solo PI es una sola fila", () => {
    // PI 1.1: 980 de 1500 (65,3 %), 1.2: 1130 (75,3 %), 4.1: 1280 (85,3 %). SO 1: 2110 de 3000, (4220000 + 3000) / 6000 = 703,8, 70,3 %.
    const p = pieza(P8(), "so-y-pi", "anidada");
    expect(p.filas.map((f) => [f.etiqueta, f.nivel, f.cifra])).toEqual([
      ["SO 1", 0, "70,3 %"],
      ["PI 1.1", 1, "65,3 %"],
      ["PI 1.2", 1, "75,3 %"],
      ["SO 4 (PI 4.1)", 0, "85,3 %"],
    ]);
    expect(p.filas.map((f) => f.descripcion)).toEqual([
      ["SO 1. Descripción inventada del SO 1."],
      ["PI 1.1. Descripción inventada del PI 1.1."],
      ["PI 1.2. Descripción inventada del PI 1.2."],
      ["SO 4. Descripción inventada del SO 4.", "PI 4.1. Descripción inventada del PI 4.1."],
    ]);
    expect(p.titulo).toBe("El SO 1 es el más bajo");
    expect(p.subtitulo).toBe("De menor a mayor porcentaje, con los PI de cada SO debajo");
    expect(p.filas.every((f) => f.faltan === null)).toBe(true);
  });

  it("R26-023 y J-209 · sin curso elegido el riel ofrece el curso y no el profesor ni la sección, y trae la leyenda de competencias", () => {
    const m = P8();
    expect(m.mosaicos).toEqual(["curso", "periodo", "pi", "nivel", "competencia"]);
    expect(m.mosaicos.map((s) => ROTULOS_DE_MOSAICOS[s])).toEqual(["CURSO", "AÑO, CICLO", "PI", "Nivel del curso en el plan", "Competencia"]);
    expect(m.leyendaDeCompetencias).toBe(true);
    expect(armar("CARRERA", "P9", tableroCarrera).mosaicos).toEqual(["curso", "periodo", "pi"]);
    expect(armar("CARRERA", "P9", tableroCarrera).leyendaDeCompetencias).toBe(false);
  });

  it("Con un solo PI elegido no hay pieza por SO ni por PI", () => {
    expect(ids(P8(en({ periodo: ["2026-1"], pi: ["4.1"] })))).toEqual(["meta", "por-curso"]);
  });

  it("US-353 · con un curso elegido trae la tarjeta, «SO y sus indicadores» y «Por profesor y sección», y el riel suma profesor y sección", () => {
    const m = P8(en({ periodo: ["2026-1"], curso: ["999103"] }));
    expect(ids(m)).toEqual(["meta", "so-y-pi", "por-profesor-y-seccion"]);
    expect(m.titulo).toBe("Resumen del curso");
    expect(m.mosaicos).toEqual(["curso", "periodo", "pi", "nivel", "competencia", "profesor", "seccion"]);
    expect(m.contexto).toBe("Ingeniería Industrial, Física I, periodo 2026-1, con 5 secciones y 5 profesores.");
    // Secciones de 999103: 270, 255, 240, 240 y 225 de 300. Llegan 90,0, 85,0, 80,0 y 80,0, no 75,0. El curso: 1230 de 1500, 82,0 %.
    const t = meta(m);
    expect(t.lineas).toEqual(["4 de 5 secciones llegaron a la meta."]);
    expect(t.distancia).toBe("Supera la meta por 2,0 puntos.");
    const p = pieza(m, "por-profesor-y-seccion", "anidada");
    expect(p.filas[0]).toMatchObject({ etiqueta: "Profesor Inventado Cinco, sección 305", cifra: "75,0 %" });
    expect(p.titulo).toBe("Profesor Inventado Cinco, sección 305, es el más lejano de la meta");
  });

  it("Con un curso elegido el histórico se titula como el del curso y el riel suma el profesor", () => {
    const m = armar("CARRERA", "P9", tableroCarrera, en({ periodo: ["2026-1"], curso: ["999103"] }));
    expect(m.titulo).toBe("Histórico por profesor");
    expect(m.mosaicos).toEqual(["curso", "periodo", "pi", "profesor"]);
  });

  it("R26-014 · con una sola fila de curso, el título dice si está debajo de la meta", () => {
    // 74 de 100 es (148000 + 100) / 200 = 740,5, 74,0 %.
    const r = resp([seccion("2026-1", "999103", FISICA_999, "301", [PROF.uno])], [fila(0, de100(74), { carrera: "IND", so: 1, pi: "1.1" })], {
      codigo: "IND",
      nombre: "Ingeniería Industrial",
    });
    expect(pieza(armar("CARRERA", "P8", r), "por-curso", "barras").titulo).toBe("Física I está debajo de la meta");
  });

  it("Cuando ningún curso llega, la tarjeta lo dice con «Ninguno de los 3 cursos llegó a la meta.»", () => {
    expect(lineaDeCuenta(3, 0, { pl: "cursos", fem: false })).toBe("Ninguno de los 3 cursos llegó a la meta.");
  });
});

describe("R26-010 y R26-011 · las líneas de cuenta", () => {
  it.each([
    { total: 3, llegan: 3, u: { pl: "secciones", fem: true }, texto: "Las 3 secciones llegaron a la meta." },
    { total: 3, llegan: 0, u: { pl: "secciones", fem: true }, texto: "Ninguna de las 3 secciones llegó a la meta." },
    { total: 8, llegan: 3, u: { pl: "secciones", fem: true }, texto: "3 de 8 secciones llegaron a la meta." },
    { total: 8, llegan: 1, u: { pl: "secciones", fem: true }, texto: "1 de 8 secciones llegó a la meta." },
    { total: 3, llegan: 3, u: { pl: "cursos", fem: false }, texto: "Los 3 cursos llegaron a la meta." },
    { total: 3, llegan: 0, u: { pl: "cursos", fem: false }, texto: "Ninguno de los 3 cursos llegó a la meta." },
    { total: 3, llegan: 1, u: { pl: "cursos", fem: false }, texto: "1 de 3 cursos llegó a la meta." },
    { total: 3, llegan: 2, u: { pl: "cursos", fem: false }, texto: "2 de 3 cursos llegaron a la meta." },
  ])("$llegan de $total $u.pl → «$texto»", ({ total, llegan, u, texto }) => {
    expect(lineaDeCuenta(total, llegan, u)).toBe(texto);
  });

  it("Con uno o ningún elemento no hay cuenta que decir", () => {
    expect(lineaDeCuenta(1, 1, { pl: "cursos", fem: false })).toBeNull();
    expect(lineaDeCuenta(0, 0, { pl: "secciones", fem: true })).toBeNull();
  });
});

describe("US-357 · títulos con la conclusión", () => {
  const unaSeccion = (pis: [string, number][]) =>
    resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], pis.map(([pi, l]) => fila(0, de100(l), { ...IND, pi })));

  it("Un empate en el más bajo nombra a los dos indicadores", () => {
    const m = armar("PROFESOR", "P8", unaSeccion([["4.1", 72], ["4.2", 72], ["4.3", 96]]));
    expect(pieza(m, "por-pi", "barras").titulo).toBe("Los PI 4.1 y 4.2 son los más bajos");
  });

  it("Si todos los PI tienen la misma cifra, el título dice que empatan", () => {
    const m = armar("PROFESOR", "P8", unaSeccion([["4.1", 72], ["4.2", 72]]));
    expect(pieza(m, "por-pi", "barras").titulo).toBe("Los 2 PI empatan");
  });

  it("El título no trae la cifra de su pieza", () => {
    const t = pieza(armar("PROFESOR", "P8", unaSeccion([["4.1", 72], ["4.2", 84], ["4.3", 96]])), "por-pi", "barras").titulo;
    expect(t).toBe("El PI 4.1 es el más bajo");
    expect(t).not.toContain("72");
  });

  it("Cuando todas las secciones llegan, el título de la pieza por sección lo dice con su número y la tarjeta no repite la cuenta", () => {
    const r = resp(
      ["701", "702", "703"].map((n) => seccion("2026-1", "999101", QUIMICA_999, n, [])),
      [82, 90, 80].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );
    const p = pieza(armar("PROFESOR", "P8", r), "por-seccion", "barras");
    expect(p.titulo).toBe("Las 3 secciones llegaron a la meta");
    // La tarjeta no repite lo que ya dice el título de la pieza por sección.
    expect(meta(armar("PROFESOR", "P8", r)).lineas).toEqual([]);
  });

  it("Un empate entre dos secciones las nombra con su plural", () => {
    const r = resp(
      ["701", "702", "703"].map((n) => seccion("2026-1", "999101", QUIMICA_999, n, [])),
      [70, 70, 90].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );
    expect(pieza(armar("PROFESOR", "P8", r), "por-seccion", "barras").titulo).toBe("Las secciones 701 y 702 son las más lejanas de la meta");
  });

  it("El título cambia cuando cambia un filtro", () => {
    // 2026-1: 4.1 en 72 y 4.2 en 76. 2025-1: 4.1 en 78 y 4.2 en 70.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2025-1", "999101", QUIMICA_999, "601", [])],
      [fila(0, de100(72), { ...IND, pi: "4.1" }), fila(0, de100(76), { ...IND, pi: "4.2" }), fila(1, de100(78), { ...IND, pi: "4.1" }), fila(1, de100(70), { ...IND, pi: "4.2" })],
    );
    expect(pieza(armar("PROFESOR", "P8", r, en({ periodo: ["2026-1"] })), "por-pi", "barras").titulo).toBe("El PI 4.1 es el más bajo");
    expect(pieza(armar("PROFESOR", "P8", r, en({ periodo: ["2025-1"] })), "por-pi", "barras").titulo).toBe("El PI 4.2 es el más bajo");
  });
});

describe("US-347 · el histórico de una sola línea", () => {
  const P9 = (respuesta: RespuestaTablero, estado: Estado = estadoInicial(), vista: VistaDelTablero = "PROFESOR") => armar(vista, "P9", respuesta, estado);
  const lineaDe = (m: ModeloDeLaPantalla): PiezaDeLinea => pieza(m, "linea", "linea");
  /** Un profesor con una sección por periodo y `logradas` de 100 en cada una. */
  const profesorConPeriodos = (periodos: [string, number][]) =>
    resp(
      periodos.map(([p], i) => seccion(p, "999101", QUIMICA_999, String(701 + i), [])),
      periodos.map(([, l], i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );

  it("R26-015 · el título dice cuánto subió entre el primer y el último periodo y la línea lleva su cifra y la meta", () => {
    // 76,3 % se arma con 763 de 1000: (1526000 + 1000) / 2000 = 763. 80,0 % con 800 de 1000.
    const r = resp(
      ["2024-1", "2025-1", "2026-1"].map((p, i) => seccion(p, "999101", QUIMICA_999, String(701 + i), [])),
      [
        fila(0, [0, 237, 763, 0], { ...IND, pi: "4.1" }),
        fila(1, [0, 220, 780, 0], { ...IND, pi: "4.1" }),
        fila(2, [0, 200, 800, 0], { ...IND, pi: "4.1" }),
      ],
    );
    const l = lineaDe(P9(r));
    expect(l.titulo).toBe("Su resultado subió 3,7 puntos entre 2024-1 y 2026-1");
    expect(l.periodos).toEqual(["2024-1", "2025-1", "2026-1"]);
    expect(l.valores).toEqual([763, 780, 800]);
    expect(l.etiquetas).toEqual(["76,3 %", "78,0 %", "80,0 %"]);
    expect(l.metaDecimas).toBe(800);
    expect(l.frase).toBeNull();
  });

  it("R26-015 · un resultado que baja dice «bajó» y uno igual dice «se mantuvo»", () => {
    expect(lineaDe(P9(profesorConPeriodos([["2024-1", 80], ["2026-1", 76]]))).titulo).toBe("Su resultado bajó 4,0 puntos entre 2024-1 y 2026-1");
    expect(lineaDe(P9(profesorConPeriodos([["2024-1", 78], ["2026-1", 78]]))).titulo).toBe("Su resultado se mantuvo entre 2024-1 y 2026-1");
  });

  it("R26-015 · el curso con un solo profesor dice «El curso»", () => {
    // 2025-1: 74 de 100 y 74 de 100 es 74,0 %. 2026-1: 78 y 74 es 76,0 %.
    const m = P9(tableroCursoUnProfesor, estadoInicial(), "CURSO");
    expect(lineaDe(m).titulo).toBe("El curso subió 2,0 puntos entre 2025-1 y 2026-1");
    expect(lineaDe(m).valores).toEqual([740, 760]);
    expect(lineaDe(m).subtitulo).toBe("Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente) por periodo, escala de 60 % a 100 %");
  });

  it("R26-034 y R26-016 · con un solo periodo una frase reemplaza al gráfico y el título dice a cuánto llega", () => {
    const l = lineaDe(P9(profesorConPeriodos([["2026-1", 78]])));
    expect(l.titulo).toBe("Su resultado llega a 78,0 % en 2026-1");
    // Sin filtro de año y ciclo no hay nada que quitar: la frase no da el consejo.
    expect(l.frase).toBe("Solo hay resultados de un periodo. Hacen falta dos para ver la evolución.");
    expect(l.frase).not.toMatch(/Quítelo|filtro/);
    expect(lineaDe(P9(tableroCursoUnProfesor, en({ periodo: ["2026-1"] }), "CURSO")).titulo).toBe("El curso llega a 76,0 % en 2026-1");
  });

  it("la línea sin periodos con datos se titula «No hay periodos con datos»", () => {
    // Dos periodos con filas pero sin una sola calificación: ninguno tiene porcentaje.
    const sinDatos = resp(
      ["2025-1", "2026-1"].map((p, i) => seccion(p, "999101", QUIMICA_999, String(701 + i), [])),
      [fila(0, [0, 0, 0, 0], { ...IND, pi: "4.1" }), fila(1, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
    );
    const vacia = lineaDe(P9(sinDatos));
    expect(vacia.titulo).toBe("No hay periodos con datos");
    expect(vacia.valores).toEqual([null, null]);
    // Revisión T831 del 2026-12-18. Sin ningún periodo con datos no hay frase de un solo periodo, que contradecía el título.
    expect(vacia.frase).toBeNull();
    expect(lineaDe(P9(profesorConPeriodos([["2026-1", 78]]))).frase).toBe("Solo hay resultados de un periodo. Hacen falta dos para ver la evolución.");
    // Con un periodo con datos el título es otro, y con dos tampoco es ese.
    expect(lineaDe(P9(profesorConPeriodos([["2026-1", 78]]))).titulo).toBe("Su resultado llega a 78,0 % en 2026-1");
    expect(lineaDe(P9(profesorConPeriodos([["2025-1", 70], ["2026-1", 78]]))).titulo).not.toBe("No hay periodos con datos");
    expect(lineaDe(P9(profesorConPeriodos([["2026-1", 78]]))).titulo).not.toBe("No hay periodos con datos");
  });

  it("Un periodo sin resultados no aparece en el eje", () => {
    const l = lineaDe(P9(profesorConPeriodos([["2024-1", 70], ["2025-1", 74], ["2026-1", 80]])));
    expect(l.periodos).toEqual(["2024-1", "2025-1", "2026-1"]);
    expect(l.periodos).not.toContain("2025-2");
  });

  it("R26-002 · el título de la pantalla del profesor sigue la regla de AD-453", () => {
    expect(P9(tableroDelProfesor).titulo).toBe("Histórico de mis secciones");
    // La 601 es la única sección de 2025-1: una sección, un solo periodo.
    const una = P9(tableroDelProfesor, en({ seccion: ["999101|601"] }));
    expect(una.titulo).toBe("Histórico de mi sección");
    expect(lineaDe(una).titulo).toBe("Su resultado llega a 75,0 % en 2025-1");
  });

  it("El histórico del profesor: 2025-1 con 15 de 20 (75,0 %) y 2026-1 con 99 de 125 (79,2 %) suben 4,2 puntos", () => {
    expect(lineaDe(P9(tableroDelProfesor)).titulo).toBe("Su resultado subió 4,2 puntos entre 2025-1 y 2026-1");
  });

  it("R26-029 · en el histórico la leyenda usa los puntos de las líneas y en los resúmenes las marcas", () => {
    expect(P9(tableroDelProfesor).leyenda).toEqual({ forma: "puntos", enMeta: "En la meta, 80 % o más", bajoMeta: "Debajo de la meta" });
    expect(armar("PROFESOR", "P8", tableroDelProfesor).leyenda).toEqual({ forma: "marcas", enMeta: "En la meta, 80 % o más", bajoMeta: "Debajo de la meta" });
  });
});

describe("US-350 · los históricos en gráficos pequeños", () => {
  const P9 = (respuesta: RespuestaTablero, vista: VistaDelTablero = "CURSO", estado: Estado = estadoInicial()) => armar(vista, "P9", respuesta, estado);
  const pequenos = (m: ModeloDeLaPantalla): PiezaDePequenos => pieza(m, "pequenos", "pequenos");

  it("Un gráfico pequeño por profesor, en orden alfabético, con la misma escala y la meta, y todos con el mismo ancho", () => {
    // Uno 70, 76 y 76; Dos 70 y 76 en 2024-1 y 2026-1; Tres 82 y 80 en 2024-1 y 2026-1. El valor más bajo es 70,0, y floor((700 - 100) / 100) · 10 = 60.
    const p = pequenos(P9(tableroHistoricoDelCurso));
    expect(p.graficos.map((g) => g.nombre)).toEqual([PROF.dos, PROF.tres, PROF.uno]);
    expect(p.periodos).toEqual(["2024-1", "2025-1", "2026-1"]);
    expect(p.graficos.map((g) => g.valores)).toEqual([[700, null, 760], [820, null, 800], [700, 760, 760]]);
    expect(p.metaDecimas).toBe(800);
    expect(p.ymin).toBe(60);
    expect(p.subtitulo).toBe("Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente) por periodo, todos con la misma escala de 60 % a 100 %");
    // Son tres gráficos y el modelo ya no marca uno que ocupe todo el ancho: los tres miden lo mismo.
    expect(p.graficos).toHaveLength(3);
    expect(p).not.toHaveProperty("ultimoCompleto");
  });

  it("La escala baja a 50 % cuando el valor más bajo es 68,0 %", () => {
    // floor((680 - 100) / 100) = 5, o sea 50.
    const r = resp(
      [seccion("2024-1", "999101", QUIMICA_999, "301", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "301", [PROF.uno]), seccion("2024-1", "999101", QUIMICA_999, "302", [PROF.dos]), seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.dos])],
      [68, 76, 80, 84].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );
    const p = pequenos(P9(r));
    expect(p.ymin).toBe(50);
    expect(p.subtitulo).toContain("todos con la misma escala de 50 % a 100 %");
    expect(p.graficos).toHaveLength(2);
    expect(p).not.toHaveProperty("ultimoCompleto");
  });

  it("R26-017 · el título cuenta cuántos profesores con más de un periodo subieron", () => {
    expect(pequenos(P9(tableroHistoricoDelCurso)).titulo).toBe("2 de 3 profesores con más de un periodo subieron entre su primer y su último periodo");
    expect(pequenos(P9(tableroProfesorConUnPeriodo)).titulo).toBe("2 de 2 profesores con más de un periodo subieron entre su primer y su último periodo");
  });

  it("R26-018 · un profesor con un solo periodo va en una fila compacta y no en un gráfico, y no cuenta en el título", () => {
    const p = pequenos(P9(tableroProfesorConUnPeriodo));
    // Tres solo tiene 2026-1 con 78 de 100, o sea 78,0 %, debajo de la meta de 80 %.
    expect(p.compactas).toEqual([{ nombre: PROF.tres, texto: `${PROF.tres} solo tiene datos en 2026-1, con 78,0 %.`, enMeta: false }]);
    expect(p.graficos.map((g) => g.nombre)).toEqual([PROF.dos, PROF.uno]);
    expect(p.graficos.some((g) => g.nombre === PROF.tres)).toBe(false);
  });

  it("La carrera trae un gráfico pequeño por curso, sin nombres de profesores, y «cursos» en el título", () => {
    const r = resp(
      [
        seccion("2025-1", "999103", FISICA_999, "301", [PROF.uno]),
        seccion("2026-1", "999103", FISICA_999, "301", [PROF.uno]),
        seccion("2025-1", "999104", "Mecánica Inventada", "401", [PROF.dos]),
        seccion("2026-1", "999104", "Mecánica Inventada", "401", [PROF.dos]),
      ],
      [70, 74, 80, 78].map((l, i) => fila(i, de100(l), { carrera: "IND", so: 1, pi: "1.1" })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );
    const m = P9(r, "CARRERA");
    const p = pequenos(m);
    expect(p.graficos.map((g) => g.nombre)).toEqual([FISICA_999, "Mecánica Inventada"]);
    // Física I sube de 70,0 a 74,0 % y Mecánica Inventada baja de 80,0 a 78,0 %.
    expect(p.titulo).toBe("1 de 2 cursos con más de un periodo subieron entre su primer y su último periodo");
    expect(JSON.stringify(m)).not.toContain("Profesor Inventado");
  });

  it("Si ningún elemento tiene más de un periodo, el título lo dice", () => {
    const m = P9(tableroCursoVarios);
    expect(pequenos(m).titulo).toBe("Ningún profesor tiene más de un periodo con estos filtros");
  });
});

describe("US-354 · competencias por nivel del curso en el plan", () => {
  const P10 = (estado: Estado = en({ periodo: ["2026-2"] }), respuesta = tableroAmbientalConSo, vista: VistaDelTablero = "CARRERA") => armar(vista, "P10", respuesta, estado);
  const combos = (m: ModeloDeLaPantalla): PiezaDeBarras => pieza(m, "competencias", "barras");

  it("Es una sola pieza de barras con el rótulo de R26-003 y el riel de periodo, nivel y competencia", () => {
    const m = P10();
    expect(ids(m)).toEqual(["competencias"]);
    expect(m.titulo).toBe("Competencias por nivel del curso en el plan");
    expect(m.mosaicos).toEqual(["periodo", "nivel", "competencia"]);
    expect(m.leyendaDeCompetencias).toBe(true);
  });

  it("R26-019 · el subtítulo dice que el nivel es del curso y no del alumno", () => {
    expect(combos(P10()).subtitulo).toBe(
      "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente). Inicial, Refuerzo y Logrado son el nivel del curso en el plan de estudios, no el del alumno.",
    );
  });

  it("Cada combinación de nivel y competencia con datos lleva su cifra, y van de más lejos a más cerca de la meta con el empate por nombre", () => {
    // Refuerzo G4 en 2026-2: 24 de 30, (48000 + 30) / 60 = 800,5, 80,0 %. Inicial G3: 4 de 5 con nivel esperado 2, 80,0 %. Inicial G8: 7 de 10, 70,0 %.
    // Logrado G2: 7 de 9, (14000 + 9) / 18 = 778,2, 77,8 %.
    const conDatos = combos(P10()).filas.filter((f) => f.decimas !== null);
    expect(conDatos.map((f) => [f.etiqueta, f.cifra])).toEqual([
      ["Inicial, G8 Comportamiento ético", "70,0 %"],
      ["Logrado, G2 Solución de problemas", "77,8 %"],
      ["Inicial, G3", "80,0 %"],
      ["Refuerzo, G4 Trabajo colaborativo", "80,0 %"],
    ]);
    expect(combos(P10()).titulo).toBe("Inicial, G8 Comportamiento ético es la combinación más lejana de la meta");
    expect(combos(P10()).titulo).not.toMatch(/nivel del curso en el plan y competencia|es la más lejana/);
    expect(combos(P10()).filas.every((f) => f.faltan === null)).toBe(true);
  });

  it("R26-035 · una combinación sin datos sale como fila con su texto, sin barra, y no se omite", () => {
    const filas = combos(P10()).filas;
    expect(filas).toHaveLength(12);
    const g3Refuerzo = filas.find((f) => f.etiqueta === "Refuerzo, G3")!;
    expect(g3Refuerzo.nota).toBe("Ningún curso de ese nivel midió esta competencia");
    expect(g3Refuerzo.decimas).toBeNull();
    expect(g3Refuerzo.cifra).toBe("");
    expect(filas.filter((f) => f.nota !== null)).toHaveLength(8);
    // Las filas sin datos van al final.
    expect(filas.slice(0, 4).every((f) => f.decimas !== null)).toBe(true);
  });

  it("R26-036 · una carrera sin competencias asociadas dice que todavía no las tiene y no dibuja ninguna pieza", () => {
    const m = P10(en(), tableroQuimica);
    expect(m.vacio).toBe("Esta carrera todavía no tiene competencias asociadas a sus cursos.");
    expect(m.piezas).toEqual([]);
  });

  it("R26-028 · el profesor y la coordinación del curso leen que las competencias son de la carrera, sin piezas ni riel", () => {
    for (const vista of ["PROFESOR", "CURSO"] as const) {
      const m = P10(en(), tableroAmbientalConSo, vista);
      expect(m.vacio).toBe("Las competencias son de la coordinación de la carrera.");
      expect(m.piezas).toEqual([]);
      expect(m.mosaicos).toEqual([]);
      expect(m.contexto).toBeNull();
      expect(m.leyendaDeCompetencias).toBe(false);
    }
  });
});

describe("AD-446 · estados vacíos, una sola vez", () => {
  it("R26-025 · el profesor sin resultados lee la frase suya y la coordinación la de su alcance, sin piezas", () => {
    const profesor = armar("PROFESOR", "P8", tableroVacio);
    expect(profesor.vacio).toBe("Todavía no hay resultados publicados de sus secciones.");
    expect(profesor.piezas).toEqual([]);
    expect(profesor.contexto).toBeNull();
    expect(profesor.leyenda).toBeNull();
    for (const vista of ["CURSO", "CARRERA"] as const) expect(armar(vista, "P8", tableroVacio).vacio).toBe("Todavía no hay resultados publicados en su alcance.");
    for (const pantalla of ["P8", "P9"] as const) expect(armar("PROFESOR", pantalla, tableroVacio).vacio).toBe("Todavía no hay resultados publicados de sus secciones.");
  });

  it("R26-025 · un curso que no es del profesor en la dirección deja el mismo texto y ningún dato", () => {
    const m = armar("PROFESOR", "P8", tableroDelProfesor, en({ curso: ["999102"] }));
    expect(m.vacio).toBe("Todavía no hay resultados publicados de sus secciones.");
    expect(m.piezas).toEqual([]);
  });

  it("R26-026 · un filtro sin coincidencias lo dice una sola vez y no dibuja ninguna pieza vacía", () => {
    const m = armar("CURSO", "P8", tableroCursoVarios, en({ profesor: ["Profesor Inventado Que No Dicta"] }));
    expect(m.vacio).toBe("No hay datos para lo elegido.");
    expect(m.piezas).toEqual([]);
    expect(m.leyenda).toBeNull();
    expect(JSON.stringify(m).match(/No hay datos para lo elegido\./g)).toHaveLength(1);
    // El título de la pantalla se conserva.
    expect(m.titulo).toBe("Resumen del curso");
  });

  it("Con datos no hay texto de vacío", () => {
    expect(armar("CURSO", "P8", tableroCursoVarios).vacio).toBeNull();
  });
});

describe("R26-029 · la leyenda del estado, una sola vez", () => {
  it("Va en el modelo de la pantalla y ninguna pieza trae la suya", () => {
    const m = armar("CURSO", "P8", tableroCursoVarios);
    expect(m.leyenda).toEqual({ forma: "marcas", enMeta: "En la meta, 80 % o más", bajoMeta: "Debajo de la meta" });
    expect(JSON.stringify(m.piezas)).not.toContain("80 % o más");
  });

  it("La meta de la leyenda sale de las filas: con una meta de 85 % lo dice", () => {
    const r = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(90), { ...IND, pi: "4.1", meta: 85.0 })]);
    expect(armar("PROFESOR", "P8", r).leyenda?.enMeta).toBe("En la meta, 85 % o más");
  });
});

describe("R26-023 · los rótulos de los mosaicos", () => {
  it("Son los de la tabla de textos", () => {
    expect(ROTULOS_DE_MOSAICOS).toMatchObject({
      periodo: "AÑO, CICLO",
      curso: "CURSO",
      pi: "PI",
      profesor: "PROFESOR",
      seccion: "SECCIÓN",
      nivel: "Nivel del curso en el plan",
      competencia: "Competencia",
    });
  });
});

describe("los títulos de PI y de SO con todos en la meta dicen «llegaron», como las demás piezas", () => {
  /** Una sección de 999101 en 2026-1 con un PI por cada par `[so, pi, logradas de 100]`. */
  const conPi = (pares: [number, string, number][]) =>
    resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno])],
      pares.map(([so, pi, l]) => fila(0, de100(l), { ...IND, so, pi })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );

  it("un PI más bajo que los demás, todos sobre la meta de 80 %", () => {
    const m = armar("PROFESOR", "P8", conPi([[4, "4.1", 82], [4, "4.2", 90], [4, "4.3", 95]]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-pi", "barras").titulo).toBe("Todos los PI llegaron a la meta y el más bajo es el PI 4.1");
  });

  it("dos PI empatan en lo más bajo y el título usa el plural", () => {
    const m = armar("PROFESOR", "P8", conPi([[4, "4.1", 82], [4, "4.2", 82], [4, "4.3", 95]]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-pi", "barras").titulo).toBe("Todos los PI llegaron a la meta y los más bajos son los PI 4.1 y 4.2");
  });

  it("un PI debajo de la meta no dice «llegaron»", () => {
    const m = armar("PROFESOR", "P8", conPi([[4, "4.1", 70], [4, "4.2", 90], [4, "4.3", 95]]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-pi", "barras").titulo).toBe("El PI 4.1 es el más bajo");
  });

  it("la pieza de SO de la carrera dice lo mismo con sus SO", () => {
    const m = armar("CARRERA", "P8", conPi([[4, "4.1", 82], [5, "5.1", 90], [6, "6.1", 95]]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "so-y-pi", "anidada").titulo).toBe("Todos los SO llegaron a la meta y el más bajo es el SO 4");
  });
});

describe("Tolerancia a un Back sin `indicadores`", () => {
  it("Sin la lista, las filas siguen y las etiquetas quedan sin globo", () => {
    const { indicadores: _i, filas, ...resto } = tableroDelProfesor;
    const sinLista: RespuestaTablero = { ...resto, filas: filas.map(({ indicador: _x, ...f }) => f) };
    const m = armar("PROFESOR", "P8", sinLista, en({ periodo: ["2026-1"] }));
    const p = pieza(m, "por-pi", "barras");
    expect(p.filas.map((f) => f.descripcion)).toEqual([[], [], []]);
    expect(p.filas.map((f) => f.cifra)).toEqual(["74,0 %", "76,0 %", "96,0 %"]);
  });

  it("Un PI sin descripción queda con su rótulo y sin globo vacío, y el SO sí lleva la suya en la carrera", () => {
    const r = conIndicadores(tableroCarrera, ["1.1"]);
    const p = pieza(armar("CARRERA", "P8", r, en({ periodo: ["2026-1"] })), "so-y-pi", "anidada");
    expect(p.filas.find((f) => f.etiqueta === "PI 1.1")?.descripcion).toEqual([]);
    expect(p.filas.find((f) => f.etiqueta === "PI 1.2")?.descripcion).toEqual(["PI 1.2. Descripción inventada del PI 1.2."]);
  });

  it("Si un PI trae dos descripciones distintas en las filas de una barra, la barra no escribe ninguna", () => {
    const base = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos])],
      [fila(0, de100(70), { carrera: "AMB", so: 4, pi: "4.1" }), fila(1, de100(70), { carrera: "IND", so: 4, pi: "4.1" }), fila(0, de100(70), { carrera: "AMB", so: 4, pi: "4.2" })],
    );
    const p = pieza(armar("CURSO", "P8", base), "por-pi", "barras");
    const f41 = p.filas.find((f) => f.etiqueta === "PI 4.1")!;
    // En el catálogo de AMB y en el de IND las descripciones inventadas de esta semilla son iguales, así que se cambia la de IND.
    expect(f41.descripcion).toEqual(["PI 4.1. Descripción inventada del PI 4.1."]);
    const distinta: RespuestaTablero = { ...base, indicadores: base.indicadores!.map((i) => (i.carrera === "IND" ? { ...i, pi_descripcion: "Otra descripción inventada." } : i)) };
    expect(pieza(armar("CURSO", "P8", distinta), "por-pi", "barras").filas.find((f) => f.etiqueta === "PI 4.1")?.descripcion).toEqual([]);
  });
});

// --- Revisión del 2026-12-18 (consejo de quitar el filtro, tarjeta sin cuenta repetida y tamaño de los gráficos pequeños) ---
// Solo datos inventados. Cada esperado está escrito a mano: 85 de 100 es (170000 + 100) / 200 = 850,5, o sea 85,0 %, y llega a la meta de 80 %.

/** La respuesta sin calificaciones: las mismas filas con cero alumnos, así que ninguna tiene porcentaje. */
const sinCalificaciones = (r: RespuestaTablero): RespuestaTablero => ({
  ...r,
  filas: r.filas.map((f) => ({ ...f, estudiantes_por_nivel: [0, 0, 0, 0], logrados: 0, calificados: 0 })),
});

describe("«Ninguna» con un sustantivo femenino", () => {
  const P10 = (respuesta: RespuestaTablero) => armar("CARRERA", "P10", respuesta, en({ periodo: ["2026-2"] }));

  it("sin datos en ninguna combinación el título dice «Ninguna combinación …», y los cursos y los profesores siguen con «Ningún»", () => {
    expect(pieza(P10(sinCalificaciones(tableroAmbientalConSo)), "competencias", "barras").titulo).toBe(
      "Ninguna combinación de nivel del curso en el plan y competencia tiene datos con estos filtros",
    );
    expect(pieza(armar("CARRERA", "P8", sinCalificaciones(tableroCarrera)), "por-curso", "barras").titulo).toBe("Ningún curso tiene datos con estos filtros");
    expect(pieza(armar("CURSO", "P8", sinCalificaciones(tableroCursoVarios)), "por-profesor-y-seccion", "anidada").titulo).toBe("Ningún profesor tiene datos con estos filtros");
  });

  it("nunca sale «Ningún combinación» ni «Ninguna curso»", () => {
    const titulos = [
      pieza(P10(sinCalificaciones(tableroAmbientalConSo)), "competencias", "barras").titulo,
      pieza(armar("CARRERA", "P8", sinCalificaciones(tableroCarrera)), "por-curso", "barras").titulo,
    ];
    for (const t of titulos) expect(t).not.toMatch(/Ningún combinación|Ninguna curso/);
  });
});

describe("el título de P10 dice «la combinación más lejana» con el sustantivo corto", () => {
  const P10 = (respuesta: RespuestaTablero) => pieza(armar("CARRERA", "P10", respuesta, en({ periodo: ["2026-2"] })), "competencias", "barras");

  it("con una combinación más lejana dice «{a} es la combinación más lejana de la meta»", () => {
    expect(P10(tableroAmbientalConSo).titulo).toBe("Inicial, G8 Comportamiento ético es la combinación más lejana de la meta");
  });

  it("con dos combinaciones empatadas en lo más bajo dice «{a} y {b} son las combinaciones más lejanas de la meta»", () => {
    // El PI 4.2 de la 6511-402 pasa de 7 de 9 (77,8 %) a 7 de 10 (70,0 %), igual que el PI 4.1: Inicial G8 y Logrado G2 quedan en 70,0 %.
    const empate: RespuestaTablero = {
      ...tableroAmbientalConSo,
      filas: tableroAmbientalConSo.filas.map((f) => (f.pi === "4.2" ? { ...f, estudiantes_por_nivel: [1, 2, 3, 4], logrados: 7, calificados: 10 } : f)),
    };
    const p = P10(empate);
    expect(p.titulo).toBe("Inicial, G8 Comportamiento ético y Logrado, G2 Solución de problemas son las combinaciones más lejanas de la meta");
    expect(p.titulo).not.toMatch(/nivel del curso en el plan y competencia|son las más lejanas/);
  });
});

describe("el histórico con un solo periodo", () => {
  const P9 = (respuesta: RespuestaTablero, estado: Estado, vista: VistaDelTablero) => pieza(armar(vista, "P9", respuesta, estado), "linea", "linea");
  const CON_FILTRO = "Solo hay resultados de un periodo con el filtro de año y ciclo. Quítelo para ver la evolución.";
  const SIN_FILTRO = "Solo hay resultados de un periodo. Hacen falta dos para ver la evolución.";

  it("con el filtro de año y ciclo activo y más de un periodo sin él, aconseja quitarlo", () => {
    // tableroDelProfesor trae 2025-1 y 2026-1; el filtro deja solo 2026-1.
    expect(P9(tableroDelProfesor, en({ periodo: ["2026-1"] }), "PROFESOR").frase).toBe(CON_FILTRO);
    // tableroCursoUnProfesor trae 2025-1 y 2026-1, y la vista del curso también lo dice.
    expect(P9(tableroCursoUnProfesor, en({ periodo: ["2026-1"] }), "CURSO").frase).toBe(CON_FILTRO);
  });

  it("sin el filtro activo no aconseja quitarlo, porque no hay filtro", () => {
    const uno = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(78), { ...IND, pi: "4.1" })]);
    const frase = P9(uno, estadoInicial(), "PROFESOR").frase;
    expect(frase).toBe(SIN_FILTRO);
    expect(frase).not.toMatch(/Quítelo|filtro/);
  });

  it("con el filtro activo pero un solo periodo también sin él, no aconseja quitarlo, porque no serviría", () => {
    const uno = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(78), { ...IND, pi: "4.1" })]);
    const frase = P9(uno, en({ periodo: ["2026-1"] }), "PROFESOR").frase;
    expect(frase).toBe(SIN_FILTRO);
    expect(frase).not.toMatch(/Quítelo|filtro/);
  });

  it("el filtro de otro mosaico no cuenta: el consejo de quitar el filtro de año y ciclo solo sale si quitarlo da más periodos, no si quitar el de PI los da", () => {
    // tableroDelProfesor trae 2025-1 y 2026-1 con el PI 4.1 en los dos: con el PI elegido y sin filtro de periodo siguen los dos periodos y no hay frase.
    expect(P9(tableroDelProfesor, en({ pi: ["4.1"] }), "PROFESOR").frase).toBeNull();
    // Con el filtro de periodo queda solo 2026-1, y quitarlo da dos periodos aunque el PI siga elegido: sí sale el consejo.
    expect(P9(tableroDelProfesor, en({ periodo: ["2026-1"], pi: ["4.1"] }), "PROFESOR").frase).toBe(CON_FILTRO);
    // El PI 4.1 solo tiene datos en 2026-1 y el 4.2 solo en 2025-1. Con el PI 4.1 elegido queda un periodo, y quitar el filtro de PI daría dos, pero ese no es el
    // filtro de año y ciclo: el consejo no sale, ni sin filtro de periodo ni con él.
    const soloUnPI = resp(
      [seccion("2025-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, de100(74), { ...IND, pi: "4.2" }), fila(1, de100(78), { ...IND, pi: "4.1" })],
    );
    for (const estado of [en({ pi: ["4.1"] }), en({ periodo: ["2026-1"], pi: ["4.1"] })]) {
      const frase = P9(soloUnPI, estado, "PROFESOR").frase;
      expect(frase).toBe(SIN_FILTRO);
      expect(frase).not.toMatch(/Quítelo|filtro de año/);
    }
  });

  it("con dos periodos con datos no hay frase", () => {
    expect(P9(tableroDelProfesor, estadoInicial(), "PROFESOR").frase).toBeNull();
  });
});

describe("la tarjeta no repite lo que dice el título de otra pieza", () => {
  const SIN_PROFESOR_EN_VISTA = [PROF.uno];
  /** Tres secciones de 999101 en 2026-1 con el mismo profesor y `logradas` de 100 en cada una, con un solo PI. */
  const secciones = (logradas: number[], profesores: string[]) =>
    resp(
      logradas.map((_, i) => seccion("2026-1", "999101", QUIMICA_999, String(701 + i), profesores)),
      logradas.map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );

  it("el profesor con dos secciones en la meta: la pieza dice «Las 2 secciones llegaron a la meta» y la tarjeta no lo repite", () => {
    const m = armar("PROFESOR", "P8", secciones([85, 90], []), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-seccion", "barras").titulo).toBe("Las 2 secciones llegaron a la meta");
    expect(meta(m).lineas).toEqual([]);
  });

  it("el curso con tres secciones y dos en la meta: la tarjeta sí escribe la cuenta, porque el título de la pieza es otro", () => {
    // 701 con 85 y 702 con 90 llegan; la 703 con 70 no. El título nombra la más lejana y no cuenta.
    const m = armar("CURSO", "P8", secciones([85, 90, 70], SIN_PROFESOR_EN_VISTA), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-seccion", "barras").titulo).toBe("La sección 703 es la más lejana de la meta");
    expect(meta(m).lineas).toEqual(["2 de 3 secciones llegaron a la meta."]);
  });

  it("la línea que se calla es solo la repetida: la de cursos de la carrera sigue si el título de la pieza por curso es otro", () => {
    // tableroCarrera en 2026-1: Física I 82,0 %, Mecánica Inventada 74,0 % y Termodinámica Inventada 70,0 %. Llega 1 de 3 cursos y 7 de 15 secciones.
    const m = armar("CARRERA", "P8", tableroCarrera, en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-curso", "barras").titulo).toBe("Termodinámica Inventada es el curso más lejano de la meta");
    expect(meta(m).lineas).toEqual(["1 de 3 cursos llegó a la meta.", "7 de 15 secciones llegaron a la meta."]);
  });

  /** Tres cursos de una sección cada uno en 2026-1, con `logradas` de 100 en su único PI. */
  const tresCursos = (logradas: [number, number, number]) =>
    resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999102", ORGANICA_999, "702", []), seccion("2026-1", "999103", FISICA_999, "703", [])],
      logradas.map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );

  it("la carrera sin curso con los tres cursos en la meta: la pieza dice «Los 3 cursos llegaron a la meta» y la tarjeta no repite ni la cuenta de cursos ni la de secciones", () => {
    // 85, 90 y 82 de 100 son 85,0 %, 90,0 % y 82,0 %, todos sobre la meta de 80 %. Las tres secciones también llegan, pero son tantas como los cursos
    // (M = 3, N = 3): la pieza por curso ya dice eso mismo.
    const m = armar("CARRERA", "P8", tresCursos([85, 90, 82]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-curso", "barras").titulo).toBe("Los 3 cursos llegaron a la meta");
    expect(meta(m).lineas).toEqual([]);
  });

  it("la carrera sin curso con tres cursos y cinco secciones en la meta: la cuenta de secciones se queda porque la pieza por curso (M = 3) no la dice (N = 5)", () => {
    // Cinco secciones con 85, 90, 82, 88 y 84 de 100: todas sobre 80 %. Los tres cursos llegan, con 2, 2 y 1 secciones.
    const r = resp(
      [
        seccion("2026-1", "999101", QUIMICA_999, "701", []),
        seccion("2026-1", "999102", ORGANICA_999, "702", []),
        seccion("2026-1", "999103", FISICA_999, "703", []),
        seccion("2026-1", "999101", QUIMICA_999, "704", []),
        seccion("2026-1", "999102", ORGANICA_999, "705", []),
      ],
      [85, 90, 82, 88, 84].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );
    const m = armar("CARRERA", "P8", r, en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-curso", "barras").titulo).toBe("Los 3 cursos llegaron a la meta");
    expect(meta(m).lineas).toEqual(["Las 5 secciones llegaron a la meta."]);
  });

  it("la carrera sin curso con dos cursos, tres secciones y cuatro SO en la meta: la pieza de SO y PI (4 >= 3) no calla la cuenta de secciones, que la pieza por curso (M = 2 < 3) no dice", () => {
    // Tres secciones con 85, 90, 82 y 88 de 100 repartidas en cuatro filas, una por SO y PI, todas sobre la meta de 80 %. La 701 trae el SO 1
    // y el SO 2, la 702 el SO 3 y la 703 el SO 4. Los cursos son 999101 (701 y 703, con 87,5 % y 88,0 %) y 999102 (702, con 82,0 %): 2 cursos.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999102", ORGANICA_999, "702", []), seccion("2026-1", "999101", QUIMICA_999, "703", [])],
      [
        fila(0, de100(85), { carrera: "IND", so: 1, pi: "1.1" }),
        fila(0, de100(90), { carrera: "IND", so: 2, pi: "2.1" }),
        fila(1, de100(82), { carrera: "IND", so: 3, pi: "3.1" }),
        fila(2, de100(88), { carrera: "IND", so: 4, pi: "4.1" }),
      ],
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );
    const m = armar("CARRERA", "P8", r, en({ periodo: ["2026-1"] }));
    // La pieza por curso dice «todos» de 2 elementos, y la de SO y PI dice «todos» de 4 (el más bajo es el SO 3, con 82,0 %).
    expect(pieza(m, "por-curso", "barras").titulo).toBe("Los 2 cursos llegaron a la meta");
    expect(pieza(m, "so-y-pi", "anidada").titulo).toBe("Todos los SO llegaron a la meta y el más bajo es el SO 3");
    // La línea de cursos (N = 2) la cubre la pieza por curso (M = 2). La de secciones (N = 3) no la cubre ninguna, y la de SO y PI no cuenta aunque tenga 4.
    expect(meta(m).lineas).toEqual(["Las 3 secciones llegaron a la meta."]);
    expect(meta(m).lineas).not.toContain("Los 2 cursos llegaron a la meta.");
  });

  /** Tres secciones de un curso, cada una con su profesor, con `logradas` de 100 en su único PI. */
  const tresProfesores = (logradas: [number, number, number]) =>
    resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos]), seccion("2026-1", "999101", QUIMICA_999, "703", [PROF.tres])],
      logradas.map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );

  it("la coordinación del curso con tres secciones de un profesor cada una en la meta: la pieza dice «Los 3 profesores llegaron a la meta» y la tarjeta no repite la cuenta de secciones", () => {
    // 85, 90 y 82 de 100 sobre la meta de 80 %. Son 3 profesores y 3 secciones (M = 3, N = 3).
    const m = armar("CURSO", "P8", tresProfesores([85, 90, 82]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-profesor-y-seccion", "anidada").titulo).toBe("Los 3 profesores llegaron a la meta");
    expect(meta(m).lineas).toEqual([]);
  });

  it("la coordinación de la carrera con un curso elegido y tres profesores en la meta: igual que la del curso", () => {
    const m = armar("CARRERA", "P8", tresProfesores([85, 90, 82]), en({ periodo: ["2026-1"], curso: ["999101"] }));
    expect(pieza(m, "por-profesor-y-seccion", "anidada").titulo).toBe("Los 3 profesores llegaron a la meta");
    expect(meta(m).lineas).toEqual([]);
  });

  it("la coordinación del curso con una sección debajo de la meta: la tarjeta conserva su cuenta de secciones", () => {
    // 85, 90 y 70 de 100: la tercera queda a 70,0 %. Ninguna pieza dice «todos llegaron».
    const m = armar("CURSO", "P8", tresProfesores([85, 90, 70]), en({ periodo: ["2026-1"] }));
    expect(meta(m).lineas).toEqual(["2 de 3 secciones llegaron a la meta."]);
  });

  it("la coordinación del curso con todos los profesores en la meta pero una sección debajo: la pieza dice «Los 3 profesores llegaron a la meta» (M = 3 >= N = 3) y la tarjeta conserva «2 de 3 secciones»", () => {
    // La 701 (solo del profesor Uno) tiene 70 de 100, o sea 70,0 %. La 702 (de Uno y Dos) tiene 95 y la 703 (de Dos y Tres) tiene 90.
    // Uno junta la 701 y la 702: 165 de 200 es floor((330000 + 200) / 400) = 825, o sea 82,5 %. Dos junta la 702 y la 703: 185 de 200 es
    // floor((370000 + 200) / 400) = 925, o sea 92,5 %. Tres tiene 90 de 100, o sea 90,0 %. Los tres profesores llegan y la 701 no.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.uno, PROF.dos]), seccion("2026-1", "999101", QUIMICA_999, "703", [PROF.dos, PROF.tres])],
      [70, 95, 90].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );
    const m = armar("CURSO", "P8", r, en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-profesor-y-seccion", "anidada").titulo).toBe("Los 3 profesores llegaron a la meta");
    expect(meta(m).lineas).toEqual(["2 de 3 secciones llegaron a la meta."]);
    expect(meta(m).lineas).not.toContain("Las 3 secciones llegaron a la meta.");
  });

  it("la carrera sin curso con un curso debajo de la meta y una sección por curso: la tarjeta escribe su cuenta de cursos y no repite la de secciones", () => {
    // 85, 90 y 70 de 100: el tercer curso queda a 70,0 % y el título de la pieza nombra al más lejano, no cuenta.
    const m = armar("CARRERA", "P8", tresCursos([85, 90, 70]), en({ periodo: ["2026-1"] }));
    expect(pieza(m, "por-curso", "barras").titulo).toBe("Física I es el curso más lejano de la meta");
    // Ni la pieza por curso ni ninguna otra dice «todos llegaron». Cada curso tiene una sola sección, así que «2 de 3 secciones» diría lo mismo
    // que «2 de 3 cursos» y la tarjeta escribe solo la de cursos.
    expect(meta(m).lineas).toEqual(["2 de 3 cursos llegaron a la meta."]);
    expect(meta(m).lineas).not.toContain("2 de 3 secciones llegaron a la meta.");
  });
});

describe("los títulos con todos en la meta o con empate usan el sustantivo corto", () => {
  /** Todas las filas de la respuesta con `logrados` de 10 calificados, o sea `logrados` · 10 %. */
  const conCifra = (r: RespuestaTablero, logrados: number): RespuestaTablero => ({
    ...r,
    filas: r.filas.map((f) => ({ ...f, estudiantes_por_nivel: [0, 10 - logrados, logrados, 0], logrados, calificados: 10 })),
  });
  const combos = (r: RespuestaTablero) => pieza(armar("CARRERA", "P10", r, en({ periodo: ["2026-2"] })), "competencias", "barras");

  it("P10 con todas las combinaciones con datos en la meta dice «Las 4 combinaciones con datos llegaron a la meta», sin el nivel del curso en el plan", () => {
    // Cada fila con 9 de 10 es (18000 + 10) / 20 = 900,5, o sea 90,0 %, y las cuatro combinaciones de 2026-2 quedan sobre el 80 %. Hay ocho filas sin datos.
    const t = combos(conCifra(tableroAmbientalConSo, 9)).titulo;
    expect(t).toBe("Las 4 combinaciones con datos llegaron a la meta");
    expect(t).not.toMatch(/nivel del curso|competencia/);
  });

  it("P10 con todas las combinaciones con datos empatadas debajo de la meta dice «Las 4 combinaciones con datos empatan»", () => {
    // 7 de 10 es (14000 + 10) / 20 = 700,5, o sea 70,0 %, igual en las cuatro.
    const t = combos(conCifra(tableroAmbientalConSo, 7)).titulo;
    expect(t).toBe("Las 4 combinaciones con datos empatan");
    expect(t).not.toMatch(/nivel del curso|competencia/);
  });

  it("la forma larga queda solo en «Ninguna combinación de nivel del curso en el plan y competencia tiene datos con estos filtros»", () => {
    const sin = { ...tableroAmbientalConSo, filas: tableroAmbientalConSo.filas.map((f) => ({ ...f, estudiantes_por_nivel: [0, 0, 0, 0] as [number, number, number, number], logrados: 0, calificados: 0 })) };
    expect(combos(sin).titulo).toBe("Ninguna combinación de nivel del curso en el plan y competencia tiene datos con estos filtros");
  });

  it("los profesores con todas las secciones en la meta dicen «Los 2 profesores llegaron a la meta»", () => {
    // Dos profesores de un curso con 85 y 90 de 100, ambos sobre el 80 %.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos])],
      [85, 90].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );
    expect(pieza(armar("CURSO", "P8", r, en({ periodo: ["2026-1"] })), "por-profesor-y-seccion", "anidada").titulo).toBe("Los 2 profesores llegaron a la meta");
  });
});

describe("el único profesor o curso con más de un periodo", () => {
  /** Un profesor con 2025-1 y 2026-1 y el otro solo con 2026-1, para que haya un solo elemento con más de un periodo. */
  const conUnoDeDosPeriodos = (a: number, b: number): RespuestaTablero =>
    resp(
      [seccion("2025-1", "999101", QUIMICA_999, "301", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "301", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.dos])],
      [fila(0, de100(a), { ...IND, pi: "4.1" }), fila(1, de100(b), { ...IND, pi: "4.1" }), fila(2, de100(80), { ...IND, pi: "4.1" })],
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );
  const titulo = (r: RespuestaTablero, vista: VistaDelTablero) => pieza(armar(vista, "P9", r), "pequenos", "pequenos").titulo;

  it("con un profesor que sube, baja o se mantiene, dice «El único profesor …» y no «1 de 1»", () => {
    expect(titulo(conUnoDeDosPeriodos(70, 76), "CURSO")).toBe("El único profesor con más de un periodo subió entre su primer y su último periodo");
    expect(titulo(conUnoDeDosPeriodos(76, 70), "CURSO")).toBe("El único profesor con más de un periodo bajó entre su primer y su último periodo");
    expect(titulo(conUnoDeDosPeriodos(74, 74), "CURSO")).toBe("El único profesor con más de un periodo se mantuvo entre su primer y su último periodo");
    for (const t of [titulo(conUnoDeDosPeriodos(70, 76), "CURSO"), titulo(conUnoDeDosPeriodos(76, 70), "CURSO")]) expect(t).not.toMatch(/\d de \d/);
  });

  it("con un curso en la carrera dice «El único curso …»", () => {
    const r = resp(
      [
        seccion("2025-1", "999103", FISICA_999, "301", [PROF.uno]),
        seccion("2026-1", "999103", FISICA_999, "301", [PROF.uno]),
        seccion("2026-1", "999104", "Mecánica Inventada", "401", [PROF.dos]),
      ],
      [70, 74, 80].map((l, i) => fila(i, de100(l), { carrera: "IND", so: 1, pi: "1.1" })),
      { codigo: "IND", nombre: "Ingeniería Industrial" },
    );
    expect(titulo(r, "CARRERA")).toBe("El único curso con más de un periodo subió entre su primer y su último periodo");
  });

  it("con varios sigue contando: «2 de 3 profesores …» y no «El único»", () => {
    const t = titulo(tableroHistoricoDelCurso, "CURSO");
    expect(t).toBe("2 de 3 profesores con más de un periodo subieron entre su primer y su último periodo");
    expect(t).not.toMatch(/El único/);
  });
});

// --- Revisión del 2026-12-18 (segundo juez a ciegas) ---

describe("«Alumnos» solo con un PI y un curso; con otro alcance, «Calificaciones» y lo que se repite", () => {
  const ALUMNOS = "Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
  const CALIFICACIONES = "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };

  /**
   * Dos secciones de 2026-1, con 70 y con 80 de 100 en cada PI de `pis`: las dos de un mismo curso (999101) o una de 999101 y otra de 999102.
   * Con un PI son 150 de 200 y con dos PI son 300 de 400. En los dos casos es floor((2000 · 150 + 200) / 400) = 750, o sea 75,0 %, y la meta
   * de 80 % pide 160 de 200: faltan 10 alumnos con un PI.
   */
  function conAlcance(pis: string[], cursos: 1 | 2): RespuestaTablero {
    const secciones = [
      seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]),
      cursos === 1 ? seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos]) : seccion("2026-1", "999102", ORGANICA_999, "702", [PROF.dos]),
    ];
    const filas = pis.flatMap((pi) => [fila(0, de100(70), { ...IND, pi }), fila(1, de100(80), { ...IND, pi })]);
    return resp(secciones, filas, CARRERA_IND);
  }

  it.each([
    { caso: "un PI y un curso", pis: ["4.1"], cursos: 1 as const, vista: "CURSO" as const, titulo: ALUMNOS, denominador: "150 de 200 alumnos", distancia: "Faltan 5,0 puntos para la meta, 10 alumnos más con nivel 3 o 4." },
    {
      caso: "varios PI y un curso",
      pis: ["4.1", "4.2"],
      cursos: 1 as const,
      vista: "CURSO" as const,
      titulo: CALIFICACIONES,
      denominador: "300 de 400 calificaciones, cada alumno cuenta una vez por indicador",
      distancia: "Faltan 5,0 puntos para la meta.",
    },
    {
      caso: "un PI y varios cursos",
      pis: ["4.1"],
      cursos: 2 as const,
      vista: "CARRERA" as const,
      titulo: CALIFICACIONES,
      denominador: "150 de 200 calificaciones, cada alumno cuenta una vez por curso",
      distancia: "Faltan 5,0 puntos para la meta.",
    },
    {
      caso: "un PI y varios cursos, en la vista del profesor",
      pis: ["4.1"],
      cursos: 2 as const,
      vista: "PROFESOR" as const,
      titulo: CALIFICACIONES,
      denominador: "150 de 200 calificaciones, cada alumno cuenta una vez por curso",
      distancia: "Faltan 5,0 puntos para la meta.",
    },
    {
      caso: "varios PI y varios cursos",
      pis: ["4.1", "4.2"],
      cursos: 2 as const,
      vista: "CARRERA" as const,
      titulo: CALIFICACIONES,
      denominador: "300 de 400 calificaciones, cada alumno cuenta una vez por curso e indicador",
      distancia: "Faltan 5,0 puntos para la meta.",
    },
  ])("la tarjeta con $caso dice lo que cuenta", ({ pis, cursos, vista, titulo, denominador, distancia }) => {
    const t = meta(armar(vista, "P8", conAlcance(pis, cursos)));
    expect(t.titulo).toBe(titulo);
    expect(t.denominador).toBe(denominador);
    expect(t.distancia).toBe(distancia);
    if (titulo === CALIFICACIONES) {
      // Lo que no debe pasar: «alumnos» como unidad del denominador, ni el título «Alumnos…», ni la cola de alumnos más.
      expect(t.titulo).not.toMatch(/^Alumnos/);
      expect(t.denominador).not.toMatch(/\d alumnos?$/);
      expect(t.distancia).not.toMatch(/alumnos? más/);
    } else {
      expect(t.titulo).not.toMatch(/^Calificaciones/);
      expect(t.denominador).not.toMatch(/calificaci|cada alumno cuenta/);
    }
  });

  it("el subtítulo de la línea de P9 dice «Alumnos» con un PI y un curso, y «Calificaciones» si la vista junta cursos", () => {
    // 2025-1 con 70 y 2026-1 con 90: el valor más bajo es 70,0 y floor((700 - 100) / 100) · 10 = 60.
    const dosPeriodos = (segundoCurso: [string, string]) =>
      resp(
        [seccion("2025-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", segundoCurso[0], segundoCurso[1], "702", [])],
        [fila(0, de100(70), { ...IND, pi: "4.1" }), fila(1, de100(90), { ...IND, pi: "4.1" })],
      );
    const subtitulo = (r: RespuestaTablero) => pieza(armar("PROFESOR", "P9", r), "linea", "linea").subtitulo;
    expect(subtitulo(dosPeriodos(["999101", QUIMICA_999]))).toBe(`${ALUMNOS} por periodo, escala de 60 % a 100 %`);
    expect(subtitulo(dosPeriodos(["999102", ORGANICA_999]))).toBe(`${CALIFICACIONES} por periodo, escala de 60 % a 100 %`);
    expect(subtitulo(dosPeriodos(["999102", ORGANICA_999]))).not.toMatch(/^Alumnos/);
  });

  it("el subtítulo de los gráficos pequeños de la carrera dice «Alumnos» con un PI, porque cada gráfico es de un solo curso, y «Calificaciones» con dos PI", () => {
    // Química 70 y 90 en dos periodos y Orgánica 74 y 88: el valor más bajo es 70,0 y la escala baja a 60 %. Cada gráfico es de un curso con un PI.
    const dosCursos = (pis: string[]) =>
      resp(
        [seccion("2025-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2025-1", "999102", ORGANICA_999, "702", []), seccion("2026-1", "999102", ORGANICA_999, "702", [])],
        pis.flatMap((pi) => [70, 90, 74, 88].map((l, i) => fila(i, de100(l), { ...IND, pi }))),
        CARRERA_IND,
      );
    const un = pieza(armar("CARRERA", "P9", dosCursos(["4.1"])), "pequenos", "pequenos");
    expect(un.graficos).toHaveLength(2);
    expect(un.subtitulo).toBe(`${ALUMNOS} por periodo, todos con la misma escala de 60 % a 100 %`);
    expect(un.subtitulo).not.toMatch(/^Calificaciones/);
    // Con dos PI cada curso suma las calificaciones de los dos, y el subtítulo dice «Calificaciones».
    const dos = pieza(armar("CARRERA", "P9", dosCursos(["4.1", "4.2"])), "pequenos", "pequenos");
    expect(dos.subtitulo).toBe(`${CALIFICACIONES} por periodo, todos con la misma escala de 60 % a 100 %`);
    expect(dos.subtitulo).not.toMatch(/^Alumnos/);
  });

  it("el subtítulo de P10 dice «Alumnos» con un PI y un curso, y «Calificaciones» con un PI y varios cursos", () => {
    const g4 = { competencias: [{ codigo: "G4", estadio: "REFUERZO" }] };
    const p10 = (segundoCurso: [string, string]) =>
      resp(
        [seccion("2026-2", "999101", QUIMICA_999, "701", []), seccion("2026-2", segundoCurso[0], segundoCurso[1], "702", [])],
        [fila(0, de100(70), { ...IND, pi: "4.1", ...g4 }), fila(1, de100(80), { ...IND, pi: "4.1", ...g4 })],
        CARRERA_IND,
      );
    const subtitulo = (r: RespuestaTablero) => pieza(armar("CARRERA", "P10", r, en({ periodo: ["2026-2"] })), "competencias", "barras").subtitulo;
    const resto = "Inicial, Refuerzo y Logrado son el nivel del curso en el plan de estudios, no el del alumno.";
    expect(subtitulo(p10(["999101", QUIMICA_999]))).toBe(`${ALUMNOS}. ${resto}`);
    expect(subtitulo(p10(["999102", ORGANICA_999]))).toBe(`${CALIFICACIONES}. ${resto}`);
    expect(subtitulo(p10(["999102", ORGANICA_999]))).not.toMatch(/^Alumnos/);
  });
});

describe("la fila de la pieza por PI dice «con nivel 3 o 4» y el subtítulo ya no lo explica", () => {
  // PI 4.1 con 15 de 20 (75,0 %, pide 16: falta 1), PI 4.2 con 37 de 50 (74,0 %, pide 40: faltan 3) y PI 4.3 con 20 de 20.
  const r = resp(
    [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
    [fila(0, [0, 5, 15, 0], { ...IND, pi: "4.1" }), fila(0, [0, 13, 37, 0], { ...IND, pi: "4.2" }), fila(0, [0, 0, 20, 0], { ...IND, pi: "4.3" })],
  );

  it("«faltan 3 alumnos con nivel 3 o 4» y «falta 1 alumno con nivel 3 o 4», y el subtítulo queda en «De menor a mayor porcentaje»", () => {
    const p = pieza(armar("PROFESOR", "P8", r), "por-pi", "barras");
    expect(etiquetas(p)).toEqual(["PI 4.2", "PI 4.1", "PI 4.3"]);
    expect(p.filas.map((f) => f.faltan)).toEqual(["faltan 3 alumnos con nivel 3 o 4", "falta 1 alumno con nivel 3 o 4", null]);
    expect(p.subtitulo).toBe("De menor a mayor porcentaje");
  });

  it("lo que no debe pasar: el texto que acaba en «alumnos» (se lee como alumnos por inscribir) ni la explicación en el subtítulo", () => {
    const p = pieza(armar("PROFESOR", "P8", r), "por-pi", "barras");
    for (const f of p.filas) expect(f.faltan ?? "").not.toMatch(/alumnos?$/);
    expect(p.subtitulo).not.toMatch(/debían|Donde no llega|alumnos/);
  });

  it("con metas distintas el subtítulo es el mismo y ninguna fila dice cuántos faltan", () => {
    // El PI 4.1 con meta de 70 y el 4.2 con meta de 80, los dos con 75 de 100: no hay una meta común que nombrar.
    const distintas = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(75), { ...IND, pi: "4.1", meta: 70.0 }), fila(0, de100(75), { ...IND, pi: "4.2", meta: 80.0 })]);
    const p = pieza(armar("PROFESOR", "P8", distintas), "por-pi", "barras");
    expect(p.metaDecimas).toBeNull();
    expect(p.subtitulo).toBe("De menor a mayor porcentaje");
    expect(p.filas.every((f) => f.faltan === null)).toBe(true);
  });
});

describe("los títulos por entidad dicen «con datos» si hay filas vacías, y P10 nombra la «combinación»", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  /** Tres cursos de una sección con `a`, `b` y `c` de 100, y un cuarto curso con cero calificaciones (una fila vacía) si `conVacio`. */
  function cursos(a: number, b: number, c: number, conVacio: boolean): RespuestaTablero {
    const secciones = [
      seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]),
      seccion("2026-1", "999102", ORGANICA_999, "702", [PROF.dos]),
      seccion("2026-1", "999103", FISICA_999, "703", [PROF.tres]),
      ...(conVacio ? [seccion("2026-1", "999104", "Mecánica Inventada", "704", [PROF.cuatro])] : []),
    ];
    const filas = [fila(0, de100(a), { ...IND, pi: "4.1" }), fila(1, de100(b), { ...IND, pi: "4.1" }), fila(2, de100(c), { ...IND, pi: "4.1" }), ...(conVacio ? [fila(3, [0, 0, 0, 0], { ...IND, pi: "4.1" })] : [])];
    return resp(secciones, filas, CARRERA_IND);
  }
  const tituloDeCursos = (r: RespuestaTablero) => pieza(armar("CARRERA", "P8", r), "por-curso", "barras").titulo;
  const P10 = (r: RespuestaTablero) => pieza(armar("CARRERA", "P10", r, en({ periodo: ["2026-2"] })), "competencias", "barras");
  /** Cuatro combinaciones con 9 de 10 (90,0 %) o con 7 de 10 (70,0 %), de las seis posibles: quedan dos filas sin datos. */
  const conCifra = (logrados: number): RespuestaTablero => ({
    ...tableroAmbientalConSo,
    filas: tableroAmbientalConSo.filas.map((f) => ({ ...f, estudiantes_por_nivel: [0, 10 - logrados, logrados, 0] as [number, number, number, number], logrados, calificados: 10 })),
  });
  /** Dos combinaciones de un solo nivel (Inicial) con G3 y G4, las dos con datos: ninguna fila vacía. */
  const sinVacias = (logrados: number): RespuestaTablero =>
    resp(
      [seccion("2026-2", "999101", QUIMICA_999, "701", [])],
      [
        fila(0, [0, 10 - logrados, logrados, 0], { ...IND, pi: "4.1", competencias: [{ codigo: "G3", estadio: "INICIAL" }] }),
        fila(0, [0, 10 - logrados, logrados, 0], { ...IND, pi: "4.2", competencias: [{ codigo: "G4", estadio: "INICIAL" }] }),
      ],
      CARRERA_IND,
    );

  it("cursos: con una fila vacía dice «Los 3 cursos con datos llegaron a la meta», y sin filas vacías, «Los 3 cursos llegaron a la meta»", () => {
    expect(tituloDeCursos(cursos(85, 90, 82, true))).toBe("Los 3 cursos con datos llegaron a la meta");
    expect(tituloDeCursos(cursos(85, 90, 82, false))).toBe("Los 3 cursos llegaron a la meta");
    expect(tituloDeCursos(cursos(85, 90, 82, false))).not.toMatch(/con datos/);
  });

  it("cursos: con una fila vacía los que empatan dicen «Los 3 cursos con datos empatan», y sin filas vacías, «Los 3 cursos empatan»", () => {
    expect(tituloDeCursos(cursos(70, 70, 70, true))).toBe("Los 3 cursos con datos empatan");
    expect(tituloDeCursos(cursos(70, 70, 70, false))).toBe("Los 3 cursos empatan");
    expect(tituloDeCursos(cursos(70, 70, 70, false))).not.toMatch(/con datos/);
  });

  it("P10: «Las 4 combinaciones con datos llegaron a la meta» y «…con datos empatan» si hay filas vacías", () => {
    expect(P10(conCifra(9)).titulo).toBe("Las 4 combinaciones con datos llegaron a la meta");
    expect(P10(conCifra(7)).titulo).toBe("Las 4 combinaciones con datos empatan");
  });

  it("P10 sin filas vacías conserva la forma de antes", () => {
    expect(P10(sinVacias(9)).titulo).toBe("Las 2 combinaciones llegaron a la meta");
    expect(P10(sinVacias(7)).titulo).toBe("Las 2 combinaciones empatan");
    expect(P10(sinVacias(9)).titulo).not.toMatch(/con datos/);
    expect(P10(sinVacias(7)).titulo).not.toMatch(/con datos/);
  });

  it("P10: «{a} es la combinación más lejana de la meta» y «{a} y {b} son las combinaciones más lejanas de la meta»", () => {
    expect(P10(tableroAmbientalConSo).titulo).toBe("Inicial, G8 Comportamiento ético es la combinación más lejana de la meta");
    const empate: RespuestaTablero = {
      ...tableroAmbientalConSo,
      filas: tableroAmbientalConSo.filas.map((f) => (f.pi === "4.2" ? { ...f, estudiantes_por_nivel: [1, 2, 3, 4], logrados: 7, calificados: 10 } : f)),
    };
    expect(P10(empate).titulo).toBe("Inicial, G8 Comportamiento ético y Logrado, G2 Solución de problemas son las combinaciones más lejanas de la meta");
    // Lo que no debe pasar: el adjetivo suelto, ni la forma larga del nombre del tipo.
    expect(P10(tableroAmbientalConSo).titulo).not.toMatch(/es la más lejana/);
    expect(P10(empate).titulo).not.toMatch(/son las más lejanas|nivel del curso en el plan y competencia/);
  });

  it("P10 sin ninguna combinación con datos conserva la forma larga", () => {
    const sin = { ...tableroAmbientalConSo, filas: tableroAmbientalConSo.filas.map((f) => ({ ...f, estudiantes_por_nivel: [0, 0, 0, 0] as [number, number, number, number], logrados: 0, calificados: 0 })) };
    expect(P10(sin).titulo).toBe("Ninguna combinación de nivel del curso en el plan y competencia tiene datos con estos filtros");
  });
});

describe("los elementos con un solo periodo van en filas compactas, no en una caja de la grilla", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  /**
   * Tres cursos en 2025-1, 2025-2 y 2026-1. Química General tiene los tres periodos (70, 76 y 80). Física I solo 2026-1 con 78 y Química Orgánica
   * solo 2026-1 con 82. Con `conVacio`, Mecánica Inventada tiene una fila de 2026-1 sin calificaciones. El orden es el alfabético del nombre.
   */
  function carrera(conVacio: boolean): RespuestaTablero {
    return resp(
      [
        seccion("2025-1", "999101", QUIMICA_999, "701", []),
        seccion("2025-2", "999101", QUIMICA_999, "701", []),
        seccion("2026-1", "999101", QUIMICA_999, "701", []),
        seccion("2026-1", "999103", FISICA_999, "703", []),
        seccion("2026-1", "999102", ORGANICA_999, "702", []),
        ...(conVacio ? [seccion("2026-1", "999104", "Mecánica Inventada", "704", [])] : []),
      ],
      [
        fila(0, de100(70), { ...IND, pi: "4.1" }),
        fila(1, de100(76), { ...IND, pi: "4.1" }),
        fila(2, de100(80), { ...IND, pi: "4.1" }),
        fila(3, de100(78), { ...IND, pi: "4.1" }),
        fila(4, de100(82), { ...IND, pi: "4.1" }),
        ...(conVacio ? [fila(5, [0, 0, 0, 0], { ...IND, pi: "4.1" })] : []),
      ],
      CARRERA_IND,
    );
  }
  const pequenos = (r: RespuestaTablero) => pieza(armar("CARRERA", "P9", r), "pequenos", "pequenos");

  it("con dos cursos de un periodo y uno de tres, la grilla trae un gráfico y debajo van dos filas con su texto", () => {
    const p = pequenos(carrera(false));
    expect(p.graficos.map((g) => g.nombre)).toEqual([QUIMICA_999]);
    expect(p.graficos[0].valores).toEqual([700, 760, 800]);
    expect(p.compactas).toEqual([
      { nombre: FISICA_999, texto: "Física I solo tiene datos en 2026-1, con 78,0 %.", enMeta: false },
      { nombre: ORGANICA_999, texto: "Química Orgánica solo tiene datos en 2026-1, con 82,0 %.", enMeta: true },
    ]);
  });

  it("lo que no debe pasar: una caja de la grilla con la frase de un solo periodo, ni el consejo de la frase vieja", () => {
    const p = pequenos(carrera(false));
    expect(JSON.stringify(p.graficos)).not.toMatch(/solo tiene datos|Solo tiene datos|Hace falta más de un periodo/);
    expect(p.graficos.every((g) => !("frase" in g))).toBe(true);
    expect(JSON.stringify(p.compactas)).not.toMatch(/Hace falta más de un periodo/);
  });

  it("un curso sin datos queda en las filas compactas con «Sin datos», en el orden de los demás", () => {
    const p = pequenos(carrera(true));
    expect(p.compactas.map((c) => c.texto)).toEqual([
      "Física I solo tiene datos en 2026-1, con 78,0 %.",
      "Mecánica Inventada · Sin datos",
      "Química Orgánica solo tiene datos en 2026-1, con 82,0 %.",
    ]);
    expect(p.compactas[1].enMeta).toBeNull();
    expect(p.graficos.map((g) => g.nombre)).toEqual([QUIMICA_999]);
  });

  it("si ningún elemento tiene más de un periodo, la pieza queda solo con filas compactas y el título no cambia", () => {
    const m = armar("CURSO", "P9", tableroCursoVarios);
    const p = pequenos0(m);
    expect(p.titulo).toBe("Ningún profesor tiene más de un periodo con estos filtros");
    expect(p.graficos).toEqual([]);
    expect(p.compactas.length).toBeGreaterThan(0);
    expect(p.compactas.every((c) => /^.+ solo tiene datos en \d{4}-\d, con \d+,\d %\.$/.test(c.texto) || c.texto.endsWith(" · Sin datos"))).toBe(true);
  });

  it("el título cuenta solo los de más de un periodo y no cambia con las filas compactas", () => {
    // Un solo curso con más de un periodo y que sube de 70,0 a 80,0 %.
    expect(pequenos(carrera(true)).titulo).toBe("El único curso con más de un periodo subió entre su primer y su último periodo");
  });
});

describe("la fila de faltantes dice «alumnos» con las filas de un curso y «calificaciones» con las de varios", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  const porPi = (r: RespuestaTablero) => pieza(armar("PROFESOR", "P8", r), "por-pi", "barras");
  const faltanDe = (p: PiezaDeBarras) => Object.fromEntries(p.filas.map((f) => [f.etiqueta, f.faltan]));

  it("el PI de dos cursos dice «faltan 20 calificaciones» y el PI de un curso dice «faltan 5 alumnos», cada uno con su alcance", () => {
    // PI 4.1 con 70 de 100 en 999101 y 70 de 100 en 999102: 140 de 200 (70,0 %), la meta de 80 % pide 160 y faltan 20.
    // PI 4.2 solo en 999101 con 75 de 100: la meta pide 80 y faltan 5.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999102", ORGANICA_999, "702", [PROF.uno])],
      [fila(0, de100(70), { ...IND, pi: "4.1" }), fila(1, de100(70), { ...IND, pi: "4.1" }), fila(0, de100(75), { ...IND, pi: "4.2" })],
      CARRERA_IND,
    );
    expect(faltanDe(porPi(r))).toEqual({ "PI 4.1": "faltan 20 calificaciones con nivel 3 o 4", "PI 4.2": "faltan 5 alumnos con nivel 3 o 4" });
  });

  it("con un solo faltante, «falta 1 calificación con nivel 3 o 4» si son dos cursos y «falta 1 alumno con nivel 3 o 4» si es uno", () => {
    // PI 4.1 con 8 de 10 en 999101 y 7 de 10 en 999102: 15 de 20 (75,0 %), la meta pide 16 y falta 1. PI 4.2 con 15 de 20 en 999101: falta 1.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999102", ORGANICA_999, "702", [PROF.uno])],
      [fila(0, [0, 2, 8, 0], { ...IND, pi: "4.1" }), fila(1, [0, 3, 7, 0], { ...IND, pi: "4.1" }), fila(0, [0, 5, 15, 0], { ...IND, pi: "4.2" })],
      CARRERA_IND,
    );
    expect(faltanDe(porPi(r))).toEqual({ "PI 4.1": "falta 1 calificación con nivel 3 o 4", "PI 4.2": "falta 1 alumno con nivel 3 o 4" });
  });

  it("lo que no debe pasar: «alumnos» en la fila que suma dos cursos, ni «calificaciones» en la de un solo curso", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999102", ORGANICA_999, "702", [PROF.uno])],
      [fila(0, de100(70), { ...IND, pi: "4.1" }), fila(1, de100(70), { ...IND, pi: "4.1" }), fila(0, de100(75), { ...IND, pi: "4.2" })],
      CARRERA_IND,
    );
    const f = faltanDe(porPi(r));
    expect(f["PI 4.1"]).not.toMatch(/alumno/);
    expect(f["PI 4.2"]).not.toMatch(/calificaci/);
    for (const texto of Object.values(f)) expect(texto).toMatch(/ con nivel 3 o 4$/);
  });

  it("dos secciones del mismo curso siguen diciendo «alumnos», porque el alumno cuenta una vez por curso", () => {
    // Las dos secciones son de 999101 con 70 de 100 cada una: 140 de 200 y faltan 20.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.uno])],
      [fila(0, de100(70), { ...IND, pi: "4.1" }), fila(1, de100(70), { ...IND, pi: "4.1" }), fila(0, de100(75), { ...IND, pi: "4.2" })],
      CARRERA_IND,
    );
    expect(faltanDe(porPi(r))["PI 4.1"]).toBe("faltan 20 alumnos con nivel 3 o 4");
  });
});

describe("«Alumnos» y «Calificaciones» cuentan solo las filas con calificados", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  const ALUMNOS = "Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
  const CALIFICACIONES = "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";

  it("la carrera con 999101 en 85 de 100 y 999102 con 0 calificados dice «Alumnos» y «85 de 100 alumnos»", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999102", ORGANICA_999, "702", [])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    const t = meta(armar("CARRERA", "P8", r));
    expect(t.titulo).toBe(ALUMNOS);
    expect(t.denominador).toBe("85 de 100 alumnos");
    expect(t.denominador).not.toMatch(/calificaci|cada alumno cuenta/);
  });

  it("un PI sin calificados junto a un PI con 85 de 100 en el mismo curso dice «Alumnos» y «85 de 100 alumnos»", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(0, [0, 0, 0, 0], { ...IND, pi: "4.2" })],
      CARRERA_IND,
    );
    const t = meta(armar("PROFESOR", "P8", r));
    expect(t.titulo).toBe(ALUMNOS);
    expect(t.denominador).toBe("85 de 100 alumnos");
  });

  it("con calificados en los dos cursos sigue diciendo «Calificaciones» y lo que se repite", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999102", ORGANICA_999, "702", [])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, de100(85), { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    const t = meta(armar("CARRERA", "P8", r));
    expect(t.titulo).toBe(CALIFICACIONES);
    expect(t.denominador).toBe("170 de 200 calificaciones, cada alumno cuenta una vez por curso");
  });

  it("sin ninguna fila con calificados la tarjeta no escribe cifra y el título conserva «Alumnos» con un PI y un curso", () => {
    const r = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, [0, 0, 0, 0], { ...IND, pi: "4.1" })], CARRERA_IND);
    const t = meta(armar("PROFESOR", "P8", r));
    expect(t.titulo).toBe(ALUMNOS);
    expect(t.denominador).toBeNull();
  });

  it("el subtítulo de la línea de P9 tampoco cuenta el curso sin calificados", () => {
    // 2025-1 con 70 de 100 en 999101 y 2026-1 con 90 de 100 en 999101, más 999102 sin calificados en 2026-1: el valor más bajo es 70,0 y la escala baja a 60 %.
    const r = resp(
      [seccion("2025-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999102", ORGANICA_999, "702", [])],
      [fila(0, de100(70), { ...IND, pi: "4.1" }), fila(1, de100(90), { ...IND, pi: "4.1" }), fila(2, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    expect(pieza(armar("PROFESOR", "P9", r), "linea", "linea").subtitulo).toBe(`${ALUMNOS} por periodo, escala de 60 % a 100 %`);
  });
});

describe("la escala de los gráficos pequeños sale de los gráficos que se dibujan y el subtítulo la dice según cuántos son", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  const ALUMNOS = "Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
  /**
   * Química General con 74 y 88 en 2025-1 y 2026-1 (dos periodos: un gráfico), Física I con 82 y 90 en los mismos (otro gráfico si `conOtroGrafico`), y
   * Química Orgánica solo en 2026-1 con 50 de 100 (una fila compacta). El valor más bajo de los gráficos es 74,0 y floor((740 - 100) / 100) · 10 = 60;
   * con el 50,0 % de la fila compacta bajaría a floor((500 - 100) / 100) · 10 = 40.
   */
  function carrera(conOtroGrafico: boolean, conCompacta: boolean): RespuestaTablero {
    const secciones = [
      seccion("2025-1", "999101", QUIMICA_999, "701", []),
      seccion("2026-1", "999101", QUIMICA_999, "701", []),
      ...(conOtroGrafico ? [seccion("2025-1", "999103", FISICA_999, "703", []), seccion("2026-1", "999103", FISICA_999, "703", [])] : []),
      ...(conCompacta ? [seccion("2026-1", "999102", ORGANICA_999, "702", [])] : []),
    ];
    const valores = [74, 88, ...(conOtroGrafico ? [82, 90] : []), ...(conCompacta ? [50] : [])];
    return resp(
      secciones,
      valores.map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      CARRERA_IND,
    );
  }
  const pequenos = (r: RespuestaTablero) => pieza(armar("CARRERA", "P9", r), "pequenos", "pequenos");

  it("con dos gráficos y una fila compacta de 50,0 % la escala es la de los gráficos y el subtítulo dice «todos con la misma escala de 60 % a 100 %»", () => {
    const p = pequenos(carrera(true, true));
    expect(p.graficos).toHaveLength(2);
    expect(p.compactas).toHaveLength(1);
    expect(p.ymin).toBe(60);
    expect(p.subtitulo).toBe(`${ALUMNOS} por periodo, todos con la misma escala de 60 % a 100 %`);
    expect(p.ymin).not.toBe(40);
  });

  it("con un solo gráfico y una fila compacta de 50,0 % la escala sigue en 60 % y el subtítulo dice «con la escala de 60 % a 100 %», sin «todos»", () => {
    const p = pequenos(carrera(false, true));
    expect(p.graficos).toHaveLength(1);
    expect(p.compactas).toHaveLength(1);
    expect(p.ymin).toBe(60);
    expect(p.subtitulo).toBe(`${ALUMNOS} por periodo, con la escala de 60 % a 100 %`);
    expect(p.subtitulo).not.toMatch(/todos|misma/);
  });

  it("con un solo gráfico y ninguna fila compacta dice lo mismo, «con la escala de 60 % a 100 %»", () => {
    const p = pequenos(carrera(false, false));
    expect(p.graficos).toHaveLength(1);
    expect(p.subtitulo).toBe(`${ALUMNOS} por periodo, con la escala de 60 % a 100 %`);
  });

  it("sin ningún gráfico el subtítulo no dice escala, porque no hay eje que explicar", () => {
    // Química General con 74 en 2026-1 y Química Orgánica con 50 en 2026-1: los dos tienen un solo periodo.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999102", ORGANICA_999, "702", [])],
      [74, 50].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      CARRERA_IND,
    );
    const p = pequenos(r);
    expect(p.graficos).toEqual([]);
    expect(p.compactas).toHaveLength(2);
    expect(p.subtitulo).toBe(`${ALUMNOS} por periodo`);
    expect(p.subtitulo).not.toMatch(/escala/);
  });
});

describe("los títulos de secciones y de indicadores dicen «con datos» si la pieza dibuja filas sin datos", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  /** Los niveles de una fila con `n` de 100 en el nivel 3, o de una fila con cero calificados si `n` es nulo. */
  const niveles = (n: number | null): [number, number, number, number] => (n === null ? [0, 0, 0, 0] : de100(n));

  /** Dos o tres secciones de 999101 en 2026-1, cada una con su PI 4.1 y su cifra. */
  function secciones(valores: (number | null)[]): RespuestaTablero {
    return resp(
      valores.map((_, i) => seccion("2026-1", "999101", QUIMICA_999, `70${i + 1}`, [PROF.uno])),
      valores.map((n, i) => fila(i, niveles(n), { ...IND, pi: "4.1" })),
      CARRERA_IND,
    );
  }
  const tituloDeSecciones = (valores: (number | null)[]) => pieza(armar("PROFESOR", "P8", secciones(valores)), "por-seccion", "barras").titulo;

  /** Una sección de 999101 con un PI por cada valor, de «4.1» en adelante, cada uno de un SO distinto desde el 4 si `conSo`. */
  function indicadores(valores: (number | null)[], conSo: boolean): RespuestaTablero {
    return resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno])],
      valores.map((n, i) => fila(0, niveles(n), { ...IND, pi: `4.${i + 1}`, so: conSo ? 4 + i : 4 })),
      CARRERA_IND,
    );
  }
  const tituloDePi = (valores: (number | null)[]) => pieza(armar("PROFESOR", "P8", indicadores(valores, false)), "por-pi", "barras").titulo;
  const tituloDeSo = (valores: (number | null)[]) => pieza(armar("CARRERA", "P8", indicadores(valores, true)), "so-y-pi", "anidada").titulo;

  it("secciones: con una sección vacía dice «Las 2 secciones con datos llegaron a la meta», y sin ella, «Las 2 secciones llegaron a la meta»", () => {
    expect(tituloDeSecciones([85, 90, null])).toBe("Las 2 secciones con datos llegaron a la meta");
    expect(tituloDeSecciones([85, 90])).toBe("Las 2 secciones llegaron a la meta");
    expect(tituloDeSecciones([85, 90])).not.toMatch(/con datos/);
  });

  it("secciones: con una sección vacía las que empatan dicen «Las 2 secciones con datos empatan», y sin ella, «Las 2 secciones empatan»", () => {
    expect(tituloDeSecciones([70, 70, null])).toBe("Las 2 secciones con datos empatan");
    expect(tituloDeSecciones([70, 70])).toBe("Las 2 secciones empatan");
    expect(tituloDeSecciones([70, 70])).not.toMatch(/con datos/);
  });

  it("indicadores: con un PI vacío dice «Todos los PI con datos llegaron a la meta y el más bajo es el PI 4.1», y sin él, la forma de antes", () => {
    expect(tituloDePi([82, 90, null])).toBe("Todos los PI con datos llegaron a la meta y el más bajo es el PI 4.1");
    expect(tituloDePi([82, 90])).toBe("Todos los PI llegaron a la meta y el más bajo es el PI 4.1");
    expect(tituloDePi([82, 90])).not.toMatch(/con datos/);
  });

  it("indicadores: el plural de los más bajos y el empate también dicen «con datos» solo con un PI vacío", () => {
    expect(tituloDePi([82, 82, 95, null])).toBe("Todos los PI con datos llegaron a la meta y los más bajos son los PI 4.1 y 4.2");
    expect(tituloDePi([82, 82, 95])).toBe("Todos los PI llegaron a la meta y los más bajos son los PI 4.1 y 4.2");
    expect(tituloDePi([70, 70, null])).toBe("Los 2 PI con datos empatan");
    expect(tituloDePi([70, 70])).toBe("Los 2 PI empatan");
  });

  it("indicadores: con un PI debajo de la meta y otro vacío el título no dice «llegaron» ni «con datos»", () => {
    expect(tituloDePi([70, 90, null])).toBe("El PI 4.1 es el más bajo");
  });

  it("SO: la pieza de SO de la carrera dice «Todos los SO con datos llegaron a la meta y el más bajo es el SO 4» con un SO vacío", () => {
    expect(tituloDeSo([82, 90, null])).toBe("Todos los SO con datos llegaron a la meta y el más bajo es el SO 4");
    expect(tituloDeSo([82, 90])).toBe("Todos los SO llegaron a la meta y el más bajo es el SO 4");
    expect(tituloDeSo([70, 70, null])).toBe("Los 2 SO con datos empatan");
  });
});

/** El modelo de la pieza de gráficos pequeños de una pantalla. */
function pequenos0(m: ModeloDeLaPantalla): PiezaDePequenos {
  return pieza(m, "pequenos", "pequenos");
}

describe("la línea de contexto de la carrera cuenta solo los cursos, secciones y profesores con calificados", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  /**
   * 999101 con las secciones 701 (profesor Uno) y 702 (Dos), 999102 con la 703 (Tres) y 999103 con la 704 (Cuatro) sin un solo calificado. Cada
   * sección con calificados tiene 85 de 100. La 704 no aporta cifra, así que cuentan 2 cursos, 3 secciones y 3 profesores.
   */
  const conCursoVacio = (calificadosDeLa704: [number, number, number, number]) =>
    resp(
      [
        seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]),
        seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos]),
        seccion("2026-1", "999102", ORGANICA_999, "703", [PROF.tres]),
        seccion("2026-1", "999103", FISICA_999, "704", [PROF.cuatro]),
      ],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, de100(85), { ...IND, pi: "4.1" }), fila(2, de100(85), { ...IND, pi: "4.1" }), fila(3, calificadosDeLa704, { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );

  it("con un curso sin calificados dice «Cubre los 2 cursos con resultados, con 3 secciones y 3 profesores»", () => {
    const m = armar("CARRERA", "P8", conCursoVacio([0, 0, 0, 0]), en({ periodo: ["2026-1"] }));
    expect(m.contexto).toBe("Ingeniería Industrial, periodo 2026-1. Cubre los 2 cursos con resultados, con 3 secciones y 3 profesores.");
    expect(m.contexto).not.toMatch(/3 cursos|4 secciones|4 profesores/);
  });

  it("con calificados en el cuarto curso vuelve a contar los 3 cursos, las 4 secciones y los 4 profesores", () => {
    const m = armar("CARRERA", "P8", conCursoVacio(de100(85)), en({ periodo: ["2026-1"] }));
    expect(m.contexto).toBe("Ingeniería Industrial, periodo 2026-1. Cubre los 3 cursos con resultados, con 4 secciones y 4 profesores.");
  });

  it("un solo curso con datos habla en singular aunque otro curso esté vacío", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999102", ORGANICA_999, "703", [PROF.tres])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    expect(armar("CARRERA", "P8", r, en({ periodo: ["2026-1"] })).contexto).toBe(
      "Ingeniería Industrial, periodo 2026-1. Cubre el único curso con resultados, con 1 sección y 1 profesor.",
    );
  });

  it("la coordinación del curso cuenta también la sección sin calificados y su profesor, como la pieza por sección que la muestra «Sin datos»", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos]), seccion("2026-1", "999101", QUIMICA_999, "703", [PROF.tres])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, de100(70), { ...IND, pi: "4.1" }), fila(2, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    expect(armar("CURSO", "P8", r, en({ periodo: ["2026-1"] })).contexto).toBe("Química General, periodo 2026-1, con 3 secciones y 3 profesores.");
  });

  it("la coordinación del curso con un solo profesor cuenta también su sección sin calificados", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.uno])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    expect(armar("CURSO", "P8", r, en({ periodo: ["2026-1"] })).contexto).toBe(`Química General, periodo 2026-1, 2 secciones, las dos de ${PROF.uno}.`);
  });

  it("la carrera con un curso elegido también cuenta la sección sin calificados", () => {
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos])],
      [fila(0, de100(85), { ...IND, pi: "4.1" }), fila(1, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    expect(armar("CARRERA", "P8", r, en({ periodo: ["2026-1"], curso: ["999101"] })).contexto).toBe("Ingeniería Industrial, Química General, periodo 2026-1, con 2 secciones y 2 profesores.");
  });
});

describe("la tarjeta de la carrera no repite una cuenta que ya dijo la otra", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  const MUCHAS = (logradas: number[], secciones: [string, string, string][]) =>
    resp(
      secciones.map(([curso, nombre, numero]) => seccion("2026-1", curso, nombre, numero, [])),
      logradas.map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      CARRERA_IND,
    );

  it("con tres cursos y cinco secciones escribe las dos cuentas, porque los totales son distintos", () => {
    // 999101 con 85 y 90 (175 de 200, 87,5 %), 999102 con 85 y 60 (145 de 200, 72,5 %) y 999103 con 90 (90,0 %). Llegan 2 de 3 cursos y 4 de 5 secciones.
    const m = armar(
      "CARRERA",
      "P8",
      MUCHAS([85, 90, 85, 60, 90], [["999101", QUIMICA_999, "701"], ["999101", QUIMICA_999, "702"], ["999102", ORGANICA_999, "703"], ["999102", ORGANICA_999, "704"], ["999103", FISICA_999, "705"]]),
      en({ periodo: ["2026-1"] }),
    );
    expect(meta(m).lineas).toEqual(["2 de 3 cursos llegaron a la meta.", "4 de 5 secciones llegaron a la meta."]);
  });

  it("con una sección por curso y ninguno en la meta escribe solo «Ninguno de los 3 cursos llegó a la meta.»", () => {
    const m = armar("CARRERA", "P8", MUCHAS([60, 65, 70], [["999101", QUIMICA_999, "701"], ["999102", ORGANICA_999, "702"], ["999103", FISICA_999, "703"]]), en({ periodo: ["2026-1"] }));
    expect(meta(m).lineas).toEqual(["Ninguno de los 3 cursos llegó a la meta."]);
    expect(meta(m).lineas.join(" ")).not.toMatch(/secciones/);
  });

  it("con una sección por curso y llega uno solo escribe solo «1 de 3 cursos llegó a la meta.»", () => {
    const m = armar("CARRERA", "P8", MUCHAS([85, 65, 70], [["999101", QUIMICA_999, "701"], ["999102", ORGANICA_999, "702"], ["999103", FISICA_999, "703"]]), en({ periodo: ["2026-1"] }));
    expect(meta(m).lineas).toEqual(["1 de 3 cursos llegó a la meta."]);
  });
});

describe("el subtítulo de los gráficos pequeños calla el rango de la escala cuando parte de cero", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  const ALUMNOS = "Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
  /** 999101 con 5 y `b` en 2025-1 y 2026-1 (el 5 % baja la escala a cero) y, si `conOtro`, 999103 con 70 y 80 en los mismos periodos. */
  function carrera(b: number, conOtro: boolean): RespuestaTablero {
    const secciones = [
      seccion("2025-1", "999101", QUIMICA_999, "701", []),
      seccion("2026-1", "999101", QUIMICA_999, "701", []),
      ...(conOtro ? [seccion("2025-1", "999103", FISICA_999, "703", []), seccion("2026-1", "999103", FISICA_999, "703", [])] : []),
    ];
    const valores = [5, b, ...(conOtro ? [70, 80] : [])];
    return resp(
      secciones,
      valores.map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
      CARRERA_IND,
    );
  }
  const pequenos = (r: RespuestaTablero) => pieza(armar("CARRERA", "P9", r), "pequenos", "pequenos");

  it("con dos gráficos y un valor de 5,0 % dice «todos con la misma escala», sin «0 % a 100 %»", () => {
    const p = pequenos(carrera(60, true));
    expect(p.graficos).toHaveLength(2);
    expect(p.ymin).toBe(0);
    expect(p.subtitulo).toBe(`${ALUMNOS} por periodo, todos con la misma escala`);
    expect(p.subtitulo).not.toMatch(/0 % a 100 %/);
  });

  it("con un solo gráfico y un valor de 5,0 % no dice nada de la escala", () => {
    const p = pequenos(carrera(60, false));
    expect(p.graficos).toHaveLength(1);
    expect(p.ymin).toBe(0);
    expect(p.subtitulo).toBe(`${ALUMNOS} por periodo`);
    expect(p.subtitulo).not.toMatch(/escala|todos/);
  });
});

describe("P9 con un solo periodo marca el estado de su valor con el punto de la leyenda", () => {
  const unPeriodo = (logradas: number) =>
    resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, de100(logradas), { ...IND, pi: "4.1" })]);
  const lineaDe = (m: ModeloDeLaPantalla): PiezaDeLinea => pieza(m, "linea", "linea");

  it("90 de 100 llega a la meta, 50 de 100 queda debajo y 80 de 100 llega justo", () => {
    expect(lineaDe(armar("PROFESOR", "P9", unPeriodo(90))).enMeta).toBe(true);
    expect(lineaDe(armar("PROFESOR", "P9", unPeriodo(50))).enMeta).toBe(false);
    expect(lineaDe(armar("PROFESOR", "P9", unPeriodo(80))).enMeta).toBe(true);
  });

  it("con dos periodos o sin periodos con datos no trae estado", () => {
    const dos = resp(
      [seccion("2025-1", "999101", QUIMICA_999, "701", []), seccion("2026-1", "999101", QUIMICA_999, "702", [])],
      [fila(0, de100(90), { ...IND, pi: "4.1" }), fila(1, de100(95), { ...IND, pi: "4.1" })],
    );
    expect(lineaDe(armar("PROFESOR", "P9", dos)).enMeta).toBeNull();
    const sinCalificados = resp([seccion("2026-1", "999101", QUIMICA_999, "701", [])], [fila(0, [0, 0, 0, 0], { ...IND, pi: "4.1" })]);
    expect(lineaDe(armar("PROFESOR", "P9", sinCalificados)).enMeta).toBeNull();
  });
});

// T830. Escenarios de spec 026 cuya prueba cubría solo una parte: aquí van con el dato y el texto del escenario, escritos a mano.
describe("T830 · escenarios que la cobertura dejó en parcial, en el modelo", () => {
  const CARRERA_IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
  const MECANICA = "Mecánica Inventada";
  const TERMODINAMICA = "Termodinámica Inventada";
  const CALIFICACIONES = "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";

  it("Con un PI sin datos el empate de los otros PI dice «con datos»", () => {
    // Los PI 4.1, 4.2 y 4.3 con 84 de 100: (168000 + 100) / 200 = 840,5, o sea 84,0 %, los tres sobre la meta. El PI 4.4 no tiene ninguna calificación.
    const con4_4 = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, de100(84), { ...IND, pi: "4.1" }), fila(0, de100(84), { ...IND, pi: "4.2" }), fila(0, de100(84), { ...IND, pi: "4.3" }), fila(0, [0, 0, 0, 0], { ...IND, pi: "4.4" })],
      CARRERA_IND,
    );
    const p = pieza(armar("PROFESOR", "P8", con4_4), "por-pi", "barras");
    expect(p.titulo).toBe("Los 3 PI con datos empatan");
    // Lo que no debe pasar: contar el PI vacío, callar «con datos» o decir que llegaron, que es lo que dice una pieza sin fila vacía.
    expect(p.titulo).not.toMatch(/Los 4 PI|llegaron|más bajo/);
    expect(p.filas.filter((f) => f.decimas !== null).map((f) => f.cifra)).toEqual(["84,0 %", "84,0 %", "84,0 %"]);
    expect(p.filas.find((f) => f.etiqueta === "PI 4.4")?.decimas).toBeNull();
    // La misma respuesta sin el PI 4.4 dibuja solo tres filas y el título no dice «con datos».
    const sin4_4 = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, de100(84), { ...IND, pi: "4.1" }), fila(0, de100(84), { ...IND, pi: "4.2" }), fila(0, de100(84), { ...IND, pi: "4.3" })],
      CARRERA_IND,
    );
    expect(pieza(armar("PROFESOR", "P8", sin4_4), "por-pi", "barras").titulo).toBe("Los 3 PI empatan");
  });

  it("Cuando ningún curso llega la pantalla lo dice", () => {
    // Una sección por curso en 2026-1: 999103 con 74 de 100 (74,0 %), 999104 con 66 de 100 (66,0 %) y 999105 con 70 de 100 (70,0 %), todos debajo de la meta.
    const r = resp(
      [seccion("2026-1", "999103", FISICA_999, "301", [PROF.uno]), seccion("2026-1", "999104", MECANICA, "401", [PROF.dos]), seccion("2026-1", "999105", TERMODINAMICA, "501", [PROF.tres])],
      [fila(0, de100(74), { ...IND, pi: "4.1" }), fila(1, de100(66), { ...IND, pi: "4.1" }), fila(2, de100(70), { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    const m = armar("CARRERA", "P8", r, en({ periodo: ["2026-1"] }));
    expect(meta(m).lineas).toEqual(["Ninguno de los 3 cursos llegó a la meta."]);
    const p = pieza(m, "por-curso", "barras");
    expect(p.titulo).toBe("Mecánica Inventada es el curso más lejano de la meta");
    expect(p.filas.map((f) => [f.etiqueta, f.cifra, f.estado])).toEqual([
      [MECANICA, "66,0 %", "Debajo de la meta"],
      [TERMODINAMICA, "70,0 %", "Debajo de la meta"],
      [FISICA_999, "74,0 %", "Debajo de la meta"],
    ]);
    // Lo que no debe pasar: que el título diga que llegaron, repita la cuenta de la tarjeta o traiga la cifra de la fila.
    expect(p.titulo).not.toMatch(/llegaron|empatan|66/);
    expect(meta(m).lineas.join(" ")).not.toMatch(/secciones/);
  });

  it("Los títulos de cuenta de las competencias usan el sustantivo corto y concuerdan en femenino", () => {
    // Cuatro combinaciones de 2026-1, Inicial y Refuerzo con G3 y G4, todas con datos y todas con 90 de 100 (90,0 %): ninguna fila vacía.
    const filaDe = (estadio: string, codigo: string, pi: string) => fila(0, de100(90), { ...IND, pi, competencias: [{ codigo, estadio }] });
    const cuatro = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [filaDe("INICIAL", "G3", "4.1"), filaDe("INICIAL", "G4", "4.2"), filaDe("REFUERZO", "G3", "4.3"), filaDe("REFUERZO", "G4", "4.4")],
      CARRERA_IND,
    );
    const p = pieza(armar("CARRERA", "P10", cuatro, en({ periodo: ["2026-1"] })), "competencias", "barras");
    expect(p.filas.map((f) => f.etiqueta)).toEqual(["Inicial, G3", "Inicial, G4", "Refuerzo, G3", "Refuerzo, G4"]);
    expect(p.titulo).toBe("Las 4 combinaciones llegaron a la meta");
    expect(p.titulo).not.toMatch(/con datos|nivel del curso|Los 4/);
    // Un nivel y una competencia sin ningún dato: Logrado con G4 existe en la respuesta, pero con cero calificados. Elegidos los dos, la pieza dibuja esa
    // única fila vacía y la forma larga del nombre queda solo en este título.
    const conVacia = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [filaDe("INICIAL", "G3", "4.1"), filaDe("INICIAL", "G4", "4.2"), filaDe("REFUERZO", "G3", "4.3"), filaDe("REFUERZO", "G4", "4.4"), fila(0, [0, 0, 0, 0], { ...IND, pi: "4.5", competencias: [{ codigo: "G4", estadio: "LOGRADO" }] })],
      CARRERA_IND,
    );
    const sinDatos = pieza(armar("CARRERA", "P10", conVacia, en({ periodo: ["2026-1"], nivel: ["Logrado"], competencia: ["G4"] })), "competencias", "barras");
    expect(sinDatos.filas.map((f) => [f.etiqueta, f.decimas])).toEqual([["Logrado, G4", null]]);
    expect(sinDatos.titulo).toBe("Ninguna combinación de nivel del curso en el plan y competencia tiene datos con estos filtros");
    expect(sinDatos.titulo).not.toMatch(/Ningún combinación|Ninguna curso/);
  });

  it("Un solo curso con más de un periodo se nombra como el único", () => {
    // 999103 en 2024-1 con 80 de 100 (80,0 %) y en 2026-1 con 76 de 100 (76,0 %); 999104 solo en 2026-1 con 70 de 100.
    const r = resp(
      [seccion("2024-1", "999103", FISICA_999, "301", []), seccion("2026-1", "999103", FISICA_999, "301", []), seccion("2026-1", "999104", MECANICA, "401", [])],
      [fila(0, de100(80), { ...IND, pi: "4.1" }), fila(1, de100(76), { ...IND, pi: "4.1" }), fila(2, de100(70), { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    const p = pieza(armar("CARRERA", "P9", r), "pequenos", "pequenos");
    expect(p.titulo).toBe("El único curso con más de un periodo bajó entre su primer y su último periodo");
    expect(p.graficos.map((g) => [g.nombre, g.valores])).toEqual([[FISICA_999, [800, 760]]]);
    // Lo que no debe pasar: contarlo como «1 de 1», decir que subió o que se mantuvo, o meter al curso de un solo periodo en el título.
    expect(p.titulo).not.toMatch(/1 de 1|subió|se mantuvo|2 cursos/);
    expect(p.compactas.map((c) => c.nombre)).toEqual([MECANICA]);
  });

  it("Sin ninguna fila con calificaciones la unidad sale de todas las filas", () => {
    // Dos cursos, 999103 y 999104, con una fila de cero calificados cada uno: sin filas con datos se miran todas, y son dos cursos.
    const r = resp(
      [seccion("2026-1", "999103", FISICA_999, "301", [PROF.uno]), seccion("2026-1", "999104", MECANICA, "401", [PROF.dos])],
      [fila(0, [0, 0, 0, 0], { ...IND, pi: "4.1" }), fila(1, [0, 0, 0, 0], { ...IND, pi: "4.1" })],
      CARRERA_IND,
    );
    const t = meta(armar("CARRERA", "P8", r));
    expect(t.titulo).toBe(CALIFICACIONES);
    // Lo que no debe pasar: «Alumnos» como con un solo curso, ni una cifra ni un denominador inventados.
    expect(t.titulo).not.toMatch(/^Alumnos/);
    expect(t.denominador).toBeNull();
    expect(t.decimas).toBeNull();
    expect(t.cifra).toBe("Sin datos");
  });
});
