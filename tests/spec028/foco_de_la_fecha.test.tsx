// Revisión de la entrega 1 (spec 028, US-389). El formulario de la fecha de P7 no deja el foco en el aire: al abrirlo va a su primer campo
// y al cancelar vuelve al botón que lo abrió. Solo datos inventados.
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP7, avanceConR17, direccionAmb, R17_LISTO, respuestaJson } from "./comun";

const abrirLaTarjeta = async () => {
  abrirP7({ usuario: direccionAmb, avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO] }), rutas: { "GET /api/fecha-limite": respuestaJson(200, { fecha_limite: null }) } });
  return within(await screen.findByRole("region", { name: "Fecha límite del registro" }));
};

describe("US-389 · El foco del formulario de la fecha", () => {
  it("Al abrir el formulario el foco va al día y al cancelar vuelve al botón", async () => {
    const tarjeta = await abrirLaTarjeta();
    fireEvent.click(await tarjeta.findByRole("button", { name: "Fijar fecha límite" }));
    expect(document.activeElement).toBe(tarjeta.getByLabelText("Día"));
    fireEvent.click(tarjeta.getByRole("button", { name: "Cancelar" }));
    expect(document.activeElement).toBe(tarjeta.getByRole("button", { name: "Fijar fecha límite" }));
  });
});
