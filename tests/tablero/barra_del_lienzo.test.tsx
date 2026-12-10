// Spec 011, hallazgo 30 (segunda vuelta). La barra sobre el lienzo reserva el alto de lo más alto que puede contener a cada ancho:
// cuando la franja provisional y el bloque del R-18 no caben en una fila se apilan, y una reserva fija empujaría el lienzo.
// Las alturas son las medidas con Playwright (scrollHeight de la barra con todo visible, en píxeles); e2e/tablero_segmentadores.spec.ts
// repite la medición contra el navegador y este archivo comprueba que la reserva declarada las cubre.
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarraDelLienzo } from "../../src/componentes/Franja";

/** [ancho de la ventana, alto medido en px] con la franja y el botón del R-18 (P8). */
const MEDIDAS_P8: Array<[number, number]> = [
  [320, 272], [360, 234], [400, 234], [450, 214], [500, 214], [550, 194], [600, 174], [800, 174], [850, 142], [900, 122], [950, 120], [1440, 120],
];
/** [ancho de la ventana, alto medido en px] solo con la franja (P9 y P10). */
const MEDIDAS_P9_Y_P10: Array<[number, number]> = [
  [320, 142], [360, 122], [450, 102], [550, 102], [600, 82], [1050, 82], [1100, 72], [1920, 72],
];

/** El alto reservado, en píxeles, a un ancho: el de la última clase de alto mínimo con prefijo de ancho mínimo cuyo ancho ya se alcanzó (sin escribir la clase, que Tailwind
 * leería en este comentario y rompería el build). */
function reservado(clases: string, ancho: number): number {
  let alto = NaN;
  let desde = -1;
  for (const clase of clases.split(/\s+/)) {
    const m = /^(?:min-\[(\d+)px\]:)?min-h-\[([\d.]+)rem\]$/.exec(clase);
    if (m === null) continue;
    const minimo = m[1] === undefined ? 0 : Number(m[1]);
    if (minimo <= ancho && minimo >= desde) {
      desde = minimo;
      alto = Number(m[2]) * 16;
    }
  }
  return alto;
}

function claseDe(reserva: "franja" | "franja-y-r18"): string {
  const { container } = render(<BarraDelLienzo reserva={reserva} />);
  return container.querySelector<HTMLElement>('[data-componente="barra-del-lienzo"]')!.className;
}

describe("la barra sobre el lienzo reserva el alto de lo más alto que puede contener", () => {
  it("con la franja y el botón del R-18 apilados, la reserva cubre el alto medido a cada ancho", () => {
    const clases = claseDe("franja-y-r18");
    for (const [ancho, medido] of MEDIDAS_P8) {
      expect(reservado(clases, ancho), `P8 a ${ancho} px`).toBeGreaterThanOrEqual(medido);
    }
  });

  it("con solo la franja, la reserva cubre el alto medido a cada ancho", () => {
    const clases = claseDe("franja");
    for (const [ancho, medido] of MEDIDAS_P9_Y_P10) {
      expect(reservado(clases, ancho), `P9 y P10 a ${ancho} px`).toBeGreaterThanOrEqual(medido);
    }
  });

  it("la reserva no crece al ensancharse la pantalla", () => {
    for (const reserva of ["franja", "franja-y-r18"] as const) {
      const clases = claseDe(reserva);
      const altos = [320, 360, 450, 550, 600, 850, 950, 1100, 1440].map((a) => reservado(clases, a));
      expect(altos.every((a, i) => i === 0 || a <= altos[i - 1]), reserva).toBe(true);
    }
  });
});
