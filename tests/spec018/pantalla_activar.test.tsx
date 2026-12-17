// Escenarios @delegado_a_vitest de pantalla_activar.feature, enlace_que_no_sirve.feature, reemplazo.feature y
// migracion_y_publicacion.feature de specs/018-activacion-por-enlace/aceptacion/ del Back (US-162, US-164, US-165 y
// US-173). Cada «it» lleva el título exacto del escenario, y un Esquema del escenario lleva un caso por fila de Ejemplos.
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { abrirMisSecciones, json } from "../ayudas";
import { usuarioProfesor } from "../respuestas";
import {
  abrirEnlace,
  claves,
  CONSULTA_VIGENTE,
  CORREO,
  cuerpoDe,
  ENLACE_NO_SIRVE,
  MSG_NO_COMPROBO,
  MSG_NO_SIRVE,
  MSG_SIN_TOKEN,
  tardia,
} from "./comun";

afterEach(() => {
  vi.restoreAllMocks();
});

const h1 = () => screen.getByRole("heading", { level: 1, name: "Activar cuenta" });
const sinCampos = () => {
  expect(screen.queryByLabelText("Contraseña nueva")).toBeNull();
  expect(screen.queryByLabelText("Repita la contraseña")).toBeNull();
  expect(screen.queryByRole("button", { name: "Activar cuenta" })).toBeNull();
};

describe("US-162 · El profesor abre su enlace y ve la pantalla Activar cuenta", () => {
  it("El Front lee el token del fragmento y lo quita de la dirección antes de pedir nada", async () => {
    const { montar, hashAlCargar, hashes, reemplazos, entradas } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": CONSULTA_VIGENTE,
    });
    // Al cargar el módulo, antes de montar nada y antes de la primera petición, la barra ya no trae el token.
    expect(hashAlCargar).toBe("#/activar");
    expect(reemplazos).toHaveBeenCalledWith(null, "", "#/activar");
    montar();
    await screen.findByText(CORREO);
    expect(hashes[0]).toBe("#/activar");
    expect(entradas).not.toHaveBeenCalled();
    // El token queda solo en memoria.
    expect(window.location.href).not.toContain("T1");
    expect(JSON.stringify(window.history.state)).not.toContain("T1");
    expect(document.cookie).not.toContain("T1");
    expect(document.title).not.toContain("T1");
    expect(JSON.stringify({ ...window.localStorage })).not.toContain("T1");
    expect(JSON.stringify({ ...window.sessionStorage })).not.toContain("T1");
    for (const llamada of [...reemplazos.mock.calls, ...entradas.mock.calls]) expect(JSON.stringify(llamada)).not.toContain("T1");
  });

  it("La consulta lleva el token solo en el cuerpo", async () => {
    const { montar, llamadas } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    montar();
    await screen.findByText(CORREO);
    expect(claves(llamadas)).toEqual(["POST /api/activacion/consulta"]);
    expect(cuerpoDe(llamadas[0].init)).toEqual({ token: "T1" });
    for (const { clave, init } of llamadas) {
      expect(clave).not.toContain("T1");
      expect(JSON.stringify(init?.headers ?? {})).not.toMatch(/T1|referer/i);
      expect(init?.referrer).toBeUndefined();
    }
    // La ruta 2 no se pide antes de mostrar la pantalla, aunque el navegador traiga la cookie compañera.
    expect(claves(llamadas)).not.toContain("GET /api/sesion");
  });

  it("Mientras comprueba el enlace la pantalla lo dice y no muestra campos", async () => {
    const espera = tardia();
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": espera.respuesta });
    montar();
    expect(h1()).toHaveFocus();
    expect(screen.getByText("Comprobando el enlace")).toBeInTheDocument();
    sinCampos();
    await act(async () => espera.soltar(CONSULTA_VIGENTE));
    expect(await screen.findByText(CORREO)).toBeInTheDocument();
    expect(screen.queryByText("Comprobando el enlace")).toBeNull();
  });

  it("Con un enlace vigente la pantalla muestra el correo y los dos campos", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    montar();
    const correo = await screen.findByText(CORREO);
    // Texto de solo lectura: ni un campo ni un control.
    expect(correo.closest("input, textarea, select")).toBeNull();
    const nueva = screen.getByLabelText("Contraseña nueva");
    const repetida = screen.getByLabelText("Repita la contraseña");
    for (const campo of [nueva, repetida]) {
      expect(campo).toHaveAttribute("type", "password");
      expect(campo).toHaveAttribute("autocomplete", "new-password");
    }
    expect(screen.getByRole("button", { name: "Activar cuenta" })).toBeEnabled();
    expect(h1()).toHaveFocus();
  });

  it("P11 se muestra aunque el navegador tenga la sesión de otra cuenta", async () => {
    // preparar.ts deja la cookie compañera abet_hay_sesion=1, como un navegador con una sesión abierta.
    expect(document.cookie).toContain("abet_hay_sesion=1");
    const { montar, llamadas } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": CONSULTA_VIGENTE,
      "GET /api/sesion": json(200, { correo: "docente411@example.invalid", rol: "PROFESOR" }),
      "GET /api/secciones?periodo=2026-2": json(200, []),
      "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2"] }),
    });
    montar();
    expect(await screen.findByText(CORREO)).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(h1()).toBeInTheDocument();
    // Sin la cabecera de la sesión: ni el correo de la otra cuenta, ni el menú, ni «Salir».
    expect(screen.queryByText("docente411@example.invalid")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("button", { name: "Salir" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Mis secciones" })).toBeNull();
    // La ruta 2 no se pide mientras P11 está en pantalla.
    expect(claves(llamadas)).toEqual(["POST /api/activacion/consulta"]);
  });

  it("La dirección sin token dice cómo seguir", async () => {
    const { montar, llamadas } = await abrirEnlace("#/activar", {});
    montar();
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_SIN_TOKEN);
    expect(h1()).toHaveFocus();
    const enlace = screen.getByRole("link", { name: "Ir a ingresar" });
    expect(enlace).toHaveAttribute("href", "#/ingreso");
    sinCampos();
    // Ni las rutas 26 y 27 ni la ruta 2: P11 está fuera de la sesión.
    expect(llamadas).toHaveLength(0);
  });

  it("Recargar la página después de leer el token no lo recupera", async () => {
    const primera = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    const { unmount } = primera.montar();
    await screen.findByText(CORREO);
    expect(window.location.hash).toBe("#/activar");
    unmount();
    // La recarga carga el módulo de nuevo con la dirección que quedó en la barra.
    const recarga = await abrirEnlace(undefined, { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    recarga.montar();
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_SIN_TOKEN);
    expect(recarga.llamadas).toHaveLength(0);
    sinCampos();
  });

  it("El botón Atrás no vuelve a una dirección con el token", async () => {
    const { montar, entradas, reemplazos } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    montar();
    await screen.findByText(CORREO);
    // La dirección se cambió en la misma entrada del historial: no se agregó ninguna, y la que hay no trae T1.
    expect(entradas).not.toHaveBeenCalled();
    expect(reemplazos.mock.calls.map((c) => c[2])).toContain("#/activar");
    expect(window.location.hash).toBe("#/activar");
    expect(window.location.href).not.toContain("T1");
    expect(JSON.stringify(window.history.state)).not.toContain("T1");
  });

  describe.each([
    { respuesta: "un error de red", ruta: () => { throw new TypeError("sin red"); } },
    { respuesta: "404 por un Back sin la ruta 26", ruta: () => json(404, { detail: "Not Found" }) },
    { respuesta: "500", ruta: () => json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }) },
  ])("Si no se puede comprobar el enlace la pantalla no dice que el enlace no sirve", ({ respuesta, ruta }) => {
    it(`Si no se puede comprobar el enlace la pantalla no dice que el enlace no sirve (${respuesta})`, async () => {
      const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": ruta });
      montar();
      expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_COMPROBO);
      expect(screen.getByRole("button", { name: "Intentar de nuevo" })).toBeInTheDocument();
      expect(screen.queryByText(/Este enlace ya no sirve/)).toBeNull();
      sinCampos();
    });
  });

  it("Intentar de nuevo repite la consulta con el token en memoria", async () => {
    let vez = 0;
    const { montar, llamadas } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": () => (++vez === 1 ? json(500, { detail: "x" }) : { ...CONSULTA_VIGENTE }),
    });
    montar();
    await screen.findByText(MSG_NO_COMPROBO);
    await userEvent.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    expect(await screen.findByText(CORREO)).toBeInTheDocument();
    expect(llamadas).toHaveLength(2);
    expect(cuerpoDe(llamadas[1].init)).toEqual({ token: "T1" });
    expect(screen.getByLabelText("Contraseña nueva")).toBeInTheDocument();
    expect(screen.getByLabelText("Repita la contraseña")).toBeInTheDocument();
    expect(screen.queryByText(MSG_NO_COMPROBO)).toBeNull();
    // El botón que tenía el foco desapareció, así que el foco vuelve al título.
    expect(h1()).toHaveFocus();
  });

  it("Los campos se leen y se alcanzan con el teclado a 375 px", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    montar();
    await screen.findByText(CORREO);
    const u = userEvent.setup();
    await u.tab();
    expect(screen.getByLabelText("Contraseña nueva")).toHaveFocus();
    await u.tab();
    expect(screen.getByLabelText("Repita la contraseña")).toHaveFocus();
    await u.tab();
    expect(screen.getByRole("button", { name: "Activar cuenta" })).toHaveFocus();
    // Cada campo tiene su rótulo visible, que no es solo para el lector de pantalla.
    for (const nombre of ["Contraseña nueva", "Repita la contraseña"]) {
      const campo = screen.getByLabelText(nombre);
      const rotulo = document.querySelector(`label[for="${campo.id}"]`)!;
      expect(rotulo).toBeVisible();
      expect(rotulo.className).not.toMatch(/sr-only/);
    }
    // Sin desborde a 375 px: la tarjeta no pasa del ancho de P1 y el correo parte la línea donde haga falta.
    expect(screen.getByRole("button", { name: "Activar cuenta" }).closest("form")).toHaveClass("max-w-sm");
    expect(screen.getByText(CORREO)).toHaveClass("break-all");
  });

  it("Un enlace nuevo abierto con P11 en pantalla reemplaza al anterior", async () => {
    const { montar, llamadas } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": (init) => json(200, { correo: cuerpoDe(init).token === "T2" ? "docente412@example.invalid" : CORREO }),
    });
    montar();
    await screen.findByText(CORREO);
    // Pegar otro enlace en la misma pestaña solo cambia el fragmento: no recarga el módulo.
    await act(async () => {
      window.location.hash = "#/activar/T2";
    });
    expect(await screen.findByText("docente412@example.invalid")).toBeInTheDocument();
    expect(screen.queryByText(CORREO)).toBeNull();
    expect(cuerpoDe(llamadas[1].init)).toEqual({ token: "T2" });
    expect(window.location.hash).toBe("#/activar");
  });
});

describe("US-164 · Un enlace que no sirve se dice igual", () => {
  it("La pantalla muestra el mensaje, sin campos, y lleva al ingreso", async () => {
    const { montar, llamadas } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": ENLACE_NO_SIRVE });
    montar();
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_SIRVE);
    sinCampos();
    expect(screen.getByRole("button", { name: "Ir a ingresar" })).toBeInTheDocument();
    expect(h1()).toHaveFocus();
    // Un solo botón principal y ningún dato de la cuenta.
    expect(screen.queryByText(CORREO)).toBeNull();
    expect(claves(llamadas)).toEqual(["POST /api/activacion/consulta"]);
  });

  it("El botón Ir a ingresar lleva a la dirección de P1 y P1 aparece sin sesión", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": ENLACE_NO_SIRVE, "GET /api/sesion": json(401, { detail: "La sesión venció. Ingrese otra vez." }), "GET /api/periodos": json(401, { detail: "x" }) });
    montar();
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Ir a ingresar" }));
    expect(window.location.hash).toBe("#/ingreso");
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Activar cuenta" })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Con una sesión abierta, Ir a ingresar sigue en esa sesión y pide la ruta 2 recién entonces", async () => {
    const { montar, llamadas } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": ENLACE_NO_SIRVE,
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2"] }),
      "GET /api/secciones?periodo=2026-2": json(200, []),
    });
    montar();
    await screen.findByRole("alert");
    expect(claves(llamadas)).not.toContain("GET /api/sesion");
    await userEvent.click(screen.getByRole("button", { name: "Ir a ingresar" }));
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(claves(llamadas).filter((c) => c === "GET /api/sesion")).toHaveLength(1);
  });

  it("El estado de enlace que no sirve se lee a 375 px", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": ENLACE_NO_SIRVE });
    montar();
    const mensaje = await screen.findByRole("alert");
    // El Mensaje parte su texto en líneas dentro de la tarjeta y no fija un ancho propio, así que no desborda.
    expect(mensaje.className).not.toMatch(/whitespace-nowrap|\bw-\[|min-w/);
    expect(mensaje.closest(".max-w-sm")).not.toBeNull();
    // Alcanzable con el teclado desde el título.
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Ir a ingresar" })).toHaveFocus();
  });
});

describe("US-165 · El enlace reemplaza la contraseña que la persona ya tenía", () => {
  it("La pantalla es la misma con o sin contraseña anterior", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
    montar();
    await screen.findByText(CORREO);
    // El título, los rótulos y el botón son los de una cuenta sin contraseña, y nada dice que ya tenía una.
    expect(h1()).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña nueva")).toBeInTheDocument();
    expect(screen.getByLabelText("Repita la contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Activar cuenta" })).toBeInTheDocument();
    const texto = document.body.textContent ?? "";
    expect(texto).not.toMatch(/ya ten[ií]a|reempla|anterior|vieja|cambiar su contraseña/i);
  });
});

describe("US-173 · Un Front con un Back sin la ruta 26 no rompe el ingreso", () => {
  it("Un Front con un Back que todavía no tiene la ruta 26 no rompe el ingreso", async () => {
    document.cookie = "abet_hay_sesion=; max-age=0; path=/";
    const { montar, llamadas } = await abrirEnlace("#/ingreso", {
      "POST /api/activacion/consulta": json(404, { detail: "Not Found" }),
    });
    montar();
    // P1 funciona como siempre, sin pedir nada a las rutas de la activación.
    expect(await screen.findByRole("heading", { name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByLabelText("Correo institucional")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeInTheDocument();
    expect(llamadas).toHaveLength(0);
    // Abrir el enlace en la misma pestaña cambia el fragmento y P11 dice que no pudo comprobarlo.
    await act(async () => {
      window.location.hash = "#/activar/T1";
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_COMPROBO);
    expect(screen.getByRole("button", { name: "Intentar de nuevo" })).toBeInTheDocument();
    expect(screen.queryByText(/Este enlace ya no sirve/)).toBeNull();
    await waitFor(() => expect(claves(llamadas)).toEqual(["POST /api/activacion/consulta"]));
  });
});
