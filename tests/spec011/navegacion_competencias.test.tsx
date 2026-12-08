import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { json, simularApi } from "../ayudas";
import { avance5643, avanceAmbiental, usuarioCoordinacionCarrera, usuarioCoordinacionCurso, usuarioDocente701 } from "../respuestas";
import { competenciasAmb2026_2 } from "../respuestas_competencias";

// Escenarios @delegado_a_vitest de US-103 sobre la navegación en specs/011-historico-y-competencias/aceptacion/
// pantalla_competencias.feature del Back: el menú solo para la coordinación de la carrera y el fragmento #/competencias.

const SESION = "GET /api/sesion";
const PERIODOS = "GET /api/periodos";
const AVANCE = "GET /api/avance?periodo=2026-2";
const COMPETENCIAS = "GET /api/resumen-carrera/competencias?periodo=2026-2";
const DOS_PERIODOS = { vigente: "2026-2", periodos: ["2026-2", "2024-2"] };
const UN_PERIODO = { vigente: "2026-2", periodos: ["2026-2"] };

const menu = () => within(screen.getByRole("navigation", { name: "Menú principal" }));

async function atras() {
  await act(async () => {
    window.history.back();
    await new Promise((r) => setTimeout(r, 30));
  });
}

function comoCoordinacionDeLaCarrera(periodos = UN_PERIODO) {
  return simularApi({
    [SESION]: json(200, usuarioCoordinacionCarrera),
    [PERIODOS]: json(200, periodos),
    [AVANCE]: json(200, avanceAmbiental),
    [COMPETENCIAS]: json(200, competenciasAmb2026_2),
  });
}

describe("US-103 · Solo la coordinación de la carrera ve las competencias en el menú", () => {
  it("la coordinación de la carrera ve «Competencias por estadío» después de «Evolución del curso»", async () => {
    comoCoordinacionDeLaCarrera();
    render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    expect(menu().getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Avance del registro",
      "Resumen del curso",
      "Evolución del curso",
      "Competencias por estadío",
      "Secciones de la carrera",
      "Cargas",
      "Ver los logros por SO de la carrera",
    ]);
  });

  it("la coordinación del curso y el profesor no la ven, y no se pide ninguna ruta de competencias", async () => {
    const curso = simularApi({ [SESION]: json(200, usuarioCoordinacionCurso), [PERIODOS]: json(200, { vigente: "2026-1", periodos: ["2026-1"] }), "GET /api/avance?periodo=2026-1": json(200, avance5643) });
    const { unmount } = render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    expect(menu().queryByRole("button", { name: "Competencias por estadío" })).toBeNull();
    expect(curso.llamadas.map((l) => l.clave).filter((c) => c.includes("competencias"))).toEqual([]);
    unmount();

    const profesor = simularApi({ [SESION]: json(200, usuarioDocente701), [PERIODOS]: json(200, UN_PERIODO), "GET /api/secciones?periodo=2026-2": json(200, []) });
    render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    expect(menu().queryByRole("button", { name: "Competencias por estadío" })).toBeNull();
    expect(profesor.llamadas.map((l) => l.clave).filter((c) => c.includes("competencias"))).toEqual([]);
  });

  it("el menú abre P10 con su fragmento, la marca como pantalla actual y pide la ruta 24 con el periodo de la cabecera", async () => {
    const { llamadas } = comoCoordinacionDeLaCarrera();
    const u = userEvent.setup();
    render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    await u.click(menu().getByRole("button", { name: "Competencias por estadío" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Competencias por estadío" })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/competencias");
    expect(menu().getByRole("button", { name: "Competencias por estadío", current: "page" })).toBeInTheDocument();
    expect(menu().getByRole("button", { name: "Evolución del curso" })).not.toHaveAttribute("aria-current");
    expect(llamadas.map((l) => l.clave).slice(3)).toEqual([COMPETENCIAS]);
  });

  it("la dirección «#/competencias» abre P10 de la coordinación de la carrera y «Atrás» vuelve a la pantalla anterior", async () => {
    window.history.replaceState(null, "", "#/competencias");
    comoCoordinacionDeLaCarrera();
    render(<App />);
    expect(await screen.findByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/competencias");
    const u = userEvent.setup();
    await u.click(menu().getByRole("button", { name: "Avance del registro" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Avance del registro" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/avance");
    await atras();
    expect(await screen.findByRole("heading", { level: 1, name: "Competencias por estadío" })).toBeInTheDocument();
  });

  it("cambiar el periodo de la cabecera vuelve a pedir la ruta 24 con ese periodo y deja el selector de profesor otra vez en «Todos»", async () => {
    const otra = { ...competenciasAmb2026_2, periodo: "2024-2" };
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioCoordinacionCarrera),
      [PERIODOS]: json(200, DOS_PERIODOS),
      [AVANCE]: json(200, avanceAmbiental),
      [COMPETENCIAS]: json(200, competenciasAmb2026_2),
      "GET /api/resumen-carrera/competencias?periodo=2024-2": json(200, otra),
    });
    window.history.replaceState(null, "", "#/competencias");
    const u = userEvent.setup();
    render(<App />);
    await screen.findByText("AMB Ingeniería Ambiental, periodo 2026-2");
    await u.selectOptions(screen.getByRole("combobox", { name: "Periodo" }), "2024-2");
    expect(await screen.findByText("AMB Ingeniería Ambiental, periodo 2024-2")).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("competencias"))).toEqual([COMPETENCIAS, "GET /api/resumen-carrera/competencias?periodo=2024-2"]);
  });
});

describe("US-103 · La coordinación del curso y el profesor con «#/competencias»", () => {
  it("la coordinación de un curso lee que las competencias son de la carrera, sin celdas ni rutas", async () => {
    window.history.replaceState(null, "", "#/competencias");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioCoordinacionCurso),
      [PERIODOS]: json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
    });
    render(<App />);
    expect(await screen.findByText("Las competencias son de la coordinación de la carrera.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.body.textContent).not.toContain("%");
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("competencias"))).toEqual([]);
  });

  it("la dirección «#/competencias» lleva al profesor a su pantalla de llegada y no pide la ruta 24", async () => {
    window.history.replaceState(null, "", "#/competencias");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioDocente701),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-2": json(200, []),
    });
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("competencias"))).toEqual([]);
  });

  it("un fragmento mal formado de las competencias cae a la pantalla de llegada", async () => {
    for (const mal of ["#/competencias?x=1", "#/competencias/G4", "#/competencias?competencia=G4", "#/competencia"]) {
      window.history.replaceState(null, "", mal);
      comoCoordinacionDeLaCarrera();
      const { unmount } = render(<App />);
      expect(await screen.findByRole("heading", { level: 1, name: "Avance del registro" })).toBeInTheDocument();
      unmount();
    }
  });
});
