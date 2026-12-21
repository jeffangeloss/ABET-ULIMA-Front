// Spec 025, T642. Los pasos del R-17 de cada sección y del R-18 de cada curso, su orden, los textos de P13 (tabla «Textos de P13» de
// plan.md, R25-001 a R25-053) y el conteo del menú. Puro: sin React ni fetch. Quien pide las rutas 4, 8, 13, 14, 17 y 29 es
// src/servicios/pendientes.ts, y aquí solo se decide con sus respuestas (contrato, sección 24.4).
import { analisisDelCursoCompleto, conCambiosSinDeclarar, loQueFaltaDeLaCarga } from "./lo_completo";
import { MSG_SIN_DECLARAR, MSG_SIN_DECLARAR_R18, TOPE_DE_CARACTERES, topeDe } from "./mejora";
import type { R18DelCurso } from "./r18";
import type { Avance, Etapa, IndicadoresCarga, Mejora, Seccion, Usuario } from "./tipos";

export type NumeroDePaso = 1 | 2 | 3 | 4;

/** R25-041. Las marcas escritas del Camino. El paso 4 de un documento declarado no lleva marca (R25-042). */
export type Marca = "Hecho" | "Ahora" | "Corregir" | "Pendiente";

// --- Textos fijos ---------------------------------------------------------------------------------------------------------------

/** R25-001. */
export const MI_SIGUIENTE_PASO = "Mi siguiente paso";
/** R25-002 y R25-003. */
export const SOMBRERO_PROFESOR = "Profesor";
export const SOMBRERO_CURSO = "Coordinación del curso";
/** R25-004 y R25-053 (entrega 2). El sombrero y el chip de la tarjeta de la coordinación de la carrera. */
export const SOMBRERO_CARRERA = "Coordinación de la carrera";
export const VER_Y_DESCARGAR = "Ver y descargar";
/** R25-051 (entrega 2, D-122). La razón del paso 4 de un documento declarado que la cuenta no descargó. */
export const DECLARADO_FALTA_DESCARGARLO = "Declarado. Falta descargarlo.";
/** R25-005. */
export const AHORA = "Ahora";
/** R25-026. */
export const DESPUES_LE_TOCA = "Después le toca";
/** R25-027. */
export const NADA_POR_AHORA = "Por ahora no le toca nada.";
/** R25-036. */
export const VER_TODAS = "Ver todas mis secciones";
/** R25-042. */
export const PUEDE_DESCARGARLO = "Puede descargarlo";
/** R25-060. El paso 4 de una carga que supera la plantilla: no hay R-17 que descargar. */
export const NO_DISPONIBLE = "No disponible";
/** R25-039. */
export const PASOS_R17 = ["Subir el export", "Escribir el análisis", "Declarar el R-17", "Descargar el R-17"] as const;
/** R25-040. */
export const PASOS_R18 = ["Reunir los R-17", "Escribir el análisis del curso", "Declarar el R-18", "Descargar el R-18"] as const;
/** R25-046 y R25-047. */
export const ANTES_DE_DECLARAR_R17 = "Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.";
export const ANTES_DE_DECLARAR_R18 = "Al declarar, el R-18 queda listo para descargar. Si después cambia un texto, declare de nuevo.";
/** R25-048, sin otro pendiente. */
export const VOLVER_A_DESCARGAR = "Puede volver a descargarlo desde Mis secciones.";
/** R25-050. */
export const IR_A_MI_SIGUIENTE_PASO = "Ir a Mi siguiente paso";
/** R25-024, el aviso de siempre de P12 (spec 022). */
export const MSG_DESACTUALIZADO = "El análisis del curso quedó desactualizado. Revise los textos y declárelo de nuevo.";

/** R25-048. */
export const avisoTrasDeclararR17 = (numero: string) => `Declaró el R-17 de la sección ${numero}. Ya puede descargarlo.`;
/** R25-049. */
export const avisoTrasDeclararR18 = (curso: string) => `Declaró el R-18 del curso ${curso}. Ya puede descargarlo.`;
/** R25-032. */
export const verQueFalta = (curso: string) => `Ir a ${curso} para ver qué falta`;
/** R25-054 (enmienda del 2026-12-18, FR-346). El botón de P13 al R-18 de un curso sin otro control en pantalla. */
export const verElR18 = (curso: string) => `Ver el R-18 del curso ${curso}`;
/** R25-037. */
export const sinSeccionesEnElPeriodo = (periodo: string) => `No tiene secciones asignadas en el periodo ${periodo}.`;

/** R25-038. El nombre accesible de la entrada del menú, con el conteo o sin él. */
export function nombreDelMenu(pendientes: number): string {
  if (pendientes <= 0) return MI_SIGUIENTE_PASO;
  return `${MI_SIGUIENTE_PASO}, ${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}`;
}

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

// --- Los documentos -------------------------------------------------------------------------------------------------------------

/** Lo que P13 sabe de la carga publicada de una sección con las rutas 13 y 14. */
export interface AnalisisDeLaCarga {
  datos: IndicadoresCarga;
  mejora: Mejora;
}

/** El R-17 de una sección donde la cuenta sube, en su paso. */
export interface DocumentoR17 {
  tipo: "R17";
  seccion: Seccion;
  paso: NumeroDePaso;
  /** Paso 1 con la última carga rechazada (R25-010). */
  corregir: boolean;
  /** Un borrador distinto de una declaración anterior (FR-280, R25-021). */
  cambios: boolean;
  /** Paso 2, cuántos PI con registro faltan de cuántos (R25-019). */
  faltan: number;
  total: number;
  /** Paso 4 de una carga con más PI que la plantilla, que no ofrece descarga (AD-434). */
  superaPlantilla: boolean;
  /**
   * Entrega 2 (FR-305). Paso 4: lo que dice `r17.descargado` de la ruta 4, o undefined sin la clave (AD-492) y en la carga que supera la
   * plantilla, que no tiene R-17 para descargar. Falso es el paso 4 pendiente, y verdadero es «Hecho».
   */
  descargado?: boolean;
  /** Entrega 2 (FR-351). Lo que dice `r17.declarada`, o undefined sin la clave. */
  declarada?: boolean;
}

/** El R-18 de un curso de `coordina_en_periodo_vigente`, en su paso. */
export interface DocumentoR18 {
  tipo: "R18";
  curso: R18DelCurso;
  paso: NumeroDePaso;
  /** El borrador del curso difiere de su declaración vigente (`conCambiosSinDeclarar` de P12). */
  cambios: boolean;
  /** Entrega 2 (FR-305). Paso 4: lo que dice `descargado` de la ruta 29, o undefined sin la clave (AD-492). */
  descargado?: boolean;
  /** Entrega 2 (US-340). El R-18 de un curso de la carrera que la cuenta no coordina: se ve y se descarga, y nunca es una orden. */
  carrera?: boolean;
}

export type Documento = DocumentoR17 | DocumentoR18;

/** FR-278. Las secciones de la ruta 4 con pasos: donde la cuenta sube, o todas si la ruta no trae el campo y la cuenta es PROFESOR. */
export function subeEn(s: Seccion, usuario: Pick<Usuario, "rol">): boolean {
  return s.puede_subir ?? usuario.rol === "PROFESOR";
}

/**
 * FR-351. Una carga con más PI que la plantilla, declarada y sin cambios sin declarar: un paso 4 sin descarga. Solo la reconoce la
 * ruta 4 con `r17.declarada`, y sin esa clave sigue la regla de AD-434.
 */
export function superaDeclarada(s: Seccion): boolean {
  return s.r17?.motivo === "SUPERA_PLANTILLA" && s.r17.declarada === true && s.cambios_sin_declarar !== true;
}

/** FR-278 y FR-351. Una sección publicada pide las rutas 13 y 14 si la ruta 4 no dice que su R-17 está listo sin cambios. */
export function necesitaAnalisis(s: Seccion): boolean {
  if (!s.tiene_plan || s.estado !== "PUBLICADA" || s.carga_id === null) return false;
  if (superaDeclarada(s)) return false;
  const r17 = s.r17 ?? undefined;
  return r17 === undefined || !r17.listo || s.cambios_sin_declarar === true;
}

/** El paso 4 de una sección con lo que dice la ruta 4 de su descarga. La carga que supera la plantilla no tiene R-17 para descargar. */
function elPaso4(s: Seccion): Pick<DocumentoR17, "paso" | "superaPlantilla" | "descargado" | "declarada"> {
  const supera = s.r17?.motivo === "SUPERA_PLANTILLA";
  return { paso: 4, superaPlantilla: supera, descargado: supera ? undefined : s.r17?.descargado, declarada: s.r17?.declarada };
}

/**
 * FR-278. El paso del R-17 de una sección, o null si no tiene pasos (sin plan) o si su paso pide las rutas 13 y 14 y no llegaron.
 * SUPERA_PLANTILLA se trata como DECLARACION_PENDIENTE y, declarada sin cambios, es el paso 4 sin descarga (AD-434).
 */
export function pasoDeLaSeccion(s: Seccion, rechazada: boolean, analisis?: AnalisisDeLaCarga): DocumentoR17 | null {
  if (!s.tiene_plan) return null;
  const base: DocumentoR17 = { tipo: "R17", seccion: s, paso: 1, corregir: false, cambios: false, faltan: 0, total: 0, superaPlantilla: false };
  if (s.estado !== "PUBLICADA" || s.carga_id === null) return { ...base, corregir: rechazada };
  if (!necesitaAnalisis(s)) return { ...base, ...elPaso4(s) };
  if (analisis === undefined) return null;
  const { datos, mejora } = analisis;
  const cambios = mejora.declaracion !== null && (s.cambios_sin_declarar ?? mejora.borrador_pendiente) === true;
  if (mejora.declaracion !== null && !cambios && s.r17?.motivo !== "DECLARACION_PENDIENTE") {
    return { ...base, ...elPaso4(s) };
  }
  const { faltan, total } = loQueFaltaDeLaCarga(datos, mejora, topeDe(mejora));
  return { ...base, paso: faltan > 0 ? 2 : 3, cambios, faltan, total };
}

/** FR-279. El paso del R-18 de un curso con su ruta 29. Sin todos los R-17 listos, o con un bloqueo, es el paso 1. */
export function pasoDelCurso(curso: R18DelCurso): DocumentoR18 {
  const cambios = conCambiosSinDeclarar(curso.borrador, curso.declaracion);
  const doc = (paso: NumeroDePaso): DocumentoR18 => ({ tipo: "R18", curso, paso, cambios });
  if (!curso.listo || curso.bloqueo !== null) return doc(1);
  if (curso.declaracion !== null && !cambios && !curso.desactualizada) return { ...doc(4), descargado: curso.descargado };
  return doc(analisisDelCursoCompleto(curso, curso.tope_por_campo ?? TOPE_DE_CARACTERES) ? 3 : 2);
}

/**
 * Un pendiente es un documento con un paso 1, 2 o 3 que la cuenta puede hacer ahora. El paso 1 del R-18 nunca lo es (AD-428). Desde la
 * entrega 2 también lo es el paso 4 declarado que la cuenta no descargó (FR-305), salvo la carga que supera la plantilla (FR-351). Sin
 * `descargado`, el paso 4 no lo es (AD-492).
 */
export function esPendiente(d: Documento): boolean {
  if (d.paso === 4) return d.descargado === false && !(d.tipo === "R17" && d.superaPlantilla);
  return d.tipo === "R17" || d.paso !== 1;
}

/**
 * FR-280. Los pendientes en el orden de la V7: las secciones con cambios sin declarar, las demás secciones en el orden de la ruta 4,
 * los R-18 con cambios sin declarar o desactualizados y los demás R-18 en el orden de `coordina_en_periodo_vigente`. Entrega 2
 * (FR-305): después de todos ellos, el paso 4 sin descargar del R-17, el del R-18 propio y, al final, el R-18 de la carrera.
 */
export function ordenar(documentos: readonly Documento[]): Documento[] {
  const pendientes = documentos.filter(esPendiente);
  const grupo = (d: Documento) => {
    if (d.paso === 4) return d.tipo === "R17" ? 4 : d.carrera ? 6 : 5;
    if (d.tipo === "R17") return d.cambios ? 0 : 1;
    return d.cambios || d.curso.desactualizada ? 2 : 3;
  };
  return pendientes.map((d, i) => ({ d, i })).sort((a, b) => grupo(a.d) - grupo(b.d) || a.i - b.i).map(({ d }) => d);
}

/**
 * FR-289, FR-290 y AD-488. Cuántos documentos tienen un paso 1, 2 o 3, o el paso 4 propio sin descargar, sin las rutas 13 y 14, o null
 * si la ruta 4 no trae `r17` (FR-278). No suma la carga que supera la plantilla ni los R-18 de la carrera, que `cursos` no trae.
 */
export function conteoDePendientes(secciones: readonly Seccion[], usuario: Pick<Usuario, "rol">, cursos: readonly R18DelCurso[]): number | null {
  let n = 0;
  for (const s of secciones) {
    if (!subeEn(s, usuario) || !s.tiene_plan) continue;
    if (s.estado !== "PUBLICADA" || s.carga_id === null) n += 1;
    else if (s.r17 === undefined || s.r17 === null) return null;
    else if (necesitaAnalisis(s)) n += 1;
    else if (s.r17.listo && s.r17.descargado === false) n += 1;
  }
  for (const c of cursos) if (esPendiente(pasoDelCurso(c))) n += 1;
  return n;
}

// --- Los textos de cada documento ------------------------------------------------------------------------------------------------

/** AD-422. Los números de sección que se repiten entre las secciones de la cuenta. */
export function numerosRepetidos(secciones: readonly Seccion[]): ReadonlySet<string> {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const s of secciones) (vistos.has(s.numero) ? repetidos : vistos).add(s.numero);
  return repetidos;
}

/** «901» o, con otra sección del mismo número, «901 del curso 999002» (R25-008). */
export function nombreDeLaSeccion(s: Seccion, repetidos: ReadonlySet<string> = new Set()): string {
  return repetidos.has(s.numero) ? `${s.numero} del curso ${s.asignatura.codigo}` : s.numero;
}

/** El sombrero del papel con que se hace el paso (R25-002 y R25-003). */
export const sombreroDe = (d: Documento) => (d.tipo === "R17" ? SOMBRERO_PROFESOR : d.carrera ? SOMBRERO_CARRERA : SOMBRERO_CURSO);

/** R25-006 a R25-008. «R-17 de la sección 901 · Paso 1 de 4». */
export function lineaDelDocumento(d: Documento, repetidos?: ReadonlySet<string>): string {
  const doc = d.tipo === "R17" ? `R-17 de la sección ${nombreDeLaSeccion(d.seccion, repetidos)}` : `R-18 del curso ${d.curso.asignatura}`;
  return `${doc} · Paso ${d.paso} de 4`;
}

/** R25-009 a R25-014. El título de la tarea, que también da el botón. */
export function tituloDelPaso(d: Documento, repetidos?: ReadonlySet<string>): string {
  if (d.tipo === "R18") {
    const curso = d.curso.asignatura;
    if (d.paso === 2) return `Escribir el análisis del curso ${curso}`;
    if (d.paso === 3) return `Declarar el R-18 del curso ${curso}`;
    return `Descargar el R-18 del curso ${curso}`;
  }
  const n = nombreDeLaSeccion(d.seccion, repetidos);
  if (d.paso === 1) return d.corregir ? `Subir el export corregido de la sección ${n}` : `Subir el export de la sección ${n}`;
  if (d.paso === 2) return `Escribir el análisis de la sección ${n}`;
  if (d.paso === 3) return `Declarar el R-17 de la sección ${n}`;
  return `Descargar el R-17 de la sección ${n}`;
}

/** FR-284 y FR-350. Ninguno para el primer control del verbo, «también» para el segundo y «además» desde el tercero. */
export const adverbioDe = (n: number): "también" | "además" | null => (n <= 0 ? null : n === 1 ? "también" : "además");

/** FR-350. El adverbio de la posición `n` después del verbo, con «Ir a» y su infinitivo como una sola unidad: «Ir a subir además el export». */
export function conAdverbio(texto: string, n: number): string {
  const adverbio = adverbioDe(n);
  return adverbio === null ? texto : texto.replace(/^(Ir a \S+|\S+) /, `$1 ${adverbio} `);
}

/** R25-015, R25-016 y R25-059. «Ir a» y el título en minúscula y, con `adverbio`, «también» o «además» después del verbo (true es «también»). */
export function rotuloDeIr(titulo: string, adverbio: boolean | "también" | "además" = false): string {
  const ir = `Ir a ${minuscula(titulo)}`;
  if (adverbio === false) return ir;
  return conAdverbio(ir, adverbio === "además" ? 2 : 1);
}

/** FR-284. La descarga que sigue a otra en la misma pantalla dice «Descargar también…». */
export const descargaConTambien = (texto: string, tambien: boolean) => (tambien ? texto.replace(/^Descargar /, "Descargar también ") : texto);

/** R25-055 (FR-284). El segundo botón al R-18 de P13 suma «también» después del verbo, escrito entero como R25-054. */
export const verTambienElR18 = (curso: string) => `Ver también el R-18 del curso ${curso}`;

/** Las cuatro primeras palabras de un botón, las que FR-284 no deja repetir. */
export const inicioDe = (texto: string) => texto.split(" ").slice(0, 4).join(" ");

/**
 * FR-284 y FR-350. Los botones de la tarjeta y de «Después le toca»: el que empezaría con las mismas cuatro palabras que uno anterior
 * suma «también» después del verbo, como la V7 (`v7_siguiente_paso.html:1218-1224`), y el tercero «además». El paso 4 de la tarjeta
 * descarga en ese clic y dice el título tal cual, sin «Ir a»; el de «Después le toca» abre la pantalla de la descarga (R25-058).
 */
export function botonesDe(pendientes: readonly Documento[], repetidos?: ReadonlySet<string>): string[] {
  const base = pendientes.map((d, i) => {
    const titulo = tituloDelPaso(d, repetidos);
    return i === 0 && d.paso === 4 ? titulo : rotuloDeIr(titulo);
  });
  return base.map((b, i) => conAdverbio(b, base.slice(0, i).filter((x) => inicioDe(x) === inicioDe(b)).length));
}

/** R25-017 a R25-025 (R25-022 con J-207). La razón de la tarjeta, sin negrita ni el rótulo «Por qué toca ahora.» (AD-424). */
export function razonDelPaso(d: Documento, coordina: readonly string[] = []): string {
  if (d.paso === 4 && d.descargado === false) return DECLARADO_FALTA_DESCARGARLO;
  if (d.tipo === "R18") {
    if (d.paso === 2) {
      const { total, secciones } = d.curso;
      return total === 1
        ? `La sección ${secciones[0].numero} tiene su R-17 listo. Ya puede escribir el análisis del curso.`
        : `Las ${total} secciones tienen su R-17 listo. Ya puede escribir el análisis del curso.`;
    }
    if (d.cambios) return MSG_SIN_DECLARAR_R18;
    if (d.curso.desactualizada) return MSG_DESACTUALIZADO;
    return "El análisis del curso está escrito. Falta declararlo.";
  }
  if (d.paso === 1) {
    return d.corregir
      ? "La última carga se rechazó y no se publicó. Sin un export corregido no hay resultados que analizar."
      : "Sin el export de Blackboard no hay resultados que analizar.";
  }
  if (d.paso === 2) return `El export ya está publicado. Falta escribir el análisis de ${d.faltan} de ${d.total} PI.`;
  if (d.cambios) return MSG_SIN_DECLARAR;
  const curso = d.seccion.asignatura.codigo;
  return coordina.includes(curso)
    ? `El análisis está escrito. Al declararlo, la sección queda lista para descargar y suma al R-18 del curso ${curso}.`
    : "El análisis está escrito. Al declararlo, la sección queda lista para descargar.";
}

/** R25-044 y R25-045. La línea del paso bajo el título de P3, P4 y P12, con el nombre del paso en minúscula. */
export function lineaDelPaso(tipo: "R17" | "R18", documento: string, paso: NumeroDePaso): string {
  const nombre = (tipo === "R17" ? PASOS_R17 : PASOS_R18)[paso - 1];
  const doc = tipo === "R17" ? `R-17 de la sección ${documento}` : `R-18 del curso ${documento}`;
  return `${doc} · Paso ${paso} de 4, ${minuscula(nombre)}`;
}

/**
 * R25-043. Lo que oye el lector en cada paso del Camino. El paso 4 declarado dice «Puede descargarlo» en lugar de la marca.
 * Spec 025, FR-351 y R25-060: con `sinDescarga` (la carga supera la plantilla) dice «No disponible», porque ese R-17 no se genera.
 */
export function lecturaDelPaso(i: number, marca: Marca | null, nombre: string, sinDescarga = false): string {
  return `Paso ${i} de 4, ${(marca ?? (sinDescarga ? NO_DISPONIBLE : PUEDE_DESCARGARLO)).toLowerCase()}. ${nombre}`;
}

/**
 * FR-293 y FR-297. Las marcas de los cuatro pasos. Los anteriores al actual están hechos y los siguientes pendientes. El actual dice
 * «Corregir» con la carga rechazada, «Ahora» si es el de `conAhora` y «Pendiente» si no. El paso 4 de un documento declarado lleva
 * null, que se dibuja «Puede descargarlo» sin marca (AD-418). Con `descargado` (entrega 2, FR-305), el paso 4 es «Hecho» si la cuenta
 * descargó el documento, y «Ahora» o «Pendiente» como cualquier otro si no.
 */
export function marcasDelCamino(paso: NumeroDePaso, conAhora: boolean, corregir = false, descargado?: boolean): (Marca | null)[] {
  if (paso === 4) {
    if (descargado === undefined) return ["Hecho", "Hecho", "Hecho", null];
    return ["Hecho", "Hecho", "Hecho", descargado ? "Hecho" : conAhora ? "Ahora" : "Pendiente"];
  }
  return [1, 2, 3, 4].map((i) => {
    if (i < paso) return "Hecho";
    if (i > paso) return "Pendiente";
    if (corregir) return "Corregir";
    return conAhora ? "Ahora" : "Pendiente";
  });
}

// --- La espera y el fin ----------------------------------------------------------------------------------------------------------

/** Una oración de la espera y, si el documento es un R-18, el curso de su botón «Ir a {curso} para ver qué falta». */
export interface FraseDeEspera {
  texto: string;
  curso: string | null;
}

const VERBO: Partial<Record<Etapa, [uno: string, varios: string]>> = {
  SIN_CARGA: ["sube", "suben"],
  CON_RECHAZO: ["corrige", "corrigen"],
  PUBLICADA: ["termina", "terminan"],
};

const enLista = (numeros: readonly string[]) =>
  numeros.length === 1 ? numeros[0] : `${numeros.slice(0, -1).join(", ")} y ${numeros[numeros.length - 1]}`;

/** La etapa de la ruta 17 de una sección del curso o, sin ella, la que dice el motivo de la ruta 29. */
function etapaDe(curso: R18DelCurso, numero: string, motivo: string | null, avance?: Avance): Etapa {
  const fila = avance?.secciones.find((s) => s.asignatura.codigo === curso.asignatura && s.numero === numero);
  if (fila) return fila.etapa;
  return motivo === "SIN_CARGA_PUBLICADA" ? "SIN_CARGA" : "PUBLICADA";
}

/** «2 de 4 secciones con R-17 listo.» Con un total de 1, «0 de 1 sección con R-17 listo.» (J-206). La usan P7, P12 y la espera de P13. */
export function conteoR17(listas: number, total: number): string {
  return `${listas} de ${total} ${total === 1 ? "sección" : "secciones"} con R-17 listo.`;
}

/** R25-028 a R25-030. Lo que espera un R-18 en el paso 1, por la etapa de cada sección que falta, sin nombrar a nadie. */
export function esperaDelCurso(curso: R18DelCurso, avance?: Avance): string | null {
  const faltan = curso.secciones.filter((s) => !s.listo);
  if (faltan.length === 0) return null;
  const etapas = faltan.map((s) => etapaDe(curso, s.numero, s.motivo, avance));
  const listas = conteoR17(curso.total - curso.faltan, curso.total);
  const comun = etapas.every((e) => e === etapas[0]) ? etapas[0] : "PUBLICADA";
  const numeros = enLista(faltan.map((s) => s.numero));
  if (faltan.length === 1) {
    const quien = comun === "SIN_PROFESOR" ? "que todavía no tiene profesor asignado" : `que ${VERBO[comun]?.[0] ?? "termina"} su profesor`;
    return `El R-18 de ${curso.asignatura} espera el R-17 de la sección ${numeros}, ${quien}. ${listas}`;
  }
  const quienes = comun === "SIN_PROFESOR" ? "que todavía no tienen profesor asignado" : `que ${VERBO[comun]?.[1] ?? "terminan"} sus profesores`;
  return `El R-18 de ${curso.asignatura} espera los R-17 de las secciones ${numeros}, ${quienes}. ${listas}`;
}

/** R25-031. */
export const esperaDelPlan = (s: Seccion, repetidos?: ReadonlySet<string>) =>
  `La sección ${nombreDeLaSeccion(s, repetidos)} espera el plan de medición, que registra la Coordinación de la carrera.`;

/** R25-033 y R25-034. El título y el párrafo del fin, que nunca dicen «Todo listo» ni «No le falta nada» (AD-418). */
export function textosDelFin(declaradas: number): { titulo: string; parrafo: string } {
  return declaradas === 1
    ? { titulo: "Ya declaró el R-17 de su sección.", parrafo: "Puede descargarlo aquí o en Mis secciones." }
    : { titulo: `Ya declaró el R-17 de sus ${declaradas} secciones.`, parrafo: "Puede descargarlos aquí o en Mis secciones." };
}

/** R25-056. El título del fin de la entrega 2 con R-17 propios: `n` cuenta los R-17 que se pueden descargar. */
export const finConDescarga = (n: number) => (n === 1 ? "Ya declaró y descargó su R-17. No le falta nada." : `Ya declaró y descargó sus ${n} R-17. No le falta nada.`);

/** R25-057. El título del fin de la entrega 2 sin R-17 propios, con los R-18 de los cursos que la cuenta coordina. */
export const finDelR18 = (n: number) =>
  n === 1 ? "Ya declaró y descargó el R-18 de su curso. No le falta nada." : `Ya declaró y descargó el R-18 de sus ${n} cursos. No le falta nada.`;

/**
 * Lo que muestra P13: la tarjeta y lo que sigue, la espera, el fin o el vacío (FR-281 a FR-286, FR-292 y FR-352). El fin de la
 * entrega 1 trae la descarga de cada R-17 (`fin`), y el de la entrega 2 no trae controles (`hecho`): `r17` cuenta los R-17 que se pueden
 * descargar, `supera` las secciones con más PI que la plantilla y `r18` los R-18 propios descargados.
 */
export type EstadoDeLaLlegada =
  | { tipo: "pasos"; pendientes: Documento[] }
  | { tipo: "espera"; frases: FraseDeEspera[] }
  | { tipo: "fin"; declarados: DocumentoR17[] }
  | { tipo: "hecho"; r17: number; supera: DocumentoR17[]; r18: number }
  | { tipo: "vacio" };

/** AD-475. Cuántos pendientes muestra P13: la tarjeta «Ahora» y hasta dos en «Después le toca». */
export const A_LA_VISTA = 3;

/**
 * FR-346 y AD-475. Los cursos de los R-18 que no tienen ya un control en P13, en el orden de `coordina_en_periodo_vigente`: con pasos,
 * los que no están entre los A_LA_VISTA primeros pendientes; en la espera, los que no tienen la frase con «Ir a {curso} para ver qué
 * falta»; en el fin y en el vacío, todos (AD-482). Un curso que la ruta 29 rechazó no está entre los documentos.
 */
export function cursosSinControl(documentos: readonly Documento[], estado: EstadoDeLaLlegada): string[] {
  const conControl = new Set<string>();
  if (estado.tipo === "pasos") {
    for (const d of estado.pendientes.slice(0, A_LA_VISTA)) if (d.tipo === "R18") conControl.add(d.curso.asignatura);
  } else if (estado.tipo === "espera") {
    for (const f of estado.frases) if (f.curso !== null) conControl.add(f.curso);
  }
  // US-340. El R-18 de un curso que la cuenta no coordina tiene su tarjeta o nada, y nunca el botón de un curso propio.
  const cursos = documentos.flatMap((d) => (d.tipo === "R18" && d.carrera !== true ? [d.curso.asignatura] : []));
  return [...new Set(cursos)].filter((c) => !conControl.has(c));
}

/**
 * FR-285, FR-286 y FR-352. Con pendientes, la tarjeta. Sin ellos, la espera si un R-18 espera R-17 o una sección espera su plan, el fin
 * si hay R-17 declarados o R-18 propios descargados, y el vacío sin secciones ni cursos. Una cuenta COORDINADOR sin nada que decir lee
 * la espera sin frases, «Por ahora no le toca nada.», y no la frase de las secciones asignadas.
 */
export function estadoDeLaLlegada(
  documentos: readonly Documento[],
  sinPlan: readonly Seccion[],
  opciones: { avance?: Avance; repetidos?: ReadonlySet<string>; coordinador?: boolean } = {},
): EstadoDeLaLlegada {
  const pendientes = ordenar(documentos);
  if (pendientes.length > 0) return { tipo: "pasos", pendientes };
  const frases: FraseDeEspera[] = [];
  for (const d of documentos) {
    if (d.tipo !== "R18" || d.paso !== 1) continue;
    const texto = esperaDelCurso(d.curso, opciones.avance);
    if (texto !== null) frases.push({ texto, curso: d.curso.asignatura });
  }
  for (const s of sinPlan) frases.push({ texto: esperaDelPlan(s, opciones.repetidos), curso: null });
  if (frases.length > 0) return { tipo: "espera", frases };
  const declarados = documentos.filter((d): d is DocumentoR17 => d.tipo === "R17" && d.paso === 4);
  const r18Propios = documentos.filter((d) => d.tipo === "R18" && d.carrera !== true && d.paso === 4 && d.descargado === true).length;
  if (declarados.length > 0) {
    // FR-352. El fin de la entrega 2 exige que cada R-17 descargable diga `descargado` y cada carga que supera la plantilla diga `declarada`.
    const supera = declarados.filter((d) => d.superaPlantilla);
    const descargables = declarados.filter((d) => !d.superaPlantilla);
    const conRegistro = descargables.every((d) => d.descargado === true) && supera.every((d) => d.declarada === true);
    if (!conRegistro) return { tipo: "fin", declarados };
    return { tipo: "hecho", r17: descargables.length, supera, r18: r18Propios };
  }
  if (r18Propios > 0) return { tipo: "hecho", r17: 0, supera: [], r18: r18Propios };
  return opciones.coordinador === true ? { tipo: "espera", frases: [] } : { tipo: "vacio" };
}

// --- La carrera ------------------------------------------------------------------------------------------------------------------

/** Un curso de «La carrera»: su código y el texto de R25-052 con cada R-17 que falta. */
export interface CursoDeLaCarrera {
  curso: string;
  texto: string;
}

/** R25-052. Por qué falta el R-17 de una sección, con lo que dice la ruta 17: la etapa y, con carga publicada, `r17.motivo`. */
function causaDelR17(etapa: Etapa): string {
  if (etapa === "SIN_PROFESOR") return "sin profesor asignado";
  if (etapa === "CON_RECHAZO") return "con la carga rechazada";
  if (etapa === "SIN_CARGA") return "sin export";
  return "sin declarar";
}

/**
 * FR-353 y AD-489. Con la ruta 17 del periodo vigente, separa los cursos de la carrera que la cuenta no coordina: los que tienen un R-17
 * que falta, con el texto de R25-052 (una oración por sección que falta, en el orden de la ruta), y los que tienen todos sus R-17 listos,
 * de los que P13 pide la ruta 29. Una sección sin plan no tiene R-17, y un curso solo con ellas no cuenta.
 */
export function repartoDeLaCarrera(avance: Avance, propios: readonly string[]): { faltan: CursoDeLaCarrera[]; listos: string[] } {
  const porCurso = new Map<string, Avance["secciones"]>();
  for (const s of avance.secciones) {
    if (s.etapa === "SIN_PLAN" || propios.includes(s.asignatura.codigo)) continue;
    porCurso.set(s.asignatura.codigo, [...(porCurso.get(s.asignatura.codigo) ?? []), s]);
  }
  const faltan: CursoDeLaCarrera[] = [];
  const listos: string[] = [];
  for (const [curso, secciones] of porCurso) {
    const sinR17 = secciones.filter((s) => s.r17?.listo !== true);
    if (sinR17.length === 0) listos.push(curso);
    else faltan.push({ curso, texto: `${curso} no puede cerrar su R-18. ${sinR17.map((s) => `Falta el R-17 de la sección ${s.numero}, ${causaDelR17(s.etapa)}.`).join(" ")}` });
  }
  return { faltan, listos };
}
