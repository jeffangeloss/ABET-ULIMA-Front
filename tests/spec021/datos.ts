import type { IndicadorDeCarga, IndicadoresCarga } from "../../src/servicios/tipos";
import { indicadoresConPi, mejoraVaciaConCatalogo } from "../respuestas_mejora";
import { conCifras, cifras, indicadores412Meta } from "../respuestas_meta";

const descripciones: Record<string, string> = {
  "4.1": "Aplica responsabilidades éticas y profesionales en una situación de ingeniería",
  "4.2": "Justifica un juicio informado sobre una solución o decisión de ingeniería",
  "4.3": "Valora el impacto de las soluciones de ingeniería en contextos globales, económicos, ambientales y sociales",
  "5.1": "Contribuye al cumplimiento de tareas y metas del equipo",
  "5.2": "Participa en la planificación y organización del trabajo para el logro de objetivos",
  "5.3": "Favorece un entorno colaborativo e inclusivo y ejerce liderazgo compartido cuando corresponde",
};

export const descripcion61 = "Desarrolla y realiza experimentos en el entorno de la ingeniería industrial.";
export const descripcion23 = "Aplica el diseño de ingeniería para proponer soluciones que resuelvan necesidades específicas de su entorno considerando la salud, seguridad y el bienestar general, así como factores globales, culturales, sociales, ambientales y económicos.";

export const conDescripciones = (datos: IndicadoresCarga) => ({
  ...datos,
  indicadores: datos.indicadores.map((i) => ({ ...i, descripcion_pi: descripciones[i.pi] })),
});

const primeros = indicadoresConPi(["4.1", "4.2", "4.3"]).indicadores.map((i) => ({ ...i, so: 4 }));
export const seisPI = conDescripciones({
  ...indicadores412Meta,
  indicadores: [
    { ...indicadores412Meta.indicadores[0], so: 4, pi: "4.1", hallazgo: "4.1: 81,8 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %." },
    conCifras(primeros[1], cifras(9, 2, 0)),
    conCifras(primeros[2], cifras(9, 2, 0)),
    ...indicadores412Meta.indicadores,
  ],
});

export const mejoraSeis = { ...mejoraVaciaConCatalogo, tope_por_campo: 561 };

export function sinNotas(datos: IndicadoresCarga, pi: string): IndicadoresCarga {
  return {
    ...datos,
    indicadores: datos.indicadores.map((i): IndicadorDeCarga => i.pi !== pi ? i : ({
      ...i, estudiantes_por_nivel: [0, 0, 0, 0], logrados: null, calificados: 0, sin_evidencia: i.total,
      pct_sobre_calificados: null, pct_sobre_total: 0, en_meta: null, semaforo: "SIN_DATO", tipo_registro: null,
      hallazgo: `${pi}: sin calificaciones en esta carga.`,
    })),
  };
}
