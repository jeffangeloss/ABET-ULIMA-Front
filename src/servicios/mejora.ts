// Spec 005. Textos y reglas de P4 que no calculan nada de la API. El semáforo, el hallazgo y el tipo de cada PI llegan
// decididos de la ruta 13, y aquí solo se eligen sus palabras (contrato, sección 13, y frontend.md, sección 10.2).
import { alumnos, fraccion, meta } from "./formato";
import type { Categoria, Clasificacion, CodigoCategoria, IndicadorDeCarga, Mejora, Semaforo, TipoRegistro } from "./tipos";

/** J-39. Tope de cada causa y de cada acción, en puntos de código, el mismo que cuenta el Back. Solo respalda al tope de la respuesta. */
export const TOPE_DE_CARACTERES = 800;

/** El tope por campo de la ruta 14, que baja de 800 con más de cuatro PI, o el respaldo si la respuesta no lo trae. */
export const topeDe = (mejora: Mejora): number => mejora.tope_por_campo ?? TOPE_DE_CARACTERES;

export const msgTope = (tope: number) => `Cada campo admite hasta ${tope} caracteres.`;
/** La ayuda de P4 cuando el R-17 admite menos de 800 caracteres por campo, con n los PI de la carga. */
export const ayudaDelTope = (n: number, tope: number) =>
  `Con ${n} indicadores, el R-17 admite hasta ${tope} caracteres por campo. Cada salto de línea ocupa un renglón.`;
export const MSG_GUARDANDO = "Guardando…";
export const MSG_NO_GUARDO = "No se pudo guardar el borrador. Su texto sigue en pantalla.";
/** Ronda 2, h10. Tras declarar, el texto corregido queda en el borrador y el R-17 sigue con la declaración anterior (D-37). */
export const MSG_SIN_DECLARAR = "Tiene cambios sin declarar. El R-17 sale con la declaración anterior hasta que pulse Guardar declaración.";
/** Spec 022, R22-033. El mismo aviso en P12, con «R-18» en lugar de «R-17». */
export const MSG_SIN_DECLARAR_R18 = "Tiene cambios sin declarar. El R-18 sale con la declaración anterior hasta que pulse Guardar declaración.";
export const NOTA_DATOS = "No escriba nombres, códigos ni correos de estudiantes.";
export const NOTA_RECUADROS = "Sus textos van a los recuadros A y B del R-17.";
/** Spec 017, US-149. El aviso al profesor cuya declaración vigente se hizo sin categorías, y la insignia de cada PI sin ellas. */
export const MSG_SIN_CLASIFICACION = "Su declaración no tiene clasificación. Clasifique y declare de nuevo.";
export const SIN_CLASIFICAR = "Sin clasificar";
export const SIN_DECLARAR_COORDINADOR = "El profesor todavía no declara el análisis por indicador.";
export const R17_PROFESOR = "El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.";
export const R17_COORDINADOR = "El R-17 se habilita cuando el profesor de la sección declare el análisis por indicador.";

/** Spec 017. Las categorías sin repetir y en el orden del catálogo, como las guarda y las devuelve la ruta 15. */
export function enOrdenDelCatalogo(codigos: readonly CodigoCategoria[], catalogo: readonly Categoria[]): CodigoCategoria[] {
  return catalogo.map((c) => c.codigo).filter((codigo) => codigos.includes(codigo));
}

/** Spec 017, US-148. Cuántos campos nombra el texto de lo que falta antes de contar el resto. */
const CAMPOS_NOMBRADOS = 3;

/**
 * Spec 017, US-148. Lo que dice la región de estado junto a «Guardar declaración» con los campos sin clasificar. Nombra hasta
 * tres, por ejemplo «la acción de 5.3», y cuenta el resto («y 9 campos más»), porque el lector de pantalla la vuelve a leer entera
 * en cada cambio y con seis PI y nada marcado serían doce campos.
 */
export function textoDeLoQueFalta(campos: readonly string[]): string {
  if (campos.length <= CAMPOS_NOMBRADOS) {
    const lista = campos.length > 1 ? `${campos.slice(0, -1).join(", ")} y ${campos[campos.length - 1]}` : campos[0];
    return `Falta clasificar ${lista}.`;
  }
  const resto = campos.length - CAMPOS_NOMBRADOS;
  return `Falta clasificar ${campos.slice(0, CAMPOS_NOMBRADOS).join(", ")} y ${resto} ${resto === 1 ? "campo" : "campos"} más.`;
}

/**
 * Spec 022, P12. La misma frase con «escribir» en lugar de «clasificar» (edición mínima, R22-043), para el texto que falta: P12 la pone
 * antes de la de las categorías que faltan (enmienda de J-173 del 2026-12-11). Nombra hasta tres campos y cuenta el resto, como la de P4.
 */
export const textoDeLoQueFaltaEscribir = (campos: readonly string[]): string => textoDeLoQueFalta(campos).replace(/^Falta clasificar /, "Falta escribir ");

/**
 * Cuenta como el Back (AD-10). Normaliza a NFC, cambia \r\n por \n y cuenta puntos de código, de modo que un emoji vale
 * uno aunque ocupe dos unidades de UTF-16.
 */
export function contarCaracteres(texto: string): number {
  return Array.from(texto.normalize("NFC").replace(/\r\n/g, "\n")).length;
}

/** Rótulo del bloque y de sus dos campos según el tipo que fija el semáforo (propuestas de la spec 005). */
export const ROTULOS: Record<TipoRegistro, { tipo: string; causa: string; accion: string }> = {
  OPORTUNIDAD_MEJORA: { tipo: "Oportunidad de mejora", causa: "Causa probable", accion: "Acción de mejora" },
  BUENA_PRACTICA: { tipo: "Buena práctica", causa: "Causa del logro", accion: "Buena práctica que conviene mantener o compartir" },
};

const TEXTO_DEL_SEMAFORO: Record<Exclude<Semaforo, "SIN_DATO">, string> = {
  VERDE: "En la meta",
  AMBAR: "Cerca de la meta",
  ROJO: "Debajo de la meta",
};

/** El estado de un PI en palabras, que acompaña a la luz y nunca depende solo del color (US-46). */
export function textoDelEstado(i: IndicadorDeCarga): string {
  if (i.semaforo !== "SIN_DATO") return TEXTO_DEL_SEMAFORO[i.semaforo];
  if (i.nivel_esperado === null) return "Sin nivel esperado definido";
  if (i.pct_sobre_calificados === null || i.logrados === null) return `Sin calificaciones (${alumnos(i.sin_evidencia)} sin evidencia)`;
  return "Sin meta definida";
}

/** La leyenda del semáforo, armada con la meta y el corte de la respuesta, o null sin meta (US-46). */
export function leyendaDelSemaforo(metaPct: number | null, corteRojoPct: number | null): string | null {
  if (metaPct === null) return null;
  const laMeta = meta(metaPct);
  if (corteRojoPct === null) return `Verde: el logro llega a la meta de ${laMeta}. Rojo: todavía no llega.`;
  const corte = meta(corteRojoPct);
  return `Verde: desde la meta de ${laMeta}. Ámbar: desde ${corte} hasta debajo de la meta. Rojo: debajo de ${corte}.`;
}


export function estadoDelPi(
  tipo: TipoRegistro | null,
  texto: ({ causa: string; accion: string } & Clasificacion) | undefined,
  tope: number,
  clasifica: boolean,
): "Sin dato" | "Muy largo" | "Pendiente" | "Completo" {
  if (tipo === null) return "Sin dato";
  if (!texto) return "Pendiente";
  if (contarCaracteres(texto.causa) > tope || contarCaracteres(texto.accion) > tope) return "Muy largo";
  if (!texto.causa.trim() || !texto.accion.trim()) return "Pendiente";
  if (clasifica && (!texto.categorias_causa?.length || !texto.categorias_accion?.length)) return "Pendiente";
  return "Completo";
}

export const ROTULOS_DE_CIFRAS = [
  "Nivel 1",
  "Nivel 2",
  "Nivel 3",
  "Nivel 4",
  "Alumnos que obtuvieron el nivel esperado o más, de los calificados",
] as const;

export function cifrasDeLaFila(i: IndicadorDeCarga) {
  return {
    niveles: i.estudiantes_por_nivel,
    alumnos: i.logrados === null || i.calificados === 0 ? "Sin dato" : fraccion(i.logrados, i.calificados),
    estado: textoDelEstado(i),
  };
}
