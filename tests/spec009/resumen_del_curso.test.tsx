import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { json, respuestaAnotada, simularApi } from "../ayudas";
import { avance5643, usuarioCoordinacionCurso, usuarioDocente701 } from "../respuestas";
import { tableroQuimica } from "../respuestas_tablero";

// Escenario @delegado_a_vitest de US-92 que sigue vigente tras la enmienda del 2026-12-09 de la spec 011: el menú y P7 llevan a P8 solo
// para la coordinación. Los demás escenarios de pantalla_resumen_del_curso.feature los retiran US-180 y US-181 (tests/tablero/).

const SESION = "GET /api/sesion";
const PERIODOS = "GET /api/periodos";
const AVANCE = "GET /api/avance?periodo=2026-1";
const TABLERO = "GET /api/tablero";
const UN_PERIODO = { vigente: "2026-2", periodos: ["2026-1"] };

describe("US-92 · El menú y P7 llevan a P8 solo para la coordinación", () => {
  it("Solo la coordinación ve el enlace al resumen del curso en el menú", async () => {
    simularApi({
      [SESION]: json(200, usuarioCoordinacionCurso),
      [PERIODOS]: json(200, UN_PERIODO),
      [AVANCE]: json(200, avance5643),
    });
    const { unmount } = render(<App />);
    const menu = within(await screen.findByRole("navigation", { name: "Menú principal" }));
    expect(menu.getAllByRole("button").map((b) => b.querySelector("[data-rotulo]")?.textContent ?? b.textContent)).toEqual([
      "Mi siguiente paso",
      "Secciones del curso",
      "Cargas",
      "Ver los logros por SO del curso",
      "Avance del registro del curso",
      "Resumen del curso",
      "Histórico por profesor",
    ]);
    unmount();

    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioDocente701),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-1": json(200, []),
    });
    render(<App />);
    const menuDelProfesor = within(await screen.findByRole("navigation", { name: "Menú principal" }));
    expect(menuDelProfesor.queryByRole("button", { name: "Resumen del curso" })).toBeNull();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("tablero"))).toEqual([]);
  });

  it("P7 de la coordinación enlaza cada curso con su P8", async () => {
    const avance = respuestaAnotada(json(200, avance5643));
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioCoordinacionCurso),
      [PERIODOS]: json(200, UN_PERIODO),
      [AVANCE]: avance.ruta,
      [TABLERO]: json(200, tableroQuimica),
    });
    avance.seguir(llamadas);
    const u = userEvent.setup();
    render(<App />);
    // Cambio del 2026-12-19 (spec 025, entrega 2, AD-491): la coordinación llega a P13 y abre P7 desde el menú.
    await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
    await u.click(within(screen.getByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: "Avance del registro del curso" }));
    const curso = await screen.findByRole("region", { name: "5643 Química General" });
    await u.click(within(curso).getByRole("button", { name: "Ver el resumen del curso" }));
    expect(await screen.findByRole("group", { name: "Tablero de Resumen Curso" })).toBeInTheDocument();
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    expect(menu.getByRole("button", { name: "Resumen del curso", current: "page" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/resumen?asignatura=5643");
    // Cambio del 2026-12-18 (spec 026, T795): la coordinación del curso no tiene el mosaico CURSO en su riel (R26-023 y la tabla «Qué ve cada cuenta»),
    // así que el curso del enlace llega elegido sin mosaico, y lo prueba la línea de contexto, que nombra el curso. El tablero se lee con una sola petición.
    expect(document.querySelector('[data-segmentador="CURSO"]')).toBeNull();
    expect(document.querySelector('[data-componente="linea-de-contexto"]')).toHaveTextContent(/^Química General, /);
    // Spec 019, 2026-12-10: tras la llegada, las rutas 4, 8 y 12 salen en segundo plano para el menú (US-194), así que la lista se
    // compara sin ellas. La ruta 28 sigue saliendo una sola vez.
    // Spec 028, FR-367. La ruta 34 de la campana sale al iniciar la sesión en un momento que la prueba no fija, así que se compara sin ella. La ruta 36 de P7 de la coordinación del curso (US-388) tampoco cuenta.
    const sinPrecargaDelMenu = llamadas.map((l) => l.clave).filter((c) => !/^GET \/api\/(secciones|cargas|resultados)\?/.test(c) && c !== "GET /api/avisos" && !c.startsWith("GET /api/recordatorios?"));
    expect(sinPrecargaDelMenu).toEqual([SESION, PERIODOS, AVANCE, TABLERO]);
    // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353): la llegada de la coordinación del curso es P13, que pide la 4 y la 8 sin esperar la
    // ruta 17, porque solo la cuenta con la carrera la pide en la llegada. La espera de esas rutas por la 17 ya no existe.
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-291): la pantalla de llegada del profesor es P13 «Mi siguiente paso».
  // Cambio del 2026-12-18 (spec 026, AD-436 y FR-313): el fragmento #/resumen ya no cae a la llegada con la cuenta del profesor, que abre P8 con sus secciones.
  it("El fragmento #/resumen abre P8 de la coordinación y también el del profesor, sin caer a la llegada", async () => {
    window.history.replaceState(null, "", "#/resumen");
    simularApi({
      [SESION]: json(200, usuarioCoordinacionCurso),
      [PERIODOS]: json(200, UN_PERIODO),
      [TABLERO]: json(200, tableroQuimica),
    });
    const { unmount } = render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Resumen del curso" })).toBeInTheDocument();
    await screen.findByRole("group", { name: "Tablero de Resumen Curso" });
    unmount();

    window.history.replaceState(null, "", "#/resumen");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioDocente701),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-1": json(200, []),
      [TABLERO]: json(200, tableroQuimica),
    });
    render(<App />);
    // R26-001 y AD-453: el profesor lee el título de sus secciones, no «Resumen del curso».
    expect(await screen.findByRole("heading", { level: 1, name: "Resumen de mis secciones" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeNull();
    // El título se dibuja antes de que salga la petición del tablero, así que se espera por ella.
    await waitFor(() => expect(llamadas.map((l) => l.clave).filter((c) => c.includes("tablero"))).not.toEqual([]));
  });
});
