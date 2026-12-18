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
const conSoSinPi = conExtras(
  {
    ...tableroAmbiental,
    filas: tableroAmbiental.filas.map((f) => ({
      ...f,
      competencias: f.competencias.map((c) => (c.codigo === "G4" ? G4_CON_SO : c)),
    })),
  },
  [
    {
      seccion: seccion("2026-2", "6511", "Sistemas Ambientales", "402", ["Profesor Inventado Seiscientos Dos"]),
      filas: [
        fila(0, [1, 2, 3, 4], { carrera: "AMB", so: 4, pi: "4.1", competencias: [G8_CON_SO] }),
        fila(0, [0, 2, 3, 4], { carrera: "AMB", so: 4, pi: "4.2", competencias: [G2_SIN_SO] }),
      ],
    },
  ].map((e) => ({ ...e, filas: e.filas.map(({ seccion: _s, ...f }) => f) })),
);
/** Spec 026, 17.5. La descripción del SO viaja solo en `indicadores[]`: la del SO 5 y la del SO 4, y ninguna para el SO 3. Los PI no traen descripción. */
const DESCRIPCIONES_DE_SO: Record<number, string> = { 5: DESCRIPCION_SO_5, 4: DESCRIPCION_SO_4 };
const ambientalConIndicadores = conIndicadores(conSoSinPi, [...new Set(conSoSinPi.filas.map((f) => f.pi))]);
export const tableroAmbientalConSo: RespuestaTablero = {
  ...ambientalConIndicadores,
  indicadores: (ambientalConIndicadores.indicadores ?? []).map((i) => ({ ...i, so_descripcion: DESCRIPCIONES_DE_SO[i.so] ?? null })),
};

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

// ---------------------------------------------------------------------------------------------------------------------------------
// Spec 026, T790. Semillas del tablero por rol, todas inventadas: asignaturas de seis cifras que empiezan en 999, profesores «Profesor
// Inventado …» y la carrera Industrial. Las cifras se comprobaron a mano en cada prueba que las usa y no salen de ninguna función.
// ---------------------------------------------------------------------------------------------------------------------------------

export const QUIMICA_999 = "Química General";
export const ORGANICA_999 = "Química Orgánica";
export const FISICA_999 = "Física I";

/** Los profesores de las semillas de la spec 026. */
export const PROF = {
  uno: "Profesor Inventado Uno",
  dos: "Profesor Inventado Dos",
  tres: "Profesor Inventado Tres",
  cuatro: "Profesor Inventado Cuatro",
  cinco: "Profesor Inventado Cinco",
  seis: "Profesor Inventado Seis",
  siete: "Profesor Inventado Siete",
  ocho: "Profesor Inventado Ocho",
  nueve: "Profesor Inventado Nueve",
  diez: "Profesor Inventado Diez",
  once: "Profesor Inventado Once",
} as const;

/**
 * Agrega a una respuesta la lista `indicadores` de la sección 17.5 del contrato, una entrada por combinación de carrera, SO y PI en el
 * orden de carrera, SO y PI, con descripciones inventadas, y deja en cada fila su posición en `indicador`. `sin` quita la descripción
 * de los PI dados, como un PI del catálogo que no la trae.
 */
export function conIndicadores(base: RespuestaTablero, sin: string[] = []): RespuestaTablero {
  const claves = [...new Set(base.filas.map((f) => `${f.carrera}|${f.so}|${f.pi}`))].sort((a, b) => {
    const [ca, sa, pa] = a.split("|");
    const [cb, sb, pb] = b.split("|");
    return ca.localeCompare(cb) || Number(sa) - Number(sb) || pa.localeCompare(pb, "es", { numeric: true });
  });
  const indicadores = claves.map((k) => {
    const [carrera, so, pi] = k.split("|");
    return {
      carrera,
      so: Number(so),
      pi,
      so_descripcion: `Descripción inventada del SO ${so}.`,
      pi_descripcion: sin.includes(pi) ? null : `Descripción inventada del PI ${pi}.`,
    };
  });
  return { ...base, indicadores, filas: base.filas.map((f) => ({ ...f, indicador: claves.indexOf(`${f.carrera}|${f.so}|${f.pi}`) })) };
}

/** Niveles de 100 calificados con `logrados` en el nivel 3, para que el porcentaje de la fila sea el de sus logrados. */
const de100 = (logrados: number): [number, number, number, number] => [0, 100 - logrados, logrados, 0];

/**
 * La respuesta de la ruta 28 para un PROFESOR (17.5): `profesores` vacía, `carrera` nula. Dicta la 701 y la 702 de 999101 en 2026-1
 * (la 702 la comparte con otro docente que no llega) y la 601 en 2025-1. PI 4.1 y 4.2 del SO 4 en las tres, y el PI 4.3 solo en la 701.
 * 701 de 2026-1: 4.1 18 de 25, 4.2 22 de 25, 4.3 24 de 25. 702: 4.1 20 de 25, 4.2 15 de 25. 601 de 2025-1: 4.1 15 de 20.
 */
export const tableroDelProfesor: RespuestaTablero = conIndicadores({
  carrera: { codigo: null, nombre: null },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: [
    seccion("2026-1", "999101", QUIMICA_999, "701", []),
    seccion("2026-1", "999101", QUIMICA_999, "702", []),
    seccion("2025-1", "999101", QUIMICA_999, "601", []),
  ],
  filas: [
    fila(0, [1, 6, 10, 8], { carrera: "IND", so: 4, pi: "4.1" }),
    fila(0, [0, 3, 12, 10], { carrera: "IND", so: 4, pi: "4.2" }),
    fila(0, [0, 1, 12, 12], { carrera: "IND", so: 4, pi: "4.3" }),
    fila(1, [0, 5, 10, 10], { carrera: "IND", so: 4, pi: "4.1" }),
    fila(1, [4, 6, 8, 7], { carrera: "IND", so: 4, pi: "4.2" }),
    fila(2, [0, 5, 9, 6], { carrera: "IND", so: 4, pi: "4.1" }),
  ],
});

/** La misma respuesta con los nombres que un Back mal hecho mandaría: la vista del profesor no debe escribir ninguno (AD-454). */
export const tableroDelProfesorConNombres: RespuestaTablero = {
  ...tableroDelProfesor,
  secciones: tableroDelProfesor.secciones.map((s, i) => ({ ...s, profesores: i === 1 ? ["Profesor Inventado Ajeno", PROF.uno] : [PROF.uno] })),
};

const CURSO_VARIOS: { prof: string; numero: string; logradas: number }[] = [
  { prof: PROF.uno, numero: "301", logradas: 136 },
  { prof: PROF.uno, numero: "302", logradas: 144 },
  { prof: PROF.dos, numero: "303", logradas: 152 },
  { prof: PROF.tres, numero: "304", logradas: 152 },
  { prof: PROF.cuatro, numero: "305", logradas: 168 },
  { prof: PROF.cuatro, numero: "306", logradas: 168 },
  { prof: PROF.cuatro, numero: "307", logradas: 160 },
  { prof: PROF.cuatro, numero: "308", logradas: 144 },
];

/**
 * La coordinación del curso 999101 en 2026-1, con ocho secciones de 200 calificaciones (dos PI de 100) y cuatro profesores. El PI 4.1
 * lleva 4 logrados más que la mitad de los de la sección y el PI 4.2 4 menos, así que la sección conserva su porcentaje. Logradas de la
 * 301 a la 308: 136, 144, 152, 152, 168, 168, 160 y 144, o sea 1224 de 1600 (76,5 %), 3 de 8 secciones en la meta, el PI 4.1 con 644 de 800
 * y el PI 4.2 con 580 de 800.
 */
export const tableroCursoVarios: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: CURSO_VARIOS.map((s) => seccion("2026-1", "999101", QUIMICA_999, s.numero, [s.prof])),
  filas: CURSO_VARIOS.flatMap((s, i) => [
    fila(i, de100(s.logradas / 2 + 4), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(i, de100(s.logradas / 2 - 4), { carrera: "IND", so: 4, pi: "4.2" }),
  ]),
});

/** La 309 sin profesor y la 310 dictada por dos profesores, las dos de 999101 en 2026-1 con un PI 4.1 de 100 y 80 logrados. */
export const tableroCursoConSinProfesorYCompartida: RespuestaTablero = conExtras(tableroCursoVarios, [
  { seccion: seccion("2026-1", "999101", QUIMICA_999, "309", []), filas: [sinFila(fila(0, de100(80), { carrera: "IND", so: 4, pi: "4.1" }))] },
  {
    seccion: seccion("2026-1", "999101", QUIMICA_999, "310", [PROF.uno, PROF.cuatro]),
    filas: [sinFila(fila(0, de100(60), { carrera: "IND", so: 4, pi: "4.1" }))],
  },
]);

function sinFila(f: FilaDelTablero): Omit<FilaDelTablero, "seccion"> {
  const { seccion: _omitida, ...resto } = f;
  return resto;
}

/**
 * 999102 «Química Orgánica» dictada solo por el Profesor Inventado Uno, con las secciones 801 y 802 en 2025-1 y en 2026-1 y un solo PI
 * 4.1. 2025-1: 74 y 74 de 100 (74,0 %). 2026-1: 78 y 74 de 100 (76,0 %).
 */
export const tableroCursoUnProfesor: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: [
    seccion("2025-1", "999102", ORGANICA_999, "801", [PROF.uno]),
    seccion("2025-1", "999102", ORGANICA_999, "802", [PROF.uno]),
    seccion("2026-1", "999102", ORGANICA_999, "801", [PROF.uno]),
    seccion("2026-1", "999102", ORGANICA_999, "802", [PROF.uno]),
  ],
  filas: [
    fila(0, de100(74), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(1, de100(74), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(2, de100(78), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(3, de100(74), { carrera: "IND", so: 4, pi: "4.1" }),
  ],
});

/** 999101 con un solo profesor en 2025-1 (la 301, 74 de 100) y tres en 2026-1 (la 301, la 302 y la 303, de 70, 80 y 90 de 100). */
export const tableroUnoYTresProfesores: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: [
    seccion("2025-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2026-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.dos]),
    seccion("2026-1", "999101", QUIMICA_999, "303", [PROF.tres]),
  ],
  filas: [
    fila(0, de100(74), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(1, de100(70), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(2, de100(80), { carrera: "IND", so: 4, pi: "4.1" }),
    fila(3, de100(90), { carrera: "IND", so: 4, pi: "4.1" }),
  ],
});

/** Tres profesores de 999101 en tres periodos: el Uno de 70 a 76 a 76, el Dos de 70 a 76 y el Tres de 82 a 80 y solo en 2024-1 y 2026-1. */
export const tableroHistoricoDelCurso: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: [
    seccion("2024-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2025-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2026-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2024-1", "999101", QUIMICA_999, "302", [PROF.dos]),
    seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.dos]),
    seccion("2024-1", "999101", QUIMICA_999, "303", [PROF.tres]),
    seccion("2026-1", "999101", QUIMICA_999, "303", [PROF.tres]),
  ],
  filas: [70, 76, 76, 70, 76, 82, 80].map((l, i) => fila(i, de100(l), { carrera: "IND", so: 4, pi: "4.1" })),
});

/** Tres profesores y una sola vez cada uno en 2026-1, con el Tres solo en ese periodo y con 78 de 100. */
export const tableroProfesorConUnPeriodo: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: [
    seccion("2025-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2026-1", "999101", QUIMICA_999, "301", [PROF.uno]),
    seccion("2025-1", "999101", QUIMICA_999, "302", [PROF.dos]),
    seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.dos]),
    seccion("2026-1", "999101", QUIMICA_999, "303", [PROF.tres]),
  ],
  filas: [70, 76, 72, 74, 78].map((l, i) => fila(i, de100(l), { carrera: "IND", so: 4, pi: "4.1" })),
});

/** 999101 con la 301 de 2025-1 con meta 70,0 y de 2026-1 con meta 80,0, de dos profesores, las dos de 75 logrados de 100. */
export const tableroMetasDistintas: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: [seccion("2025-1", "999101", QUIMICA_999, "301", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.dos])],
  filas: [
    fila(0, de100(75), { carrera: "IND", so: 4, pi: "4.1", meta: 70.0 }),
    fila(1, de100(75), { carrera: "IND", so: 4, pi: "4.1", meta: 80.0 }),
  ],
});

const CURSOS_CARRERA: { codigo: string; nombre: string; secciones: { prof: string; numero: string; logradas: number }[] }[] = [
  {
    codigo: "999103",
    nombre: FISICA_999,
    secciones: [
      { prof: PROF.uno, numero: "301", logradas: 270 },
      { prof: PROF.dos, numero: "302", logradas: 255 },
      { prof: PROF.tres, numero: "303", logradas: 240 },
      { prof: PROF.cuatro, numero: "304", logradas: 240 },
      { prof: PROF.cinco, numero: "305", logradas: 225 },
    ],
  },
  {
    codigo: "999104",
    nombre: "Mecánica Inventada",
    secciones: [
      { prof: PROF.cinco, numero: "401", logradas: 270 },
      { prof: PROF.seis, numero: "402", logradas: 240 },
      { prof: PROF.siete, numero: "403", logradas: 210 },
      { prof: PROF.ocho, numero: "404", logradas: 195 },
      { prof: PROF.nueve, numero: "405", logradas: 195 },
    ],
  },
  {
    codigo: "999105",
    nombre: "Termodinámica Inventada",
    secciones: [
      { prof: PROF.diez, numero: "501", logradas: 240 },
      { prof: PROF.once, numero: "502", logradas: 225 },
      { prof: PROF.uno, numero: "503", logradas: 210 },
      { prof: PROF.dos, numero: "504", logradas: 195 },
      { prof: PROF.seis, numero: "505", logradas: 180 },
    ],
  },
];

/**
 * La coordinación de la carrera Industrial en 2026-1: tres cursos, quince secciones y once profesores, cada sección con tres PI de 100
 * calificados (1.1 y 1.2 del SO 1, 4.1 del SO 4) y `logradas` de 300. Con L la suma de la sección, el PI 1.1 lleva L/3 menos 10, el 1.2
 * L/3 y el 4.1 L/3 más 10. Cursos: 999103 con 1230 de 1500 (82,0 %), 999104 con 1110 (74,0 %) y 999105 con 1050 (70,0 %). Llegan a
 * la meta 4, 2 y 1 secciones, o sea 7 de 15, y un curso de tres. Por PI: el 1.1 980 de 1500, el 1.2 1130 y el 4.1 1280.
 */
export const tableroCarrera: RespuestaTablero = conIndicadores({
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
  secciones: CURSOS_CARRERA.flatMap((c) => c.secciones.map((s) => seccion("2026-1", c.codigo, c.nombre, s.numero, [s.prof]))),
  filas: CURSOS_CARRERA.flatMap((c) => c.secciones).flatMap((s, i) => [
    fila(i, de100(s.logradas / 3 - 10), { carrera: "IND", so: 1, pi: "1.1" }),
    fila(i, de100(s.logradas / 3), { carrera: "IND", so: 1, pi: "1.2" }),
    fila(i, de100(s.logradas / 3 + 10), { carrera: "IND", so: 4, pi: "4.1" }),
  ]),
});

/** Un solo curso de la carrera, el 999103, con sus cinco secciones y sus tres PI. */
export const tableroCarreraConUnCurso: RespuestaTablero = (() => {
  const idx = tableroCarrera.secciones.map((s, i) => (s.asignatura === "999103" ? i : -1)).filter((i) => i >= 0);
  const nuevo = (i: number) => idx.indexOf(i);
  return {
    ...tableroCarrera,
    secciones: idx.map((i) => tableroCarrera.secciones[i]),
    filas: tableroCarrera.filas.filter((f) => idx.includes(f.seccion)).map((f) => ({ ...f, seccion: nuevo(f.seccion) })),
  };
})();
