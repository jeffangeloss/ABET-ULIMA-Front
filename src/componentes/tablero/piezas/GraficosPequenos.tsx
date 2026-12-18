// Spec 026, T794 (US-350 y US-361). Small multiples: un gráfico pequeño por profesor o por curso, con su nombre como título, la misma
// escala de la marca más baja a 100 % en todos y la meta de cada uno. Van en dos columnas desde 900 px del contenedor, todos del mismo ancho y del
// mismo alto: el último de un número impar ocupa una sola columna, como los demás. Un elemento con un solo periodo (o sin datos) no ocupa una caja de
// la grilla: va debajo de ella en una fila compacta de una línea, con su estado si lo tiene, escrito con el punto de la leyenda de P9 y no con el Status badge de las barras (revisión del 2026-12-18).
import { useId } from "react";
import { EstadoConPunto } from "./EstadoDeLaMeta";
import { GraficaDeLinea } from "./GraficaDeLinea";
import { filasOcultasDeLinea } from "./LineaConRotulos";
import { Medida, TablaOculta } from "./comun";
import type { FilaCompacta, GraficoPequeno, PropsDeGraficosPequenos } from "./tipos";

const ALTO = 168;

function Tarjeta({
  grafico,
  nombreDeLaPieza,
  periodos,
  meta,
  marcasDeY,
}: { grafico: GraficoPequeno; nombreDeLaPieza: string } & Pick<PropsDeGraficosPequenos, "periodos" | "meta" | "marcasDeY">) {
  const idDelTitulo = useId();
  const valores = periodos.map((p) => grafico.puntos.find((v) => v.periodo === p && v.decimas !== null) ?? null);
  const { columnas, filas } = filasOcultasDeLinea(valores.filter((v) => v !== null));
  return (
    <div
      data-grafico-pequeno={grafico.clave}
      className="flex min-w-0 flex-col gap-1.5 rounded-sm border border-tablero-borde bg-tablero-mosaico px-3 py-2.5 text-tablero-tinta"
    >
      <h3 id={idDelTitulo} className="m-0 break-words text-[14px] font-normal leading-[1.3]">
        {grafico.nombre}
      </h3>
      <Medida>
        {(ancho) => (
          <GraficaDeLinea
            ancho={ancho}
            alto={ALTO}
            idTitulo={idDelTitulo}
            periodos={periodos}
            valores={valores}
            meta={meta}
            marcasDeY={marcasDeY}
            halo="stroke-tablero-mosaico"
          />
        )}
      </Medida>
      <TablaOculta nombre={`${nombreDeLaPieza}, ${grafico.nombre}`} columnas={columnas} filas={filas} />
    </div>
  );
}

/** Una fila compacta: el texto de una línea y, a la derecha, el estado con el punto de la leyenda si lo tiene. En un ancho angosto el estado baja a la línea siguiente. */
function Compacta({ fila }: { fila: FilaCompacta }) {
  return (
    <li
      data-fila-compacta={fila.clave}
      className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-sm border border-tablero-borde bg-tablero-mosaico px-3 py-1.5 text-[13px] leading-[1.4] text-tablero-tinta"
    >
      <span data-texto-compacto="" className="min-w-0 break-words">
        {fila.texto}
      </span>
      {fila.estado !== null && <EstadoConPunto estado={fila.estado} />}
    </li>
  );
}

export function GraficosPequenos({ nombre, periodos, graficos, compactas = [], meta, marcasDeY }: PropsDeGraficosPequenos) {
  if (graficos.length === 0 && compactas.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {graficos.length > 0 && (
        <div data-graficos-pequenos="" className="grid auto-rows-fr grid-cols-1 gap-3 @min-[900px]:grid-cols-2">
          {graficos.map((g) => (
            <Tarjeta key={g.clave} grafico={g} nombreDeLaPieza={nombre} periodos={periodos} meta={meta} marcasDeY={marcasDeY} />
          ))}
        </div>
      )}
      {compactas.length > 0 && (
        <ul data-filas-compactas="" className="m-0 flex list-none flex-col gap-1.5 p-0">
          {compactas.map((c) => (
            <Compacta key={c.clave} fila={c} />
          ))}
        </ul>
      )}
    </div>
  );
}
