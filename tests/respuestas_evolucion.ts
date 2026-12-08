import type {
  CifrasDeLaEvolucion,
  EvolucionCurso,
  PeriodoDeLaEvolucion,
  SeccionDeLaEvolucion,
} from "../src/servicios/tipos";

// Spec 011. Respuesta de la ruta 23 (contrato, sección 17.3) con las cifras del primer escenario de
// evolucion_del_curso.feature del Back: 5643 en 2025-1, 2025-2 y 2026-1, con el PI 6.1 y datos inventados.

export const PROFESOR_701 = "Profesor Inventado Setecientos Uno";
export const PROFESORA_701 = "Profesora Inventada Setecientos Cero";
export const PROFESORA_702 = "Profesora Inventada Setecientos Dos";
export const PROFESOR_703 = "Profesor Inventado Setecientos Tres";

/** Una sección publicada de la ruta 23, con sus profesores. */
export function seccionEvolucion(
  seccionId: number, numero: string, logrados: number, calificados: number, pct: number, promedio: number,
  enMeta: boolean, profesores: string[], cambios: Partial<SeccionDeLaEvolucion> = {},
): SeccionDeLaEvolucion {
  return {
    seccion_id: seccionId, numero, estado: "PUBLICADA", carga_id: seccionId + 100, logrados, calificados, sin_evidencia: 0,
    pct_sobre_calificados: pct, promedio_nivel: promedio, en_meta: enMeta, profesores, ...cambios,
  };
}

/** La sección sin carga publicada y sin profesor, con las cifras en null. */
export function seccionSinCargaEvolucion(seccionId: number, numero: string, profesores: string[] = []): SeccionDeLaEvolucion {
  return {
    seccion_id: seccionId, numero, estado: "SIN_CARGA", carga_id: null, logrados: null, calificados: null, sin_evidencia: null,
    pct_sobre_calificados: null, promedio_nivel: null, en_meta: null, profesores,
  };
}

function cifras(
  niveles: number[], logrados: number, calificados: number, sinEvidencia: number, pct: number | null, promedio: number | null,
  enMeta: boolean | null,
): CifrasDeLaEvolucion {
  return {
    estudiantes_por_nivel: niveles, logrados, desaprobados: calificados - logrados, calificados, sin_evidencia: sinEvidencia,
    total: calificados + sinEvidencia, pct_sobre_calificados: pct, promedio_nivel: promedio, en_meta: enMeta,
  };
}

export const periodo2026_1: PeriodoDeLaEvolucion = {
  periodo: "2026-1", nivel_esperado: 3, meta_pct: 80.0, provisional: false,
  curso: cifras([0, 3, 8, 4], 12, 15, 0, 80.0, 3.07, true),
  conteo_secciones: { total: 4, publicadas: 3, en_meta: 2, debajo_de_la_meta: 1, sin_dato: 1 },
  secciones: [
    seccionEvolucion(41, "702", 5, 5, 100.0, 3.4, true, [PROFESORA_702]),
    seccionEvolucion(40, "701", 4, 5, 80.0, 3.2, true, [PROFESORA_701, PROFESOR_701]),
    seccionEvolucion(42, "703", 3, 5, 60.0, 2.6, false, [PROFESOR_703]),
    seccionSinCargaEvolucion(43, "704"),
  ],
};

export const periodo2025_2: PeriodoDeLaEvolucion = {
  periodo: "2025-2", nivel_esperado: 3, meta_pct: 80.0, provisional: false,
  curso: cifras([1, 3, 6, 2], 8, 12, 1, 66.7, 2.75, false),
  conteo_secciones: { total: 3, publicadas: 3, en_meta: 1, debajo_de_la_meta: 2, sin_dato: 0 },
  secciones: [
    seccionEvolucion(31, "702", 4, 5, 80.0, 3.2, true, [PROFESORA_702]),
    seccionEvolucion(30, "701", 3, 4, 75.0, 2.75, false, [PROFESORA_701, PROFESOR_701]),
    seccionEvolucion(32, "703", 1, 3, 33.3, 2.0, false, [PROFESOR_703], { sin_evidencia: 1 }),
  ],
};

export const periodo2025_1: PeriodoDeLaEvolucion = {
  periodo: "2025-1", nivel_esperado: 3, meta_pct: 80.0, provisional: false,
  curso: cifras([1, 3, 4, 2], 6, 10, 0, 60.0, 2.7, false),
  conteo_secciones: { total: 2, publicadas: 2, en_meta: 1, debajo_de_la_meta: 1, sin_dato: 0 },
  secciones: [
    seccionEvolucion(20, "701", 4, 5, 80.0, 3.1, true, [PROFESOR_701]),
    seccionEvolucion(21, "702", 2, 5, 40.0, 2.3, false, [PROFESORA_702]),
  ],
};

/** El periodo 2025-1 con sus dos secciones sin carga publicada, como en «Un periodo sin cargas publicadas». */
export const periodo2025_1SinCarga: PeriodoDeLaEvolucion = {
  periodo: "2025-1", nivel_esperado: 3, meta_pct: 80.0, provisional: false,
  curso: cifras([0, 0, 0, 0], 0, 0, 0, null, null, null),
  conteo_secciones: { total: 2, publicadas: 0, en_meta: 0, debajo_de_la_meta: 0, sin_dato: 2 },
  secciones: [seccionSinCargaEvolucion(20, "701", [PROFESOR_701]), seccionSinCargaEvolucion(21, "702", [PROFESORA_702])],
};

/** La ruta 23 de 5643 sin filtro, con los periodos en porcentaje descendente. */
export const evolucion5643: EvolucionCurso = {
  asignatura: { codigo: "5643", nombre: "Química General" },
  profesores: [PROFESORA_701, PROFESORA_702, PROFESOR_701, PROFESOR_703],
  indicadores: [{ so: 6, pi: "6.1", periodos: [periodo2026_1, periodo2025_2, periodo2025_1] }],
};

/** La evolución con otros periodos del PI 6.1, sin tocar el resto. */
export function evolucionCon(periodos: PeriodoDeLaEvolucion[]): EvolucionCurso {
  return { ...evolucion5643, indicadores: [{ so: 6, pi: "6.1", periodos }] };
}

/** La ruta 23 con «Profesor Inventado Setecientos Uno», que deja solo la 701 de 2025-2 (contrato, sección 17.3). */
export const evolucion5643Filtrada: EvolucionCurso = {
  ...evolucion5643,
  indicadores: [
    {
      so: 6, pi: "6.1",
      periodos: [
        {
          ...periodo2025_2,
          curso: cifras([0, 1, 2, 1], 3, 4, 0, 75.0, 2.75, false),
          conteo_secciones: { total: 1, publicadas: 1, en_meta: 0, debajo_de_la_meta: 1, sin_dato: 0 },
          secciones: [seccionEvolucion(30, "701", 3, 4, 75.0, 2.75, false, [PROFESORA_701, PROFESOR_701])],
        },
      ],
    },
  ],
};

/** La respuesta de un curso fuera del alcance o de un filtro sin coincidencias, que deja las opciones de profesor. */
export const evolucion5643SinCifras: EvolucionCurso = { ...evolucion5643, indicadores: [] };
