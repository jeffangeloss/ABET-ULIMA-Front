import { useCallback, useEffect, useState } from "react";
import { claveDe, listarConversaciones, type ConversacionesDelPeriodo, type Pedida } from "../servicios/mensajes";

export type Lista = { tipo: "cargando" } | { tipo: "falla" } | ({ tipo: "lista" } & ConversacionesDelPeriodo);

const CARGANDO: Lista = { tipo: "cargando" };

/**
 * Spec 028, FR-374 y AD-509. La ruta 39 del periodo, pedida al abrir la pantalla, si cambia `conteo`, y nunca por reloj. Vive en la pantalla que la pide y no en
 * la memoria del Front. Sin periodo no se pide.
 */
export function useConversaciones(periodo: string | undefined, conteo = "") {
  const [estado, setEstado] = useState<{ de: string | undefined; lista: Lista }>({ de: periodo, lista: CARGANDO });
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    if (periodo === undefined) return;
    let vigente = true;
    setEstado({ de: periodo, lista: CARGANDO });
    listarConversaciones(periodo)
      .then((listas) => vigente && setEstado({ de: periodo, lista: { tipo: "lista", ...listas } }))
      .catch(() => vigente && setEstado({ de: periodo, lista: { tipo: "falla" } }));
    return () => {
      vigente = false;
    };
  }, [periodo, conteo, vuelta]);

  /** Con el 204 de la ruta 42 la conversación deja de tener mensajes sin leer, sin pedir la lista otra vez. */
  const alLeer = useCallback((clave: string) => {
    const leida = <T extends Pedida & { sin_leer: number }>(c: T): T =>
      claveDe(c) === clave ? { ...c, sin_leer: 0 } : c;
    setEstado((e) => e.lista.tipo === "lista" ? {
      ...e,
      lista: { tipo: "lista", conversaciones: e.lista.conversaciones.map(leida), con_la_carrera: e.lista.con_la_carrera?.map(leida) },
    } : e);
  }, []);

  return { lista: estado.de === periodo ? estado.lista : CARGANDO, recargar: () => setVuelta((v) => v + 1), alLeer };
}
