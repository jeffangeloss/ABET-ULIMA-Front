// orden_de_los_pasos.feature de la spec 025 (US-323), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrir,
  ajena,
  analisisDe,
  conCambios,
  coordinacionCurso,
  curso999002,
  cursoCon,
  declarada,
  despues,
  entradaDelMenu,
  esperarP13,
  listaLa,
  marcasAhora,
  MSG_409,
  pendiente,
  profesor901,
  profesor999002,
  respuestaJson,
  sinExport,
  tarjeta,
} from "./comun";

const TODOS = [listaLa("901"), listaLa("902"), listaLa("903")];
const PI = { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "Causa del curso.", accion: "Acción del curso.", categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const] };

describe("El orden de los pasos con varias secciones y papeles", () => {
  it("Una sección con cambios sin declarar va antes que una sección sin export", async () => {
    abrir({
      usuario: profesor901,
      secciones: [sinExport("999001/901"), conCambios("999002/901")],
      analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true, cambios: true }) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 del curso 999002 · Paso 3 de 4")).toBeInTheDocument();
    expect(within(despues()!).getByText("R-17 de la sección 901 del curso 999001 · Paso 1 de 4")).toBeInTheDocument();
  });

  it("Las secciones sin cambios siguen el orden de la ruta 4", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901"), sinExport("999002/901")] });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 del curso 999001 · Paso 1 de 4")).toBeInTheDocument();
    expect(t.queryByText(/curso 999002/)).toBeNull();
  });

  it("La sección propia va antes que el R-18 del curso que coordina", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), conCambios("999001/902"), ajena(declarada("999001/903"))],
      analisis: { 502: analisisDe("999001/902", ["1.1", "2.1"], { declarada: true, cambios: true }) },
      cursos: { "999001": cursoCon(TODOS) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 902 · Paso 3 de 4")).toBeInTheDocument();
    const item = within(despues()!).getByRole("listitem");
    expect(within(item).getByText("R-18 del curso 999001 · Paso 2 de 4")).toBeInTheDocument();
    expect(within(item).getByText("Coordinación del curso")).toBeInTheDocument();
  });

  it("Un R-18 que espera R-17 no es un pendiente", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), sinExport("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 902 · Paso 1 de 4")).toBeInTheDocument();
    expect(despues()).toBeNull();
    await waitFor(() => expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 1 pendiente"));
  });

  it("Un R-18 con cambios sin declarar va antes que un R-18 por escribir", async () => {
    const declaracion = { declarada_en: "2026-12-05T15:15:00Z", indicadores: [{ ...PI, causa: "Causa declarada antes." }] };
    abrir({
      usuario: coordinacionCurso(["999001", "999002"]),
      secciones: [declarada("999001/902")],
      cursos: { "999001": cursoCon(TODOS), "999002": curso999002({ borrador: { version: 2, actualizado_en: null, indicadores: [PI] }, declaracion }) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-18 del curso 999002 · Paso 3 de 4")).toBeInTheDocument();
    expect(within(despues()!).getByText("R-18 del curso 999001 · Paso 2 de 4")).toBeInTheDocument();
  });

  it("La razón del paso 2 del R-18 de un curso de una sola sección va en singular", async () => {
    abrir({
      usuario: coordinacionCurso(["999002"]),
      secciones: [declarada("999001/902"), ajena(declarada("999002/901"))],
      cursos: { "999002": curso999002() },
    });
    const t = await tarjeta();
    expect(t.getByText("R-18 del curso 999002 · Paso 2 de 4")).toBeInTheDocument();
    expect(t.getByText("La sección 901 tiene su R-17 listo. Ya puede escribir el análisis del curso.")).toBeInTheDocument();
    expect(screen.getByRole("main").textContent).not.toContain("Las 1 secciones");
  });

  it("Una sección de otra persona nunca entra en los pasos", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(sinExport("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]) },
    });
    expect(await screen.findByText("Por ahora no le toca nada.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /subir.*export de la sección 901/ })).toBeNull();
  });

  it("Un curso que la ruta 29 rechaza con 409 queda fuera sin mensaje", async () => {
    abrir({
      usuario: coordinacionCurso(["999001", "999009"]),
      secciones: [ajena(declarada("999001/901")), sinExport("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]), "999009": respuestaJson(409, { detail: MSG_409 }) },
    });
    await tarjeta();
    expect(screen.getByRole("main").textContent).not.toContain("999009");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Una sección sin plan de medición no es un pendiente", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901", { tiene_plan: false, pi: [] })] });
    await screen.findByText("Por ahora no le toca nada.");
    await esperarP13();
    expect(marcasAhora()).toHaveLength(0);
    expect(within(entradaDelMenu()).queryByText(/^\d+$/)).toBeNull();
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
  });
});
