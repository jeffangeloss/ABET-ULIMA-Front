// Spec 011, AD-243, y spec 026. El contenedor de una pieza del tablero (design-system/abet-ulima/pages/tableros.md, sección 4). Cada pieza es un
// `figure` con su título como `figcaption`, de 18 px, y su subtítulo de 14 px. Con `rotulo`, el nombre de la pieza que la spec nombra («Por
// profesor y sección», «SO y sus indicadores») va antes del título, y entra al nombre accesible de la figura.
import { useId, type ReactNode } from "react";

export interface PropsDeVisual {
  titulo: string;
  subtitulo?: string;
  /** El nombre propio de la pieza, si la spec le da uno. */
  rotulo?: string | null;
  /** El nombre del visual, para quien mire el DOM. */
  tipo?: string;
  children: (idDelTitulo: string) => ReactNode;
}

export function Visual({ titulo, subtitulo, rotulo, tipo, children }: PropsDeVisual) {
  const id = useId();
  return (
    <figure aria-labelledby={id} className="tablero-visual text-tablero-tinta" data-visual={tipo ?? "visual"}>
      <figcaption id={id} className="mb-2 shrink-0">
        {rotulo ? <span className="block text-[13px] font-normal leading-tight text-tablero-tinta-suave">{rotulo}</span> : null}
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
