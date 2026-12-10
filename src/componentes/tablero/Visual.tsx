// Spec 011, AD-243. El contenedor de un visual, la leyenda y la tarjeta del tablero (design-system/abet-ulima/pages/tableros.md,
// sección 4). Cada visual es un `figure` con su título como `figcaption`, de 18 px, y su subtítulo de 14 px.
import { useId, type ReactNode } from "react";

/** El texto que dice un visual sin filas. */
export const SIN_DATOS = "No hay datos para lo elegido.";

export interface PropsDeVisual {
  titulo: string;
  subtitulo?: string;
  /** El nombre del visual, para quien mire el DOM. */
  tipo?: string;
  /** Un visual sin título a la vista, como la tabla de secciones, lo conserva para el lector de pantalla. */
  tituloOculto?: boolean;
  children: (idDelTitulo: string) => ReactNode;
}

export function Visual({ titulo, subtitulo, tipo, tituloOculto = false, children }: PropsDeVisual) {
  const id = useId();
  return (
    <figure aria-labelledby={id} className="tablero-visual text-tablero-tinta" data-visual={tipo ?? "visual"}>
      <figcaption id={id} className={tituloOculto ? "sr-only" : "mb-2 shrink-0"}>
        <span className="text-[18px] font-normal leading-tight">{titulo}</span>
        {subtitulo !== undefined && (
          <>
            {" "}
            <span className="block text-[14px] font-normal leading-tight text-tablero-tinta-suave">{subtitulo}</span>
          </>
        )}
      </figcaption>
      {children(id)}
    </figure>
  );
}

/** El texto de un visual sin filas. */
export function SinDatos() {
  return <p className="my-auto text-[13px] text-tablero-tinta-suave">{SIN_DATOS}</p>;
}

/** Un visual que es una tarjeta: el rótulo arriba y la cifra de 28 px debajo, a la izquierda. */
export function Tarjeta({ rotulo, cifra }: { rotulo: string; cifra: string }) {
  const id = useId();
  return (
    <figure aria-labelledby={id} className="tablero-visual justify-center text-tablero-tinta" data-visual="tarjeta">
      <figcaption id={id} className="text-[15px] font-normal text-tablero-tinta-suave">{rotulo}</figcaption>
      <p className="text-[28px] font-normal leading-tight">{cifra}</p>
    </figure>
  );
}

export interface ElementoDeLeyenda {
  nombre: string;
  /** La clase fill de Tailwind del punto, de su serie. */
  relleno: string;
  /** La clase stroke del borde de 1 px de una serie cuyo relleno no llega a 3 a 1 contra el fondo. */
  borde?: string;
}

/** La leyenda: un punto de 8 px y el nombre de la serie en tinta suave. */
export function Leyenda({ elementos, vertical = false }: { elementos: readonly ElementoDeLeyenda[]; vertical?: boolean }) {
  return (
    <ul className={`flex shrink-0 gap-x-3 gap-y-1 text-[12px] text-tablero-tinta-suave ${vertical ? "flex-col" : "flex-wrap"}`}>
      {elementos.map((e) => (
        <li key={e.nombre} className="flex items-center gap-1">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className="shrink-0">
            <circle cx="4" cy="4" r="3.5" strokeWidth="1" className={`${e.relleno} ${e.borde ?? "stroke-transparent"}`} />
          </svg>
          {e.nombre}
        </li>
      ))}
    </ul>
  );
}
