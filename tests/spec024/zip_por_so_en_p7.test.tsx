import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { Avance } from "../../src/pantallas/Avance";
import type { Avance as RespuestaAvance, SeccionDeAvance, Usuario } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { cargasDe410, resultados410, seccionPublicada, usuarioCoordinacionCurso } from "../respuestas";

// Escenarios @delegado_a_vitest de US-318 en specs/024-entregables-por-so/aceptacion/pantalla_zip_por_so_en_p7.feature del Back
// (T541 y T570 de la spec 024). Cada «it» lleva el título exacto del escenario, y un esquema repite ese título en cada fila con
// it.each. La ruta 17 trae el campo so y la ruta 19 responde un .zip inventado, con datos inventados (contrato, sección 23).
// El escenario @playwright es el humo y no va aquí. Los valores esperados están escritos a mano.

const BOTON_DE_HOY = "Descargar los R-17 del curso (.zip)";
const PREPARANDO = "Preparando el .zip…";
const PREFIJO_DEL_BOTON_POR_SO = "Descargar el .zip del SO";
const AYUDA_POR_SO =
  "Suba cada .zip en el Portafolio de Medición, dentro de la carpeta del curso en la carpeta de su SO. Entre primero a " +
  "esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y " +
  "descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección " +
  "queda en su propia carpeta.";
const AYUDA_DE_HOY =
  "Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre " +
  "del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y " +
  "luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. " +
  "Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las " +
  "secciones.";
const FRANJA =
  "Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.";
const AVISO_R18 = (so: number) =>
  `Este .zip no trae el R-18 del SO ${so}, porque el R-18 del curso todavía no se puede descargar. Vea el motivo en ` +
  "«Ver el resumen del curso» y luego en «Ver el R-18 del curso».";
const NOMBRE_DEL_SO_2 = "R017_450010_2026-2_SO2.zip";
const CABECERA_DEL_SO_2 =
  `attachment; filename="${NOMBRE_DEL_SO_2}"; filename*=UTF-8''450010%20GESTI%C3%93N%20SOSTENIBLE%20DE%20RESIDUOS%20%28SO%202%29.zip`;
const NOMBRE_DE_CLAUDIA_DEL_SO_2 = "450010 GESTIÓN SOSTENIBLE DE RESIDUOS (SO 2).zip";

type R17 = NonNullable<SeccionDeAvance["r17"]>;
const LISTO: R17 = { listo: true, motivo: null, provisional: false };
const PENDIENTE: R17 = { listo: false, motivo: "DECLARACION_PENDIENTE" };
const SIN_CARGA: R17 = { listo: false, motivo: "SIN_CARGA_PUBLICADA" };

const RESIDUOS = { codigo: "450010", nombre: "Gestión Sostenible de Residuos" };
const QUIMICA = { codigo: "5643", nombre: "Química General" };

function fila(id: number, asignatura: { codigo: string; nombre: string }, numero: string, etapa: SeccionDeAvance["etapa"],
              cargaId: number | null, r17: R17, so?: number[]): SeccionDeAvance {
  return { seccion_id: id, asignatura, numero, etapa, carga_id: cargaId, r17, ...(so ? { so } : {}) };
}

function avance(periodo: string, secciones: SeccionDeAvance[]): RespuestaAvance {
  return {
    periodo,
    conteo: { secciones: secciones.length, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 },
    secciones,
  };
}

/** La 410 y la 412 de 450010 con R-17 listo y los SO 2 y 5 en las dos. */
const DOS_SO = avance("2026-2", [
  fila(41, RESIDUOS, "410", "PUBLICADA", 51, LISTO, [2, 5]),
  fila(42, RESIDUOS, "412", "PUBLICADA", 52, LISTO, [2, 5]),
]);

/** La 701 y la 702 de 5643 con R-17 listo y la 703 y la 704 sin él, con el SO que se pida. */
function quimica(so?: number[], r17Listo = true): RespuestaAvance {
  return avance("2026-1", [
    fila(21, QUIMICA, "701", "PUBLICADA", 31, r17Listo ? LISTO : PENDIENTE, so),
    fila(22, QUIMICA, "702", "PUBLICADA", 32, r17Listo ? LISTO : PENDIENTE, so),
    fila(23, QUIMICA, "703", "PUBLICADA", 33, PENDIENTE, so),
    fila(24, QUIMICA, "704", "SIN_PROFESOR", null, SIN_CARGA, so),
  ]);
}

function zip(cabecera = CABECERA_DEL_SO_2, r18: string | null = null): Response {
  const cabeceras: Record<string, string> = { "content-type": "application/zip", "content-disposition": cabecera };
  if (r18 !== null) cabeceras["x-abet-r18"] = r18;
  return new Response("PK-inventado", { status: 200, headers: cabeceras });
}

function error(status: number, detail: string): Response {
  return new Response(JSON.stringify({ detail }), { status, headers: { "content-type": "application/json" } });
}

/** La ruta 17 por la API simulada de siempre y la ruta 19 con una Response completa, que puede demorarse con una promesa. */
function simular(av: RespuestaAvance, respuestaZip: (so: string | null) => Response | Promise<Response> = () => zip()) {
  const { falso, llamadas } = simularApi({ [`GET /api/avance?periodo=${av.periodo}`]: json(200, av) });
  const base = falso.getMockImplementation()!;
  const zips: { url: string; so: string | null; asignatura: string | null; periodo: string | null; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada).startsWith("/api/resumen-curso/r17.zip")) {
        const consulta = new URL(String(entrada), "https://front.example").searchParams;
        zips.push({ url: String(entrada), so: consulta.get("so"), asignatura: consulta.get("asignatura"), periodo: consulta.get("periodo"), init });
        return respuestaZip(consulta.get("so"));
      }
      return base(entrada, init);
    }),
  );
  return { llamadas, zips };
}

let guardados: { nombre: string; href: string }[] = [];

beforeEach(() => {
  guardados = [];
  const verdadero = globalThis.setTimeout.bind(globalThis);
  // El temporizador de 60 s del guardado se retiene, para que ninguna prueba espere un minuto.
  vi.spyOn(globalThis, "setTimeout").mockImplementation(((manejador: TimerHandler, espera?: number, ...args: unknown[]) => {
    if (typeof manejador === "function" && (espera ?? 0) >= 60_000) return 0;
    return verdadero(manejador, espera, ...args);
  }) as typeof setTimeout);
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

function p7(periodo: string, usuario: Usuario = usuarioCoordinacionCurso) {
  return render(<Avance usuario={usuario} periodo={periodo} alVerCarga={vi.fn()} />);
}

async function bloque(nombre: string) {
  return within(await screen.findByRole("region", { name: nombre }));
}

type Curso = Awaited<ReturnType<typeof bloque>>;

const BLOQUE_DE_RESIDUOS = "450010 Gestión Sostenible de Residuos";
const BLOQUE_DE_QUIMICA = "5643 Química General";

/** Los botones por SO del bloque, por su nombre y en el orden de la pantalla. */
const botonesPorSo = (curso: Curso) =>
  curso.queryAllByRole("button", { name: new RegExp(`^${PREFIJO_DEL_BOTON_POR_SO}|^${PREPARANDO}`) });

const porSo = (curso: Curso, so: number) => curso.getByRole("button", { name: `${PREFIJO_DEL_BOTON_POR_SO} ${so}` });

/** El contenedor de un botón por SO, donde viven su región de estado y su error. */
const contenedorDe = (boton: HTMLElement) => boton.parentElement!;

describe("US-318 · P7 ofrece un .zip por SO y dice dónde subirlo", () => {
  it("Un curso de dos SO trae un botón por SO y no el botón del curso", async () => {
    const { zips } = simular(DOS_SO);
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    expect(botonesPorSo(curso).map((b) => b.textContent)).toEqual(["Descargar el .zip del SO 2", "Descargar el .zip del SO 5"]);
    expect(curso.queryByRole("button", { name: BOTON_DE_HOY })).toBeNull();
    expect(curso.getByText("2 de 2 secciones con R-17 listo.")).toBeInTheDocument();
    // Abrir P7 no pide ningún .zip: solo un botón lo pide.
    expect(zips).toEqual([]);
  });

  it("Los SO del curso salen de la unión de los de sus secciones, sin repetir y en orden", async () => {
    simular(avance("2026-2", [
      fila(41, RESIDUOS, "410", "PUBLICADA", 51, LISTO, [5, 2]),
      fila(42, RESIDUOS, "412", "PUBLICADA", 52, LISTO, [2]),
    ]));
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    expect(botonesPorSo(curso).map((b) => b.textContent)).toEqual(["Descargar el .zip del SO 2", "Descargar el .zip del SO 5"]);
  });

  it("Un curso de un solo SO trae un solo botón por SO", async () => {
    simular(quimica([6]));
    p7("2026-1");
    const curso = await bloque(BLOQUE_DE_QUIMICA);
    expect(curso.getByText("2 de 4 secciones con R-17 listo.")).toBeInTheDocument();
    expect(botonesPorSo(curso).map((b) => b.textContent)).toEqual(["Descargar el .zip del SO 6"]);
    // Ningún otro botón de .zip: ni el del curso ni un segundo por SO.
    expect(curso.queryByRole("button", { name: BOTON_DE_HOY })).toBeNull();
    expect(curso.queryAllByRole("button", { name: /\.zip/ })).toHaveLength(1);
  });

  it.each([
    ["sin la clave so en ninguna sección", undefined],
    ["con so [] en las dos secciones", [] as number[]],
  ])("Sin el campo so o con una lista vacía queda el botón de hoy", async (_caso, so) => {
    const { zips } = simular(quimica(so), () => zip('attachment; filename="R017_5643_2026-1.zip"'));
    const u = userEvent.setup();
    p7("2026-1");
    const curso = await bloque(BLOQUE_DE_QUIMICA);
    expect(curso.getByRole("button", { name: BOTON_DE_HOY })).toBeEnabled();
    expect(curso.queryAllByRole("button", { name: new RegExp(PREFIJO_DEL_BOTON_POR_SO) })).toEqual([]);
    // Con el botón de hoy queda también su ayuda de hoy, y la petición no lleva so.
    expect(curso.getByText(AYUDA_DE_HOY)).toBeInTheDocument();
    expect(curso.queryByText(AYUDA_POR_SO)).toBeNull();
    await u.click(curso.getByRole("button", { name: BOTON_DE_HOY }));
    await waitFor(() => expect(guardados).toEqual([{ nombre: "R017_5643_2026-1.zip", href: "blob:inventado" }]));
    expect(zips.map((z) => z.url)).toEqual(["/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643"]);
  });

  it("Un curso sin R-17 listo no ofrece ningún botón", async () => {
    const { zips } = simular(quimica([6], false));
    p7("2026-1");
    const curso = await bloque(BLOQUE_DE_QUIMICA);
    expect(curso.getByText("Ninguna sección del curso tiene R-17 listo.")).toBeInTheDocument();
    expect(curso.queryAllByRole("button", { name: new RegExp(PREFIJO_DEL_BOTON_POR_SO) })).toEqual([]);
    expect(curso.queryByRole("button", { name: BOTON_DE_HOY })).toBeNull();
    // Sin botón no hay nada que explicar.
    expect(screen.queryByText(AYUDA_POR_SO)).toBeNull();
    expect(zips).toEqual([]);
  });

  it("El botón del SO descarga su .zip con su nombre y solo él queda en espera", async () => {
    let soltar: (r: Response) => void = () => undefined;
    const { zips } = simular(DOS_SO, () => new Promise<Response>((resolver) => (soltar = resolver)));
    const foco = vi.spyOn(HTMLElement.prototype, "focus");
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    const dos = porSo(curso, 2);
    await u.click(dos);

    // La petición lleva periodo, asignatura y so, con credenciales.
    await waitFor(() => expect(zips).toHaveLength(1));
    expect(zips[0]).toMatchObject({ periodo: "2026-2", asignatura: "450010", so: "2" });
    expect(zips[0].init?.credentials).toBe("same-origin");
    // Solo el botón pulsado queda en espera, y el otro sigue con su texto y habilitado.
    const esperando = await curso.findByRole("button", { name: PREPARANDO });
    expect(esperando).toBeDisabled();
    expect(curso.getAllByRole("button", { name: PREPARANDO })).toHaveLength(1);
    expect(porSo(curso, 5)).toBeEnabled();
    expect(curso.queryByRole("button", { name: `${PREFIJO_DEL_BOTON_POR_SO} 2` })).toBeNull();
    // Un segundo clic en el botón en espera no sale, y nada se guarda antes de la respuesta.
    await u.click(esperando);
    expect(zips).toHaveLength(1);
    expect(guardados).toEqual([]);

    // Los foco() que salgan desde aquí son los de P7 al terminar, porque jsdom no quita el foco de un botón deshabilitado.
    const focosAntes = foco.mock.contexts.length;
    await act(async () => soltar(zip()));
    await waitFor(() => expect(guardados).toEqual([{ nombre: NOMBRE_DE_CLAUDIA_DEL_SO_2, href: "blob:inventado" }]));
    expect(await curso.findByRole("button", { name: `${PREFIJO_DEL_BOTON_POR_SO} 2` })).toBeEnabled();
    expect(curso.queryByRole("button", { name: PREPARANDO })).toBeNull();
    // Al terminar, el foco vuelve a ese botón y a ningún otro.
    await waitFor(() => expect(foco.mock.contexts.slice(focosAntes)).toEqual([porSo(curso, 2)]));
    expect(document.activeElement).toBe(porSo(curso, 2));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("El foco no vuelve al botón si la persona ya lo puso en otro control mientras esperaba", async () => {
    let soltar: (r: Response) => void = () => undefined;
    simular(DOS_SO, () => new Promise<Response>((resolver) => (soltar = resolver)));
    const foco = vi.spyOn(HTMLElement.prototype, "focus");
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    await curso.findByRole("button", { name: PREPARANDO });
    const casilla = screen.getByRole("checkbox", { name: "Mostrar solo las secciones que faltan" });
    casilla.focus();
    const focosAntes = foco.mock.contexts.length;
    await act(async () => soltar(zip()));
    await waitFor(() => expect(guardados).toHaveLength(1));
    await curso.findByRole("button", { name: `${PREFIJO_DEL_BOTON_POR_SO} 2` });
    expect(foco.mock.contexts.slice(focosAntes)).toEqual([]);
    expect(document.activeElement).toBe(casilla);
  });

  it("Dos SO del mismo curso se pueden pedir a la vez y cada uno se espera por su cuenta", async () => {
    const pendientes: Record<string, (r: Response) => void> = {};
    const { zips } = simular(DOS_SO, (so) => new Promise<Response>((resolver) => (pendientes[so!] = resolver)));
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    await u.click(porSo(curso, 5));
    await waitFor(() => expect(zips.map((z) => z.so)).toEqual(["2", "5"]));
    expect(curso.getAllByRole("button", { name: PREPARANDO })).toHaveLength(2);
    await act(async () => pendientes["5"](zip(`attachment; filename="R017_450010_2026-2_SO5.zip"`)));
    await waitFor(() => expect(guardados).toEqual([{ nombre: "R017_450010_2026-2_SO5.zip", href: "blob:inventado" }]));
    // El SO 5 vuelve a su texto y el SO 2 sigue esperando.
    expect(await curso.findByRole("button", { name: `${PREFIJO_DEL_BOTON_POR_SO} 5` })).toBeEnabled();
    expect(curso.getAllByRole("button", { name: PREPARANDO })).toHaveLength(1);
  });

  it.each([
    ["termina primero el SO 2", ["2", "5"]],
    ["termina primero el SO 5", ["5", "2"]],
  ])("Con dos descargas a la vez el foco termina en el último botón pulsado (%s)", async (_caso, orden) => {
    const pendientes: Record<string, (r: Response) => void> = {};
    simular(DOS_SO, (so) => new Promise<Response>((resolver) => (pendientes[so!] = resolver)));
    const foco = vi.spyOn(HTMLElement.prototype, "focus");
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    await u.click(porSo(curso, 5));
    await waitFor(() => expect(curso.getAllByRole("button", { name: PREPARANDO })).toHaveLength(2));
    // El navegador deja el foco en body cuando los dos botones se deshabilitan, y jsdom no lo hace solo.
    let enfocado: Element = document.body;
    vi.spyOn(document, "activeElement", "get").mockImplementation(() => enfocado);
    foco.mockImplementation(function (this: HTMLElement) {
      enfocado = this;
    });
    const focosAntes = foco.mock.contexts.length;

    await act(async () => pendientes[orden[0]](zip(`attachment; filename="R017_450010_2026-2_SO${orden[0]}.zip"`)));
    await waitFor(() => expect(guardados).toHaveLength(1));
    await waitFor(() => expect(curso.getAllByRole("button", { name: PREPARANDO })).toHaveLength(1));
    // Mientras el último pulsado sigue en espera, el foco no se mueve a otro botón, y si el último ya terminó, va a él.
    const alTerminarElPrimero = foco.mock.contexts.slice(focosAntes);
    expect(alTerminarElPrimero).toEqual(orden[0] === "5" ? [porSo(curso, 5)] : []);

    await act(async () => pendientes[orden[1]](zip(`attachment; filename="R017_450010_2026-2_SO${orden[1]}.zip"`)));
    await waitFor(() => expect(guardados).toHaveLength(2));
    await waitFor(() => expect(curso.queryByRole("button", { name: PREPARANDO })).toBeNull());
    // Al final el foco cayó solo en el SO 5, el último que se pulsó, y el SO 2 nunca lo recibió después del SO 5.
    expect(foco.mock.contexts.slice(focosAntes)).toEqual([porSo(curso, 5)]);
    expect(enfocado).toBe(porSo(curso, 5));
  });

  it.each([
    ["attachment; filename=\"R017_450010_2026-2_SO2.zip\"", "R017_450010_2026-2_SO2.zip"],
    [
      "attachment; filename=\"R017_450010_2026-2_SO2.zip\"; filename*=UTF-8''450010%20GESTI%C3%93N%20SOSTENIBLE%20(SO%202).zip",
      "450010 GESTIÓN SOSTENIBLE (SO 2).zip",
    ],
    ["attachment; filename=\"R017_450010_2026-2_SO2.zip\"; filename*=UTF-8''..%2F..%2Fx.zip", "R017_450010_2026-2_SO2.zip"],
    ["attachment; filename*=UTF-8''450010%20GESTI%C3%93N%20(SO%202).exe", "R017_450010_2026-2_SO2.zip"],
    ["attachment; filename*=UTF-8''450010%20GESTI%C3%93N%20SOSTENIBLE%20DE%20RESIDUOS%20(SO%202)", "R017_450010_2026-2_SO2.zip"],
    ["attachment; filename*=UTF-8''450010%5CGESTI%C3%93N%20(SO%202).zip", "R017_450010_2026-2_SO2.zip"],
    ["attachment", "R017_450010_2026-2_SO2.zip"],
  ])("El nombre de la cabecera que no cumple la lista cerrada no se usa y el respaldo lleva el SO", async (cabecera, guardado) => {
    simular(DOS_SO, () => zip(cabecera));
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    await waitFor(() => expect(guardados).toEqual([{ nombre: guardado, href: "blob:inventado" }]));
  });

  it.each([
    [2, "SIN_DECLARAR"],
    [2, "R17_PENDIENTES"],
    [5, "DESACTUALIZADO"],
  ])("Una cabecera X-ABET-R18 distinta de INCLUIDO muestra el aviso del R-18 junto al botón", async (so, cabecera) => {
    simular(DOS_SO, () => zip(`attachment; filename="R017_450010_2026-2_SO${so}.zip"`, cabecera));
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    const boton = porSo(curso, so);
    const otro = porSo(curso, so === 2 ? 5 : 2);
    // La región de estado existe vacía desde el primer dibujo, junto a cada botón.
    const region = within(contenedorDe(boton)).getByRole("status");
    expect(region).toHaveTextContent("");
    expect(within(contenedorDe(otro)).getByRole("status")).toHaveTextContent("");

    await u.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    // El aviso llega a la misma región, que no se reemplaza ni recibe el foco.
    await waitFor(() => expect(region).toHaveTextContent(AVISO_R18(so)));
    expect(within(contenedorDe(boton)).getByRole("status")).toBe(region);
    expect(document.activeElement).not.toBe(region);
    // El otro SO no trae aviso, porque su .zip no se pidió.
    expect(within(contenedorDe(otro)).getByRole("status")).toHaveTextContent("");
    expect(curso.getAllByText(/^Este \.zip no trae el R-18/)).toHaveLength(1);
  });

  it.each([
    ["INCLUIDO", "INCLUIDO"],
    ["sin la cabecera", null],
  ])("Con la cabecera X-ABET-R18 en INCLUIDO P7 no muestra el aviso del R-18", async (_caso, cabecera) => {
    simular(DOS_SO, () => zip(CABECERA_DEL_SO_2, cabecera));
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    await waitFor(() => expect(guardados).toHaveLength(1));
    await curso.findByRole("button", { name: `${PREFIJO_DEL_BOTON_POR_SO} 2` });
    expect(screen.queryByText(/^Este \.zip no trae el R-18/)).toBeNull();
    expect(within(contenedorDe(porSo(curso, 2))).getByRole("status")).toHaveTextContent("");
  });

  it("Un aviso del R-18 se borra al pedir el .zip otra vez, y el siguiente éxito sin aviso lo deja vacío", async () => {
    const cabeceras = ["R17_PENDIENTES", "INCLUIDO"];
    simular(DOS_SO, () => zip(CABECERA_DEL_SO_2, cabeceras.shift()!));
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    expect(await curso.findByText(AVISO_R18(2))).toBeInTheDocument();
    await u.click(porSo(curso, 2));
    await waitFor(() => expect(guardados).toHaveLength(2));
    await waitFor(() => expect(curso.queryByText(AVISO_R18(2))).toBeNull());
  });

  it.each([
    [409, "Ninguna sección del curso tiene R-17 listo en el periodo."],
    [413, "El .zip del SO 2 supera el tamaño que el servidor puede entregar. Descargue los R-17 de cada sección en Cargas."],
    [422, "El curso no mide el SO 2 en el periodo."],
  ])("Un 409, un 413 o un 422 de la ruta 19 se muestra con su detalle y no guarda ningún archivo", async (codigo, detalle) => {
    simular(DOS_SO, () => error(codigo, detalle));
    const u = userEvent.setup();
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    await u.click(porSo(curso, 2));
    const alerta = await curso.findByRole("alert");
    expect(alerta).toHaveTextContent(detalle);
    // Junto al botón del SO pedido, y no junto al otro.
    expect(contenedorDe(porSo(curso, 2))).toContainElement(alerta);
    expect(contenedorDe(porSo(curso, 5)).querySelector("[role=alert]")).toBeNull();
    expect(guardados).toEqual([]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    // El botón vuelve a habilitarse con su texto, y un error no deja aviso del R-18.
    expect(porSo(curso, 2)).toBeEnabled();
    expect(curso.queryByRole("button", { name: PREPARANDO })).toBeNull();
    expect(screen.queryByText(/^Este \.zip no trae el R-18/)).toBeNull();
  });

  it("P7 dice en qué carpeta se sube cada .zip", async () => {
    simular(DOS_SO);
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    expect(curso.getByText(AYUDA_POR_SO)).toBeInTheDocument();
    // Sin enlace mientras D-63 siga abierta, y la ayuda describe cada botón por SO.
    expect(screen.queryAllByRole("link")).toEqual([]);
    expect(porSo(curso, 2)).toHaveAccessibleDescription(AYUDA_POR_SO);
    expect(porSo(curso, 5)).toHaveAccessibleDescription(AYUDA_POR_SO);
    // La ayuda de hoy no se muestra junto a los botones por SO.
    expect(curso.queryByText(AYUDA_DE_HOY)).toBeNull();
  });

  it("La ayuda nueva no dice que la carpeta lleva el nombre del .zip", async () => {
    simular(DOS_SO);
    const { container } = p7("2026-2");
    await bloque(BLOQUE_DE_RESIDUOS);
    expect(container.textContent).not.toContain("que lleva el mismo nombre del .zip");
    expect(container.textContent).not.toContain("Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las secciones");
  });

  it("Con R-17 provisionales P7 sigue avisando que el provisional se borra a mano", async () => {
    simular(avance("2026-2", [fila(41, RESIDUOS, "410", "PUBLICADA", 51, { ...LISTO, provisional: true }, [2, 5])]));
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    expect(curso.getByText(FRANJA)).toBeInTheDocument();
    expect(curso.getByText(FRANJA).closest("[data-componente='aviso']")).not.toBeNull();
  });

  it("Con los R-17 definitivos P7 no muestra la franja de provisionales junto a los botones por SO", async () => {
    simular(DOS_SO);
    p7("2026-2");
    const curso = await bloque(BLOQUE_DE_RESIDUOS);
    expect(porSo(curso, 2)).toBeEnabled();
    expect(curso.queryByText(FRANJA)).toBeNull();
  });

  it("Cada botón por SO pide solo su curso cuando la coordinación ve dos cursos", async () => {
    const { zips } = simular(avance("2026-2", [
      fila(41, RESIDUOS, "410", "PUBLICADA", 51, LISTO, [2, 5]),
      fila(51, { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" }, "901", "PUBLICADA", 61, LISTO, [4]),
    ]));
    const u = userEvent.setup();
    p7("2026-2");
    const residuos = await bloque(BLOQUE_DE_RESIDUOS);
    const principios = within(screen.getByRole("region", { name: "450002 Principios de Ingeniería Sostenible" }));
    expect(botonesPorSo(principios).map((b) => b.textContent)).toEqual(["Descargar el .zip del SO 4"]);
    await u.click(principios.getByRole("button", { name: "Descargar el .zip del SO 4" }));
    await waitFor(() => expect(zips).toHaveLength(1));
    expect(zips[0]).toMatchObject({ asignatura: "450002", so: "4" });
    expect(botonesPorSo(residuos).map((b) => b.textContent)).toEqual(["Descargar el .zip del SO 2", "Descargar el .zip del SO 5"]);
  });

  it("El profesor no ve los botones por SO", async () => {
    const docente = { correo: "docente.varias@example.invalid", rol: "PROFESOR" as const, alcance: { tipo: "SECCIONES" as const, carreras: [], asignaturas: [] } };
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, docente),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
      "GET /api/secciones?periodo=2026-1": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-1": json(200, cargasDe410),
      "GET /api/resultados?periodo=2026-1": json(200, resultados410),
    });
    const u = userEvent.setup();
    render(<App />);
    const menu = within(await screen.findByRole("navigation", { name: "Menú principal" }));
    expect(menu.queryByRole("button", { name: /Avance del registro/ })).toBeNull();
    const sinBotones = () => {
      expect(screen.queryAllByRole("button", { name: new RegExp(PREFIJO_DEL_BOTON_POR_SO) })).toEqual([]);
      expect(screen.queryByText(AYUDA_POR_SO)).toBeNull();
    };
    await screen.findByRole("heading", { name: /Mis secciones/ });
    sinBotones();
    await u.click(menu.getByRole("button", { name: "Cargas" }));
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain("GET /api/cargas?periodo=2026-1"));
    sinBotones();
    await u.click(menu.getByRole("button", { name: /logros/i }));
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain("GET /api/resultados?periodo=2026-1"));
    sinBotones();
    // La dirección de P7 lo devuelve a P2 sin pedir la ruta 17 ni la 19.
    window.location.hash = "#/avance";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await screen.findByRole("heading", { name: /Mis secciones/ });
    sinBotones();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("avance") || c.includes("r17.zip"))).toEqual([]);
    window.location.hash = "";
  });
});
