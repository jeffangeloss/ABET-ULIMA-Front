import { useEffect, useId, useRef, type ReactNode } from "react";
import { nombreDeLaCampana, pedirAvisos } from "../servicios/avisos";
import { useAvisos } from "./useAvisos";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco";

/**
 * Notification bell button de `pages/avisos.md`. La palabra, el icono y el contador de ancho fijo, como el conteo del menú. A 640 px o
 * menos conserva la palabra y reduce el relleno lateral a 8 px.
 */
const BOTON_CAMPANA =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded border border-tinta bg-superficie px-2 py-2 text-sm font-bold " +
  `text-tinta hover:bg-papel sm:px-4 ${foco}`;

/** Non-modal popover de `pages/avisos.md`. No oscurece el fondo ni atrapa el foco, y a 640 px o menos ocupa el ancho menos 8 px a cada lado. */
const PANEL = "absolute left-2 right-2 z-10 mt-1 max-h-[75vh] overflow-y-auto border-2 border-tinta bg-papel p-4 text-left sm:left-auto sm:top-full sm:max-h-[min(75vh,calc(100vh-14.5rem))] sm:w-[30rem]";

/** El icono de la campana, la única figura de la cabecera que `pages/avisos.md` autoriza junto a su palabra. */
function IconoDeCampana() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-tinta">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

/**
 * Spec 028, FR-366 y FR-401. La campana suma los dos conteos de la ruta 34 y su panel, que se abre desde ella o desde la línea de lo
 * vencido. Con 0 o con una falla no lleva número, y el contador no es región viva (R28-001). Abrir el panel pide la ruta 34 otra vez
 * (FR-367). Escape lo cierra y devuelve el foco a la campana, y pulsar fuera lo cierra sin mover el foco.
 */
export function Campana({ abierto, setAbierto, children }: { abierto: boolean; setAbierto: (abierto: boolean) => void; children: ReactNode }) {
  const avisos = useAvisos();
  const id = useId();
  const tituloId = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const region = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const sinLeer = (avisos?.sin_leer ?? 0) + (avisos?.sin_leer_con_la_carrera ?? 0);

  useEffect(() => {
    if (!abierto) return;
    void pedirAvisos();
    titulo.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    const alPulsar = (e: PointerEvent) => {
      const objetivo = e.target as Node;
      if (region.current?.contains(objetivo) || boton.current?.contains(objetivo)) return;
      setAbierto(false);
    };
    document.addEventListener("keydown", alTeclear);
    document.addEventListener("pointerdown", alPulsar);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.removeEventListener("pointerdown", alPulsar);
    };
  }, [abierto, setAbierto]);

  return (
    <div className="-my-0.5 shrink-0">
      <button ref={boton} type="button" className={BOTON_CAMPANA} aria-expanded={abierto} aria-controls={id} aria-label={nombreDeLaCampana(sinLeer)} onClick={() => setAbierto(!abierto)}>
        <IconoDeCampana />
        <span aria-hidden="true">Avisos</span>
        {sinLeer > 0 && (
          <span aria-hidden="true" data-contador className="inline-flex w-7 shrink-0 items-center justify-center rounded-full border border-tinta tabular-nums">
            {sinLeer}
          </span>
        )}
      </button>
      {abierto && (
        <section ref={region} id={id} aria-labelledby={tituloId} className={PANEL}>
          <h2 ref={titulo} id={tituloId} tabIndex={-1} className={`font-titulo text-seccion font-semibold text-tinta ${foco}`}>
            Avisos
          </h2>
          {children}
        </section>
      )}
    </div>
  );
}
