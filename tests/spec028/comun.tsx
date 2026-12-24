// Ayudas de las pruebas de la spec 028 «Avisos y recordatorios», entrega 1. Las respuestas de las rutas 34 a 38 copian la forma de la
// sección 26 del contrato, con `null`, listas vacías, 404 y 500. Solo datos inventados del mundo de la spec 025: los cursos 999001 y
// 999002, las secciones 901 a 903 y las cuentas @example.invalid.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { Avisos, EstadoDeLaFecha, FechaLimiteDelCurso, RecordatorioRecibido } from "../../src/servicios/avisos";
import { idDe, respuestaJson } from "../spec025/comun";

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
