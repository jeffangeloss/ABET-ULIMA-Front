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
    expect(p.subtitulo).toBe("De más lejos a más cerca de la meta");
    expect(p.metaDecimas).toBe(800);
  });

  it("R26-014, R26-013 y R26-033 · la pieza por PI nombra el más bajo, define «faltan» en su subtítulo y dice cuántos alumnos faltan", () => {
    // 4.1: 38 de 50 es (76000 + 50) / 100 = 760,5, 76,0 %, y pide ceil(50 · 1599 / 2000) = 40, o sea 2. 4.2: 37 de 50 es 74,0 % y faltan 3.
    // 4.3: 24 de 25 es (48000 + 25) / 50 = 960,5, 96,0 %.
    const p = pieza(P8(), "por-pi", "barras");
    expect(etiquetas(p)).toEqual(["PI 4.2", "PI 4.1", "PI 4.3"]);
    expect(p.filas.map((f) => f.cifra)).toEqual(["74,0 %", "76,0 %", "96,0 %"]);
    expect(p.filas.map((f) => f.faltan)).toEqual(["faltan 3 alumnos", "faltan 2 alumnos", null]);
    expect(p.titulo).toBe("El PI 4.2 es el más bajo");
    expect(p.subtitulo).toBe(
      "De más lejos a más cerca de la meta. Donde no llega, dice cuántos alumnos más debían tener nivel 3 o 4 para alcanzar el 80 %.",
    );
  });

  it("R26-033 · un solo alumno que falta se escribe «falta 1 alumno»", () => {
    // 15 de 20 en 4.1 es (30000 + 20) / 40 = 750,5, 75,0 %. Pide ceil(20 · 1599 / 2000) = 16, o sea 1.
    const r = resp(
      [seccion("2026-1", "999101", QUIMICA_999, "701", [])],
      [fila(0, [0, 5, 15, 0], { ...IND, pi: "4.1" }), fila(0, [0, 0, 20, 0], { ...IND, pi: "4.2" })],
    );
    expect(pieza(armar("PROFESOR", "P8", r), "por-pi", "barras").filas.find((f) => f.etiqueta === "PI 4.1")?.faltan).toBe("falta 1 alumno");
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
    expect(f41.faltan).toBe("falta 1 alumno");
    expect(f41.faltan).not.toBe("faltan 2 alumnos");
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
    expect(p.filas[0].faltan).toBe("faltan 2 alumnos");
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
    expect(p.subtitulo).toBe("De más lejos a más cerca de la meta, con las secciones de cada profesor debajo");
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
      ["PI 4.2", "72,5 %", "faltan 60 alumnos"],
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
      "Ingeniería Industrial, periodo 2026-1. Cubre los 3 cursos con resultados en este periodo, con 15 secciones y 11 profesores.",
    );
  });

  it("R26-022 · con un solo curso habla en singular y la tarjeta no cuenta cursos", () => {
    const m = P8(en({ periodo: ["2026-1"] }), tableroCarreraConUnCurso);
    expect(m.contexto).toBe(
      "Ingeniería Industrial, periodo 2026-1. Cubre el único curso con resultados en este periodo, con 5 secciones y 5 profesores.",
    );
    expect(meta(m).lineas).toEqual(["4 de 5 secciones llegaron a la meta."]);
  });

  it("R26-011 y R26-010 · la tarjeta cuenta 1 de 3 cursos y 7 de 15 secciones, con 75,3 % y 4,7 puntos de la meta", () => {
    // Cursos: 1230, 1110 y 1050 de 1500 (82,0, 74,0 y 70,0 %). Secciones que llegan: 4, 2 y 1. Total 3390 de 4500: (6780000 + 4500) / 9000 = 753,8.
    const t = meta(P8());
    expect(t.lineas).toEqual(["1 de 3 cursos llegó a la meta.", "7 de 15 secciones llegaron a la meta."]);
    expect(t.cifra).toBe("75,3 %");
    expect(t.distancia).toBe("Faltan 4,7 puntos para la meta.");
    expect(t.denominador).toBe("3390 de 4500 calificaciones, cada alumno cuenta una vez por indicador");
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
    expect(p.subtitulo).toBe("De más lejos a más cerca de la meta");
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
    expect(p.subtitulo).toBe("De más lejos a más cerca de la meta, con los PI de cada SO debajo");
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

  it("Cuando todas las secciones llegan, el título de la pieza por sección lo dice con su número", () => {
    const r = resp(
      ["701", "702", "703"].map((n) => seccion("2026-1", "999101", QUIMICA_999, n, [])),
      [82, 90, 80].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
    );
    const p = pieza(armar("PROFESOR", "P8", r), "por-seccion", "barras");
    expect(p.titulo).toBe("Las 3 secciones llegaron a la meta");
    expect(meta(armar("PROFESOR", "P8", r)).lineas).toEqual(["Las 3 secciones llegaron a la meta."]);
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
    expect(l.frase).toBe("Hace falta más de un periodo para dibujar la evolución. Elija otro periodo o quite el filtro de año y ciclo.");
    expect(lineaDe(P9(tableroCursoUnProfesor, en({ periodo: ["2026-1"] }), "CURSO")).titulo).toBe("El curso llega a 76,0 % en 2026-1");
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

  it("Un gráfico pequeño por profesor, en orden alfabético, con la misma escala y la meta, y el último a todo el ancho si son impares", () => {
    // Uno 70, 76 y 76; Dos 70 y 76 en 2024-1 y 2026-1; Tres 82 y 80 en 2024-1 y 2026-1. El valor más bajo es 70,0, y floor((700 - 100) / 100) · 10 = 60.
    const p = pequenos(P9(tableroHistoricoDelCurso));
    expect(p.graficos.map((g) => g.nombre)).toEqual([PROF.dos, PROF.tres, PROF.uno]);
    expect(p.periodos).toEqual(["2024-1", "2025-1", "2026-1"]);
    expect(p.graficos.map((g) => g.valores)).toEqual([[700, null, 760], [820, null, 800], [700, 760, 760]]);
    expect(p.metaDecimas).toBe(800);
    expect(p.ymin).toBe(60);
    expect(p.subtitulo).toBe("Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente) por periodo, todos con la misma escala de 60 % a 100 %");
    expect(p.ultimoCompleto).toBe(true);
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
    expect(p.ultimoCompleto).toBe(false);
  });

  it("R26-017 · el título cuenta cuántos profesores con más de un periodo subieron", () => {
    expect(pequenos(P9(tableroHistoricoDelCurso)).titulo).toBe("2 de 3 profesores con más de un periodo subieron entre su primer y su último periodo");
    expect(pequenos(P9(tableroProfesorConUnPeriodo)).titulo).toBe("2 de 2 profesores con más de un periodo subieron entre su primer y su último periodo");
  });

  it("R26-018 · un profesor con un solo periodo trae una frase y no una línea, y no cuenta en el título", () => {
    const p = pequenos(P9(tableroProfesorConUnPeriodo));
    const tres = p.graficos.find((g) => g.nombre === PROF.tres)!;
    expect(tres.frase).toBe("Solo tiene datos en 2026-1, con 78,0 %. Hace falta más de un periodo para ver su evolución.");
    expect(p.graficos.filter((g) => g.nombre !== PROF.tres).every((g) => g.frase === null)).toBe(true);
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
    expect(combos(P10()).titulo).toBe("Inicial, G8 Comportamiento ético es la combinación de nivel del curso en el plan y competencia más lejana de la meta");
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
