// Respuestas de las rutas 12 y 13 con las cifras de la meta de la spec 015 (contrato, secciones 12.2 y 13.2), con datos
// inventados. Las cifras son las de respuesta_de_la_meta.feature, alumnos_que_no_cuentan.feature y meta_en_mis_logros.feature
// del Back. Las claves nuevas son las que el Back calcula, y estas funciones no las deducen de los niveles.
import type { Constancia, IndicadorDeCarga, IndicadoresCarga, Resultados } from "../src/servicios/tipos";
import { constanciaLimpia, resultadosDeVarias } from "./respuestas";
import { indicadores410, indicadores410SinNotas53, indicadores412 } from "./respuestas_mejora";

/** Las tres cifras de la meta de un PI, como las manda el Back. */
export interface CifrasDeLaMeta {
  alumnos_para_la_meta: number | null;
  faltan_para_la_meta: number | null;
  pasa_la_meta_por: number | null;
}

export const cifras = (alumnos: number, faltan: number, pasa: number): CifrasDeLaMeta => ({
  alumnos_para_la_meta: alumnos,
  faltan_para_la_meta: faltan,
  pasa_la_meta_por: pasa,
});

const SIN_CIFRAS: CifrasDeLaMeta = { alumnos_para_la_meta: null, faltan_para_la_meta: null, pasa_la_meta_por: null };

/** Un PI de la ruta 13 con sus cifras de la meta. */
export function conCifras(i: IndicadorDeCarga, c: CifrasDeLaMeta): IndicadorDeCarga {
  return { ...i, ...c };
}

type Rechazos = { alumnos_rechazados_por_nota: number; filas_rechazadas_por_codigo: number };

/** La cabecera sin filas rechazadas, el valor por omisión de conMeta(). */
const SIN_RECHAZOS: Rechazos = { alumnos_rechazados_por_nota: 0, filas_rechazadas_por_codigo: 0 };

/** La misma respuesta con las cifras de la meta de cada PI, en el orden de la ruta 13, y los dos conteos de la cabecera. */
export function conMeta(
  datos: IndicadoresCarga,
  porPi: CifrasDeLaMeta[],
  rechazos: Rechazos = SIN_RECHAZOS,
): IndicadoresCarga {
  return { ...datos, ...rechazos, indicadores: datos.indicadores.map((i, k) => conCifras(i, porPi[k] ?? SIN_CIFRAS)) };
}

/** La 412 de 450002 de docente.varias@example.invalid. 5.1 [1,1,5,4] 9 de 11, 5.2 [2,3,4,2] 6 de 11, 5.3 [0,1,4,6] 10 de 11. */
export const indicadores412Meta = conMeta(indicadores412, [cifras(9, 0, 0), cifras(9, 3, 0), cifras(9, 0, 1)]);

/** La carga 9 de la 412, que P4 abre con la constancia de la sección 412. */
export const constancia412: Constancia = {
  ...constanciaLimpia,
  carga_id: 9,
  seccion: { seccion_id: 3, asignatura: "450002", numero: "412", periodo: "2026-2" },
  nombre_archivo: "sintetico_20262_450002_412.xlsx",
  hoja: "gc_SINTETICO_20262_450002_412_f",
  subida_por: "docente.varias@example.invalid",
};

/** Un PI de la 410 con 10 calificados (la fila 3 rechazada), el nivel esperado 3, 6 logrados y la meta que pide 8. */
function pi410ConError(pi: string, niveles: [number, number, number, number], logrados: number, pct: number, c: CifrasDeLaMeta) {
  return conCifras(
    {
      ...indicadores410.indicadores[0],
      pi,
      estudiantes_por_nivel: niveles,
      logrados,
      calificados: 10,
      total: 10,
      pct_sobre_calificados: pct,
      pct_sobre_total: pct,
      hallazgo: `${pi}: ${pct.toFixed(1).replace(".", ",")} % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.`,
    },
    c,
  );
}

/** La 410 de 450002 del export con error: la fila 3 rechazada por NIVEL_FUERA_DE_ESCALA, 6, 6 y 7 de 10 y la meta pide 8. */
export const indicadores410ConError: IndicadoresCarga = {
  ...indicadores410,
  alumnos_rechazados_por_nota: 1,
  filas_rechazadas_por_codigo: 0,
  indicadores: [
    pi410ConError("5.1", [2, 2, 3, 3], 6, 60.0, cifras(8, 2, 0)),
    pi410ConError("5.2", [2, 2, 3, 3], 6, 60.0, cifras(8, 2, 0)),
    pi410ConError("5.3", [1, 2, 4, 3], 7, 70.0, cifras(8, 1, 0)),
  ],
};

/** R-PRUEBA-APROBADO en la 410: nivel esperado 2, meta 70 %, 10 de 11 (90,9 %), la meta pide 8 y la pasa por 2. */
export const indicadores410Aprobado: IndicadoresCarga = {
  ...indicadores410,
  conjunto_reglas: "R-PRUEBA-APROBADO",
  conjunto_reglas_estado: "APROBADO",
  provisional: false,
  parametros_pendientes: [],
  meta_pct: 70.0,
  alumnos_rechazados_por_nota: 0,
  filas_rechazadas_por_codigo: 0,
  indicadores: indicadores410.indicadores.map((i) => ({
    ...i,
    nivel_esperado: 2,
    estudiantes_por_nivel: [1, 3, 4, 3],
    logrados: 10,
    pct_sobre_calificados: 90.9,
    pct_sobre_total: 90.9,
    meta_pct: 70.0,
    en_meta: true,
    semaforo: "VERDE",
    hallazgo: `${i.pi}: 90,9 % de alumnos en nivel Satisfactorio o más. Meta 70,0 %.`,
    tipo_registro: "BUENA_PRACTICA",
    ...cifras(8, 0, 2),
  })),
};

const ambarBase = conMeta(indicadores410, [cifras(9, 2, 0), cifras(9, 2, 0), cifras(8, 1, 0)]);

/** R-PRUEBA-SEMAFORO con la columna 5.3 vacía en las filas 2 y 6: 5.3 tiene 7 de 9 (77,8 %), en ámbar, y 2 sin evidencia. */
export const indicadores410Ambar: IndicadoresCarga = {
  ...ambarBase,
  conjunto_reglas: "R-PRUEBA-SEMAFORO",
  parametros_pendientes: ["CONVERSION_NIVEL_0_1", "TRATO_SIN_EVIDENCIA"],
  corte_rojo_pct: 75.0,
  indicadores: ambarBase.indicadores.map((i) =>
    i.pi === "5.3"
      ? {
          ...i,
          estudiantes_por_nivel: [0, 2, 4, 3],
          logrados: 7,
          calificados: 9,
          sin_evidencia: 2,
          pct_sobre_calificados: 77.8,
          pct_sobre_total: 63.6,
          en_meta: false,
          semaforo: "AMBAR",
          hallazgo: "5.3: 77,8 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.",
        }
      : i,
  ),
};

/** La 410 con la columna 5.3 vacía en todas las filas: 5.3 sin calificaciones y sin las cifras de la meta, que el Back manda en null. */
export const indicadores410SinNotasMeta: IndicadoresCarga = {
  ...indicadores410SinNotas53,
  alumnos_rechazados_por_nota: 0,
  filas_rechazadas_por_codigo: 0,
  indicadores: indicadores410SinNotas53.indicadores.map((i, k) => conCifras(i, k < 2 ? cifras(9, 2, 0) : SIN_CIFRAS)),
};

/** Un PI con 61 calificados y 50 logrados, que pasa la meta por 1 alumno: no hay rejilla desde 61. */
export const indicadores61Calificados: IndicadoresCarga = {
  ...indicadores412Meta,
  indicadores: [
    conCifras(
      {
        ...indicadores412.indicadores[0],
        estudiantes_por_nivel: [3, 8, 20, 30],
        logrados: 50,
        calificados: 61,
        total: 61,
        pct_sobre_calificados: 82.0,
        pct_sobre_total: 82.0,
      },
      cifras(49, 0, 1),
    ),
  ],
};

/** El mismo PI con 60 calificados, el tope de la rejilla. */
export const indicadores60Calificados: IndicadoresCarga = {
  ...indicadores61Calificados,
  indicadores: [
    {
      ...indicadores61Calificados.indicadores[0],
      estudiantes_por_nivel: [3, 7, 20, 30],
      calificados: 60,
      total: 60,
      pct_sobre_calificados: 83.3,
      pct_sobre_total: 83.3,
      ...cifras(48, 0, 2),
    },
  ],
};

/** Una copia de la 410 con el Username 99000001 repetido en la fila 12: una fila rechazada por el código y ningún alumno. */
export const indicadores410CodigoRepetido: IndicadoresCarga = {
  ...conMeta(indicadores410, [cifras(9, 2, 0), cifras(9, 2, 0), cifras(9, 1, 0)], {
    alumnos_rechazados_por_nota: 0,
    filas_rechazadas_por_codigo: 1,
  }),
};

/**
 * Lo que el Back calcula con su función pura: el menor número de alumnos cuyo ROUND(100 × n / calificados, 1) llega a la
 * meta, y de ahí lo que faltó o lo que sobró. Solo arma las respuestas simuladas de las secciones que ningún escenario
 * detalla, y el Front nunca la usa.
 */
export function cifrasDelBack(logrados: number, calificados: number, metaPct = 80): CifrasDeLaMeta {
  let alumnos = 0;
  while (Math.floor((2000 * alumnos + calificados) / (2 * calificados)) / 10 < metaPct) alumnos += 1;
  return cifras(alumnos, Math.max(0, alumnos - logrados), Math.max(0, logrados - alumnos));
}

/** La ruta 12 de una respuesta con las cifras de la meta de cada PI con calificaciones y un nivel esperado. */
export function resultadosConMeta(r: Resultados): Resultados {
  return {
    ...r,
    secciones: r.secciones.map((s) => ({
      ...s,
      indicadores: s.indicadores.map((i) =>
        i.en_meta === null || i.logrados === null || i.calificados === 0 ? { ...i, ...SIN_CIFRAS } : { ...i, ...cifrasDelBack(i.logrados, i.calificados) },
      ),
    })),
  };
}

/** La ruta 12 de la 412 de docente.varias@example.invalid con las cifras de la meta, para P6. */
export const resultados412Meta: Resultados = resultadosConMeta(resultadosDeVarias);

/** La misma ruta 12 sin las claves nuevas, como la manda un Back anterior a la spec 015. */
export const resultados412SinMeta: Resultados = resultadosDeVarias;
