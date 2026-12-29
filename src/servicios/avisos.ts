// Spec 028, entrega 1. La ruta 34 que comparten la campana, el panel y P13, con una sola petición en curso por sesión (FR-367), y los
// textos de la fecha límite y del recordatorio (R28-001 a R28-007). El Front no calcula plazos con el reloj del navegador: el estado y
// los días los da el Back (contrato, sección 26.1). Ningún dato de personas viaja ni vuelve.
import { generacionDeLaSesion, pedir, leer, ErrorApi } from "./api";
import type { Documento, DocumentoR17 } from "./siguiente_paso";

export type EstadoDeLaFecha = "EN_PLAZO" | "CERCA" | "VENCIDA";

/** Contrato, sección 26.2. La fecha que vale para un curso, con su estado y sus días del día de Lima. */
export interface FechaLimiteDelCurso {
  asignatura: string;
  fecha: string;
  estado: EstadoDeLaFecha;
  dias: number;
}

/** Contrato, sección 26.2. El último recordatorio de una sección que la cuenta dicta. */
export interface RecordatorioRecibido {
  recordatorio_id: number;
  seccion_id: number;
  enviado_en: string;
  leido: boolean;
}

/** Cuerpo de `GET /api/avisos`, la ruta 34. */
export interface Avisos {
  periodo: string;
  sin_leer: number;
  /** Contrato, sección 27.2. Ausente en un Back sin chat, donde vale 0. */
  conversaciones_sin_leer?: number;
  sin_leer_con_la_carrera?: number;
  fechas_limite: FechaLimiteDelCurso[];
  recordatorios: RecordatorioRecibido[];
}

const ESTADOS: readonly string[] = ["EN_PLAZO", "CERCA", "VENCIDA"];
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const entero = (x: unknown): x is number => Number.isSafeInteger(x);

/** Una fecha de la forma del contrato, o null para que la pantalla no muestre lo que no sabe leer. */
export function fechaLimiteDe(valor: unknown): Omit<FechaLimiteDelCurso, "asignatura"> | null {
  if (typeof valor !== "object" || valor === null) return null;
  const f = valor as Record<string, unknown>;
  if (typeof f.fecha !== "string" || !DIA.test(f.fecha) || typeof f.estado !== "string" || !ESTADOS.includes(f.estado) || !entero(f.dias)) return null;
  return { fecha: f.fecha, estado: f.estado as EstadoDeLaFecha, dias: f.dias };
}

/** La ruta 34 con la forma de la sección 26.2, o null. Una respuesta de otra forma se trata como una falla y no inventa un cero. */
function avisosDe(valor: unknown): Avisos | null {
  if (typeof valor !== "object" || valor === null) return null;
  const a = valor as Record<string, unknown>;
  if (typeof a.periodo !== "string" || !entero(a.sin_leer) || a.sin_leer < 0 || !Array.isArray(a.fechas_limite) || !Array.isArray(a.recordatorios)) return null;
  const { conversaciones_sin_leer, sin_leer_con_la_carrera } = a;
  if (conversaciones_sin_leer !== undefined && (!entero(conversaciones_sin_leer) || conversaciones_sin_leer < 0)) return null;
  if (sin_leer_con_la_carrera !== undefined && (!entero(sin_leer_con_la_carrera) || sin_leer_con_la_carrera < 0)) return null;
  const fechas: FechaLimiteDelCurso[] = [];
  for (const f of a.fechas_limite as unknown[]) {
    const asignatura = (f as { asignatura?: unknown } | null)?.asignatura;
    const fecha = fechaLimiteDe(f);
    if (typeof asignatura !== "string" || fecha === null) return null;
    fechas.push({ asignatura, ...fecha });
  }
  const recordatorios: RecordatorioRecibido[] = [];
  for (const r of a.recordatorios as unknown[]) {
    const x = (r ?? {}) as Record<string, unknown>;
    if (!entero(x.recordatorio_id) || !entero(x.seccion_id) || typeof x.enviado_en !== "string" || typeof x.leido !== "boolean") return null;
    recordatorios.push({ recordatorio_id: x.recordatorio_id, seccion_id: x.seccion_id, enviado_en: x.enviado_en, leido: x.leido });
  }
  return { periodo: a.periodo, sin_leer: a.sin_leer, ...(conversaciones_sin_leer === undefined ? {} : { conversaciones_sin_leer }),
    ...(sin_leer_con_la_carrera === undefined ? {} : { sin_leer_con_la_carrera }), fechas_limite: fechas, recordatorios };
}

/** Spec 028, ruta 34. Callada: un 401 lo avisa la pantalla, y la campana no es el lugar para un error. */
export async function obtenerAvisos(): Promise<Avisos> {
  const avisos = avisosDe(await leer<unknown>(await pedir("/api/avisos", {}, { avisar: false })));
  if (avisos === null) throw new ErrorApi(0, "");
  return avisos;
}

/** Contrato, sección 26.3. El tope de recordatorios de una petición a la ruta 35. */
const TOPE_DE_LECTURAS = 50;

/** Spec 028, ruta 35. Anota la primera lectura sin vaciar la memoria de las otras pantallas (FR-370 y AD-503). */
export async function anotarLectura(recordatorios: readonly number[]): Promise<void> {
  await pedir(
    "/api/avisos/lectura",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recordatorios }) },
    { avisar: false, invalida: false },
  );
}

// --- La lectura compartida -------------------------------------------------------------------------------------------------------

/** Lo que la pestaña sabe de la ruta 34: la respuesta de la sesión actual, o null mientras no llega o si falló. */
let actuales: { generacion: number; avisos: Avisos } | null = null;
let enCurso: { generacion: number; promesa: Promise<void> } | null = null;
const oyentes = new Set<() => void>();
const conteosCorregidos = new WeakSet<Avisos>();
/** Los recordatorios cuya lectura ya salió en esta sesión, para que la ruta 35 se pida una sola vez por recordatorio. */
const anotados = new Set<number>();
/** Los que la ruta 35 ya anotó con 204. Una lectura de la ruta 34 que salió antes del 204 no los devuelve a sin leer. */
const confirmados = new Set<number>();

/** Los avisos con las lecturas que esta sesión ya confirmó, y `sin_leer` contado otra vez sobre ellos y las conversaciones (contrato 27.2). */
function conLasLecturas(avisos: Avisos): Avisos {
  if (!avisos.recordatorios.some((r) => !r.leido && confirmados.has(r.recordatorio_id))) return avisos;
  const recordatorios = avisos.recordatorios.map((r) => (confirmados.has(r.recordatorio_id) ? { ...r, leido: true } : r));
  return { ...avisos, recordatorios, sin_leer: recordatorios.filter((r) => !r.leido).length + (avisos.conversaciones_sin_leer ?? 0) };
}

const avisar = () => oyentes.forEach((o) => o());

/** True si la última lectura de la ruta 34 de esta sesión fue un 401. Su propia invalidación no debe pedirla otra vez en un ciclo. */
let ultimoFue401: { generacion: number } | null = null;
export const laRuta34Dio401 = () => ultimoFue401 !== null && ultimoFue401.generacion === generacionDeLaSesion();

/**
 * FR-383. Si el Back de esta sesión tiene chat: false antes de la primera respuesta de la ruta 34 y con un 200 sin `conversaciones_sin_leer`
 * o un 404. Ante otra falla vale lo que ya se sabía y, si no se sabía nada, true.
 */
let chat: { generacion: number; hay: boolean; conCarrera: boolean } | null = null;
const chatDeLaSesion = () => chat?.generacion === generacionDeLaSesion() ? chat : null;
export const hayChat = () => chatDeLaSesion()?.hay ?? false;
export const hayChatConCarrera = () => chatDeLaSesion()?.conCarrera ?? null;

function anotarElChat(generacion: number, capacidades: { hay: boolean; conCarrera: boolean } | null): void {
  const sabido = chatDeLaSesion();
  chat = {
    generacion,
    hay: capacidades?.hay ?? sabido?.hay ?? true,
    conCarrera: capacidades?.conCarrera ?? sabido?.conCarrera ?? true,
  };
}

/** Registra quien dibuja los avisos. Devuelve la función que lo quita. */
export function alCambiarLosAvisos(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/** Los avisos de la sesión actual, o null. Una respuesta guardada de otra sesión no cuenta. */
export function avisosActuales(): Avisos | null {
  return actuales !== null && actuales.generacion === generacionDeLaSesion() ? actuales.avisos : null;
}

/**
 * FR-367. Pide la ruta 34, o se une a la petición en curso de la misma sesión. Una respuesta que llega después de otro ingreso se
 * descarta, y una falla deja la campana sin número, también si una lectura anterior de la misma sesión fue buena (contrato 26.2, regla M06).
 */
export function pedirAvisos(): Promise<void> {
  const generacion = generacionDeLaSesion();
  if (enCurso !== null && enCurso.generacion === generacion) return enCurso.promesa;
  const promesa = obtenerAvisos()
    .then((avisos) => {
      if (generacion !== generacionDeLaSesion() || enCurso?.promesa !== promesa) return;
      ultimoFue401 = null;
      anotarElChat(generacion, {
        hay: avisos.conversaciones_sin_leer !== undefined,
        conCarrera: avisos.sin_leer_con_la_carrera !== undefined,
      });
      actuales = { generacion, avisos: conLasLecturas(avisos) };
      avisar();
    })
    .catch((e) => {
      if (generacion !== generacionDeLaSesion() || enCurso?.promesa !== promesa) return;
      anotarElChat(generacion, e instanceof ErrorApi && e.status === 404 ? { hay: false, conCarrera: false } : null);
      ultimoFue401 = e instanceof ErrorApi && e.status === 401 ? { generacion } : null;
      actuales = null;
      avisar();
    })
    .finally(() => {
      if (enCurso?.promesa === promesa) enCurso = null;
    });
  enCurso = { generacion, promesa };
  return promesa;
}

/** Pide la ruta 34 aunque haya otra en curso, que pudo salir antes de lo que se acaba de leer y se descarta. */
export function pedirAvisosDeNuevo(): Promise<void> {
  enCurso = null;
  return pedirAvisos();
}

/** Si la ruta 39 contradice un conteo, el panel y P13 comparten una sola corrección de esa respuesta. */
export function corregirConteoDeAvisos(): void {
  const avisos = avisosActuales();
  if (avisos === null || conteosCorregidos.has(avisos)) return;
  conteosCorregidos.add(avisos);
  void pedirAvisosDeNuevo();
}

/** Al salir, al vencer la sesión o al entrar otra cuenta, la pestaña olvida los avisos. */
export function olvidarAvisos(): void {
  actuales = null;
  chat = null;
  enCurso = null;
  anotados.clear();
  confirmados.clear();
  avisar();
}

/**
 * FR-370. Anota con la ruta 35 los recordatorios sin leer que se dibujan, una sola vez cada uno. Con el 204 la campana baja sin pedir
 * otra vez la ruta 34. Si falla, el recordatorio queda sin leer y la campana conserva su número.
 */
export function anotarLosDibujados(ids: readonly number[]): void {
  const generacion = generacionDeLaSesion();
  const sinLeer = new Set((avisosActuales()?.recordatorios ?? []).filter((r) => !r.leido).map((r) => r.recordatorio_id));
  const nuevos = ids.filter((id) => sinLeer.has(id) && !anotados.has(id));
  if (nuevos.length === 0) return;
  nuevos.forEach((id) => anotados.add(id));
  // Contrato, sección 26.3: la ruta 35 recibe de 1 a 50 recordatorios, así que una cuenta con más los anota en tandas.
  for (let i = 0; i < nuevos.length; i += TOPE_DE_LECTURAS) {
    const tanda = nuevos.slice(i, i + TOPE_DE_LECTURAS);
    anotarLectura(tanda)
      .then(() => {
        if (generacion !== generacionDeLaSesion()) return;
        tanda.forEach((id) => confirmados.add(id));
        if (actuales === null) return;
        actuales = { generacion, avisos: conLasLecturas(actuales.avisos) };
        avisar();
      })
      .catch(() => {
        tanda.forEach((id) => anotados.delete(id));
      });
  }
}

// --- Textos ----------------------------------------------------------------------------------------------------------------------

/** R28-001. El nombre accesible de la campana. */
export const nombreDeLaCampana = (sinLeer: number) => (sinLeer > 0 ? `Avisos, ${sinLeer} sin leer` : "Avisos");

// --- La unión con la llegada (FR-369) --------------------------------------------------------------------------------------------

/** Un documento de la llegada con la fecha de su curso y el recordatorio de su sección, o null en cada uno. */
export interface PasoConAviso {
  documento: Documento;
  fecha: FechaLimiteDelCurso | null;
  recordatorio: RecordatorioRecibido | null;
}

/** Los pasos 1 a 3 de un R-17, los únicos que esperan al docente y llevan fecha y recordatorio. */
const esperaAlDocente = (d: Documento): d is DocumentoR17 => d.tipo === "R17" && d.paso <= 3;

/**
 * FR-369 y AD-508. La única función que une los documentos de `cargarLaLlegada` con la ruta 34: la fecha por el código del curso y el
 * recordatorio por `seccion_id`, solo en los pasos 1 a 3 del R-17. Conserva el orden de la llegada. Sin la ruta 34 los pasos salen solos.
 */
export function unirLosAvisos(documentos: readonly Documento[], avisos: Avisos | null): PasoConAviso[] {
  const fechas = new Map((avisos?.fechas_limite ?? []).map((f) => [f.asignatura, f]));
  const recordatorios = new Map((avisos?.recordatorios ?? []).map((r) => [r.seccion_id, r]));
  return documentos.map((documento) =>
    esperaAlDocente(documento)
      ? { documento, fecha: fechas.get(documento.seccion.asignatura.codigo) ?? null, recordatorio: recordatorios.get(documento.seccion.seccion_id) ?? null }
      : { documento, fecha: null, recordatorio: null },
  );
}

/** El primer paso con recordatorio, el único que lleva R28-004 en el panel o en la pantalla, o -1. */
export const primeroRecordado = (pasos: readonly PasoConAviso[]) => pasos.findIndex((p) => p.recordatorio !== null);

/** Los recordatorios que se dibujan, para anotar su lectura. */
export const recordatoriosDe = (pasos: readonly PasoConAviso[]) => pasos.flatMap((p) => (p.recordatorio === null ? [] : [p.recordatorio.recordatorio_id]));

// --- Textos de la fecha y del recordatorio ---------------------------------------------------------------------------------------

/** El día de `AAAA-MM-DD` o de una hora ISO con el desfase de Lima, escrito 30/12/2026 (contrato, sección 26.2). Sin reloj del navegador. */
export function fechaEscrita(valor: string): string {
  const [anio, mes, dia] = valor.slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
}

/** R28-005 a R28-007, la fecha del docente según el estado y los días que da el Back. */
export function textoDeLaFecha(f: Pick<FechaLimiteDelCurso, "fecha" | "estado" | "dias">): string {
  const fecha = fechaEscrita(f.fecha);
  if (f.estado === "VENCIDA") return `La fecha límite del registro venció el ${fecha}. Todavía puede registrar.`;
  if (f.estado === "EN_PLAZO") return `La fecha límite del registro es el ${fecha}.`;
  if (f.dias <= 0) return "La fecha límite del registro es hoy.";
  if (f.dias === 1) return `Falta 1 día para la fecha límite del registro, el ${fecha}.`;
  return `Faltan ${f.dias} días para la fecha límite del registro, el ${fecha}.`;
}

/** R28-003. */
export const textoDelRecordatorio = (r: RecordatorioRecibido) => `La coordinación del curso le recordó este paso el ${fechaEscrita(r.enviado_en)}.`;

/** R28-004, una sola vez por panel o pantalla. */
export const CONSTANCIA_DE_LECTURA = "La coordinación del curso ve si abrió este recordatorio.";

/** R28-002. */
export const SIN_AVISOS = "No tiene avisos.";

/** R28-031. */
export const FALLA_DE_LOS_AVISOS = "No pudimos cargar sus avisos.";
export const VOLVER_A_CARGAR_LOS_AVISOS = "Volver a cargar los avisos";

/** Las marcas de tono de `pages/avisos.md`. El color nunca es la única señal. */
export type Tono = "Vencido" | "Por vencer" | "Recordatorio de la coordinación";

/** La marca del aviso: la fecha vencida, la fecha cerca o el recordatorio, en ese orden, o null. */
export function tonoDe(p: PasoConAviso): Tono | null {
  if (p.fecha?.estado === "VENCIDA") return "Vencido";
  if (p.fecha?.estado === "CERCA") return "Por vencer";
  return p.recordatorio === null ? null : "Recordatorio de la coordinación";
}

// --- La línea de lo vencido (FR-385, R28-026) ------------------------------------------------------------------------------------

/** R28-026 con un solo paso vencido, y lo que suma con otros por vencer. */
export function textoDeUnVencido(numero: string, fecha: string, porVencer: readonly { numero: string; fecha: string }[]): string {
  const base = `Tiene 1 paso vencido, el R-17 de la sección ${numero}. La fecha límite del registro venció el ${fechaEscrita(fecha)}.`;
  if (porVencer.length === 1) return `${base} Otro vence el ${fechaEscrita(porVencer[0].fecha)}, el de la sección ${porVencer[0].numero}.`;
  if (porVencer.length > 1) return `${base} Otros ${porVencer.length} pasos vencen pronto.`;
  return base;
}

export const irAlPasoVencido = (numero: string) => `Ir al paso vencido de la sección ${numero}`;
export const textoDeVariosVencidos = (n: number) => `Tiene ${n} pasos vencidos.`;
export const verLosPasosVencidos = (n: number) => `Ver los ${n} pasos vencidos`;
