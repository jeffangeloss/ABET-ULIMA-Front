import { useEffect } from "react";
import { pedirAvisosDeNuevo } from "../servicios/avisos";
import { ABRIR_MENSAJES, claveDe, conversacionesSinLeer, lineaSinLeer, type Pedida, type ResumenDeConversacion } from "../servicios/mensajes";
import { useAvisos } from "./useAvisos";
import { useConversaciones } from "./useConversaciones";

/** Cuántas son mientras la ruta 39 responde o si falla, o cuáles son. */
export type SinLeer = { cuantas: number } | { nuevas: ResumenDeConversacion[]; todas: ResumenDeConversacion[] };

/**
 * Spec 028, US-396 y AD-509. Lo que el panel y P13 dicen de los mensajes sin leer, o null si no hay nada que decir. La ruta 39 sale solo si
 * la 34 cuenta alguna, y otra vez solo si ese conteo cambia. Si responde sin mensajes sin leer, el conteo era viejo: la ruta 34 se pide una
 * vez más. `periodo` es undefined para una cuenta sin «Mensajes».
 */
export function useSinLeer(periodo: string | undefined): SinLeer | null {
  const avisos = useAvisos();
  const cuantas = periodo === undefined ? 0 : (avisos?.conversaciones_sin_leer ?? 0);
  const { lista } = useConversaciones(cuantas > 0 ? periodo : undefined, cuantas);
  const todas = lista.tipo === "lista" ? lista.conversaciones : null;
  const conteoViejo = cuantas > 0 && todas !== null && !todas.some((c) => c.sin_leer > 0);

  useEffect(() => {
    if (conteoViejo) void pedirAvisosDeNuevo();
  }, [conteoViejo]);

  if (cuantas === 0 || conteoViejo) return null;
  return todas === null ? { cuantas } : { nuevas: todas.filter((c) => c.sin_leer > 0), todas };
}

const ENLACE = "inline-flex min-h-11 items-center text-left text-base text-institucional underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco";

/**
 * R28-028, un enlace a P15 por conversación, o R28-023 con «Abrir Mensajes». La conversación elegida viaja en la memoria del Front y la
 * dirección solo dice «#/mensajes» (FR-387). Nunca trae el texto de un mensaje.
 */
export function LineasSinLeer({ sinLeer, alAbrir }: { sinLeer: SinLeer; alAbrir: (pedida?: Pedida) => void }) {
  const enlace = (texto: string, pedida?: Pedida) => (
    <a
      href="#/mensajes"
      className={ENLACE}
      onClick={(e) => {
        // Con Ctrl, Cmd o Mayús el navegador abre P15 aparte, sin la conversación.
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        alAbrir(pedida);
      }}
    >
      {texto}
    </a>
  );
  if ("cuantas" in sinLeer) {
    return (
      <div className="mt-3">
        <p className="text-base text-tinta">{conversacionesSinLeer(sinLeer.cuantas)}</p>
        {enlace(ABRIR_MENSAJES)}
      </div>
    );
  }
  return (
    <ul className="mt-3 flex flex-col">
      {sinLeer.nuevas.map((c) => (
        <li key={claveDe(c)}>{enlace(lineaSinLeer(c, sinLeer.todas), { asignatura: c.asignatura, profesor: c.profesor })}</li>
      ))}
    </ul>
  );
}
