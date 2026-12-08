// Clases comunes del sistema visual (spec 008, US-81). Usan solo los tokens de @theme en src/index.css, y cada par de
// colores que se lee aparece abajo para la prueba de contraste.

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco";

/** Acción del paso actual. Una por tarjeta o por pantalla. */
export const boton =
  "inline-flex min-h-10 items-center justify-center rounded bg-institucional px-4 py-2 text-sm font-bold " +
  `text-sobre-institucional hover:bg-institucional-hondo ${foco} ` +
  "disabled:cursor-not-allowed disabled:bg-pendiente-fondo disabled:text-tinta-suave";

/** Las demás acciones, sobre blanco con el borde y el texto en tinta. */
export const botonSecundario =
  "inline-flex min-h-10 items-center justify-center rounded border border-tinta bg-superficie px-4 py-2 " +
  `text-sm font-bold text-tinta hover:bg-papel ${foco} ` +
  "disabled:cursor-not-allowed disabled:border-linea disabled:text-tinta-suave";

export const campo =
  "mt-1 block w-full rounded-sm border border-borde-campo bg-superficie px-3 py-2 text-sm text-tinta " +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco";

/** Superficie blanca de una tarjeta o de un formulario sobre el papel. */
export const tarjeta = "rounded-tarjeta border border-linea bg-superficie p-tarjeta";

/** La misma tarjeta con el borde completo del color de su estado (spec 014, FR-006), sin el gris de la línea. */
export const tarjetaConBorde = (borde: string) => `rounded-tarjeta border ${borde} bg-superficie p-tarjeta`;

/**
 * Pares de texto y fondo que usan las pantallas. Cada uno tiene al menos 4,5 a 1 (AA del texto normal), y la prueba de
 * contraste falla si una clase de src escribe junto un texto y un fondo que no están aquí.
 */
export const paresDeTexto: ReadonlyArray<readonly [texto: string, fondo: string]> = [
  ["tinta", "papel"],
  ["tinta", "superficie"],
  ["tinta-suave", "papel"],
  ["tinta-suave", "superficie"],
  ["tinta-suave", "pendiente-fondo"],
  ["tinta", "pendiente-fondo"],
  ["institucional", "papel"],
  ["institucional", "superficie"],
  ["institucional", "espera-fondo"],
  ["tinta", "espera-fondo"],
  ["tinta", "ahora-fondo"],
  ["sobre-institucional", "institucional"],
  ["sobre-institucional", "institucional-hondo"],
  ["ahora-texto", "ahora-fondo"],
  ["hecho-texto", "hecho-fondo"],
  ["corregir-texto", "corregir-fondo"],
  ["pendiente-texto", "pendiente-fondo"],
  ["error-texto", "error-fondo"],
  ["aviso-texto", "aviso-fondo"],
  ["confirmacion-texto", "confirmacion-fondo"],
  // Spec 011, FR-011. El porcentaje de la tabla por rango, en tinta sobre cada extremo de la escala (la mezcla queda entre los dos).
  ["tinta", "rango-bajo"],
  ["tinta", "rango-alto"],
];

/** Bordes, anillo de foco y marcas del camino contra su fondo. Cada uno tiene al menos 3 a 1 (AA de componentes). */
export const paresDeComponente: ReadonlyArray<readonly [marca: string, fondo: string]> = [
  ["borde-campo", "superficie"],
  ["borde-campo", "papel"],
  ["foco", "superficie"],
  ["foco", "papel"],
  ["marca", "superficie"],
  ["institucional", "superficie"],
  ["dato", "linea"],
  // Spec 015. Los cuadritos de la rejilla: el faltante en dato y el vacío en borde-campo sobre la superficie, y la marca de la meta en tinta.
  ["dato", "superficie"],
  ["tinta", "superficie"],
  ["ocre", "superficie"],
  ["ocre", "papel"],
  ["hecho-texto", "superficie"],
  ["error-borde", "superficie"],
  ["error-borde", "error-fondo"],
  ["aviso-borde", "superficie"],
  ["confirmacion-borde", "confirmacion-fondo"],
];
