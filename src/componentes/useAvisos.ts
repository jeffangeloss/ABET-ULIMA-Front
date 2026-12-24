import { useEffect, useState, useSyncExternalStore } from "react";
import { alInvalidar } from "../servicios/api";
import { alCambiarLosAvisos, avisosActuales, pedirAvisos, type Avisos } from "../servicios/avisos";
import { alOlvidarLoPendiente } from "../servicios/precarga";
import type { Usuario } from "../servicios/tipos";

/** Spec 028, FR-367. Los avisos de la sesión actual que comparten la campana, el panel y P13, o null mientras no llegan o si fallaron. */
export function useAvisos(): Avisos | null {
  return useSyncExternalStore(alCambiarLosAvisos, avisosActuales);
}

/**
 * FR-367. La ruta 34 se pide al iniciar la sesión, al volver a ver la pestaña y después de una escritura que cambia los pasos, como el
 * conteo del menú (subir, declarar, otro ingreso, el primer guardado con cambios). No hay consulta por reloj. Abrir el panel la pide aparte.
 */
export function usePedidosDeAvisos(usuario: Usuario | null | undefined): void {
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    const otraVuelta = () => setVuelta((v) => v + 1);
    const alVolver = () => {
      if (document.visibilityState === "visible") otraVuelta();
    };
    const quitarA = alInvalidar(otraVuelta);
    const quitarB = alOlvidarLoPendiente(otraVuelta);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      quitarA();
      quitarB();
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, []);

  const correo = usuario?.correo;
  useEffect(() => {
    if (correo === undefined) return;
    void pedirAvisos();
  }, [correo, vuelta]);
}
