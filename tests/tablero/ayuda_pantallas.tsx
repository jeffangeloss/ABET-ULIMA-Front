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

/** La tabla para el lector de pantalla de una pieza (spec 026, T801): sus columnas y sus filas, con el nombre de la fila primero. */
export function tablaDeLaPieza(figura: HTMLElement): { columnas: string[]; filas: string[][] } {
  const tabla = figura.querySelector("table");
  if (tabla === null) throw new Error("La pieza no tiene tabla para el lector de pantalla");
  return {
    columnas: [...tabla.querySelectorAll("thead th")].map((c) => c.textContent ?? ""),
    filas: [...tabla.querySelectorAll("tbody tr")].map((fila) => [...fila.querySelectorAll("th, td")].map((c) => c.textContent ?? "")),
  };
}

/** El lienzo del tablero por rol. */
export const lienzoDelTablero = () => {
  const lienzo = document.querySelector('[data-componente="lienzo"]');
  if (!(lienzo instanceof HTMLElement)) throw new Error("Sin el lienzo del tablero");
  return lienzo;
};

/** Las piezas del lienzo, en el orden en que se dibujan. */
export const piezasDelLienzo = (): HTMLElement[] => [...lienzoDelTablero().querySelectorAll<HTMLElement>("figure")];

/** Los segmentadores del riel, con el rótulo que dicen, en su orden. */
export const mosaicosDelRiel = (): string[] => [...document.querySelectorAll("[data-segmentador]")].map((e) => e.getAttribute("data-segmentador") ?? "");

/** El texto que ve quien mira la pantalla: sin lo que es solo para el lector de pantalla. */
export function textoVisible(elemento: Element): string {
  const copia = elemento.cloneNode(true) as Element;
  for (const oculto of copia.querySelectorAll(".sr-only")) oculto.remove();
  return (copia.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** La línea de contexto del tablero. */
export const lineaDeContexto = () => document.querySelector('[data-componente="linea-de-contexto"]')?.textContent ?? null;
