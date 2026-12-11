// Spec 020, US-222. Escenarios @delegado_a_vitest de leyendas.feature del Back. Cada «it» lleva el título exacto del escenario.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { indicadores410 } from "../respuestas_mejora";
import { constanciaConError } from "../respuestas";
import { comoVa, montarP4 } from "../spec015/comun";

describe("US-222 · La leyenda del semáforo", () => {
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
