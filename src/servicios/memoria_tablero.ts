// Spec 011, AD-242. Lo que P8, P9 y P10 recuerdan mientras la sesión sigue abierta: la carrera elegida y el estado de los segmentadores de
// cada pantalla. Vive solo en memoria, en un objeto que App guarda en una referencia: nunca en el almacenamiento del navegador, y se
// vacía al ingresar, al salir y al vencer la sesión. Cada pantalla lo lee al montarse y lo escribe cuando cambia.
import type { Estado } from "./segmentadores";

export type PantallaDelTablero = "resumen" | "historico" | "competencias";

/** Lo que una pantalla guardó, con la carrera de la respuesta con que se calculó (la pedida, si la API la responde en null) y el periodo de la cabecera que traía P8. */
export interface Guardado {
  carrera: string | null;
  estado: Estado;
  periodoDeCabecera?: string;
}

export interface MemoriaDelTablero {
  /** La carrera con que se leyó la ruta 28 por última vez. Indefinida es la que toma la API por omisión, o «Todas» si la cuenta no es de una carrera. */
  carrera: string | undefined;
  pantallas: Partial<Record<PantallaDelTablero, Guardado>>;
}

export const memoriaVacia = (): MemoriaDelTablero => ({ carrera: undefined, pantallas: {} });

/** Vacía la memoria sin cambiar el objeto, que App y las pantallas comparten. */
export function olvidarTodo(memoria: MemoriaDelTablero): void {
  memoria.carrera = undefined;
  memoria.pantallas = {};
}

/** Un curso de P7 empieza de cero: ni la carrera ni lo elegido antes en esa pantalla valen. */
export function olvidarParaUnCurso(memoria: MemoriaDelTablero, pantalla: PantallaDelTablero): void {
  memoria.carrera = undefined;
  delete memoria.pantallas[pantalla];
}
