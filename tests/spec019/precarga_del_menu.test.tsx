// Spec 019, US-194 (C-189), precarga_del_menu.feature. Tras la llegada, las otras pantallas de lista del menú se piden en
// segundo plano, una vez por época y periodo, sin rutas de P8 a P10. Una falla no se muestra y un 401 lleva a P1. Solo datos
// inventados.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { declarar } from "../../src/servicios/api";
import { rotuloDeSecciones } from "../../src/servicios/rotulos";
import { abrirMisSecciones, json, quitarCookieCompanera, type Respuesta, simularApi } from "../ayudas";
import { avanceAmbiental, constanciaConError, resultados410, seccionPublicada, usuarioProfesor } from "../respuestas";
import { indicadores410, mejoraVacia, textos410 } from "../respuestas_mejora";
import { claves, contar, coordinacion, ingresar, ingresoQuePoneLaCookie, P2_410, tardia, UN_PERIODO, unTurno, VENCIDA } from "./comun";

type Ruta = Respuesta | ((init: RequestInit | undefined) => Respuesta | Promise<Respuesta>);
const sostenida = () => new Promise<Respuesta>(() => undefined);
const RESULTADOS = "GET /api/resultados?periodo=2026-2";
const ESQUELETO = '[data-componente="esqueleto"]';
/**
 * Enmienda del 2026-12-10 (revisión de la spec 019). Antes de afirmar que algo no salió, se dejan correr dos turnos de la cola de
 * tareas, que alcanzan al setTimeout de la precarga del menú, en lugar de esperar un tiempo fijo.
 */
const dosTurnos = async () => {
  await unTurno();
  await unTurno();
};

/** P1 sin sesión y el ingreso de la cuenta, con la ruta 18 de un periodo y las rutas dadas. */
async function ingresarCon(usuario: { correo: string }, rutas: Record<string, Ruta>) {
  quitarCookieCompanera();
  const api = simularApi({
    "POST /api/sesion": ingresoQuePoneLaCookie(usuario),
    "GET /api/periodos": json(200, UN_PERIODO),
    ...rutas,
  });
  render(<App />);
  await ingresar(usuario.correo);
  return api;
}

const delProfesor = (extra: Record<string, Ruta> = {}) =>
  ingresarCon(usuarioProfesor, {
    "GET /api/secciones": json(200, [seccionPublicada]),
    "GET /api/cargas": json(200, []),
    [RESULTADOS]: json(200, resultados410),
    ...extra,
  });

describe("US-194 · Tras la llegada, las otras pantallas de lista del menú se precargan", () => {
  // Cambio del 2026-12-17 (spec 025, T648/FR-291): la llegada del profesor es P13 «Mi siguiente paso», que lee las rutas 4 y 8 de la memoria.
  it("El profesor abre P6 sin espera tras la llegada", async () => {
    let ruta12: Ruta = json(200, resultados410);
    const { llamadas } = await delProfesor({ [RESULTADOS]: (init) => (typeof ruta12 === "function" ? ruta12(init) : ruta12) });
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await unTurno();
    expect(contar(llamadas, RESULTADOS)).toBe(1);
    // Enmienda del 2026-12-10 (revisión de la spec 019, AD-274). La precarga del menú espera la llegada uniéndose a lo que ya pidió
    // el ingreso, sin repetir la ruta 4 ni la 8 con el periodo.
    expect(contar(llamadas, "GET /api/secciones")).toBe(1);
    expect(contar(llamadas, "GET /api/cargas")).toBe(1);
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(0);
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-2")).toBe(0);
    ruta12 = sostenida;
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    await userEvent.setup().click(menu.getByRole("button", { name: "Ver mis logros por SO" }));
    // P6 dibuja sus logros en el primer render, sin esqueleto ni otra petición de la ruta 12.
    expect(screen.getAllByText("Sección 410 de 450002", { exact: false }).length).toBeGreaterThan(0);
    expect(document.querySelector(ESQUELETO)).toBeNull();
    await unTurno();
    expect(contar(llamadas, RESULTADOS)).toBe(1);
  });

  it("La coordinación precarga P2, P5 y P6 tras su llegada a P13", async () => {
    let ruta4: Ruta = json(200, [seccionPublicada]);
    const { llamadas } = await ingresarCon(coordinacion, {
      "GET /api/avance": json(200, avanceAmbiental),
      "GET /api/secciones?periodo=2026-2": (init) => (typeof ruta4 === "function" ? ruta4(init) : ruta4),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      [RESULTADOS]: json(200, resultados410),
    });
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await unTurno();
    expect(contar(llamadas, "GET /api/secciones?periodo=2026-2")).toBe(1);
    expect(contar(llamadas, "GET /api/cargas?periodo=2026-2")).toBe(1);
    expect(contar(llamadas, RESULTADOS)).toBe(1);
    // Enmienda del 2026-12-10 (AD-274). La ruta 17 de la llegada sale una sola vez, sin repetirse con el periodo.
    expect(contar(llamadas, "GET /api/avance")).toBe(1);
    expect(contar(llamadas, "GET /api/avance?periodo=2026-2")).toBe(0);
    ruta4 = sostenida;
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    await userEvent.setup().click(menu.getByRole("button", { name: rotuloDeSecciones(coordinacion) }));
    expect(screen.getByText(P2_410)).toBeInTheDocument();
    expect(document.querySelector(ESQUELETO)).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("La precarga del menú espera a que responda la llegada", async () => {
    const secciones = tardia();
    const { llamadas } = await delProfesor({ "GET /api/secciones": secciones.ruta });
    expect(await abrirMisSecciones()).toBeInTheDocument();
    await dosTurnos();
    // La ruta 12 no sale mientras la ruta 4 de la llegada no responde.
    expect(contar(llamadas, RESULTADOS)).toBe(0);
    await act(async () => secciones.soltar(json(200, [seccionPublicada])));
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Una escritura durante la llegada no pierde la precarga del menú", async () => {
    const secciones = tardia();
    let pedidasSecciones = 0;
    const { llamadas } = await delProfesor({
      "GET /api/secciones": () => (++pedidasSecciones === 1 ? secciones.ruta() : json(200, [seccionPublicada])),
      "POST /api/cargas/7/mejora/declaracion": json(201, { declarada_en: "2026-12-10T15:10:00-05:00", indicadores: [] }),
    });
    expect(await abrirMisSecciones()).toBeInTheDocument();
    await waitFor(() => expect(secciones.pedidas).toBe(1));
    // Una escritura de la misma sesión sube la época mientras la llegada espera.
    await act(async () => {
      await declarar(7, 1);
    });
    await act(async () => secciones.soltar(json(200, [seccionPublicada])));
    // La llegada se pide de nuevo con la época nueva y el menú sale una sola vez.
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await dosTurnos();
    expect(contar(llamadas, RESULTADOS)).toBe(1);
  });

  it("La precarga del menú no pide las rutas del tablero", async () => {
    const { llamadas } = await ingresarCon(coordinacion, {
      "GET /api/avance": json(200, avanceAmbiental),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/cargas?periodo=2026-2": json(200, []),
      [RESULTADOS]: json(200, resultados410),
    });
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await dosTurnos();
    // Solo salieron el ingreso con su lectura de la ruta 2, la ruta 18, la llegada y las tres rutas del menú: ninguna de P8 a P10 (20, 22 a 25 y 28).
    expect(new Set(claves(llamadas))).toEqual(
      new Set([
        "POST /api/sesion",
        "GET /api/sesion",
        "GET /api/periodos",
        "GET /api/avance",
        // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353): la llegada de la coordinación es P13, que sale con la ruta 18 y pide la 4 y la 8
        // sin periodo, además de la 17 de la carrera.
        "GET /api/secciones",
        "GET /api/cargas",
        "GET /api/secciones?periodo=2026-2",
        "GET /api/cargas?periodo=2026-2",
        RESULTADOS,
        // Spec 028, FR-367. La ruta 34 de la campana, al iniciar la sesión.
        "GET /api/avisos",
      ]),
    );
    expect(claves(llamadas).filter((c) => /tablero|resumen-curso|historico|competencias|r18/.test(c))).toEqual([]);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("La precarga del menú sale una vez por periodo", async () => {
    const { llamadas } = await delProfesor({
      "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2", "2026-1"] }),
      "GET /api/secciones?periodo=2026-1": json(200, []),
      "GET /api/cargas?periodo=2026-1": json(200, []),
      "GET /api/resultados?periodo=2026-1": json(200, { ...resultados410, periodo: "2026-1" }),
    });
    await abrirMisSecciones();
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await userEvent.setup().selectOptions(screen.getByRole("combobox", { name: "Periodo" }), "2026-1");
    expect(await screen.findByText("No tiene secciones asignadas en este periodo.")).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, "GET /api/resultados?periodo=2026-1")).toBe(1));
    await dosTurnos();
    expect(contar(llamadas, "GET /api/resultados?periodo=2026-1")).toBe(1);
    expect(contar(llamadas, RESULTADOS)).toBe(1);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Una falla de la precarga del menú no muestra mensaje", async () => {
    const { llamadas } = await delProfesor({ [RESULTADOS]: json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }) });
    await abrirMisSecciones();
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await dosTurnos();
    expect(screen.queryByRole("alert")).toBeNull();
    // Sin reintento.
    expect(contar(llamadas, RESULTADOS)).toBe(1);
  });

  it("Un 401 de la precarga del menú lleva a P1", async () => {
    await delProfesor({ [RESULTADOS]: json(401, VENCIDA) });
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(VENCIDA.detail);
  });
});

// Enmienda del 2026-12-10 (revisión de la spec 019, AD-259 enmendado). El temporizador de la precarga del menú sale solo si la sesión
// sigue siendo la misma que precargó la llegada: con llegada propia y con la época de los datos anotada antes de precargar.
describe("US-194 · Casos del diseño de la precarga del menú", () => {
  it("La precarga del menú de la sesión anterior no sale en la sesión recuperada por AD-22", async () => {
    window.history.replaceState(null, "", "#/cargas/7");
    const llegada = tardia();
    let veces = 0;
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "POST /api/sesion": ingresoQuePoneLaCookie(usuarioProfesor),
      "GET /api/periodos": json(200, UN_PERIODO),
      // La llegada que precarga el menú tras recargar P4 tarda hasta que la prueba la suelta.
      "GET /api/secciones?periodo=2026-2": llegada.ruta,
      "GET /api/cargas?periodo=2026-2": json(200, []),
      [RESULTADOS]: json(200, resultados410),
      "GET /api/cargas/7": json(200, constanciaConError),
      "GET /api/cargas/7/indicadores": json(200, indicadores410),
      "GET /api/cargas/7/mejora": json(200, mejoraVacia),
      "PUT /api/cargas/7/mejora/borrador": (): Respuesta =>
        ++veces === 1 ? json(401, VENCIDA) : json(200, { version: 1, actualizado_en: "2026-12-10T15:10:00-05:00" }),
    });
    render(<App />);
    const region = await screen.findByRole("region", { name: "Análisis por indicador" });
    await waitFor(() => expect(llegada.pedidas).toBe(1));
    const [causa] = within(region).getAllByRole("textbox");
    fireEvent.change(causa, { target: { value: textos410["5.1"].causa } });
    fireEvent.blur(causa);
    // El guardado recibe 401, P4 queda retenida y el mismo profesor ingresa otra vez.
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    await ingresar(usuarioProfesor.correo);
    expect(await screen.findByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeInTheDocument();
    await waitFor(() => expect(contar(llamadas, "PUT /api/cargas/7/mejora/borrador")).toBe(2));
    // Vuelve tarde la llegada de la sesión anterior: su precarga del menú no sale en la sesión recuperada.
    await act(async () => llegada.soltar(json(200, [seccionPublicada])));
    await unTurno();
    await unTurno();
    expect(contar(llamadas, RESULTADOS)).toBe(0);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("La precarga del menú de la sesión anterior no sale tras salir e ingresar con la misma cuenta", async () => {
    quitarCookieCompanera();
    const primera = tardia();
    const segunda = tardia();
    let veces = 0;
    const { llamadas } = simularApi({
      "POST /api/sesion": ingresoQuePoneLaCookie(usuarioProfesor),
      "DELETE /api/sesion": () => {
        quitarCookieCompanera();
        return json(204);
      },
      "GET /api/periodos": json(200, UN_PERIODO),
      "GET /api/secciones": () => (++veces === 1 ? primera.ruta() : segunda.ruta()),
      "GET /api/cargas": json(200, []),
      [RESULTADOS]: json(200, resultados410),
    });
    render(<App />);
    await ingresar(usuarioProfesor.correo);
    expect(await abrirMisSecciones()).toBeInTheDocument();
    await waitFor(() => expect(primera.pedidas).toBe(1));
    await userEvent.setup().click(screen.getByRole("button", { name: "Salir" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    await ingresar(usuarioProfesor.correo);
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    await waitFor(() => expect(segunda.pedidas).toBe(1));
    // Vuelve tarde la llegada de la primera sesión: su precarga del menú no sale en la segunda.
    await act(async () => primera.soltar(json(200, [seccionPublicada])));
    await unTurno();
    await unTurno();
    expect(contar(llamadas, RESULTADOS)).toBe(0);
    // La llegada de la segunda sesión sí dispara su propia precarga del menú, una sola vez.
    await act(async () => segunda.soltar(json(200, [seccionPublicada])));
    await waitFor(() => expect(contar(llamadas, RESULTADOS)).toBe(1));
    await unTurno();
    expect(contar(llamadas, RESULTADOS)).toBe(1);
  });
});
