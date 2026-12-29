import { useEffect } from "react";
import { corregirConteoDeAvisos } from "../servicios/avisos";
import { ABRIR_MENSAJES, claveDe, conversacionesSinLeer, lineaSinLeer, lineaSinLeerDelHilo, parejaDe, type Pedida, type Resumen, type ResumenDeConversacion } from "../servicios/mensajes";
import { useAvisos } from "./useAvisos";
import { useConversaciones } from "./useConversaciones";

/** Cuántas son mientras la ruta 39 responde o si falla, o cuáles son. */
export type SinLeer = { cuantas: number } | { nuevas: Resumen[]; docentes: ResumenDeConversacion[] };

/**
 * US-396 y US-403. El panel y P13 consultan la ruta 39 cuando cualquiera de los conteos de la ruta 34 es positivo.
 * Si alguna lista trae menos conversaciones sin leer de las anunciadas, se vuelve a pedir la ruta 34 y se muestran las que sí llegaron.
 */
export function useSinLeer(periodo: string | undefined): SinLeer | null {
  const avisos = useAvisos();
  const nDocentes = avisos?.conversaciones_sin_leer ?? 0;
  const nCarrera = avisos?.sin_leer_con_la_carrera ?? 0;
  const cuantas = periodo === undefined ? 0 : nDocentes + nCarrera;
  const conteos = `${nDocentes}:${nCarrera}`;
  const { lista } = useConversaciones(cuantas > 0 ? periodo : undefined, conteos);
  const docentes = lista.tipo === "lista" ? lista.conversaciones.filter((c) => c.sin_leer > 0) : [];
  const hilos = lista.tipo === "lista" ? (lista.con_la_carrera ?? []).filter((c) => c.sin_leer > 0) : [];
  const conteoViejo = cuantas > 0 && lista.tipo === "lista" && (docentes.length < nDocentes || hilos.length < nCarrera);

  useEffect(() => {
    if (conteoViejo) corregirConteoDeAvisos();
  }, [conteoViejo, periodo, conteos]);

  if (cuantas === 0) return null;
  if (lista.tipo !== "lista") return { cuantas };
  const nuevas = [...docentes, ...hilos];
  return nuevas.length === 0 ? null : { nuevas, docentes: lista.conversaciones };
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
        <li key={claveDe(c)}>{enlace("carrera" in c ? lineaSinLeerDelHilo(c) : lineaSinLeer(c, sinLeer.docentes), parejaDe(c))}</li>
      ))}
    </ul>
  );
}
