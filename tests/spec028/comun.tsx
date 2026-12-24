// Ayudas de las pruebas de la spec 028 «Avisos y recordatorios», entrega 1. Las respuestas de las rutas 34 a 38 copian la forma de la
// sección 26 del contrato, con `null`, listas vacías, 404 y 500. Solo datos inventados del mundo de la spec 025: los cursos 999001 y
// 999002, las secciones 901 a 903 y las cuentas @example.invalid.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { Avisos, EstadoDeLaFecha, FechaLimiteDelCurso, RecordatorioRecibido } from "../../src/servicios/avisos";
import type { RecordatoriosDelCurso, SeccionDeRecordatorios } from "../../src/servicios/recordatorios";
import { abrir, idDe, respuestaJson, type Mundo } from "../spec025/comun";

export * from "../spec025/comun";

/** La ruta 34 de una cuenta sin nada que mostrar (sección 26.2). */
export const AVISOS_VACIOS: Avisos = { periodo: "2026-2", sin_leer: 0, fechas_limite: [], recordatorios: [] };

/** Una fecha límite de la ruta 34 para un curso, con el estado y los días que da el Back. */
export const fechaDe = (asignatura: string, estado: EstadoDeLaFecha, dias: number, fecha = "2026-12-30"): FechaLimiteDelCurso => ({ asignatura, fecha, estado, dias });

/** Un recordatorio de la ruta 34 para una sección por «curso/número». */
export const recordatorioDe = (seccion: string, recordatorio_id: number, leido = false, enviado_en = "2026-12-27T08:00:00-05:00"): RecordatorioRecibido => ({
  recordatorio_id,
  seccion_id: idDe(seccion),
  enviado_en,
  leido,
});

/** La ruta 34 con sus listas. `sin_leer` cuenta los recordatorios con `leido` en false, como el Back. */
export function avisosCon(partes: { fechas?: FechaLimiteDelCurso[]; recordatorios?: RecordatorioRecibido[] } = {}): Avisos {
  const recordatorios = partes.recordatorios ?? [];
  return { periodo: "2026-2", sin_leer: recordatorios.filter((r) => !r.leido).length, fechas_limite: partes.fechas ?? [], recordatorios };
}

/** La ruta 34 simulada con una respuesta fija. */
export const rutaDeAvisos = (a: Avisos | Response) => ({ "GET /api/avisos": a instanceof Response ? a : respuestaJson(200, a) });

/** La campana de la cabecera, el único botón cuyo nombre empieza con «Avisos». */
export const campana = () => within(screen.getByRole("banner")).getByRole("button", { name: /^Avisos/ });
export const campanas = () => within(screen.queryByRole("banner") ?? document.body).queryAllByRole("button", { name: /^Avisos/ });

/** El número visible de la campana, o null. */
export const numeroDeLaCampana = () => campana().querySelector("[data-contador]");

/** El panel de avisos, si está abierto. */
export const panel = () => screen.queryByRole("region", { name: "Avisos" });

/** Abre el panel con la campana y lo espera con sus avisos dibujados o con su texto de vacío o de falla. */
export async function abrirPanel() {
  fireEvent.click(await screen.findByRole("button", { name: /^Avisos/ }));
  const region = await screen.findByRole("region", { name: "Avisos" });
  await waitFor(() => {
    if (region.querySelector("[data-aviso], [data-vacio], [role='alert']") === null) throw new Error("El panel sigue cargando.");
  });
  return region;
}

/** Los avisos del panel, en orden, por su documento («r17-<seccion_id>» o «r18-<curso>»). */
export const documentosDelPanel = (region: HTMLElement) => Array.from(region.querySelectorAll<HTMLElement>("[data-aviso]")).map((a) => a.dataset.aviso);

/** Los documentos de P13 a la vista, en orden: la tarjeta «Ahora» y «Después le toca». */
export const documentosDeP13 = () => Array.from(screen.getByRole("main").querySelectorAll<HTMLElement>("[data-documento]")).map((d) => d.dataset.documento);

/** El aviso del panel de un documento. */
export const avisoDe = (region: HTMLElement, documento: string) => region.querySelector<HTMLElement>(`[data-aviso='${documento}']`)!;

// --- P7: las rutas 36 a 38 (contrato, secciones 26.4 a 26.6) ------------------------------------------------------------------

/** Una sección de la ruta 36 por «curso/número»: por omisión espera al docente, tiene uno y nunca se recordó. */
export const seccion36 = (seccion: string, cambios: Partial<SeccionDeRecordatorios> = {}): SeccionDeRecordatorios => ({
  seccion_id: idDe(seccion),
  numero: seccion.split("/")[1],
  pendiente: true,
  docentes: 1,
  recordada_hoy: false,
  ultimo: null,
  ...cambios,
});

/** El último recordatorio de una sección en la ruta 36. */
export const ultimo = (destinatarios: number, leidos: number, enviado_en = "2026-12-23T09:00:00-05:00") => ({ enviado_en, destinatarios, leidos });

/** La ruta 36 con su fecha (o null) y sus secciones. */
export const recordatorios36 = (secciones: SeccionDeRecordatorios[], fecha_limite: RecordatoriosDelCurso["fecha_limite"] = null): RecordatoriosDelCurso => ({ fecha_limite, secciones });

/** Una fecha de las rutas 36 y 38, sin `asignatura`. */
export const fecha36 = (estado: EstadoDeLaFecha, dias: number, fecha = "2026-12-30") => ({ fecha, estado, dias });

/** Abre P7 de la cuenta con la ruta 17 y las rutas de más. */
export const abrirP7 = (m: Omit<Mundo, "fragmento">) => abrir({ ...m, fragmento: "#/avance" });

/** La tarjeta de un curso de P7 por su título. */
export const tarjetaDelCurso = async (codigo = "999001") => (await screen.findByRole("heading", { level: 2, name: new RegExp(`^${codigo} `) })).closest("section")!;

/** La fila de una sección de la vista del curso, por su h3 «Sección {n}». */
export const filaDe = (raiz: HTMLElement, numero: string) => within(raiz).getByRole("heading", { level: 3, name: `Sección ${numero}` }).closest("li")!;
