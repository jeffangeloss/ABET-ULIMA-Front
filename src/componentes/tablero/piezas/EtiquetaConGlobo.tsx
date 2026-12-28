// Spec 026, T794 (US-360, AD-451). El globo muestra solo la descripción oficial del SO o PI.
import { cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PropsDeEtiquetaConGlobo } from "./tipos";

function colocarGlobo(ancla: HTMLElement, globo: HTMLElement) {
  const margen = 8;
  const ventana = window.visualViewport;
  const izquierda = (ventana?.offsetLeft ?? 0) + margen;
  const arriba = (ventana?.offsetTop ?? 0) + margen;
  const derecha = izquierda + (ventana?.width ?? document.documentElement.clientWidth) - 2 * margen;
  const abajo = arriba + (ventana?.height ?? document.documentElement.clientHeight) - 2 * margen;
  const rect = ancla.getBoundingClientRect();

  globo.style.maxWidth = `min(20rem, ${derecha - izquierda}px)`;
  globo.style.maxHeight = `${abajo - arriba}px`;
  const { width, height } = globo.getBoundingClientRect();
  const y = rect.bottom + height > abajo && rect.top - height >= arriba ? rect.top - height : rect.bottom;
  globo.style.left = `${Math.max(izquierda, Math.min(rect.left, derecha - width))}px`;
  globo.style.top = `${Math.max(arriba, Math.min(y, abajo - height))}px`;
}

export function EtiquetaConGlobo({ etiqueta, descripcion, children, focoPropio = true, className = "" }: PropsDeEtiquetaConGlobo) {
  const idDelGlobo = useId();
  const anclaRef = useRef<HTMLSpanElement>(null);
  const globoRef = useRef<HTMLSpanElement>(null);
  const [puntero, setPuntero] = useState(false);
  const [foco, setFoco] = useState(false);
  const [toque, setToque] = useState(false);
  const [descartado, setDescartado] = useState(false);
  const texto = descripcion?.trim() ? descripcion : null;
  const visible = texto !== null && (puntero || foco || toque) && !descartado;

  useLayoutEffect(() => {
    const ancla = anclaRef.current;
    const globo = globoRef.current;
    if (!visible || !ancla || !globo) return;
    const colocar = () => colocarGlobo(ancla, globo);
    colocar();
    window.addEventListener("resize", colocar);
    window.addEventListener("scroll", colocar, true);
    const ventana = window.visualViewport;
    ventana?.addEventListener("resize", colocar);
    ventana?.addEventListener("scroll", colocar);
    const medidas = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(colocar);
    medidas?.observe(ancla);
    medidas?.observe(globo);
    return () => {
      window.removeEventListener("resize", colocar);
      window.removeEventListener("scroll", colocar, true);
      ventana?.removeEventListener("resize", colocar);
      ventana?.removeEventListener("scroll", colocar);
      medidas?.disconnect();
    };
  }, [visible, texto]);

  useEffect(() => {
    if (!visible) return;
    const descartar = () => {
      setToque(false);
      setDescartado(true);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") descartar();
    };
    const alTocarFuera = (e: PointerEvent) => {
      const destino = e.target as Node;
      if (!anclaRef.current?.contains(destino) && !globoRef.current?.contains(destino)) descartar();
    };
    document.addEventListener("keydown", alTeclear);
    if (toque) document.addEventListener("pointerdown", alTocarFuera, true);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.removeEventListener("pointerdown", alTocarFuera, true);
    };
  }, [visible, toque]);

  const contenido = children ?? etiqueta;
  if (texto === null) return <span className={className}>{contenido}</span>;
  const control = !focoPropio && isValidElement<{ "aria-describedby"?: string }>(contenido) ? contenido : null;

  return (
    <span
      ref={anclaRef}
      className={`inline-block max-w-full ${className}`}
      onMouseEnter={() => {
        setPuntero(true);
        setDescartado(false);
      }}
      onMouseLeave={() => setPuntero(false)}
      onFocus={() => {
        setFoco(true);
        setDescartado(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFoco(false);
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== "touch" || !e.currentTarget.contains(e.target as Node)) return;
        setToque(true);
        setDescartado(false);
      }}
    >
      {control ? (
        cloneElement(control, {
          "aria-describedby": [control.props["aria-describedby"], visible ? idDelGlobo : null].filter(Boolean).join(" ") || undefined,
        })
      ) : (
        <span
          tabIndex={focoPropio ? 0 : undefined}
          aria-describedby={visible ? idDelGlobo : undefined}
          className="cursor-help underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
        >
          {contenido}
        </span>
      )}
      {visible && createPortal(
        <span
          ref={globoRef}
          id={idDelGlobo}
          role="tooltip"
          className="fixed z-50 block w-max overflow-auto [overflow-wrap:anywhere] whitespace-pre-line rounded-sm border border-tablero-tinta bg-tablero-mosaico px-2 py-1 font-tablero text-[12px] font-normal leading-[1.4] text-tablero-tinta"
        >
          {texto}
        </span>,
        document.body,
      )}
    </span>
  );
}
