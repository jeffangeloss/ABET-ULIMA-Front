// Spec 026, T794 (US-360, AD-451). El globo propio de la descripción de un SO o un PI. Sale con el puntero y con el foco del teclado, se
// cierra con Escape sin quitar el foco, y el puntero puede pasar de la etiqueta al globo sin que se cierre, como pide WCAG 1.4.13. Lleva
// solo la descripción oficial: ninguna cifra, que nunca vive solo en un globo (pages/tableros.md, sección 7). Sin descripción la etiqueta
// queda sola, sin foco y sin globo vacío.
import { useEffect, useId, useState } from "react";
import type { PropsDeEtiquetaConGlobo } from "./tipos";

export function EtiquetaConGlobo({ etiqueta, descripcion, children, focoPropio = true, className = "" }: PropsDeEtiquetaConGlobo) {
  const idDelGlobo = useId();
  const [puntero, setPuntero] = useState(false);
  const [foco, setFoco] = useState(false);
  const [descartado, setDescartado] = useState(false);
  const texto = descripcion?.trim() ? descripcion : null;
  const visible = texto !== null && (puntero || foco) && !descartado;

  // Escape cierra el globo mientras esté abierto, esté el foco en la etiqueta o solo el puntero encima (1.4.13, se puede descartar).
  useEffect(() => {
    if (!visible) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDescartado(true);
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [visible]);

  const contenido = children ?? etiqueta;
  if (texto === null) return <span className={className}>{contenido}</span>;

  return (
    // El `span` solo recoge los eventos del puntero y del foco de lo que lleva dentro: la etiqueta enfocable, o el control que envuelve.
    <span
      className={`relative inline-block max-w-full ${className}`}
      onMouseEnter={() => {
        setPuntero(true);
        setDescartado(false);
      }}
      onMouseLeave={() => {
        setPuntero(false);
        if (!foco) setDescartado(false);
      }}
      onFocus={() => {
        setFoco(true);
        setDescartado(false);
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setFoco(false);
        if (!puntero) setDescartado(false);
      }}
    >
      <span
        tabIndex={focoPropio ? 0 : undefined}
        aria-describedby={idDelGlobo}
        className="cursor-help underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
      >
        {contenido}
      </span>
      {visible && (
        // El globo cuelga de la etiqueta con un relleno y no con un margen, para que no haya un hueco por donde el puntero salga.
        <span className="absolute left-0 top-full z-10 pt-1">
          <span
            id={idDelGlobo}
            role="tooltip"
            className="block w-max max-w-[min(20rem,80vw)] whitespace-pre-line rounded-sm border border-tablero-tinta bg-tablero-mosaico px-2 py-1 text-[12px] font-normal leading-[1.4] text-tablero-tinta"
          >
            {texto}
          </span>
        </span>
      )}
    </span>
  );
}
