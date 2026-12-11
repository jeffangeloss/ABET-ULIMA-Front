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
 * Lo que reserva la barra. Con `franja` cabe solo la franja provisional (P9 y P10); con `franja-y-r18` caben la franja y la entrada a
 * P12 «R-18 del curso» (P8, spec 022, US-279: un solo botón, sin el aviso de propuesta que llevaba la descarga). Cuando los dos no
 * caben en una fila se apilan, y la franja gana líneas al angostarse la pantalla, así que el alto reservado baja por tramos de ancho.
 * Los valores son los altos medidos con el mismo método que dio los de la spec 011 (la barra con todo visible en un navegador
 * Chromium, de 320 a 1300 px de 10 en 10, con la franja sin la orden de no usar, spec 020, AD-303), un tramo por cada salto del alto
 * medido, y la medición del 2026-12-10 de la 022 reprodujo al píxel la tabla anterior antes de medir el botón nuevo. Van escritos
 * completos para que Tailwind los encuentre.
 */
const RESERVA_DE_LA_BARRA = {
  franja: "min-h-[7.625rem] min-[350px]:min-h-[6.375rem] min-[500px]:min-h-[5.125rem] min-[880px]:min-h-[3.875rem]",
  "franja-y-r18":
    "min-h-[11.625rem] min-[350px]:min-h-[10.375rem] min-[490px]:min-h-[7.625rem] min-[550px]:min-h-[6.375rem] min-[700px]:min-h-[5.125rem] min-[1080px]:min-h-[4rem]",
} as const;

/**
 * La barra que va sobre el lienzo de P8, P9 y P10. Siempre existe y reserva alto para lo más alto que puede contener a ese ancho, así
 * que la franja provisional y la entrada al R-18 aparecen y desaparecen adentro sin empujar el lienzo bajo el puntero (spec 011,
 * hallazgo 30), también cuando se apilan en una pantalla angosta.
 */
export function BarraDelLienzo({ children, reserva }: { children?: ReactNode; reserva: keyof typeof RESERVA_DE_LA_BARRA }) {
  return (
    <div data-componente="barra-del-lienzo" data-reserva={reserva} className={`flex flex-wrap items-start gap-x-6 ${RESERVA_DE_LA_BARRA[reserva]}`}>
      {children}
    </div>
  );
}
