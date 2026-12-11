// Ayudas de las pruebas de la spec 016 (el R-18 en P8 hasta la spec 022, que lo pasó a P12, «Subir export» según puede_subir en P2 y P4 de la coordinación
// que dicta). Solo datos inventados: cuentas @example.invalid y los cursos inventados de Ambiental del 2026-2.
import { afterEach, beforeEach, vi } from "vitest";
import { json, simularApi } from "../ayudas";
import { tableroAmbiental } from "../respuestas_tablero";

export { seccion450002, seccion450004, usuarioDirector } from "../respuestas_r18";

export const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
/** Spec 022, T355. El nombre del R-18 oficial no lleva _PROPUESTA (FR-181). */
export const NOMBRE_R18 = "R018_450002_2026-2.xlsx";
export const RUTA_R18 = "/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002";

/** Un libro inventado con el tipo y el nombre de la ruta 22. */
export function libro(nombre: string | null = NOMBRE_R18, tipo = XLSX): Response {
  const cabeceras: Record<string, string> = { "content-type": tipo };
  if (nombre !== null) cabeceras["content-disposition"] = `attachment; filename="${nombre}"`;
  return new Response("PK-libro-inventado", { status: 200, headers: cabeceras });
}

export function errorJson(status: number, detail: string): Response {
  return new Response(JSON.stringify({ detail }), { status, headers: { "content-type": "application/json" } });
}

/**
 * P8 de 450002 del 2026-2 con la ruta 28 por la API simulada de siempre y la ruta 22 con una Response completa,
 * porque simularApi no arma cabeceras. La ruta 22 puede demorarse con una promesa que la prueba suelta.
 */
export function simularP8(r18: () => Response | Promise<Response> = () => libro()) {
  const { falso, llamadas } = simularApi({ "GET /api/tablero": json(200, tableroAmbiental) });
  const base = falso.getMockImplementation()!;
  const r18s: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada).startsWith("/api/resumen-curso/r18.xlsx")) {
        r18s.push({ url: String(entrada), init });
        return r18();
      }
      return base(entrada, init);
    }),
  );
  return { llamadas, r18s };
}

/** Lo que el navegador guardó: cada clic en un enlace con download deja su nombre. Se instala en cada prueba del archivo. */
export const guardados: { nombre: string; href: string }[] = [];

export function observarGuardado() {
  beforeEach(() => {
    guardados.length = 0;
    URL.createObjectURL = vi.fn(() => "blob:inventado");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      guardados.push({ nombre: this.download, href: this.href });
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    // @ts-expect-error jsdom no trae estas funciones y la prueba las agrega.
    delete URL.createObjectURL;
    // @ts-expect-error igual que la anterior.
    delete URL.revokeObjectURL;
  });
}
