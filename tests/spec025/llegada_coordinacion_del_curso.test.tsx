// llegada_coordinacion_del_curso.feature de la spec 025 (US-339, entrega 2), los escenarios @corte2 con @delegado_a_vitest. La
// coordinación del curso que no dicta llega a P13 con su R-18. Solo datos inventados.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  abrir,
  ajena,
  botonesDe,
  coordinacionCurso,
  cursoCon,
  cursoDeclarado,
  declarada,
  esperarP13,
  guardados,
  libro,
  listaLa,
  marcasAhora,
  observarGuardado,
  pendiente,
  principales,
  respuestaJson,
  tarjeta,
} from "./comun";

observarGuardado();

const menu = () => within(screen.getByRole("navigation", { name: "Menú principal" }));
const visibles = () => menu().getAllByRole("button").map((b) => (b.querySelector("[data-rotulo]")?.textContent ?? b.textContent ?? "").trim());
/** Las tres secciones de 999001, de otros profesores: la cuenta no dicta ninguna. */
const ajenas = [ajena(declarada("999001/901")), ajena(declarada("999001/902")), ajena(declarada("999001/903"))];
const sinDictar = (coordina: string[] = ["999001"]) => coordinacionCurso(coordina, false);

describe("La llegada de la coordinación del curso que no dicta", () => {
  it("Con todos los R-17 listos la tarjeta es el R-18 del curso", async () => {
    abrir({ usuario: sinDictar(), secciones: ajenas, cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) } });
    const t = await tarjeta();
    expect(window.location.hash).toBe("#/siguiente");
    expect(t.getByText("Coordinación del curso")).toBeInTheDocument();
    expect(t.getByText("R-18 del curso 999001 · Paso 2 de 4")).toBeInTheDocument();
    expect(t.queryByText("Profesor")).toBeNull();
    expect(screen.queryByRole("heading", { level: 1, name: "Avance del registro del curso" })).toBeNull();
  });

  it("Mientras falten R-17 la coordinación del curso ve la espera", async () => {
    abrir({
      usuario: sinDictar(),
      secciones: ajenas,
      cursos: { "999001": cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]) },
    });
    expect(await screen.findByRole("heading", { level: 2, name: "Por ahora no le toca nada." })).toBeInTheDocument();
    expect(screen.getByText(/^El R-18 de 999001 espera el R-17 de la sección 901/)).toBeInTheDocument();
    expect(screen.queryByRole("article")).toBeNull();
    expect(principales()).toHaveLength(0);
    expect(marcasAhora()).toHaveLength(0);
  });

  it("El avance del registro sigue en el menú de la coordinación del curso", async () => {
    abrir({ usuario: sinDictar(), secciones: ajenas, cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) } });
    await esperarP13();
    expect(visibles()[0]).toBe("Mi siguiente paso");
    expect(visibles()).toContain("Avance del registro del curso");
    expect(visibles().filter((r) => r === "Mi siguiente paso")).toHaveLength(1);
  });

  it("Con el R-18 declarado y sin descargar la tarjeta es su descarga", async () => {
    let yaDescargo = false;
    const api = abrir({
      usuario: sinDictar(),
      secciones: ajenas,
      cursos: { "999001": () => respuestaJson(200, cursoDeclarado(["901", "902", "903"], yaDescargo)) },
      rutas: {
        "GET /api/resumen-curso/r18.xlsx": () => {
          yaDescargo = true;
          return libro("R018_999001_2026-2.xlsx");
        },
      },
    });
    const t = await tarjeta();
    expect(t.getByText("R-18 del curso 999001 · Paso 4 de 4")).toBeInTheDocument();
    expect(t.getByText("Declarado. Falta descargarlo.")).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Descargar el R-18 del curso 999001"]);
    expect(t.getByText("Coordinación del curso")).toBeInTheDocument();
    expect(marcasAhora()).toHaveLength(1);
    // Al descargar, el curso pasa a «Hecho» sin recargar: el fin dice que no le falta nada y el foco pasa a su título.
    await userEvent.click(principales()[0]);
    await waitFor(() => expect(guardados).toHaveLength(1));
    const fin = await screen.findByRole("heading", { level: 2, name: "Ya declaró y descargó el R-18 de su curso. No le falta nada." });
    expect(fin).toHaveFocus();
    expect(api.r22()).toHaveLength(1);
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("Sin R-17 propios y con el R-18 declarado", async () => {
    abrir({ usuario: sinDictar(), secciones: ajenas, cursos: { "999001": cursoDeclarado(["901", "902", "903"], true) } });
    expect(await screen.findByRole("heading", { level: 2, name: "Ya declaró y descargó el R-18 de su curso. No le falta nada." })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Ver el R-18 del curso 999001" })).toBeInTheDocument();
    expect(screen.queryByText("No tiene secciones asignadas en el periodo 2026-2.")).toBeNull();
    // El fin no trae controles de descarga ni la marca «Ahora».
    expect(screen.queryByRole("link", { name: /^Descargar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Descargar/ })).toBeNull();
    expect(marcasAhora()).toHaveLength(0);
  });

  it("Con dos cursos declarados y descargados el fin habla en plural", async () => {
    abrir({
      usuario: sinDictar(["999001", "999002"]),
      secciones: [],
      cursos: { "999001": cursoDeclarado(["901", "902", "903"], true), "999002": cursoDeclarado(["901"], true, { asignatura: "999002" }) },
    });
    expect(await screen.findByRole("heading", { level: 2, name: "Ya declaró y descargó el R-18 de sus 2 cursos. No le falta nada." })).toBeInTheDocument();
    await screen.findByRole("button", { name: "Ver también el R-18 del curso 999002" });
    expect(botonesDe()).toEqual(["Ver el R-18 del curso 999001", "Ver también el R-18 del curso 999002", "Ver todas mis secciones"]);
    expect(screen.queryByText(/de su curso\./)).toBeNull();
  });
});
