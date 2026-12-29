// Spec 019, US-193 (C-191 y C-192), memoria_que_se_vacia.feature. Lo recordado se olvida al salir, al cambiar de cuenta, con
// cada escritura salga como salga y con todo 401, y nunca llega al almacenamiento del navegador. Guardar el borrador y consultar
// un enlace no lo vacían. Solo datos inventados.
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import {
  alSesionVencida,
  consultarEnlace,
  declarar,
  guardarBorrador,
  listarPeriodos,
  pedir,
  subirExport,
} from "../../src/servicios/api";
import { leer, obtener, precargar } from "../../src/servicios/precarga";
import { rotuloDeLogros, rotuloDeSecciones } from "../../src/servicios/rotulos";
import { abrirMisSecciones, json, ponerCookieCompanera, quitarCookieCompanera, type Respuesta, simularApi } from "../ayudas";
import {
  avanceAmbiental,
  cargaRechazada410,
  constanciaConError,
  constanciaOtraSeccion,
  resultados410,
  seccionPublicada,
  usuarioProfesor,
} from "../respuestas";
import {
  activar,
  contar,
  coordinacion,
  docente411,
  ingresar,
  ingresoQuePoneLaCookie,
  P2_410,
  pegarEnlace,
  sinCarga410,
  tardia,
  UN_PERIODO,
  unTurno,
  VENCIDA,
  vigilarTexto,
} from "./comun";

const acciones = () => ({ alSubir: vi.fn(), alVerResultado: vi.fn() });
const sostenida = () => new Promise<Respuesta>(() => undefined);
const SUBIDA = "POST /api/secciones/1/cargas";
const archivo = () => new File(["export inventado"], "sintetico_20262_450002_410.xlsx");

/**
 * La 4 y la 8 sin periodo en la memoria. Enmienda del 2026-12-10 (revisión de la spec 019): las deja una precarga, sin consumir,
 * así que si la memoria no se vaciara P2 las recibiría sin pedirlas, y contar que la ruta 4 sale otra vez distingue el caso.
 */
async function recordarP2(secciones = [seccionPublicada]) {
  simularApi({ "GET /api/secciones": json(200, secciones), "GET /api/cargas": json(200, []) });
  await precargar(["secciones", "cargas"], undefined, { avisar: true });
  expect(leer("secciones", undefined)).toEqual(secciones);
}

/** P2 vuelve a montarse con la ruta 4 sostenida: devuelve las llamadas para contar si la ruta 4 salió otra vez. */
function volverAP2() {
  const api = simularApi({ "GET /api/secciones": sostenida, "GET /api/cargas": json(200, []) });
  render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
  return api;
}

/** App de docente410 en #/secciones, con su 410 dibujada. Las rutas extra se suman a las de la sesión. */
async function p2DeDocente410(extra: Record<string, Respuesta | ((init: RequestInit | undefined) => Respuesta | Promise<Respuesta>)>) {
  window.history.replaceState(null, "", "#/secciones");
  const api = simularApi({
    "GET /api/periodos": json(200, UN_PERIODO),
    "GET /api/cargas": json(200, []),
    "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    ...extra,
  });
  render(<App />);
  return api;
}

describe("US-193 · La memoria de la pestaña se vacía cuando algo la contradice", () => {
  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Otra cuenta no ve lo que vio la anterior", async () => {
    let veces = 0;
    const deDocente411 = tardia();
    await p2DeDocente410({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": () => (++veces === 1 ? json(200, [seccionPublicada]) : deDocente411.ruta()),
      "DELETE /api/sesion": () => {
        quitarCookieCompanera();
        return json(204);
      },
      "POST /api/sesion": ingresoQuePoneLaCookie(docente411),
    });
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    await userEvent.setup().click(screen.getByRole("button", { name: "Salir" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    const de410 = vigilarTexto(P2_410);
    await ingresar(docente411.correo);
    expect(await abrirMisSecciones()).toBeInTheDocument();
    // El primer render de P2 de docente411 no tiene la 410 y espera con el esqueleto hasta que vuelve la ruta 4.
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    await act(async () => deDocente411.soltar(json(200, [])));
    expect(await screen.findByText("No tiene secciones asignadas en este periodo.")).toBeInTheDocument();
    expect(de410.visto).toBe(false);
    de410.parar();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("La activación de otra cuenta vacía la memoria", async () => {
    let sesiones = 0;
    let secciones = 0;
    const deDocente411 = tardia();
    await p2DeDocente410({
      "GET /api/sesion": () => json(200, ++sesiones === 1 ? usuarioProfesor : docente411),
      "GET /api/secciones": () => (++secciones === 1 ? json(200, [seccionPublicada]) : deDocente411.ruta()),
      "POST /api/activacion/consulta": json(200, { correo: docente411.correo }),
      "POST /api/activacion": ingresoQuePoneLaCookie(docente411),
    });
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    pegarEnlace("#/activar/T2");
    await screen.findByText(docente411.correo);
    const de410 = vigilarTexto(P2_410);
    await activar();
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    await act(async () => deDocente411.soltar(json(200, [])));
    expect(await screen.findByText("No tiene secciones asignadas en este periodo.")).toBeInTheDocument();
    expect(de410.visto).toBe(false);
    de410.parar();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Una respuesta tardía de la cuenta anterior no entra a la memoria", async () => {
    let sesiones = 0;
    let secciones = 0;
    const anterior = tardia();
    const deDocente411 = tardia();
    await p2DeDocente410({
      "GET /api/sesion": () => json(200, ++sesiones === 1 ? usuarioProfesor : docente411),
      // La ruta 4 de docente410 sale con el arranque y sigue en vuelo; la de docente411 sale con su llegada.
      "GET /api/secciones": () => (++secciones === 1 ? anterior.ruta() : deDocente411.ruta()),
      "POST /api/activacion/consulta": json(200, { correo: docente411.correo }),
      "POST /api/activacion": ingresoQuePoneLaCookie(docente411),
    });
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    pegarEnlace("#/activar/T2");
    await screen.findByText(docente411.correo);
    const de410 = vigilarTexto(P2_410);
    await activar();
    expect(await abrirMisSecciones()).toBeInTheDocument();
    await waitFor(() => expect(secciones).toBe(2));
    // Vuelve la lectura de docente410 con la 410: no entra a la memoria ni se dibuja.
    await act(async () => anterior.soltar(json(200, [seccionPublicada])));
    await unTurno();
    expect(leer("secciones", undefined)).toBeUndefined();
    expect(leer("secciones", "2026-2")).toBeUndefined();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    await act(async () => deDocente411.soltar(json(200, [])));
    expect(await screen.findByText("No tiene secciones asignadas en este periodo.")).toBeInTheDocument();
    expect(de410.visto).toBe(false);
    de410.parar();
  });

  it("Tras subir un export, P2 no dibuja «Sin carga»", async () => {
    await recordarP2([sinCarga410]);
    simularApi({ [SUBIDA]: json(201, constanciaConError) });
    await subirExport(1, archivo());
    volverAP2();
    expect(screen.queryByText("Sin carga")).toBeNull();
    expect(screen.queryByText(P2_410)).toBeNull();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
  });

  it("Una lectura que salió antes de la subida no repone la memoria", async () => {
    const lectura = tardia();
    simularApi({ "GET /api/secciones": lectura.ruta, [SUBIDA]: json(201, constanciaConError) });
    // Enmienda del 2026-12-10 (revisión de la spec 019). La lectura en vuelo es una precarga, que guardaría su respuesta sin
    // consumir: si la memoria la repusiera, P2 la recibiría sin pedir y la ruta 4 no saldría otra vez.
    const enVuelo = precargar(["secciones"], undefined, { avisar: true });
    await subirExport(1, archivo());
    lectura.soltar(json(200, [sinCarga410]));
    // La lectura termina, pero la memoria no guarda su respuesta.
    await enVuelo;
    expect(lectura.pedidas).toBe(1);
    expect(leer("secciones", undefined)).toBeUndefined();
    const { llamadas } = volverAP2();
    expect(contar(llamadas, "GET /api/secciones")).toBe(1);
    expect(screen.queryByText("Sin carga")).toBeNull();
  });

  it("Una lectura anterior a la subida no reemplaza una respuesta nueva ya guardada", async () => {
    const anterior = tardia();
    simularApi({ "GET /api/secciones": anterior.ruta, [SUBIDA]: json(201, constanciaConError) });
    const anteriorEnVuelo = precargar(["secciones"], undefined, { avisar: true });
    expect(anterior.pedidas).toBe(1);
    await subirExport(1, archivo());

    const { llamadas } = simularApi({ "GET /api/secciones": json(200, [seccionPublicada]) });
    await precargar(["secciones"], undefined, { avisar: true });
    expect(leer("secciones", undefined)).toEqual([seccionPublicada]);

    anterior.soltar(json(200, [sinCarga410]));
    await anteriorEnVuelo;
    expect(leer("secciones", undefined)).toEqual([seccionPublicada]);
    expect(await obtener("secciones", undefined)).toEqual([seccionPublicada]);
    expect(contar(llamadas, "GET /api/secciones")).toBe(1);
  });

  it.each([
    { respuesta: "201 con la carga PUBLICADA", ruta: (): Respuesta => json(201, constanciaConError) },
    { respuesta: "201 con la carga RECHAZADA", ruta: (): Respuesta => json(201, constanciaOtraSeccion) },
    { respuesta: "422", ruta: (): Respuesta => json(422, { detail: "El archivo no es un export de Blackboard." }) },
    { respuesta: "500", ruta: (): Respuesta => json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }) },
    { respuesta: "sin respuesta, con status 0", ruta: (): Respuesta => { throw new TypeError("sin red"); } },
  ])("Una escritura vacía la memoria salga como salga ($respuesta)", async ({ ruta }) => {
    await recordarP2();
    simularApi({ [SUBIDA]: ruta });
    await subirExport(1, archivo()).catch(() => undefined);
    expect(leer("secciones", undefined)).toBeUndefined();
    expect(leer("cargas", undefined)).toBeUndefined();
    const { llamadas } = volverAP2();
    expect(contar(llamadas, "GET /api/secciones")).toBe(1);
    expect(screen.queryByText(P2_410)).toBeNull();
  });

  it("Declarar vacía la memoria", async () => {
    simularApi({ "GET /api/avance": json(200, avanceAmbiental), "GET /api/secciones": json(200, [seccionPublicada]) });
    await Promise.all([obtener("avance", undefined), obtener("secciones", undefined)]);
    expect(leer("avance", undefined)).toBeDefined();
    simularApi({ "POST /api/cargas/7/mejora/declaracion": json(201, { declarada_en: "2026-12-10T15:10:00-05:00", indicadores: [] }) });
    await declarar(7, 1);
    expect(leer("avance", undefined)).toBeUndefined();
    expect(leer("secciones", undefined)).toBeUndefined();
  });

  it("Guardar el borrador y consultar un enlace no vacían la memoria", async () => {
    await recordarP2();
    simularApi({
      "PUT /api/cargas/7/mejora/borrador": json(200, { version: 1, actualizado_en: "2026-12-10T15:10:00-05:00" }),
      "POST /api/activacion/consulta": json(200, { correo: docente411.correo }),
    });
    await guardarBorrador(7, { version: 0, indicadores: [] });
    await consultarEnlace("T1");
    expect(leer("secciones", undefined)).toEqual([seccionPublicada]);
    volverAP2();
    // Al volver a P2 la tarjeta está en el primer render.
    expect(screen.getByText(P2_410)).toBeInTheDocument();
  });

  it("Un 401 callado también vacía la memoria", async () => {
    await recordarP2();
    const aviso = vi.fn();
    const quitar = alSesionVencida(aviso);
    simularApi({ "GET /api/periodos": json(401, VENCIDA) });
    await listarPeriodos(false).catch(() => undefined);
    quitar();
    expect(leer("secciones", undefined)).toBeUndefined();
    expect(leer("cargas", undefined)).toBeUndefined();
    // Ninguna pantalla recibe un aviso por ese 401.
    expect(aviso).not.toHaveBeenCalled();
  });

  it("Sin la cookie compañera, la memoria no se lee", async () => {
    await recordarP2();
    // Otra pestaña cerró la sesión y el Back borró la cookie compañera.
    quitarCookieCompanera();
    expect(leer("secciones", undefined)).toBeUndefined();
    volverAP2();
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    expect(screen.queryByText(P2_410)).toBeNull();
  });

  it("Ninguna clave de la aplicación queda en el almacenamiento del navegador", async () => {
    window.history.replaceState(null, "", "#/");
    simularApi({
      "GET /api/sesion": json(200, coordinacion),
      "GET /api/periodos": json(200, UN_PERIODO),
      "GET /api/avance?periodo=2026-2": json(200, avanceAmbiental),
      "GET /api/secciones?periodo=2026-2": json(200, [sinCarga410]),
      "GET /api/cargas?periodo=2026-2": json(200, [cargaRechazada410]),
      "GET /api/resultados?periodo=2026-2": json(200, resultados410),
    });
    const cookiesAntes = document.cookie.split(";").map((c) => c.trim().split("=")[0]).sort();
    render(<App />);
    const u = userEvent.setup();
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    await u.click(menu.getByRole("button", { name: rotuloDeSecciones(coordinacion) }));
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await u.click(menu.getByRole("button", { name: "Cargas" }));
    expect(await screen.findByRole("heading", { level: 2, name: P2_410 })).toBeInTheDocument();
    await u.click(menu.getByRole("button", { name: rotuloDeLogros(coordinacion) }));
    expect(await screen.findByRole("heading", { level: 2, name: "Secciones" })).toBeInTheDocument();
    await unTurno();
    // P7, P2, P5 y P6 vistas: nada de sus datos en el almacenamiento, en el historial ni en las cookies.
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    const estado = JSON.stringify(window.history.state ?? {});
    for (const dato of ["450002", "Principios", "seccion_id", "conteo", "carga_id", "periodo"]) expect(estado).not.toContain(dato);
    expect(document.cookie.split(";").map((c) => c.trim().split("=")[0]).sort()).toEqual(cookiesAntes);
  });
});

// Enmienda del 2026-12-10 (revisión de la spec 019, AD-273). La cookie compañera vale «1» para cualquier cuenta, así que otra
// pestaña que sale e ingresa con otra cuenta la deja igual. Al volver a verse después de estar oculta, la pestaña olvida lo
// recordado.
describe("US-193 · Casos del diseño de la memoria que se vacía", () => {
  /** Cambia document.visibilityState y avisa con visibilitychange, como el navegador al cambiar de pestaña. */
  function verPestana(estado: "hidden" | "visible") {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => estado });
    document.dispatchEvent(new Event("visibilitychange"));
  }

  it("P1 descarta lo que llega tras recuperar la visibilidad", async () => {
    const resultado = tardia();
    simularApi({ "GET /api/resultados": resultado.ruta });
    const enVuelo = precargar(["resultados"], undefined, { avisar: true });
    const descriptor = Object.getOwnPropertyDescriptor(document, "visibilityState");
    try {
      verPestana("hidden");
      verPestana("visible");
      resultado.soltar(json(200, resultados410));
      await enVuelo;
      expect(leer("resultados", undefined)).toBeUndefined();

      const nueva = obtener("resultados", undefined);
      expect(resultado.pedidas).toBe(2);
      resultado.soltar(json(200, resultados410));
      expect(await nueva).toEqual(resultados410);
    } finally {
      if (descriptor) Object.defineProperty(document, "visibilityState", descriptor);
      else Reflect.deleteProperty(document, "visibilityState");
    }
  });

  it("Volver a la pestaña tras tenerla oculta vacía la memoria", async () => {
    try {
      const { llamadas } = simularApi({ "GET /api/resultados": json(200, resultados410) });
      await precargar(["resultados"], undefined, { avisar: true });
      // Un aviso de «visible» sin haber estado oculta no vacía nada.
      verPestana("visible");
      expect(leer("resultados", undefined)).toEqual(resultados410);
      verPestana("hidden");
      // Mientras está oculta, lo recordado sigue.
      expect(leer("resultados", undefined)).toEqual(resultados410);
      verPestana("visible");
      expect(leer("resultados", undefined)).toBeUndefined();
      await obtener("resultados", undefined);
      expect(contar(llamadas, "GET /api/resultados")).toBe(2);
    } finally {
      verPestana("visible");
    }
  });

  it("Una pestaña abierta en segundo plano vacía la memoria al verse por primera vez", async () => {
    try {
      // El módulo se carga con la pestaña ya oculta, sin ningún aviso de «hidden» antes.
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      vi.resetModules();
      const fresco = await import("../../src/servicios/precarga");
      simularApi({ "GET /api/resultados": json(200, resultados410) });
      await fresco.precargar(["resultados"], undefined, { avisar: true });
      expect(fresco.leer("resultados", undefined)).toEqual(resultados410);
      verPestana("visible");
      expect(fresco.leer("resultados", undefined)).toBeUndefined();
      fresco.olvidarPrecarga();
    } finally {
      verPestana("visible");
    }
  });

  it("La cookie quitada y repuesta por otra cuenta no revive lo precargado", async () => {
    try {
      // docente410 ingresó en esta pestaña y la precarga del menú dejó su ruta 12 sin consumir.
      const { llamadas } = simularApi({ "GET /api/resultados": json(200, resultados410) });
      await precargar(["resultados"], undefined, { avisar: true });
      // En otra pestaña sale docente410 e ingresa docente411: la cookie compañera se borra y vuelve.
      verPestana("hidden");
      quitarCookieCompanera();
      ponerCookieCompanera();
      verPestana("visible");
      // Al abrir P6 aquí, la ruta 12 sale otra vez con la sesión de docente411 y nada de docente410 se entrega sin pedir.
      expect(leer("resultados", undefined)).toBeUndefined();
      render(<MisLogros usuario={docente411} alVolver={vi.fn()} />);
      expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
      await waitFor(() => expect(contar(llamadas, "GET /api/resultados")).toBe(2));
    } finally {
      verPestana("visible");
    }
  });
});

describe("ABET-20 · Lecturas concurrentes", () => {
  it("P3 conserva la lectura nueva en curso al acabar la antigua", async () => {
    const anterior = tardia();
    const nueva = tardia();
    let lecturas = 0;
    simularApi({
      "GET /api/secciones": () => (++lecturas === 1 ? anterior.ruta() : nueva.ruta()),
      "POST /api/sesion": json(204),
    });
    const precargaAnterior = precargar(["secciones"], undefined, { avisar: true });
    await pedir("/api/sesion", { method: "POST" });
    const precargaNueva = precargar(["secciones"], undefined, { avisar: true });
    anterior.soltar(json(200, [seccionPublicada]));
    await precargaAnterior;
    const consumo = obtener("secciones", undefined);
    for (let n = 0; n < nueva.pedidas; n++) nueva.soltar(json(200, []), n);
    await precargaNueva;
    expect(await consumo).toEqual([]);
    expect(lecturas).toBe(2);
  });
});
