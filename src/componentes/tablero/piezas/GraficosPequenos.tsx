// Spec 026, T794 (US-350 y US-361). Small multiples: un gráfico pequeño por profesor o por curso, con su nombre como título, la misma
// escala de la marca más baja a 100 % en todos y la meta de cada uno. Van en dos columnas desde 900 px del contenedor, y el último
// ocupa todo el ancho si son impares. Un elemento con un solo periodo no dibuja nada: escribe la frase que recibe.
import { useId } from "react";
import { GraficaDeLinea } from "./GraficaDeLinea";
import { filasOcultasDeLinea } from "./LineaConRotulos";
import { Medida, TablaOculta } from "./comun";
import type { GraficoPequeno, PropsDeGraficosPequenos } from "./tipos";

const ALTO = 168;

function Tarjeta({
  grafico,
  nombreDeLaPieza,
  periodos,
  meta,
  marcasDeY,
  ocupaTodo,
}: { grafico: GraficoPequeno; nombreDeLaPieza: string; ocupaTodo: boolean } & Pick<PropsDeGraficosPequenos, "periodos" | "meta" | "marcasDeY">) {
  const idDelTitulo = useId();
  const valores = periodos.map((p) => grafico.puntos.find((v) => v.periodo === p && v.decimas !== null) ?? null);
  const { columnas, filas } = filasOcultasDeLinea(valores.filter((v) => v !== null));
  return (
    <div
      data-grafico-pequeno={grafico.clave}
      className={`flex min-w-0 flex-col gap-1.5 rounded-sm border border-tablero-borde bg-tablero-mosaico px-3 py-2.5 text-tablero-tinta ${ocupaTodo ? "col-span-full" : ""}`}
    >
      <h3 id={idDelTitulo} className="m-0 break-words text-[14px] font-normal leading-[1.3]">
        {grafico.nombre}
      </h3>
      {grafico.frase ? (
        <p className="m-0 text-[13px] leading-normal">{grafico.frase}</p>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}

export function GraficosPequenos({ nombre, periodos, graficos, meta, marcasDeY }: PropsDeGraficosPequenos) {
  if (graficos.length === 0) return null;
  const impares = graficos.length % 2 === 1;
  return (
    <div data-graficos-pequenos="" className="grid grid-cols-1 gap-3 @min-[900px]:grid-cols-2">
      {graficos.map((g, i) => (
        <Tarjeta
          key={g.clave}
          grafico={g}
          nombreDeLaPieza={nombre}
          periodos={periodos}
          meta={meta}
          marcasDeY={marcasDeY}
          ocupaTodo={impares && i === graficos.length - 1}
        />
      ))}
    </div>
  );
}
