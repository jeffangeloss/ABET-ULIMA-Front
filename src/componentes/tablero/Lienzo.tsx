// Spec 011, AD-243. El lienzo de P8, P9 y P10 y la caja de cada visual (design-system/abet-ulima/pages/tableros.md, sección 3). Las
// cajas llevan su posición en porcentajes del lienzo de 1920 por 1080 del .pbix como variables CSS, y la hoja src/index.css decide
// si valen (desde 1180 px de contenedor) o si los visuales se apilan. Aquí solo se mide, porque los gráficos dibujan en píxeles.
import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Debajo de este ancho de lienzo, los gráficos con muchas categorías se desplazan de lado dentro de su región. */
export const ANCHO_ESTRECHO = 640;

const AnchoDelLienzo = createContext<number>(1180);

/** El ancho en píxeles del lienzo medido, o 1180 donde no hay diseño (pruebas sin navegador). */
export function useAnchoDelLienzo(): number {
  return useContext(AnchoDelLienzo);
}

/** El tamaño de un elemento. Sin diseño (jsdom) o sin ResizeObserver devuelve `respaldo`. */
export function useTamano(respaldo: { ancho: number; alto: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [medida, setMedida] = useState<{ ancho: number; alto: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const leer = () => setMedida({ ancho: el.clientWidth, alto: el.clientHeight });
    leer();
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(leer);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return {
    ref,
    ancho: medida !== null && medida.ancho > 0 ? medida.ancho : respaldo.ancho,
    alto: medida !== null && medida.alto > 0 ? medida.alto : respaldo.alto,
  };
}

/** El marco de 8 px, el contenedor de consulta y el lienzo. */
export function Lienzo({ nombre, children }: { nombre: string; children: ReactNode }) {
  const { ref, ancho } = useTamano({ ancho: 1180, alto: 0 });
  return (
    <AnchoDelLienzo.Provider value={ancho}>
      <div ref={ref} data-componente="lienzo" className="tablero-contenedor rounded-sm">
        <div role="group" aria-label={nombre} className="tablero-lienzo">
          {children}
        </div>
      </div>
    </AnchoDelLienzo.Provider>
  );
}

export interface Posicion {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** El estilo de una caja: cada medida del .pbix en píxeles de 1920 por 1080 pasa a porcentaje del lienzo. */
function estiloDeCaja({ x, y, w, h }: Posicion): CSSProperties {
  return { "--x": `${x / 19.2}%`, "--y": `${y / 10.8}%`, "--w": `${w / 19.2}%`, "--h": `${h / 10.8}%` } as CSSProperties;
}

/**
 * La caja de un visual. Un gráfico se apila con un alto mínimo de 280 px y un segmentador con su alto natural, con tope y
 * desplazamiento propio.
 */
export function Caja({ pos, tipo, children }: { pos: Posicion; tipo: "grafico" | "segmentador"; children: ReactNode }) {
  return (
    <div className="tablero-caja" data-tipo={tipo} style={estiloDeCaja(pos)}>
      {children}
    </div>
  );
}

/**
 * La región que mide el espacio de un gráfico y lo desplaza de lado si no cabe. Es enfocable y tiene nombre, así que se llega con el
 * teclado, y nunca desplaza la página. `anchoMinimo` solo rige con el lienzo estrecho (menos de 640 px), y solo entonces hay barra de
 * lado. `altoMinimo` rige siempre: si la caja es más baja, el gráfico conserva ese alto y la región se desplaza hacia abajo en lugar de
 * recortarlo.
 */
export function Medido({
  nombre,
  anchoMinimo = 0,
  altoMinimo = 0,
  children,
}: {
  nombre: string;
  anchoMinimo?: number;
  altoMinimo?: number;
  children: (ancho: number, alto: number) => ReactNode;
}) {
  const { ref, ancho, alto } = useTamano({ ancho: 640, alto: 300 });
  const anchoDelLienzo = useAnchoDelLienzo();
  const minimo = anchoDelLienzo < ANCHO_ESTRECHO ? anchoMinimo : 0;
  // Se mide la región y no su caja: su clientWidth y su clientHeight ya restan la barra que aparezca, y el gráfico cabe al lado de
  // ella. La barra de lado sale solo si el gráfico necesita más ancho del que hay, porque un SVG del ancho redondeado de la región
  // la desborda por menos de un píxel y el navegador ponía una barra que no desplazaba nada y tapaba el eje (Jefferson, 2026-12-11).
  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={ref}
        role="region"
        aria-label={nombre}
        tabIndex={0} // NOSONAR: región desplazable con nombre, como la tabla de P8 (US-82 de la spec 008).
        className={`tablero-desplazable absolute inset-0 ${ancho < minimo ? "overflow-x-auto" : "overflow-x-hidden"} ${alto < altoMinimo ? "overflow-y-auto" : "overflow-y-hidden"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco`}
      >
        {children(Math.max(ancho, minimo), Math.max(alto, altoMinimo))}
      </div>
    </div>
  );
}
