import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App, haySesionMarcada } from "../src/App";
import { abrirMisSecciones, json, ponerCookieCompanera, quitarCookieCompanera, simularApi, type Respuesta } from "./ayudas";
import {
  avanceAmbiental,
  cargaRechazada410,
  cargasDe410,
  cargaVigente410,
  constanciaConError,
  constanciaReemplazada,
  constanciaSinColumna,
  constanciaVigenteQueReemplaza,
  resultados410,
  resultadosDelCoordinador,
  seccionPublicada,
  seccionSinCarga,
  usuarioCoordinador,
  usuarioProfesor,
} from "./respuestas";
import { indicadores410, mejoraVacia } from "./respuestas_mejora";

describe("App", () => {
  it("sin sesión muestra P1", async () => {
    simularApi({ "GET /api/sesion": json(401, { detail: "La sesión venció. Ingrese otra vez." }) });
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("con sesión muestra P2 con el correo y el botón para salir", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
    });
    render(<App />);
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(screen.getByText("docente410@example.invalid")).toBeInTheDocument();
  });

  it("un 401 en otra ruta devuelve a P1 con el aviso de sesión vencida", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(401, { detail: "La sesión venció. Ingrese otra vez." }),
    });
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("La sesión venció. Ingrese otra vez.");
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("cerrar sesión llama a DELETE y vuelve a P1", async () => {
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, []),
      "DELETE /api/sesion": json(204),
    });
    render(<App />);
    await abrirMisSecciones();
    await userEvent.click(screen.getByRole("button", { name: "Salir" }));
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toContain("DELETE /api/sesion");
  });

  it("un 401 tardío tras «Salir» no deja el aviso de sesión vencida en P1", async () => {
    let soltar!: (r: ReturnType<typeof json>) => void;
    const tardia = new Promise<ReturnType<typeof json>>((ok) => (soltar = ok));
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": () => tardia,
      "DELETE /api/sesion": json(204),
    });
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Salir" }));
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toContain("DELETE /api/sesion");
    soltar(json(401, { detail: "La sesión venció. Ingrese otra vez." }));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("recorre P1, P2, P3 y P4 con el export del rechazo de la fila 3 sin guardar nada en el navegador", async () => {
    simularApi({
      "GET /api/sesion": json(401, { detail: "La sesión venció. Ingrese otra vez." }),
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionSinCarga]),
      "POST /api/secciones/2/cargas": json(201, constanciaConError),
    });
    const u = userEvent.setup();
    render(<App />);
    await u.type(await screen.findByLabelText("Correo institucional"), "docente410@example.invalid");
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    await abrirMisSecciones();
    const fila = (await screen.findAllByRole("listitem"))[0];
    await u.click(within(fila).getByRole("button", { name: "Subir export" }));
    await u.upload(
      await screen.findByLabelText("Export de Blackboard (.xlsx, .csv o .xls, hasta 1 MB)"),
      new File(["x"], "export_inventado_412.xlsx"),
    );
    await u.click(screen.getByRole("button", { name: "Subir" }));
    expect(await screen.findByText("11 filas leídas, 10 aceptadas y 1 rechazada")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Avisos" })).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });
  it("sin sesión la cabecera no ofrece «Mis secciones» ni «Cargas»", async () => {
    simularApi({ "GET /api/sesion": json(401, { detail: "La sesión venció. Ingrese otra vez." }) });
    render(<App />);
    await screen.findByRole("heading", { name: "Ingreso" });
    expect(screen.queryByRole("button", { name: "Mis secciones" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cargas" })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("con sesión la cabecera lleva de P2 a P5 y de vuelta", async () => {
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas": json(200, cargasDe410),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    const cabecera = screen.getByRole("banner");
    await u.click(within(cabecera).getByRole("button", { name: "Cargas" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Cargas" })).toBeInTheDocument();
    expect(await screen.findByText("Carga 11")).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toContain("GET /api/cargas");
    await u.click(within(cabecera).getByRole("button", { name: "Mis secciones" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("«Reemplazar carga» de P5 abre P3 en modo reemplazo y la primera subida manda reemplaza", async () => {
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas": json(200, cargasDe410),
      "POST /api/secciones/1/cargas?reemplaza=11": json(201, { ...constanciaVigenteQueReemplaza, carga_id: 12, reemplaza_carga_id: 11 }),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    await u.click(screen.getByRole("button", { name: "Cargas" }));
    const li = (await screen.findByText("Carga 11")).closest("li") as HTMLElement;
    await u.click(within(li).getByRole("button", { name: "Reemplazar carga" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Subir export" })).toBeInTheDocument();
    expect(screen.getByText("Reemplaza a la carga 11, la publicada de esta sección.")).toBeInTheDocument();
    expect(screen.getByText("450002 Principios de Ingeniería Sostenible, sección 410, 2026-2")).toBeInTheDocument();
    await u.upload(
      screen.getByLabelText("Export de Blackboard (.xlsx, .csv o .xls, hasta 1 MB)"),
      new File(["x"], "sintetico_20262_450002_410.xlsx"),
    );
    await u.click(screen.getByRole("button", { name: "Subir" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeInTheDocument();
    expect(llamadas.filter((l) => l.clave.startsWith("POST")).map((l) => l.clave)).toEqual([
      "POST /api/secciones/1/cargas?reemplaza=11",
    ]);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("«Subir export» de P2 abre P3 sin modo reemplazo", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    const fila = (await screen.findAllByRole("listitem"))[0];
    await u.click(within(fila).getByRole("button", { name: "Subir export" }));
    await screen.findByRole("heading", { level: 1, name: "Subir export" });
    expect(screen.queryByText(/Reemplaza a la carga/)).toBeNull();
    // US-60: el apartado «Antes de subir» llega con los PI de la fila elegida en P2.
    expect(within(screen.getByRole("region", { name: "Antes de subir" })).getAllByRole("listitem")[0]).toHaveTextContent(
      "En Blackboard, una columna por Indicador de Desempeño (PI), con los nombres ABET SO5.1, ABET SO5.2 y ABET SO5.3.",
    );
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("«Ver constancia» de P5 abre P4 con la carga reemplazada y su sucesora", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas": json(200, cargasDe410),
      "GET /api/cargas/10": json(200, constanciaReemplazada),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    await u.click(screen.getByRole("button", { name: "Cargas" }));
    const li = (await screen.findByText("Carga 10")).closest("li") as HTMLElement;
    await u.click(within(li).getByRole("button", { name: "Ver resultado" }));
    expect(await screen.findByText("La carga 11 la reemplaza, así que esta carga no tiene R-17.")).toBeInTheDocument();
  });

  // Spec 004, la pantalla P6 y sus enlaces (escenarios @delegado_a_vitest de resultados.feature del Back).

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("la cabecera ofrece una sola vez «Ver mis logros por SO», que abre P6, y P6 vuelve a P2 con «Volver»", async () => {
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/resultados": json(200, resultados410),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    const fila = (await screen.findAllByRole("listitem"))[0];
    expect(within(fila).getByRole("button", { name: "Subir export" })).toBeInTheDocument();
    expect(within(fila).getByRole("button", { name: "Ver resultado" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Ver mis logros por SO" })).toHaveLength(1);
    await u.click(within(screen.getByRole("banner")).getByRole("button", { name: "Ver mis logros por SO" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)" })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "SO 5" })).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toContain("GET /api/resultados");
    await u.click(screen.getByRole("button", { name: "Volver" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("P4 de una carga publicada ofrece también el enlace a P6", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas/7": json(200, constanciaConError),
      "GET /api/cargas/7/indicadores": json(200, indicadores410),
      "GET /api/cargas/7/mejora": json(200, mejoraVacia),
      "GET /api/resultados": json(200, resultados410),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    const fila = (await screen.findAllByRole("listitem"))[0];
    // P2 sigue sin porcentajes (invariante 8 de ADR-008, con la enmienda de ADR-009).
    expect(screen.getByRole("main").textContent).not.toContain("%");
    await u.click(within(fila).getByRole("button", { name: "Ver resultado" }));
    await screen.findByText("11 filas leídas, 10 aceptadas y 1 rechazada");
    const enP4 = within(screen.getByRole("main")).getByRole("button", { name: "Ver mis logros por SO" });
    // Desde la spec 005, P4 muestra los porcentajes de la ruta 13 en «Cómo va su sección» (J-35, que cambia el invariante 8
    // de ADR-008).
    expect(await screen.findByRole("region", { name: "Cómo va su sección" })).toHaveTextContent("63,6 %");
    await u.click(enP4);
    expect(await screen.findByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)" })).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("P4 de una carga que no está publicada no ofrece el enlace a P6", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [{ ...seccionSinCarga, seccion_id: 1, numero: "410", asignatura: seccionPublicada.asignatura }]),
      "GET /api/cargas": json(200, [cargaRechazada410, { ...cargaRechazada410, carga_id: 8 }]),
      "GET /api/cargas/9": json(200, { ...constanciaSinColumna, carga_id: 9 }),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    const fila = (await screen.findAllByRole("listitem"))[0];
    expect(within(fila).getByRole("button", { name: "Subir export" })).toBeEnabled();
    await u.click(within(fila).getByRole("button", { name: "Ver por qué se rechazó" }));
    expect(await screen.findByText("Esta carga no tiene R-17.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Constancia" })).toHaveTextContent(constanciaSinColumna.nombre_archivo);
    expect(within(screen.getByRole("main")).queryByRole("button", { name: "Ver mis logros por SO" })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("un 401 en P6 vuelve a P1 con el aviso de sesión vencida", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/resultados": json(401, { detail: "La sesión venció. Ingrese otra vez." }),
    });
    const u = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
    await u.click(screen.getByRole("button", { name: "Ver mis logros por SO" }));
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("La sesión venció. Ingrese otra vez.");
  });

  // Cambio del 2026-11-23 (T046 de la spec 008). El coordinador llega a P7 «Avance del registro» (J-46 de la spec 007,
  // SC-002), así que la prueba espera P7 marcada en el menú y no P2.
  it("el coordinador abre P6 con «Ver los logros por SO de la carrera»", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioCoordinador),
      "GET /api/avance": json(200, avanceAmbiental),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/resultados": json(200, resultadosDelCoordinador),
    });
    const u = userEvent.setup();
    render(<App />);
    // Cambio del 2026-12-19 (spec 025, entrega 2, AD-491): la coordinación llega a P13 y abre P7 desde el menú.
    await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
    await userEvent.click(within(await screen.findByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: "Avance del registro" }));
    await screen.findByRole("heading", { level: 1, name: "Avance del registro" });
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    expect(menu.getAllByRole("button", { current: "page" })).toEqual([menu.getByRole("button", { name: "Avance del registro" })]);
    expect(menu.getByRole("button", { name: "Cargas" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver mis logros por SO" })).toBeNull();
    await u.click(within(screen.getByRole("banner")).getByRole("button", { name: "Ver los logros por SO de la carrera" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Logros por Student Outcome (SO) de la carrera" })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Secciones" })).toBeInTheDocument();
  });

  // US-63, esquema «La cabecera nombra lo que ve cada cuenta» de rotulos_por_cuenta.feature. Cambio del 2026-11-23 (T046 de
  // la spec 008). Desde la etapa B el coordinador llega a P7 y su menú suma «Avance del registro» después de los tres
  // botones del esquema (desde el 2026-12-14, pedido de Jefferson: el menú sigue el orden de llenado) (US-65 de la spec 007) y, desde la spec 009, «Resumen del curso» (y, desde la 011, «Histórico por profesor» y, solo con alcance CARRERA, «Competencias por nivel»), así que la prueba abre P2 desde el menú antes de mirar su título.
  // Cambio del 2026-12-17 (spec 025, T648/FR-288): el menú del profesor suma «Mi siguiente paso» primero y no quita ninguna entrada; el del coordinador que no dicta no cambia.
  it.each([
    { usuario: usuarioProfesor, primera: ["Mi siguiente paso"], coordinacion: ["Resumen de mis secciones", "Histórico de mis secciones"], secciones: "Mis secciones", logros: "Ver mis logros por SO", otro: "Secciones de la carrera" },
    { usuario: usuarioCoordinador, primera: ["Mi siguiente paso"], coordinacion: ["Avance del registro", "Resumen de la carrera", "Histórico por curso", "Competencias por nivel del curso en el plan"], secciones: "Secciones de la carrera", logros: "Ver los logros por SO de la carrera", otro: "Mis secciones" },
  ])("con el rol $usuario.rol la cabecera dice «$secciones», «Cargas» y «$logros», y P2 lleva el título de su botón", async ({ usuario, primera, coordinacion, secciones, logros, otro }) => {
    simularApi({
      "GET /api/sesion": json(200, usuario),
      "GET /api/secciones": json(200, []),
      "GET /api/avance": json(200, { ...avanceAmbiental, conteo: { ...avanceAmbiental.conteo, secciones: 0 }, secciones: [] }),
    });
    const u = userEvent.setup();
    render(<App />);
    const menu = within(await screen.findByRole("navigation", { name: "Menú principal" }));
    expect(menu.getAllByRole("button").map((b) => b.querySelector("[data-rotulo]")?.textContent ?? b.textContent)).toEqual([...primera, secciones, "Cargas", logros, ...coordinacion]);
    await u.click(menu.getByRole("button", { name: secciones }));
    expect(await screen.findByRole("heading", { level: 1, name: secciones })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: otro })).toBeNull();
    expect(screen.queryByRole("heading", { name: otro })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("US-63 marca solo la pantalla abierta en el menú del profesor, incluso al entrar y salir de P3 y P4", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas": json(200, cargasDe410),
      "GET /api/cargas/7": json(200, constanciaConError),
      "GET /api/resultados": json(200, resultados410),
    });
    const u = userEvent.setup();
    render(<App />);
    await abrirMisSecciones();
    const nav = screen.getByRole("navigation", { name: "Menú principal" });
    // Un span solo admite contenido de frase, y nav es contenido de flujo.
    expect(nav.closest("span")).toBeNull();
    const menu = within(nav);
    function comprobarActual(nombre?: string) {
      const marcados = Array.from(nav.querySelectorAll("[aria-current]"));
      if (nombre) {
        expect(marcados).toEqual([menu.getByRole("button", { name: nombre, current: "page" })]);
      } else {
        expect(marcados).toHaveLength(0);
      }
    }
    comprobarActual("Mis secciones");
    await u.click(await screen.findByRole("button", { name: "Subir export" }));
    expect(screen.getByRole("heading", { name: "Subir export" })).toBeInTheDocument();
    comprobarActual();
    await u.click(screen.getByRole("button", { name: "Volver a mis secciones" }));
    await u.click(await screen.findByRole("button", { name: "Ver resultado" }));
    expect(await screen.findByRole("region", { name: "Constancia" })).toBeInTheDocument();
    comprobarActual();
    await u.click(menu.getByRole("button", { name: "Ver mis logros por SO" }));
    expect(await screen.findByRole("region", { name: "SO 5" })).toBeInTheDocument();
    comprobarActual("Ver mis logros por SO");
    await u.click(menu.getByRole("button", { name: "Cargas" }));
    expect(await screen.findByText("Carga 11")).toBeInTheDocument();
    comprobarActual("Cargas");
  });

  it("US-62 muestra el resultado del reemplazo rechazado de la carga 7 sin afirmar que la sección perdió su publicación", async () => {
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas": json(200, [{ ...cargaVigente410, carga_id: 7, reemplaza_carga_id: null }]),
      "POST /api/secciones/1/cargas?reemplaza=7": json(201, { ...constanciaSinColumna, carga_id: 12 }),
    });
    const u = userEvent.setup();
    render(<App />);
    await u.click(await screen.findByRole("button", { name: "Cargas" }));
    await u.click(await screen.findByRole("button", { name: "Reemplazar carga" }));
    await u.upload(screen.getByLabelText(/^Export de Blackboard/), new File(["inventado"], "export_inventado_410.xlsx"));
    await u.click(screen.getByRole("button", { name: "Subir" }));
    expect(await screen.findByText("Rechazada")).toBeInTheDocument();
    expect(screen.getByText("Esta carga no tiene R-17.")).toBeInTheDocument();
    expect(screen.queryByText("No hay una carga publicada para esta sección")).toBeNull();
    expect(llamadas.map((l) => l.clave)).not.toContain("GET /api/cargas/12");
  });
});

// ADR-004, enmienda del 2026-12-07. El Back pone la cookie compañera abet_hay_sesion=1 junto a abet_sesion. Sin ella, P1
// sale en el primer render sin pedir la ruta 2. Con ella, la ruta 2 y la 18 salen juntas y main queda vacío hasta que
// responden, sin el «Cargando» del arranque ni el salto de «Cargando» a P1.
describe("App, arranque con la cookie compañera", () => {
  const SIN_SESION = { detail: "La sesión venció. Ingrese otra vez." };
  const UN_PERIODO = { vigente: "2026-2", periodos: ["2026-2"] };
  const periodosPedidos = (llamadas: { clave: string }[]) => llamadas.filter((l) => l.clave === "GET /api/periodos").length;
  /** main sin nada a la vista: solo el «Cargando» oculto para el lector de pantalla y aria-busy. */
  const esperaInvisible = (main: HTMLElement) => {
    expect(main).toHaveAttribute("aria-busy", "true");
    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent("Cargando");
    expect(aviso).toHaveClass("sr-only");
    expect(main.children).toHaveLength(1);
  };

  it("haySesionMarcada lee solo abet_hay_sesion=1", () => {
    quitarCookieCompanera();
    expect(haySesionMarcada()).toBe(false);
    document.cookie = "otra_abet_hay_sesion=1; path=/";
    ponerCookieCompanera("0");
    expect(haySesionMarcada()).toBe(false);
    ponerCookieCompanera();
    expect(haySesionMarcada()).toBe(true);
    document.cookie = "otra_abet_hay_sesion=; max-age=0; path=/";
  });

  it("sin la cookie, P1 sale en el primer render con el foco en su título y sin pedir nada a la API", () => {
    quitarCookieCompanera();
    const { falso } = simularApi({});
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Ingreso" })).toHaveFocus();
    expect(falso).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("con la cookie, la ruta 2 y la 18 salen juntas y main no muestra nada, solo el aviso para el lector, hasta que llega P2", async () => {
    let soltarSesion: (r: Respuesta) => void = () => undefined;
    let soltarPeriodos: (r: Respuesta) => void = () => undefined;
    const { llamadas } = simularApi({
      "GET /api/sesion": () => new Promise<Respuesta>((ok) => (soltarSesion = ok)),
      "GET /api/periodos": () => new Promise<Respuesta>((ok) => (soltarPeriodos = ok)),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
    });
    render(<App />);
    const main = screen.getByRole("main");
    // La ruta 18 sale sin esperar la respuesta de la 2.
    expect(llamadas.map((l) => l.clave)).toEqual(["GET /api/sesion", "GET /api/periodos"]);
    esperaInvisible(main);
    soltarSesion(json(200, usuarioProfesor));
    expect(await within(screen.getByRole("banner")).findByText(usuarioProfesor.correo)).toBeInTheDocument();
    esperaInvisible(main);
    soltarPeriodos(json(200, UN_PERIODO));
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Ingreso" })).toBeNull();
    expect(periodosPedidos(llamadas)).toBe(1);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("con la cookie y un 401 de la ruta 2, P1 sale sin aviso y el ingreso pide otra vez la ruta 18", async () => {
    let pedidas = 0;
    const { llamadas } = simularApi({
      "GET /api/sesion": json(401, SIN_SESION),
      // La ruta 18 del arranque también recibe el 401, y la del ingreso responde.
      "GET /api/periodos": () => (++pedidas === 1 ? json(401, SIN_SESION) : json(200, UN_PERIODO)),
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
    });
    const u = userEvent.setup();
    render(<App />);
    // El título recibe el foco en el efecto de Titulo, después del commit, así que la prueba lo espera.
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Ingreso" })).toHaveFocus());
    await waitFor(() => expect(periodosPedidos(llamadas)).toBe(1));
    expect(screen.queryByRole("status")).toBeNull();
    await u.type(screen.getByLabelText("Correo institucional"), usuarioProfesor.correo);
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(within(screen.getByRole("banner")).getByText("Periodo 2026-2")).toBeInTheDocument();
    expect(periodosPedidos(llamadas)).toBe(2);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("tras ingresar, main no muestra nada mientras llega la ruta 18", async () => {
    quitarCookieCompanera();
    let soltarPeriodos: (r: Respuesta) => void = () => undefined;
    const { llamadas } = simularApi({
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": () => new Promise<Respuesta>((ok) => (soltarPeriodos = ok)),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
    });
    const u = userEvent.setup();
    render(<App />);
    await u.type(screen.getByLabelText("Correo institucional"), usuarioProfesor.correo);
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    await waitFor(() => expect(periodosPedidos(llamadas)).toBe(1));
    expect(within(screen.getByRole("banner")).getByText(usuarioProfesor.correo)).toBeInTheDocument();
    esperaInvisible(screen.getByRole("main"));
    soltarPeriodos(json(200, UN_PERIODO));
    expect(await abrirMisSecciones()).toBeInTheDocument();
  });
  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("un 401 tardío de la ruta 18 del arranque no cierra el ingreso que llegó antes", async () => {
    let soltarArranque: (r: Respuesta) => void = () => undefined;
    let pedidas = 0;
    simularApi({
      "GET /api/sesion": json(401, SIN_SESION),
      "GET /api/periodos": () =>
        ++pedidas === 1 ? new Promise<Respuesta>((ok) => (soltarArranque = ok)) : json(200, UN_PERIODO),
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
    });
    const u = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    await u.type(screen.getByLabelText("Correo institucional"), usuarioProfesor.correo);
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await abrirMisSecciones()).toBeInTheDocument();
    soltarArranque(json(401, SIN_SESION));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(screen.queryByText(SIN_SESION.detail)).toBeNull();
  });
});
