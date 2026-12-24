// Spec 028, entrega 1. La ruta 34 que comparten la campana, el panel y P13, con una sola petición en curso por sesión (FR-367), y los
// textos de la fecha límite y del recordatorio (R28-001 a R28-007). El Front no calcula plazos con el reloj del navegador: el estado y
// los días los da el Back (contrato, sección 26.1). Ningún dato de personas viaja ni vuelve.
import { generacionDeLaSesion, pedir, leer, ErrorApi } from "./api";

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
  return { periodo: a.periodo, sin_leer: a.sin_leer, fechas_limite: fechas, recordatorios };
}

/** Spec 028, ruta 34. Callada: un 401 lo avisa la pantalla, y la campana no es el lugar para un error. */
export async function obtenerAvisos(): Promise<Avisos> {
  const avisos = avisosDe(await leer<unknown>(await pedir("/api/avisos", {}, { avisar: false })));
  if (avisos === null) throw new ErrorApi(0, "");
  return avisos;
}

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
/** Los recordatorios cuya lectura ya salió en esta sesión, para que la ruta 35 se pida una sola vez por recordatorio. */
const anotados = new Set<number>();

const avisar = () => oyentes.forEach((o) => o());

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
 * descarta, y una falla deja la campana sin número y no borra lo que la misma sesión ya sabía.
 */
export function pedirAvisos(): Promise<void> {
  const generacion = generacionDeLaSesion();
  if (enCurso !== null && enCurso.generacion === generacion) return enCurso.promesa;
  const promesa = obtenerAvisos()
    .then((avisos) => {
      if (generacion !== generacionDeLaSesion()) return;
      actuales = { generacion, avisos };
      avisar();
    })
    .catch(() => {
      if (generacion !== generacionDeLaSesion()) return;
      actuales = null;
      avisar();
    })
    .finally(() => {
      if (enCurso?.promesa === promesa) enCurso = null;
    });
  enCurso = { generacion, promesa };
  return promesa;
}

/** Al salir, al vencer la sesión o al entrar otra cuenta, la pestaña olvida los avisos. */
export function olvidarAvisos(): void {
  actuales = null;
  enCurso = null;
  anotados.clear();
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
  anotarLectura(nuevos)
    .then(() => {
      if (generacion !== generacionDeLaSesion() || actuales === null) return;
      const recordatorios = actuales.avisos.recordatorios.map((r) => (nuevos.includes(r.recordatorio_id) ? { ...r, leido: true } : r));
      actuales = { generacion, avisos: { ...actuales.avisos, recordatorios, sin_leer: recordatorios.filter((r) => !r.leido).length } };
      avisar();
    })
    .catch(() => {
      nuevos.forEach((id) => anotados.delete(id));
    });
}

// --- Textos ----------------------------------------------------------------------------------------------------------------------

/** R28-001. El nombre accesible de la campana. */
export const nombreDeLaCampana = (sinLeer: number) => (sinLeer > 0 ? `Avisos, ${sinLeer} sin leer` : "Avisos");
