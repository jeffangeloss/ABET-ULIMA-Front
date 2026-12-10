// Ayudas de las pruebas de la spec 022 (P12 «R-18 del curso» y su entrada desde P8). Solo datos inventados: cuentas
// @example.invalid, el periodo 2026-2, la carrera AMB y los cursos 999001 (tres secciones) y 999002 (una), como en los .feature.
import { render } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { r18Curso999001, r18Curso999002 } from "../../e2e/api_simulada";
import { App } from "../../src/App";
import { AnalisisDelCurso } from "../../src/pantallas/AnalisisDelCurso";
import type { SeccionDelCursoR18, R18DelCurso } from "../../src/servicios/r18";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import { fila, seccion } from "../respuestas_tablero";

export const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const NOMBRE_OFICIAL = "R018_999001_2026-2.xlsx";
export const RUTA_22 = "/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=999001";
export const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

export const usuarioCoordinacionDelCurso = {
  correo: "coordinacion.curso@example.invalid",
  rol: "COORDINADOR" as const,
  alcance: { tipo: "CURSO" as const, carreras: [], asignaturas: ["999001"] },
};
export const usuarioDireccionAmb = {
  correo: "direccion.amb@example.invalid",
  rol: "COORDINADOR" as const,
  alcance: { tipo: "CARRERA" as const, carreras: ["AMB"], asignaturas: [] },
};
export const usuarioProfesor901 = { correo: "profesor.901@example.invalid", rol: "PROFESOR" as const };

export function respuestaJson(status: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
}

export function errorJson(status: number, detail: string): Response {
  return respuestaJson(status, { detail });
}

/** Un libro inventado con el tipo y el nombre de la ruta 22. Sin nombre, la respuesta no trae Content-Disposition. */
export function libro(nombre: string | null = NOMBRE_OFICIAL, tipo = XLSX): Response {
  const cabeceras: Record<string, string> = { "content-type": tipo };
  if (nombre !== null) cabeceras["content-disposition"] = `attachment; filename="${nombre}"`;
  return new Response("PK-libro-inventado", { status: 200, headers: cabeceras });
}

export type Manejador = (url: URL, init: RequestInit | undefined) => Response | Promise<Response>;
export interface Llamada {
  metodo: string;
  ruta: string;
  url: string;
  periodo: string | null;
  asignatura: string | null;
  init: RequestInit | undefined;
}

/**
 * Sustituye fetch por un mapa «MÉTODO /ruta» (sin la consulta) a manejador. Una ruta que la prueba no simula lanza un error, y
 * la lista de llamadas deja, de cada petición, su método, su ruta y los dos valores de su consulta.
 */
export function simularRutas(rutas: Record<string, Manejador | Response>) {
  const llamadas: Llamada[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(entrada), "http://localhost");
      const metodo = (init?.method ?? "GET").toUpperCase();
      llamadas.push({ metodo, ruta: url.pathname, url: String(entrada), periodo: url.searchParams.get("periodo"), asignatura: url.searchParams.get("asignatura"), init });
      const manejador = rutas[`${metodo} ${url.pathname}`];
      if (manejador === undefined) throw new Error(`Ruta no simulada ${metodo} ${url.pathname}`);
      return typeof manejador === "function" ? manejador(url, init) : manejador.clone();
    }),
  );
  const de = (metodo: string, ruta: string) => llamadas.filter((l) => l.metodo === metodo && l.ruta === ruta);
  return { llamadas, de, r29: () => de("GET", "/api/r18"), r22: () => de("GET", "/api/resumen-curso/r18.xlsx") };
}

/** Una respuesta que tarda hasta que la prueba la suelta. */
export function tardia<T>() {
  let soltar!: (valor: T) => void;
  const promesa = new Promise<T>((ok) => (soltar = ok));
  return { promesa, soltar };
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

// --- La ruta 29 de cada estado del curso ---------------------------------------------------------------------------

export const listaLa = (numero: string): SeccionDelCursoR18 => ({ numero, listo: true, motivo: null });
export const pendiente = (numero: string, motivo: NonNullable<SeccionDelCursoR18["motivo"]>): SeccionDelCursoR18 => ({
  numero,
  listo: false,
  motivo,
});

/** La declaración vigente de 999001 al día, con la que el curso se descarga. */
export const DECLARACION_AL_DIA = {
  declarada_en: "2026-12-05T15:15:00Z",
  indicadores: [
    { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "El tema se dictó con retraso.", accion: "Adelantar el tema." },
  ],
};

/** 999001 del 2026-2 con las secciones dadas. `faltan` y `total` salen de ellas, y el curso está listo si ninguna falta. */
export function cursoCon(secciones: SeccionDelCursoR18[], cambios: Partial<R18DelCurso> = {}): R18DelCurso {
  const faltan = secciones.filter((s) => !s.listo).length;
  return { ...r18Curso999001, secciones, total: secciones.length, faltan, listo: faltan === 0, ...cambios };
}

/** 999001 listo, sin bloqueo y con la declaración del curso al día: la ruta 22 daría 200. */
export const cursoDescargable: R18DelCurso = cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { declaracion: DECLARACION_AL_DIA });

/** 999002, de una sola sección con el R-17 listo, declarado el 2026-12-05 a las 10:15 hora de Lima. */
export const cursoDeUnaSeccion: R18DelCurso = {
  ...r18Curso999002,
  declaracion: { ...r18Curso999002.declaracion!, declarada_en: "2026-12-05T15:15:00Z" },
};

/** Monta P12 de 999001 del 2026-2 con la ruta 29 simulada y, si la prueba la pide, la ruta 22. */
export function abrirP12(
  curso: R18DelCurso | Response | Manejador,
  opciones: { r22?: Manejador | Response; asignatura?: string; periodo?: string } = {},
) {
  const asignatura = opciones.asignatura ?? "999001";
  const r29: Manejador | Response =
    typeof curso === "function" || curso instanceof Response ? curso : respuestaJson(200, curso);
  const api = simularRutas({
    "GET /api/r18": r29,
    ...(opciones.r22 === undefined ? {} : { "GET /api/resumen-curso/r18.xlsx": opciones.r22 }),
  });
  const vista = render(<AnalisisDelCurso periodo={opciones.periodo ?? "2026-2"} asignatura={asignatura} />);
  return { ...api, ...vista };
}

// --- La ruta 28 de 999001 y 999002, para P8 -----------------------------------------------------------------------------

/**
 * 999001 «Curso de prueba de varias secciones» con las secciones 901 a 903 del 2026-2 y la 901 del 2026-1, y 999002 «Curso de
 * prueba de una sección» con la 901 del 2026-2. Una fila del PI 5.1 por sección.
 */
export const tableroDe999: RespuestaTablero = {
  carrera: { codigo: "AMB", nombre: "Ingeniería Ambiental" },
  carreras: [{ codigo: "AMB", nombre: "Ingeniería Ambiental" }],
  secciones: [
    seccion("2026-2", "999001", "Curso de prueba de varias secciones", "901", ["Profesor Inventado Novecientos Uno"]),
    seccion("2026-2", "999001", "Curso de prueba de varias secciones", "902", ["Profesor Inventado Novecientos Dos"]),
    seccion("2026-2", "999001", "Curso de prueba de varias secciones", "903", ["Profesor Inventado Novecientos Tres"]),
    seccion("2026-1", "999001", "Curso de prueba de varias secciones", "901", ["Profesor Inventado Novecientos Uno"]),
    seccion("2026-2", "999002", "Curso de prueba de una sección", "901", ["Profesor Inventado Novecientos Cuatro"]),
  ],
  filas: [0, 1, 2, 3, 4].map((i) => fila(i, [1, 2, 3, 4], { carrera: "AMB", so: 5, pi: "5.1" })),
};

// --- La aplicación entera, para lo que depende de la dirección y de la cabecera -------------------------------------------

/**
 * Pone la dirección, simula la sesión, los periodos, lo que el menú precarga, la ruta 28 de 999 y las rutas 29 y 22 que la prueba
 * dé, y monta App. Con `periodos` de dos valores la cabecera trae el selector «Periodo».
 */
export function abrirApp(opciones: {
  usuario: object;
  fragmento: string;
  periodos?: string[];
  r29?: Manejador | Response;
  r22?: Manejador | Response;
}) {
  window.history.replaceState(null, "", opciones.fragmento);
  const periodos = opciones.periodos ?? ["2026-2"];
  const api = simularRutas({
    "GET /api/sesion": respuestaJson(200, opciones.usuario),
    "GET /api/periodos": respuestaJson(200, { vigente: periodos[0], periodos }),
    "GET /api/avance": respuestaJson(200, { periodo: periodos[0], conteo: { secciones: 0, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 }, secciones: [] }),
    "GET /api/secciones": respuestaJson(200, []),
    "GET /api/cargas": respuestaJson(200, []),
    "GET /api/resultados": respuestaJson(200, { secciones: [] }),
    "GET /api/tablero": respuestaJson(200, tableroDe999),
    ...(opciones.r29 === undefined ? {} : { "GET /api/r18": opciones.r29 }),
    ...(opciones.r22 === undefined ? {} : { "GET /api/resumen-curso/r18.xlsx": opciones.r22 }),
  });
  return { ...api, ...render(<App />) };
}
