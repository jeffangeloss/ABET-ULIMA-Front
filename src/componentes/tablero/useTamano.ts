// Spec 011, AD-243, conservado en la spec 026. Mide un elemento: el ancho y el alto en píxeles, o un respaldo donde no hay diseño.
import { useLayoutEffect, useRef, useState } from "react";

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
