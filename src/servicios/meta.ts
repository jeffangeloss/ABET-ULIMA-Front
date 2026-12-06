// Spec 015. Textos y reglas de la respuesta de la meta que no calculan nada de la API. El Back decide si la sección llegó a
// la meta y cuántos alumnos le faltaron o le sobraron (BR-RESULTADOS-20), y aquí solo se eligen sus palabras, con singular y
// plural. Ninguna función compara cifras del Back entre sí ni las redondea. El único cálculo es el de los vacíos del dibujo,
// calificados menos logrados menos los que faltaron, que no decide ningún estado (J-100). Las frases son propuestas (J-98).
import { meta, porcentaje } from "./formato";
import type { Indicador } from "./tipos";

/** J-100. Desde 61 calificados el dibujo deja de caber a 375 px y no se dibuja, y la frase sigue. */
export const MAXIMO_DE_CUADRITOS = 60;

/** Cuántos cuadritos lleva cada fila del dibujo. */
export const CUADRITOS_POR_FILA = 10;

type CifrasDeLaMeta = Pick<Indicador, "alumnos_para_la_meta" | "faltan_para_la_meta" | "pasa_la_meta_por"> &
  Partial<Pick<Indicador, "logrados">>;

/** Un conteo que el Back mandó, o null si falta (undefined o null) o no es un entero que se pueda contar. */
function conteo(valor: number | null | undefined): number | null {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 ? valor : null;
}

const alumnos = (n: number) => (n === 1 ? "1 alumno" : `${n} alumnos`);

/**
 * La frase de alumnos de P4 y de P6, o null si falta una de las tres cifras de la meta, como con un Back anterior o con un
 * PI que no se mide. Con las tres y ningún faltante ni sobrante, «llegaron» es lo que el Back dice que logró la sección.
 */
export function fraseDeAlumnos(i: CifrasDeLaMeta): string | null {
  const pedia = conteo(i.alumnos_para_la_meta);
  const faltan = conteo(i.faltan_para_la_meta);
  const pasa = conteo(i.pasa_la_meta_por);
  if (pedia === null || faltan === null || pasa === null) return null;
  if (faltan > 0) return `${faltan === 1 ? "Le faltó 1 alumno" : `Le faltaron ${faltan} alumnos`}: la meta pedía ${pedia}.`;
  if (pasa > 0) return `Pasó la meta por ${alumnos(pasa)}: la meta pedía ${pedia}.`;
  return `Llegó justo: la meta pedía ${pedia} y llegaron ${conteo(i.logrados) ?? pedia}.`;
}

/** «Llegó a la meta de 80 %» o «No llegó a la meta de 80 %», según en_meta del Back, o null si falta él o la meta. */
export function estadoDeLaMeta(i: Pick<Indicador, "en_meta" | "meta_pct">): string | null {
  if (i.en_meta === null || i.meta_pct === null) return null;
  return `${i.en_meta ? "Llegó" : "No llegó"} a la meta de ${meta(i.meta_pct)}`;
}

/** «9 de 11 alumnos en nivel 3 o más (81,8 %).», con el nivel esperado de la respuesta, o null si falta alguna cifra. */
export function cifraDeAlumnos(
  i: Pick<Indicador, "logrados" | "calificados" | "nivel_esperado" | "pct_sobre_calificados">,
): string | null {
  if (i.logrados === null || i.nivel_esperado === null || i.pct_sobre_calificados === null) return null;
  return `${i.logrados} de ${alumnos(i.calificados)} en nivel ${i.nivel_esperado} o más (${porcentaje(i.pct_sobre_calificados)}).`;
}

/** Los alumnos sin evidencia de un PI, que no entran en su porcentaje, o null si no hay ninguno. */
export function alumnosSinEvidencia(sinEvidencia: number | null | undefined): string | null {
  const n = conteo(sinEvidencia);
  if (n === null || n === 0) return null;
  return n === 1
    ? "1 alumno sin evidencia en este PI no entra en este porcentaje."
    : `${n} alumnos sin evidencia en este PI no entran en este porcentaje.`;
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
  if (alumnosFaltantes === 1) avisos.push("Falta 1 alumno en este resultado, porque su fila se rechazó por la nota. Está en «Rechazos».");
  else if (alumnosFaltantes > 1) {
    avisos.push(`Faltan ${alumnosFaltantes} alumnos en este resultado, porque sus filas se rechazaron por la nota. Están en «Rechazos».`);
  }
  if (filas === 1) avisos.push("1 fila se rechazó por el código del alumno y no entra en este resultado. Está en «Rechazos».");
  else if (filas > 1) {
    avisos.push(`${filas} filas se rechazaron por el código del alumno y no entran en este resultado. Están en «Rechazos».`);
  }
  return avisos;
}

/** Lo que dibuja la rejilla de un PI: cuántos cuadritos van llenos, faltantes y vacíos, y cuál lleva la meta. */
export interface Cuadritos {
  llenos: number;
  faltantes: number;
  vacios: number;
  /** El número, desde 1, del cuadrito que lleva el borde grueso de la meta, o null si queda fuera del dibujo. */
  meta: number | null;
}

/**
 * El dibujo de un PI, uno por alumno calificado, o null si no se dibuja: sin las tres cifras de la meta, sin calificados,
 * con más de 60 o con cifras que no caben en el dibujo (J-100). La frase del PI sigue sin él.
 */
export function cuadritosDe(
  i: CifrasDeLaMeta & Pick<Indicador, "calificados">,
): Cuadritos | null {
  const faltan = conteo(i.faltan_para_la_meta);
  const pedia = conteo(i.alumnos_para_la_meta);
  const logrados = conteo(i.logrados);
  if (faltan === null || pedia === null || conteo(i.pasa_la_meta_por) === null || logrados === null) return null;
  if (i.calificados < 1 || i.calificados > MAXIMO_DE_CUADRITOS) return null;
  const vacios = i.calificados - logrados - faltan;
  if (vacios < 0) return null;
  return { llenos: logrados, faltantes: faltan, vacios, meta: pedia >= 1 && pedia <= i.calificados ? pedia : null };
}
