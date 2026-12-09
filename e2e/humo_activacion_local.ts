// Spec 018, T055 y US-174. Las funciones puras del humo de la activación, sin importar Playwright ni Node (tsc recorre tests/), para que una prueba de
// Vitest (tests/spec018/humo_activacion_local.test.ts) compruebe sus mensajes. El humo corre solo contra una dirección
// local y con los puertos 5173 (Vite) y 8000 (API local), nunca con el 8765 ni el 5183 de la demostración de la sesión madre.

const ANFITRIONES_LOCALES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const PUERTOS_DE_LA_DEMOSTRACION = new Set(["8765", "5183"]);
/** El token de generar_enlaces.py nace de secrets.token_urlsafe(32): 43 caracteres de la familia URL-safe. */
const ENLACE = /\/(#\/activar\/([A-Za-z0-9_-]{43}))(?![A-Za-z0-9_-])/;

/**
 * Se detiene antes de abrir el navegador si la dirección base no es localhost, 127.0.0.1 o [::1], o si usa un puerto de la
 * demostración. El mensaje no repite la dirección, que podría traer credenciales o un fragmento.
 */
export function exigirDireccionLocal(base: string): void {
  let url: URL;
  try {
    url = new URL(base);
  } catch {
    throw new Error("El humo de la activación solo corre en local (localhost, 127.0.0.1 o [::1]). La dirección base no es válida.");
  }
  if (!ANFITRIONES_LOCALES.has(url.hostname)) {
    throw new Error("El humo de la activación solo corre en local (localhost, 127.0.0.1 o [::1]) y la dirección base no lo es.");
  }
  if (PUERTOS_DE_LA_DEMOSTRACION.has(url.port)) {
    throw new Error("El humo de la activación no usa los puertos 8765 ni 5183, que son de la demostración. Use Vite en el 5173.");
  }
}

/** El fragmento «#/activar/<token>» y el token de la línea del enlace de un archivo de generar_enlaces.py. */
export function fragmentoDelArchivo(texto: string): { fragmento: string; token: string } {
  const m = ENLACE.exec(texto);
  // El mensaje no copia el contenido del archivo, que trae el enlace de una persona.
  if (!m) throw new Error("El archivo no trae un enlace con «#/activar/» y un token de 43 caracteres.");
  return { fragmento: m[1], token: m[2] };
}

/** La ruta del archivo de la corrida cuya primera línea es «Para: <correo>», entre los archivos .txt ya leídos. */
export function archivoDeCorreo(archivos: { ruta: string; texto: string }[], correo: string): string {
  const hallado = archivos.find((a) => a.texto.split("\n", 1)[0].trim() === `Para: ${correo}`);
  if (!hallado) throw new Error(`La corrida de generar_enlaces.py no dejó un archivo para ${correo}.`);
  return hallado.ruta;
}
