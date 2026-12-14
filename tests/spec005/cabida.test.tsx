// Tope por campo de P4 según los PI de la carga (contrato, sección 13.3, cambio del 2026-12-08). Con 6 PI el R-17 solo
// admite 561 caracteres por campo, y el contador de cada campo lo dice antes de guardar en vez de enterarse con un rechazo.
// Pedido de Jefferson del 2026-12-14: se quita la línea de ayuda «Con 6 indicadores, el R-17 admite hasta 561 caracteres
// por campo. Cada salto de línea ocupa un renglón.», que salía sobre los bloques con un tope menor de 800.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import type { CuerpoBorrador, IndicadoresCarga, Mejora } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { constanciaConError } from "../respuestas";
import { borradorDe, indicadoresConPi, mejoraVacia } from "../respuestas_mejora";

const SEIS = indicadoresConPi(["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"]);
const CUATRO = indicadoresConPi(["5.1", "5.2", "5.3", "5.4"]);

function montar(indicadores: IndicadoresCarga, mejora: Mejora, rutas: Parameters<typeof simularApi>[0] = {}) {
  const id = indicadores.carga_id;
  const api = simularApi({
    [`GET /api/cargas/${id}/indicadores`]: json(200, indicadores),
    [`GET /api/cargas/${id}/mejora`]: json(200, mejora),
    ...rutas,
  });
  render(<ResultadoCarga cargaId={id} rol="PROFESOR" constanciaInicial={{ ...constanciaConError, carga_id: id }} alVolver={vi.fn()} />);
  return api;
}

const analisis = () => screen.findByRole("region", { name: "Análisis por indicador" });
const primerCampo = (region: HTMLElement) => within(region).getAllByRole("textbox")[0];

describe("Tope por campo de P4 según el R-17", () => {
  it("con 6 PI muestra «de 561 caracteres» bajo cada campo y ninguna línea de ayuda sobre el tope", async () => {
    montar(SEIS, { ...mejoraVacia, tope_por_campo: 561 });
    const region = await analisis();
    expect(within(region).getAllByText("0 de 561 caracteres")).toHaveLength(12);
    expect(screen.queryByText(/el R-17 admite hasta/)).toBeNull();
    expect(screen.queryByText(/ocupa un renglón/)).toBeNull();
    expect(within(region).queryByText(/de 800 caracteres/)).toBeNull();
  });

  it("con 4 PI dice «de 800 caracteres» y no muestra la ayuda", async () => {
    montar(CUATRO, { ...mejoraVacia, tope_por_campo: 800 });
    const region = await analisis();
    expect(within(region).getAllByText("0 de 800 caracteres")).toHaveLength(8);
    expect(within(region).queryByText(/el R-17 admite hasta/)).toBeNull();
  });

  it("sin el campo de la respuesta cae a 800 y no muestra la ayuda", async () => {
    montar(SEIS, mejoraVacia);
    const region = await analisis();
    expect(within(region).getAllByText("0 de 800 caracteres")).toHaveLength(12);
    expect(within(region).queryByText(/el R-17 admite hasta/)).toBeNull();
  });

  it("un texto heredado de 600 caracteres con tope 561 se marca, no se guarda ni deja declarar", async () => {
    const heredado = { "4.1": { causa: "a".repeat(600), accion: "Revisar el avance en clase." } };
    const { llamadas } = montar(SEIS, {
      ...mejoraVacia,
      tope_por_campo: 561,
      borrador: borradorDe(SEIS, heredado, 2),
    });
    const region = await analisis();
    const causa = primerCampo(region);
    expect(within(region).getByText("600 de 561 caracteres")).toBeInTheDocument();
    expect(causa).toHaveAttribute("aria-invalid", "true");
    expect(causa).not.toHaveAttribute("maxlength");
    expect(screen.getByRole("button", { name: "Guardar declaración" })).toBeDisabled();
    // La persona corrige una palabra y sigue pasada del tope: al salir del campo el guardado se bloquea con el mensaje.
    fireEvent.change(causa, { target: { value: "a".repeat(601) } });
    fireEvent.blur(causa);
    expect(await within(region).findByText("Cada campo admite hasta 561 caracteres.")).toBeInTheDocument();
    expect(llamadas.filter((l) => l.clave.startsWith("PUT "))).toHaveLength(0);
  });

  it("561 caracteres exactos caben con tope 561", async () => {
    const { llamadas } = montar(SEIS, { ...mejoraVacia, tope_por_campo: 561 }, {
      "PUT /api/cargas/21/mejora/borrador": json(200, { version: 1, actualizado_en: "2026-12-08T10:00:00-05:00" }),
    });
    const region = await analisis();
    const causa = primerCampo(region);
    fireEvent.change(causa, { target: { value: "a".repeat(561) } });
    expect(within(region).getByText("561 de 561 caracteres")).toBeInTheDocument();
    expect(causa).toHaveAttribute("aria-invalid", "false");
    fireEvent.blur(causa);
    await waitFor(() => expect(llamadas.filter((l) => l.clave.startsWith("PUT "))).toHaveLength(1));
    const cuerpo = JSON.parse(String(llamadas.find((l) => l.clave.startsWith("PUT "))!.init!.body)) as CuerpoBorrador;
    expect(cuerpo.indicadores[0].causa).toHaveLength(561);
  });

  it("el 422 NO_CABE se muestra tal como llega del Back y conserva el texto", async () => {
    const detalle =
      "El análisis no cabe en el R-17. Con 6 indicadores, cada campo admite hasta 561 caracteres, y cada salto de línea ocupa un renglón. Acorte la causa o la acción de algún indicador.";
    const completo = Object.fromEntries(
      SEIS.indicadores.map((i) => [i.pi, { causa: "Causa breve inventada.", accion: "Acción breve inventada." }]),
    );
    montar(SEIS, { ...mejoraVacia, tope_por_campo: 561, borrador: borradorDe(SEIS, completo, 2) }, {
      "POST /api/cargas/21/mejora/declaracion": json(422, { code: "NO_CABE", detail: detalle }),
    });
    const region = await analisis();
    await userEvent.setup().click(screen.getByRole("button", { name: "Guardar declaración" }));
    expect(await within(region).findByText(detalle)).toBeInTheDocument();
    expect(primerCampo(region)).toHaveValue("Causa breve inventada.");
  });
});
