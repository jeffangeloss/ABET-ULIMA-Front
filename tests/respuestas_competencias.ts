import type {
  AsignaturaDeLaCelda,
  CompetenciaDeLaMatriz,
  CifrasDelEstadio,
  CompetenciasDeLaCarrera,
  ConteoDeSecciones,
  EstadioDeLaCompetencia,
  EvolucionDeCompetencia,
  PiDelEstadio,
  SeccionDeLaCelda,
} from "../src/servicios/tipos";

// Spec 011. Respuesta de la ruta 24 (contrato, sección 17.4) con las cifras del primer escenario de competencias_por_estadio.feature
// del Back: AMB en 2026-2 con G4 en 60,0 %, 80,0 % y 90,0 % por estadío. Solo datos inventados.

export const PROFESOR_413 = "Profesor Inventado Cuatrocientos Trece";
export const PROFESOR_401 = "Profesor Inventado Cuatrocientos Uno";
export const PROFESOR_UNO = "Profesor Inventado Uno";

export const SIN_CONTEO: ConteoDeSecciones = { total: 0, publicadas: 0, en_meta: 0, debajo_de_la_meta: 0, sin_dato: 0 };

/** Una sección publicada de la celda, sin `seccion_id` porque la ruta 24 no lo trae. */
export function seccionDeCelda(
  numero: string, logrados: number, calificados: number, pct: number, promedio: number, enMeta: boolean, profesores: string[],
): SeccionDeLaCelda {
  return { numero, estado: "PUBLICADA", profesores, logrados, calificados, promedio_nivel: promedio, pct_sobre_calificados: pct, en_meta: enMeta };
}

/** Una sección sin carga publicada, con las cinco cifras en null. */
export function seccionSinCargaDeCelda(numero: string, profesores: string[] = []): SeccionDeLaCelda {
  return { numero, estado: "SIN_CARGA", profesores, logrados: null, calificados: null, promedio_nivel: null, pct_sobre_calificados: null, en_meta: null };
}

export function asignaturaDeCelda(codigo: string, nombre: string, secciones: SeccionDeLaCelda[]): AsignaturaDeLaCelda {
  return { codigo, nombre, secciones };
}

function pis(...cifras: [string, number, number, number | null][]): PiDelEstadio[] {
  return cifras.map(([pi, logrados, calificados, pct]) => ({ pi, logrados, calificados, pct_sobre_calificados: pct }));
}

/** Una celda con mediciones. `cambios` pisa cualquier clave, para los casos de borde. */
export function celdaConMediciones(
  estadio: string, logrados: number, calificados: number, pct: number, promedio: number, enMeta: boolean, niveles: number[],
  conteo: ConteoDeSecciones, indicadores: PiDelEstadio[], asignaturas: AsignaturaDeLaCelda[], cambios: Partial<EstadioDeLaCompetencia> = {},
): EstadioDeLaCompetencia {
  return {
    estadio, nivel_esperado: 3, meta_pct: 80.0, provisional: false, mediciones_por_nivel: niveles, logrados,
    desaprobados: calificados - logrados, calificados, sin_evidencia: 0, pct_sobre_calificados: pct, promedio_nivel: promedio,
    en_meta: enMeta, conteo_secciones: conteo, pis: indicadores, asignaturas, ...cambios,
  };
}

/** Una celda sin mediciones: cero calificados, porcentaje, promedio y meta en null. */
export function celdaSinMediciones(
  estadio: string, conteo: ConteoDeSecciones = SIN_CONTEO, indicadores: PiDelEstadio[] = [], asignaturas: AsignaturaDeLaCelda[] = [],
  cambios: Partial<EstadioDeLaCompetencia> = {},
): EstadioDeLaCompetencia {
  return {
    estadio, nivel_esperado: null, meta_pct: null, provisional: false, mediciones_por_nivel: [0, 0, 0, 0], logrados: 0,
    desaprobados: 0, calificados: 0, sin_evidencia: 0, pct_sobre_calificados: null, promedio_nivel: null, en_meta: null,
    conteo_secciones: conteo, pis: indicadores, asignaturas, ...cambios,
  };
}

export const g4Inicial = celdaConMediciones(
  "INICIAL", 3, 5, 60.0, 2.8, false, [0, 2, 2, 1], { total: 1, publicadas: 1, en_meta: 0, debajo_de_la_meta: 1, sin_dato: 0 },
  pis(["5.1", 1, 2, 50.0], ["5.2", 1, 2, 50.0], ["5.3", 1, 1, 100.0]),
  [asignaturaDeCelda("6511", "Curso Inventado Seis Cinco", [seccionDeCelda("401", 3, 5, 60.0, 2.8, false, [PROFESOR_401])])],
);

export const g4Refuerzo = celdaConMediciones(
  "REFUERZO", 12, 15, 80.0, 3.07, true, [1, 2, 7, 5], { total: 6, publicadas: 1, en_meta: 1, debajo_de_la_meta: 0, sin_dato: 5 },
  pis(["5.1", 4, 5, 80.0], ["5.2", 4, 5, 80.0], ["5.3", 4, 5, 80.0]),
  [
    asignaturaDeCelda("450002", "Principios de Ingeniería Sostenible", [
      seccionDeCelda("413", 12, 15, 80.0, 3.07, true, [PROFESOR_413]),
      seccionSinCargaDeCelda("410"),
      seccionSinCargaDeCelda("411"),
      seccionSinCargaDeCelda("412"),
    ]),
    asignaturaDeCelda("450010", "Gestión Sostenible de Residuos", [seccionSinCargaDeCelda("410"), seccionSinCargaDeCelda("412")]),
  ],
);

export const g4Logrado = celdaConMediciones(
  "LOGRADO", 9, 10, 90.0, 3.3, true, [0, 1, 5, 4], { total: 1, publicadas: 1, en_meta: 1, debajo_de_la_meta: 0, sin_dato: 0 },
  pis(["5.1", 3, 4, 75.0], ["5.2", 3, 3, 100.0], ["5.3", 3, 3, 100.0]),
  [asignaturaDeCelda("5674", "Curso Inventado Cinco Seis", [seccionDeCelda("401", 9, 10, 90.0, 3.3, true, [PROFESOR_401])])],
);

/** G3, que solo mide INICIAL: sus otras dos celdas no tienen secciones. */
const g3Inicial = celdaConMediciones(
  "INICIAL", 2, 5, 40.0, 2.4, false, [1, 2, 1, 1], { total: 1, publicadas: 1, en_meta: 0, debajo_de_la_meta: 1, sin_dato: 0 },
  pis(["3.1", 2, 5, 40.0]),
  [asignaturaDeCelda("6511", "Curso Inventado Seis Cinco", [seccionDeCelda("401", 2, 5, 40.0, 2.4, false, [PROFESOR_401])])],
);

/** E2, con sus dos secciones de 450010 sin carga en REFUERZO. */
const e2Refuerzo = celdaSinMediciones(
  "REFUERZO", { total: 2, publicadas: 0, en_meta: 0, debajo_de_la_meta: 0, sin_dato: 2 }, pis(["2.1", 0, 0, null], ["2.2", 0, 0, null]),
  [asignaturaDeCelda("450010", "Gestión Sostenible de Residuos", [seccionSinCargaDeCelda("410"), seccionSinCargaDeCelda("412")])],
);

function competencia(
  codigo: string, nombre: string, so: number | null, indicadores: string[], estadios: EstadioDeLaCompetencia[],
): CompetenciaDeLaMatriz {
  return { codigo, nombre, so, pis: indicadores, estadios };
}

/** Una competencia sin SO, con los estadíos vacíos. */
function sinSo(codigo: string, nombre: string): CompetenciaDeLaMatriz {
  return competencia(codigo, nombre, null, [], []);
}

/** Una competencia con SO y los tres estadíos sin secciones. */
function vacia(codigo: string, nombre: string, so: number): CompetenciaDeLaMatriz {
  return competencia(codigo, nombre, so, [], [celdaSinMediciones("INICIAL"), celdaSinMediciones("REFUERZO"), celdaSinMediciones("LOGRADO")]);
}

export const competencias2026_2: CompetenciaDeLaMatriz[] = [
  sinSo("G1", "Competencia Inventada Uno"),
  sinSo("G2", "Competencia Inventada Dos"),
  competencia("G3", "Competencia Inventada Tres", 3, ["3.1"], [g3Inicial, celdaSinMediciones("REFUERZO"), celdaSinMediciones("LOGRADO")]),
  competencia("G4", "Competencia Inventada Cuatro", 5, ["5.1", "5.2", "5.3"], [g4Inicial, g4Refuerzo, g4Logrado]),
  sinSo("G5", "Competencia Inventada Cinco"),
  vacia("G6", "Competencia Inventada Seis", 1),
  sinSo("G7", "Competencia Inventada Siete"),
  vacia("G8", "Competencia Inventada Ocho", 4),
  vacia("E1", "Competencia Inventada Nueve", 6),
  competencia("E2", "Competencia Inventada Diez", 2, ["2.1", "2.2"], [celdaSinMediciones("INICIAL"), e2Refuerzo, celdaSinMediciones("LOGRADO")]),
  vacia("E3", "Competencia Inventada Once", 7),
];

/** Las opciones de la ruta 24 en el orden alfabético que da la API (contrato, sección 17.2). */
export const PROFESORES_2026_2 = [PROFESOR_413, PROFESOR_401, PROFESOR_UNO];

/** La ruta 24 de AMB en 2026-2 sin filtro (competencias_por_estadio.feature). */
export const competenciasAmb2026_2: CompetenciasDeLaCarrera = {
  periodo: "2026-2",
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  profesores: PROFESORES_2026_2,
  competencias: competencias2026_2,
};

/** La misma respuesta con otras competencias, sin tocar el resto. */
export function competenciasCon(competencias: CompetenciaDeLaMatriz[]): CompetenciasDeLaCarrera {
  return { ...competenciasAmb2026_2, competencias };
}

/** G4 con el filtro «Profesor Inventado Uno», que deja una sola sección con 4 de 5 y las otras celdas sin mediciones. */
export const competenciasAmbFiltradas: CompetenciasDeLaCarrera = {
  ...competenciasAmb2026_2,
  competencias: competencias2026_2.map((c) =>
    c.codigo !== "G4"
      ? c
      : {
          ...c,
          estadios: [
            celdaSinMediciones("INICIAL"),
            celdaConMediciones(
              "REFUERZO", 4, 5, 80.0, 3.2, true, [0, 1, 2, 2], { total: 1, publicadas: 1, en_meta: 1, debajo_de_la_meta: 0, sin_dato: 0 },
              pis(["5.1", 4, 5, 80.0]),
              [asignaturaDeCelda("450002", "Principios de Ingeniería Sostenible", [seccionDeCelda("413", 4, 5, 80.0, 3.2, true, [PROFESOR_UNO])])],
            ),
            celdaSinMediciones("LOGRADO"),
          ],
        },
  ),
};

/** La respuesta de una carrera sin el mapeo de competencias (D-60) o de una cuenta fuera de la carrera. */
export const competenciasSinMapeo: CompetenciasDeLaCarrera = {
  periodo: "2026-1",
  carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
  profesores: [],
  competencias: [],
};

export const competenciasFueraDeAlcance: CompetenciasDeLaCarrera = {
  periodo: "2026-2",
  carrera: { codigo: null, nombre: null },
  profesores: [],
  competencias: [],
};

/** Las cifras de una celda sin la lista de asignaturas, que la ruta 25 no trae. */
export function sinAsignaturas(e: EstadioDeLaCompetencia): CifrasDelEstadio {
  const { asignaturas: _asignaturas, ...cifras } = e;
  return cifras;
}

/** El REFUERZO de 2024-2 de G4, con las cifras del ejemplo de la sección 17.5 del contrato (60,0 %, provisional). */
const g4Refuerzo2024_2 = celdaConMediciones(
  "REFUERZO", 9, 15, 60.0, 2.73, false, [1, 5, 6, 3], { total: 1, publicadas: 1, en_meta: 0, debajo_de_la_meta: 1, sin_dato: 0 },
  pis(["5.1", 3, 5, 60.0], ["5.2", 3, 5, 60.0], ["5.3", 3, 5, 60.0]), [], { provisional: true },
);

/** La ruta 25 de G4 sin filtro: 2024-2 antes de 2026-2 (contrato, sección 17.5), con INICIAL y LOGRADO sin medición en 2024-2. */
export const evolucionG4: EvolucionDeCompetencia = {
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  profesores: [PROFESOR_401, PROFESOR_413],
  competencia: { codigo: "G4", nombre: "Competencia Inventada Cuatro", so: 5 },
  periodos: [
    { periodo: "2024-2", estadios: [celdaSinMediciones("INICIAL"), g4Refuerzo2024_2, celdaSinMediciones("LOGRADO")].map(sinAsignaturas) },
    { periodo: "2026-2", estadios: [g4Inicial, g4Refuerzo, g4Logrado].map(sinAsignaturas) },
  ],
};

/** G4 con «Profesor Inventado Uno»: solo REFUERZO de 2026-2 con 4 de 5. */
export const evolucionG4Filtrada: EvolucionDeCompetencia = {
  ...evolucionG4,
  periodos: [
    {
      periodo: "2026-2",
      estadios: [
        sinAsignaturas(celdaSinMediciones("INICIAL")),
        sinAsignaturas(celdaConMediciones("REFUERZO", 4, 5, 80.0, 3.2, true, [0, 1, 2, 2], { total: 1, publicadas: 1, en_meta: 1, debajo_de_la_meta: 0, sin_dato: 0 }, pis(["5.1", 4, 5, 80.0]), [])),
        sinAsignaturas(celdaSinMediciones("LOGRADO")),
      ],
    },
  ],
};

/** Una competencia sin periodos con secciones para la cuenta. */
export const evolucionG4SinPeriodos: EvolucionDeCompetencia = { ...evolucionG4, periodos: [] };
