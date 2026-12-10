// Spec 019, US-191 (C-186), p2_en_paralelo.feature. P2 del profesor pide la ruta 4 y la 8 a la vez, en lugar de esperar la 4
// para pedir la 8. Solo el profesor: la coordinación no recibe las líneas del profesor y no pide ni lee de la memoria la ruta 8.
// Solo datos inventados.
import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import { precargar } from "../../src/servicios/precarga";
import { json, simularApi } from "../ayudas";
import { cargaRechazada410, usuarioProfesor } from "../respuestas";
import { claves, contar, coordinacion, FALTA_SUBIR, P2_410, sinCarga410, tardia, unTurno, VER_RECHAZO } from "./comun";

const acciones = () => ({ alSubir: vi.fn(), alVerResultado: vi.fn() });
const ERROR_INTERNO = "Ocurrió un error interno. Intente de nuevo.";
/** El proceso de Node donde corre Vitest, sin los tipos de Node que el tsconfig de pruebas no carga. */
type Oyente = (motivo: unknown) => void;
const proceso = (globalThis as unknown as { process: { on(e: string, f: Oyente): void; off(e: string, f: Oyente): void } }).process;

describe("US-191 · P2 del profesor pide la ruta 4 y la ruta 8 a la vez", () => {
  it("La ruta 8 sale antes de que vuelva la ruta 4", () => {
    const { llamadas } = simularApi({
      "GET /api/secciones?periodo=2026-2": tardia().ruta,
      "GET /api/cargas?periodo=2026-2": tardia().ruta,
    });
    render(<MisSecciones usuario={usuarioProfesor} periodo="2026-2" {...acciones()} />);
    // La 4 no volvió y la 8 ya salió, cada una una sola vez.
    expect(claves(llamadas)).toEqual(["GET /api/secciones?periodo=2026-2", "GET /api/cargas?periodo=2026-2"]);
  });

  it("Sin secciones, P2 ignora la respuesta de la ruta 8", async () => {
    simularApi({
      "GET /api/secciones": json(200, []),
      "GET /api/cargas": json(200, [cargaRechazada410]),
    });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    expect(await screen.findByText("No tiene secciones asignadas en este periodo.")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.queryByRole("button", { name: VER_RECHAZO })).toBeNull();
  });

  it("Si la ruta 8 falla, P2 dibuja la ruta 4 sin mensaje", async () => {
    simularApi({
      "GET /api/secciones": json(200, [sinCarga410]),
      "GET /api/cargas": json(500, { detail: "No se pudo leer el historial." }),
    });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    const fila = within(await screen.findByRole("listitem"));
    expect(fila.getByText(FALTA_SUBIR)).toBeInTheDocument();
    expect(fila.getByRole("button", { name: "Subir export" })).toBeEnabled();
    expect(fila.queryByRole("button", { name: VER_RECHAZO })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("No se pudo leer el historial.")).toBeNull();
  });

  it("Si fallan la 4 y la 8, P2 muestra solo el error de la 4", async () => {
    const sinManejar = vi.fn();
    proceso.on("unhandledRejection", sinManejar);
    try {
      simularApi({
        "GET /api/secciones": json(500, { detail: ERROR_INTERNO }),
        "GET /api/cargas": json(500, { detail: "No se pudo leer el historial." }),
      });
      render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
      expect(await screen.findByRole("alert")).toHaveTextContent(ERROR_INTERNO);
      await unTurno();
      expect(screen.getAllByText(ERROR_INTERNO)).toHaveLength(1);
      expect(screen.queryByText("No se pudo leer el historial.")).toBeNull();
      expect(screen.queryByRole("listitem")).toBeNull();
      // Ningún rechazo de la ruta 8 queda sin manejar.
      expect(sinManejar).not.toHaveBeenCalled();
    } finally {
      proceso.off("unhandledRejection", sinManejar);
    }
  });

  it("La coordinación sigue sin pedir la ruta 8 en P2", async () => {
    const { llamadas } = simularApi({ "GET /api/secciones": json(200, [sinCarga410]) });
    render(<MisSecciones usuario={coordinacion} {...acciones()} />);
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    await unTurno();
    expect(contar(llamadas, "GET /api/secciones")).toBe(1);
    expect(claves(llamadas).filter((c) => c.startsWith("GET /api/cargas"))).toEqual([]);
  });
});

// Casos del diseño de US-191 sin escenario propio en el .feature (FR-087): la combinación de las dos respuestas y la exigencia
// de las dos claves para dibujar desde la memoria.
describe("US-191 · Casos del diseño de P2 en paralelo", () => {
  it("Con las dos respuestas, la sección con su última carga rechazada ofrece «Ver por qué se rechazó»", async () => {
    const secciones = tardia();
    simularApi({ "GET /api/secciones": secciones.ruta, "GET /api/cargas": json(200, [cargaRechazada410]) });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    // La 8 volvió primero y la pantalla espera a la 4.
    await act(async () => secciones.soltar(json(200, [sinCarga410])));
    const fila = within(await screen.findByRole("listitem"));
    expect(fila.getByRole("button", { name: VER_RECHAZO })).toBeInTheDocument();
    expect(fila.getByText("Corregir")).toBeInTheDocument();
  });

  it("Para dibujarse desde la memoria, P2 del profesor necesita la 4 y la 8", async () => {
    simularApi({ "GET /api/secciones": json(200, [sinCarga410]) });
    await precargar(["secciones"], undefined, { avisar: true });
    simularApi({ "GET /api/secciones": tardia().ruta, "GET /api/cargas": tardia().ruta });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    // Solo con la 4 recordada, el primer dibujo es el esqueleto y no una tarjeta sin la marca del rechazo.
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    expect(screen.queryByRole("listitem")).toBeNull();
  });
});
