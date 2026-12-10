import type { ReactNode } from "react";

/** La franja de las cifras provisionales (spec 004 y spec 011). Va sobre el lienzo de P8, P9 y P10 y nunca dentro de un visual. */
export function Franja() {
  return (
    <p className="my-3 min-w-[16rem] flex-1 rounded-sm border border-aviso-borde bg-aviso-fondo px-3 py-2 text-sm text-aviso-texto">
      Cifras provisionales. Las reglas de la carrera aún no están aprobadas o no definen todos los parámetros que usan estas
      cifras. No usar como evidencia oficial.
    </p>
  );
}

/**
 * Lo que reserva la barra. Con `franja` cabe solo la franja provisional (P9 y P10); con `franja-y-r18` caben la franja y el bloque
 * del botón del R-18 (P8). Cuando los dos no caben en una fila se apilan, y la franja gana líneas al angostarse la pantalla, así que
 * el alto reservado baja por tramos de ancho. Los valores son los altos medidos con Playwright en e2e/tablero_segmentadores.spec.ts
 * (un tramo por cada salto del alto medido) y van escritos completos para que Tailwind los encuentre.
 */
const RESERVA_DE_LA_BARRA = {
  franja: "min-h-[9.5rem] min-[360px]:min-h-[8rem] min-[450px]:min-h-[6.75rem] min-[600px]:min-h-[5.5rem] min-[1100px]:min-h-[4.5rem]",
  "franja-y-r18":
    "min-h-[17.5rem] min-[360px]:min-h-[15rem] min-[550px]:min-h-[12.5rem] min-[850px]:min-h-[9.5rem] min-[950px]:min-h-[7.5rem]",
} as const;

/**
 * La barra que va sobre el lienzo de P8, P9 y P10. Siempre existe y reserva alto para lo más alto que puede contener a ese ancho, así
 * que la franja provisional y el botón del R-18 aparecen y desaparecen adentro sin empujar el lienzo bajo el puntero (spec 011,
 * hallazgo 30), también cuando se apilan en una pantalla angosta.
 */
export function BarraDelLienzo({ children, reserva }: { children?: ReactNode; reserva: keyof typeof RESERVA_DE_LA_BARRA }) {
  return (
    <div data-componente="barra-del-lienzo" data-reserva={reserva} className={`flex flex-wrap items-start gap-x-6 ${RESERVA_DE_LA_BARRA[reserva]}`}>
      {children}
    </div>
  );
}
