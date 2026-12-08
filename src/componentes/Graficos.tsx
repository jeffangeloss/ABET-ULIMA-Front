import { useId, type ReactNode } from "react";
import { TRAMOS } from "../pantallas/ResumenCurso";
import { mediciones, meta, porcentaje, porcentajeDeConteos, promedio } from "../servicios/formato";
import { COLORES } from "../pantallas/MisLogros";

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
  colores,
}: {
  titulo: string;
  orden: string;
  categorias: CategoriaDeBarras[];
  leyenda?: ReactNode;
  /**
   * Los colores de las dos series. Sin ellos, la sólida es el azul de los datos y la hueca el gris de P9. P10 pasa el verde y
   * el ámbar de la meta (COLORES de P6), que dicen si una sección cumple la meta, y la forma sigue distinguiéndolas.
   */
  colores?: { solida: string; hueca: string };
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
                      ? colores
                        ? { className: "forced-colors:fill-[CanvasText]", fill: colores.solida }
                        : { className: "fill-dato" }
                      : { className: "fill-superficie forced-colors:stroke-[CanvasText]", stroke: colores?.hueca ?? TRAMOS.debajo, strokeWidth: 2 })}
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
 * texto, para distinguir cada serie sin depender del color. `color` cambia el de la muestra: el relleno de la sólida o el borde
 * de la hueca. Sin él, la sólida es azul de datos y la hueca lleva el borde gris de P9.
 */
export function LeyendaDeSeries({ series }: { series: { texto: string; hueca: boolean; color?: string }[] }) {
  return (
    <ul className="mt-2 space-y-1 text-sm text-tinta-suave">
      {series.map((s) => (
        <li key={s.texto} className="flex items-center gap-2">
          <span
            data-muestra
            aria-hidden="true"
            className={`size-3 shrink-0 ${s.hueca ? "bg-superficie" : s.color ? "" : "bg-dato"}`}
            style={
              s.hueca
                ? { borderColor: s.color ?? TRAMOS.debajo, borderWidth: "2px", borderStyle: "solid" }
                : s.color
                  ? { backgroundColor: s.color }
                  : undefined
            }
          />
          {s.texto}
        </li>
      ))}
    </ul>
  );
}

export interface FilaDeBarraAlCien {
  /** El periodo, «2026-2». */
  rotulo: string;
  /** Las mediciones en el nivel esperado o superior. Null si la fila no tiene barra. */
  logradas: number | null;
  /** Las mediciones debajo del nivel esperado, que la API calcula como calificadas menos logradas. Null si no hay barra. */
  desaprobadas: number | null;
  calificadas: number;
  /** El porcentaje de logradas tal como llegó, con un decimal. Null si no hay barra. */
  pctLogradas: number | null;
  /** La meta en porcentaje, o null si el periodo no tiene una sola meta. */
  metaPct: number | null;
  /** El motivo escrito cuando no hay barra: «Sin medición en el periodo» o «Sin nivel esperado definido». Vacío si hay barra. */
  sinDato: string;
}

function frase(f: FilaDeBarraAlCien & { logradas: number; desaprobadas: number; pctLogradas: number }): string {
  const pctDesaprobadas = porcentajeDeConteos(f.desaprobadas, f.calificadas);
  const logradas = `${f.logradas} ${f.logradas === 1 ? "lograda" : "logradas"} (${porcentaje(f.pctLogradas)})`;
  const desaprobadas = `${f.desaprobadas} ${f.desaprobadas === 1 ? "desaprobada" : "desaprobadas"} (${porcentaje(pctDesaprobadas)})`;
  return `${logradas} y ${desaprobadas} de ${mediciones(f.calificadas)}`;
}

/** La barra de una fila: un rectángulo de 100 por 16 que se estira al ancho y que solo dibuja tramos y la línea de la meta. */
function DibujoDeLaBarra({ f }: { f: FilaDeBarraAlCien & { logradas: number; desaprobadas: number; pctLogradas: number } }) {
  const resto = 100 - f.pctLogradas;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 16" preserveAspectRatio="none" className="block h-4 w-full">
      <rect data-tramo="logradas" x={0} y={0} width={f.pctLogradas} height={16} className="fill-dato forced-colors:fill-[CanvasText]" />
      <rect
        data-tramo="desaprobadas"
        x={f.pctLogradas}
        y={0}
        width={resto}
        height={16}
        fill={TRAMOS.debajo}
        className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:2px]"
        vectorEffect="non-scaling-stroke"
      />
      {f.pctLogradas > 0 && resto > 0 && (
        <line x1={f.pctLogradas} x2={f.pctLogradas} y1={0} y2={16} className="stroke-superficie" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      )}
      {f.metaPct !== null && (
        <>
          <line x1={f.metaPct} x2={f.metaPct} y1={0} y2={16} className="stroke-superficie" strokeWidth={4} vectorEffect="non-scaling-stroke" />
          <line data-meta x1={f.metaPct} x2={f.metaPct} y1={0} y2={16} stroke={COLORES.meta} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  );
}

/**
 * Spec 011, FR-011. Barras al 100 %, una por periodo, con las mediciones logradas y las desaprobadas de una competencia en un
 * estadío. El dibujo no lleva texto: la cifra va debajo, escrita en HTML, y es el equivalente para el lector de pantalla. Una
 * fila sin dato no lleva barra y dice por qué. Con colores forzados la barra de desaprobadas pasa a hueca con borde.
 */
export function BarraAlCien({ titulo, orden, filas, leyenda }: { titulo: string; orden: string; filas: FilaDeBarraAlCien[]; leyenda?: ReactNode }) {
  const idTitulo = useId();
  return (
    <figure aria-labelledby={idTitulo} className="my-4">
      <figcaption>
        <p id={idTitulo} className="text-sm font-semibold text-tinta">
          {titulo}
        </p>
        <p className="text-sm text-tinta-suave">{orden}</p>
      </figcaption>
      <ul className="mt-2 space-y-3">
        {filas.map((f) => (
          <li key={f.rotulo} data-fila={f.rotulo} className="grid grid-cols-[4rem_1fr] items-start gap-x-3">
            <span className="text-sm font-semibold text-tinta">{f.rotulo}</span>
            {f.logradas === null || f.desaprobadas === null || f.pctLogradas === null ? (
              <span className="text-sm text-tinta-suave">{f.sinDato}</span>
            ) : (
              <span className="block">
                <DibujoDeLaBarra f={{ ...f, logradas: f.logradas, desaprobadas: f.desaprobadas, pctLogradas: f.pctLogradas }} />
                <span className="mt-1 block text-sm text-tinta">{frase({ ...f, logradas: f.logradas, desaprobadas: f.desaprobadas, pctLogradas: f.pctLogradas })}</span>
                {f.metaPct !== null && <span className="block text-xs text-tinta-suave">{`Meta ${meta(f.metaPct)}`}</span>}
              </span>
            )}
          </li>
        ))}
      </ul>
      {leyenda}
    </figure>
  );
}
