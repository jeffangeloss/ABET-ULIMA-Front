// Spec 026, FR-314 y T793. El modelo de cada pantalla del tablero por rol: lo que P8, P9 y P10 dibujan según la cuenta, como datos. Es un módulo puro,
// sin JSX, sin DOM y sin fetch. Recibe la vista (profesor, curso o carrera), la pantalla, la respuesta de la ruta 28 y el estado de los segmentadores, y
// devuelve el título (AD-453), la línea de contexto, la leyenda, el texto de vacío una sola vez (AD-446), el riel de mosaicos y la lista ordenada de
// piezas. Toda cifra va en décimas como entero, con su texto ya formateado con las funciones de tablero.ts. Los textos son los R26 de la tabla de
// «Textos del tablero» de specs/026-tablero-por-rol/plan.md, y los que no están ahí salen del prototipo aprobado (por_rol.js) y se marcan en su lugar.
import { meta as textoMeta } from "./formato";
import {
  FRASE_COMPETENCIAS_DE_LA_CARRERA,
  ROTULO_COMPETENCIAS_EN_EL_PLAN,
  ROTULO_HISTORICO,
  ROTULO_HISTORICO_DE_LA_CARRERA,
  ROTULO_RESUMEN,
  ROTULO_RESUMEN_DE_LA_CARRERA,
  type VistaDelTablero,
} from "./rotulos";
import { registrosDe, visibles, type Estado, type Registro, type Segmentador } from "./segmentadores";
import {
  aTextoConPunto,
  EN_BLANCO,
  enMeta,
  faltanParaLaMeta,
  porcentajeDeFilas,
  seccionAprobada,
  textoPorcentajeDecimas,
  type FilaDelTablero,
  type RespuestaTablero,
} from "./tablero";

export type PantallaDelModelo = "P8" | "P9" | "P10";

/** R26-023. Los rótulos de los mosaicos del riel. */
export const ROTULOS_DE_MOSAICOS: Record<Segmentador, string> = {
  periodo: "AÑO, CICLO",
  curso: "CURSO",
  so: "SO",
  pi: "PI",
  profesor: "PROFESOR",
  seccion: "SECCIÓN",
  nivel: "Nivel del curso en el plan",
  competencia: "Competencia",
};

/** R26-024. El grupo de una sección sin profesor, que cuenta como un profesor más (AD-441). */
export const SIN_PROFESOR = "Sin profesor asignado";
/** R26-025, de la coordinación y del profesor. */
const SIN_RESULTADOS_DE_LA_COORDINACION = "Todavía no hay resultados publicados en su alcance.";
const SIN_RESULTADOS_DEL_PROFESOR = "Todavía no hay resultados publicados de sus secciones.";
/** R26-026. */
const SIN_COINCIDENCIAS = "No hay datos para lo elegido.";
/** R26-027. */
const METAS_DISTINTAS = "Los resultados elegidos tienen metas distintas. Elija un curso o un periodo.";
/** R26-036. */
const SIN_COMPETENCIAS = "Esta carrera todavía no tiene competencias asociadas a sus cursos.";
/** R26-035. */
const NIVEL_SIN_DATOS = "Ningún curso de ese nivel midió esta competencia";
/** R26-016, en sus dos formas. El consejo de quitar el filtro solo se escribe si el filtro de año y ciclo está activo y quitarlo deja más de un periodo. */
const UN_SOLO_PERIODO = "Solo hay resultados de un periodo. Hacen falta dos para ver la evolución.";
const UN_SOLO_PERIODO_CON_FILTRO = "Solo hay resultados de un periodo con el filtro de año y ciclo. Quítelo para ver la evolución.";
/** La cifra de una fila sin calificaciones, del prototipo. */
const SIN_DATOS = "Sin datos";
/** El nivel se define una sola vez por pantalla, en el título de la tarjeta o en el subtítulo de la primera pieza (US-358). */
const NIVELES = "con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
/** AD-444. Las filas van del porcentaje más bajo al más alto, y el subtítulo lo dice así. */
const BASE_DE_BARRAS = "De menor a mayor porcentaje";

const ORDEN = new Intl.Collator("es", { numeric: true });

// --- El modelo ---

/** Una fila de una pieza de barras. `decimas` es el porcentaje con nivel 3 o 4 en décimas, nulo sin calificaciones. */
export interface FilaDePieza {
  clave: string;
  etiqueta: string;
  /** 0 es una fila gruesa y 1 una fila con sangría y barra fina, la de una parte de la fila gruesa de arriba. */
  nivel: 0 | 1;
  decimas: number | null;
  /** «72,0 %», «Sin datos», o vacía si la fila trae una nota en su lugar. */
  cifra: string;
  enMeta: boolean | null;
  /** «En la meta» o «Debajo de la meta», y nulo sin meta o sin cifra. */
  estado: string | null;
  /** R26-033. Solo en las filas de la pieza por PI que quedan bajo la meta. */
  faltan: string | null;
  /** R26-035. El texto de una fila sin datos que no se omite. */
  nota: string | null;
  /** Las líneas del globo de SO y PI, sin cifras (AD-451). Vacía si la ruta 28 no trae la descripción. */
  descripcion: string[];
}

export interface PiezaMeta {
  tipo: "meta";
  id: "meta";
  /** R26-005. */
  titulo: string;
  decimas: number | null;
  cifra: string;
  /** R26-006 y R26-037. Nulo sin porcentaje. */
  denominador: string | null;
  /** La meta común de las filas, en décimas. Nula con metas distintas o sin meta, y entonces no hay marca ni estado (AD-445). */
  metaDecimas: number | null;
  enMeta: boolean | null;
  estado: string | null;
  /** R26-007 a R26-009. */
  distancia: string | null;
  /** R26-010 y R26-011. */
  lineas: string[];
  /** R26-027. */
  metasDistintas: string | null;
}

interface PiezaConFilas {
  id: string;
  /** Solo las dos piezas que la spec nombra: «Por profesor y sección» y «SO y sus indicadores». */
  nombre: string | null;
  titulo: string;
  subtitulo: string;
  metaDecimas: number | null;
  filas: FilaDePieza[];
}

/** Barras horizontales con la meta, todas de nivel 0. */
export interface PiezaDeBarras extends PiezaConFilas {
  tipo: "barras";
  id: "por-seccion" | "por-pi" | "por-curso" | "competencias";
}

/** Barras con filas hijas de nivel 1. */
export interface PiezaAnidada extends PiezaConFilas {
  tipo: "anidada";
  id: "por-profesor-y-seccion" | "so-y-pi";
}

export interface PiezaDeLinea {
  tipo: "linea";
  id: "linea";
  titulo: string;
  subtitulo: string;
  periodos: string[];
  valores: (number | null)[];
  etiquetas: string[];
  metaDecimas: number | null;
  /** El piso de la escala, en puntos de porcentaje: 0, 10, … 70. */
  ymin: number;
  /** R26-016. Con un solo periodo reemplaza al gráfico. */
  frase: string | null;
  /** Con un solo periodo, si su valor llega a la meta, para marcarlo con el punto de la leyenda. Nulo con dos o más, sin datos o sin meta común. */
  enMeta: boolean | null;
}

/** Un elemento con más de un periodo: un gráfico de la grilla. */
export interface GraficoPequeno {
  nombre: string;
  valores: (number | null)[];
  etiquetas: string[];
}

/**
 * R26-018, de la revisión del 2026-12-18. Un elemento con un solo periodo o sin datos no ocupa una caja de la grilla: va en una fila compacta
 * de una línea debajo de ella. `texto` es «{nombre} solo tiene datos en {p}, con {x}.» o «{nombre} · Sin datos», y `enMeta` es nulo sin cifra.
 */
export interface FilaCompactaDelModelo {
  nombre: string;
  texto: string;
  enMeta: boolean | null;
}

export interface PiezaDePequenos {
  tipo: "pequenos";
  id: "pequenos";
  titulo: string;
  subtitulo: string;
  periodos: string[];
  metaDecimas: number | null;
  ymin: number;
  graficos: GraficoPequeno[];
  compactas: FilaCompactaDelModelo[];
}

export type Pieza = PiezaMeta | PiezaDeBarras | PiezaAnidada | PiezaDeLinea | PiezaDePequenos;

/** R26-029. La leyenda del estado, una sola vez bajo la línea de contexto. En el histórico usa los puntos de las líneas. */
export interface Leyenda {
  forma: "marcas" | "puntos";
  enMeta: string;
  bajoMeta: string;
}

export interface ModeloDeLaPantalla {
  vista: VistaDelTablero;
  pantalla: PantallaDelModelo;
  /** AD-453. Cambia con las filas filtradas. */
  titulo: string;
  /** R26-020 a R26-022. Nula si no hay filas. */
  contexto: string | null;
  leyenda: Leyenda | null;
  /** J-209. La leyenda «Competencias y Student Outcomes» solo va en la carrera con el mosaico «Competencia». */
  leyendaDeCompetencias: boolean;
  /** AD-446. El texto que reemplaza a las piezas, una sola vez: R26-025, R26-026, R26-028 o R26-036. */
  vacio: string | null;
  mosaicos: Segmentador[];
  piezas: Pieza[];
}

export interface EntradaDeLaPantalla {
  vista: VistaDelTablero;
  pantalla: PantallaDelModelo;
  respuesta: RespuestaTablero;
  estado: Estado;
  /** Las filas que dejan los filtros. Sin ellas, salen de la respuesta y el estado. */
  enVista?: readonly Registro[];
}

// --- Utilidades ---

function unir(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

function cant(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

function agrupar<T, K>(items: readonly T[], clave: (t: T) => K): Map<K, T[]> {
  const grupos = new Map<K, T[]>();
  for (const i of items) {
    const k = clave(i);
    const g = grupos.get(k);
    if (g) g.push(i);
    else grupos.set(k, [i]);
  }
  return grupos;
}

/** «5,5» desde 55 décimas. Nunca recibe un negativo. */
const coma = (decimas: number): string => aTextoConPunto(decimas, 1).replace(".", ",");

const filasDe = (rs: readonly Registro[]): FilaDelTablero[] => rs.map((r) => r.fila);
const sinDuplicados = <T>(l: readonly T[]): T[] => [...new Set(l)];
const nombresDe = (r: Registro): string[] => r.profesores.map((n) => (n === EN_BLANCO ? SIN_PROFESOR : n));
const profesoresDe = (rs: readonly Registro[]): string[] => sinDuplicados(rs.flatMap(nombresDe)).sort(ORDEN.compare);
const nombreDelCurso = (r: Registro): string => r.seccion.asignatura_nombre || r.seccion.asignatura;
const estadoTexto = (e: boolean | null): string | null => (e === null ? null : e ? "En la meta" : "Debajo de la meta");

/** AD-441. Un solo nombre en las filas que dejan los filtros, con «Sin profesor asignado» como uno más. */
export function esUnSoloProfesor(enVista: readonly Registro[]): boolean {
  return profesoresDe(enVista).length === 1;
}

// --- Meta de las filas (AD-445) ---

interface DatosDeMeta {
  /** La meta común en décimas, o nula. */
  meta: number | null;
  /** Hay más de una meta entre las filas, o una meta y una fila sin ella. */
  distintas: boolean;
}

function datosDeMeta(filas: readonly FilaDelTablero[]): DatosDeMeta {
  const metas = new Set<number | null>(filas.map((f) => (f.meta_pct === null ? null : Math.round(f.meta_pct * 10))));
  return { meta: metas.size === 1 ? [...metas][0] : null, distintas: metas.size > 1 };
}

// --- Descripciones de SO y PI ---

/**
 * La descripción de SO y de PI que comparten las filas, de `indicadores` por la posición de la fila o por carrera, SO y PI. Si las filas traen
 * dos descripciones distintas, no se escribe ninguna.
 */
function descripcionesDe(respuesta: RespuestaTablero, filas: readonly FilaDelTablero[]): { so: string | null; pi: string | null } {
  const sos = new Set<string>();
  const pis = new Set<string>();
  const lista = respuesta.indicadores ?? [];
  for (const f of filas) {
    const porPosicion = f.indicador === undefined ? undefined : lista[f.indicador];
    const ind = porPosicion && porPosicion.so === f.so && porPosicion.pi === f.pi ? porPosicion : lista.find((i) => i.carrera === f.carrera && i.so === f.so && i.pi === f.pi);
    const so = (ind?.so_descripcion ?? "").trim();
    const pi = (ind?.pi_descripcion ?? "").trim();
    if (so) sos.add(so);
    if (pi) pis.add(pi);
  }
  return { so: sos.size === 1 ? [...sos][0] : null, pi: pis.size === 1 ? [...pis][0] : null };
}

/**
 * La descripción oficial de cada PI para el globo de su mosaico en el riel (US-360). Sale de `indicadores`, sin cifras. Un PI cuyas entradas
 * traen dos descripciones distintas (el mismo código en dos carreras) no lleva ninguna, y sin la lista no hay globos.
 */
export function descripcionesDePi(respuesta: RespuestaTablero): Map<string, string> {
  const porPi = new Map<string, Set<string>>();
  for (const i of respuesta.indicadores ?? []) {
    const texto = (i.pi_descripcion ?? "").trim();
    if (!texto) continue;
    const g = porPi.get(i.pi);
    if (g) g.add(texto);
    else porPi.set(i.pi, new Set([texto]));
  }
  return new Map([...porPi].filter(([, g]) => g.size === 1).map(([pi, g]) => [pi, [...g][0]]));
}

// --- Filas de una pieza de barras ---

interface OpcionesDeFila {
  nivel?: 0 | 1;
  /**
   * Solo la pieza por PI dice cuántos faltan (FR-317). Con las filas de un curso son alumnos, y con las de varios cursos son calificaciones, porque un
   * mismo alumno cuenta una vez por curso.
   */
  faltan?: "alumnos" | "calificaciones";
  descripcion?: string[];
  nota?: string;
}

function filaDePieza(clave: string, etiqueta: string, filas: readonly FilaDelTablero[], meta: number | null, o: OpcionesDeFila = {}): FilaDePieza {
  const decimas = porcentajeDeFilas(filas);
  const llega = enMeta(decimas, meta);
  let faltan: string | null = null;
  if (o.faltan !== undefined && llega === false) {
    const logrados = filas.reduce((s, f) => s + (f.logrados ?? 0), 0);
    const calificados = filas.reduce((s, f) => s + f.calificados, 0);
    const n = faltanParaLaMeta(logrados, calificados, meta);
    if (n !== null && n > 0) {
      const unidad = o.faltan === "alumnos" ? ["alumno", "alumnos"] : ["calificación", "calificaciones"];
      faltan = n === 1 ? `falta 1 ${unidad[0]} con nivel 3 o 4` : `faltan ${n} ${unidad[1]} con nivel 3 o 4`;
    }
  }
  const nota = decimas === null ? (o.nota ?? null) : null;
  return {
    clave,
    etiqueta,
    nivel: o.nivel ?? 0,
    decimas,
    cifra: decimas === null ? (nota === null ? SIN_DATOS : "") : textoPorcentajeDecimas(decimas),
    enMeta: llega,
    estado: estadoTexto(llega),
    faltan,
    nota,
    descripcion: o.descripcion ?? [],
  };
}

/** AD-444. De más lejos a más cerca de la meta, o sea del porcentaje más bajo al más alto, los nulos al final y el empate por nombre. */
function porLejania(a: { decimas: number | null; etiqueta: string }, b: { decimas: number | null; etiqueta: string }): number {
  if (a.decimas === null || b.decimas === null) {
    if (a.decimas === b.decimas) return ORDEN.compare(a.etiqueta, b.etiqueta);
    return a.decimas === null ? 1 : -1;
  }
  return a.decimas - b.decimas || ORDEN.compare(a.etiqueta, b.etiqueta);
}

// --- Títulos (US-357) ---

interface Elemento {
  nombre: string;
  decimas: number | null;
  enMeta: boolean | null;
}

const alMenos = (e: Elemento[]): Elemento[] => e.filter((x) => x.decimas !== null);

/**
 * Cuántos elementos con datos hay y si el título dice «todos llegaron». Con un solo elemento el título nombra su estado y no lo dice. De aquí salen
 * el título de la pieza y la regla que calla la línea de cuenta de la tarjeta, para que las dos lean el mismo dato.
 */
function cuentaDeElementos(items: Elemento[]): { total: number; todos: boolean } {
  const con = alMenos(items);
  return { total: con.length, todos: con.length > 1 && con.every((x) => x.enMeta === true) };
}
const losMasBajos = (con: Elemento[]): Elemento[] => {
  const min = Math.min(...con.map((x) => x.decimas as number));
  return con.filter((x) => x.decimas === min);
};

/** El título de la pieza por PI o por SO, de R26-014 y del prototipo. */
function tituloDeIndicadores(items: Elemento[], rotulo: "PI" | "SO"): string {
  const con = alMenos(items);
  if (con.length === 0) return `Ningún ${rotulo} tiene datos con estos filtros`;
  if (con.length === 1) {
    const { nombre, enMeta: e } = con[0];
    return `El ${rotulo} ${nombre} ${e === null ? "es el único con datos" : e ? "está en la meta" : "está debajo de la meta"}`;
  }
  const bajos = losMasBajos(con);
  // Con alguna fila sin datos, «todos» y «empatan» hablan de las que tienen datos y lo dicen, porque la pieza dibuja más filas que las contadas.
  const conDatos = con.length < items.length ? " con datos" : "";
  if (bajos.length === con.length) return `Los ${con.length} ${rotulo}${conDatos} empatan`;
  const nombres = unir(bajos.map((x) => x.nombre));
  if (con.every((x) => x.enMeta === true)) {
    return `Todos los ${rotulo}${conDatos} llegaron a la meta y ${bajos.length === 1 ? `el más bajo es el ${rotulo} ${nombres}` : `los más bajos son los ${rotulo} ${nombres}`}`;
  }
  return bajos.length === 1 ? `El ${rotulo} ${nombres} es el más bajo` : `Los ${rotulo} ${nombres} son los más bajos`;
}

/** R26-014. El título de la pieza por sección. */
function tituloDeSecciones(items: Elemento[]): string {
  const con = alMenos(items);
  if (con.length === 0) return "Ninguna sección tiene datos";
  if (con.length === 1) {
    const { nombre, enMeta: e } = con[0];
    return `La sección ${nombre} ${e === null ? "es la única con datos" : e ? "está en la meta" : "está debajo de la meta"}`;
  }
  const conDatos = con.length < items.length ? " con datos" : "";
  if (cuentaDeElementos(items).todos) return `Las ${con.length} secciones${conDatos} llegaron a la meta`;
  const bajas = losMasBajos(con);
  if (bajas.length === con.length) return `Las ${con.length} secciones${conDatos} empatan`;
  const nombres = unir(bajas.map((x) => x.nombre));
  return bajas.length === 1 ? `La sección ${nombres} es la más lejana de la meta` : `Las secciones ${nombres} son las más lejanas de la meta`;
}

interface TipoDeEntidad {
  sing: string;
  pl: string;
  fem: boolean;
  /** Sin el sustantivo en el singular: «Profesor Inventado Uno es el más lejano de la meta». */
  corto?: boolean;
  /** El sustantivo del singular en «{a} es la {breve} más lejana de la meta», si es más corto que `sing`. */
  breve?: string;
}

const CURSOS: TipoDeEntidad = { sing: "curso", pl: "cursos", fem: false };
const PROFESORES_Y_SECCIONES: TipoDeEntidad = { sing: "profesor", pl: "profesores", fem: false, corto: true };
const COMBINACIONES: TipoDeEntidad = {
  sing: "combinación de nivel del curso en el plan y competencia",
  pl: "combinaciones",
  fem: true,
  breve: "combinación",
};

/** El título de la pieza por curso, por profesor y sección, o por nivel y competencia, del prototipo. */
function tituloDeEntidades(items: Elemento[], t: TipoDeEntidad): string {
  const con = alMenos(items);
  if (con.length === 0) return `${t.fem ? "Ninguna" : "Ningún"} ${t.sing} tiene datos con estos filtros`;
  if (con.length === 1) {
    const { nombre, enMeta: e } = con[0];
    return `${nombre} ${e === null ? `es ${t.fem ? "la única" : "el único"} con datos` : e ? "está en la meta" : "está debajo de la meta"}`;
  }
  // Con alguna fila sin datos, «todos» y «empatan» hablan de las que tienen datos y lo dicen, porque la pieza dibuja más filas que las contadas.
  const sujeto = `${t.fem ? "Las" : "Los"} ${con.length} ${t.pl}${con.length < items.length ? " con datos" : ""}`;
  if (cuentaDeElementos(items).todos) return `${sujeto} llegaron a la meta`;
  const bajos = losMasBajos(con);
  if (bajos.length === con.length) return `${sujeto} empatan`;
  let nombres = unir(bajos.map((x) => x.nombre));
  // «Profesor Inventado Cinco, sección 305, es el más lejano de la meta»: la coma cierra el inciso de la sección.
  if (t.corto && /, sección [^ ,]+(?:, \d{4}-\d)?$/.test(nombres)) nombres += ",";
  if (bajos.length === 1) return `${nombres} es ${t.fem ? "la " : "el "}${t.corto ? "" : `${t.breve ?? t.sing} `}${t.fem ? "más lejana" : "más lejano"} de la meta`;
  return `${nombres} son ${t.fem ? "las " : "los "}${t.pl} ${t.fem ? "más lejanas" : "más lejanos"} de la meta`;
}

const elementoDe = (f: FilaDePieza, nombre: string = f.etiqueta): Elemento => ({ nombre, decimas: f.decimas, enMeta: f.enMeta });

// --- Cuentas (R26-010 y R26-011) ---

/** Una línea de cuenta de la tarjeta con su dato: cuántas unidades cuenta y si todas llegaron. */
interface CuentaDeLinea {
  texto: string;
  total: number;
  /** Cuántas de las `total` unidades llegan a la meta. */
  cumplen: number;
  todos: boolean;
}

function cuentaDeLinea(total: number, cumplen: number, unidad: { pl: string; fem: boolean }): CuentaDeLinea | null {
  if (total <= 1) return null;
  const todos = cumplen === total;
  if (cumplen === 0) return { total, cumplen, todos, texto: `${unidad.fem ? "Ninguna" : "Ninguno"} de ${unidad.fem ? "las" : "los"} ${total} ${unidad.pl} llegó a la meta.` };
  if (todos) return { total, cumplen, todos, texto: `${unidad.fem ? "Las" : "Los"} ${total} ${unidad.pl} llegaron a la meta.` };
  return { total, cumplen, todos, texto: `${cumplen} de ${total} ${unidad.pl} ${cumplen === 1 ? "llegó" : "llegaron"} a la meta.` };
}

/**
 * «3 de 8 secciones llegaron a la meta.» y sus formas, con «llegó» cuando llega una sola. Nula con uno o ningún elemento, porque no hay cuenta que
 * decir.
 */
export function lineaDeCuenta(total: number, cumplen: number, unidad: { pl: string; fem: boolean }): string | null {
  return cuentaDeLinea(total, cumplen, unidad)?.texto ?? null;
}

/** Cuántos grupos de filas tienen veredicto y cuántos llegan a su meta. Los que no tienen porcentaje o meta no cuentan. */
function contar(grupos: Iterable<readonly FilaDelTablero[]>): { total: number; cumplen: number } {
  let total = 0;
  let cumplen = 0;
  for (const g of grupos) {
    const v = seccionAprobada(g);
    if (v === null) continue;
    total += 1;
    if (v) cumplen += 1;
  }
  return { total, cumplen };
}

const SECCIONES = { pl: "secciones", fem: true };
const CURSOS_UNIDAD = { pl: "cursos", fem: false };

function cuentasDeLaTarjeta(enVista: readonly Registro[], conCursos: boolean, d: DatosDeMeta): CuentaDeLinea[] {
  if (d.distintas) return [];
  const cuentas: (CuentaDeLinea | null)[] = [];
  if (conCursos) {
    const c = contar([...agrupar(enVista, (r) => r.seccion.asignatura).values()].map(filasDe));
    cuentas.push(cuentaDeLinea(c.total, c.cumplen, CURSOS_UNIDAD));
  }
  const s = contar([...agrupar(enVista, (r) => r.fila.seccion).values()].map(filasDe));
  cuentas.push(cuentaDeLinea(s.total, s.cumplen, SECCIONES));
  return cuentas.filter((c): c is CuentaDeLinea => c !== null);
}

// --- La tarjeta de la meta ---

/**
 * Qué se repite entre las filas de la vista. Con un PI y un curso (asignatura) cada alumno cuenta una sola vez, y las cifras son de alumnos. Con
 * varios PI o varios cursos un mismo alumno cuenta una vez por cada uno, y las cifras son de calificaciones.
 */
function repeticion(enVista: readonly Registro[]): { unPI: boolean; unCurso: boolean; deAlumnos: boolean } {
  // Una fila sin calificados no aporta a la cifra, así que no cuenta como otro curso ni como otro PI. Sin ninguna con datos se miran todas.
  const conDatos = enVista.filter((r) => r.fila.calificados > 0);
  const aporta = conDatos.length > 0 ? conDatos : enVista;
  const unPI = new Set(aporta.map((r) => r.fila.pi)).size === 1;
  const unCurso = new Set(aporta.map((r) => r.seccion.asignatura)).size === 1;
  return { unPI, unCurso, deAlumnos: unPI && unCurso };
}

/** «Alumnos» o «Calificaciones» con el nivel, para el título de la tarjeta y el subtítulo de las piezas con la misma unidad. */
const unidadDeLaVista = (enVista: readonly Registro[]): string => `${repeticion(enVista).deAlumnos ? "Alumnos" : "Calificaciones"} ${NIVELES}`;

/** Lo que dice el denominador de la tarjeta cuando cuenta calificaciones: qué se repite. */
function cuentaDeCalificaciones(unPI: boolean, unCurso: boolean): string {
  if (!unPI && unCurso) return "cada alumno cuenta una vez por indicador";
  if (unPI && !unCurso) return "cada alumno cuenta una vez por curso";
  return "cada alumno cuenta una vez por curso e indicador";
}

function piezaMeta(enVista: readonly Registro[], d: DatosDeMeta): PiezaMeta {
  const filas = filasDe(enVista);
  const { unPI, unCurso, deAlumnos } = repeticion(enVista);
  const decimas = porcentajeDeFilas(filas);
  const logrados = filas.reduce((s, f) => s + (f.logrados ?? 0), 0);
  const calificados = filas.reduce((s, f) => s + f.calificados, 0);
  const llega = enMeta(decimas, d.meta);
  let distancia: string | null = null;
  if (decimas !== null && d.meta !== null) {
    if (decimas > d.meta) distancia = `Supera la meta por ${coma(decimas - d.meta)} puntos.`;
    else if (decimas === d.meta) distancia = "Llega justo a la meta.";
    else {
      const n = faltanParaLaMeta(logrados, calificados, d.meta);
      const mas = deAlumnos && n !== null && n > 0 ? `, ${cant(n, "alumno más", "alumnos más")} con nivel 3 o 4` : "";
      distancia = `Faltan ${coma(d.meta - decimas)} puntos para la meta${mas}.`;
    }
  }
  let denominador: string | null = null;
  if (decimas !== null) {
    denominador = deAlumnos
      ? `${logrados} de ${cant(calificados, "alumno", "alumnos")}`
      : `${logrados} de ${cant(calificados, "calificación", "calificaciones")}, ${cuentaDeCalificaciones(unPI, unCurso)}`;
  }
  return {
    tipo: "meta",
    id: "meta",
    titulo: unidadDeLaVista(enVista),
    decimas,
    cifra: decimas === null ? SIN_DATOS : textoPorcentajeDecimas(decimas),
    denominador,
    metaDecimas: d.meta,
    enMeta: llega,
    estado: estadoTexto(llega),
    distancia,
    // Las líneas de cuenta las escribe `conLasCuentas`, que sabe qué dicen las demás piezas de la pantalla.
    lineas: [],
    metasDistintas: d.distintas ? METAS_DISTINTAS : null,
  };
}

// --- Piezas de barras ---

const sufijoDeSeccion = (r: Registro, conPeriodo: boolean, conCurso: boolean): string =>
  `${conCurso ? ` · ${nombreDelCurso(r)}` : ""}${conPeriodo ? ` · ${r.seccion.periodo}` : ""}`;

function piezaPorSeccion(enVista: readonly Registro[], d: DatosDeMeta): PiezaDeBarras {
  const conPeriodo = new Set(enVista.map((r) => r.seccion.periodo)).size > 1;
  const conCurso = new Set(enVista.map((r) => r.seccion.asignatura)).size > 1;
  const filas = [...agrupar(enVista, (r) => r.fila.seccion).values()]
    .map((rs) => {
      const sufijo = sufijoDeSeccion(rs[0], conPeriodo, conCurso);
      const nombre = `${rs[0].seccion.numero}${sufijo}`;
      return filaDePieza(nombre, `Sección ${nombre}`, filasDe(rs), d.meta);
    })
    .sort(porLejania);
  return {
    tipo: "barras",
    id: "por-seccion",
    nombre: null,
    titulo: tituloDeSecciones(filas.map((f) => elementoDe(f, f.clave))),
    subtitulo: BASE_DE_BARRAS,
    metaDecimas: d.meta,
    filas,
  };
}

function piezaPorPi(enVista: readonly Registro[], respuesta: RespuestaTablero, d: DatosDeMeta): PiezaDeBarras {
  const filas = [...agrupar(enVista, (r) => r.fila.pi)]
    .map(([pi, rs]) => {
      const desc = descripcionesDe(respuesta, filasDe(rs)).pi;
      return filaDePieza(pi, `PI ${pi}`, filasDe(rs), d.meta, { faltan: repeticion(rs).unCurso ? "alumnos" : "calificaciones", descripcion: desc ? [`PI ${pi}. ${desc}`] : [] });
    })
    .sort(porLejania);
  return {
    tipo: "barras",
    id: "por-pi",
    nombre: null,
    titulo: tituloDeIndicadores(filas.map((f) => elementoDe(f, f.clave)), "PI"),
    // R26-013, de la revisión del 2026-12-18. El «con nivel 3 o 4» va en cada fila que dice cuántos faltan, y el subtítulo ya no lo explica.
    subtitulo: BASE_DE_BARRAS,
    metaDecimas: d.meta,
    filas,
  };
}

function piezaPorCurso(enVista: readonly Registro[], d: DatosDeMeta): PiezaDeBarras {
  const filas = [...agrupar(enVista, (r) => r.seccion.asignatura)]
    .map(([codigo, rs]) => filaDePieza(codigo, nombreDelCurso(rs[0]), filasDe(rs), d.meta))
    .sort(porLejania);
  return {
    tipo: "barras",
    id: "por-curso",
    nombre: null,
    titulo: tituloDeEntidades(filas.map((f) => elementoDe(f)), CURSOS),
    subtitulo: BASE_DE_BARRAS,
    metaDecimas: d.meta,
    filas,
  };
}

/** Los grupos de filas gruesas, de más lejos a más cerca de la meta, cada uno con sus filas hijas, aplanados. */
function aplanar(grupos: { fila: FilaDePieza; hijas: FilaDePieza[] }[]): FilaDePieza[] {
  return grupos.sort((a, b) => porLejania(a.fila, b.fila)).flatMap((g) => [g.fila, ...g.hijas.sort(porLejania)]);
}

/** US-348. Una barra gruesa por profesor con sus secciones debajo si dicta más de una, y una sola fila si dicta una. */
function piezaPorProfesorYSeccion(enVista: readonly Registro[], d: DatosDeMeta): PiezaAnidada {
  const conPeriodo = new Set(enVista.map((r) => r.seccion.periodo)).size > 1;
  const porProfesor = new Map<string, Registro[]>();
  for (const r of enVista) {
    for (const nombre of nombresDe(r)) {
      const l = porProfesor.get(nombre);
      if (l) l.push(r);
      else porProfesor.set(nombre, [r]);
    }
  }
  let hayHijas = false;
  const grupos = [...porProfesor].map(([nombre, rs]) => {
    const secciones = [...agrupar(rs, (r) => r.fila.seccion).values()];
    if (secciones.length === 1) {
      const s = secciones[0][0].seccion;
      return { fila: filaDePieza(nombre, `${nombre}, sección ${s.numero}${conPeriodo ? `, ${s.periodo}` : ""}`, filasDe(rs), d.meta), hijas: [] };
    }
    hayHijas = true;
    return {
      fila: filaDePieza(nombre, nombre, filasDe(rs), d.meta),
      hijas: secciones.map((ss) => filaDePieza(String(ss[0].fila.seccion), `Sección ${ss[0].seccion.numero}${conPeriodo ? ` · ${ss[0].seccion.periodo}` : ""}`, filasDe(ss), d.meta, { nivel: 1 })),
    };
  });
  const filas = aplanar(grupos);
  return {
    tipo: "anidada",
    id: "por-profesor-y-seccion",
    nombre: "Por profesor y sección",
    titulo: tituloDeEntidades(filas.filter((f) => f.nivel === 0).map((f) => elementoDe(f)), PROFESORES_Y_SECCIONES),
    subtitulo: `${BASE_DE_BARRAS}${hayHijas ? ", con las secciones de cada profesor debajo" : ""}`,
    metaDecimas: d.meta,
    filas,
  };
}

/** US-352. Una barra gruesa por SO con sus PI debajo, y una sola fila «SO 4 (PI 4.1)» si el SO tiene un solo PI. */
function piezaSoYPi(enVista: readonly Registro[], respuesta: RespuestaTablero, d: DatosDeMeta): PiezaAnidada {
  let hayHijas = false;
  const lineasDe = (so: number | null, pi: string | null, descripciones: { so: string | null; pi: string | null }): string[] => [
    ...(so !== null && descripciones.so ? [`SO ${so}. ${descripciones.so}`] : []),
    ...(pi !== null && descripciones.pi ? [`PI ${pi}. ${descripciones.pi}`] : []),
  ];
  const grupos = [...agrupar(enVista, (r) => r.fila.so)].map(([so, rs]) => {
    const pis = [...agrupar(rs, (r) => r.fila.pi)];
    const dSo = descripcionesDe(respuesta, filasDe(rs));
    if (pis.length === 1) {
      const [pi, prs] = pis[0];
      const dPi = descripcionesDe(respuesta, filasDe(prs));
      return { fila: filaDePieza(String(so), `SO ${so} (PI ${pi})`, filasDe(rs), d.meta, { descripcion: lineasDe(so, pi, { so: dSo.so, pi: dPi.pi }) }), hijas: [] };
    }
    hayHijas = true;
    return {
      fila: filaDePieza(String(so), `SO ${so}`, filasDe(rs), d.meta, { descripcion: lineasDe(so, null, dSo) }),
      hijas: pis.map(([pi, prs]) =>
        filaDePieza(pi, `PI ${pi}`, filasDe(prs), d.meta, { nivel: 1, descripcion: lineasDe(null, pi, descripcionesDe(respuesta, filasDe(prs))) }),
      ),
    };
  });
  const filas = aplanar(grupos);
  return {
    tipo: "anidada",
    id: "so-y-pi",
    nombre: "SO y sus indicadores",
    titulo: tituloDeIndicadores(filas.filter((f) => f.nivel === 0).map((f) => elementoDe(f, f.clave)), "SO"),
    subtitulo: `${BASE_DE_BARRAS}${hayHijas ? ", con los PI de cada SO debajo" : ""}`,
    metaDecimas: d.meta,
    filas,
  };
}

// --- P10 ---

const ORDEN_DE_NIVELES = ["Inicial", "Refuerzo", "Logrado"];

/** US-354. Una fila por nivel del curso en el plan y competencia, con las combinaciones sin datos como filas con su texto. */
function piezaDeCompetencias(enVista: readonly Registro[], estado: Estado, d: DatosDeMeta): PiezaDeBarras {
  const { nivel: nivelesElegidos, competencia: competenciasElegidas } = estado.elegidos;
  const entradas = enVista.flatMap((r) =>
    r.entradas
      .filter((e) => !e.enBlanco && (nivelesElegidos.length === 0 || nivelesElegidos.includes(e.nivel)) && (competenciasElegidas.length === 0 || competenciasElegidas.includes(e.competencia)))
      .map((e) => ({ ...e, fila: r.fila, nombre: r.fila.competencias.find((c) => c.codigo === e.competencia)?.nombre?.trim() })),
  );
  const niveles = sinDuplicados(entradas.map((e) => e.nivel)).sort((a, b) => ORDEN_DE_NIVELES.indexOf(a) - ORDEN_DE_NIVELES.indexOf(b));
  const competencias = sinDuplicados(entradas.map((e) => e.competencia)).sort(ORDEN.compare);
  const filas: FilaDePieza[] = [];
  for (const nivel of niveles) {
    for (const codigo of competencias) {
      const suyas = entradas.filter((e) => e.nivel === nivel && e.competencia === codigo);
      const nombre = entradas.find((e) => e.competencia === codigo && e.nombre)?.nombre;
      filas.push(filaDePieza(`${nivel}|${codigo}`, `${nivel}, ${codigo}${nombre ? ` ${nombre}` : ""}`, suyas.map((e) => e.fila), d.meta, { nota: NIVEL_SIN_DATOS }));
    }
  }
  filas.sort(porLejania);
  return {
    tipo: "barras",
    id: "competencias",
    nombre: null,
    titulo: tituloDeEntidades(filas.map((f) => elementoDe(f)), COMBINACIONES),
    subtitulo: `${unidadDeLaVista(enVista)}. Inicial, Refuerzo y Logrado son el nivel del curso en el plan de estudios, no el del alumno.`,
    metaDecimas: d.meta,
    filas,
  };
}

// --- Históricos (P9) ---

/** El piso de la escala, en puntos: el múltiplo de diez bajo el valor más bajo menos diez, entre 0 y 70. */
function pisoDeLaEscala(valores: readonly (number | null)[]): number {
  const presentes = valores.filter((v): v is number => v !== null);
  if (presentes.length === 0) return 50;
  return Math.min(70, Math.max(0, Math.floor((Math.min(...presentes) - 100) / 100) * 10));
}

const periodosDe = (enVista: readonly Registro[]): string[] => sinDuplicados(enVista.map((r) => r.seccion.periodo)).sort(ORDEN.compare);

function valoresPorPeriodo(rs: readonly Registro[], periodos: readonly string[]): (number | null)[] {
  return periodos.map((p) => porcentajeDeFilas(filasDe(rs.filter((r) => r.seccion.periodo === p))));
}

const etiquetasDe = (valores: readonly (number | null)[]): string[] => valores.map((v) => (v === null ? "" : textoPorcentajeDecimas(v)));

/** Los índices del primer y el último periodo con dato, o -1. */
function extremos(valores: readonly (number | null)[]): { a: number; b: number; n: number } {
  let a = -1;
  let b = -1;
  let n = 0;
  valores.forEach((v, i) => {
    if (v === null) return;
    n += 1;
    if (a < 0) a = i;
    b = i;
  });
  return { a, b, n };
}

const subtituloDeLinea = (unidad: string, ymin: number): string => `${unidad} por periodo${ymin > 0 ? `, escala de ${ymin} % a 100 %` : ""}`;

/** US-347. Una sola línea con su cifra en cada punto y la meta, o una frase con un solo periodo. */
function piezaDeLinea(enVista: readonly Registro[], sujeto: "Su resultado" | "El curso", d: DatosDeMeta, quitarElFiltroDaMasPeriodos: boolean): PiezaDeLinea {
  const periodos = periodosDe(enVista);
  const valores = valoresPorPeriodo(enVista, periodos);
  const { a, b, n } = extremos(valores);
  const ymin = pisoDeLaEscala(valores);
  let titulo: string;
  if (n === 0) titulo = "No hay periodos con datos";
  else if (n === 1) titulo = `${sujeto} llega a ${textoPorcentajeDecimas(valores[a] as number)} en ${periodos[a]}`;
  else {
    const cambio = (valores[b] as number) - (valores[a] as number);
    titulo = `${sujeto} ${cambio === 0 ? "se mantuvo" : `${cambio > 0 ? "subió" : "bajó"} ${coma(Math.abs(cambio))} puntos`} entre ${periodos[a]} y ${periodos[b]}`;
  }
  return {
    tipo: "linea",
    id: "linea",
    titulo,
    subtitulo: subtituloDeLinea(unidadDeLaVista(enVista), n >= 2 ? ymin : 0),
    periodos,
    valores,
    etiquetas: etiquetasDe(valores),
    metaDecimas: d.meta,
    ymin,
    frase: n === 1 ? (quitarElFiltroDaMasPeriodos ? UN_SOLO_PERIODO_CON_FILTRO : UN_SOLO_PERIODO) : null, // Sin ningún periodo con datos solo habla el título (R26-043).
    enMeta: n === 1 ? enMeta(valores[a] as number, d.meta) : null,
  };
}

/** US-350. Un gráfico pequeño por profesor o por curso, con la misma escala y la meta. */
function piezaDePequenos(enVista: readonly Registro[], entidades: { nombre: string; registros: Registro[] }[], t: { sing: string; pl: string }, d: DatosDeMeta): PiezaDePequenos {
  const periodos = periodosDe(enVista);
  const series = entidades.map((e) => valoresPorPeriodo(e.registros, periodos));
  let conVarios = 0;
  let subieron = 0;
  // El cambio del único elemento con más de un periodo, para decir si subió, bajó o se mantuvo.
  let cambioDelUnico = 0;
  const graficos: GraficoPequeno[] = [];
  const compactas: FilaCompactaDelModelo[] = [];
  entidades.forEach((e, i) => {
    const { a, b, n } = extremos(series[i]);
    if (n >= 2) {
      conVarios += 1;
      cambioDelUnico = (series[i][b] as number) - (series[i][a] as number);
      if (cambioDelUnico > 0) subieron += 1;
      graficos.push({ nombre: e.nombre, valores: series[i], etiquetas: etiquetasDe(series[i]) });
    } else if (n === 1) {
      const decimas = series[i][a] as number;
      compactas.push({ nombre: e.nombre, texto: `${e.nombre} solo tiene datos en ${periodos[a]}, con ${textoPorcentajeDecimas(decimas)}.`, enMeta: enMeta(decimas, d.meta) });
    } else compactas.push({ nombre: e.nombre, texto: `${e.nombre} · ${SIN_DATOS}`, enMeta: null });
  });
  // La escala es la de los gráficos que se dibujan: una fila compacta no tiene eje y no la baja.
  const ymin = graficos.length > 0 ? pisoDeLaEscala(series.filter((v) => extremos(v).n >= 2).flat()) : 0;
  // Con la escala desde cero no hay rango que decir (como en la línea de P9): con dos gráficos o más queda «todos con la misma escala» y con uno, nada.
  const escala =
    graficos.length >= 2
      ? `, todos con la misma escala${ymin > 0 ? ` de ${ymin} % a 100 %` : ""}`
      : graficos.length === 1 && ymin > 0
        ? `, con la escala de ${ymin} % a 100 %`
        : "";
  // Cada gráfico es de un solo curso o de un solo profesor, así que la unidad se decide por gráfico y no por toda la vista.
  const conDatos = entidades.filter((e) => e.registros.some((r) => r.fila.calificados > 0));
  const deAlumnos = (conDatos.length > 0 ? conDatos : entidades).every((e) => repeticion(e.registros).deAlumnos);
  const titulo =
    conVarios === 0
      ? `Ningún ${t.sing} tiene más de un periodo con estos filtros`
      : conVarios === 1
        ? `El único ${t.sing} con más de un periodo ${cambioDelUnico > 0 ? "subió" : cambioDelUnico < 0 ? "bajó" : "se mantuvo"} entre su primer y su último periodo`
        : `${subieron} de ${conVarios} ${t.pl} con más de un periodo subieron entre su primer y su último periodo`;
  return {
    tipo: "pequenos",
    id: "pequenos",
    titulo,
    subtitulo: `${subtituloDeLinea(`${deAlumnos ? "Alumnos" : "Calificaciones"} ${NIVELES}`, 0)}${escala}`,
    periodos,
    metaDecimas: d.meta,
    ymin,
    graficos,
    compactas,
  };
}

// --- Contexto, títulos de pantalla y riel ---

function textoDePeriodos(elegidos: readonly string[]): string {
  if (elegidos.length === 0) return "todos los periodos";
  return `${elegidos.length === 1 ? "periodo" : "periodos"} ${unir([...elegidos].sort(ORDEN.compare))}`;
}

/** R26-020 a R26-022 y el contexto de la carrera con un curso elegido, del prototipo. El del profesor no lleva su nombre (AD-454). */
function lineaDeContexto(vista: VistaDelTablero, conCurso: boolean, enVista: readonly Registro[], respuesta: RespuestaTablero, estado: Estado): string | null {
  if (enVista.length === 0) return null;
  const periodo = textoDePeriodos(estado.elegidos.periodo);
  const cursos = sinDuplicados(enVista.map(nombreDelCurso));
  const curso = unir(cursos);
  // Solo la carrera sin curso elegido dice «con resultados», así que solo ahí una fila sin calificados no cuenta su curso, su sección ni su profesor, como en la tarjeta. Las demás cuentan todas las filas, como la pieza por sección, que muestra la vacía con «Sin datos». Sin ninguna con datos se miran todas.
  const conDatos = enVista.filter((r) => r.fila.calificados > 0);
  const conCifra = vista === "CARRERA" && !conCurso && conDatos.length > 0 ? conDatos : enVista;
  const nSecciones = new Set(conCifra.map((r) => r.fila.seccion)).size;
  const reales = profesoresDe(conCifra).filter((n) => n !== SIN_PROFESOR);
  if (vista === "PROFESOR") {
    const numeros = sinDuplicados(enVista.map((r) => r.seccion.numero)).sort(ORDEN.compare);
    return `${curso}, ${periodo}, ${numeros.length === 1 ? "sección" : "secciones"} ${unir(numeros)}.`;
  }
  const carrera = respuesta.carrera.nombre ?? respuesta.carreras[0]?.nombre ?? "La carrera";
  const conteo = `con ${cant(nSecciones, "sección", "secciones")} y ${cant(reales.length, "profesor", "profesores")}`;
  if (vista === "CARRERA" && !conCurso) {
    const nCursos = new Set(conCifra.map((r) => r.seccion.asignatura)).size;
    return `${carrera}, ${periodo}. Cubre ${nCursos === 1 ? "el único curso" : `los ${nCursos} cursos`} con resultados, ${conteo}.`;
  }
  if (vista === "CARRERA") return `${carrera}, ${curso}, ${periodo}, ${conteo}.`;
  if (esUnSoloProfesor(enVista) && reales.length === 1) {
    return `${curso}, ${periodo}, ${cant(nSecciones, "sección", "secciones")}, ${nSecciones === 1 ? "la de" : nSecciones === 2 ? "las dos de" : `las ${nSecciones} de`} ${reales[0]}.`;
  }
  return `${curso}, ${periodo}, ${conteo}.`;
}

/** AD-453. El título de la pantalla cambia con las filas filtradas, y el menú conserva su rótulo fijo. */
function tituloDeLaPantalla(vista: VistaDelTablero, pantalla: PantallaDelModelo, conCurso: boolean, enVista: readonly Registro[]): string {
  if (pantalla === "P10") return ROTULO_COMPETENCIAS_EN_EL_PLAN;
  const unaSeccion = new Set(enVista.map((r) => r.fila.seccion)).size === 1;
  const unProfesor = esUnSoloProfesor(enVista);
  if (vista === "PROFESOR") {
    if (pantalla === "P8") return unaSeccion ? "Resumen de mi sección" : "Resumen de mis secciones";
    return unaSeccion ? "Histórico de mi sección" : "Histórico de mis secciones";
  }
  if (vista === "CARRERA" && !conCurso) return pantalla === "P8" ? ROTULO_RESUMEN_DE_LA_CARRERA : ROTULO_HISTORICO_DE_LA_CARRERA;
  if (pantalla === "P8") return ROTULO_RESUMEN;
  return unProfesor ? "Histórico del curso" : ROTULO_HISTORICO;
}

/** El riel de mosaicos de cada vista (tabla «Qué ve cada cuenta» de pages/tableros.md). El del profesor solo aparece si hay más de uno. */
function mosaicosDe(vista: VistaDelTablero, pantalla: PantallaDelModelo, conCurso: boolean, respuesta: RespuestaTablero, registros: readonly Registro[], estado: Estado): Segmentador[] {
  if (pantalla === "P10") return vista === "CARRERA" ? ["periodo", "nivel", "competencia"] : [];
  if (vista === "PROFESOR") return ["periodo", "pi"];
  const ofreceProfesor = (): boolean => {
    if (estado.elegidos.profesor.length > 0) return true;
    const sinElProfesor = visibles(registros, { ...estado, elegidos: { ...estado.elegidos, profesor: [] } });
    return profesoresDe(sinElProfesor).length > 1;
  };
  const profesor: Segmentador[] = ofreceProfesor() ? ["profesor"] : [];
  const seccion: Segmentador[] = pantalla === "P8" ? ["seccion"] : [];
  if (vista === "CURSO") {
    // US-399 y AD-510. Mira la respuesta y no el periodo a la vista: con un solo curso no hay nada que elegir.
    const variosCursos = new Set(respuesta.secciones.map((s) => s.asignatura)).size > 1;
    return [...(variosCursos ? (["curso"] as const) : []), "periodo", "pi", ...profesor, ...seccion];
  }
  const base: Segmentador[] = pantalla === "P8" ? ["curso", "periodo", "pi", "nivel", "competencia"] : ["curso", "periodo", "pi"];
  return conCurso ? [...base, ...profesor, ...seccion] : base;
}

function textoDeVacio(vista: VistaDelTablero, respuesta: RespuestaTablero, enVista: readonly Registro[], registros: readonly Registro[], estado: Estado): string | null {
  const deSusSecciones = vista === "PROFESOR" ? SIN_RESULTADOS_DEL_PROFESOR : SIN_RESULTADOS_DE_LA_COORDINACION;
  if (respuesta.filas.length === 0) return deSusSecciones;
  if (enVista.length > 0) return null;
  // Un curso que no es del profesor en la dirección deja el mismo texto que una cuenta sin resultados, sin ningún dato del curso.
  const cursos = estado.elegidos.curso;
  if (vista === "PROFESOR" && cursos.length > 0 && !registros.some((r) => cursos.includes(r.seccion.asignatura))) return deSusSecciones;
  return SIN_COINCIDENCIAS;
}

// --- Armado ---

export function armarPantalla(entrada: EntradaDeLaPantalla): ModeloDeLaPantalla {
  const { vista, pantalla, respuesta, estado } = entrada;
  const registros = registrosDe(respuesta);
  const enVista = entrada.enVista ?? visibles(registros, estado);
  const conCurso = vista === "CARRERA" && estado.elegidos.curso.length === 1;
  const base = {
    vista,
    pantalla,
    titulo: tituloDeLaPantalla(vista, pantalla, conCurso, enVista),
    contexto: null,
    leyenda: null,
    leyendaDeCompetencias: false,
    mosaicos: mosaicosDe(vista, pantalla, conCurso, respuesta, registros, estado),
    piezas: [] as Pieza[],
  };
  // R26-028. Las competencias son de la coordinación de la carrera: el profesor y la coordinación del curso no piden nada.
  if (pantalla === "P10" && vista !== "CARRERA") return { ...base, vacio: FRASE_COMPETENCIAS_DE_LA_CARRERA };
  const vacio = textoDeVacio(vista, respuesta, enVista, registros, estado);
  if (vacio !== null) return { ...base, vacio };
  if (pantalla === "P10" && enVista.every((r) => r.entradas.every((e) => e.enBlanco))) return { ...base, vacio: SIN_COMPETENCIAS };

  const d = datosDeMeta(filasDe(enVista));
  const unPI = new Set(enVista.map((r) => r.fila.pi)).size === 1;
  const unProfesor = esUnSoloProfesor(enVista);
  const piezas = armarPiezas({ vista, pantalla, conCurso, enVista, respuesta, estado, d, unPI, unProfesor });
  const conCompetencias = base.mosaicos.includes("competencia") && vista === "CARRERA" && pantalla !== "P9";
  return {
    ...base,
    contexto: lineaDeContexto(vista, conCurso, enVista, respuesta, estado),
    // R26-029. Sin meta común no hay estado que explicar.
    leyenda: d.meta === null ? null : { forma: pantalla === "P9" ? "puntos" : "marcas", enMeta: `En la meta, ${textoMeta(d.meta / 10)} o más`, bajoMeta: "Debajo de la meta" },
    leyendaDeCompetencias: conCompetencias,
    vacio: null,
    piezas,
  };
}

interface ContextoDePiezas {
  vista: VistaDelTablero;
  pantalla: PantallaDelModelo;
  conCurso: boolean;
  enVista: readonly Registro[];
  respuesta: RespuestaTablero;
  estado: Estado;
  d: DatosDeMeta;
  unPI: boolean;
  unProfesor: boolean;
}

function armarPiezas(c: ContextoDePiezas): Pieza[] {
  const { vista, pantalla, conCurso, enVista, respuesta, d, unPI, unProfesor } = c;
  if (pantalla === "P10") return [piezaDeCompetencias(enVista, c.estado, d)];
  if (pantalla === "P9") return piezasDelHistorico(c);
  // Las filas del curso se miran por sección si lo dicta una sola persona, y el profesor siempre se mira por sección.
  const porSecciones = vista === "PROFESOR" || unProfesor;
  const indicadores = (): Pieza => (vista === "CARRERA" ? piezaSoYPi(enVista, respuesta, d) : piezaPorPi(enVista, respuesta, d));
  if (vista === "CARRERA" && !conCurso) {
    return conLasCuentas([piezaMeta(enVista, d), piezaPorCurso(enVista, d), ...(unPI ? [] : [indicadores()])], cuentasDeLaTarjeta(enVista, true, d));
  }
  const tarjeta = piezaMeta(enVista, d);
  const cuentas = cuentasDeLaTarjeta(enVista, false, d);
  const variasSecciones = new Set(enVista.map((r) => r.fila.seccion)).size > 1;
  if (porSecciones) return conLasCuentas([tarjeta, ...(variasSecciones ? [piezaPorSeccion(enVista, d)] : []), ...(unPI ? [] : [indicadores()])], cuentas);
  return conLasCuentas([tarjeta, ...(unPI ? [] : [indicadores()]), piezaPorProfesorYSeccion(enVista, d)], cuentas);
}

/**
 * Cuántos elementos tiene una pieza de la pantalla cuyo título dice «todos llegaron» (secciones, cursos, o profesores con sus secciones), o nulo si
 * no lo dice. Las piezas por indicador no cuentan: sus elementos son PI y SO, que no son unidades de la tarjeta.
 */
function todosLlegaronEn(p: Pieza): number | null {
  if (p.tipo !== "barras" && p.tipo !== "anidada") return null;
  if (p.id !== "por-seccion" && p.id !== "por-curso" && p.id !== "por-profesor-y-seccion") return null;
  const c = cuentaDeElementos(p.filas.filter((f) => f.nivel === 0).map((f) => elementoDe(f)));
  return c.todos ? c.total : null;
}

/**
 * Pone en la tarjeta sus líneas de cuenta. La línea «todos llegaron» de N unidades no se escribe cuando otra pieza de la pantalla dice «todos
 * llegaron» de M elementos y M >= N: esa pieza cubre unidades iguales o más finas y dice lo mismo. Con M < N la línea dice algo que ninguna pieza
 * dice, y se queda. Tampoco repite una cuenta que dice lo mismo que la anterior, con el mismo total y el mismo número que llega.
 */
function conLasCuentas(piezas: Pieza[], cuentas: CuentaDeLinea[]): Pieza[] {
  const cubiertos = piezas.flatMap((p) => todosLlegaronEn(p) ?? []);
  const lineas = cuentas
    .filter((c) => !(c.todos && cubiertos.some((m) => m >= c.total)))
    // Una sección por curso: la cuenta de secciones tiene el mismo total y el mismo número que llega que la de cursos, y diría lo mismo. Se queda la primera.
    .filter((c, i, resto) => !resto.slice(0, i).some((antes) => antes.total === c.total && antes.cumplen === c.cumplen))
    .map((c) => c.texto);
  return piezas.map((p) => (p.tipo === "meta" ? { ...p, lineas } : p));
}

/** El filtro de año y ciclo está activo y, sin él, las filas de la vista tienen más de un periodo. Solo entonces el consejo de quitarlo es verdad. */
function quitarElFiltroDaMasPeriodos(c: ContextoDePiezas): boolean {
  const { periodo, ...resto } = c.estado.elegidos;
  if (periodo.length === 0) return false;
  const sinElFiltro = visibles(registrosDe(c.respuesta), { ...c.estado, elegidos: { ...resto, periodo: [] } });
  return periodosDe(sinElFiltro).length > 1;
}

function piezasDelHistorico(c: ContextoDePiezas): Pieza[] {
  const { vista, conCurso, enVista, d, unProfesor } = c;
  const quitar = quitarElFiltroDaMasPeriodos(c);
  if (vista === "PROFESOR") return [piezaDeLinea(enVista, "Su resultado", d, quitar)];
  if (vista === "CARRERA" && !conCurso) {
    const porCurso = [...agrupar(enVista, (r) => r.seccion.asignatura).values()]
      .map((registros) => ({ nombre: nombreDelCurso(registros[0]), registros }))
      .sort((a, b) => ORDEN.compare(a.nombre, b.nombre));
    return [piezaDePequenos(enVista, porCurso, { sing: "curso", pl: "cursos" }, d)];
  }
  if (unProfesor) return [piezaDeLinea(enVista, "El curso", d, quitar)];
  const porProfesor = profesoresDe(enVista).map((nombre) => ({ nombre, registros: enVista.filter((r) => nombresDe(r).includes(nombre)) }));
  return [piezaDePequenos(enVista, porProfesor, { sing: "profesor", pl: "profesores" }, d)];
}
