// Revisión de la 022, hallazgo 2 (AD-22 en P12). Un 401 con texto sin guardar en el análisis del curso deja P12 oculta bajo el ingreso, y
// el mismo usuario recupera lo escrito: el PUT de la ruta 30 sale otra vez con el mismo cuerpo y el periodo de origen. Con otro usuario
// o después de «Salir» el texto se descarta. Solo datos inventados.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { abrirMisSecciones } from "../ayudas";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { r18Curso999001 } from "../../e2e/api_simulada";
import { App } from "../../src/App";
import { causa, cuerpoDe, esperarFormulario, escribir, guardaVersion, RUTA_30 } from "./analisis_comun";
import { errorJson, respuestaJson, simularRutas, tableroDe999, usuarioDireccionAmb, usuarioProfesor901 } from "./comun";

const VENCIDA = "La sesión venció. Ingrese otra vez.";
const TEXTO = "El tema se dictó con retraso por el cruce con la semana de exámenes.";
const SIN_CONTEO = { periodo: "2026-2", conteo: { secciones: 0, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 }, secciones: [] };

/** P12 de 999001 con la ruta 30 que responde 401 hasta que el ingreso vuelve, y el 200 con la versión siguiente después. */
function abrirP12ConSesionVencida(quienVuelve: object = usuarioDireccionAmb) {
  window.history.replaceState(null, "", "#/r18?asignatura=999001");
  let sesiones = 0;
  let conSesion = true;
  const api = simularRutas({
    // P1 lee la ruta 2 después de ingresar, así que desde la segunda lectura la sesión es la de quien vuelve.
    "GET /api/sesion": () => respuestaJson(200, ++sesiones === 1 ? usuarioDireccionAmb : quienVuelve),
    "POST /api/sesion": () => {
      conSesion = true;
      return respuestaJson(200, quienVuelve);
    },
    "DELETE /api/sesion": new Response(null, { status: 204 }),
    "GET /api/periodos": respuestaJson(200, { vigente: "2026-2", periodos: ["2026-2"] }),
    "GET /api/avance": respuestaJson(200, SIN_CONTEO),
    "GET /api/secciones": respuestaJson(200, []),
    "GET /api/cargas": respuestaJson(200, []),
    "GET /api/resultados": respuestaJson(200, { secciones: [] }),
    "GET /api/tablero": respuestaJson(200, tableroDe999),
    "GET /api/r18": respuestaJson(200, r18Curso999001),
    "PUT /api/r18/borrador": (url, init) => {
      if (conSesion && api !== undefined && api.de("PUT", RUTA_30).length === 1) conSesion = false;
      return conSesion ? guardaVersion("2026-12-10T20:10:00Z")(url, init) : errorJson(401, VENCIDA);
    },
  });
  render(<App />);
  return api;
}

async function ingresar(u: ReturnType<typeof userEvent.setup>, correo: string) {
  await u.type(screen.getByLabelText("Correo institucional"), correo);
  await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
  await u.click(screen.getByRole("button", { name: "Ingresar" }));
}

/** Escribe la causa de 5.1 y sale del campo: el guardado recibe el 401. */
async function escribirYPerderLaSesion() {
  await screen.findByRole("heading", { level: 1, name: "R-18 del curso" });
  await esperarFormulario();
  const campo = causa();
  escribir(campo, TEXTO);
  fireEvent.blur(campo);
  expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
  return campo;
}

const puts = (api: ReturnType<typeof simularRutas>) => api.de("PUT", RUTA_30);

describe("AD-22 · Un 401 durante el guardado del análisis del curso (revisión de la 022, hallazgo 2)", () => {
  it("un 401 con texto sin guardar deja P12 oculta bajo el ingreso y el mismo usuario recupera lo escrito", async () => {
    const api = abrirP12ConSesionVencida();
    const u = userEvent.setup();
    const campo = await escribirYPerderLaSesion();
    // P12 sigue en el árbol con el texto, pero oculta: el ingreso es lo único a la vista.
    expect(screen.getByRole("status")).toHaveTextContent(VENCIDA);
    expect(screen.queryByRole("heading", { level: 1, name: "R-18 del curso" })).toBeNull();
    expect(screen.getByDisplayValue(TEXTO)).toBe(campo);
    expect(campo).not.toBeVisible();
    expect(puts(api)).toHaveLength(1);
    await ingresar(u, usuarioDireccionAmb.correo);
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    // El guardado sale otra vez con el mismo texto, la misma versión y el periodo y el curso de origen.
    await waitFor(() => expect(puts(api)).toHaveLength(2));
    expect(cuerpoDe(puts(api)[1])).toEqual(cuerpoDe(puts(api)[0]));
    expect(cuerpoDe(puts(api)[1]).version).toBe(0);
    expect(puts(api)[1]).toMatchObject({ periodo: "2026-2", asignatura: "999001" });
    expect(campo).toHaveValue(TEXTO);
    expect(campo).toBeVisible();
    expect(await screen.findByText("Borrador guardado a las 15:10")).toBeInTheDocument();
    // Lo que no debe pasar: ni una tercera petición ni el texto perdido.
    expect(puts(api)).toHaveLength(2);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("con otro usuario el texto del 401 se descarta y no sale ningún guardado más", async () => {
    const api = abrirP12ConSesionVencida(usuarioProfesor901);
    const u = userEvent.setup();
    await escribirYPerderLaSesion();
    await ingresar(u, usuarioProfesor901.correo);
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(screen.queryByDisplayValue(TEXTO)).toBeNull();
    expect(screen.queryByRole("heading", { name: "R-18 del curso" })).toBeNull();
    expect(puts(api)).toHaveLength(1);
  });

  it("un 401 sin texto pendiente sigue llevando al ingreso y después a la pantalla de llegada", async () => {
    window.history.replaceState(null, "", "#/r18?asignatura=999001");
    simularRutas({
      "GET /api/sesion": respuestaJson(200, usuarioDireccionAmb),
      "POST /api/sesion": respuestaJson(200, usuarioDireccionAmb),
      "GET /api/periodos": respuestaJson(200, { vigente: "2026-2", periodos: ["2026-2"] }),
      "GET /api/avance": respuestaJson(200, SIN_CONTEO),
      "GET /api/r18": errorJson(401, VENCIDA),
    });
    const u = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(document.querySelector("[hidden]")).toBeNull();
    await ingresar(u, usuarioDireccionAmb.correo);
    expect(await screen.findByRole("heading", { level: 1, name: "Avance del registro" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "R-18 del curso" })).toBeNull();
  });

  it("después de «Salir» el texto de P12 se descarta y no se envía", async () => {
    const api = abrirP12ConSesionVencida();
    const u = userEvent.setup();
    await screen.findByRole("heading", { level: 1, name: "R-18 del curso" });
    await esperarFormulario();
    escribir(causa(), TEXTO);
    await u.click(screen.getByRole("button", { name: "Salir" }));
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(screen.queryByDisplayValue(TEXTO)).toBeNull();
    await new Promise((r) => setTimeout(r, 50));
    expect(puts(api)).toHaveLength(0);
    void within;
  });
});
