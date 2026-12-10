import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { constanciaConError } from "../respuestas";
import { indicadores410ConError } from "../respuestas_meta";
import { comoVa, montarP4, vaAntes } from "./comun";

// Escenario @delegado_a_vitest de US-125 en specs/015-alumnos-para-la-meta/aceptacion/respuesta_de_la_meta.feature del Back.
it("«Cómo va su sección» va antes de los rechazos y abre con la tabla de niveles", async () => {
  montarP4(constanciaConError, indicadores410ConError);
  const seccion = await comoVa();
  expect(vaAntes(seccion, screen.getByRole("heading", { name: "Rechazos" }))).toBe(true);
  expect(vaAntes(seccion, screen.getByRole("heading", { name: "Constancia" }))).toBe(true);
  const tabla = within(seccion).getByRole("table", { name: "Niveles y semáforo por PI" });
  const aviso = within(seccion).getByText(/^Falta 1 alumno en este resultado/);
  expect(vaAntes(aviso, tabla)).toBe(true);
  expect(within(tabla).getAllByRole("rowheader").map((fila) => fila.textContent)).toEqual(["5.1", "5.2", "5.3"]);
  expect(seccion.querySelector("[data-tarjeta-pi]")).toBeNull();
});
