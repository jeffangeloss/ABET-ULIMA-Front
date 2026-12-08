import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { json, simularApi } from "../ayudas";
import {
  avance5643,
  cursosDeQuimica,
  resumen5643,
  usuarioCoordinacionCarrera,
  usuarioCoordinacionCurso,
  usuarioDocente701,
} from "../respuestas";
import { evolucion5643 } from "../respuestas_evolucion";

// Escenarios @delegado_a_vitest de US-101 sobre la navegación en specs/011-historico-y-competencias/aceptacion/
// pantalla_evolucion_del_curso.feature del Back: el menú, el fragmento #/evolucion?asignatura= y los enlaces desde P7 y P8.

const SESION = "GET /api/sesion";
const PERIODOS = "GET /api/periodos";
const AVANCE = "GET /api/avance?periodo=2026-1";
const CURSOS = "GET /api/resumen-curso/cursos?periodo=2026-1";
const RESUMEN = "GET /api/resumen-curso?periodo=2026-1&asignatura=5643";
const EVOLUCION = "GET /api/resumen-curso/evolucion?asignatura=5643";
const UN_PERIODO = { vigente: "2026-2", periodos: ["2026-1"] };

const menu = () => within(screen.getByRole("navigation", { name: "Menú principal" }));

async function atras() {
  await act(async () => {
    window.history.back();
    await new Promise((r) => setTimeout(r, 30));
  });
}

function comoCoordinacionDelCurso() {
  return simularApi({
    [SESION]: json(200, usuarioCoordinacionCurso),
    [PERIODOS]: json(200, UN_PERIODO),
    [AVANCE]: json(200, avance5643),
    [CURSOS]: json(200, cursosDeQuimica),
    [RESUMEN]: json(200, resumen5643),
    [EVOLUCION]: json(200, evolucion5643),
  });
}

describe("US-101 · Solo la coordinación ve la evolución y la abre desde el menú, P7 y P8", () => {
  it("La coordinación ve «Evolución del curso» después de «Resumen del curso» y el profesor no", async () => {
    comoCoordinacionDelCurso();
    const { unmount } = render(<App />);
    expect((await screen.findByRole("navigation", { name: "Menú principal" })) && menu().getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Avance del registro del curso",
      "Resumen del curso",
      "Evolución del curso",
      "Secciones del curso",
      "Cargas",
      "Ver los logros por SO del curso",
    ]);
    unmount();

    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioDocente701),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-1": json(200, []),
    });
    render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    expect(menu().queryByRole("button", { name: "Evolución del curso" })).toBeNull();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("evolucion"))).toEqual([]);
  });

  it("El menú abre P9 con su fragmento, la marca como pantalla actual y pide la ruta 23", async () => {
    const { llamadas } = comoCoordinacionDelCurso();
    const u = userEvent.setup();
    render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    await u.click(menu().getByRole("button", { name: "Evolución del curso" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Evolución del curso" })).toBeInTheDocument();
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(window.location.hash).toBe("#/evolucion");
    expect(menu().getByRole("button", { name: "Evolución del curso", current: "page" })).toBeInTheDocument();
    expect(menu().getByRole("button", { name: "Resumen del curso" })).not.toHaveAttribute("aria-current");
    // Sin un curso del fragmento, la ruta 21 va primero y la 23 después.
    expect(llamadas.map((l) => l.clave).slice(3)).toEqual([CURSOS, EVOLUCION]);
  });

  it("La dirección «#/evolucion?asignatura=5643» abre P9 de ese curso sin esperar la ruta 21", async () => {
    window.history.replaceState(null, "", "#/evolucion?asignatura=5643");
    const { llamadas } = comoCoordinacionDelCurso();
    render(<App />);
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(window.location.hash).toBe("#/evolucion?asignatura=5643");
    expect(llamadas.map((l) => l.clave).slice(2).sort()).toEqual([CURSOS, EVOLUCION].sort());
  });

  it("La dirección «#/evolucion» lleva al profesor a su pantalla de llegada y no pide la ruta 23", async () => {
    window.history.replaceState(null, "", "#/evolucion");
    const { llamadas } = simularApi({
      [SESION]: json(200, usuarioDocente701),
      [PERIODOS]: json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-1": json(200, []),
    });
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave).filter((c) => c.includes("evolucion"))).toEqual([]);
  });

  it("Un fragmento mal formado de la evolución cae a la pantalla de llegada", async () => {
    for (const mal of ["#/evolucion?asignatura=56A3", "#/evolucion?asignatura=", "#/evolucion?asignatura=5643&x=1", "#/evolucion/5643"]) {
      window.history.replaceState(null, "", mal);
      comoCoordinacionDelCurso();
      const { unmount } = render(<App />);
      expect(await screen.findByRole("heading", { level: 1, name: "Avance del registro del curso" })).toBeInTheDocument();
      unmount();
    }
  });

  it("En P8 de 5643 la coordinación pulsa «Ver la evolución del curso», va a P9 y «Atrás» vuelve al resumen", async () => {
    comoCoordinacionDelCurso();
    window.history.replaceState(null, "", "#/resumen?asignatura=5643");
    const u = userEvent.setup();
    render(<App />);
    expect(await screen.findByText("23 de 33 alumnos en el nivel esperado o superior (69,7 %)")).toBeInTheDocument();
    const boton = screen.getByRole("button", { name: "Ver la evolución del curso" });
    // Va en su propia línea, debajo de la línea del curso y antes del bloque del R-18.
    const linea = screen.getByText("5643 Química General, periodo 2026-1");
    const r18 = screen.getByRole("button", { name: "Descargar el R-18 del curso (propuesta)" });
    expect(linea.compareDocumentPosition(boton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(boton.compareDocumentPosition(r18) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await u.click(boton);
    expect(await screen.findByRole("heading", { level: 1, name: "Evolución del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/evolucion?asignatura=5643");
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    await atras();
    expect(await screen.findByRole("heading", { level: 1, name: "Resumen del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/resumen?asignatura=5643");
    expect(await screen.findByText("23 de 33 alumnos en el nivel esperado o superior (69,7 %)")).toBeInTheDocument();
  });

  it("P7 de la coordinación enlaza cada curso con su P9, junto a «Ver el resumen del curso»", async () => {
    comoCoordinacionDelCurso();
    const u = userEvent.setup();
    render(<App />);
    const curso = await screen.findByRole("region", { name: "5643 Química General" });
    const botones = within(curso).getAllByRole("button").map((b) => b.textContent);
    expect(botones.slice(0, 2)).toEqual(["Ver el resumen del curso", "Ver la evolución del curso"]);
    const enlace = within(curso).getByRole("button", { name: "Ver la evolución del curso" });
    expect(enlace).toHaveAccessibleDescription("5643 Química General");
    await u.click(enlace);
    expect(await screen.findByRole("heading", { level: 1, name: "Evolución del curso" })).toBeInTheDocument();
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(window.location.hash).toBe("#/evolucion?asignatura=5643");
    expect(menu().getByRole("button", { name: "Evolución del curso", current: "page" })).toBeInTheDocument();
  });

  it("El selector «Curso» de P9 cambia el fragmento al curso elegido", async () => {
    const cursos = { periodo: "2026-1", cursos: [{ codigo: "450002", nombre: "Curso Inventado Uno" }, { codigo: "6511", nombre: "Curso Inventado Dos" }] };
    simularApi({
      [SESION]: json(200, usuarioCoordinacionCarrera),
      [PERIODOS]: json(200, UN_PERIODO),
      [AVANCE]: json(200, { ...avance5643, secciones: [], conteo: { ...avance5643.conteo, secciones: 0 } }),
      [CURSOS]: json(200, cursos),
      "GET /api/resumen-curso/evolucion?asignatura=450002": json(200, { ...evolucion5643, asignatura: { codigo: "450002", nombre: "Curso Inventado Uno" } }),
      "GET /api/resumen-curso/evolucion?asignatura=6511": json(200, { ...evolucion5643, asignatura: { codigo: "6511", nombre: "Curso Inventado Dos" } }),
    });
    const u = userEvent.setup();
    render(<App />);
    await screen.findByRole("navigation", { name: "Menú principal" });
    await u.click(menu().getByRole("button", { name: "Evolución del curso" }));
    await screen.findByText("450002 Curso Inventado Uno, todos los periodos de su cuenta");
    await u.selectOptions(screen.getByRole("combobox", { name: "Curso" }), "6511");
    expect(await screen.findByText("6511 Curso Inventado Dos, todos los periodos de su cuenta")).toBeInTheDocument();
    expect(window.location.hash).toBe("#/evolucion?asignatura=6511");
  });
});
