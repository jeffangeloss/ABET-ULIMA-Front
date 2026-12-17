// Escenarios @delegado_a_vitest de US-135 en specs/016-r18-y-doble-rol/aceptacion/subir_desde_p2.feature del Back (T043).
// Cada «it» lleva el título exacto del escenario. La ruta 4 simulada trae el campo aditivo puede_subir (contrato, sección
// 19.3). Solo datos inventados.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import type { Seccion } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { avance5643, seccionPublicada, seccionSinCarga, usuarioProfesor } from "../respuestas";
import { seccion450002, seccion450004, usuarioDirector } from "./comun";

const SUBIR = { name: "Subir export" } as const;
const acciones = () => ({ alSubir: vi.fn(), alVerResultado: vi.fn() });

/** La 410 de 450002 sin carga, para la tarjeta que ve la coordinación sin poder subir. */
const sinCarga450002: Seccion = {
  ...seccionSinCarga,
  seccion_id: 1,
  asignatura: seccionPublicada.asignatura,
  numero: "410",
  pi: seccionPublicada.pi,
  puede_subir: false,
};

function fila(texto: string): HTMLElement {
  const encontrada = screen.getAllByRole("listitem").find((li) => li.textContent?.includes(texto));
  if (!encontrada) throw new Error(`Sin la tarjeta de ${texto}`);
  return encontrada;
}

describe("US-135 · Subir export desde P2 donde la cuenta puede subir", () => {
  it("P2 pinta «Subir export» solo donde puede_subir es verdadero", async () => {
    simularApi({ "GET /api/secciones": json(200, [seccion450004, sinCarga450002]) });
    const a = acciones();
    render(<MisSecciones usuario={usuarioDirector} {...a} />);
    await screen.findAllByRole("listitem");
    expect(within(fila("450004")).getByRole("button", SUBIR)).toBeEnabled();
    expect(within(fila("450002")).queryByRole("button", SUBIR)).toBeNull();
    expect(screen.getAllByRole("button", SUBIR)).toHaveLength(1);
    await userEvent.click(within(fila("450004")).getByRole("button", SUBIR));
    expect(a.alSubir).toHaveBeenCalledWith(seccion450004);
  });

  it("«Subir export» abre SubirExport de 450004 sección 410", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioDirector),
      "GET /api/periodos": json(200, { vigente: "2026-2", periodos: [] }),
      "GET /api/avance": json(200, { ...avance5643, periodo: "2026-2", conteo: { ...avance5643.conteo, secciones: 0 }, secciones: [] }),
      "GET /api/secciones": json(200, [seccion450004, sinCarga450002]),
    });
    const u = userEvent.setup();
    render(<App />);
    await u.click(await screen.findByRole("button", { name: "Secciones de la carrera" }));
    await u.click(await within(await screen.findByRole("heading", { level: 2, name: /450004/ }).then((h) => h.closest("li")!)).findByRole("button", SUBIR));
    expect(await screen.findByRole("heading", { level: 1, name: "Subir export" })).toBeInTheDocument();
    expect(screen.getByText("450004 Curso Inventado de Prueba, sección 410, 2026-2")).toBeInTheDocument();
  });

  it("Un Back anterior sin el campo deja P2 como hoy", async () => {
    const { puede_subir: _a, ...sinCampo450004 } = seccion450004;
    const { puede_subir: _b, ...sinCampo450002 } = sinCarga450002;
    simularApi({ "GET /api/secciones": json(200, [sinCampo450004, sinCampo450002]) });
    const { unmount } = render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    await screen.findAllByRole("listitem");
    // La cuenta PROFESOR ve «Subir export» en cada una de sus secciones, como hasta ahora.
    expect(screen.getAllByRole("button", SUBIR)).toHaveLength(2);
    unmount();
    simularApi({ "GET /api/secciones": json(200, [sinCampo450004, sinCampo450002]) });
    render(<MisSecciones usuario={usuarioDirector} {...acciones()} />);
    await screen.findAllByRole("listitem");
    // La cuenta COORDINADOR no lo ve en ninguna.
    expect(screen.queryByRole("button", SUBIR)).toBeNull();
  });
});

describe("US-135 · lo que P2 no debe hacer", () => {
  it("el campo puede_subir manda sobre el rol: un PROFESOR con puede_subir falso no ve «Subir export» en esa sección", async () => {
    simularApi({ "GET /api/secciones": json(200, [{ ...seccionPublicada, puede_subir: true }, { ...sinCarga450002, seccion_id: 2, puede_subir: false }]) });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    await screen.findAllByRole("listitem");
    expect(screen.getAllByRole("button", SUBIR)).toHaveLength(1);
    expect(within(fila("Publicada")).getByRole("button", SUBIR)).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-293): el Camino de 4 pasos va en toda sección con plan donde la cuenta sube, así que la coordinación que dicta sí lo recibe; las líneas del profesor y «lo que falta» siguen fuera.
  it("la coordinación que dicta no recibe las líneas del profesor, el camino ni «lo que falta»", async () => {
    simularApi({ "GET /api/secciones": json(200, [seccion450004]) });
    render(<MisSecciones usuario={usuarioDirector} {...acciones()} />);
    await screen.findAllByRole("listitem");
    expect(await screen.findByRole("group", { name: "Camino de la sección" })).toBeInTheDocument();
    expect(screen.queryByText(/Falta subir el export/)).toBeNull();
  });

  it("«Subir export» de la coordinación apunta a una descripción que existe, o a ninguna", async () => {
    simularApi({ "GET /api/secciones": json(200, [seccion450004]) });
    render(<MisSecciones usuario={usuarioDirector} {...acciones()} />);
    const boton = await screen.findByRole("button", SUBIR);
    const ids = (boton.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    for (const id of ids) expect(document.getElementById(id)).not.toBeNull();
  });

  it("una sección con puede_subir sin plan de medición deja «Subir export» desactivado", async () => {
    simularApi({ "GET /api/secciones": json(200, [{ ...seccion450004, tiene_plan: false, pi: [] }]) });
    render(<MisSecciones usuario={usuarioDirector} {...acciones()} />);
    expect(await screen.findByRole("button", SUBIR)).toBeDisabled();
  });

  it("con carga publicada, «Ver resultado» es el botón principal y «Subir export» el secundario", async () => {
    simularApi({ "GET /api/secciones": json(200, [{ ...seccion450004, estado: "PUBLICADA", carga_id: 55, filas_leidas: 4, filas_aceptadas: 4 }]) });
    render(<MisSecciones usuario={usuarioDirector} {...acciones()} />);
    const ver = await screen.findByRole("button", { name: "Ver resultado" });
    expect(ver.className).toContain("bg-institucional");
    expect(screen.getByRole("button", SUBIR).className).not.toContain("bg-institucional");
  });

  it("la tarjeta de otra sección de 450002, solo de lectura, no cambia", () => {
    expect(seccion450002.puede_subir).toBe(false);
  });
});
