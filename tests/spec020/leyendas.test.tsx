// Spec 020, US-222. Escenarios @delegado_a_vitest de leyendas.feature del Back. Cada «it» lleva el título exacto del escenario.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { indicadores410 } from "../respuestas_mejora";
import { constancia412, indicadores412Meta } from "../respuestas_meta";
import { constanciaConError } from "../respuestas";
import { comoVa, montarP4, tarjetasDe, vaAntes } from "../spec015/comun";

describe("US-222 · Las leyendas dicen qué significa cada muestra", () => {
  it("La leyenda de los cuadritos dice qué significa cada muestra, en orden y como lista", async () => {
    montarP4(constancia412, indicadores412Meta);
    const region = await comoVa();
    const listas = within(region).getAllByRole("list", { name: "Leyenda de los cuadritos" });
    expect(listas).toHaveLength(1);
    expect(vaAntes(listas[0], tarjetasDe(region)[0])).toBe(true);
    const items = within(listas[0]).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "Alumno que llegó al nivel esperado",
      "Alumno que a la sección le faltó para llegar a la meta",
      "Otro alumno que no llegó al nivel esperado",
      "Alumno con el que la sección llega a la meta",
    ]);
    // Cada muestra se distingue por su borde o su relleno, y la de la meta lleva su barra.
    const muestras = Array.from(listas[0].querySelectorAll<HTMLElement>("[data-muestra]"));
    expect(new Set(muestras.map((m) => `${m.className}|${m.querySelector("[data-marca-meta]") !== null}`)).size).toBe(4);
    expect(muestras[0].className).toMatch(/forced-colors:border-8/);
  });

  it("Ningún rótulo de la leyenda describe cómo se dibuja la muestra", async () => {
    montarP4(constancia412, indicadores412Meta);
    const leyenda = within(await comoVa()).getByRole("list", { name: "Leyenda de los cuadritos" });
    expect(leyenda.textContent).not.toMatch(/Lleno|Vacío|borde doble|Borde grueso/i);
  });

  it.each([
    { corte: null, leyenda: "Verde: el logro llega a la meta de 80 %. Rojo: todavía no llega." },
    { corte: 75.0, leyenda: "Verde: desde la meta de 80 %. Ámbar: desde 75 % hasta debajo de la meta. Rojo: debajo de 75 %." },
  ])("La leyenda del semáforo dice qué significa cada color ($corte)", async ({ corte, leyenda }) => {
    montarP4({ ...constanciaConError, carga_id: 7 }, { ...indicadores410, meta_pct: 80.0, corte_rojo_pct: corte });
    const region = await comoVa();
    expect(within(region).getByText(leyenda)).toBeInTheDocument();
    expect(screen.queryByText(/Verde,|Rojo,|Ámbar,|alcanza/)).toBeNull();
  });
});
