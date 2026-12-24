import { useRef, useState, type ReactNode } from "react";
import { Conversacion } from "./Conversacion";
import { botonSecundarioLegible, tarjeta } from "./estilos";
import type { Borradores } from "./useConversacion";
import { useConversaciones } from "./useConversaciones";
import { contraparteDe, ESCRIBIR_A_LA_COORDINACION } from "../servicios/mensajes";

/** Dos columnas desde 80 rem, donde el documento conserva sus 48. El ancho sale de los 48 rem de la columna centrada sin pasar del ancho de la página. */
const DOS_COLUMNAS =
  "xl:mx-[calc((100%-min(100vw-4rem,76rem))/2)] xl:grid xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-start xl:gap-6";

/**
 * Spec 028, FR-386. P3 y P4 de una sección con la conversación de su docente. `children` dibuja el documento y recibe el botón «Escribir»,
 * o null si la ruta 39 no trae esa pareja, falla o el Back no tiene chat. El documento nunca se vuelve a montar al abrir la conversación.
 * `periodo` es el vigente, y llega vacío si la cuenta no tiene «Mensajes».
 */
export function JuntoALaConversacion({
  periodo,
  seccion,
  children,
}: {
  periodo: string | undefined;
  /** La sección del documento, con el código de su curso. */
  seccion: { asignatura: string; numero: string; periodo: string } | null;
  children: (escribir: ReactNode) => ReactNode;
}) {
  const enVigente = seccion !== null && seccion.periodo === periodo ? periodo : undefined;
  const { lista, alLeer } = useConversaciones(enVigente);
  const [abierta, setAbierta] = useState(false);
  const [vez, setVez] = useState(0);
  const borradores = useRef<Borradores>(new Map());
  const boton = useRef<HTMLButtonElement>(null);
  const suya =
    enVigente !== undefined && lista.tipo === "lista"
      ? lista.conversaciones.find((c) => c.lado === "PROFESOR" && c.asignatura === seccion!.asignatura && c.secciones.includes(seccion!.numero))
      : undefined;
  const conConversacion = suya !== undefined && abierta;

  return (
    <div className={conConversacion ? DOS_COLUMNAS : undefined}>
      <div className="min-w-0">
        {children(
          suya === undefined ? null : (
            <button
              ref={boton}
              type="button"
              className={`${botonSecundarioLegible} py-2.5`}
              aria-expanded={conConversacion}
              onClick={() => {
                setAbierta(true);
                setVez((v) => v + 1);
              }}
            >
              {ESCRIBIR_A_LA_COORDINACION}
            </button>
          ),
        )}
      </div>
      {conConversacion && (
        <div className={`mt-6 xl:mt-0 xl:alta:sticky xl:alta:top-5 xl:alta:flex xl:alta:max-h-[calc(100svh-2.5rem)] xl:alta:flex-col ${tarjeta}`}>
          <Conversacion
            periodo={enVigente!}
            conversacion={suya}
            contraparte={contraparteDe(suya, [suya])}
            borradores={borradores.current}
            vez={vez}
            alLeer={alLeer}
            alCerrar={() => {
              setAbierta(false);
              boton.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}
