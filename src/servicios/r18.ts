// Spec 022, T352. Las rutas 29, 30 y 31 del R-18 oficial y del análisis del curso (contrato, sección 22), para P12. Pasan por las
// mismas funciones de petición de api.ts, así que comparten su manejo de errores (ErrorApi con el detail de la API), el aviso del
// 401 y la época de los datos recordados. Ningún texto de la pantalla sale de aquí, y ningún nombre ni correo viaja ni vuelve (J-174).
import { asignaturaCerrada, conConsulta, ErrorApi, leer, pedir, periodoCerrado } from "./api";
import type { Borrador, BorradorGuardado, Categoria, Clasificacion, CodigoCategoria, TipoRegistro } from "./tipos";

/** Por qué el R-18 de un curso no se arma (AD-351). Nulo si ninguno aplica. */
export type BloqueoR18 = "CURSO_DE_VARIAS_CARRERAS" | "REGLAS_DISTINTAS" | "MAS_DE_44_SECCIONES";

/** Por qué una sección no tiene su R-17 listo. Una sección sin profesor cuenta como SIN_CARGA_PUBLICADA (D-110). */
export type MotivoDeSeccionR18 = "SIN_CARGA_PUBLICADA" | "SUPERA_PLANTILLA" | "DECLARACION_PENDIENTE";

export type SemaforoR18 = "VERDE" | "AMBAR" | "ROJO";

/** Una sección del curso, con el estado de su R-17 (ruta 29, `secciones`). */
export interface SeccionDelCursoR18 {
  numero: string;
  listo: boolean;
  motivo: MotivoDeSeccionR18 | null;
}

/** Lo que declaró una sección en su R-17 vigente para un PI, con sus categorías, para la ayuda de P12 (ruta 29, `indicadores[].secciones`). */
export interface DeclaradoPorSeccionR18 {
  numero: string;
  logro_pct: number;
  tipo: TipoRegistro;
  causa: string;
  accion: string;
  categorias_causa: CodigoCategoria[];
  categorias_accion: CodigoCategoria[];
}

/**
 * Cuántas declaraciones cuentan en cada categoría, por código de categoría. El contrato no fija la clave de las declaraciones sin
 * clasificar, así que el valor es un mapa abierto y quien lo lee trata una clave ausente como cero.
 */
export type ConteoPorCategoriaR18 = Record<string, number>;

/** Los conteos de un PI, separados por el tipo que declaró cada sección y por campo. */
export type ConteosDelIndicadorR18 = Record<TipoRegistro, { causa: ConteoPorCategoriaR18; accion: ConteoPorCategoriaR18 }>;

/** Un PI con calificados en el curso (ruta 29, `indicadores`). El plan de acción no viaja (AD-352). */
export interface IndicadorDelCursoR18 {
  pi: string;
  tipo: TipoRegistro;
  calificados: number;
  logrados: number;
  logro_pct: number;
  meta_pct: number;
  semaforo: SemaforoR18;
  secciones: DeclaradoPorSeccionR18[];
  conteos: ConteosDelIndicadorR18;
}

/**
 * El texto de un PI en el borrador del curso, nulo mientras la persona no lo escribe, con sus dos listas de categorías en el orden del
 * catálogo (K2 y K4 de la enmienda de J-173 del 2026-12-11). Las listas son opcionales porque un Back anterior no las manda ni las acepta.
 */
export interface RegistroBorradorR18 extends Clasificacion {
  pi: string;
  /** El tipo del PI en la ruta 29. Cada indicador del cuerpo de la ruta 30 lo trae (FR-148), y el borrador que devuelve también. */
  tipo: TipoRegistro;
  causa: string | null;
  accion: string | null;
}

export interface BorradorR18 {
  version: number;
  actualizado_en: string | null;
  indicadores: RegistroBorradorR18[];
}

/** Un PI de la declaración del curso, con la causa y la acción obligatorias y, con el Back de las categorías, sus dos listas (K3 y K4). */
export interface RegistroDeclaradoR18 extends Clasificacion {
  pi: string;
  tipo: TipoRegistro;
  causa: string;
  accion: string;
}

/** La declaración vigente del curso y el cuerpo del 201 de la ruta 31. Nunca trae nombre ni correo. */
export interface DeclaracionR18 {
  declarada_en: string;
  indicadores: RegistroDeclaradoR18[];
}

/** El cuerpo de la ruta 29 (contrato, sección 22.2). */
export interface R18DelCurso {
  periodo: string;
  asignatura: string;
  listo: boolean;
  faltan: number;
  total: number;
  una_seccion: boolean;
  bloqueo: BloqueoR18 | null;
  secciones: SeccionDelCursoR18[];
  indicadores: IndicadorDelCursoR18[];
  /** El catálogo de la ruta 14. El Front lo tolera ausente, y sin él la ayuda muestra los textos sin insignias ni conteos. */
  categorias?: Categoria[];
  borrador: BorradorR18 | null;
  declaracion: DeclaracionR18 | null;
  desactualizada: boolean;
  /**
   * Spec 025, entrega 2 (FR-304, contrato 24.7). Verdadero si la cuenta descargó el R-18 con la declaración vigente del curso. Opcional:
   * sin él, el paso 4 sigue la regla de la entrega 1 (AD-492).
   */
  descargado?: boolean;
  puede_editar: boolean;
  tope_por_campo: number;
}

/**
 * El cuerpo de la ruta 30 (contrato, sección 22.3). `version` es la que la persona leyó, y 0 para el primer guardado (FR-148),
 * nunca nula. Cada indicador lleva su `tipo` y, con el catálogo de la ruta 29, sus dos listas de categorías (K2). Un Back anterior
 * rechaza con 422 las claves que no conoce, así que sin catálogo no viajan.
 */
export interface CuerpoBorradorR18 {
  version: number;
  indicadores: RegistroBorradorR18[];
}

/** El cuerpo de la ruta 31 (contrato, sección 22.4). */
export interface CuerpoDeclaracionR18 {
  version: number;
}

/** La consulta de las tres rutas. Cada valor pasa por su patrón cerrado antes de salir a la red, con el 422 que la API daría. */
function consulta(periodo: string, asignatura: string) {
  return { periodo: periodoCerrado(periodo), asignatura: asignaturaCerrada(asignatura) };
}

/**
 * Spec 022, US-280 a US-285. El estado del curso y de su análisis (ruta 29). Solo la coordinación la lee. El 409 «Ninguna sección
 * del curso está a su cargo en el periodo.» y el 403 llegan como ErrorApi con su detail.
 */
export async function obtenerR18(periodo: string, asignatura: string, avisar = true): Promise<R18DelCurso> {
  const r = await pedir(conConsulta("/api/r18", consulta(periodo, asignatura)), {}, { avisar });
  return leer<R18DelCurso>(r);
}

/**
 * Spec 022, US-283. Guarda el borrador del análisis del curso entero con la versión leída (ruta 30). El cuerpo se arma de nuevo con
 * las claves del contrato, porque la ruta rechaza cualquier otra con 422, y `keepalive` deja salir el guardado de pagehide. Como el
 * borrador de P4 (spec 019), no cambia lo que leen las demás rutas recordadas, así que no invalida lo recordado.
 */
export async function guardarBorradorR18(
  periodo: string,
  asignatura: string,
  cuerpo: CuerpoBorradorR18,
  opciones: { keepalive?: boolean } = {},
): Promise<BorradorGuardado> {
  const cerrado: CuerpoBorradorR18 = {
    version: cuerpo.version,
    // El tipo viaja siempre, porque la ruta lo compara con el que fija la meta del curso. Las listas viajan solo si el cuerpo las trae.
    indicadores: cuerpo.indicadores.map(({ pi, tipo, causa, accion, categorias_causa, categorias_accion }) => ({
      pi,
      tipo,
      causa,
      accion,
      ...(categorias_causa === undefined ? {} : { categorias_causa }),
      ...(categorias_accion === undefined ? {} : { categorias_accion }),
    })),
  };
  const r = await pedir(
    conConsulta("/api/r18/borrador", consulta(periodo, asignatura)),
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cerrado),
      ...(opciones.keepalive ? { keepalive: true } : {}),
    },
    { invalida: false },
  );
  return leer<BorradorGuardado>(r);
}

/** Spec 022, US-284. Declara la versión exacta del borrador guardado (ruta 31), con el 201 de la declaración. */
export async function declararR18(periodo: string, asignatura: string, version: number): Promise<DeclaracionR18> {
  const cuerpo: CuerpoDeclaracionR18 = { version };
  const r = await pedir(conConsulta("/api/r18/declaracion", consulta(periodo, asignatura)), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return leer<DeclaracionR18>(r);
}

/**
 * El borrador vigente que trae el 409 por versión de las rutas 30 y 31, con la forma del borrador del curso y sus listas de categorías
 * si las trae, o null si el error no es un 409 con borrador. ErrorApi lo lee con la forma de P4 y aquí se vuelve a su tipo.
 */
export function borradorDelConflictoR18(error: unknown): BorradorR18 | null {
  if (!(error instanceof ErrorApi) || error.status !== 409 || error.borrador === null) return null;
  const b: Borrador = error.borrador;
  return {
    version: b.version,
    actualizado_en: b.actualizado_en,
    indicadores: b.indicadores.map(({ pi, tipo, causa, accion, categorias_causa, categorias_accion }) => ({
      pi,
      tipo,
      causa,
      accion,
      ...(categorias_causa === undefined ? {} : { categorias_causa }),
      ...(categorias_accion === undefined ? {} : { categorias_accion }),
    })),
  };
}
