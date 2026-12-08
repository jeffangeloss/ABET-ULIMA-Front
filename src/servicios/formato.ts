import type { ConteoFilas, Seccion } from "./tipos";

const FORMATO_LIMA = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Muestra una hora ISO 8601 como «28/10/2026 10:15» en hora de Lima (contrato, sección 3.4). */
export function horaDeLima(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  const partes = Object.fromEntries(FORMATO_LIMA.formatToParts(fecha).map((p) => [p.type, p.value]));
  return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`;
}

/** «450002 Principios de Ingeniería Sostenible, sección 410, 2026-2». */
export function etiquetaSeccion(s: Seccion): string {
  return `${s.asignatura.codigo} ${s.asignatura.nombre}, sección ${s.numero}, ${s.periodo}`;
}

/** «11 filas leídas, 10 aceptadas y 1 rechazada», la forma de P4 y P5. */
export function resumenFilas(c: ConteoFilas): string {
  const leidas = c.filas_leidas === 1 ? "1 fila leída" : `${c.filas_leidas} filas leídas`;
  const aceptadas = c.filas_aceptadas === 1 ? "1 aceptada" : `${c.filas_aceptadas} aceptadas`;
  const rechazadas = c.filas_rechazadas === 1 ? "1 rechazada" : `${c.filas_rechazadas} rechazadas`;
  return `${leidas}, ${aceptadas} y ${rechazadas}`;
}

/** «81,8 %», el porcentaje de un decimal de la ruta 12 con coma decimal, sin redondear otra vez (spec 004). */
export function porcentaje(valor: number): string {
  return `${valor.toFixed(1).replace(".", ",")} %`;
}

/** «80 %» o «75,5 %», la meta sin decimal cuando es entera, como en el texto «Meta 80 %» de P6. */
export function meta(valor: number): string {
  return `${Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace(".", ",")} %`;
}

/** «2,91», el promedio de calificación de la ruta 20 con dos decimales y coma, sin redondear otra vez (spec 009). */
export function promedio(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

/**
 * La parte sobre el total en porcentaje con un decimal, redondeada como ROUND(numeric, 1) de PostgreSQL, que lleva la
 * mitad hacia arriba. Trabaja con enteros, así que no arrastra el error del punto flotante. P8 la usa para el tramo
 * «Debajo del nivel esperado», que la ruta 20 no trae y que restar a 100 alejaría una décima (BR-RESULTADOS-15).
 */
export function porcentajeDeConteos(parte: number, total: number): number {
  if (!Number.isSafeInteger(parte) || !Number.isSafeInteger(total) || total <= 0 || parte < 0 || parte > total) {
    throw new RangeError("Los conteos no forman un porcentaje.");
  }
  return Math.floor((2000 * parte + total) / (2 * total)) / 10;
}

/** «9 de 11», cuántos estudiantes logran el nivel esperado de cuántos. */
export function fraccion(logrados: number, de: number): string {
  return `${logrados} de ${de}`;
}

/**
 * Texto de la franja provisional de una sección de la ruta 12 o de una carga de la ruta 13, como _franja del R-17, o null si
 * no es provisional (spec 004 y US-46 de la spec 005).
 */
export function franjaProvisional(s: {
  provisional: boolean | null;
  conjunto_reglas: string | null;
  conjunto_reglas_estado: string | null;
}): string | null {
  if (s.provisional !== true) return null;
  if (s.conjunto_reglas_estado === "APROBADO") {
    return (
      `Resultados provisionales. El conjunto de reglas ${s.conjunto_reglas} está aprobado, pero no define todos los ` +
      "parámetros que usan estos resultados. No usar como evidencia oficial."
    );
  }
  return (
    `Resultados provisionales. Las reglas de la carrera (conjunto ${s.conjunto_reglas}) aún no están aprobadas. ` +
    "No usar como evidencia oficial."
  );
}

/** «15:10», la hora de Lima de un instante ISO 8601, para «Borrador guardado a las 15:10» (spec 005, US-48). */
export function horaCorta(iso: string): string {
  return horaDeLima(iso).slice(-5);
}

/** «1 alumno» o «12 alumnos», el rótulo de FR-011 que P8, P9 y P10 escriben igual. */
export function alumnos(n: number): string {
  return n === 1 ? "1 alumno" : `${n} alumnos`;
}

/** «Debajo de la meta, meta 80 %», o que la meta no está definida, que es el caso de un curso con metas distintas. */
export function estadoDelCurso(c: { en_meta: boolean | null }, metaPct: number | null): string {
  if (c.en_meta === null || metaPct === null) return "Sin meta definida";
  return `${c.en_meta ? "En la meta" : "Debajo de la meta"}, meta ${meta(metaPct)}`;
}

/** «En la meta», «Debajo de la meta» o «Sin meta definida», el estado de una sección frente a la meta de su PI. */
export function estadoDeLaSeccion(enMeta: boolean | null): string {
  if (enMeta === null) return "Sin meta definida";
  return enMeta ? "En la meta" : "Debajo de la meta";
}

/** «A», «A y B» o «A, B y C», para los profesores de una sección y los PI de una competencia. Una lista vacía da texto vacío. */
export function enumerar(lista: readonly string[]): string {
  if (lista.length <= 1) return lista[0] ?? "";
  return `${lista.slice(0, -1).join(", ")} y ${lista[lista.length - 1]}`;
}

/** «1 medición» o «15 mediciones», la unidad de P10 en lugar de «alumnos» (FR-011): una medición es un estudiante en un PI. */
export function mediciones(n: number): string {
  return n === 1 ? "1 medición" : `${n} mediciones`;
}

/** «1 de 1 sección publicada en la meta» o «2 de 3 secciones publicadas en la meta», la frase de P8, P9 y P10. */
export function seccionesEnLaMeta(enMeta: number, publicadas: number): string {
  return `${enMeta} de ${publicadas} ${publicadas === 1 ? "sección publicada" : "secciones publicadas"} en la meta`;
}

/** «1 sección sin carga publicada» o «5 secciones sin carga publicada», con las que faltan para llegar al total. */
export function seccionesSinCarga(faltantes: number): string {
  return `${faltantes} ${faltantes === 1 ? "sección" : "secciones"} sin carga publicada`;
}

/** «12 de 15 mediciones en el nivel esperado o superior (80,0 %)», la cifra de una celda de P10 tal como llega. */
export function medicionesEnElNivel(logrados: number, calificados: number, pct: number): string {
  return `${logrados} de ${mediciones(calificados)} en el nivel esperado o superior (${porcentaje(pct)})`;
}
