// estado_de_espera.feature de la spec 025 (US-325), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Etapa } from "../../src/servicios/tipos";
import {
  abrir,
  ajena,
  avanceCon,
  coordinacionCurso,
  cursoCon,
  declarada,
  esperarP13,
  listaLa,
  marcasAhora,
  pendiente,
  principales,
  profesor999002,
  sinExport,
} from "./comun";

/** coordinacion.curso dicta la 999001/902 declarada y coordina 999001, con la 999001/901 de otro profesor en la etapa dada. */
function esperaDe901(etapa: Etapa = "SIN_CARGA") {
  const motivo = etapa === "PUBLICADA" ? "DECLARACION_PENDIENTE" : "SIN_CARGA_PUBLICADA";
  return abrir({
    usuario: coordinacionCurso(),
    secciones: [ajena(sinExport("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
    cursos: { "999001": cursoCon([pendiente("901", motivo), listaLa("902"), listaLa("903")]) },
    avance: avanceCon({ "999001/901": etapa, "999001/902": "PUBLICADA", "999001/903": "PUBLICADA" }),
  });
}

describe("El estado de espera", () => {
  it("La coordinación que ya declaró espera el export de otra sección", async () => {
    esperaDe901();
    expect(await screen.findByText("Por ahora no le toca nada.")).toBeInTheDocument();
    expect(
      screen.getByText("El R-18 de 999001 espera el R-17 de la sección 901, que sube su profesor. 2 de 3 secciones con R-17 listo."),
    ).toBeInTheDocument();
    expect(marcasAhora()).toHaveLength(0);
    expect(principales()).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Ir a 999001 para ver qué falta" }));
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/r18?asignatura=999001");
  });

  it.each([
    { etapa: "SIN_CARGA" as const, frase: "que sube su profesor" },
    { etapa: "CON_RECHAZO" as const, frase: "que corrige su profesor" },
    { etapa: "PUBLICADA" as const, frase: "que termina su profesor" },
    { etapa: "SIN_PROFESOR" as const, frase: "que todavía no tiene profesor asignado" },
  ])("La espera nombra cada causa con su verbo", async ({ etapa, frase }) => {
    esperaDe901(etapa);
    await screen.findByText("Por ahora no le toca nada.");
    expect(screen.getByText(new RegExp(`^El R-18 de 999001 espera el R-17 de la sección 901, ${frase}\\.`))).toBeInTheDocument();
    for (const otra of ["que sube su profesor", "que corrige su profesor", "que termina su profesor", "que todavía no tiene"].filter((f) => !frase.startsWith(f))) {
      expect(screen.queryByText(new RegExp(otra))).toBeNull();
    }
  });

  it("La espera de un curso de una sola sección dice «sección» en singular", async () => {
    abrir({
      usuario: coordinacionCurso(["999002"]),
      secciones: [declarada("999001/902"), ajena(sinExport("999002/901"))],
      cursos: { "999002": cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA")], { asignatura: "999002" }) },
      avance: avanceCon({ "999001/902": "PUBLICADA", "999002/901": "SIN_CARGA" }),
    });
    expect(await screen.findByText("Por ahora no le toca nada.")).toBeInTheDocument();
    expect(screen.getByText("El R-18 de 999002 espera el R-17 de la sección 901, que sube su profesor. 0 de 1 sección con R-17 listo.")).toBeInTheDocument();
    expect(screen.getByRole("main").textContent).not.toContain("0 de 1 secciones");
  });

  it("Un profesor con su única sección sin plan lee qué falta", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901", { tiene_plan: false, pi: [] })] });
    expect(await screen.findByText("Por ahora no le toca nada.")).toBeInTheDocument();
    expect(screen.getByText("La sección 901 espera el plan de medición, que registra la Coordinación de la carrera.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /para ver qué falta/ })).toBeNull();
  });

  it("La espera no nombra a ninguna persona", async () => {
    esperaDe901();
    await screen.findByText("Por ahora no le toca nada.");
    await esperarP13();
    const texto = screen.getByRole("main").textContent ?? "";
    expect(texto).not.toMatch(/@|example\.invalid|profesor\.\d|coordinacion\.curso/);
  });
});
