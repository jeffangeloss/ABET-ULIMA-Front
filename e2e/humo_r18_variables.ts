// Spec 016, T044 y US-141. Las variables del humo de solo lectura del R-18 con la cuenta del Director. Vive aparte de
// e2e/humo_r18.spec.ts, sin importar Playwright, para que una prueba de Vitest compruebe su mensaje. La clave y el correo
// llegan en variables de entorno de la corrida y nunca entran a git, a un informe ni a una traza, y el mensaje de lo que
// falta nombra la variable y no su valor.

export const VAR_CORREO = "HUMO_CORREO_DIRECTOR";
export const VAR_ACCESO = "HUMO_CLAVE_DIRECTOR";

export type VariablesDelHumoR18 = { listo: true; correo: string; clave: string } | { listo: false; mensaje: string };

/** Las dos variables del Director, o el mensaje que nombra las que faltan. Una variable vacía o de solo espacios falta. */
export function variablesDelHumoR18(entorno: Record<string, string | undefined>): VariablesDelHumoR18 {
  // El valor se devuelve tal como llega, porque una clave con espacios en los bordes es otra clave.
  const correo = entorno[VAR_CORREO] ?? "";
  const clave = entorno[VAR_ACCESO] ?? "";
  const faltan = [correo.trim() === "" ? VAR_CORREO : null, clave.trim() === "" ? VAR_ACCESO : null].filter(
    (nombre): nombre is string => nombre !== null,
  );
  if (faltan.length > 0) {
    return { listo: false, mensaje: `El humo del R-18 no corre: falta ${faltan.join(" y ")}. Se define en la corrida y no se escribe en ningún archivo.` };
  }
  return { listo: true, correo, clave };
}
