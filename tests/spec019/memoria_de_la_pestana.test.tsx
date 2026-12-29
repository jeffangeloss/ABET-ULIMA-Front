// Spec 019, US-192 (C-188 y C-190), memoria_de_la_pestana.feature. Una pantalla de lista ya vista en la pestaña aparece al
// instante al volver y se actualiza sin aviso. Si la actualización falla, un error pasajero deja lo que se ve y cualquier otro
// 4xx lo borra y dice el detail. La memoria vive solo en el módulo y en la pestaña. Solo datos inventados.
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { Avance } from "../../src/pantallas/Avance";
import { Cargas } from "../../src/pantallas/Cargas";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import { fijarVigente, leer, obtener, olvidarPrecarga, precargar } from "../../src/servicios/precarga";
import { abrirMisSecciones, json, type Respuesta, simularApi } from "../ayudas";
import { avanceAmbiental, cargaRechazada410, resultados410, seccionPublicada, usuarioProfesor } from "../respuestas";
import {
  contar,
  coordinacion,
  docente411,
  FALTA_SUBIR,
  ingresar,
  ingresoQuePoneLaCookie,
  P2_410,
  sinCarga410,
  tardia,
  UN_PERIODO,
  unTurno,
  VENCIDA,
  VER_RECHAZO,
  vigilar,
  vigilarTexto,
} from "./comun";

const acciones = () => ({ alSubir: vi.fn(), alVerResultado: vi.fn() });
const ERROR_INTERNO = "Ocurrió un error interno. Intente de nuevo.";
const ESQUELETO = '[data-componente="esqueleto"]';
const sostenida = () => new Promise<Respuesta>(() => undefined);

/** P2 recordada: la 4 y la 8 sin periodo ya pedidas por una pantalla, así que el montaje siguiente revalida. */
async function recordarP2(secciones = [seccionPublicada]) {
  simularApi({ "GET /api/secciones": json(200, secciones), "GET /api/cargas": json(200, []) });
  await Promise.all([obtener("secciones", undefined), obtener("cargas", undefined)]);
}

/**
 * App del profesor en #/secciones con la 410 de la ruta 4 sin periodo y la ruta 4 de 2026-2 que responde en orden lo que dé
 * `ruta4` (P5 la pide primero y P2 al volver después).
 */
function appDelProfesor(ruta4: (vez: number) => Respuesta | Promise<Respuesta>, primera = [seccionPublicada]) {
  window.history.replaceState(null, "", "#/secciones");
  let vez = 0;
  return simularApi({
    "GET /api/sesion": json(200, usuarioProfesor),
    "GET /api/periodos": json(200, UN_PERIODO),
    "GET /api/secciones": json(200, primera),
    "GET /api/cargas": json(200, []),
    "GET /api/secciones?periodo=2026-2": () => ruta4(++vez),
    "GET /api/cargas?periodo=2026-2": json(200, []),
    "GET /api/resultados?periodo=2026-2": json(200, resultados410),
  });
}

/** Del P2 de la llegada a «Cargas», y de vuelta a «Mis secciones». Devuelve el menú. */
async function irACargas() {
  const u = userEvent.setup();
  const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
  await u.click(menu.getByRole("button", { name: "Cargas" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Cargas" })).toBeInTheDocument();
  return { u, menu };
}

describe("US-192 · Una pantalla ya vista aparece al instante y se actualiza en silencio", () => {
  it("Volver a P2 desde P5 dibuja la tarjeta en el primer render", async () => {
    const vuelta = tardia();
    const { llamadas } = appDelProfesor((vez) => (vez === 1 ? json(200, [seccionPublicada]) : vuelta.ruta()));
    render(<App />);
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    const { u, menu } = await irACargas();
    expect(await screen.findByRole("heading", { level: 2, name: P2_410 })).toBeInTheDocument();
    await unTurno();
    const esqueleto = vigilar(ESQUELETO);
    const secciones = contar(llamadas, "GET /api/secciones?periodo=2026-2");
    const cargas = contar(llamadas, "GET /api/cargas?periodo=2026-2");
    await u.click(menu.getByRole("button", { name: "Mis secciones" }));
    // En el mismo dibujo del clic ya está la tarjeta recordada, con la ruta 4 todavía sostenida.
    expect(screen.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(screen.getByText(P2_410)).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(secciones + 1));
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-2")).toBe(cargas + 1);
    expect(esqueleto.visto).toBe(false);
    esqueleto.parar();
  });

  it.each<{ pantalla: string; rutas: string[]; respuestas: Record<string, Respuesta>; vista: () => ReactElement; texto: string }>([
    {
      pantalla: "P5",
      rutas: ["GET /api/secciones", "GET /api/cargas"],
      respuestas: { "GET /api/secciones": json(200, [seccionPublicada]), "GET /api/cargas": json(200, []) },
      vista: () => <Cargas usuario={usuarioProfesor} alVerResultado={vi.fn()} alReemplazar={vi.fn()} />,
      texto: P2_410,
    },
    {
      pantalla: "P6",
      rutas: ["GET /api/resultados"],
      respuestas: { "GET /api/resultados": json(200, resultados410) },
      vista: () => <MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />,
      texto: "Sección 410 de 450002",
    },
    {
      pantalla: "P7",
      rutas: ["GET /api/avance"],
      respuestas: { "GET /api/avance": json(200, avanceAmbiental) },
      vista: () => <Avance usuario={coordinacion} alVerCarga={vi.fn()} />,
      texto: "450002 Principios de Ingeniería Sostenible",
    },
  ])("Volver a P5, P6 o P7 no muestra el esqueleto ($pantalla)", async ({ rutas, respuestas, vista, texto }) => {
    simularApi(respuestas);
    const primera = render(vista() as ReactElement);
    expect((await screen.findAllByText(texto, { exact: false })).length).toBeGreaterThan(0);
    await unTurno();
    primera.unmount();
    // La cuenta abrió otra pantalla del menú y vuelve con sus rutas sostenidas.
    const { llamadas } = simularApi(Object.fromEntries(rutas.map((r) => [r, sostenida])));
    render(vista() as ReactElement);
    expect(screen.getAllByText(texto, { exact: false }).length).toBeGreaterThan(0);
    expect(document.querySelector(ESQUELETO)).toBeNull();
    // Spec 028, US-388 y US-389. La ruta 36 de P7 del curso y la 38 de la carrera salen con la 17 y no son de las sostenidas.
    await waitFor(() => expect(llamadas.map((l) => l.clave).filter((c) => !/^GET \/api\/(recordatorios|fecha-limite)\?/.test(c))).toEqual(rutas));
  });

  it("La respuesta nueva reemplaza lo dibujado sin mover el foco", async () => {
    const vuelta = tardia();
    appDelProfesor((vez) => (vez === 1 ? json(200, [sinCarga410]) : vuelta.ruta()), [sinCarga410]);
    render(<App />);
    expect(await screen.findByText("Sin carga")).toBeInTheDocument();
    const { u, menu } = await irACargas();
    await unTurno();
    await u.click(menu.getByRole("button", { name: "Mis secciones" }));
    // Primero la 410 «Sin carga» recordada.
    expect(screen.getByText("Sin carga")).toBeInTheDocument();
    const titulo = screen.getByRole("heading", { level: 1, name: "Mis secciones" });
    await waitFor(() => expect(titulo).toHaveFocus());
    await act(async () => vuelta.soltar(json(200, [seccionPublicada])));
    // Después la 410 publicada, con el mismo título enfocado, que no se remontó, y sin ningún aviso del cambio.
    expect(await screen.findByText("Publicada, 11 de 11 filas aceptadas")).toBeInTheDocument();
    expect(screen.queryByText("Sin carga")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Mis secciones" })).toBe(titulo);
    expect(titulo).toHaveFocus();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Con otro periodo no se dibuja lo del periodo anterior", async () => {
    window.history.replaceState(null, "", "#/logros");
    const de2026_1 = tardia();
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2", "2026-1"] }),
      "GET /api/resultados": json(200, resultados410),
      "GET /api/resultados?periodo=2026-1": de2026_1.ruta,
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/secciones?periodo=2026-1": json(200, []),
      "GET /api/cargas?periodo=2026-1": json(200, []),
    });
    render(<App />);
    expect(await screen.findByText("Periodo 2026-2", { exact: false })).toBeInTheDocument();
    await userEvent.setup().selectOptions(screen.getByRole("combobox", { name: "Periodo" }), "2026-1");
    // P6 de 2026-1 no dibuja nada de 2026-2 y espera con su esqueleto.
    expect(screen.queryByText("Periodo 2026-2", { exact: false })).toBeNull();
    expect(screen.queryByText("Sección 410 de 450002", { exact: false })).toBeNull();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    await act(async () => de2026_1.soltar(json(200, { ...resultados410, periodo: "2026-1" })));
    expect(await screen.findByText("Periodo 2026-1", { exact: false })).toBeInTheDocument();
    expect(document.querySelector(ESQUELETO)).toBeNull();
  });

  it("Lo pedido sin periodo sirve para el periodo vigente", async () => {
    simularApi({ "GET /api/secciones": json(200, [seccionPublicada]), "GET /api/cargas": json(200, []) });
    // La precarga del arranque dejó la 4 y la 8 sin periodo y sin consumir, y la ruta 18 dice que el vigente es 2026-2.
    await precargar(["secciones", "cargas"], undefined, { avisar: false });
    fijarVigente(UN_PERIODO.vigente);
    const { llamadas } = simularApi({
      "GET /api/secciones?periodo=2026-2": sostenida,
      "GET /api/cargas?periodo=2026-2": sostenida,
    });
    render(<MisSecciones usuario={usuarioProfesor} periodo="2026-2" {...acciones()} />);
    expect(screen.getByText(P2_410)).toBeInTheDocument();
    await unTurno();
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(0);
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-2")).toBe(0);
  });

  it("P5 espera si en la memoria falta la ruta 8", async () => {
    // P2 de la coordinación ya vista: la ruta 4 en la memoria y la 8 nunca pedida.
    simularApi({ "GET /api/secciones": json(200, [seccionPublicada]) });
    await obtener("secciones", undefined);
    simularApi({ "GET /api/secciones": json(200, [seccionPublicada]), "GET /api/cargas": sostenida });
    render(<Cargas usuario={coordinacion} alVerResultado={vi.fn()} alReemplazar={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    await unTurno();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    expect(screen.queryByText("Sin cargas")).toBeNull();
  });

  it("P2 de la coordinación no lee la ruta 8 de la memoria", async () => {
    simularApi({ "GET /api/secciones": json(200, [sinCarga410]), "GET /api/cargas": json(200, [cargaRechazada410]) });
    await precargar(["secciones", "cargas"], undefined, { avisar: true });
    const { llamadas } = simularApi({ "GET /api/secciones": json(200, [sinCarga410]) });
    render(<MisSecciones usuario={coordinacion} {...acciones()} />);
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    expect(screen.queryByText(FALTA_SUBIR)).toBeNull();
    expect(screen.queryByRole("button", { name: VER_RECHAZO })).toBeNull();
    expect(llamadas.map((l) => l.clave).filter((c) => c.startsWith("GET /api/cargas"))).toEqual([]);
  });

  it.each([
    { status: "0, falla de red", ruta: (): Respuesta => { throw new TypeError("sin red"); } },
    { status: "429", ruta: () => json(429, { detail: "Demasiados pedidos." }) },
    { status: "500", ruta: () => json(500, { detail: ERROR_INTERNO }) },
    { status: "503", ruta: () => json(503, { detail: "El servicio no está disponible." }) },
  ])("Una falla pasajera deja lo dibujado sin mensaje ($status)", async ({ ruta }) => {
    await recordarP2();
    const { llamadas } = simularApi({ "GET /api/secciones": ruta, "GET /api/cargas": json(200, []) });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    expect(screen.getByText(P2_410)).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, "GET /api/secciones")).toBe(1));
    await unTurno();
    expect(screen.getByText(P2_410)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    {
      pantalla: "P7",
      status: 403,
      detail: "Esta página es de la Coordinación.",
      recordar: async () => {
        simularApi({ "GET /api/avance": json(200, avanceAmbiental) });
        await obtener("avance", undefined);
        simularApi({ "GET /api/avance": json(403, { detail: "Esta página es de la Coordinación." }) });
      },
      vista: () => <Avance usuario={coordinacion} alVerCarga={vi.fn()} />,
      texto: "450002 Principios de Ingeniería Sostenible",
    },
    {
      pantalla: "P2",
      status: 422,
      detail: "El periodo no tiene la forma AAAA-C.",
      recordar: async () => {
        await recordarP2();
        simularApi({ "GET /api/secciones": json(422, { detail: "El periodo no tiene la forma AAAA-C." }), "GET /api/cargas": json(200, []) });
      },
      vista: () => <MisSecciones usuario={usuarioProfesor} {...acciones()} />,
      texto: P2_410,
    },
  ])("Otro error 4xx borra lo dibujado y muestra su detail ($pantalla)", async ({ detail, recordar, vista, texto }) => {
    await recordar();
    render(vista() as ReactElement);
    expect(screen.getByText(texto)).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(screen.queryByText(texto)).toBeNull();
  });

  it("Sin nada dibujado, el error sale como hoy", async () => {
    simularApi({ "GET /api/secciones": json(500, { detail: ERROR_INTERNO }), "GET /api/cargas": json(200, []) });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(ERROR_INTERNO);
    expect(document.querySelector(ESQUELETO)).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Un 401 en la actualización lleva a P1 y vacía la memoria", async () => {
    window.history.replaceState(null, "", "#/secciones");
    let sinPeriodo = 0;
    let conPeriodo = 0;
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": json(200, UN_PERIODO),
      "POST /api/sesion": ingresoQuePoneLaCookie(docente411),
      // La 410 la ven P2 y P5 de docente410, y tras el ingreso de docente411 la ruta 4 queda sostenida.
      "GET /api/secciones": () => (++sinPeriodo === 1 ? json(200, [seccionPublicada]) : sostenida()),
      "GET /api/cargas": json(200, []),
      "GET /api/secciones?periodo=2026-2": () => (++conPeriodo === 1 ? json(200, [seccionPublicada]) : conPeriodo === 2 ? json(401, VENCIDA) : sostenida()),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    render(<App />);
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    const { u, menu } = await irACargas();
    await unTurno();
    await u.click(menu.getByRole("button", { name: "Mis secciones" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(VENCIDA.detail);
    expect(leer("secciones", "2026-2")).toBeUndefined();
    expect(leer("secciones", undefined)).toBeUndefined();
    const de410 = vigilarTexto(P2_410);
    await ingresar(docente411.correo);
    expect(await abrirMisSecciones()).toBeInTheDocument();
    await unTurno();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    expect(de410.visto).toBe(false);
    de410.parar();
  });
});

// Casos del diseño de US-192 sin escenario propio en el .feature: la regla de frescura (FR-084) y el periodo del cuerpo de la
// ruta 12 (FR-083).
describe("US-192 · Casos del diseño de la memoria de la pestaña", () => {
  it("Una respuesta que dejó una precarga y que ninguna pantalla vio se entrega sin volver a pedir, y la siguiente vez se revalida", async () => {
    const { llamadas } = simularApi({ "GET /api/resultados": json(200, resultados410) });
    await precargar(["resultados"], undefined, { avisar: true });
    expect(contar(llamadas, "GET /api/resultados")).toBe(1);
    const primera = render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
    expect(screen.getByText("Periodo 2026-2", { exact: false })).toBeInTheDocument();
    await unTurno();
    expect(contar(llamadas, "GET /api/resultados")).toBe(1);
    primera.unmount();
    render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
    expect(screen.getByText("Periodo 2026-2", { exact: false })).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, "GET /api/resultados")).toBe(2));
  });

  it("Una respuesta de la ruta 12 de otro periodo que el pedido no se recuerda", async () => {
    simularApi({ "GET /api/resultados": json(200, resultados410) });
    await precargar(["resultados"], undefined, { avisar: true });
    fijarVigente("2026-2");
    expect(leer("resultados", "2026-2")?.periodo).toBe("2026-2");
    expect(leer("resultados", "2026-1")).toBeUndefined();
    simularApi({ "GET /api/resultados?periodo=2026-1": json(200, resultados410) });
    await precargar(["resultados"], "2026-1", { avisar: true });
    expect(leer("resultados", "2026-1")).toBeUndefined();
    // Con otro vigente, lo pedido sin periodo ya no sirve para 2026-2.
    fijarVigente("2026-1");
    expect(leer("resultados", "2026-2")).toBeUndefined();
  });
});

// Enmienda del 2026-12-10 (revisión de la spec 019, FR-084 y AD-272). Los dos límites de antigüedad de lo recordado, con el reloj
// falso de Vitest, que solo finge Date, así que las promesas y los temporizadores siguen reales.
describe("US-192 · Límites de antigüedad de la memoria de la pestaña", () => {
  const INICIO = new Date("2026-12-10T09:00:00-05:00").getTime();

  it("Una precarga sin consumir se entrega sin volver a pedir solo si llegó hace 30 s o menos", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(INICIO);
      const { llamadas } = simularApi({ "GET /api/resultados": json(200, resultados410) });
      await precargar(["resultados"], undefined, { avisar: true });
      // A los 30 s justos la pantalla la recibe sin pedirla otra vez.
      vi.setSystemTime(INICIO + 30_000);
      expect(await obtener("resultados", undefined)).toEqual(resultados410);
      expect(contar(llamadas, "GET /api/resultados")).toBe(1);
      olvidarPrecarga();
      vi.setSystemTime(INICIO + 60_000);
      await precargar(["resultados"], undefined, { avisar: true });
      expect(contar(llamadas, "GET /api/resultados")).toBe(2);
      // Un milisegundo después de los 30 s cuenta como consumida: se dibuja con lo recordado y se vuelve a pedir.
      vi.setSystemTime(INICIO + 60_000 + 30_001);
      render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
      expect(screen.getByText("Periodo 2026-2", { exact: false })).toBeInTheDocument();
      expect(document.querySelector(ESQUELETO)).toBeNull();
      await waitFor(() => expect(contar(llamadas, "GET /api/resultados")).toBe(3));
    } finally {
      vi.useRealTimers();
    }
  });

  it("La memoria no dibuja lo que llegó hace más de 10 minutos", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(INICIO);
      simularApi({ "GET /api/resultados": json(200, resultados410) });
      await obtener("resultados", undefined);
      // A los 10 minutos justos todavía se dibuja.
      vi.setSystemTime(INICIO + 600_000);
      expect(leer("resultados", undefined)).toEqual(resultados410);
      // Un milisegundo después ya no: la pantalla muestra su esqueleto y pide.
      vi.setSystemTime(INICIO + 600_001);
      expect(leer("resultados", undefined)).toBeUndefined();
      const { llamadas } = simularApi({ "GET /api/resultados": sostenida });
      render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
      expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
      expect(screen.queryByText("Periodo 2026-2", { exact: false })).toBeNull();
      await waitFor(() => expect(contar(llamadas, "GET /api/resultados")).toBe(1));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("ABET-20 · Periodo de la respuesta", () => {
  it("P2 rechaza un periodo distinto al leer por alias", async () => {
    const anterior = { ...resultados410, periodo: "2026-1" };
    simularApi({ "GET /api/resultados": json(200, anterior) });
    await precargar(["resultados"], undefined, { avisar: true });
    expect(leer("resultados", undefined)).toEqual(anterior);

    fijarVigente("2026-2");
    expect(leer("resultados", "2026-2")).toBeUndefined();
  });

  it("F2 mantiene el esqueleto hasta recibir los logros del periodo elegido", async () => {
    window.history.replaceState(null, "", "#/logros");
    const anterior = tardia();
    const vigente = tardia();
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": json(200, UN_PERIODO),
      "GET /api/resultados": anterior.ruta,
      "GET /api/resultados?periodo=2026-2": vigente.ruta,
      "GET /api/secciones?periodo=2026-2": json(200, []),
      "GET /api/cargas?periodo=2026-2": json(200, []),
    });
    const periodoAnterior = vigilarTexto("Periodo 2026-1");
    try {
      render(<App />);
      expect(await screen.findByText("Cargando sus logros…")).toBeInTheDocument();
      await act(async () => anterior.soltar(json(200, { ...resultados410, periodo: "2026-1" })));
      expect(periodoAnterior.visto).toBe(false);
      expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
      expect(leer("resultados", "2026-2")).toBeUndefined();
      expect(vigente.pedidas).toBe(1);
      await act(async () => vigente.soltar(json(200, resultados410)));
      expect(await within(screen.getByRole("main")).findByText("Periodo 2026-2", { exact: false })).toBeInTheDocument();
      expect(periodoAnterior.visto).toBe(false);
    } finally {
      periodoAnterior.parar();
    }
  });

  it("F2 comparte el reintento de avance y descarta también un segundo periodo incorrecto", async () => {
    const anterior = { ...avanceAmbiental, periodo: "2026-1" };
    const reintento = tardia();
    let peticiones = 0;
    simularApi({
      "GET /api/avance?periodo=2026-2": () => (++peticiones === 1 ? json(200, anterior) : reintento.ruta()),
    });
    const lecturas = Promise.allSettled([obtener("avance", "2026-2"), obtener("avance", "2026-2")]);
    await unTurno();
    expect(reintento.pedidas).toBe(1);
    reintento.soltar(json(200, anterior));
    expect((await lecturas).map(({ status }) => status)).toEqual(["rejected", "rejected"]);
    expect(leer("avance", "2026-2")).toBeUndefined();
    expect(peticiones).toBe(2);
  });

  it("F3 conserva lo dibujado al cambiar de periodo con una respuesta en vuelo", async () => {
    window.history.replaceState(null, "", "#/logros");
    const anterior = tardia();
    const vigente = { vigente: "2026-2", periodos: ["2026-2", "2026-1"] };
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": json(200, vigente),
      "GET /api/resultados": anterior.ruta,
      "GET /api/resultados?periodo=2026-1": json(200, { ...resultados410, periodo: "2026-1" }),
      "GET /api/secciones?periodo=2026-2": json(200, []),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/secciones?periodo=2026-1": json(200, []),
      "GET /api/cargas?periodo=2026-1": json(200, []),
    });
    render(<App />);
    expect(await screen.findByText("Cargando sus logros…")).toBeInTheDocument();
    const selector = screen.getByRole("combobox", { name: "Periodo" });
    await userEvent.setup().selectOptions(selector, "2026-1");
    expect(await screen.findByText("Periodo 2026-1", { exact: false })).toBeInTheDocument();
    await act(async () => anterior.soltar(json(200, resultados410)));
    expect(screen.getByText("Periodo 2026-1", { exact: false })).toBeInTheDocument();
    expect(screen.queryByText("Periodo 2026-2", { exact: false })).toBeNull();
    expect(selector).toHaveValue("2026-1");
    expect(contar(llamadas, "GET /api/periodos")).toBe(1);
  });
});
