// Spec 019, US-190 (C-185, C-187 y C-193), arranque_y_llegada.feature. Al abrir la aplicación con sesión, los datos de la
// pantalla del fragmento salen junto con la ruta 2 y la 18, y al ingresar o activar, los de la pantalla de llegada salen junto
// con la ruta 18. Nada amplía lo que el Front pide ni lo que muestra a cada rol. Solo datos inventados.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { alSesionVencida } from "../../src/servicios/api";
import { leer } from "../../src/servicios/precarga";
import { abrirMisSecciones, json, ponerCookieCompanera, quitarCookieCompanera, type Respuesta, simularApi } from "../ayudas";
import { avanceAmbiental, cargaRechazada410, constanciaConError, resultados410, seccionPublicada, usuarioProfesor } from "../respuestas";
import { indicadores410, mejoraVacia, textos410 } from "../respuestas_mejora";
import {
  activar,
  claves,
  contar,
  coordinacion,
  deLaMemoria,
  docente411,
  FALTA_SUBIR,
  ingresar,
  ingresoQuePoneLaCookie,
  P2_410,
  P2_411,
  pegarEnlace,
  seccion411,
  sinCarga410,
  tardia,
  UN_PERIODO,
  unTurno,
  VENCIDA,
  VER_RECHAZO,
  vigilar,
  vigilarTexto,
} from "./comun";

const SESION = "GET /api/sesion";
const PERIODOS = "GET /api/periodos";
const SECCIONES = "GET /api/secciones";
const CARGAS = "GET /api/cargas";
const pedidasDe = (llamadas: { clave: string }[], prefijo: string) => claves(llamadas).filter((c) => c === prefijo || c.startsWith(`${prefijo}?`)).length;

describe("US-190 · Al abrir la aplicación o al ingresar, los datos de la primera pantalla salen junto con la ruta 18", () => {
  it("La recarga de #/secciones pide las rutas 2, 18, 4 y 8 a la vez", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const sesion = tardia();
    const periodos = tardia();
    const secciones = tardia();
    const cargas = tardia();
    const { llamadas } = simularApi({ [SESION]: sesion.ruta, [PERIODOS]: periodos.ruta, [SECCIONES]: secciones.ruta, [CARGAS]: cargas.ruta });
    const esqueleto = vigilar('[data-componente="esqueleto"]');
    render(<App />);
    // Las cuatro salen en el primer efecto, sin esperar ninguna respuesta, y la 4 y la 8 sin periodo.
    expect(claves(llamadas)).toEqual([SESION, PERIODOS, SECCIONES, CARGAS]);
    // main no muestra nada mientras la ruta 2 y la 18 no responden: solo el «Cargando» oculto.
    const main = screen.getByRole("main");
    expect(main.children).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    secciones.soltar(json(200, [seccionPublicada]));
    cargas.soltar(json(200, []));
    await unTurno();
    expect(main.children).toHaveLength(1);
    expect(esqueleto.visto).toBe(false);
    esqueleto.parar();
  });

  it("P2 dibuja lo precargado sin pedirlo otra vez", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: json(200, [sinCarga410]),
      [CARGAS]: json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    const esqueleto = vigilar('[data-componente="esqueleto"]');
    render(<App />);
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    // Ni la 4 ni la 8 salen otra vez con el periodo vigente, y P2 no pasó por el esqueleto.
    expect(pedidasDe(llamadas, SECCIONES)).toBe(1);
    expect(pedidasDe(llamadas, CARGAS)).toBe(1);
    expect(esqueleto.visto).toBe(false);
    esqueleto.parar();
  });

  it("Con otro periodo elegido, P2 pide el suyo", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: json(200, { vigente: "2026-2", periodos: ["2026-1"] }),
      [SECCIONES]: json(200, [seccionPublicada]),
      [CARGAS]: json(200, []),
      "GET /api/secciones?periodo=2026-1": json(200, [seccion411]),
      "GET /api/cargas?periodo=2026-1": json(200, []),
      "GET /api/resultados?periodo=2026-1": json(200, { ...resultados410, periodo: "2026-1" }),
    });
    const de410 = vigilarTexto(P2_410);
    render(<App />);
    expect(await screen.findByText(P2_411)).toBeInTheDocument();
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-1")).toBe(1);
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-1")).toBe(1);
    // Lo precargado sin periodo es del vigente, 2026-2, y nunca se dibuja en 2026-1.
    expect(de410.visto).toBe(false);
    de410.parar();
  });

  it("Si la ruta 18 falla, P2 usa lo precargado sin periodo", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }),
      [SECCIONES]: json(200, [seccionPublicada]),
      [CARGAS]: json(200, []),
      "GET /api/resultados": json(200, resultados410),
    });
    render(<App />);
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(pedidasDe(llamadas, SECCIONES)).toBe(1);
  });

  it.each([
    { fragmento: "#/secciones", rutas: [SECCIONES, CARGAS] },
    { fragmento: "#/cargas", rutas: [SECCIONES, CARGAS] },
    { fragmento: "#/logros", rutas: ["GET /api/resultados"] },
    { fragmento: "#/avance", rutas: ["GET /api/avance"] },
    { fragmento: "#/resumen", rutas: [] },
    { fragmento: "#/", rutas: [] },
  ])("Cada fragmento precarga solo sus rutas ($fragmento)", ({ fragmento, rutas }) => {
    window.history.replaceState(null, "", `${window.location.pathname}${fragmento}`);
    const sostenidas = Object.fromEntries([SESION, PERIODOS, ...rutas].map((r) => [r, tardia().ruta]));
    const { llamadas } = simularApi(sostenidas);
    render(<App />);
    expect(claves(llamadas)).toEqual([SESION, PERIODOS, ...rutas]);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-291): la llegada del profesor es P13 «Mi siguiente paso».
  it("El profesor con #/avance llega a P2 sin mensaje del 403", async () => {
    window.history.replaceState(null, "", "#/avance");
    const NO_ES_SUYA = "Esta página es de la Coordinación.";
    simularApi({
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/avance": json(403, { detail: NO_ES_SUYA }),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
      // P13 lee las rutas 13 y 14 de la carga pendiente (FR-290).
      "GET /api/cargas/7/indicadores": json(200, indicadores410),
      "GET /api/cargas/7/mejora": json(200, mejoraVacia),
    });
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    await unTurno();
    expect(screen.queryByText(NO_ES_SUYA)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(leer("avance", undefined)).toBeUndefined();
    expect(leer("avance", "2026-2")).toBeUndefined();
  });

  it("La coordinación con #/secciones no recibe las líneas del profesor", async () => {
    window.history.replaceState(null, "", "#/secciones");
    simularApi({
      [SESION]: json(200, coordinacion),
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: json(200, [sinCarga410]),
      [CARGAS]: json(200, [cargaRechazada410]),
      "GET /api/avance?periodo=2026-2": json(200, avanceAmbiental),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    render(<App />);
    const fila = within(await screen.findByRole("listitem"));
    expect(fila.getByText(P2_410)).toBeInTheDocument();
    await unTurno();
    expect(screen.queryByText(FALTA_SUBIR)).toBeNull();
    expect(screen.queryByRole("button", { name: VER_RECHAZO })).toBeNull();
    expect(screen.queryByRole("group", { name: "Camino de la sección" })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-291 y FR-277): la llegada del profesor es P13 «Mi siguiente paso», que espera con la Espera y lee la ruta 4 del periodo vigente.
  it("Con la cookie vencida, nada precargado queda en la memoria", async () => {
    window.history.replaceState(null, "", "#/secciones");
    let secciones = 0;
    let cargas = 0;
    let periodos = 0;
    const despues = tardia();
    simularApi({
      // El Back borra la cookie compañera con el 401 de la ruta 2.
      [SESION]: () => {
        quitarCookieCompanera();
        return json(401, VENCIDA);
      },
      [PERIODOS]: () => (++periodos === 1 ? json(401, VENCIDA) : json(200, UN_PERIODO)),
      [SECCIONES]: () => (++secciones === 1 ? json(401, VENCIDA) : despues.ruta()),
      [CARGAS]: () => (++cargas === 1 ? json(401, VENCIDA) : json(200, [])),
      // P13 lee las rutas 4 y 8 del periodo vigente (FR-277), y la ruta 4 sigue sin responder.
      "GET /api/secciones?periodo=2026-2": despues.ruta,
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "POST /api/sesion": ingresoQuePoneLaCookie(usuarioProfesor),
    });
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    await unTurno();
    // P1 sale sin el aviso de vencimiento, como antes de la spec, y la memoria queda vacía.
    expect(screen.queryByText(VENCIDA.detail)).toBeNull();
    ponerCookieCompanera();
    expect(leer("secciones", undefined)).toBeUndefined();
    expect(leer("cargas", undefined)).toBeUndefined();
    quitarCookieCompanera();
    const de410 = vigilarTexto(P2_410);
    await ingresar(usuarioProfesor.correo);
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    // P13 espera con la Espera de siempre y no con el esqueleto de P2.
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "espera");
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(de410.visto).toBe(false);
    de410.parar();
  });

  it("Una precarga con 401 lleva a P1 al consumirla", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const secciones = tardia();
    simularApi({
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: secciones.ruta,
      [CARGAS]: json(200, []),
    });
    render(<App />);
    // P2 se monta y se une a la ruta 4 del arranque, que salió sin aviso de vencimiento.
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(secciones.pedidas).toBe(1);
    await act(async () => secciones.soltar(json(401, VENCIDA)));
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(VENCIDA.detail);
    // P2 no queda con el 401 escrito como error propio.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Una precarga que falla no queda en la memoria", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const sesion = tardia();
    const { llamadas } = simularApi({
      [SESION]: sesion.ruta,
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }),
      [CARGAS]: json(200, []),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    render(<App />);
    // La ruta 4 precargada volvió con 500 antes de que P2 se monte, y la memoria no guarda el error.
    await unTurno();
    expect(leer("secciones", undefined)).toBeUndefined();
    await act(async () => sesion.soltar(json(200, usuarioProfesor)));
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Con StrictMode, la ruta 4 y la 8 salen una sola vez", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: json(200, [seccionPublicada]),
      [CARGAS]: json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    // La ruta 2 y la 18 salen dos veces, como antes de la spec, pero el segundo efecto se une a la 4 y la 8 en curso.
    expect(pedidasDe(llamadas, SECCIONES)).toBe(1);
    expect(pedidasDe(llamadas, CARGAS)).toBe(1);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("El profesor que ingresa pide la 4 y la 8 junto con la ruta 18", async () => {
    quitarCookieCompanera();
    const periodos = tardia();
    const secciones = tardia();
    const cargas = tardia();
    const { llamadas } = simularApi({
      "POST /api/sesion": ingresoQuePoneLaCookie(usuarioProfesor),
      [PERIODOS]: periodos.ruta,
      [SECCIONES]: secciones.ruta,
      [CARGAS]: cargas.ruta,
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    render(<App />);
    await ingresar(usuarioProfesor.correo);
    await waitFor(() => expect(periodos.pedidas).toBe(1));
    // Las tres esperan juntas: ninguna volvió todavía.
    expect(secciones.pedidas).toBe(1);
    expect(cargas.pedidas).toBe(1);
    expect(claves(llamadas)).not.toContain("GET /api/avance");
    secciones.soltar(json(200, [seccionPublicada]));
    cargas.soltar(json(200, []));
    await act(async () => periodos.soltar(json(200, UN_PERIODO)));
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    await unTurno();
    expect(contar(llamadas, PERIODOS)).toBe(1);
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(0);
  });

  it("La coordinación que ingresa pide la ruta 17 junto con la ruta 18", async () => {
    quitarCookieCompanera();
    const periodos = tardia();
    const avance = tardia();
    const { llamadas } = simularApi({
      "POST /api/sesion": ingresoQuePoneLaCookie(coordinacion),
      [PERIODOS]: periodos.ruta,
      "GET /api/avance": avance.ruta,
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    render(<App />);
    await ingresar(coordinacion.correo);
    await waitFor(() => expect(periodos.pedidas).toBe(1));
    expect(avance.pedidas).toBe(1);
    // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353 y AD-491): la llegada de la coordinación es P13, que sale con la ruta 18 y pide la 4, la 8
    // y la 17 sin periodo; la 12 y las rutas del tablero siguen sin salir.
    expect(claves(llamadas).filter((c) => /resultados|tablero/.test(c))).toEqual([]);
    await act(async () => periodos.soltar(json(200, UN_PERIODO)));
    // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353 y AD-491): la llegada de la coordinación es P13, que pide la 4 y la 8 junto con la
    // ruta 17 de la carrera, así que las tres salen juntas con el periodo y la 17 no espera por ellas.
    await waitFor(() => expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(1));
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-2")).toBe(1);
    await act(async () => avance.soltar(json(200, avanceAmbiental)));
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(1);
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-2")).toBe(1);
    expect(contar(llamadas, "GET /api/avance")).toBe(1);
    expect(contar(llamadas, "GET /api/avance?periodo=2026-2")).toBe(0);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("La cuenta que se activa pide su llegada junto con la ruta 18", async () => {
    quitarCookieCompanera();
    window.history.replaceState(null, "", "#/activar/T1");
    const periodos = tardia();
    const secciones = tardia();
    const cargas = tardia();
    const { llamadas } = simularApi({
      "POST /api/activacion/consulta": json(200, { correo: usuarioProfesor.correo }),
      "POST /api/activacion": ingresoQuePoneLaCookie(usuarioProfesor),
      [SESION]: json(200, usuarioProfesor),
      [PERIODOS]: periodos.ruta,
      [SECCIONES]: secciones.ruta,
      [CARGAS]: cargas.ruta,
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    // App lee el enlace de la dirección al cargar su módulo, así que se carga otra vez con la dirección de P11.
    vi.resetModules();
    const { App: AppDeP11 } = await import("../../src/App");
    render(<AppDeP11 />);
    await screen.findByText(usuarioProfesor.correo);
    await activar();
    await waitFor(() => expect(periodos.pedidas).toBe(1));
    // Las tres esperan juntas: ninguna volvió todavía.
    expect(secciones.pedidas).toBe(1);
    expect(cargas.pedidas).toBe(1);
    secciones.soltar(json(200, [seccionPublicada]));
    cargas.soltar(json(200, []));
    await act(async () => periodos.soltar(json(200, UN_PERIODO)));
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(0);
    expect(within(screen.getByRole("banner")).getByText(usuarioProfesor.correo)).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-290): el conteo del menú «Mi siguiente paso» vuelve a leer la ruta 4 tras el ingreso, y la prueba abre P2 desde el menú.
  it("El mismo profesor que recupera P4 no precarga nada", async () => {
    window.history.replaceState(null, "", "#/");
    let veces = 0;
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioProfesor),
      "POST /api/sesion": json(200, usuarioProfesor),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
      "GET /api/cargas/7": json(200, constanciaConError),
      "GET /api/cargas/7/indicadores": json(200, indicadores410),
      "GET /api/cargas/7/mejora": json(200, mejoraVacia),
      "PUT /api/cargas/7/mejora/borrador": (): Respuesta =>
        ++veces === 1 ? json(401, VENCIDA) : json(200, { version: 1, actualizado_en: "2026-12-10T15:10:00-05:00" }),
    });
    render(<App />);
    await abrirMisSecciones();
    const fila = within(await screen.findByRole("listitem"));
    await unTurno();
    fireEvent.click(fila.getByRole("button", { name: "Ver resultado" }));
    const region = await screen.findByRole("region", { name: "Análisis por indicador" });
    const [causa] = within(region).getAllByRole("textbox");
    fireEvent.change(causa, { target: { value: textos410["5.1"].causa } });
    fireEvent.blur(causa);
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    const antes = deLaMemoria(llamadas);
    await ingresar(usuarioProfesor.correo);
    // P4 vuelve con su texto y el guardado se reintenta.
    expect(await screen.findByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeInTheDocument();
    expect(causa).toHaveValue(textos410["5.1"].causa);
    await waitFor(() => expect(contar(llamadas, "PUT /api/cargas/7/mejora/borrador")).toBe(2));
    // Enmienda del 2026-12-10 (revisión de la spec 019). Dos turnos de la cola de tareas en lugar de 50 ms fijos, para que el
    // temporizador de la precarga del menú haya podido correr.
    await unTurno();
    await unTurno();
    // Ninguna ruta de la memoria salió tras el ingreso: ni la llegada ni el menú. La excepción es la ruta 4 del conteo de «Mi siguiente paso»,
    // que el menú calcula otra vez con la época nueva del ingreso (spec 025, FR-290).
    expect(deLaMemoria(llamadas)).toEqual([...antes, "GET /api/secciones?periodo=2026-2"]);
  });
});

describe("ABET-20 · Respuestas de arranque en desorden", () => {
  it("F1 avisa una sola vez si el 401 llega antes de montar P2", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const sesion = tardia();
    const { llamadas } = simularApi({
      [SESION]: sesion.ruta,
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: json(401, VENCIDA),
      [CARGAS]: json(401, VENCIDA),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    const aviso = vi.fn();
    const quitar = alSesionVencida(aviso);
    try {
      render(<App />);
      await unTurno();
      expect(aviso).not.toHaveBeenCalled();
      await act(async () => sesion.soltar(json(200, usuarioProfesor)));
      expect(aviso).toHaveBeenCalledExactlyOnceWith(VENCIDA.detail);
      expect(screen.getByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
      expect(screen.getAllByText(VENCIDA.detail)).toHaveLength(1);
      expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(0);
    } finally {
      quitar();
    }
  });

  it("F1 no lleva a otra cuenta el 401 del arranque", async () => {
    window.history.replaceState(null, "", "#/secciones");
    const sesion = tardia();
    const secciones = tardia();
    const { llamadas } = simularApi({
      [SESION]: () => (sesion.pedidas === 0 ? sesion.ruta() : json(200, docente411)),
      [PERIODOS]: json(200, UN_PERIODO),
      [SECCIONES]: secciones.ruta,
      [CARGAS]: () => (secciones.pedidas === 1 ? json(401, VENCIDA) : json(200, [])),
      "GET /api/secciones?periodo=2026-2": json(200, [seccion411]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
      "POST /api/activacion/consulta": json(200, { correo: docente411.correo }),
      "POST /api/activacion": ingresoQuePoneLaCookie(docente411),
    });
    render(<App />);
    await unTurno();
    pegarEnlace("#/activar/T2");
    await screen.findByText(docente411.correo);
    await activar();
    await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
    await act(async () => {
      sesion.soltar(json(200, usuarioProfesor), 0);
      secciones.soltar(json(401, VENCIDA), 0);
    });
    expect(contar(llamadas, SECCIONES)).toBeGreaterThan(1);
    await act(async () => secciones.soltar(json(200, [seccion411]), 1));
    expect(screen.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    expect(screen.queryByText(VENCIDA.detail)).toBeNull();
  });

  it.each([docente411, usuarioProfesor])("F3 los periodos tardíos no cambian el alias tras activar $correo", async (cuenta) => {
    window.history.replaceState(null, "", "#/secciones");
    const periodosA = tardia();
    let sesiones = 0;
    let periodos = 0;
    let secciones = 0;
    simularApi({
      [SESION]: () => json(200, ++sesiones === 1 ? usuarioProfesor : cuenta),
      [PERIODOS]: () => (++periodos === 1 ? periodosA.ruta() : json(200, { vigente: "2026-2", periodos: ["2026-2", "2026-1"] })),
      [SECCIONES]: () => json(200, ++secciones === 1 ? [] : [seccion411]),
      [CARGAS]: json(200, []),
      "GET /api/secciones?periodo=2026-2": json(200, [seccion411]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
      "POST /api/activacion/consulta": json(200, { correo: cuenta.correo }),
      "POST /api/activacion": ingresoQuePoneLaCookie(cuenta),
    });
    render(<App />);
    await unTurno();
    pegarEnlace("#/activar/T2");
    await screen.findByText(cuenta.correo);
    await activar();
    expect(periodos).toBe(2);
    await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
    expect(leer("secciones", "2026-2")).toEqual([seccion411]);
    expect(leer("secciones", "2026-1")).toBeUndefined();
    await act(async () => periodosA.soltar(json(200, { vigente: "2026-1", periodos: ["2026-1"] })));
    expect(leer("secciones", "2026-1")).toBeUndefined();
    expect(leer("secciones", "2026-2")).toEqual([seccion411]);
    expect(screen.getByRole("combobox", { name: "Periodo" })).toHaveValue("2026-2");
  });
});
