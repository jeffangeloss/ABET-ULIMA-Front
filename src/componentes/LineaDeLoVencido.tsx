import { useEffect, useState } from "react";
import { useAvisos } from "./useAvisos";
import { alInvalidar } from "../servicios/api";
import { irAlPasoVencido, textoDeUnVencido, textoDeVariosVencidos, unirLosAvisos, verLosPasosVencidos } from "../servicios/avisos";
import { cargarLaLlegada, type LaLlegada } from "../servicios/pendientes";
import { nombreDeLaSeccion, type DocumentoR17 } from "../servicios/siguiente_paso";
import type { Usuario } from "../servicios/tipos";

const ENLACE = "inline-flex min-h-11 items-center text-left font-bold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco";

/**
 * Spec 028, FR-385 y R28-026. La franja bajo la cabecera con los R-17 de los pasos 1 a 3 cuya fecha venció, dentro del flujo, sin flotar
 * ni pegarse. Con uno lleva a su paso, y con varios dice cuántos son y abre el panel. Solo pide la llegada si la ruta 34 trae una fecha
 * vencida, y usa la misma unión que el panel y P13. No sale en P13 (quien la monta lo decide), ni en la pantalla de su único paso, ni con
 * la fecha solo cerca, ni con el R-17 declarado, ni si la ruta 34 o la llegada fallan.
 */
export function LineaDeLoVencido({
  usuario,
  vigente,
  enSuPantalla,
  alIrAlPaso,
  alVerLosPasos,
}: {
  usuario: Usuario;
  vigente: string | undefined;
  enSuPantalla: (d: DocumentoR17) => boolean;
  alIrAlPaso: (d: DocumentoR17) => void;
  alVerLosPasos: () => void;
}) {
  const avisos = useAvisos();
  const [llegada, setLlegada] = useState<LaLlegada | null>(null);
  const [vuelta, setVuelta] = useState(0);
  const vencidas = (avisos?.fechas_limite ?? []).filter((f) => f.estado === "VENCIDA").map((f) => f.asignatura).sort((a, b) => a.localeCompare(b)).join(",");

  useEffect(() => alInvalidar(() => setVuelta((v) => v + 1)), []);

  useEffect(() => {
    setLlegada(null);
    if (vencidas === "") return;
    let vigenteAun = true;
    cargarLaLlegada(usuario, vigente)
      .then((l) => vigenteAun && setLlegada(l))
      .catch(() => undefined);
    return () => {
      vigenteAun = false;
    };
  }, [usuario, vigente, vencidas, vuelta]);

  if (vencidas === "" || llegada === null || llegada.estado.tipo !== "pasos") return null;
  const pasos = unirLosAvisos(llegada.estado.pendientes, avisos);
  const vencidos = pasos.filter((p) => p.fecha?.estado === "VENCIDA");
  if (vencidos.length === 0) return null;
  const numero = (d: DocumentoR17) => nombreDeLaSeccion(d.seccion, llegada.repetidos);
  const unico = vencidos.length === 1 ? (vencidos[0].documento as DocumentoR17) : null;
  if (unico !== null && enSuPantalla(unico)) return null;
  const porVencer = pasos.filter((p) => p.fecha?.estado === "CERCA").map((p) => ({ numero: numero(p.documento as DocumentoR17), fecha: p.fecha!.fecha }));

  return (
    <div data-componente="linea-de-lo-vencido" className="border-b border-error-borde bg-error-fondo text-error-texto">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-4 px-pagina py-1 text-base">
        {unico !== null ? (
          <>
            <p>{textoDeUnVencido(numero(unico), vencidos[0].fecha!.fecha, porVencer)}</p>
            <button type="button" className={ENLACE} onClick={() => alIrAlPaso(unico)}>
              {irAlPasoVencido(numero(unico))}
            </button>
          </>
        ) : (
          <>
            <p>{textoDeVariosVencidos(vencidos.length)}</p>
            <button type="button" className={ENLACE} onClick={alVerLosPasos}>
              {verLosPasosVencidos(vencidos.length)}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
