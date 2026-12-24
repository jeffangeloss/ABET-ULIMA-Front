// Spec 028, entrega 1, US-388 y US-389. Las rutas 36 a 38 que usa P7 (contrato, secciones 26.4 a 26.6) y los textos del envío de
// recordatorios y de la fecha límite del registro (R28-008 a R28-014, R28-024 y R28-032 a R28-035). El Front no calcula plazos con el
// reloj del navegador: el estado y los días de la fecha los da el Back. Ninguna respuesta trae nombres ni correos.
import { conConsulta, ErrorApi, leer, pedir } from "./api";
import { fechaEscrita, fechaLimiteDe, type EstadoDeLaFecha } from "./avisos";

/** Contrato, sección 26.4. La fecha que vale para el curso o la de una carrera, sin `asignatura`. */
export interface FechaDelRegistro {
  fecha: string;
  estado: EstadoDeLaFecha;
  dias: number;
}

/** Contrato, sección 26.4. El último recordatorio de una sección, con las cifras de su envío. */
export interface UltimoRecordatorio {
  enviado_en: string;
  destinatarios: number;
  leidos: number;
}

/** Contrato, sección 26.4. Una sección del curso, tal como la manda la ruta 36. */
export interface SeccionDeRecordatorios {
  seccion_id: number;
  numero: string;
  pendiente: boolean;
  docentes: number;
  recordada_hoy: boolean;
  ultimo: UltimoRecordatorio | null;
}

/** Cuerpo de `GET /api/recordatorios`, la ruta 36. */
export interface RecordatoriosDelCurso {
  fecha_limite: FechaDelRegistro | null;
  secciones: SeccionDeRecordatorios[];
}

/** Contrato, sección 26.5. El resultado de un envío con 201. */
export interface ResultadoDelEnvio {
  enviados: { seccion_id: number; destinatarios: number }[];
  omitidas: { seccion_id: number; motivo: string }[];
}

const entero = (x: unknown): x is number => Number.isSafeInteger(x);
const noNegativo = (x: unknown): x is number => entero(x) && x >= 0;

/** La fecha de la forma del contrato o null si la clave trae null, y `undefined` si trae otra cosa. */
function fechaOpcional(valor: unknown): FechaDelRegistro | null | undefined {
  if (valor === null) return null;
  return fechaLimiteDe(valor) ?? undefined;
}

function ultimoDe(valor: unknown): UltimoRecordatorio | null | undefined {
  if (valor === null) return null;
  if (typeof valor !== "object") return undefined;
  const u = valor as Record<string, unknown>;
  if (typeof u.enviado_en !== "string" || !noNegativo(u.destinatarios) || !noNegativo(u.leidos)) return undefined;
  return { enviado_en: u.enviado_en, destinatarios: u.destinatarios, leidos: u.leidos };
}

/** La ruta 36 con la forma de la sección 26.4, o null. Una respuesta de otra forma se trata como una falla y no inventa secciones. */
export function recordatoriosDelCursoDe(valor: unknown): RecordatoriosDelCurso | null {
  if (typeof valor !== "object" || valor === null) return null;
  const r = valor as Record<string, unknown>;
  const fecha = fechaOpcional(r.fecha_limite);
  if (fecha === undefined || !Array.isArray(r.secciones)) return null;
  const secciones: SeccionDeRecordatorios[] = [];
  for (const s of r.secciones as unknown[]) {
    const x = (s ?? {}) as Record<string, unknown>;
    const ultimo = ultimoDe(x.ultimo);
    if (!entero(x.seccion_id) || typeof x.numero !== "string" || typeof x.pendiente !== "boolean" || !noNegativo(x.docentes) || typeof x.recordada_hoy !== "boolean" || ultimo === undefined) return null;
    secciones.push({ seccion_id: x.seccion_id, numero: x.numero, pendiente: x.pendiente, docentes: x.docentes, recordada_hoy: x.recordada_hoy, ultimo });
  }
  return { fecha_limite: fecha, secciones };
}

/** Spec 028, ruta 36. Calla el aviso de vencimiento, porque P7 ya pide la ruta 17 con él. */
export async function obtenerRecordatorios(periodo: string, asignatura: string): Promise<RecordatoriosDelCurso> {
  const r = recordatoriosDelCursoDe(await leer<unknown>(await pedir(conConsulta("/api/recordatorios", { periodo, asignatura }), {}, { avisar: false })));
  if (r === null) throw new ErrorApi(0, "");
  return r;
}

/** Spec 028, ruta 37. Ni el envío ni la fecha cambian los pasos de nadie en esta cuenta, así que no vacían la memoria de las otras pantallas (como la ruta 35). Con 201 trae `enviados` y `omitidas`. Un 409 o un 403 llegan como ErrorApi con su `detail`. */
export async function enviarRecordatorios(periodo: string, asignatura: string, secciones: readonly number[]): Promise<ResultadoDelEnvio> {
  const r = await leer<unknown>(
    await pedir(conConsulta("/api/recordatorios", { periodo, asignatura }), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secciones }),
    }, { avisar: false, invalida: false }),
  );
  const x = (r ?? {}) as Record<string, unknown>;
  const enviados = Array.isArray(x.enviados) ? (x.enviados as { seccion_id?: unknown; destinatarios?: unknown }[]) : null;
  const omitidas = Array.isArray(x.omitidas) ? (x.omitidas as { seccion_id?: unknown; motivo?: unknown }[]) : null;
  if (enviados === null || omitidas === null || !enviados.every((e) => entero(e?.seccion_id) && noNegativo(e?.destinatarios)) || !omitidas.every((o) => entero(o?.seccion_id) && typeof o?.motivo === "string")) {
    throw new ErrorApi(0, "");
  }
  return { enviados: enviados as ResultadoDelEnvio["enviados"], omitidas: omitidas as ResultadoDelEnvio["omitidas"] };
}

/** `{ fecha_limite }` de las rutas 38, con la fecha o null, o una falla. */
function fechaDeLaCarrera(valor: unknown): FechaDelRegistro | null {
  const f = fechaOpcional((valor as { fecha_limite?: unknown } | null)?.fecha_limite);
  if (typeof valor !== "object" || valor === null || !("fecha_limite" in valor) || f === undefined) throw new ErrorApi(0, "");
  return f;
}

/** Spec 028, ruta 38 por GET. */
export async function obtenerFechaDeLaCarrera(periodo: string, carrera: string): Promise<FechaDelRegistro | null> {
  return fechaDeLaCarrera(await leer<unknown>(await pedir(conConsulta("/api/fecha-limite", { periodo, carrera }), {}, { avisar: false })));
}

/** Spec 028, ruta 38 por PUT. `null` quita la fecha. Un 403, 409 o 422 llegan como ErrorApi con su `detail`. */
export async function fijarFechaDeLaCarrera(periodo: string, carrera: string, fecha: string | null): Promise<FechaDelRegistro | null> {
  const r = await pedir(
    conConsulta("/api/fecha-limite", { periodo, carrera }),
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fecha }) },
    { avisar: false, invalida: false },
  );
  return fechaDeLaCarrera(await leer<unknown>(r));
}

// --- Qué secciones se pueden recordar --------------------------------------------------------------------------------------------

/** El tope de secciones por envío (contrato, sección 26.5). */
export const TOPE_DE_SECCIONES = 100;

/** Compara números de sección como enteros cuando lo son, y como texto si no. */
export const porNumero = (a: { numero: string }, b: { numero: string }) => a.numero.localeCompare(b.numero, "es", { numeric: true });

/** Contrato, sección 26.4. Una sección es enviable cuando espera al docente, tiene a quién llegar y no se recordó hoy. */
export const esEnviable = (s: SeccionDeRecordatorios) => s.pendiente && s.docentes > 0 && !s.recordada_hoy;

/** Las enviables que P7 manda, por número de sección y hasta 100. El botón del curso cuenta estas. */
export const enviablesDe = (secciones: readonly SeccionDeRecordatorios[]) => secciones.filter(esEnviable).sort(porNumero).slice(0, TOPE_DE_SECCIONES);

/** Las opciones del filtro de secciones, con su cuenta (R28-027). «Sin leer» es el último recordatorio que nadie abrió. */
export type OpcionDelFiltro = "Todas" | "Faltan" | "Sin leer";
export const OPCIONES_DEL_FILTRO: readonly OpcionDelFiltro[] = ["Todas", "Faltan", "Sin leer"];
export const cumpleElFiltro = (s: SeccionDeRecordatorios, o: OpcionDelFiltro) =>
  o === "Todas" || (o === "Faltan" ? s.pendiente : s.ultimo !== null && s.ultimo.leidos === 0);

// --- Textos ----------------------------------------------------------------------------------------------------------------------

/** R28-008. */
export const ENVIAR_RECORDATORIO = "Enviar recordatorio";
export const enviarAVarias = (n: number) => (n === 1 ? "Enviar recordatorio a 1 sección" : `Enviar recordatorio a ${n} secciones`);
/** R28-034, el nombre accesible del botón de una sección. */
export const enviarALaSeccion = (numero: string) => `Enviar recordatorio a la sección ${numero}`;

/** R28-009. */
export const seEnviaA = (n: number) => `Se envía un recordatorio a los docentes de ${n} secciones.`;
export const ENVIAR = "Enviar";
export const CANCELAR = "Cancelar";
export const enviarElRecordatorioA = (n: number) => `Enviar el recordatorio a los docentes de ${n} secciones`;

/** R28-011 y R28-012, los textos de los 409 de la ruta 37 que P7 dice también junto a la sección. */
export const RECIENTE = "Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.";
export const SIN_DOCENTE = "La sección no tiene otro docente a quien recordar.";

/** R28-010 en dos partes: la frase con la fecha y la marca de la lectura. Con 1 de {n} o {l} de {n} la frase trae la lectura y no hay marca. */
export function lecturaDelUltimo(u: UltimoRecordatorio): { frase: string; marca: "Sin leer" | "Leído" | null } {
  const base = `Recordatorio enviado el ${fechaEscrita(u.enviado_en)}.`;
  if (u.leidos === 0) return { frase: base, marca: "Sin leer" };
  if (u.leidos >= u.destinatarios) return { frase: base, marca: "Leído" };
  const quienes = u.leidos === 1 ? `Lo leyó 1 de ${u.destinatarios} docentes.` : `Lo leyeron ${u.leidos} de ${u.destinatarios} docentes.`;
  return { frase: `${base} ${quienes}`, marca: null };
}

/** R28-024, lo que se envió, en pasado. `pedidas` es cuántas secciones salieron en el pedido y `numeroDe` da el número de una sección. */
export function resultadoDelEnvio(r: ResultadoDelEnvio, pedidas: number, numeroDe: (seccionId: number) => string): string {
  if (r.omitidas.length > 0) return `Se envió a ${r.enviados.length} de ${pedidas} secciones.`;
  if (r.enviados.length === 1) {
    const { seccion_id, destinatarios } = r.enviados[0];
    return destinatarios === 1
      ? `Se envió un recordatorio al docente de la sección ${numeroDe(seccion_id)}.`
      : `Se envió un recordatorio a los docentes de la sección ${numeroDe(seccion_id)}.`;
  }
  return `Se envió un recordatorio a los docentes de ${r.enviados.length} secciones.`;
}

/** R28-032. */
export const fallaDelAvance = (curso: string) => `No pudimos cargar el avance del curso ${curso}.`;
export const VOLVER_A_CARGAR_EL_AVANCE = "Volver a cargar el avance";

/** R28-027. */
export const MOSTRAR_SECCIONES = "Mostrar secciones";
export const textoDelFiltro = (o: OpcionDelFiltro, n: number) => `${o} (${n})`;

/** R28-033. */
export const R17_DECLARADO = "R-17 declarado";

/** R28-013, el título de la tarjeta de la fecha. Con más de una carrera lleva el código. */
export const tituloDeLaFecha = (carrera?: string) => (carrera === undefined ? "Fecha límite del registro" : `Fecha límite del registro, ${carrera}`);
export const FIJAR_FECHA = "Fijar fecha límite";
export const CAMBIAR_FECHA = "Cambiar fecha límite";
export const GUARDAR_FECHA = "Guardar fecha";
export const QUITAR_FECHA = "Quitar fecha";

/** R28-014, también cuando el formulario no tiene los tres campos elegidos. */
export const FECHA_FUERA_DE_RANGO = "Elija una fecha desde hoy hasta dentro de 180 días.";

/** R28-025. */
export const FECHA_VENCIDA_PARA_LA_COORDINACION = "La fecha límite del registro venció. Los docentes todavía pueden registrar.";

/** R28-035. */
export const LA_FECHA_SOLO_RECUERDA = "La fecha límite solo recuerda. No bloquea ninguna carga ni declaración.";
