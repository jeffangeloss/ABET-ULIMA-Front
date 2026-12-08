// Spec 011, T045. El modo de las pruebas de humo de P9 y P10 (e2e/humo_evolucion.spec.ts y e2e/humo_competencias.spec.ts). Vive
// aparte, sin importar Playwright, para que una prueba de Vitest compruebe sus reglas. Sin variables corre contra la API local
// de scripts/api_local.sh, con todas las cifras de la demostración. Con URL_FRONT de https corre contra la vista previa de la
// demostración, donde 5643 en 2026-1 trae datos que la siembra no controla y 2026-2 depende de que la siembra no haya omitido
// esas asignaturas (SC-003): HUMO_011_CON_2026_2=1 afirma también las cifras de 2026-2.

export const VAR_CON_2026_2 = "HUMO_011_CON_2026_2";

export interface ModoDelHumo011 {
  /** Verdadero si URL_FRONT es una URL https: la corrida es contra la vista previa y no afirma la fila de 2026-1 de P9. */
  vistaPrevia: boolean;
  /** Verdadero si el humo afirma las cifras de 2026-2 de P10. En local siempre. En la vista previa, solo con la variable en 1. */
  con2026_2: boolean;
}

export function modoDelHumo011(entorno: Record<string, string | undefined>): ModoDelHumo011 {
  const vistaPrevia = (entorno.URL_FRONT ?? "").startsWith("https://");
  return { vistaPrevia, con2026_2: !vistaPrevia || entorno[VAR_CON_2026_2] === "1" };
}
