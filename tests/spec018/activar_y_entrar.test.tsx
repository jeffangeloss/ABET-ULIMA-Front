// Escenarios @delegado_a_vitest de activar_y_entrar.feature y de enlace_que_no_sirve.feature de
// specs/018-activacion-por-enlace/aceptacion/ del Back (US-163 y US-164). Cada «it» lleva el título exacto del escenario, y
// un Esquema del escenario lleva un caso por fila de Ejemplos.
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { abrirMisSecciones, json } from "../ayudas";
import { avanceAmbiental, seccionPublicada, usuarioProfesor } from "../respuestas";
import {
  abrirEnlace,
  claves,
  CONSULTA_VIGENTE,
  CONTRASENA,
  CORREO,
  CORREO_COORDINACION,
  cuerpoDe,
  ENLACE_NO_SIRVE,
  MSG_NO_ACTIVO,
  MSG_NO_COINCIDEN,
  MSG_NO_SIRVE,
  OTRA_CONTRASENA,
  tardia,
} from "./comun";

afterEach(() => {
  vi.restoreAllMocks();
});

const PERIODOS = json(200, { vigente: "2026-2", periodos: ["2026-2"] });
const nueva = () => screen.getByLabelText("Contraseña nueva");
const repetida = () => screen.getByLabelText("Repita la contraseña");

/** P11 con el enlace vigente de la 410, listo para escribir. */
async function conEnlaceVigente(rutas: Parameters<typeof abrirEnlace>[1]) {
  const api = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE, ...rutas });
  api.montar();
  await screen.findByText(CORREO);
  return api;
}

async function escribirYActivar(a: string, b: string) {
  const u = userEvent.setup();
  await u.type(nueva(), a);
  await u.type(repetida(), b);
  await u.click(screen.getByRole("button", { name: "Activar cuenta" }));
}

describe("US-163 · El profesor escribe su contraseña, activa la cuenta y entra", () => {
  it("Las dos contraseñas deben coincidir antes de enviar", async () => {
    const { llamadas } = await conEnlaceVigente({});
    await escribirYActivar(CONTRASENA, OTRA_CONTRASENA);
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_COINCIDEN);
    expect(claves(llamadas)).toEqual(["POST /api/activacion/consulta"]);
    expect(nueva()).toHaveValue("");
    expect(repetida()).toHaveValue("");
    expect(nueva()).toHaveFocus();
    // El error no depende del color: los campos lo dicen y el mensaje los describe.
    expect(nueva()).toHaveAttribute("aria-invalid", "true");
    expect(nueva()).toHaveAccessibleDescription(MSG_NO_COINCIDEN);
    expect(screen.getByText(CORREO)).toBeInTheDocument();
  });

  it("Tras un 422 la pantalla conserva el correo, vacía los campos y muestra el detalle junto a ellos", async () => {
    const detail = "La contraseña debe tener entre 15 y 128 caracteres.";
    const { llamadas } = await conEnlaceVigente({ "POST /api/activacion": json(422, { detail }) });
    await escribirYActivar("corta", "corta");
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(detail);
    // «Junto a los campos»: dentro del mismo formulario que ellos, sin reescribir el detail.
    expect(alerta.closest("form")).toBe(nueva().closest("form"));
    expect(alerta.textContent).toBe(detail);
    expect(screen.getByText(CORREO)).toBeInTheDocument();
    expect(nueva()).toHaveValue("");
    expect(repetida()).toHaveValue("");
    expect(nueva()).toHaveFocus();
    expect(screen.getByRole("button", { name: "Activar cuenta" })).toBeEnabled();
    expect(cuerpoDe(llamadas[1].init)).toEqual({ token: "T1", contrasena: "corta" });
  });

  it("El Front no valida el largo ni el correo: lo que dice el Back se muestra sin reescribir", async () => {
    const detail = "La contraseña no puede ser su correo.";
    const { llamadas } = await conEnlaceVigente({ "POST /api/activacion": json(422, { detail }) });
    // Una contraseña de tres letras sale a la API tal cual, porque D-86 cambia en un solo lugar, el Back.
    await escribirYActivar("abc", "abc");
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(claves(llamadas)).toEqual(["POST /api/activacion/consulta", "POST /api/activacion"]);
  });

  it("Mientras activa, el botón se deshabilita y un segundo clic no envía otra petición", async () => {
    const espera = tardia();
    const { llamadas } = await conEnlaceVigente({ "POST /api/activacion": espera.respuesta });
    const u = userEvent.setup();
    await u.type(nueva(), CONTRASENA);
    await u.type(repetida(), CONTRASENA);
    const boton = screen.getByRole("button", { name: "Activar cuenta" });
    await u.click(boton);
    await u.click(screen.getByRole("button", { name: "Activando" }));
    expect(claves(llamadas).filter((c) => c === "POST /api/activacion")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Activando" })).toBeDisabled();
    await act(async () => espera.soltar(json(500, { detail: "x" })));
    expect(await screen.findByRole("button", { name: "Activar cuenta" })).toBeEnabled();
  });

  describe.each([
    { respuesta: "un error de red", ruta: () => { throw new TypeError("sin red"); } },
    { respuesta: "500", ruta: () => json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }) },
  ])("Un fallo de red o un 500 al activar permite reintentar", ({ respuesta, ruta }) => {
    // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
    it(`Un fallo de red o un 500 al activar permite reintentar (${respuesta})`, async () => {
      let vez = 0;
      const { llamadas } = await conEnlaceVigente({
        "POST /api/activacion": () => (++vez === 1 ? ruta() : json(200, { correo: CORREO, rol: "PROFESOR" })),
        "GET /api/sesion": json(200, usuarioProfesor),
        "GET /api/periodos": PERIODOS,
        "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      });
      await escribirYActivar(CONTRASENA, CONTRASENA);
      expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_ACTIVO);
      expect(screen.getByRole("button", { name: "Activar cuenta" })).toBeEnabled();
      // El enlace no se gastó y el token sigue en memoria: el mismo botón reintenta con el mismo cuerpo.
      await userEvent.click(screen.getByRole("button", { name: "Activar cuenta" }));
      expect(await abrirMisSecciones()).toBeInTheDocument();
      const activaciones = llamadas.filter((l) => l.clave === "POST /api/activacion");
      expect(activaciones).toHaveLength(2);
      expect(cuerpoDe(activaciones[1].init)).toEqual({ token: "T1", contrasena: CONTRASENA });
      expect(claves(llamadas)).not.toContain("POST /api/activacion/consulta?token=T1");
    });
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-291): al activar, el profesor llega a P13 «Mi siguiente paso» (#/siguiente) y la coordinación que no dicta sigue en P7.
  describe.each([
    { correo: CORREO, rol: "PROFESOR", pantalla: "Mi siguiente paso", hash: "#/siguiente", usuario: usuarioProfesor },
    { correo: CORREO_COORDINACION, rol: "COORDINADOR", pantalla: "Mi siguiente paso", hash: "#/siguiente", usuario: { correo: CORREO_COORDINACION, rol: "COORDINADOR" as const } },
  ])("Al activar el Front pide la ruta 2 como P1 y navega a la pantalla de llegada del rol", ({ correo, rol, pantalla, hash, usuario }) => {
    it(`Al activar el Front pide la ruta 2 como P1 y navega a la pantalla de llegada del rol (${rol})`, async () => {
      const { llamadas, entradas, montar } = await abrirEnlace("#/activar/T1", {
        "POST /api/activacion/consulta": json(200, { correo }),
        "POST /api/activacion": json(200, { correo, rol }),
        "GET /api/sesion": json(200, usuario),
        "GET /api/periodos": PERIODOS,
        "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
        "GET /api/avance?periodo=2026-2": json(200, avanceAmbiental),
      });
      montar();
      await screen.findByText(correo);
      const u = userEvent.setup();
      await u.type(nueva(), CONTRASENA);
      await u.type(repetida(), CONTRASENA);
      await u.click(screen.getByRole("button", { name: "Activar cuenta" }));
      expect(await screen.findByRole("heading", { level: 1, name: new RegExp(`^${pantalla}`) })).toBeInTheDocument();
      // La ruta 2 sale una sola vez y después de la 27.
      const orden = claves(llamadas);
      expect(orden.filter((c) => c === "GET /api/sesion")).toHaveLength(1);
      expect(orden.indexOf("GET /api/sesion")).toBeGreaterThan(orden.indexOf("POST /api/activacion"));
      // El usuario es el de la ruta 2, y la navegación reemplaza la entrada de P11 en lugar de agregar otra.
      expect(screen.getByText(correo)).toBeInTheDocument();
      expect(window.location.hash).toBe(hash);
      expect(entradas).not.toHaveBeenCalled();
      expect(screen.queryByRole("heading", { name: "Activar cuenta" })).toBeNull();
      if (rol === "COORDINADOR") expect(screen.queryByRole("heading", { name: "Mis secciones" })).toBeNull();
    });
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Si la ruta 2 falla después de activar, el Front usa el usuario de la ruta 27", async () => {
    const { llamadas } = await conEnlaceVigente({
      "POST /api/activacion": json(200, { correo: CORREO, rol: "PROFESOR" }),
      "GET /api/sesion": () => {
        throw new TypeError("sin red");
      },
      "GET /api/periodos": PERIODOS,
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
    });
    await escribirYActivar(CONTRASENA, CONTRASENA);
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(screen.getByText(CORREO)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(claves(llamadas)).toContain("GET /api/sesion");
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-291): la coordinación que dicta llega a P13 «Mi siguiente paso» (#/siguiente), no a P2.
  it("Si la ruta 2 falla, la coordinación que dicta llega a P2 con los datos de la ruta 27", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": json(200, { correo: CORREO_COORDINACION }),
      "POST /api/activacion": json(200, {
        correo: CORREO_COORDINACION, rol: "COORDINADOR", dicta_en_periodo_vigente: true,
      }),
      "GET /api/sesion": json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }),
      "GET /api/periodos": PERIODOS,
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
      "GET /api/avance?periodo=2026-2": json(200, avanceAmbiental),
    });
    montar();
    await screen.findByText(CORREO_COORDINACION);
    await escribirYActivar(CONTRASENA, CONTRASENA);
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/siguiente");
  });
});

describe("US-164 · Un 410 al activar lleva al mismo estado de la pantalla", () => {
  it("Un 410 al activar lleva al mismo estado de la pantalla", async () => {
    await conEnlaceVigente({ "POST /api/activacion": ENLACE_NO_SIRVE });
    await escribirYActivar(CONTRASENA, CONTRASENA);
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_SIRVE);
    expect(screen.queryByLabelText("Contraseña nueva")).toBeNull();
    expect(screen.queryByLabelText("Repita la contraseña")).toBeNull();
    expect(screen.queryByRole("button", { name: "Activar cuenta" })).toBeNull();
    expect(screen.getByRole("button", { name: "Ir a ingresar" })).toBeInTheDocument();
    // El botón que tenía el foco desapareció, así que el foco vuelve al título, y llega en un efecto, por eso se espera. Ni la contraseña ni el token se repiten.
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Activar cuenta" })).toHaveFocus());
    expect(document.body.textContent).not.toContain(CONTRASENA);
    expect(document.body.textContent).not.toContain("T1");
  });

  it("Un 410 al activar no deja reintentar con el mismo token", async () => {
    const { llamadas } = await conEnlaceVigente({ "POST /api/activacion": ENLACE_NO_SIRVE });
    await escribirYActivar(CONTRASENA, CONTRASENA);
    await screen.findByRole("alert");
    await waitFor(() => expect(claves(llamadas).filter((c) => c === "POST /api/activacion")).toHaveLength(1));
  });
});
