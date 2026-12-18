// Spec 011, AD-242. El estado de los segmentadores de P8, P9 y P10 y el filtrado cruzado entre ellos, como funciones puras. El estado
// vive solo en memoria (nunca en el almacenamiento del navegador) y cada cambio es una acción que `transicion` aplica sin tocar el
// estado anterior. Las opciones de un segmentador son los valores de las filas que dejan los demás, más lo que él tiene elegido.
import { EN_BLANCO, type FilaDelTablero, type RespuestaTablero, type SeccionDelTablero } from "./tablero";

export type Segmentador = "periodo" | "curso" | "so" | "pi" | "profesor" | "seccion" | "nivel" | "competencia";

export interface Estado {
  /** Las claves elegidas de cada segmentador. Vacío es «todos». */
  elegidos: Record<Segmentador, string[]>;
  /** El texto aplicado del segmentador de texto «Competencia» de P9. Vacío es «todos». */
  texto: string;
}

export type Accion =
  | { tipo: "elegir"; segmentador: Segmentador; valor: string; suma: boolean }
  | { tipo: "periodos"; periodos: readonly string[]; marcar: boolean }
  /** El periodo de la cabecera de la página reemplaza lo elegido en «AÑO, CICLO» (P8); sin periodo, vuelve a todos. */
  | { tipo: "cabecera"; periodo: string | undefined }
  | { tipo: "texto"; texto: string }
  /** Spec 026, US-353. Vuelve a «todos» en los segmentadores dados, como los de profesor y sección al quitar el curso elegido. */
  | { tipo: "limpiar"; segmentadores: readonly Segmentador[] };

export function estadoInicial(elegidos: Partial<Record<Segmentador, string[]>> = {}): Estado {
  return {
    elegidos: { periodo: [], curso: [], so: [], pi: [], profesor: [], seccion: [], nivel: [], competencia: [], ...elegidos },
    texto: "",
  };
}

const ORDEN = new Intl.Collator("es", { numeric: true });

/** Un clic elige solo ese valor y otro clic en el único elegido vuelve a todos. Con `suma` (Ctrl o Cmd) agrega o quita uno. */
function elegirValor(actuales: readonly string[], valor: string, suma: boolean): string[] {
  if (suma) return actuales.includes(valor) ? actuales.filter((v) => v !== valor) : [...actuales, valor];
  return actuales.length === 1 && actuales[0] === valor ? [] : [valor];
}

export function transicion(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case "elegir":
      return {
        ...estado,
        elegidos: { ...estado.elegidos, [accion.segmentador]: elegirValor(estado.elegidos[accion.segmentador], accion.valor, accion.suma) },
      };
    case "periodos": {
      const actuales = estado.elegidos.periodo;
      const periodo = accion.marcar
        ? [...actuales, ...accion.periodos.filter((p) => !actuales.includes(p))].sort(ORDEN.compare)
        : actuales.filter((p) => !accion.periodos.includes(p));
      return { ...estado, elegidos: { ...estado.elegidos, periodo } };
    }
    case "cabecera":
      return { ...estado, elegidos: { ...estado.elegidos, periodo: accion.periodo === undefined ? [] : [accion.periodo] } };
    case "texto":
      return { ...estado, texto: accion.texto.trim() };
    case "limpiar":
      return { ...estado, elegidos: { ...estado.elegidos, ...Object.fromEntries(accion.segmentadores.map((c) => [c, []])) } };
  }
}

/** El cuadrito de un año: marcado si todos sus ciclos lo están, mixto si lo están algunos, y vacío si ninguno. */
export function estadoDeAnio(ciclos: readonly string[], elegidos: readonly string[]): "marcado" | "mixto" | "vacio" {
  const n = ciclos.filter((c) => elegidos.includes(c)).length;
  if (n === 0) return "vacio";
  return n === ciclos.length ? "marcado" : "mixto";
}

// --- Filas y sus valores ---

/** Una entrada de competencia de una fila. Una fila sin competencias es una sola entrada «(En blanco)». */
interface Entrada {
  competencia: string;
  nivel: string;
  enBlanco: boolean;
}

export interface Registro {
  fila: FilaDelTablero;
  seccion: SeccionDelTablero;
  /** Los profesores de la sección, o «(En blanco)» si nadie la dicta. */
  profesores: string[];
  entradas: Entrada[];
}

const NIVEL: Record<string, string> = { INICIAL: "Inicial", REFUERZO: "Refuerzo", LOGRADO: "Logrado" };

export function registrosDe(respuesta: RespuestaTablero): Registro[] {
  const registros: Registro[] = [];
  for (const fila of respuesta.filas) {
    const seccion = respuesta.secciones[fila.seccion];
    if (seccion === undefined) continue;
    registros.push({
      fila,
      seccion,
      profesores: seccion.profesores.length === 0 ? [EN_BLANCO] : seccion.profesores,
      entradas:
        fila.competencias.length === 0
          ? [{ competencia: EN_BLANCO, nivel: EN_BLANCO, enBlanco: true }]
          : fila.competencias.map((c) => ({ competencia: c.codigo, nivel: NIVEL[c.estadio] ?? c.estadio, enBlanco: false })),
    });
  }
  return registros;
}

const SIMPLES = ["periodo", "curso", "so", "pi", "profesor", "seccion"] as const;
type Simple = (typeof SIMPLES)[number];

export function claveDeSeccion(s: Pick<SeccionDelTablero, "asignatura" | "numero">): string {
  return `${s.asignatura}|${s.numero}`;
}

function valoresSimples(r: Registro, segmentador: Simple): string[] {
  switch (segmentador) {
    case "periodo":
      return [r.seccion.periodo];
    case "curso":
      return [r.seccion.asignatura];
    case "so":
      return [String(r.fila.so)];
    case "pi":
      return [r.fila.pi];
    case "profesor":
      return r.profesores;
    case "seccion":
      return [claveDeSeccion(r.seccion)];
  }
}

/**
 * Las entradas de competencia de la fila que cumplen la competencia, el texto y el nivel elegidos. La competencia y el nivel se
 * comparan sobre la misma entrada. Con `excluir`, ese segmentador no cuenta (para sus propias opciones).
 */
function entradasQuePasan(r: Registro, estado: Estado, excluir?: Segmentador): Entrada[] {
  const { competencia, nivel } = estado.elegidos;
  const texto = estado.texto.toLocaleLowerCase("es");
  return r.entradas.filter((e) => {
    if (excluir !== "competencia") {
      if (competencia.length > 0 && !competencia.includes(e.competencia)) return false;
      if (texto !== "" && (e.enBlanco || !e.competencia.toLocaleLowerCase("es").includes(texto))) return false;
    }
    if (excluir !== "nivel" && nivel.length > 0 && !nivel.includes(e.nivel)) return false;
    return true;
  });
}

function pasa(r: Registro, estado: Estado, excluir?: Segmentador): boolean {
  for (const s of SIMPLES) {
    const elegidos = estado.elegidos[s];
    if (s !== excluir && elegidos.length > 0 && !valoresSimples(r, s).some((v) => elegidos.includes(v))) return false;
  }
  return entradasQuePasan(r, estado, excluir).length > 0;
}

/** Las filas que pasan todos los segmentadores: las que dibujan los visuales. */
export function visibles(registros: readonly Registro[], estado: Estado): Registro[] {
  return registros.filter((r) => pasa(r, estado));
}

/** Si todas las filas a la vista son de un mismo curso, que rotula la sección solo con su número. */
export function esUnCurso(enVista: readonly Registro[]): boolean {
  return new Set(enVista.map((r) => r.seccion.asignatura)).size <= 1;
}

export interface Opcion {
  clave: string;
  etiqueta: string;
  elegida: boolean;
}

export function etiquetaDeSeccion(clave: string, unCurso: boolean): string {
  const [asignatura, numero] = clave.split("|");
  return unCurso || numero === undefined ? (numero ?? clave) : `${asignatura} · ${numero}`;
}

/**
 * Las opciones de un segmentador, en orden ascendente con «(En blanco)» primero: los valores de las filas que dejan todos los demás
 * segmentadores y, aunque ninguna fila los tenga, los que él mismo tiene elegidos. Las etiquetas salen de las filas que dan sus
 * propias opciones, no de las que dejan todos los segmentadores: elegir una sección no le quita el código del curso a las demás.
 */
export function opciones(registros: readonly Registro[], estado: Estado, segmentador: Segmentador): Opcion[] {
  const candidatos = registros.filter((r) => pasa(r, estado, segmentador));
  const elegidos = estado.elegidos[segmentador];
  // La sección se rotula con solo su número si las opciones (con lo elegido) son de un solo curso.
  const asignaturas = new Set(candidatos.map((r) => r.seccion.asignatura));
  if (segmentador === "seccion") for (const clave of elegidos) asignaturas.add(clave.split("|")[0]);
  const unCurso = asignaturas.size <= 1;
  const etiquetar = (clave: string, registro?: Registro): string => {
    switch (segmentador) {
      case "curso":
        return registro?.seccion.asignatura_nombre || clave;
      case "seccion":
        return etiquetaDeSeccion(clave, unCurso);
      default:
        return clave;
    }
  };
  const valores = new Map<string, string>();
  for (const r of candidatos) {
    if (segmentador === "competencia" || segmentador === "nivel") {
      for (const e of entradasQuePasan(r, estado, segmentador)) {
        const clave = segmentador === "competencia" ? e.competencia : e.nivel;
        valores.set(clave, clave);
      }
    } else {
      for (const clave of valoresSimples(r, segmentador)) if (!valores.has(clave)) valores.set(clave, etiquetar(clave, r));
    }
  }
  // Lo elegido que ninguna fila filtrada trae se rotula con una fila de cualquier periodo que lo tenga, y solo si no, con su clave.
  for (const clave of elegidos) {
    if (valores.has(clave)) continue;
    const registro =
      segmentador === "competencia" || segmentador === "nivel"
        ? undefined
        : registros.find((r) => valoresSimples(r, segmentador).includes(clave));
    valores.set(clave, etiquetar(clave, registro));
  }
  return [...valores]
    .sort(([ca, ea], [cb, eb]) => (ca === EN_BLANCO ? -1 : cb === EN_BLANCO ? 1 : ORDEN.compare(ea, eb)))
    .map(([clave, etiqueta]) => ({ clave, etiqueta, elegida: elegidos.includes(clave) }));
}
