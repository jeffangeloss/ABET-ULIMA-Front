// Spec 020, US-221. Escenarios @delegado_a_vitest de respuesta_de_la_meta_sin_excedente.feature del Back. Cada «it» lleva el
// título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { constancia31, indicadores31 } from "../../e2e/api_simulada";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { json, simularApi } from "../ayudas";
import { constanciaConError } from "../respuestas";
import {
  indicadores410Ambar,
  indicadores410ConError,
  resultados412Meta,
} from "../respuestas_meta";
import { comoVa, montarP4, panelDe, vaAntes } from "../spec015/comun";

const constancia410 = { ...constanciaConError, carga_id: 7 };
const SIN_FRASE = null;
const VIEJAS = /Pasó la meta|Llegó justo|la meta pedía/;

describe("US-221 · La respuesta de la meta dice si la sección llegó y cuántos alumnos le faltaron", () => {
  it("Con un solo alumno la frase va en singular", async () => {
    montarP4(constancia31, indicadores31);
    const panel = await panelDe("6.1");
    expect(within(panel).getByText("Le faltó 1 alumno para llegar a la meta.")).toBeInTheDocument();
    expect(panel.textContent).not.toMatch(/Le faltaron|la meta pedía/);
  });

  it.each([
    { pi: "5.1", alumnos: SIN_FRASE },
    { pi: "5.2", alumnos: "Le faltaron 3 alumnos para llegar a la meta." },
    { pi: "5.3", alumnos: SIN_FRASE },
  ])("P6 dice lo mismo que el panel de P4 en cada PI ($pi)", async ({ pi, alumnos }) => {
    simularApi({ "GET /api/resultados": json(200, resultados412Meta) });
    render(<MisLogros usuario={{ correo: "docente.varias@example.invalid", rol: "PROFESOR" }} alVolver={vi.fn()} />);
    const so5 = await screen.findByRole("region", { name: "SO 5" });
    const fila = within(so5)
      .getAllByRole("listitem")
      .filter((li) => li.querySelector("p")?.textContent?.startsWith(`${pi} · Sección 412 de 450002`));
    expect(fila).toHaveLength(1);
    const frase = fila[0].querySelector("[data-frase-alumnos]");
    if (alumnos === null) expect(frase).toBeNull();
    else expect(frase?.textContent).toBe(alumnos);
    expect(fila[0].textContent).not.toMatch(VIEJAS);
  });

  it("Los alumnos sin evidencia se dicen con el verbo del R-17 llenado", async () => {
    const dos = montarP4(constancia410, indicadores410Ambar);
    const plural = within(await panelDe("5.3")).getByText(
      "2 alumnos sin evidencia en este PI no han sido considerados en este porcentaje.",
    );
    expect(plural.textContent).not.toMatch(/no entran/);
    dos.unmount();
    const uno = { ...indicadores410Ambar, indicadores: indicadores410Ambar.indicadores.map((i) => (i.pi === "5.3" ? { ...i, sin_evidencia: 1 } : i)) };
    montarP4(constancia410, uno);
    expect(
      within(await panelDe("5.3")).getByText("1 alumno sin evidencia en este PI no ha sido considerado en este porcentaje."),
    ).toBeInTheDocument();
  });

  it("El aviso de los alumnos rechazados nombra el nivel", async () => {
    const doce = montarP4(constancia31, indicadores31);
    const region = await comoVa();
    const texto = "Faltan 12 alumnos en este resultado, porque sus filas se rechazaron por el nivel. Están en «Rechazos».";
    const encontrados = screen.getAllByText(texto);
    expect(encontrados).toHaveLength(1);
    expect(vaAntes(encontrados[0], within(region).getByRole("table"))).toBe(true);
    expect(region.textContent).not.toMatch(/por la nota/);
    doce.unmount();
    montarP4(constancia410, indicadores410ConError);
    await comoVa();
    expect(screen.getAllByText("Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos».")).toHaveLength(1);
  });
});
