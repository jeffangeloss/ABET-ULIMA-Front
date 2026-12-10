// P2 del profesor (US-59 de la spec 007 del Back, J-45). Combina la ruta 4 con una sola petición a la ruta 8 sin
// seccion_id, sin cambiar ninguna de las dos (contrato, secciones 5 y 7). Desde la spec 008 las dos llevan el periodo
// elegido en la cabecera, o ninguno si la ruta 18 falla (contrato, sección 15.4). Desde la spec 019 (US-191) las dos salen a
// la vez desde la memoria de la pestaña (precarga.ts y useDatosRecordados.ts), y aquí queda solo la combinación.
import type { CargaResumida, Seccion } from "./tipos";

/**
 * Por seccion_id, la primera carga RECHAZADA de la sección en el orden de la ruta 8, la más reciente. Con la ruta 4 vacía, la 8
 * se ignora, y una falla de la 8 llega aquí como una lista vacía, sin mensaje (FR-002 de la spec 007).
 */
export function rechazadasDe(secciones: readonly Seccion[], cargas: readonly CargaResumida[]): ReadonlyMap<number, number> {
  const rechazadas = new Map<number, number>();
  if (secciones.length === 0) return rechazadas;
  for (const c of cargas) {
    if (c.estado === "RECHAZADA" && !rechazadas.has(c.seccion.seccion_id)) rechazadas.set(c.seccion.seccion_id, c.carga_id);
  }
  return rechazadas;
}
