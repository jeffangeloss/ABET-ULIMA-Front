import { useEffect, useState, useSyncExternalStore } from "react";
import { alInvalidar } from "../servicios/api";
import { alCambiarLosAvisos, avisosActuales, hayChat, hayChatConCarrera, laRuta34Dio401, pedirAvisos, type Avisos } from "../servicios/avisos";
import { alOlvidarLoPendiente } from "../servicios/precarga";
import type { Usuario } from "../servicios/tipos";

/** Spec 028, FR-367. Los avisos de la sesión actual que comparten la campana, el panel y P13, o null mientras no llegan o si fallaron. */
export function useAvisos(): Avisos | null {
  return useSyncExternalStore(alCambiarLosAvisos, avisosActuales);
}

/** Spec 028, FR-383. Si el Back de esta sesión tiene «Mensajes», según la ruta 34. */
export function useHayChat(): boolean {
  return useSyncExternalStore(alCambiarLosAvisos, hayChat);
}

/** FR-399. Null mientras la ruta 34 todavía no responde. */
export function useHayChatConCarrera(): boolean | null {
  return useSyncExternalStore(alCambiarLosAvisos, hayChatConCarrera);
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
    // Un 401 de la ruta 34 invalida lo recordado y esa invalidación no la vuelve a pedir: otro ingreso o volver a la pestaña sí.
    const quitarA = alInvalidar(() => {
      if (!laRuta34Dio401()) otraVuelta();
    });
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
