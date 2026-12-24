import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

export type Respuesta = { status: number; cuerpo?: unknown; tipo?: string; texto?: string };

export function json(status: number, cuerpo?: unknown): Respuesta {
  return { status, cuerpo };
}

export function respuestaDe(r: Respuesta): Response {
  const tipo = r.tipo ?? (r.texto === undefined ? "application/json" : "text/html");
  const cuerpo = r.status === 204 ? null : r.texto ?? (r.cuerpo === undefined ? "" : JSON.stringify(r.cuerpo));
  return new Response(cuerpo, { status: r.status, headers: { "content-type": tipo } });
}

/**
 * ADR-004, enmienda del 2026-12-07. La cookie compañera abet_hay_sesion la ponen y la borran las respuestas del Back y el
 * Front solo la lee, así que en las pruebas estas dos ayudas hacen la parte del Back.
 */
export function ponerCookieCompanera(valor = "1") {
  document.cookie = `abet_hay_sesion=${valor}; path=/`;
}

export function quitarCookieCompanera() {
  document.cookie = "abet_hay_sesion=; max-age=0; path=/";
}

type Ruta = Respuesta | ((init: RequestInit | undefined) => Respuesta | Promise<Respuesta>);

/**
 * Spec 019, enmienda del 2026-12-10. Una respuesta que vuelve en la tarea siguiente y anota cuántas llamadas había al volver, para
 * comprobar qué salió antes de que respondiera. La precarga del menú (US-194) sale solo después de la llegada, así que ninguna de
 * sus rutas puede estar antes.
 */
export function respuestaAnotada(r: Respuesta) {
  let llamadas: readonly { clave: string }[] = [];
  let respondidaEn: number | null = null;
  return {
    ruta: () =>
      new Promise<Respuesta>((ok) =>
        setTimeout(() => {
          respondidaEn = llamadas.length;
          ok(r);
        }, 0),
      ),
    /** El registro de llamadas de simularApi, que existe solo después de llamarla. */
    seguir(l: readonly { clave: string }[]) {
      llamadas = l;
    },
    /** Las claves pedidas antes de que la ruta respondiera, o null si todavía no respondió. */
    antes: () => (respondidaEn === null ? null : llamadas.slice(0, respondidaEn).map((l) => l.clave)),
  };
}

/** Sustituye fetch por un mapa «MÉTODO /ruta» a respuesta y deja el registro de llamadas. */
export function simularApi(rutas: Record<string, Ruta>) {
  const llamadas: { clave: string; init: RequestInit | undefined }[] = [];
  const falso = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const metodo = (init?.method ?? "GET").toUpperCase();
    const clave = `${metodo} ${String(entrada)}`;
    llamadas.push({ clave, init });
    // Spec 028. Las pruebas anteriores a las rutas 36 y 38 corren con un Back que no las tiene, así que responden 404 y P7 se ve como hoy.
    const ruta = rutas[clave] ?? (/^GET \/api\/(recordatorios|fecha-limite)\?/.test(clave) ? json(404, { detail: "Not Found" }) : undefined);
    if (!ruta) throw new Error(`Ruta no simulada ${clave}`);
    const r = typeof ruta === "function" ? await ruta(init) : ruta;
    return respuestaDe(r);
  });
  vi.stubGlobal("fetch", falso);
  return { falso, llamadas };
}

/** Un guardado que el navegador simulado registró: el nombre del enlace con download y su href. */
export type Guardado = { nombre: string; href: string };

/** Instala el guardado simulado: URL de blob inventada y cada clic en un ancla deja su nombre y su href en `guardados`. */
export function simularGuardado(guardados: Guardado[]) {
  URL.createObjectURL = vi.fn(() => "blob:inventado");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    guardados.push({ nombre: this.download, href: this.href });
  });
}

/** Deshace simularGuardado: restaura los espías y quita las dos funciones de URL que jsdom no trae. */
export function quitarGuardado() {
  vi.restoreAllMocks();
  // @ts-expect-error jsdom no trae estas funciones y la prueba las agrega.
  delete URL.createObjectURL;
  // @ts-expect-error igual que la anterior.
  delete URL.revokeObjectURL;
}

/** fetch falso que responde lo dado y deja el registro de lo que recibió. */
export function fetchCon(respuesta: () => Response) {
  const pedidos: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      pedidos.push({ url: String(entrada), init });
      return respuesta();
    }),
  );
  return pedidos;
}

/**
 * Spec 025 (T648, FR-291). La llegada del profesor y de la coordinación que dicta es P13 «Mi siguiente paso». Las pruebas que tratan
 * de P2 esperan primero esa llegada y abren su lista desde el menú, como lo hace la persona, y devuelven el título de P2 (el rótulo es
 * «Mis secciones» salvo para la coordinación, que lo tiene por alcance).
 */
export async function abrirMisSecciones(rotulo = "Mis secciones") {
  await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
  await userEvent.click(within(screen.getByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: new RegExp(`^${rotulo}`) }));
  return screen.findByRole("heading", { level: 1, name: rotulo });
}
