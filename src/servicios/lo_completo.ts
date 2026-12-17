// Spec 025, AD-415. La regla de lo completo de P4 y de P12, sacada de sus componentes para que P13 decida el paso 2 o el 3 con la
// misma regla y nunca discrepe de la pantalla a la que lleva. Puro: sin React ni fetch.
import { contarCaracteres, enOrdenDelCatalogo } from "./mejora";
import type { BorradorR18, DeclaracionR18, IndicadorDelCursoR18, R18DelCurso } from "./r18";
import type { Borrador, Categoria, Clasificacion, CodigoCategoria, IndicadoresCarga, Mejora, TipoRegistro } from "./tipos";

/**
 * La causa y la acción que el profesor escribe en cada PI que lleva registro, por código de PI, y con la ruta 14 de la
 * spec 017 también sus categorías. Las listas son opcionales porque un Back anterior no las manda (contrato, sección 20).
 */
export type Textos = Record<string, { causa: string; accion: string } & Clasificacion>;

export type EstadoDelPi = "Sin dato" | "Muy largo" | "Pendiente" | "Completo";

/** Los PI de la ruta 13 que llevan registro. Un PI sin calificados es «Sin dato» y no cuenta como falta escribir. */
export const conRegistro = (datos: IndicadoresCarga) => datos.indicadores.filter((i) => i.tipo_registro !== null);

/** Spec 017, FR-045. La clave `categorias` de la ruta 14 decide si P4 clasifica, y sin ella queda como en la spec 016. */
export const hayCatalogo = (mejora: Pick<Mejora, "categorias">) => (mejora.categorias?.length ?? 0) > 0;

/** Los textos de partida, del texto traído, del borrador o de la declaración, en ese orden, y vacíos si no hay ninguno. */
export function textosIniciales(datos: IndicadoresCarga, mejora: Mejora, traidos?: Textos): Textos {
  const textos: Textos = {};
  for (const i of conRegistro(datos)) {
    const deBorrador = mejora.borrador?.indicadores.find((r) => r.pi === i.pi);
    const deDeclaracion = mejora.declaracion?.indicadores.find((r) => r.pi === i.pi);
    const fuente = traidos?.[i.pi] ?? (mejora.borrador ? deBorrador : deDeclaracion);
    textos[i.pi] = { causa: fuente?.causa ?? "", accion: fuente?.accion ?? "" };
    // Spec 017. Con el catálogo, cada PI lleva sus dos listas, vacías si la fuente no las trae. Sin él, el texto queda como antes.
    if (hayCatalogo(mejora)) {
      textos[i.pi].categorias_causa = enOrdenDelCatalogo(fuente?.categorias_causa ?? [], mejora.categorias!);
      textos[i.pi].categorias_accion = enOrdenDelCatalogo(fuente?.categorias_accion ?? [], mejora.categorias!);
    }
  }
  return textos;
}

export function textosDelBorrador(datos: IndicadoresCarga, borrador: Borrador, categorias?: Categoria[]): Textos {
  return textosIniciales(datos, { declaracion: null, borrador, borrador_pendiente: false, heredado_de: null, puede_editar: true, categorias });
}

/** El estado de un PI en las pestañas de P4 y P12 y en la regla de lo completo. */
export function estadoDelPi(
  tipo: TipoRegistro | null,
  texto: ({ causa: string; accion: string } & Clasificacion) | undefined,
  tope: number,
  clasifica: boolean,
): EstadoDelPi {
  if (tipo === null) return "Sin dato";
  if (!texto) return "Pendiente";
  if (contarCaracteres(texto.causa) > tope || contarCaracteres(texto.accion) > tope) return "Muy largo";
  if (!texto.causa.trim() || !texto.accion.trim()) return "Pendiente";
  if (clasifica && (!texto.categorias_causa?.length || !texto.categorias_accion?.length)) return "Pendiente";
  return "Completo";
}

/** Cuántos PI con registro de la carga no están completos en P4, de cuántos. Con 0 que faltan, P4 deja declarar. */
export function loQueFaltaDeLaCarga(datos: IndicadoresCarga, mejora: Mejora, tope: number): { faltan: number; total: number } {
  const textos = textosIniciales(datos, mejora);
  const registros = conRegistro(datos);
  const clasifica = hayCatalogo(mejora);
  const faltan = registros.filter((i) => estadoDelPi(i.tipo_registro, textos[i.pi], tope, clasifica) !== "Completo").length;
  return { faltan, total: registros.length };
}

// --- El análisis del curso de P12 (spec 022) ------------------------------------------------------------------------------

/** Los PI del curso con calificados, los únicos que P12 muestra y pide escribir. */
export const conCalificados = (curso: R18DelCurso) => curso.indicadores.filter((i) => i.calificados > 0);

/** Con el catálogo de la ruta 29 cada PI lleva sus dos listas, en el orden del catálogo y vacías si el borrador no las trae. */
export function textosDelBorradorR18(indicadores: readonly IndicadorDelCursoR18[], borrador: BorradorR18 | null, catalogo: readonly Categoria[]): Textos {
  const textos: Textos = {};
  for (const i of indicadores) {
    const r = borrador?.indicadores.find((x) => x.pi === i.pi);
    textos[i.pi] = { causa: r?.causa ?? "", accion: r?.accion ?? "" };
    if (catalogo.length > 0) {
      textos[i.pi].categorias_causa = enOrdenDelCatalogo(r?.categorias_causa ?? [], catalogo);
      textos[i.pi].categorias_accion = enOrdenDelCatalogo(r?.categorias_accion ?? [], catalogo);
    }
  }
  return textos;
}

const normalizado = (t: string | null) => (t ?? "").normalize("NFC").replace(/\r\n/g, "\n");

const mismasCategorias = (a: readonly CodigoCategoria[] | undefined, b: readonly CodigoCategoria[] | undefined) =>
  (a ?? []).join(",") === (b ?? []).join(",");

/**
 * Verdadero si el borrador que trae la ruta 29 ya difiere de la declaración vigente: el curso tiene cambios sin declarar. Las listas
 * de categorías cuentan solo si la declaración las trae, porque un Back anterior no las manda.
 */
export function conCambiosSinDeclarar(borrador: BorradorR18 | null, declaracion: DeclaracionR18 | null): boolean {
  if (borrador === null || declaracion === null) return false;
  return borrador.indicadores.some((r) => {
    const d = declaracion.indicadores.find((x) => x.pi === r.pi);
    if (d === undefined) {
      return normalizado(r.causa) !== "" || normalizado(r.accion) !== "" || (r.categorias_causa ?? []).length > 0 || (r.categorias_accion ?? []).length > 0;
    }
    const categorias =
      d.categorias_causa !== undefined &&
      (!mismasCategorias(r.categorias_causa, d.categorias_causa) || !mismasCategorias(r.categorias_accion, d.categorias_accion));
    return normalizado(r.causa) !== normalizado(d.causa) || normalizado(r.accion) !== normalizado(d.accion) || categorias;
  });
}

/** Verdadero si cada PI con calificados del borrador del curso está completo, con la regla de P12. */
export function analisisDelCursoCompleto(curso: R18DelCurso, tope: number): boolean {
  const indicadores = conCalificados(curso);
  const catalogo = curso.categorias ?? [];
  const textos = textosDelBorradorR18(indicadores, curso.borrador, catalogo);
  return indicadores.every((i) => estadoDelPi(i.tipo, textos[i.pi], tope, catalogo.length > 0) === "Completo");
}
