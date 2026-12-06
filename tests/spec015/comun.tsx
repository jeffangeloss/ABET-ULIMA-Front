// Ayudas comunes de las pruebas de la spec 015. P4 se monta con las rutas 13 y 14 simuladas, y cada tarjeta se lee por su
// atributo data-tarjeta-pi, que la prueba de contraste y los escenarios de Playwright comparten.
import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import type { Constancia, IndicadoresCarga, Mejora, Rol } from "../../src/servicios/tipos";
import { json, simularApi, type Respuesta } from "../ayudas";
import { mejoraVacia } from "../respuestas_mejora";

/** Monta P4 de una carga con la ruta 13 dada, que puede ser una respuesta ya armada, y la ruta 14 sin texto. */
export function montarP4(
  constancia: Constancia,
  indicadores: IndicadoresCarga | Respuesta | (() => Promise<Respuesta>),
  opciones: { rol?: Rol; mejora?: Mejora | Respuesta } = {},
) {
  const id = constancia.carga_id;
  const mejora = opciones.mejora ?? mejoraVacia;
  const api = simularApi({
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

/** La tarjeta de un PI, o falla si no hay exactamente una. */
export function tarjetaDe(region: HTMLElement, pi: string): HTMLElement {
  const encontradas = region.querySelectorAll<HTMLElement>(`[data-tarjeta-pi="${pi}"]`);
  if (encontradas.length !== 1) throw new Error(`Se esperaba una tarjeta de ${pi} y hay ${encontradas.length}`);
  return encontradas[0];
}

export const tarjetasDe = (region: HTMLElement) => Array.from(region.querySelectorAll<HTMLElement>("[data-tarjeta-pi]"));

/** El texto de cada tarjeta, en el orden de la página. */
export const textosDeTarjetas = (region: HTMLElement) => tarjetasDe(region).map((t) => t.textContent);

/** Los cuadritos de una tarjeta, con sus filas, sus estados y el número del que lleva la meta. */
export function dibujoDe(tarjeta: HTMLElement) {
  const cuadritos = Array.from(tarjeta.querySelectorAll<HTMLElement>("[data-cuadrito]"));
  const cuenta = (estado: string) => cuadritos.filter((c) => c.dataset.cuadrito === estado).length;
  const filas: number[] = [];
  for (const c of cuadritos) filas[Number(c.dataset.fila) - 1] = (filas[Number(c.dataset.fila) - 1] ?? 0) + 1;
  const conMeta = cuadritos.filter((c) => c.hasAttribute("data-meta"));
  return {
    cuadritos,
    total: cuadritos.length,
    filas,
    llenos: cuenta("lleno"),
    faltantes: cuenta("faltante"),
    vacios: cuenta("vacio"),
    metas: conMeta.map((c) => Number(c.dataset.numero)),
    rejilla: tarjeta.querySelector<HTMLElement>("[data-rejilla]"),
  };
}

/** Verdadero si el nodo `a` va antes que el nodo `b` en el documento. */
export const vaAntes = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

