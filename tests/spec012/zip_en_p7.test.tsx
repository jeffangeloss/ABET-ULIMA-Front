import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { Avance } from "../../src/pantallas/Avance";
import type { Avance as RespuestaAvance, SeccionDeAvance, Usuario } from "../../src/servicios/tipos";
import { abrirMisSecciones, type Guardado, json, quitarGuardado, simularApi, simularGuardado } from "../ayudas";
import {
  cargasDe410,
  resultados410,
  seccionPublicada,
  usuarioCoordinacionCarrera,
  usuarioCoordinacionCurso,
  usuarioDocente701,
} from "../respuestas";

// Escenarios @delegado_a_vitest de US-112 en specs/012-zip-r17-coordinacion/aceptacion/pantalla_zip_en_p7.feature del Back
// (T030 y T031 de la spec 012). Cada «it» lleva el título exacto del escenario. La ruta 17 trae el campo r17 y la ruta 19
// responde un .zip inventado, con datos inventados (contrato, sección 18). El escenario @playwright es el humo de T050.

const AVANCE = "GET /api/avance?periodo=2026-1";
const BOTON = "Descargar los R-17 del curso (.zip)";
const PREPARANDO = "Preparando el .zip…";
const NOMBRE = "R017_5643_2026-1.zip";
const DETAIL_409 = "Ninguna sección del curso tiene R-17 listo en el periodo.";
const DETAIL_413 =
  "El .zip del curso supera el tamaño que el servidor puede entregar. Descargue los R-17 de cada sección en Cargas.";
const NOMBRE_DE_CLAUDIA = "5643 QUÍMICA GENERAL.zip";
const CABECERA_COMPLETA = `attachment; filename="${NOMBRE}"; filename*=UTF-8''5643%20QU%C3%8DMICA%20GENERAL.zip`;
const INSTRUCCIONES =
  "Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre " +
  "del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y " +
  "luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. " +
  "Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las " +
  "secciones.";
const FRANJA =
  "Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.";

type R17 = NonNullable<SeccionDeAvance["r17"]>;
const LISTO: R17 = { listo: true, motivo: null, provisional: false };
const PENDIENTE: R17 = { listo: false, motivo: "DECLARACION_PENDIENTE" };
const SIN_CARGA: R17 = { listo: false, motivo: "SIN_CARGA_PUBLICADA" };

function fila(id: number, asignatura: { codigo: string; nombre: string }, numero: string, etapa: SeccionDeAvance["etapa"],
              cargaId: number | null, r17?: R17): SeccionDeAvance {
  return { seccion_id: id, asignatura, numero, etapa, carga_id: cargaId, ...(r17 ? { r17 } : {}) };
}

const QUIMICA = { codigo: "5643", nombre: "Química General" };
const AMBIENTAL = { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" };

function avance(secciones: SeccionDeAvance[]): RespuestaAvance {
  return {
    periodo: "2026-1",
    conteo: { secciones: secciones.length, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 },
    secciones,
  };
}

/** La 701 y la 702 con R-17 listo, la 703 publicada sin declaración y la 704 sin profesor ni carga. */
const DOS_DE_CUATRO = avance([
  fila(21, QUIMICA, "701", "PUBLICADA", 31, LISTO),
  fila(22, QUIMICA, "702", "PUBLICADA", 32, LISTO),
  fila(23, QUIMICA, "703", "PUBLICADA", 33, PENDIENTE),
  fila(24, QUIMICA, "704", "SIN_PROFESOR", null, SIN_CARGA),
]);

const NINGUNA_LISTA = avance([
  fila(21, QUIMICA, "701", "PUBLICADA", 31, PENDIENTE),
  fila(22, QUIMICA, "702", "CON_RECHAZO", null, SIN_CARGA),
  fila(23, QUIMICA, "703", "SIN_CARGA", null, SIN_CARGA),
  fila(24, QUIMICA, "704", "SIN_PROFESOR", null, SIN_CARGA),
]);

function zip(cabecera = CABECERA_COMPLETA): Response {
  return new Response("PK-inventado", {
    status: 200,
    headers: { "content-type": "application/zip", "content-disposition": cabecera },
  });
}

function error(status: number, detail: string): Response {
  return new Response(JSON.stringify({ detail }), { status, headers: { "content-type": "application/json" } });
}

/**
 * La ruta 17 por la API simulada de siempre y la ruta 19 con una Response completa, porque simularApi no arma cabeceras.
 * La ruta 19 puede demorarse con una promesa que la prueba suelta.
 */
function simular(av: RespuestaAvance, respuestaZip: () => Response | Promise<Response> = () => zip()) {
  const { falso, llamadas } = simularApi({ [AVANCE]: json(200, av) });
  const base = falso.getMockImplementation()!;
  const zips: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada).startsWith("/api/resumen-curso/r17.zip")) {
        zips.push({ url: String(entrada), init });
        return respuestaZip();
      }
      return base(entrada, init);
    }),
  );
  return { llamadas, zips };
}

/** El guardado del navegador, observado: cada clic en un enlace con download deja su nombre. */
let guardados: Guardado[] = [];
/** Los temporizadores del guardado (de 60 s o más) se retienen para soltarlos a mano. El resto corre como siempre. */
let sueltas: { espera: number; soltar: () => void }[] = [];

beforeEach(() => {
  guardados = [];
  sueltas = [];
  const verdadero = globalThis.setTimeout.bind(globalThis);
  vi.spyOn(globalThis, "setTimeout").mockImplementation(((manejador: TimerHandler, espera?: number, ...args: unknown[]) => {
    if (typeof manejador === "function" && (espera ?? 0) >= 60_000) {
      sueltas.push({ espera: espera ?? 0, soltar: () => manejador(...args) });
      return 0;
    }
    return verdadero(manejador, espera, ...args);
  }) as typeof setTimeout);
  simularGuardado(guardados);
});

afterEach(() => {
  quitarGuardado();
});

function p7(usuario: Usuario = usuarioCoordinacionCurso) {
  return render(<Avance usuario={usuario} periodo="2026-1" alVerCarga={vi.fn()} />);
}

async function bloque(nombre = "5643 Química General") {
  const region = await screen.findByRole("region", { name: nombre });
  // Spec 028. La coordinación del curso ve el esqueleto de las filas mientras responde la ruta 36, y la tabla de hoy cuando responde 404.
  await waitFor(() => expect(region.querySelector("[data-forma='p7-filas']")).toBeNull());
  return within(region);
}

describe("US-112 · P7 ofrece el .zip y dice dónde subirlo", () => {
  it("El bloque del curso cuenta los R-17 listos y ofrece el botón", async () => {
    const { zips } = simular(DOS_DE_CUATRO);
    const u = userEvent.setup();
    p7();
    const curso = await bloque();
    expect(curso.getByText("2 de 4 secciones con R-17 listo.")).toBeInTheDocument();
    expect(curso.getByRole("button", { name: BOTON })).toBeEnabled();
    // Las cifras son las de la ruta 17 y no cambian con el filtro, que oculta las secciones ya publicadas.
    await u.click(await screen.findByRole("checkbox", { name: "Mostrar solo las secciones que faltan" }));
    expect(curso.getByText("2 de 4 secciones con R-17 listo.")).toBeInTheDocument();
    expect(curso.getByRole("button", { name: BOTON })).toBeInTheDocument();
    // Abrir P7 no pide el .zip: solo el botón lo pide.
    expect(zips).toEqual([]);
  });

  it("Cada sección sin R-17 listo dice por qué", async () => {
    simular(DOS_DE_CUATRO);
    p7();
    const curso = await bloque();
    const filaDe = (numero: string) => curso.getByText(new RegExp(`^${numero} · `)).closest("li")!;
    expect(within(filaDe("703")).getByText("Declaración pendiente.")).toBeInTheDocument();
    expect(within(filaDe("704")).getByText("Sin carga publicada.")).toBeInTheDocument();
    // La 703 sigue en «Publicada», porque la etapa y el R-17 listo son dos cosas distintas (BR-AVANCE-03 y BR-AVANCE-06).
    expect(filaDe("703")).toHaveTextContent("703 · Publicada");
    // Las que sí están listas no traen motivo, y un motivo no cruza a otra fila.
    expect(within(filaDe("701")).queryByText(/Falta la declaración|Sin carga publicada|supera/)).toBeNull();
    expect(within(filaDe("702")).queryByText(/Falta la declaración|Sin carga publicada|supera/)).toBeNull();
    expect(within(filaDe("703")).queryByText("Sin carga publicada.")).toBeNull();
    expect(within(filaDe("704")).queryByText("Declaración pendiente.")).toBeNull();
  });

  it("Una sección que supera la plantilla dice su motivo, y un motivo nuevo de la API se muestra tal cual", async () => {
    simular(avance([
      fila(21, QUIMICA, "701", "PUBLICADA", 31, LISTO),
      fila(22, QUIMICA, "702", "PUBLICADA", 32, { listo: false, motivo: "SUPERA_PLANTILLA" }),
      fila(23, QUIMICA, "703", "PUBLICADA", 33, { listo: false, motivo: "OTRO_MOTIVO" as R17["motivo"] }),
    ]));
    p7();
    const curso = await bloque();
    expect(within(curso.getByText(/^702 · /).closest("li")!).getByText("La sección supera las filas de la plantilla del R-17.")).toBeInTheDocument();
    expect(within(curso.getByText(/^703 · /).closest("li")!).getByText("OTRO_MOTIVO")).toBeInTheDocument();
  });

  it("El botón descarga el .zip con su nombre y se deshabilita mientras espera", async () => {
    let soltar: (r: Response) => void = () => undefined;
    const { zips } = simular(DOS_DE_CUATRO, () => new Promise<Response>((resolver) => (soltar = resolver)));
    const u = userEvent.setup();
    p7();
    const curso = await bloque();
    await u.click(curso.getByRole("button", { name: BOTON }));

    const esperando = await curso.findByRole("button", { name: PREPARANDO });
    expect(esperando).toBeDisabled();
    // El lector de pantalla oye el cambio en una región de estado, porque el botón deshabilitado pierde el foco.
    expect(curso.getAllByRole("status").map((r) => r.textContent)).toContain(PREPARANDO);
    expect(curso.queryByRole("button", { name: BOTON })).toBeNull();
    // Un segundo clic no sale mientras espera, y nada se guarda antes de la respuesta.
    await u.click(esperando);
    expect(zips).toHaveLength(1);
    expect(zips[0].url).toBe("/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643");
    expect(zips[0].init?.credentials).toBe("same-origin");
    expect(guardados).toEqual([]);

    await act(async () => soltar(zip()));
    await waitFor(() => expect(guardados).toEqual([{ nombre: NOMBRE_DE_CLAUDIA, href: "blob:inventado" }]));
    expect(await curso.findByRole("button", { name: BOTON })).toBeEnabled();
    expect(curso.queryByRole("button", { name: PREPARANDO })).toBeNull();
    // El archivo sale una sola vez. La dirección temporal no se suelta en la misma vuelta del clic, porque Safari y algunas
    // versiones de Firefox cancelan la descarga o la dejan vacía, sino después de un rato.
    expect(guardados).toHaveLength(1);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    expect(sueltas).toHaveLength(1);
    expect(sueltas[0].espera).toBeGreaterThanOrEqual(60_000);
    sueltas[0].soltar();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:inventado");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    ["solo el filename ASCII", `attachment; filename="${NOMBRE}"`, NOMBRE],
    ["un filename* con ..%2F", `attachment; filename="${NOMBRE}"; filename*=UTF-8''..%2F..%2Fx.zip`, NOMBRE],
    ["un filename* que termina en .exe", `attachment; filename*=UTF-8''5643%20QU%C3%8DMICA%20GENERAL.exe`, NOMBRE],
    ["un filename* con un porcentaje mal formado", `attachment; filename*=UTF-8''5643%20QU%E0%A4%A`, NOMBRE],
    ["un filename* con una barra invertida", `attachment; filename*=UTF-8''5643%5CQU%C3%8DMICA.zip`, NOMBRE],
  ])("Un nombre de la cabecera que no cumple la lista cerrada no se usa", async (_caso, cabecera, guardado) => {
    const u = userEvent.setup();
    simular(DOS_DE_CUATRO, () => zip(cabecera));
    p7();
    const curso = await bloque();
    await u.click(curso.getByRole("button", { name: BOTON }));
    await waitFor(() => expect(guardados).toEqual([{ nombre: guardado, href: "blob:inventado" }]));
  });

  it("Un 409 o un 413 de la ruta 19 se muestra con su detalle", async () => {
    const u = userEvent.setup();
    simular(DOS_DE_CUATRO, () => error(409, DETAIL_409));
    const { unmount } = p7();
    let curso = await bloque();
    await u.click(curso.getByRole("button", { name: BOTON }));
    expect(await curso.findByRole("alert")).toHaveTextContent(DETAIL_409);
    expect(guardados).toEqual([]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    // El botón vuelve a quedar disponible para otro intento.
    expect(curso.getByRole("button", { name: BOTON })).toBeEnabled();
    unmount();

    simular(DOS_DE_CUATRO, () => error(413, DETAIL_413));
    p7();
    curso = await bloque();
    await u.click(curso.getByRole("button", { name: BOTON }));
    expect(await curso.findByRole("alert")).toHaveTextContent(DETAIL_413);
    expect(guardados).toEqual([]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("Un error nuevo reemplaza al anterior y un éxito lo borra", async () => {
    const respuestas = [() => error(409, DETAIL_409), () => zip()];
    simular(DOS_DE_CUATRO, () => respuestas.shift()!());
    const u = userEvent.setup();
    p7();
    const curso = await bloque();
    await u.click(curso.getByRole("button", { name: BOTON }));
    expect(await curso.findByRole("alert")).toHaveTextContent(DETAIL_409);
    await u.click(curso.getByRole("button", { name: BOTON }));
    await waitFor(() => expect(guardados).toHaveLength(1));
    await waitFor(() => expect(curso.queryByRole("alert")).toBeNull());
  });

  it("P7 dice dónde y cómo subir el .zip", async () => {
    simular(avance([fila(21, QUIMICA, "701", "PUBLICADA", 31, LISTO)]));
    p7();
    const curso = await bloque();
    expect(curso.getByText(INSTRUCCIONES)).toBeInTheDocument();
    // Sin enlace mientras D-63 siga abierta: ni en el bloque ni cerca del botón.
    expect(curso.queryAllByRole("link")).toEqual([]);
    expect(screen.queryAllByRole("link")).toEqual([]);
    expect(screen.getByRole("button", { name: BOTON })).toHaveAccessibleDescription(INSTRUCCIONES);
  });

  it("Con R-17 provisionales P7 avisa que el provisional se borra a mano", async () => {
    simular(avance([fila(21, QUIMICA, "701", "PUBLICADA", 31, { ...LISTO, provisional: true })]));
    p7();
    const curso = await bloque();
    expect(curso.getByText(FRANJA)).toBeInTheDocument();
    expect(curso.getByText(FRANJA).closest("[data-componente='aviso']")).not.toBeNull();
  });

  it("Con los R-17 listos definitivos P7 omite el aviso de provisionales", async () => {
    simular(avance([
      fila(21, QUIMICA, "701", "PUBLICADA", 31, LISTO),
      fila(22, QUIMICA, "702", "PUBLICADA", 32, { ...PENDIENTE, provisional: null }),
    ]));
    p7();
    const curso = await bloque();
    expect(curso.getByRole("button", { name: BOTON })).toBeEnabled();
    expect(curso.queryByText(FRANJA)).toBeNull();
  });

  it("El filtro conserva el aviso del R-17 provisional de una sección oculta", async () => {
    simular(avance([
      fila(21, QUIMICA, "701", "PUBLICADA", 31, { ...LISTO, provisional: true }),
      fila(22, QUIMICA, "702", "SIN_CARGA", null, SIN_CARGA),
    ]));
    p7();
    const curso = await bloque();
    expect(curso.getByText(FRANJA)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("checkbox", { name: "Mostrar solo las secciones que faltan" }));
    expect(curso.getAllByRole("listitem")).toHaveLength(1);
    expect(curso.getByRole("listitem")).toHaveTextContent("702");
    expect(curso.getByRole("button", { name: BOTON })).toBeEnabled();
    expect(curso.getByText(FRANJA)).toBeInTheDocument();
  });

  it("Un R-17 listo de un Back anterior conserva el aviso cuando falta provisional", async () => {
    simular(avance([
      fila(21, QUIMICA, "701", "PUBLICADA", 31, { listo: true, motivo: null }),
      fila(22, AMBIENTAL, "901", "PUBLICADA", 32, LISTO),
    ]));
    p7();
    expect((await bloque()).getByText(FRANJA)).toBeInTheDocument();
    const ambiental = screen.getByRole("region", { name: /^450002 / });
    expect(within(ambiental).queryByText(FRANJA)).toBeNull();
  });

  it("Un curso sin R-17 listo no ofrece el botón", async () => {
    const { zips } = simular(NINGUNA_LISTA);
    p7();
    const curso = await bloque();
    expect(curso.getByText("Ninguna sección del curso tiene R-17 listo.")).toBeInTheDocument();
    expect(curso.queryByRole("button", { name: BOTON })).toBeNull();
    expect(curso.queryByRole("button", { name: PREPARANDO })).toBeNull();
    // Sin botón no hay nada que explicar: ni instrucciones, ni franja, ni el conteo en cero.
    expect(screen.queryByText(INSTRUCCIONES)).toBeNull();
    expect(screen.queryByText(FRANJA)).toBeNull();
    expect(screen.queryByText(/de 4 secciones con R-17 listo/)).toBeNull();
    expect(zips).toEqual([]);
    // Cada sección sigue diciendo por qué.
    expect(curso.getByText("Declaración pendiente.")).toBeInTheDocument();
    expect(curso.getAllByText("Sin carga publicada.")).toHaveLength(3);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("El profesor no ve el botón", async () => {
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioDocente701),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
      "GET /api/secciones?periodo=2026-1": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-1": json(200, cargasDe410),
      "GET /api/resultados?periodo=2026-1": json(200, resultados410),
    });
    const u = userEvent.setup();
    render(<App />);
    const menu = within(await screen.findByRole("navigation", { name: "Menú principal" }));
    expect(menu.queryByRole("button", { name: /Avance del registro/ })).toBeNull();
    const sinZip = () => {
      expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
      expect(screen.queryByRole("button", { name: PREPARANDO })).toBeNull();
      expect(screen.queryByText(INSTRUCCIONES)).toBeNull();
      expect(screen.queryByText(FRANJA)).toBeNull();
      expect(screen.queryByText(/secciones? con R-17 listo/)).toBeNull();
    };
    // Cada pantalla que el menú del profesor abre (P2, Cargas y P6), y la dirección de P7, que lo devuelve a su llegada, P13.
    await abrirMisSecciones();
    sinZip();
    await u.click(menu.getByRole("button", { name: "Cargas" }));
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain("GET /api/cargas?periodo=2026-1"));
    sinZip();
    await u.click(menu.getByRole("button", { name: /logros/i }));
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain("GET /api/resultados?periodo=2026-1"));
    sinZip();
    window.location.hash = "#/avance";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await screen.findByRole("heading", { name: /Mi siguiente paso/ });
    sinZip();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("avance") || c.includes("r17.zip"))).toEqual([]);
    window.location.hash = "";
  });

  it("Cada curso de la coordinación de carrera pide solo su asignatura, y el curso sin R-17 listo no trae botón", async () => {
    const { zips } = simular(avance([
      fila(1, AMBIENTAL, "410", "PUBLICADA", 7, PENDIENTE),
      fila(21, QUIMICA, "701", "PUBLICADA", 31, LISTO),
      fila(22, QUIMICA, "702", "SIN_CARGA", null, SIN_CARGA),
    ]));
    const u = userEvent.setup();
    p7(usuarioCoordinacionCarrera);
    const quimica = await bloque();
    const ambiental = within(screen.getByRole("region", { name: "450002 Principios de Ingeniería Sostenible" }));
    expect(quimica.getByText("1 de 2 secciones con R-17 listo.")).toBeInTheDocument();
    expect(ambiental.getByText("Ninguna sección del curso tiene R-17 listo.")).toBeInTheDocument();
    expect(ambiental.queryByRole("button", { name: BOTON })).toBeNull();
    expect(screen.getAllByRole("button", { name: BOTON })).toHaveLength(1);
    await u.click(quimica.getByRole("button", { name: BOTON }));
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(zips.map((z) => z.url)).toEqual(["/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643"]);
  });

  it("Un curso de una sola sección dice «1 de 1 sección con R-17 listo.»", async () => {
    simular(avance([fila(21, QUIMICA, "701", "PUBLICADA", 31, LISTO)]));
    p7();
    const curso = await bloque();
    expect(curso.getByText("1 de 1 sección con R-17 listo.")).toBeInTheDocument();
  });

  it("Con una API sin el campo r17, P7 no inventa el conteo ni el botón", async () => {
    simular(avance([
      fila(21, QUIMICA, "701", "PUBLICADA", 31),
      fila(22, QUIMICA, "702", "SIN_CARGA", null),
    ]));
    p7();
    const curso = await bloque();
    expect(curso.getByText("701 · Publicada")).toBeInTheDocument();
    expect(curso.queryByRole("button", { name: BOTON })).toBeNull();
    expect(screen.queryByText(/con R-17 listo/)).toBeNull();
    expect(screen.queryByText(FRANJA)).toBeNull();
  });

  it("P7 no guarda nada en el almacenamiento del navegador al descargar", async () => {
    simular(DOS_DE_CUATRO);
    const u = userEvent.setup();
    p7();
    const curso = await bloque();
    await u.click(curso.getByRole("button", { name: BOTON }));
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });
});
