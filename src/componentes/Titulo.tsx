import { useEffect, useRef } from "react";

/**
 * Título h1 de cada pantalla. Recibe el foco al montarse para que el lector de pantalla anuncie el cambio. Con `oculto` no se ve
 * pero se lee y recibe el foco igual, como el de P1, cuya tarjeta ya muestra el nombre del sistema (spec 014, US-288).
 */
export function Titulo({ children, oculto = false }: { children: string; oculto?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <h1
      ref={ref}
      tabIndex={-1}
      className={oculto ? "sr-only" : "mb-6 font-titulo text-titulo font-bold uppercase tracking-[0.01em] text-tinta outline-none"}
    >
      {children}
    </h1>
  );
}
