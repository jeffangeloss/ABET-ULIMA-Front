// Spec 026, T794 (US-347, US-350, US-360 y US-361, AD-451). Las props de las piezas del tablero por rol. Todas son primitivas y ya
// formateadas: las cifras de porcentaje llegan en décimas como enteros (804 es 80,4 %), cada texto llega escrito y listo, y el estado
// de cada fila llega decidido. Ninguna pieza calcula una medida, compara con la meta ni redondea; solo dibuja lo que recibe.
import type { ReactNode } from "react";

/** El estado de un resultado frente a la meta. Lo decide quien arma el modelo de la vista, no la pieza. */
export type EstadoDeMeta = "en-meta" | "bajo-meta";

/** La meta de una pieza: su posición en décimas de porcentaje (800 es 80 %) y su texto, como «80 %». */
export interface MetaDeLaPieza {
  decimas: number;
  texto: string;
}

/** Lo que toda pieza dibujada recibe: el id del título de su visual, que nombra el `svg`, y el nombre de su tabla oculta. */
export interface PropsDePieza {
  idTitulo: string;
  nombre: string;
}

// --- Estado y leyenda ---

export interface PropsDeEstadoDeLaMeta {
  estado: EstadoDeMeta;
}

export interface PropsDeLeyendaDelEstado {
  /** «En la meta, 80 % o más». */
  enMeta: string;
  /** «Debajo de la meta». */
  bajoMeta: string;
  /** En el histórico la leyenda usa los puntos de las líneas y no la marca de las barras. */
  conPuntos?: boolean;
}

// --- Globo de SO y PI ---

export interface PropsDeEtiquetaConGlobo {
  etiqueta: string;
  /** La descripción oficial, sin cifras. Sin ella, o vacía, la etiqueta queda sola y no hay globo. */
  descripcion?: string | null;
  /** Lo que se escribe en lugar de la etiqueta, como las líneas de un rótulo partido. Por omisión, la etiqueta. */
  children?: ReactNode;
  /**
   * Con `true` (por omisión) la etiqueta es enfocable. Con `false` no lo es: sirve para envolver un control que ya lo es, como el
   * mosaico del PI, y el globo sale con el foco de ese control.
   */
  focoPropio?: boolean;
  className?: string;
}

// --- Tarjeta de la meta (Bullet chart) ---

export interface PropsDeTarjetaDeLaMeta extends PropsDePieza {
  /** La posición de la barra, en décimas de porcentaje. */
  decimas: number;
  /** La cifra, escrita una sola vez, como «78,4 %». */
  cifra: string;
  /** «{l} de {c} alumnos», o «{l} de {c} calificaciones, cada alumno cuenta una vez por indicador» (o «por curso», o «por curso e indicador»). */
  denominador: string;
  /** Sin meta (metas distintas) no hay marca ni estado. */
  meta: MetaDeLaPieza | null;
  estado: EstadoDeMeta | null;
  /** «Faltan 1,6 puntos para la meta.», «Supera la meta por…» o «Llega justo a la meta.». */
  distancia: string | null;
  /** Líneas de cuenta, como «3 de 8 secciones llegaron a la meta.». */
  lineas?: readonly string[];
  /** «Los resultados elegidos tienen metas distintas. Elija un curso o un periodo.». Solo se escribe sin meta. */
  avisoDeMetas?: string | null;
}

// --- Barras horizontales con la meta (Horizontal bar chart with target line) ---

export interface FilaDeBarra {
  /** Identifica la fila entre las demás. */
  clave: string;
  etiqueta: string;
  /** 0 es una fila gruesa y 1 es una hija, con sangría y barra fina. */
  nivel?: 0 | 1;
  /** La longitud de la barra en décimas de porcentaje. Nulo es una fila sin datos: sin barra. */
  decimas: number | null;
  /** «78,4 %». Vacía en una fila sin datos. */
  cifra: string;
  estado: EstadoDeMeta | null;
  /** El texto de una fila sin datos, como «Ningún curso de ese nivel midió esta competencia». */
  nota?: string;
  /** El texto al final de la fila, como «faltan 3 alumnos con nivel 3 o 4». */
  derecha?: string;
  /** La descripción oficial del SO o del PI, para el globo y la columna «Descripción» de la tabla oculta. */
  descripcion?: string | null;
}

export interface PropsDeBarrasConMeta extends PropsDePieza {
  /** El encabezado de la primera columna de la tabla oculta, como «PI» o «Sección». */
  columna: string;
  filas: readonly FilaDeBarra[];
  /** Nula con metas distintas: sin marca. */
  meta: MetaDeLaPieza | null;
}

// --- Lista de barras con filas hijas (Nested bar list) ---

export interface GrupoDeBarras {
  madre: FilaDeBarra;
  hijas: readonly FilaDeBarra[];
}

export interface PropsDeListaDeBarrasAnidada extends PropsDePieza {
  columna: string;
  grupos: readonly GrupoDeBarras[];
  meta: MetaDeLaPieza | null;
}

// --- Línea con rótulos de dato (Line chart with data labels) ---

/** Una marca del eje y, en décimas. La primera es el mínimo de la escala y la última, el máximo. */
export interface MarcaDeEje {
  decimas: number;
  texto: string;
}

export interface PuntoDeLinea {
  periodo: string;
  /** Nulo es un periodo sin resultados de ese elemento. */
  decimas: number | null;
  cifra: string;
  estado: EstadoDeMeta | null;
}

export interface PropsDeLineaConRotulos extends PropsDePieza {
  /** Un periodo sin resultados (decimas nulas) no se dibuja ni aparece en el eje. */
  puntos: readonly PuntoDeLinea[];
  /** Nula con metas distintas (AD-445): la línea se dibuja sin marca de meta. */
  meta: MetaDeLaPieza | null;
  marcasDeY: readonly MarcaDeEje[];
  /** El alto del dibujo en píxeles. 230 por omisión. */
  alto?: number;
}

// --- Gráficos pequeños (Small multiples) ---

export interface GraficoPequeno {
  clave: string;
  /** El nombre del profesor o del curso, que es el título de su tarjeta. */
  nombre: string;
  /** Un punto por periodo del eje común, o menos: el que falta es un periodo sin resultados de este elemento. */
  puntos: readonly PuntoDeLinea[];
}

/**
 * Un elemento que no tiene más de un periodo: no ocupa una caja de la grilla, va en una fila compacta de una línea debajo de ella. El texto
 * llega escrito, como «Física I solo tiene datos en 2026-1, con 78,0 %.» o «Física I · Sin datos».
 */
export interface FilaCompacta {
  clave: string;
  texto: string;
  /** El estado frente a la meta con su ícono y su texto, o nulo si no hay cifra o no hay meta. */
  estado: EstadoDeMeta | null;
}

export interface PropsDeGraficosPequenos {
  nombre: string;
  /** El eje común a todos los gráficos, en orden. */
  periodos: readonly string[];
  /** Solo los elementos con más de un periodo: cada uno es un gráfico de la grilla. */
  graficos: readonly GraficoPequeno[];
  /** Los elementos con un solo periodo o sin datos, debajo de la grilla. Sin gráficos, la pieza son solo estas filas. */
  compactas?: readonly FilaCompacta[];
  /** Nula con metas distintas (AD-445): los gráficos se dibujan sin marca de meta. */
  meta: MetaDeLaPieza | null;
  /** La misma escala para todos. */
  marcasDeY: readonly MarcaDeEje[];
}
