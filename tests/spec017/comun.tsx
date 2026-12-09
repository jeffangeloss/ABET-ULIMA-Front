// Ayudas comunes de las pruebas de P4 de la spec 017 (US-148 y US-149). Montan ResultadoCarga con las rutas 13 y 14
// simuladas, como tests/spec005/declaracion.test.tsx, y solo usan datos inventados.
import { render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import type { Textos } from "../../src/componentes/AnalisisPorIndicador";
import type { Constancia, CuerpoBorrador, IndicadoresCarga, Mejora, Rol } from "../../src/servicios/tipos";
import { json, simularApi, type Respuesta } from "../ayudas";
import { constanciaConError } from "../respuestas";
import { indicadores410, mejoraVaciaConCatalogo } from "../respuestas_mejora";

export type Ruta = Respuesta | ((init: RequestInit | undefined) => Respuesta | Promise<Respuesta>);

export const GUARDADO = { version: 4, actualizado_en: "2026-12-09T15:10:00-05:00" };
export const NOMBRES = ["Contenido", "Metodología", "Alumnos", "Articulación curricular"];

interface Opciones {
  indicadores?: IndicadoresCarga;
  mejora?: Mejora;
  rol?: Rol;
  rutas?: Record<string, Ruta>;
  alVerCarga?: (cargaId: number, textos?: Textos) => void;
  textosTraidos?: Textos;
}

/** P4 de la 410 (carga 7) con las rutas 13 y 14 simuladas. Por omisión, un Back con la 017 y una carga sin texto. */
export function montar({
  indicadores = indicadores410,
  mejora = mejoraVaciaConCatalogo,
  rol = "PROFESOR",
  rutas = {},
  alVerCarga,
  textosTraidos,
}: Opciones = {}) {
  const id = indicadores.carga_id;
  const constancia: Constancia = { ...constanciaConError, carga_id: id };
  const api = simularApi({
    [`GET /api/cargas/${id}/indicadores`]: json(200, indicadores),
    [`GET /api/cargas/${id}/mejora`]: json(200, mejora),
    ...rutas,
  });
  render(
    <ResultadoCarga cargaId={id} rol={rol} constanciaInicial={constancia} alVolver={vi.fn()} alVerCarga={alVerCarga} textosTraidos={textosTraidos} />,
  );
  return api;
}

export const analisis = () => screen.findByRole("region", { name: "Análisis por indicador" });

/** El bloque de un PI, por su encabezado «5.2 · Oportunidad de mejora». */
export function bloque(region: HTMLElement, pi: string) {
  const encabezado = within(region).getByRole("heading", { name: new RegExp(`^${pi.replace(".", "\\.")}( ·|$)`) });
  const el = encabezado.closest("[data-pi]");
  if (!(el instanceof HTMLElement)) throw new Error(`Sin el bloque de ${pi}`);
  return el;
}

/** El grupo de casillas de un campo de un PI, por el nombre de su leyenda. */
export function grupo(b: HTMLElement, campo: "causa" | "acción", pi: string) {
  return within(b).getByRole("group", { name: `Categorías de la ${campo} de ${pi}` });
}

/** La casilla de una categoría dentro de un grupo, por su nombre escrito. */
export const casilla = (g: HTMLElement, nombre: string) => within(g).getByRole("checkbox", { name: nombre });

export function puts(llamadas: { clave: string; init: RequestInit | undefined }[]) {
  return llamadas.filter((l) => l.clave.startsWith("PUT ")).map((l) => JSON.parse(String(l.init!.body)) as CuerpoBorrador);
}
