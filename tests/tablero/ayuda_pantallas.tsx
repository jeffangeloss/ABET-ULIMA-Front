// Ayudas de las pruebas de P8, P9 y P10: la ruta 28 simulada y las consultas por el nombre de cada pieza del lienzo.
import { render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { json, simularApi } from "../ayudas";
import type { RespuestaTablero } from "../../src/servicios/tablero";

/** Monta una pantalla con la ruta 28 simulada y espera a que dibuje el lienzo. */
export async function abrir(pantalla: ReactElement, respuesta: RespuestaTablero, nombreDelLienzo: RegExp) {
  const api = simularApi({ "GET /api/tablero": json(200, respuesta), "GET /api/tablero?carrera=AMB": json(200, respuesta) });
  const vista = render(pantalla);
  const lienzo = await screen.findByRole("group", { name: nombreDelLienzo });
  return { api, lienzo, ...vista };
}

/** Un segmentador por su encabezado. */
export const segmentador = (nombre: string) => {
  const grupo = document.querySelector(`[data-segmentador="${nombre}"]`);
  if (!(grupo instanceof HTMLElement)) throw new Error(`Sin el segmentador ${nombre}`);
  return grupo;
};

/** El mosaico o la fila de un valor de un segmentador. */
export const mosaico = (grupo: string, valor: string | RegExp) => within(segmentador(grupo)).getByRole("button", { name: valor });

/** Los nombres de los mosaicos de un segmentador, en su orden. */
export const mosaicos = (grupo: string) => within(segmentador(grupo)).getAllByRole("button").map((b) => b.textContent);

/** Un visual por su título. */
export const visual = (nombre: string | RegExp) => screen.getByRole("figure", { name: nombre });

/** Las filas de la tabla para el lector de pantalla de un gráfico: nombre de la fila y sus celdas. */
export function filasDeGrafico(figura: HTMLElement): string[][] {
  const tabla = within(figura).getByRole("table", { name: /cifras$/ });
  return within(tabla)
    .getAllByRole("row")
    .slice(1)
    .map((fila) => [...fila.querySelectorAll("th, td")].map((c) => c.textContent ?? ""));
}

/** Las filas del cuerpo de la tabla de secciones, con su pie. */
export function tablaDeSecciones() {
  const tabla = screen.getByRole("table", { name: "Secciones" });
  const cuerpo = tabla.querySelector("tbody")!;
  const pie = tabla.querySelector("tfoot")!;
  return {
    tabla,
    filas: [...cuerpo.querySelectorAll("tr")].map((tr) => [...tr.querySelectorAll("th, td")]),
    total: [...pie.querySelectorAll("th, td")],
  };
}
