import type { Indicador } from "./tipos";

type CifrasDeLaMeta = Pick<Indicador, "alumnos_para_la_meta" | "faltan_para_la_meta" | "pasa_la_meta_por">;

/** Un conteo que el Back mandó, o null si falta (undefined o null) o no es un entero que se pueda contar. */
function conteo(valor: number | null | undefined): number | null {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 ? valor : null;
}

/**
 * La frase de alumnos de P4 y de P6, o null si falta una de las tres cifras de la meta, como con un Back anterior o con un
 * PI que no se mide, o si la sección llega a la meta (spec 020, AD-300): solo la sección a la que le faltan alumnos la lleva.
 */
export function fraseDeAlumnos(i: CifrasDeLaMeta): string | null {
  const pedia = conteo(i.alumnos_para_la_meta);
  const faltan = conteo(i.faltan_para_la_meta);
  const pasa = conteo(i.pasa_la_meta_por);
  if (pedia === null || faltan === null || pasa === null || faltan === 0) return null;
  return `${faltan === 1 ? "Le faltó 1 alumno" : `Le faltaron ${faltan} alumnos`} para llegar a la meta.`;
}

/** Los alumnos sin evidencia de un PI, que no entran en su porcentaje, o null si no hay ninguno. */
export function alumnosSinEvidencia(sinEvidencia: number | null | undefined): string | null {
  const n = conteo(sinEvidencia);
  if (n === null || n === 0) return null;
  return n === 1
    ? "1 alumno sin evidencia en este PI no ha sido considerado en este porcentaje."
    : `${n} alumnos sin evidencia en este PI no han sido considerados en este porcentaje.`;
}

/**
 * El aviso de los alumnos y de las filas que no entran en el resultado, con los alumnos primero (J-95). Una fila rechazada
 * por el código se nombra fila y no alumno, porque el sistema no sabe si lo era. Sin rechazos, o con un Back anterior que no
 * manda los conteos, no hay aviso. Ningún texto da una orden al profesor, que la página ya ofrece «Reemplazar carga».
 */
export function avisosDeRechazos(porNota: number | null | undefined, porCodigo: number | null | undefined): string[] {
  const alumnosFaltantes = conteo(porNota) ?? 0;
  const filas = conteo(porCodigo) ?? 0;
  const avisos: string[] = [];
  if (alumnosFaltantes === 1) avisos.push("Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos».");
  else if (alumnosFaltantes > 1) {
    avisos.push(`Faltan ${alumnosFaltantes} alumnos en este resultado, porque sus filas se rechazaron por el nivel. Están en «Rechazos».`);
  }
  if (filas === 1) avisos.push("1 fila se rechazó por el código del alumno y no entra en este resultado. Está en «Rechazos».");
  else if (filas > 1) {
    avisos.push(`${filas} filas se rechazaron por el código del alumno y no entran en este resultado. Están en «Rechazos».`);
  }
  return avisos;
}
