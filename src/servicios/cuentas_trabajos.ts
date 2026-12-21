// Spec 027, FR-334 y FR-335. Las cuentas de P14, sin React, sin fetch y sin leer ningún archivo: de la lista de evaluados, la plantilla
// del curso y la asignación (qué archivo es de qué pieza y de qué códigos) salen los ligados, los trabajos, la cuenta de cada pieza,
// si está completa, quién falta y los avisos de coherencia. La regla de «completa» es la que repite el servidor (AD-459), y el
// módulo no guarda nada: la asignación vive solo en la memoria de la pestaña.
import type { CuentaDePieza, CuerpoDeRevision, EvaluadoDeTrabajos, PiezaDePlantilla } from "./tipos";

/** Lo mínimo que estas cuentas necesitan de un archivo: ni su nombre original ni sus bytes. */
export interface Asignacion {
  id: string;
  /** Extensión en minúsculas y sin punto. */
  extension: string;
  /** SHA-256 en hexadecimal. Ordena los archivos que comparten nombre dentro del paquete (AD-462). */
  huella: string;
  /** El `orden` de la pieza de la plantilla a la que pertenece el archivo. */
  orden: number;
  codigos: readonly string[];
}

export interface Cuentas {
  evaluados: number;
  /** Evaluados con al menos un archivo en cualquier pieza. */
  ligados: number;
  /** Conjuntos distintos de códigos entre los archivos asignados, sin pasar de `ligados`. */
  trabajos: number;
  /** Una cuenta por cada pieza de la plantilla, también las que están en cero. */
  piezas: CuentaDePieza[];
  /** Los evaluados sin archivo, en el orden de la ruta 32. */
  sinTrabajo: string[];
  /** Las piezas obligatorias que no cubren a todos los evaluados, con cuántos faltan. */
  piezasQueFaltan: { orden: number; rotulo: string; faltan: number }[];
  /** Cada pieza obligatoria cubre a todos los evaluados (AD-459). */
  completa: boolean;
  /** Evaluados con nivel solo en algunos PI (AD-456). */
  conNivelParcial: number;
}

/** Solo los códigos de evaluados, sin repetir y en el orden de la ruta 32: una casilla desmarcada o un código que ya no existe no cuenta. */
function codigosDeEvaluados(archivo: Asignacion, ordenDe: ReadonlyMap<string, number>): string[] {
  return [...new Set(archivo.codigos)].filter((c) => ordenDe.has(c)).sort((a, b) => ordenDe.get(a)! - ordenDe.get(b)!);
}

/** La clave de un trabajo: sus códigos ordenados, para que el mismo conjunto marcado en otro orden sea el mismo trabajo. */
export const claveDeCodigos = (codigos: readonly string[]) => [...codigos].sort(comparar).join(",");

function comparar(a: string, b: string): number {
  return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
}

export function calcularCuentas(evaluados: readonly EvaluadoDeTrabajos[], piezas: readonly PiezaDePlantilla[], archivos: readonly Asignacion[]): Cuentas {
  const ordenDe = new Map(evaluados.map((e, i) => [e.codigo, i]));
  const ligados = new Set<string>();
  const trabajos = new Set<string>();
  const porPieza = new Map<number, Set<string>>(piezas.map((p) => [p.orden, new Set<string>()]));
  for (const a of archivos) {
    const codigos = codigosDeEvaluados(a, ordenDe);
    if (codigos.length === 0) continue;
    trabajos.add(claveDeCodigos(codigos));
    for (const c of codigos) {
      ligados.add(c);
      porPieza.get(a.orden)?.add(c);
    }
  }
  const total = evaluados.length;
  const cuentas: CuentaDePieza[] = piezas.map((p) => ({ orden: p.orden, cuenta: porPieza.get(p.orden)!.size }));
  const piezasQueFaltan = piezas.flatMap((p) => {
    const cuenta = porPieza.get(p.orden)!.size;
    return p.obligatoria && cuenta < total ? [{ orden: p.orden, rotulo: p.rotulo, faltan: total - cuenta }] : [];
  });
  return {
    evaluados: total,
    ligados: ligados.size,
    trabajos: Math.min(trabajos.size, ligados.size),
    piezas: cuentas,
    sinTrabajo: evaluados.filter((e) => !ligados.has(e.codigo)).map((e) => e.codigo),
    piezasQueFaltan,
    completa: piezasQueFaltan.length === 0 && ligados.size === total,
    conNivelParcial: evaluados.filter((e) => e.niveles.some((n) => n === null) && e.niveles.some((n) => n !== null)).length,
  };
}

/** El cuerpo de la ruta 33: solo enteros, ningún código, nombre ni huella (AD-459). */
export function cuerpoDeLaRevision(cargaId: number, plantillaId: number, c: Cuentas): CuerpoDeRevision {
  return { carga_id: cargaId, plantilla_id: plantillaId, ligados: c.ligados, trabajos: c.trabajos, piezas: c.piezas };
}

// --- Los textos de la cuenta (R27-010 a R27-012) ---------------------------------------------------------------------------------

export const TEXTO_COMPLETO = "Completo";
export const TEXTO_INCOMPLETO = "Incompleto";
export const TEXTO_TODAS_LAS_PIEZAS = "Están todas las piezas obligatorias de todos los evaluados.";

const evaluadosDe = (n: number) => (n === 1 ? "1 evaluado" : `${n} evaluados`);

/** R27-010, sin dos puntos: «10 de 11 evaluados con su trabajo». */
export const textoDeLaCuenta = (c: Pick<Cuentas, "ligados" | "evaluados">) => `${c.ligados} de ${c.evaluados} evaluados con su trabajo`;

/** R27-011. Sin evaluados sin archivo no hay texto. */
export function textoDeQuienFalta(sinTrabajo: readonly string[]): string | null {
  if (sinTrabajo.length === 0) return null;
  return sinTrabajo.length === 1
    ? `Falta el trabajo de 1 evaluado, ${sinTrabajo[0]}.`
    : `Falta el trabajo de ${sinTrabajo.length} evaluados, ${sinTrabajo.join(", ")}.`;
}

/** R27-012. Las frases que acompañan al estado: la de «Completo» o una por cada pieza obligatoria sin cubrir. */
export function frasesDelEstado(c: Pick<Cuentas, "completa" | "piezasQueFaltan">): string[] {
  return c.completa ? [TEXTO_TODAS_LAS_PIEZAS] : c.piezasQueFaltan.map((p) => `Falta la pieza ${p.rotulo} de ${evaluadosDe(p.faltan)}.`);
}

/** R27-024. Null cuando todos los evaluados tienen nivel en todos sus PI o en ninguno. */
export function textoDeNivelParcial(n: number): string | null {
  if (n === 0) return null;
  return n === 1
    ? "1 evaluado tiene nivel solo en algunos PI. El índice deja vacío el nivel que no tiene."
    : `${n} evaluados tienen nivel solo en algunos PI. El índice deja vacío el nivel que no tienen.`;
}

// --- Los grupos (AD-462) ---------------------------------------------------------------------------------------------------------

/**
 * Los grupos de la asignación, numerados por el menor código de sus integrantes (G1 para el menor), sin importar el orden en que se
 * marcaron ni en qué pieza están. Un grupo es el conjunto de dos o más códigos de un archivo, y el mismo conjunto en otra pieza es el
 * mismo grupo. Con el mismo menor código, el conjunto más chico va primero y, a igual tamaño, el de códigos menores.
 */
export function numerarGrupos(archivos: readonly Asignacion[], evaluados: readonly EvaluadoDeTrabajos[]): Map<string, number> {
  const ordenDe = new Map(evaluados.map((e, i) => [e.codigo, i]));
  const conjuntos = new Map<string, string[]>();
  for (const a of archivos) {
    const codigos = codigosDeEvaluados(a, ordenDe);
    if (codigos.length >= 2) conjuntos.set(claveDeCodigos(codigos), codigos);
  }
  const ordenados = [...conjuntos].sort(([, x], [, y]) => comparar(minimo(x), minimo(y)) || x.length - y.length || compararListas(x, y));
  return new Map(ordenados.map(([clave], i) => [clave, i + 1]));
}

/** El desempate de dos conjuntos del mismo menor código y tamaño: sus códigos ordenados, de uno en uno. */
function compararListas(x: readonly string[], y: readonly string[]): number {
  const a = [...x].sort(comparar);
  const b = [...y].sort(comparar);
  for (let i = 0; i < a.length; i++) {
    const c = comparar(a[i], b[i]);
    if (c !== 0) return c;
  }
  return 0;
}

function minimo(codigos: readonly string[]): string {
  return [...codigos].sort(comparar)[0];
}

// --- Los avisos de coherencia (R27-013) ------------------------------------------------------------------------------------------

export interface Aviso {
  /** El archivo en cuya tarjeta se escribe el aviso. */
  archivoId: string;
  texto: string;
}

/** Dos conjuntos que comparten algún código y ninguno contiene al otro. */
function seCruzan(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  const comunes = [...a].filter((c) => b.has(c)).length;
  return comunes > 0 && comunes < a.size && comunes < b.size;
}

/**
 * Los avisos de coherencia de la asignación. Ayudan y nunca impiden descargar ni guardar. Cada aviso sale una sola vez, en la tarjeta del
 * primer archivo al que le toca: el código repetido en el primer archivo de la pieza que lo trae, y los integrantes que no coinciden en la
 * pieza que va después, que es la que se corrige.
 */
export function avisosDeCoherencia(evaluados: readonly EvaluadoDeTrabajos[], piezas: readonly PiezaDePlantilla[], archivos: readonly Asignacion[]): Aviso[] {
  const ordenDe = new Map(evaluados.map((e, i) => [e.codigo, i]));
  const pieza = new Map(piezas.map((p) => [p.orden, p]));
  const avisos: Aviso[] = [];
  const dichos = new Set<string>();
  const decir = (archivoId: string, texto: string) => {
    if (dichos.has(texto)) return;
    dichos.add(texto);
    avisos.push({ archivoId, texto });
  };
  const propios = archivos.flatMap((a) => {
    const p = pieza.get(a.orden);
    return p ? [{ a, p, codigos: codigosDeEvaluados(a, ordenDe) }] : [];
  });
  for (const { a, p, codigos } of propios) {
    if (p.modo === "ALUMNO" && codigos.length > 1) decir(a.id, `La pieza ${p.rotulo} va por alumno y este archivo tiene ${codigos.length} alumnos.`);
    if (!p.tipos.includes(a.extension)) decir(a.id, `El curso no pide archivos .${a.extension} en la pieza ${p.rotulo}.`);
  }
  for (const { a, p, codigos } of propios) {
    for (const c of codigos) {
      const repetidos = propios.filter((o) => o.p.orden === p.orden && o.codigos.includes(c));
      if (repetidos.length > 1 && repetidos[0].a.id === a.id) decir(a.id, `${c} está en dos archivos de la pieza ${p.rotulo}.`);
    }
  }
  const grupos = propios.filter((x) => x.codigos.length >= 2).sort((x, y) => x.p.orden - y.p.orden);
  for (const [i, tarde] of grupos.entries()) {
    const conjunto = new Set(tarde.codigos);
    const cruza = grupos.slice(0, i).some((antes) => antes.p.orden !== tarde.p.orden && seCruzan(new Set(antes.codigos), conjunto));
    if (cruza) decir(tarde.a.id, `Los integrantes no coinciden con los del mismo grupo en la pieza ${tarde.p.rotulo}.`);
  }
  return avisos;
}
