// P4 de la spec 015 con las rutas 13 y 14 simuladas.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import type { Constancia, IndicadoresCarga, Mejora, Rol } from "../../src/servicios/tipos";
import { json, simularApi, type Respuesta } from "../ayudas";
import { mejoraVacia } from "../respuestas_mejora";

/** Monta P4 de una carga con la ruta 13 dada, que puede ser una respuesta ya armada, y la ruta 14 sin texto. */
export function montarP4(
  constancia: Constancia,
  indicadores: IndicadoresCarga | Respuesta | (() => Promise<Respuesta>),
  opciones: { rol?: Rol; mejora?: Mejora | Respuesta; rutas?: Parameters<typeof simularApi>[0] } = {},
) {
  const id = constancia.carga_id;
  const mejora = opciones.mejora ?? mejoraVacia;
  const api = simularApi({
    ...opciones.rutas,
    [`GET /api/cargas/${id}/indicadores`]:
      typeof indicadores === "function" ? indicadores : "status" in indicadores ? indicadores : json(200, indicadores),
    [`GET /api/cargas/${id}/mejora`]: "status" in mejora ? mejora : json(200, mejora),
  });
  const vista = render(
    <ResultadoCarga cargaId={id} rol={opciones.rol ?? "PROFESOR"} constanciaInicial={constancia} alVolver={vi.fn()} />,
  );
  return { ...vista, ...api };
}

/** La sección «Cómo va su sección», cuando ya trae la tabla de niveles. */
export async function comoVa(): Promise<HTMLElement> {
  return screen.findByRole("region", { name: "Cómo va su sección" });
}

export async function panelDe(pi: string): Promise<HTMLElement> {
  const analisis = await screen.findByRole("region", { name: "Análisis por indicador" });
  const pestaña = within(analisis).queryByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
  if (pestaña) fireEvent.click(pestaña);
  const panel = analisis.querySelector<HTMLElement>(`[data-pi="${pi}"]`);
  if (!panel) throw new Error(`No está el panel del PI ${pi}`);
  return panel;
}

/** Verdadero si el nodo `a` va antes que el nodo `b` en el documento. */
export const vaAntes = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

