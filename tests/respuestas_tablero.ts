// Respuestas de la ruta 28 (docs/03-api/contrato.md, sección 17) con datos inventados de la enmienda del 2026-12-09 de la spec
// 011. Viven solo aquí, nunca en src/. Las cifras de cada sección salen de las historias US-180 a US-188 y se comprobaron a mano.
import type { FilaDelTablero, RespuestaTablero, SeccionDelTablero } from "../src/servicios/tablero";

export const PROFESOR_UNO = "Profesor Inventado Setecientos Uno";
export const PROFESOR_DOS = "Profesor Inventado Setecientos Dos";
export const PROFESOR_TRES = "Profesor Inventado Setecientos Tres";
export const PROFESOR_CUATRO = "Profesor Inventado Setecientos Cuatro";
export const PROFESOR_VARIAS = "Profesor Inventado Varias";

export const QUIMICA = "Química General";

export function seccion(
  periodo: string,
  asignatura: string,
  asignatura_nombre: string,
  numero: string,
  profesores: string[],
): SeccionDelTablero {
  return { periodo, asignatura, asignatura_nombre, numero, profesores };
}

interface OpcionesDeFila {
  so?: number;
  pi?: string;
  carrera?: string;
  nivelEsperado?: number | null;
  meta?: number | null;
  sinEvidencia?: number;
  provisional?: boolean;
  competencias?: { codigo: string; estadio: string }[];
  logrados?: number | null;
}

/** Una fila de la ruta 28 con los logrados y los calificados que salen de sus conteos y de su nivel esperado. */
export function fila(indice: number, niveles: [number, number, number, number], o: OpcionesDeFila = {}): FilaDelTablero {
  const nivelEsperado = o.nivelEsperado === undefined ? 3 : o.nivelEsperado;
  const logrados =
    o.logrados !== undefined
      ? o.logrados
      : nivelEsperado === null
        ? null
        : niveles.reduce((suma, n, k) => (k + 1 >= nivelEsperado ? suma + n : suma), 0);
  return {
    seccion: indice,
    carrera: o.carrera ?? "IND",
    so: o.so ?? 6,
    pi: o.pi ?? "6.1",
    estudiantes_por_nivel: niveles,
    logrados,
    calificados: niveles.reduce((a, b) => a + b, 0),
    sin_evidencia: o.sinEvidencia ?? 0,
    nivel_esperado: nivelEsperado,
    meta_pct: o.meta === undefined ? 80.0 : o.meta,
    provisional: o.provisional ?? true,
    competencias: o.competencias ?? [],
  };
}

const IND = [{ codigo: "IND", nombre: "Ingeniería Industrial" }];
const AMB = [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }];

/**
 * Semilla de Química General (5643, PI 6.1, meta 80,0, nivel esperado 3, R-2026-BORRADOR provisional) en tres periodos:
 * 2025-1 6 de 10 (2,70), 2025-2 8 de 12 (2,75) y 2026-1 12 de 15 (80,0 y 3,07). La 704 no trae fila.
 */
export const tableroQuimica: RespuestaTablero = {
  carrera: { codigo: null, nombre: null },
  carreras: IND,
  secciones: [
    seccion("2025-1", "5643", QUIMICA, "701", [PROFESOR_UNO]),
    seccion("2025-1", "5643", QUIMICA, "702", [PROFESOR_DOS]),
    seccion("2025-2", "5643", QUIMICA, "701", [PROFESOR_UNO]),
    seccion("2025-2", "5643", QUIMICA, "702", [PROFESOR_DOS]),
    seccion("2025-2", "5643", QUIMICA, "703", [PROFESOR_CUATRO]),
    seccion("2026-1", "5643", QUIMICA, "701", [PROFESOR_UNO]),
    seccion("2026-1", "5643", QUIMICA, "702", [PROFESOR_DOS]),
    seccion("2026-1", "5643", QUIMICA, "703", [PROFESOR_TRES]),
  ],
  filas: [
    fila(0, [0, 1, 2, 2]),
    fila(1, [1, 2, 2, 0]),
    fila(2, [0, 1, 2, 1]),
    fila(3, [0, 1, 3, 1]),
    fila(4, [1, 1, 1, 0], { sinEvidencia: 1 }),
    fila(5, [0, 0, 3, 2]),
    fila(6, [0, 1, 2, 2]),
    fila(7, [1, 1, 2, 1]),
  ],
};

/** Agrega secciones y filas a una respuesta. Las filas nombran su sección por la posición dentro de las nuevas. */
export function conExtras(
  base: RespuestaTablero,
  extras: { seccion: SeccionDelTablero; filas: Omit<FilaDelTablero, "seccion">[] }[],
): RespuestaTablero {
  const secciones = [...base.secciones];
  const filas = [...base.filas];
  for (const e of extras) {
    secciones.push(e.seccion);
    for (const f of e.filas) filas.push({ ...f, seccion: secciones.length - 1 });
  }
  return { ...base, secciones, filas };
}

const sinSeccion = (f: FilaDelTablero): Omit<FilaDelTablero, "seccion"> => {
  const { seccion: _omitida, ...resto } = f;
  return resto;
};

/** Una sección de 5643 en 2026-1 con una sola fila del PI 6.1. */
export function quimica2026(numero: string, profesores: string[], niveles: [number, number, number, number], o: OpcionesDeFila = {}) {
  return { seccion: seccion("2026-1", "5643", QUIMICA, numero, profesores), filas: [sinSeccion(fila(0, niveles, o))] };
}

/** La semilla con la 705 sin profesor y la 706 con dos profesores (US-181). */
export const tableroConVarias: RespuestaTablero = conExtras(tableroQuimica, [
  quimica2026("705", [], [0, 2, 3, 5]),
  quimica2026("706", [PROFESOR_VARIAS, PROFESOR_UNO], [0, 1, 2, 2]),
]);

/** La semilla con la 707, cuyo conjunto de reglas no define META_LOGRO (US-181). */
export const tableroSinMeta: RespuestaTablero = conExtras(tableroQuimica, [
  quimica2026("707", ["Profesor Inventado Sin Meta"], [0, 1, 2, 2], { meta: null }),
]);

/** US-188. La 705 con 13 de 16 junto a las tres secciones de 2026-1: el total es 25 de 31. */
export const tableroConTrece: RespuestaTablero = conExtras(tableroQuimica, [
  quimica2026("705", ["Profesor Inventado Quinientos"], [1, 2, 6, 7]),
]);

/** US-188. Una sección con 199 estudiantes en el nivel 1 y 1 en el nivel 2: suman 201 en 200. */
export const tableroConPromedioJusto: RespuestaTablero = conExtras(tableroQuimica, [
  quimica2026("708", ["Profesor Inventado Justo"], [199, 1, 0, 0]),
]);

const G4 = [{ codigo: "G4", estadio: "REFUERZO" }];
const G3 = [{ codigo: "G3", estadio: "INICIAL" }];

/**
 * Semilla de Ambiental. 2026-2, G4: 5674-401 (5.1 y 5.2) 9 de 10, 90,0 y 3,30; 450002-413 (5.1, 5.2 y 5.3) 12 de 15, 80,0 y 3,07;
 * 6511-401 (5.1) 3 de 5, 60,0 y 2,80, y la misma 6511-401 en 3.1 de G3 INICIAL. 2024-2, G4: 450002-413 [1, 5, 6, 3], 9 de 15, 60,0.
 */
export const tableroAmbiental: RespuestaTablero = {
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  carreras: AMB,
  secciones: [
    seccion("2024-2", "450002", "Principios de Ingeniería Sostenible", "413", ["Profesor Inventado Cuatrocientos Trece"]),
    seccion("2026-2", "5674", "Química Ambiental", "401", ["Profesor Inventado Cuatrocientos Uno"]),
    seccion("2026-2", "450002", "Principios de Ingeniería Sostenible", "413", ["Profesor Inventado Cuatrocientos Trece"]),
    seccion("2026-2", "6511", "Sistemas Ambientales", "401", ["Profesor Inventado Seiscientos"]),
  ],
  filas: [
    fila(0, [1, 5, 6, 3], { carrera: "AMB", so: 5, pi: "5.1", competencias: G4 }),
    fila(1, [0, 0, 3, 2], { carrera: "AMB", so: 5, pi: "5.1", competencias: G4 }),
    fila(1, [0, 1, 2, 2], { carrera: "AMB", so: 5, pi: "5.2", competencias: G4 }),
    fila(2, [1, 0, 2, 2], { carrera: "AMB", so: 5, pi: "5.1", competencias: G4 }),
    fila(2, [0, 1, 2, 2], { carrera: "AMB", so: 5, pi: "5.2", competencias: G4 }),
    fila(2, [0, 1, 3, 1], { carrera: "AMB", so: 5, pi: "5.3", competencias: G4 }),
    fila(3, [0, 2, 2, 1], { carrera: "AMB", so: 5, pi: "5.1", competencias: G4 }),
    fila(3, [1, 2, 1, 1], { carrera: "AMB", so: 3, pi: "3.1", competencias: G3, nivelEsperado: 2 }),
  ],
};

/**
 * Enmienda del 2026-12-10. El mismo Ambiental con lo que la ruta 28 suma: el nombre y los SO de cada competencia y la descripción
 * del SO de cada fila. G4 «Trabajo colaborativo» contribuye al SO 5, G8 «Comportamiento ético» al SO 4 y G2 «Solución de problemas»
 * a ninguno. Los textos de los SO son inventados.
 */
export const DESCRIPCION_SO_5 = "Habilidad para trabajar efectivamente en equipos que establecen metas y planifican tareas (texto inventado).";
export const DESCRIPCION_SO_4 = "Habilidad para reconocer responsabilidades éticas y profesionales (texto inventado).";
const G4_CON_SO = { codigo: "G4", estadio: "REFUERZO", nombre: "Trabajo colaborativo", so: [5] };
const G8_CON_SO = { codigo: "G8", estadio: "INICIAL", nombre: "Comportamiento ético", so: [4] };
const G2_SIN_SO = { codigo: "G2", estadio: "LOGRADO", nombre: "Solución de problemas", so: [] as number[] };
export const tableroAmbientalConSo: RespuestaTablero = conExtras(
  {
    ...tableroAmbiental,
    filas: tableroAmbiental.filas.map((f) => ({
      ...f,
      so_descripcion: f.so === 5 ? DESCRIPCION_SO_5 : undefined,
      competencias: f.competencias.map((c) => (c.codigo === "G4" ? G4_CON_SO : c)),
    })),
  },
  [
    {
      seccion: seccion("2026-2", "6511", "Sistemas Ambientales", "402", ["Profesor Inventado Seiscientos Dos"]),
      filas: [
        { ...fila(0, [1, 2, 3, 4], { carrera: "AMB", so: 4, pi: "4.1", competencias: [G8_CON_SO] }), so_descripcion: DESCRIPCION_SO_4 },
        { ...fila(0, [0, 2, 3, 4], { carrera: "AMB", so: 4, pi: "4.2", competencias: [G2_SIN_SO] }), so_descripcion: DESCRIPCION_SO_4 },
      ],
    },
  ].map((e) => ({ ...e, filas: e.filas.map(({ seccion: _s, ...f }) => f) })),
);

/** US-187. La respuesta de una coordinación sin ninguna fila. */
export const tableroVacio: RespuestaTablero = { carrera: { codigo: null, nombre: null }, carreras: IND, secciones: [], filas: [] };

/** Dos carreras en el alcance, para el selector de carrera. */
export const tableroConDosCarreras: RespuestaTablero = {
  ...tableroAmbiental,
  carreras: [...AMB, { codigo: "IND", nombre: "Ingeniería Industrial" }],
};

/** La ruta 28 de Industrial cuando el alcance trae Ambiental e Industrial: la respuesta de `?carrera=IND`. */
export const tableroQuimicaDeIndustrial: RespuestaTablero = {
  ...tableroQuimica,
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: tableroConDosCarreras.carreras,
};

/** Un periodo de Ambiental con una sección más, para ordenar las barras por una medida distinta del periodo (US-183). */
export function seccionDeAmbiental(periodo: string, niveles: [number, number, number, number]) {
  const { seccion: _omitida, ...f } = fila(0, niveles, { carrera: "AMB", so: 5, pi: "5.1", competencias: G4 });
  return {
    seccion: seccion(periodo, "450002", "Principios de Ingeniería Sostenible", "413", ["Profesor Inventado Cuatrocientos Trece"]),
    filas: [f],
  };
}
