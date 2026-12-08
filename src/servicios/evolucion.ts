// Spec 011, FR-011 y AD-109. Ayudas puras de P9 y P10 para ordenar y colorear lo que la API ya calculó. Ninguna recalcula un
// porcentaje, un promedio ni un conteo (BR-RESULTADOS-11): solo ponen en orden y en una escala lo que llega.
import type { AsignaturaDeLaCelda, SeccionDeLaCelda } from "./tipos";

/**
 * Orden de AD-109 para un eje que va por valor: de mayor a menor, los nulos al final y, a igual valor, el periodo AAAA-C en
 * orden ascendente, que como texto ya ordena por año y ciclo. Devuelve una lista nueva y no cambia la que recibe.
 */
export function ordenDescendente<T>(elementos: readonly T[], valor: (e: T) => number | null, periodo: (e: T) => string): T[] {
  return [...elementos].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (va !== null && vb === null) return -1;
    if (va !== null && vb !== null && va !== vb) return vb - va;
    const pa = periodo(a);
    const pb = periodo(b);
    return pa < pb ? -1 : pa > pb ? 1 : 0;
  });
}

/** Dónde cae un valor entre el menor y el mayor de una tabla: un entero de 0 a 100, «neutro» sin rango o null para un nulo. */
export type PosicionEnRango = number | "neutro" | null;

/** Posición de un porcentaje en el rango de los visibles de su tabla. Los nulos no cuentan para el mínimo ni para el máximo. */
export function posicionEnRango(valor: number | null, visibles: ReadonlyArray<number | null>): PosicionEnRango {
  if (valor === null) return null;
  const numeros = visibles.filter((v): v is number => v !== null);
  const minimo = Math.min(...numeros);
  const maximo = Math.max(...numeros);
  if (maximo === minimo) return "neutro";
  return Math.round(((valor - minimo) / (maximo - minimo)) * 100);
}

/**
 * El fondo CSS de una posición, con los tokens de @theme y sin ningún valor hexadecimal (frontend.md, sección 17). Es una escala
 * divergente de tres paradas: rango-bajo, el neutro claro pendiente-fondo y rango-alto, mezcladas en oklab por tramos (la
 * posición 0 a 49 entre coral y el neutro, 50 el neutro y 51 a 99 entre el neutro y verde azulado). Así la luminosidad sube hacia
 * el centro en cada brazo y no hay el beige pardo de mezclar coral con verde azulado. Un rango sin extensión usa el mismo neutro,
 * y un nulo no lleva fondo.
 */
export function colorDeRango(posicion: PosicionEnRango): string | undefined {
  if (posicion === null) return undefined;
  if (posicion === "neutro" || posicion === 50) return "var(--color-pendiente-fondo)";
  if (posicion <= 0) return "var(--color-rango-bajo)";
  if (posicion >= 100) return "var(--color-rango-alto)";
  if (posicion < 50) return `color-mix(in oklab, var(--color-rango-bajo), var(--color-pendiente-fondo) ${posicion * 2}%)`;
  return `color-mix(in oklab, var(--color-pendiente-fondo), var(--color-rango-alto) ${(posicion - 50) * 2}%)`;
}

/** Una sección de una celda de P10 con la asignatura que la dicta, lista para la tabla por rango. */
export interface SeccionConAsignatura extends SeccionDeLaCelda {
  asignatura: { codigo: string; nombre: string };
}

/**
 * Orden de AD-109 y FR-011 para el detalle de una celda de P10. La ruta 24 ordena las secciones dentro de cada asignatura y no
 * entre asignaturas, así que el Front las junta y las pone por porcentaje descendente, con los nulos al final y, a igual
 * porcentaje, por código de asignatura como texto (el orden de la API) y por número de sección como número. Es el único orden
 * que P10 calcula. Devuelve una lista nueva y no cambia la que recibe.
 */
export function seccionesDeLaCelda(asignaturas: readonly AsignaturaDeLaCelda[]): SeccionConAsignatura[] {
  const filas = asignaturas.flatMap((a) => a.secciones.map((s) => ({ ...s, asignatura: { codigo: a.codigo, nombre: a.nombre } })));
  return filas.sort((a, b) => {
    const pa = a.pct_sobre_calificados;
    const pb = b.pct_sobre_calificados;
    if (pa === null && pb !== null) return 1;
    if (pa !== null && pb === null) return -1;
    if (pa !== null && pb !== null && pa !== pb) return pb - pa;
    if (a.asignatura.codigo !== b.asignatura.codigo) return a.asignatura.codigo < b.asignatura.codigo ? -1 : 1;
    return Number(a.numero) - Number(b.numero) || (a.numero < b.numero ? -1 : a.numero > b.numero ? 1 : 0);
  });
}
