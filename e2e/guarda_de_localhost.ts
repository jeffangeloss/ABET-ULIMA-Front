// Spec 017, T056, y spec 022, T356. La guarda de los humos que declaran vive aparte de e2e/comun.ts, sin Node ni Playwright, para que
// una prueba de Vitest compruebe su mensaje (como e2e/humo_r18_variables.ts). e2e/comun.ts la vuelve a exportar.

/**
 * Spec 017, T056 (FR-058), y spec 022, T356. Guarda de los humos que declaran (HUMO_017, de la clasificación y la síntesis, y HUMO_022,
 * del R-18 oficial): solo corren contra el Front y la API de esta máquina, porque declarar escribe una declaración que no se borra. Un nombre de host que no sea localhost, 127.0.0.1 o ::1
 * (una vista previa de Vercel, Production, un host con subdominio de localhost) la rechaza. El mensaje nombra la variable y
 * no repite el valor.
 */
export function guardaDeLocalhost(env: Record<string, string | undefined>): { ok: true } | { ok: false; mensaje: string } {
  const pares: [string, string][] = [
    ["URL_FRONT", env.URL_FRONT ?? "http://localhost:5173"],
    ["URL_API", env.URL_API ?? "http://127.0.0.1:8000"],
  ];
  for (const [variable, valor] of pares) {
    let host = "";
    try {
      host = new URL(valor).hostname;
    } catch {
      return { ok: false, mensaje: `${variable} no es una dirección válida; el humo no corre.` };
    }
    if (!["localhost", "127.0.0.1", "[::1]", "::1"].includes(host)) {
      return { ok: false, mensaje: `${variable} no apunta a localhost; el humo solo corre contra la API local y no declara.` };
    }
  }
  return { ok: true };
}


/**
 * Spec 022, T356. Aviso de los exports inventados que el humo sube y no están en disco: sin ellos el primer escenario fallaría después del
 * ingreso, al subir el archivo, con un error de archivo. Recibe pares (variable, ruta) y si el archivo existe. Nombra las variables que
 * ayudan a corregirlo y no repite la ruta. Devuelve null si no falta ninguno.
 */
export function exportsFaltantes(pares: [string, string][], existe: (ruta: string) => boolean): string | null {
  const faltan = pares.filter(([, ruta]) => !existe(ruta)).map(([variable]) => variable);
  if (faltan.length === 0) return null;
  return `No se encuentra el export inventado de ${faltan.join(", ")}. Defina esas variables con la ruta del archivo, que está en tests/datos_inventados/ del Back.`;
}
