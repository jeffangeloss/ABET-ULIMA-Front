import { useEffect } from "react";
import { anotarLosDibujados, CONSTANCIA_DE_LECTURA, textoDeLaFecha, textoDelRecordatorio, type PasoConAviso } from "../servicios/avisos";

/**
 * Spec 028, FR-369. La fecha y el recordatorio de un documento, debajo de su botón, con los mismos textos en el panel y en P13. La fecha
 * va en `tinta`, y el recordatorio y la constancia de R28-004 en `tinta-suave`, sin negrita. Sin fecha ni recordatorio no dibuja nada.
 */
export function FechaYRecordatorio({ paso, constancia }: { paso: PasoConAviso; constancia: boolean }) {
  const { fecha, recordatorio } = paso;
  if (fecha === null && recordatorio === null) return null;
  return (
    <div className="mt-2 max-w-prose text-base">
      {fecha !== null && <p className="text-tinta">{textoDeLaFecha(fecha)}</p>}
      {recordatorio !== null && <p className="text-tinta-suave">{textoDelRecordatorio(recordatorio)}</p>}
      {recordatorio !== null && constancia && <p className="text-tinta-suave">{CONSTANCIA_DE_LECTURA}</p>}
    </div>
  );
}

/**
 * FR-370 y AD-503. Anota con la ruta 35 la lectura de los recordatorios dibujados cuando la pestaña está a la vista, sin exigir que la
 * persona desplace la página. Con la pestaña oculta espera a que vuelva a verse.
 */
export function useLecturaAlDibujar(ids: readonly number[]): void {
  const llave = ids.join(",");
  useEffect(() => {
    if (llave === "") return;
    const lista = llave.split(",").map(Number);
    const aLaVista = () => document.visibilityState === "visible";
    if (aLaVista()) {
      anotarLosDibujados(lista);
      return;
    }
    const alVolver = () => {
      if (!aLaVista()) return;
      document.removeEventListener("visibilitychange", alVolver);
      anotarLosDibujados(lista);
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [llave]);
}
