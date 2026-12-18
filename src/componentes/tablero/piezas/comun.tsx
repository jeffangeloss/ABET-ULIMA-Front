// Spec 026, T794. Lo que comparten las piezas SVG del tablero por rol: los textos del estado, su ícono, la tabla `sr-only`, la medida del
// ancho y el reparto de un texto en líneas. Sin animación ni transición en nada de lo que dibuja.
import type { ReactNode } from "react";
import { useTamano } from "../useTamano";
import type { EstadoDeMeta } from "./tipos";

/** Los textos del estado de cada fila (R26-029). */
export const TEXTO_EN_META = "En la meta";
export const TEXTO_BAJO_META = "Debajo de la meta";
/** El texto de una fila sin datos (resumen_del_profesor.feature). */
export const TEXTO_SIN_DATOS = "Sin datos";

/** Las cabeceras fijas de la tabla oculta, como las del prototipo aprobado. */
export const COLUMNA_DE_CIFRA = "Con nivel 3 o 4";
export const COLUMNA_DE_ESTADO = "Estado";
export const COLUMNA_DE_FALTANTES = "Faltan para la meta";
export const COLUMNA_DE_DESCRIPCION = "Descripción";
export const COLUMNA_DE_PERIODO = "Periodo";

export const textoDeEstado = (estado: EstadoDeMeta | null): string =>
  estado === "en-meta" ? TEXTO_EN_META : estado === "bajo-meta" ? TEXTO_BAJO_META : TEXTO_SIN_DATOS;

/** Con colores forzados el sistema pinta el relleno de un solo color, así que cada marca conserva su contorno en el texto del sistema. */
export const COLORES_FORZADOS = "forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:1]";
/** La línea de la meta y el rótulo de dato también se leen con colores forzados. */
export const TRAZO_FORZADO = "forced-colors:stroke-[CanvasText]";

export const TEXTO_DEL_EJE = "fill-tablero-tinta-suave text-[12px]";
export const TEXTO_DE_FILA = "fill-tablero-tinta text-[13px]";

/** La marca de verificación y la equis del estado, en un cuadro de 14 por 14. */
export const TRAZO_EN_META = "M2.5 7.5l3 3 6-7";
export const TRAZO_BAJO_META = "M3 3l8 8M11 3l-8 8";

/** Ancho medio de un carácter de Verdana a `px` píxeles, con un margen para que lo que se mide no pase de lo que cabe. */
export const anchoDeTexto = (texto: string, px: number): number => Math.ceil(texto.length * px * 0.64);

/** Parte un texto en las líneas de hasta `ancho` píxeles que ocupará, por palabras. Una palabra más larga que el ancho queda entera. */
export function partir(texto: string, ancho: number, px: number): string[] {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(" ")) {
    const prueba = actual === "" ? palabra : `${actual} ${palabra}`;
    if (actual === "" || anchoDeTexto(prueba, px) <= ancho) actual = prueba;
    else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual !== "") lineas.push(actual);
  return lineas;
}

/** El ícono del estado en HTML: una marca de verificación o una equis, que el lector de pantalla no lee porque el texto la acompaña. */
export function IconoDeEstado({ estado, lado = 14 }: { estado: EstadoDeMeta; lado?: number }) {
  return (
    <svg viewBox="0 0 14 14" width={lado} height={lado} aria-hidden="true" focusable="false" className="shrink-0">
      <path d={estado === "en-meta" ? TRAZO_EN_META : TRAZO_BAJO_META} fill="none" strokeWidth="2" className="stroke-tablero-tinta forced-colors:stroke-[CanvasText]" />
    </svg>
  );
}

/**
 * La marca del estado dentro de un SVG: un cuadro de 18 por 18 con su token, su contorno y el ícono. La que está debajo de la meta lleva
 * un contorno de 2 px en la tinta y la otra uno de 1 px en la tinta suave, para que el estado no dependa solo del color. Va con su texto
 * al lado, en `TextoDeEstado`.
 */
export function MarcaDeEstadoSvg({ estado, x, y, escala = 1 }: { estado: EstadoDeMeta; x: number; y: number; escala?: number }) {
  const bajo = estado === "bajo-meta";
  return (
    <g data-estado-marca={estado} transform={`translate(${x},${y}) scale(${escala})`}>
      <rect
        width="18"
        height="18"
        rx="2"
        strokeWidth={bajo ? 2 : 1}
        className={`${bajo ? "fill-tablero-bajo-meta stroke-tablero-tinta" : "fill-tablero-en-meta stroke-tablero-tinta-suave"} ${TRAZO_FORZADO}`}
      />
      <path transform="translate(2,2)" d={bajo ? TRAZO_BAJO_META : TRAZO_EN_META} fill="none" strokeWidth="2" className={`stroke-tablero-tinta ${TRAZO_FORZADO}`} />
    </g>
  );
}

/** La tabla oculta de una pieza. El `sr-only` va en un div y no en la tabla, porque una tabla ignora el ancho de 1 px. */
export function TablaOculta({ nombre, columnas, filas }: { nombre: string; columnas: readonly string[]; filas: readonly (readonly string[])[] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{nombre}</caption>
        <thead>
          <tr>
            {columnas.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={`${i}-${fila[0]}`}>
              <th scope="row">{fila[0]}</th>
              {fila.slice(1).map((celda, k) => (
                <td key={columnas[k + 1]}>{celda}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Mide el ancho que la pieza tiene a su disposición y se lo pasa a quien dibuja. Sin diseño (jsdom) usa 640. No recorta ni desplaza: el
 * dibujo mide exactamente ese ancho y el globo de una etiqueta puede salir de la caja.
 */
export function Medida({ children, respaldo = 640 }: { children: (ancho: number) => ReactNode; respaldo?: number }) {
  const { ref, ancho } = useTamano({ ancho: respaldo, alto: 0 });
  return (
    <div ref={ref} className="relative w-full min-w-0">
      {children(ancho)}
    </div>
  );
}

/** El elemento `svg` de una pieza: una imagen nombrada por el título de su visual. */
export function Dibujo({
  ancho,
  alto,
  idTitulo,
  pieza,
  children,
}: {
  ancho: number;
  alto: number;
  idTitulo: string;
  pieza: string;
  children: ReactNode;
}) {
  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-labelledby={idTitulo} data-pieza={pieza} className="block max-w-full">
      {children}
    </svg>
  );
}

/** Un número con dos decimales como máximo, para que las posiciones del DOM no arrastren decimales de más. */
export const f2 = (x: number): number => Math.round(x * 100) / 100;

/**
 * La línea de la meta: un fondo de 5 px del color del lienzo debajo de una línea discontinua de 2 px en la tinta. El fondo la separa de lo
 * que cruza.
 */
export function LineaDeLaMeta({
  x1,
  x2,
  y1,
  y2,
  fondo = "stroke-tablero-fondo",
}: {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  fondo?: string;
}) {
  return (
    <>
      <line x1={x1} x2={x2} y1={y1} y2={y2} strokeWidth="5" data-halo-meta="" className={`${fondo} forced-colors:stroke-[Canvas]`} />
      <line x1={x1} x2={x2} y1={y1} y2={y2} strokeWidth="2" strokeDasharray="4 3" data-marca-meta="" className={`stroke-tablero-tinta ${TRAZO_FORZADO}`} />
    </>
  );
}
