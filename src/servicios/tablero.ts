// Spec 011, enmienda del 2026-12-09, AD-240 y AD-241. Los tipos de la ruta 28 (contrato, sección 17) y las medidas con que P8, P9 y
// P10 suman en el navegador las filas que dejan los segmentadores. Todo es aritmética de enteros con la mitad hacia arriba, que es
// lo que hace ROUND(numeric) de PostgreSQL con conteos no negativos (contrato 17.3), y los vectores de
// tests/tablero/vectores_redondeo.json la comparan con el Back. Ninguna función lee el DOM ni guarda nada.

import { obtenerTablero } from "./api";

export { obtenerTablero };

/**
 * Una competencia de una fila con el estadío de la asignatura (INICIAL, REFUERZO o LOGRADO), tal como llega. Desde la enmienda del
 * 2026-12-10 de la spec 011 trae además su `nombre` y los números de los SO a que contribuye, `so`. Los dos son opcionales,
 * porque un Back anterior no los manda, y entonces P8 no escribe la leyenda de competencias y SO.
 */
export interface CompetenciaDeFila {
  codigo: string;
  estadio: string;
  nombre?: string;
  so?: number[];
}

/** Una sección de la ruta 28, una sola vez, con los nombres de sus profesores como están guardados. */
export interface SeccionDelTablero {
  /** AAAA-C. */
  periodo: string;
  asignatura: string;
  asignatura_nombre: string;
  numero: string;
  profesores: string[];
}

/** Una fila de la ruta 28: un PI de una carga publicada. `seccion` es su posición en `secciones`. */
export interface FilaDelTablero {
  seccion: number;
  carrera: string;
  so: number;
  pi: string;
  /** Calificados en los niveles 1 a 4. */
  estudiantes_por_nivel: number[];
  logrados: number | null;
  calificados: number;
  sin_evidencia: number;
  nivel_esperado: number | null;
  meta_pct: number | null;
  provisional: boolean;
  /** Enmienda del 2026-12-10. La descripción del SO de la fila, opcional como `nombre` y `so` de sus competencias. */
  so_descripcion?: string;
  competencias: CompetenciaDeFila[];
}

/** Cuerpo de GET /api/tablero, la ruta 28. */
export interface RespuestaTablero {
  carrera: { codigo: string | null; nombre: string | null };
  carreras: { codigo: string; nombre: string }[];
  secciones: SeccionDelTablero[];
  filas: FilaDelTablero[];
}

/** Si alguna fila de la respuesta es de una sección de ese curso. */
export function tieneElCurso(respuesta: RespuestaTablero, asignatura: string): boolean {
  return respuesta.filas.some((f) => respuesta.secciones[f.seccion]?.asignatura === asignatura);
}

/** Ninguna carrera del alcance trae filas del curso. Guarda la primera respuesta para que la pantalla siga ofreciendo las carreras. */
export class CursoSinCargas extends Error {
  readonly primera: RespuestaTablero;
  constructor(asignatura: string, primera: RespuestaTablero) {
    super(`El curso ${asignatura} no tiene cargas publicadas en las carreras a su cargo.`);
    this.name = "CursoSinCargas";
    this.primera = primera;
  }
}

/**
 * La ruta 28 para un curso que viene de P7, que lista las secciones de todas las carreras del alcance mientras la ruta 28 toma la
 * primera por omisión: si la primera no trae filas del curso, pide las demás de `carreras` en orden, y si ninguna las trae, falla con
 * `CursoSinCargas`. Con la respuesta de «todas» (sin carrera) no hay otra que probar.
 */
export async function obtenerTableroDelCurso(asignatura: string): Promise<RespuestaTablero> {
  const primera = await obtenerTablero();
  if (tieneElCurso(primera, asignatura)) return primera;
  if (primera.carrera.codigo !== null) {
    for (const c of primera.carreras) {
      if (c.codigo === primera.carrera.codigo) continue;
      const otra = await obtenerTablero(c.codigo);
      if (tieneElCurso(otra, asignatura)) return otra;
    }
  }
  throw new CursoSinCargas(asignatura, primera);
}

/** Lo que dice un segmentador, una celda y un nombre cuando el dato no existe. */
export const EN_BLANCO = "(En blanco)";
export const SIN_DATO = "Sin dato";

// --- Medidas (contrato 17.3) ---

/** Suma de cada nivel por su conteo, S, y suma de los conteos, N, de varias filas. */
function sumasDeNiveles(niveles: Iterable<readonly number[]>): { S: number; N: number } {
  let S = 0;
  let N = 0;
  for (const n of niveles) {
    n.forEach((conteo, k) => {
      S += (k + 1) * conteo;
      N += conteo;
    });
  }
  return { S, N };
}

/** El promedio en centésimos, `floor((200 S + N) / (2 N))`, o null sin estudiantes. */
export function promedioDeNiveles(niveles: readonly number[]): number | null {
  return promedioDeFilasConNiveles([niveles]);
}

function promedioDeFilasConNiveles(niveles: Iterable<readonly number[]>): number | null {
  const { S, N } = sumasDeNiveles(niveles);
  return N === 0 ? null : Math.floor((200 * S + N) / (2 * N));
}

/** El promedio en centésimos de las filas, sumando antes de dividir. */
export function promedioDeFilas(filas: readonly FilaDelTablero[]): number | null {
  return promedioDeFilasConNiveles(filas.map((f) => f.estudiantes_por_nivel));
}

/**
 * El porcentaje de alumnos en el nivel esperado o superior, en décimas: `floor((2000 L + C) / (2 C))`. Es nulo sin calificados, con
 * algún `logrados` nulo o si las filas traen más de un nivel esperado.
 */
export function porcentajeDeFilas(filas: readonly FilaDelTablero[]): number | null {
  let L = 0;
  let C = 0;
  const niveles = new Set<number | null>();
  for (const f of filas) {
    if (f.logrados === null) return null;
    L += f.logrados;
    C += f.calificados;
    niveles.add(f.nivel_esperado);
  }
  if (C === 0 || niveles.size > 1) return null;
  return Math.floor((2000 * L + C) / (2 * C));
}

/** La meta común de las filas, en décimas, o null si difieren o si alguna falta. */
export function metaDeFilas(filas: readonly FilaDelTablero[]): number | null {
  const metas = new Set<number | null>(filas.map((f) => (f.meta_pct === null ? null : Math.round(f.meta_pct * 10))));
  if (metas.size !== 1) return null;
  const [meta] = metas;
  return meta;
}

/** Si el porcentaje, en décimas, llega a la meta, en décimas. Nulo si falta alguno de los dos, como `en_meta()` del Back. */
export function enMeta(porcentajeEnDecimas: number | null, metaEnDecimas: number | null): boolean | null {
  if (porcentajeEnDecimas === null || metaEnDecimas === null) return null;
  return porcentajeEnDecimas >= metaEnDecimas;
}

/**
 * Los alumnos que faltan para la meta con L logrados y C calificados ya sumados de un PI (spec 026, AD-442). Es el menor n entre 0 y C
 * con `floor((2000 n + C) / (2 C))` en décimas igual o mayor que la meta, menos L, y 0 si L ya llega, como `alumnos_para_la_meta()` de
 * `abet_carga/resultados.py`. Despejando, n = ceil(C (2 M - 1) / 2000). Nulo sin calificados, sin logrados o sin meta, y nunca la suma
 * de los faltantes de cada sección.
 */
export function faltanParaLaMeta(logrados: number | null, calificados: number, metaEnDecimas: number | null): number | null {
  if (logrados === null || metaEnDecimas === null || calificados <= 0) return null;
  const pide = Math.max(0, Math.ceil((calificados * (2 * metaEnDecimas - 1)) / 2000));
  return Math.max(0, pide - logrados);
}

/** El veredicto de una sección con sus filas visibles. Nulo si no tiene porcentaje o meta, y entonces no cuenta. */
export function seccionAprobada(filasDeLaSeccion: readonly FilaDelTablero[]): boolean | null {
  return enMeta(porcentajeDeFilas(filasDeLaSeccion), metaDeFilas(filasDeLaSeccion));
}

/** El porcentaje de secciones aprobadas en centésimas, `floor((20000 A + T) / (2 T))` con T = A + B. Nulo con T en cero. */
export function porcentajeDeSecciones(aprobadas: number, conVeredicto: number): number | null {
  if (conVeredicto <= 0) return null;
  return Math.floor((20000 * aprobadas + conVeredicto) / (2 * conVeredicto));
}

/**
 * Logrados y desaprobados de las filas que traen `logrados`. Las que no lo traen no cuentan en ninguno, y si ninguna lo trae no hay
 * dato: los dos son nulos y nunca se escriben ni se dibujan como 0.
 */
export function aprobadosYDesaprobados(filas: readonly FilaDelTablero[]): { aprobados: number | null; desaprobados: number | null } {
  let aprobados = 0;
  let desaprobados = 0;
  let conDato = false;
  for (const f of filas) {
    if (f.logrados === null) continue;
    conDato = true;
    aprobados += f.logrados;
    desaprobados += f.calificados - f.logrados;
  }
  return conDato ? { aprobados, desaprobados } : { aprobados: null, desaprobados: null };
}

// --- Formato en español, con coma decimal ---

/** Un entero en unidades de 10^-escala como texto con punto, «307» con escala 2 es «3.07». Es la forma de los vectores. */
export function aTextoConPunto(valor: number, escala: number): string {
  const factor = 10 ** escala;
  const entera = Math.floor(valor / factor);
  const resto = String(valor % factor).padStart(escala, "0");
  return `${entera}.${resto}`;
}

function conComa(valor: number, escala: number): string {
  return aTextoConPunto(valor, escala).replace(".", ",");
}

/** «3,07». */
export function textoPromedio(centesimas: number | null): string {
  return centesimas === null ? SIN_DATO : conComa(centesimas, 2);
}

/** «80,0 %». */
export function textoPorcentajeDecimas(decimas: number | null): string {
  return decimas === null ? SIN_DATO : `${conComa(decimas, 1)} %`;
}

/** «66,67 %». */
export function textoPorcentajeCentesimas(centesimas: number | null): string {
  return centesimas === null ? SIN_DATO : `${conComa(centesimas, 2)} %`;
}
