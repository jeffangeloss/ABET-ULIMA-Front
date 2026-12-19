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
}

/** El R-18 de un curso de `coordina_en_periodo_vigente`, en su paso. */
export interface DocumentoR18 {
  tipo: "R18";
  curso: R18DelCurso;
  paso: NumeroDePaso;
  /** El borrador del curso difiere de su declaración vigente (`conCambiosSinDeclarar` de P12). */
  cambios: boolean;
}

export type Documento = DocumentoR17 | DocumentoR18;

/** FR-278. Las secciones de la ruta 4 con pasos: donde la cuenta sube, o todas si la ruta no trae el campo y la cuenta es PROFESOR. */
export function subeEn(s: Seccion, usuario: Pick<Usuario, "rol">): boolean {
  return s.puede_subir ?? usuario.rol === "PROFESOR";
}

/** FR-278. Una sección publicada pide las rutas 13 y 14 si la ruta 4 no dice que su R-17 está listo sin cambios. */
export function necesitaAnalisis(s: Seccion): boolean {
  if (!s.tiene_plan || s.estado !== "PUBLICADA" || s.carga_id === null) return false;
  const r17 = s.r17 ?? undefined;
  return r17 === undefined || !r17.listo || s.cambios_sin_declarar === true;
}

/**
 * FR-278. El paso del R-17 de una sección, o null si no tiene pasos (sin plan) o si su paso pide las rutas 13 y 14 y no llegaron.
 * SUPERA_PLANTILLA se trata como DECLARACION_PENDIENTE y, declarada sin cambios, es el paso 4 sin descarga (AD-434).
 */
export function pasoDeLaSeccion(s: Seccion, rechazada: boolean, analisis?: AnalisisDeLaCarga): DocumentoR17 | null {
  if (!s.tiene_plan) return null;
  const base: DocumentoR17 = { tipo: "R17", seccion: s, paso: 1, corregir: false, cambios: false, faltan: 0, total: 0, superaPlantilla: false };
  if (s.estado !== "PUBLICADA" || s.carga_id === null) return { ...base, corregir: rechazada };
  if (!necesitaAnalisis(s)) return { ...base, paso: 4 };
  if (analisis === undefined) return null;
  const { datos, mejora } = analisis;
  const cambios = mejora.declaracion !== null && (s.cambios_sin_declarar ?? mejora.borrador_pendiente) === true;
  if (mejora.declaracion !== null && !cambios && s.r17?.motivo !== "DECLARACION_PENDIENTE") {
    return { ...base, paso: 4, superaPlantilla: s.r17?.motivo === "SUPERA_PLANTILLA" };
  }
  const { faltan, total } = loQueFaltaDeLaCarga(datos, mejora, topeDe(mejora));
  return { ...base, paso: faltan > 0 ? 2 : 3, cambios, faltan, total };
}

/** FR-279. El paso del R-18 de un curso con su ruta 29. Sin todos los R-17 listos, o con un bloqueo, es el paso 1. */
export function pasoDelCurso(curso: R18DelCurso): DocumentoR18 {
  const cambios = conCambiosSinDeclarar(curso.borrador, curso.declaracion);
  const doc = (paso: NumeroDePaso): DocumentoR18 => ({ tipo: "R18", curso, paso, cambios });
  if (!curso.listo || curso.bloqueo !== null) return doc(1);
  if (curso.declaracion !== null && !cambios && !curso.desactualizada) return doc(4);
  return doc(analisisDelCursoCompleto(curso, curso.tope_por_campo ?? TOPE_DE_CARACTERES) ? 3 : 2);
}

/** Un pendiente es un documento con un paso 1, 2 o 3 que la cuenta puede hacer ahora. El paso 1 del R-18 nunca lo es (AD-428). */
export function esPendiente(d: Documento): boolean {
  if (d.paso === 4) return false;
  return d.tipo === "R17" || d.paso !== 1;
}

/**
 * FR-280. Los pendientes en el orden de la V7: las secciones con cambios sin declarar, las demás secciones en el orden de la ruta 4,
 * los R-18 con cambios sin declarar o desactualizados y los demás R-18 en el orden de `coordina_en_periodo_vigente`.
 */
export function ordenar(documentos: readonly Documento[]): Documento[] {
  const pendientes = documentos.filter(esPendiente);
  const grupo = (d: Documento) => {
    if (d.tipo === "R17") return d.cambios ? 0 : 1;
    return d.cambios || d.curso.desactualizada ? 2 : 3;
  };
  return pendientes.map((d, i) => ({ d, i })).sort((a, b) => grupo(a.d) - grupo(b.d) || a.i - b.i).map(({ d }) => d);
}

/** FR-289 y FR-290. Cuántos documentos tienen un paso 1, 2 o 3, sin las rutas 13 y 14, o null si la ruta 4 no trae `r17` (FR-278). */
export function conteoDePendientes(secciones: readonly Seccion[], usuario: Pick<Usuario, "rol">, cursos: readonly R18DelCurso[]): number | null {
  let n = 0;
  for (const s of secciones) {
    if (!subeEn(s, usuario) || !s.tiene_plan) continue;
    if (s.estado !== "PUBLICADA" || s.carga_id === null) n += 1;
    else if (s.r17 === undefined || s.r17 === null) return null;
    else if (necesitaAnalisis(s)) n += 1;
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
export const sombreroDe = (d: Documento) => (d.tipo === "R17" ? SOMBRERO_PROFESOR : SOMBRERO_CURSO);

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

/** R25-015 y R25-016. «Ir a» y el título en minúscula y, con `tambien`, «también» después del verbo. */
export function rotuloDeIr(titulo: string, tambien = false): string {
  const ir = `Ir a ${minuscula(titulo)}`;
  return tambien ? ir.replace(/^(Ir a \S+) /, "$1 también ") : ir;
}

/** FR-284. La descarga que sigue a otra en la misma pantalla dice «Descargar también…». */
export const descargaConTambien = (texto: string, tambien: boolean) => (tambien ? texto.replace(/^Descargar /, "Descargar también ") : texto);

/** R25-055 (FR-284). El segundo botón al R-18 de P13 suma «también» después del verbo, escrito entero como R25-054. */
export const verTambienElR18 = (curso: string) => `Ver también el R-18 del curso ${curso}`;

/** Las cuatro primeras palabras de un botón, las que FR-284 no deja repetir. */
export const inicioDe = (texto: string) => texto.split(" ").slice(0, 4).join(" ");

/**
 * FR-284. Los botones de la tarjeta y de «Después le toca»: el que empezaría con las mismas cuatro palabras que uno anterior suma
 * «también» después del verbo, como la V7 (`v7_siguiente_paso.html:1218-1224`).
 */
export function botonesDe(pendientes: readonly Documento[], repetidos?: ReadonlySet<string>): string[] {
  const titulos = pendientes.map((d) => tituloDelPaso(d, repetidos));
  return titulos.map((t, i) => rotuloDeIr(t, titulos.slice(0, i).some((x) => inicioDe(rotuloDeIr(x)) === inicioDe(rotuloDeIr(t)))));
}

/** R25-017 a R25-025 (R25-022 con J-207). La razón de la tarjeta, sin negrita ni el rótulo «Por qué toca ahora.» (AD-424). */
export function razonDelPaso(d: Documento, coordina: readonly string[] = []): string {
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

/** R25-043. Lo que oye el lector en cada paso del Camino. El paso 4 declarado dice «Puede descargarlo» en lugar de la marca. */
export function lecturaDelPaso(i: number, marca: Marca | null, nombre: string): string {
  return `Paso ${i} de 4, ${(marca ?? PUEDE_DESCARGARLO).toLowerCase()}. ${nombre}`;
}

/**
 * FR-293 y FR-297. Las marcas de los cuatro pasos. Los anteriores al actual están hechos y los siguientes pendientes. El actual dice
 * «Corregir» con la carga rechazada, «Ahora» si es el de `conAhora` y «Pendiente» si no. El paso 4 de un documento declarado lleva
 * null, que se dibuja «Puede descargarlo» sin marca (AD-418).
 */
export function marcasDelCamino(paso: NumeroDePaso, conAhora: boolean, corregir = false): (Marca | null)[] {
  if (paso === 4) return ["Hecho", "Hecho", "Hecho", null];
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

/** Lo que muestra P13: la tarjeta y lo que sigue, la espera, el fin o el vacío (FR-281 a FR-286 y FR-292). */
export type EstadoDeLaLlegada =
  | { tipo: "pasos"; pendientes: Documento[] }
  | { tipo: "espera"; frases: FraseDeEspera[] }
  | { tipo: "fin"; declarados: DocumentoR17[] }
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
  const cursos = documentos.flatMap((d) => (d.tipo === "R18" ? [d.curso.asignatura] : []));
  return [...new Set(cursos)].filter((c) => !conControl.has(c));
}

/**
 * FR-285 y FR-286. Con pendientes, la tarjeta. Sin ellos, la espera si un R-18 espera R-17 o una sección espera su plan, el fin si
 * hay R-17 declarados, y el vacío sin secciones ni cursos.
 */
export function estadoDeLaLlegada(
  documentos: readonly Documento[],
  sinPlan: readonly Seccion[],
  opciones: { avance?: Avance; repetidos?: ReadonlySet<string> } = {},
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
  if (declarados.length > 0) return { tipo: "fin", declarados };
  return { tipo: "vacio" };
}
