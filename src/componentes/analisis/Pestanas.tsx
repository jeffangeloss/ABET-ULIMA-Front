// Spec 022, T354 (J-176). La lista de pestañas por PI de la spec 021, extraída de AnalisisPorIndicador.tsx para que P12 la comparta sin
// cambiar P4. Sigue el patrón de pestañas de WAI-ARIA APG con activación automática: las flechas, Inicio y Fin mueven la selección y el
// foco, y solo la pestaña elegida entra en el orden del tabulador.
import type { KeyboardEvent } from "react";

/** El nombre de la lista de pestañas, el mismo en P4 y en P12. */
export const ROTULO_DE_PESTANAS = "Indicadores de Desempeño (PI) del análisis";

/** Una pestaña: el código del PI y, si la pantalla escribe, su estado en palabras (en lectura va sin estado). */
export interface PestanaDePi {
  pi: string;
  estado?: string;
}

export const idDePestana = (base: string, pi: string) => `${base}-tab-${pi}`;
export const idDePanel = (base: string, pi: string) => `${base}-panel-${pi}`;
export const idDeCodigo = (base: string, pi: string) => `${base}-pi-${pi}`;
const idDeEstado = (base: string, pi: string) => `${base}-estado-${pi}`;

/**
 * Pedido de Jefferson del 2026-12-11: «no quisiera que el profesor cuando escriba no sepa o no note que aún le falta». El estado va en
 * una insignia con los colores de las marcas del camino de P2 (`src/pantallas/MisSecciones.tsx`): «Pendiente» en ámbar como «Ahora»,
 * «Completo» en verde como «Hecho», «Muy largo» en rojo como «Corregir» y «Sin dato» en gris como «Pendiente» de P2. La palabra sigue
 * diciendo el estado sin el color.
 */
const TONO_DEL_ESTADO: Record<string, string> = {
  Pendiente: "bg-ahora-fondo text-ahora-texto",
  Completo: "bg-hecho-fondo text-hecho-texto",
  "Muy largo": "bg-corregir-fondo text-corregir-texto",
  "Sin dato": "bg-pendiente-fondo text-pendiente-texto",
};

export function Pestanas({
  base,
  pestanas,
  elegida,
  alElegir,
}: {
  base: string;
  pestanas: readonly PestanaDePi[];
  elegida: string | undefined;
  alElegir: (pi: string) => void;
}) {
  function moverFoco(evento: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const cantidad = pestanas.length;
    let siguiente: number;
    switch (evento.key) {
      case "ArrowLeft": siguiente = (indice + cantidad - 1) % cantidad; break;
      case "ArrowRight": siguiente = (indice + 1) % cantidad; break;
      case "Home": siguiente = 0; break;
      case "End": siguiente = cantidad - 1; break;
      default: return;
    }
    evento.preventDefault();
    document.getElementById(idDePestana(base, pestanas[siguiente].pi))?.focus();
  }

  return (
    <div role="tablist" aria-label={ROTULO_DE_PESTANAS} className="mt-3 flex flex-wrap gap-2">
      {pestanas.map(({ pi, estado }, indice) => {
        const esta = pi === elegida;
        return (
          <button
            key={pi}
            id={idDePestana(base, pi)}
            type="button"
            role="tab"
            aria-selected={esta}
            aria-labelledby={estado === undefined ? idDeCodigo(base, pi) : `${idDeCodigo(base, pi)} ${idDeEstado(base, pi)}`}
            aria-controls={idDePanel(base, pi)}
            tabIndex={esta ? 0 : -1}
            className={`inline-flex min-h-11 items-center gap-2 rounded border border-borde-campo px-2 text-sm text-tinta
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco
              ${esta ? "bg-superficie underline decoration-2 underline-offset-4" : "hover:bg-superficie"}`}
            onClick={(evento) => {
              alElegir(pi);
              evento.currentTarget.focus();
            }}
            onFocus={() => alElegir(pi)}
            onKeyDown={(evento) => moverFoco(evento, indice)}
          >
            <span id={idDeCodigo(base, pi)} className="font-semibold">{pi}</span>
            {estado !== undefined && (
              <span
                id={idDeEstado(base, pi)}
                data-estado={estado}
                className={`inline-block w-18 rounded-full px-1 py-0.5 text-center text-xs font-semibold whitespace-nowrap ${TONO_DEL_ESTADO[estado] ?? "bg-pendiente-fondo text-pendiente-texto"}`}
              >
                {estado}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
