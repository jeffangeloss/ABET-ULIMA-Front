// Spec 026, T798 (US-345 y US-356, AD-449). El riel de mosaicos de una vista: los segmentadores como Tile slicers, apilados a la izquierda
// desde 1180 px del contenedor, en columnas de 240 px entre 768 y 1180 px, y plegados detrás de un botón «Filtros (N)» bajo 768 px. Qué
// mosaicos lleva cada vista lo decide el modelo (`ROTULOS_DE_MOSAICOS` y `armarPantalla`); aquí solo se dibujan con el segmentador que les
// toca. El mosaico del PI lleva su descripción en un globo (AD-451).
import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { ROTULOS_DE_MOSAICOS } from "../../servicios/piezas_del_tablero";
import type { Segmentador } from "../../servicios/segmentadores";
import { SegmentadorDeLista, SegmentadorDeMosaicos, SegmentadorJerarquico } from "./Segmentadores";
import type { useSegmentadores } from "./useSegmentadores";

type Segmentadores = ReturnType<typeof useSegmentadores>;

interface Props {
  mosaicos: readonly Segmentador[];
  s: Segmentadores;
  /** La descripción oficial de cada PI para el globo de su mosaico. */
  descripcionesDePi: ReadonlyMap<string, string>;
  /** Bajo 768 px el riel se pliega detrás de su botón. */
  plegable: boolean;
}

const CAJA = "flex min-h-0 min-w-0 flex-col rounded-sm border border-tablero-borde bg-tablero-fondo p-3";

function Mosaico({ segmentador, s, descripcionesDePi }: { segmentador: Segmentador; s: Segmentadores; descripcionesDePi: ReadonlyMap<string, string> }) {
  const titulo = ROTULOS_DE_MOSAICOS[segmentador];
  const opciones = s.opcionesDe(segmentador);
  switch (segmentador) {
    case "periodo":
      return <SegmentadorJerarquico titulo={titulo} opciones={opciones} alMarcar={s.marcarPeriodos} />;
    case "curso":
      return <SegmentadorDeLista titulo={titulo} opciones={opciones} alElegir={s.elegir("curso")} />;
    case "pi":
      return <SegmentadorDeMosaicos titulo={titulo} opciones={opciones} alElegir={s.elegir("pi")} anchoMinimo={56} descripciones={descripcionesDePi} />;
    default:
      return <SegmentadorDeMosaicos titulo={titulo} opciones={opciones} alElegir={s.elegir(segmentador)} columnas={segmentador === "profesor" ? 1 : 2} />;
  }
}

export function Riel({ mosaicos, s, descripcionesDePi, plegable }: Props) {
  const [abierto, setAbierto] = useState(false);
  const idDelCuerpo = useId();
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const perdioElFoco = useRef(false);
  // US-184. Si el valor que tenía el foco era el último de su segmentador, el modelo quita la caja entera y el navegador dejaría el foco en el documento.
  // React suelta la referencia de la caja antes de quitarla del documento: ahí se anota que tenía el foco, y al terminar el render el foco pasa al riel.
  useLayoutEffect(() => {
    if (!perdioElFoco.current) return;
    perdioElFoco.current = false;
    (cuerpoRef.current ?? botonRef.current)?.focus();
  });
  // La función es la misma en cada render: si cambiara, React soltaría y volvería a poner la referencia en cada uno y anotaría un foco perdido que no lo es.
  const recordarFoco = useCallback((caja: HTMLDivElement | null) => {
    if (caja === null) return;
    return () => {
      if (caja.contains(document.activeElement)) perdioElFoco.current = true;
    };
  }, []);
  if (mosaicos.length === 0) return null;
  const elegidos = mosaicos.filter((m) => s.estado.elegidos[m].length > 0).length;
  const cuerpo = (
    <div
      id={idDelCuerpo}
      ref={cuerpoRef}
      tabIndex={-1}
      data-componente="riel"
      className="flex flex-col gap-3 focus:outline-none @min-[768px]:grid @min-[768px]:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] @min-[1180px]:flex @min-[1180px]:flex-col"
    >
      {mosaicos.map((m) => (
        <div
          key={m}
          ref={recordarFoco}
          className={`${CAJA} ${m === "pi" ? "[&_.tablero-mosaicos]:overflow-visible" : "max-h-72"}`}
        >
          <Mosaico segmentador={m} s={s} descripcionesDePi={descripcionesDePi} />
        </div>
      ))}
    </div>
  );
  if (!plegable) return cuerpo;
  return (
    <div data-componente="riel-plegado" data-plegado={abierto ? "abierto" : "cerrado"} className="flex flex-col gap-3">
      <button
        ref={botonRef}
        type="button"
        aria-expanded={abierto}
        aria-controls={idDelCuerpo}
        onClick={() => setAbierto((a) => !a)}
        className="min-h-11 rounded-sm border border-tablero-borde bg-tablero-mosaico px-3 text-left text-[14px] text-tablero-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco"
      >
        {`Filtros (${elegidos})`}
      </button>
      {abierto && cuerpo}
    </div>
  );
}
