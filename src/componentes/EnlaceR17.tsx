import { useState, type MouseEvent, type ReactNode } from "react";
import { descargarR17, ErrorApi, urlR17 } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import { R17_SUPERA_PLANTILLA, R17_SUPERA_PLANTILLA_PROFESOR } from "../servicios/ayudas";
import type { Rol } from "../servicios/tipos";
import { Mensaje } from "./Mensaje";

const MSG_SIN_RESPUESTA = "El servicio no respondió. Intente de nuevo.";
const TEXTO_PREPARANDO = "Preparando R-17…";

/**
 * Enlace de descarga del R-17 de una carga. Si el carga_id de la respuesta no es un entero positivo, urlR17 lanza
 * ErrorApi y el enlace no aparece, para que el resto de la pantalla siga sin una ruta fuera de /api/cargas/.
 *
 * Spec 013. El clic simple pide el libro con fetch y lo guarda con el nombre de la API, y un error (el 422 de una sección que
 * no cabe en la plantilla, un 409 u otro) se dice dentro de la pantalla en vez de reemplazar la aplicación por el JSON. El
 * clic con Ctrl, Mayús, Alt o Meta, o con otro botón, queda para el navegador, y el href sigue siendo el de siempre. Mientras
 * el Back arma el libro, el enlace dice «Preparando R-17…» y lleva aria-busy y aria-disabled, y los clics siguientes se
 * ignoran.
 */
export function EnlaceR17({ cargaId, className, rol, children }: { cargaId: number | null; className: string; rol: Rol; children: ReactNode }) {
  const [error, setError] = useState<string | null>(null);
  const [pidiendo, setPidiendo] = useState(false);
  let ruta: string;
  try {
    ruta = urlR17(cargaId as number);
  } catch (e) {
    if (e instanceof ErrorApi) return null;
    throw e;
  }

  async function descargar(evento: MouseEvent<HTMLAnchorElement>) {
    if (evento.button !== 0 || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.metaKey) return;
    evento.preventDefault();
    if (pidiendo) return;
    setPidiendo(true);
    setError(null);
    try {
      const { blob, nombre } = await descargarR17(cargaId as number);
      guardarArchivo(blob, nombre);
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 422) setError(rol === "COORDINADOR" ? R17_SUPERA_PLANTILLA : R17_SUPERA_PLANTILLA_PROFESOR);
      else setError(e instanceof ErrorApi ? e.detail : MSG_SIN_RESPUESTA);
    } finally {
      setPidiendo(false);
    }
  }

  return (
    <>
      <a
        className={className}
        href={ruta}
        aria-busy={pidiendo || undefined}
        aria-disabled={pidiendo || undefined}
        onClick={(e) => void descargar(e)}
      >
        {pidiendo ? TEXTO_PREPARANDO : children}
      </a>
      {error !== null && <Mensaje tipo="error">{error}</Mensaje>}
    </>
  );
}
