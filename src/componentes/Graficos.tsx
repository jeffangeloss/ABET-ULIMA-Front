import { useId, type ReactNode } from "react";
import { TRAMOS } from "../pantallas/ResumenCurso";
import { promedio } from "../servicios/formato";

// Spec 011, US-101, FR-011 y J-114. Los gráficos de P9 y P10 son SVG dibujados aquí, sin biblioteca ni canvas. Cada punto y cada
// barra lleva su cifra escrita encima, el eje x es categórico (los periodos van en el orden de valor de AD-109, no en el del
// tiempo) y el dibujo se oculta al lector de pantalla, que oye una lista equivalente en texto. Ningún nulo se dibuja como cero
// (SC-004 de la spec 004), y ningún gráfico anima, tiene tooltip ni depende del color solo (MASTER.md y
// design-system/abet-ulima/pages/p9-evolucion.md, sección 5).

const ANCHO_CATEGORIA = 88;
const MARGEN_IZQUIERDO = 48;
const TOPE = 32;
const BASE = 176;
const ALTO = 208;
/** Un gráfico de tres categorías mide 312 px y cabe en los 343 px útiles de 375 px. Desde cuatro se desplaza dentro de su región. */
const CATEGORIAS_SIN_DESPLAZAR = 3;
const ANCHO_BARRA = 28;
const SEPARACION_BARRAS = 4;
const POR_LINEA = 11;

const claseDelTexto = "font-sans text-[14px]";

function anchoDe(categorias: number): number {
  return MARGEN_IZQUIERDO + ANCHO_CATEGORIA * categorias;
}

function centroDe(indice: number): number {
  return MARGEN_IZQUIERDO + ANCHO_CATEGORIA * indice + ANCHO_CATEGORIA / 2;
}

/** Parte un motivo de «sin dato» en líneas de a lo más 11 letras para que quepa en los 88 px de su categoría. */
function enLineas(texto: string): string[] {
  const lineas: string[] = [];
  for (const palabra of texto.split(" ")) {
    const ultima = lineas[lineas.length - 1];
    if (ultima !== undefined && `${ultima} ${palabra}`.length <= POR_LINEA) lineas[lineas.length - 1] = `${ultima} ${palabra}`;
    else lineas.push(palabra);
  }
  return lineas;
}

interface MarcoProps {
  titulo: string;
  /** La línea que dice por qué orden van las categorías, para que nadie lea una tendencia en el tiempo. */
  orden: string;
  /** Las lecturas de cada categoría, en el orden del dibujo, para el lector de pantalla. */
  lecturas: string[];
  categorias: number;
  children: ReactNode;
  /** La leyenda de series, debajo del dibujo. */
  leyenda?: ReactNode;
}

/** El figure de un gráfico: título y orden a la vista, el SVG oculto al lector de pantalla y su lista de texto. */
function Marco({ titulo, orden, lecturas, categorias, children, leyenda }: MarcoProps) {
  const ancho = anchoDe(categorias);
  const idTitulo = useId();
  const dibujo = (
    <svg
      aria-hidden="true"
      focusable="false"
      width={ancho}
      height={ALTO}
      viewBox={`0 0 ${ancho} ${ALTO}`}
      className="block max-w-none"
    >
      {children}
    </svg>
  );
  return (
    <figure aria-labelledby={idTitulo} className="my-4">
      <figcaption>
        <p id={idTitulo} className="text-sm font-semibold text-tinta">
          {titulo}
        </p>
        <p className="text-sm text-tinta-suave">{orden}</p>
      </figcaption>
      {categorias > CATEGORIAS_SIN_DESPLAZAR ? (
        <div
          role="region"
          aria-label={titulo}
          tabIndex={0} // NOSONAR: región desplazable con role y nombre, como TablaDeSecciones de P8.
          className="mt-2 overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
        >
          {dibujo}
        </div>
      ) : (
        <div className="mt-2">{dibujo}</div>
      )}
      <ul className="sr-only">
        {lecturas.map((lectura) => (
          <li key={lectura}>{lectura}</li>
        ))}
      </ul>
      {leyenda}
    </figure>
  );
}

function Rotulo({ x, texto }: { x: number; texto: string }) {
  return (
    <text data-rotulo x={x} y={BASE + 22} textAnchor="middle" className={`${claseDelTexto} fill-tinta-suave`}>
      {texto}
    </text>
  );
}

function SinDato({ x, y, rotulo, lineas }: { x: number; y: number; rotulo: string; lineas: string[] }) {
  return (
    <text data-sin-dato={rotulo} x={x} y={y} textAnchor="middle" className={`${claseDelTexto} fill-tinta-suave`}>
      {lineas.map((linea, i) => (
        <tspan key={linea} x={x} dy={i === 0 ? 0 : 16}>
          {i < lineas.length - 1 ? `${linea} ` : linea}
        </tspan>
      ))}
    </text>
  );
}

export interface CategoriaDeArea {
  /** El periodo, «2026-1». */
  rotulo: string;
  /** El promedio de 1 a 4 tal como llegó, o null si no hay. */
  valor: number | null;
  /** «2026-1, promedio 3,07 de 4», para el lector de pantalla. */
  lectura: string;
}

/**
 * Spec 011, FR-011. Gráfico de área del promedio por categoría, de 1 a 4. El área une los puntos consecutivos con dato, y un
 * punto solo se dibuja sin área. Un nulo deja el hueco con «Sin dato», y como AD-109 pone los nulos al final, queda a la derecha.
 */
export function GraficoDeArea({ titulo, orden, categorias }: { titulo: string; orden: string; categorias: CategoriaDeArea[] }) {
  const ancho = anchoDe(categorias.length);
  const y = (v: number) => BASE - ((v - 1) / 3) * (BASE - TOPE);
  const segmentos: { x: number; y: number }[][] = [];
  categorias.forEach((c, i) => {
    if (c.valor === null) {
      segmentos.push([]);
      return;
    }
    if (segmentos.length === 0 || segmentos[segmentos.length - 1].length === 0) segmentos.push([]);
    segmentos[segmentos.length - 1].push({ x: centroDe(i), y: y(c.valor) });
  });
  const tramos = segmentos.filter((s) => s.length >= 2);
  return (
    <Marco titulo={titulo} orden={orden} lecturas={categorias.map((c) => c.lectura)} categorias={categorias.length}>
      {[4, 3, 2, 1].map((nivel) => (
        <g key={nivel}>
          <line x1={MARGEN_IZQUIERDO} x2={ancho} y1={y(nivel)} y2={y(nivel)} className={nivel === 1 ? "stroke-borde-campo" : "stroke-linea"} strokeWidth={1} />
          <text data-eje-y x={MARGEN_IZQUIERDO - 8} y={y(nivel) + 5} textAnchor="end" className={`${claseDelTexto} fill-tinta-suave`}>
            {nivel}
          </text>
        </g>
      ))}
      {tramos.map((tramo) => {
        const puntos = tramo.map((p) => `${p.x},${p.y}`);
        const primero = tramo[0];
        const ultimo = tramo[tramo.length - 1];
        return (
          <g key={`${primero.x}`}>
            <polygon data-area points={[`${primero.x},${BASE}`, ...puntos, `${ultimo.x},${BASE}`].join(" ")} className="fill-dato" fillOpacity={0.12} />
            <polyline
              data-linea
              points={puntos.join(" ")}
              fill="none"
              strokeWidth={2}
              className="stroke-dato forced-colors:stroke-[CanvasText]"
            />
          </g>
        );
      })}
      {categorias.map((c, i) => (
        <g key={c.rotulo}>
          {c.valor === null ? (
            <SinDato x={centroDe(i)} y={BASE - 12} rotulo={c.rotulo} lineas={["Sin dato"]} />
          ) : (
            <>
              <circle data-punto={c.rotulo} cx={centroDe(i)} cy={y(c.valor)} r={4} strokeWidth={2} className="fill-dato stroke-superficie" />
              <text data-valor x={centroDe(i)} y={y(c.valor) - 10} textAnchor="middle" className={`${claseDelTexto} fill-tinta font-semibold`}>
                {promedio(c.valor)}
              </text>
            </>
          )}
          <Rotulo x={centroDe(i)} texto={c.rotulo} />
        </g>
      ))}
    </Marco>
  );
}

export interface CategoriaDeBarras {
  /** El periodo, «2026-1». */
  rotulo: string;
  /** La primera serie, sólida. Null si la categoría no tiene dato. */
  aprobados: number | null;
  /** La segunda serie, hueca. Null si la categoría no tiene dato. */
  desaprobados: number | null;
  /** El motivo escrito cuando no hay dato, como «Sin carga publicada». Vacío si hay barras. */
  sinDato: string;
  /** «2026-1, 12 aprobados y 3 desaprobados», para el lector de pantalla. */
  lectura: string;
}

/**
 * Spec 011, FR-011. Barras agrupadas de dos series por categoría, con la cifra encima de cada barra y sin eje y. La segunda serie
 * es hueca, así que las dos se distinguen por la forma y no por el color. Un cero es un dato y se dibuja como la línea base.
 */
export function GraficoDeBarras({
  titulo,
  orden,
  categorias,
  leyenda,
}: {
  titulo: string;
  orden: string;
  categorias: CategoriaDeBarras[];
  leyenda?: ReactNode;
}) {
  const ancho = anchoDe(categorias.length);
  const mayor = Math.max(1, ...categorias.flatMap((c) => [c.aprobados ?? 0, c.desaprobados ?? 0]));
  const alto = (v: number) => (v / mayor) * (BASE - TOPE);
  const izquierda = (indice: number) => centroDe(indice) - (ANCHO_BARRA * 2 + SEPARACION_BARRAS) / 2;
  return (
    <Marco titulo={titulo} orden={orden} lecturas={categorias.map((c) => c.lectura)} categorias={categorias.length} leyenda={leyenda}>
      <line x1={MARGEN_IZQUIERDO} x2={ancho} y1={BASE} y2={BASE} className="stroke-borde-campo" strokeWidth={1} />
      {categorias.map((c, i) => {
        const barras =
          c.aprobados === null || c.desaprobados === null
            ? null
            : [
                { serie: "aprobados", valor: c.aprobados, x: izquierda(i) },
                { serie: "desaprobados", valor: c.desaprobados, x: izquierda(i) + ANCHO_BARRA + SEPARACION_BARRAS },
              ];
        return (
          <g key={c.rotulo}>
            {barras === null ? (
              <SinDato x={centroDe(i)} y={BASE - 30} rotulo={c.rotulo} lineas={enLineas(c.sinDato)} />
            ) : (
              barras.map((b) => (
                <g key={b.serie}>
                  <rect
                    data-serie={b.serie}
                    x={b.x}
                    y={BASE - alto(b.valor)}
                    width={ANCHO_BARRA}
                    height={alto(b.valor)}
                    {...(b.serie === "aprobados"
                      ? { className: "fill-dato" }
                      : { className: "fill-superficie forced-colors:stroke-[CanvasText]", stroke: TRAMOS.debajo, strokeWidth: 2 })}
                  />
                  <text data-valor x={b.x + ANCHO_BARRA / 2} y={BASE - alto(b.valor) - 6} textAnchor="middle" className={`${claseDelTexto} fill-tinta font-semibold`}>
                    {b.valor}
                  </text>
                </g>
              ))
            )}
            <Rotulo x={centroDe(i)} texto={c.rotulo} />
          </g>
        );
      })}
    </Marco>
  );
}

/**
 * Spec 011, FR-011. La leyenda de las series de un gráfico de barras, con una muestra dibujada como la barra que nombra y su
 * texto, para distinguir cada serie sin depender del color.
 */
export function LeyendaDeSeries({ series }: { series: { texto: string; hueca: boolean }[] }) {
  return (
    <ul className="mt-2 space-y-1 text-sm text-tinta-suave">
      {series.map((s) => (
        <li key={s.texto} className="flex items-center gap-2">
          <span
            data-muestra
            aria-hidden="true"
            className={`size-3 shrink-0 ${s.hueca ? "bg-superficie" : "bg-dato"}`}
            style={s.hueca ? { borderColor: TRAMOS.debajo, borderWidth: "2px", borderStyle: "solid" } : undefined}
          />
          {s.texto}
        </li>
      ))}
    </ul>
  );
}
