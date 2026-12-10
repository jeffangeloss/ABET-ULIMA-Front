import type { ReactNode } from "react";

/** La franja de las cifras provisionales (spec 004 y spec 011). Va sobre el lienzo de P8, P9 y P10 y nunca dentro de un visual. */
export function Franja() {
  return (
    <p className="my-3 min-w-[16rem] flex-1 rounded-sm border border-aviso-borde bg-aviso-fondo px-3 py-2 text-sm text-aviso-texto">
      Cifras provisionales. Las reglas de la carrera aún no están aprobadas o no definen todos los parámetros que usan estas
      cifras.
    </p>
  );
}

/**
 * Lo que reserva la barra. Con `franja` cabe solo la franja provisional (P9 y P10); con `franja-y-r18` caben la franja y el bloque
 * del botón del R-18 (P8). Cuando los dos no caben en una fila se apilan, y la franja gana líneas al angostarse la pantalla, así que
 * el alto reservado baja por tramos de ancho. Los valores son los altos medidos con Playwright en e2e/tablero_segmentadores.spec.ts
 * (un tramo por cada salto del alto medido, de 320 a 1300 px de 10 en 10, con la franja sin la orden de no usar, spec 020, AD-303) y van escritos completos para que Tailwind los encuentre.
 */
const RESERVA_DE_LA_BARRA = {
  franja: "min-h-[7.625rem] min-[350px]:min-h-[6.375rem] min-[500px]:min-h-[5.125rem] min-[880px]:min-h-[3.875rem]",
  "franja-y-r18":
    "min-h-[15.75rem] min-[350px]:min-h-[13.375rem] min-[500px]:min-h-[12.125rem] min-[540px]:min-h-[10.875rem] min-[830px]:min-h-[7.625rem] min-[880px]:min-h-[6.375rem] min-[1040px]:min-h-[5.75rem]",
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
