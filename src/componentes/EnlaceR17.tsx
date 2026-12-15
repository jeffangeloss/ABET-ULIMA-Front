import { useState, type MouseEvent, type ReactNode } from "react";
import { descargarR17, ErrorApi, urlR17 } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import { R17_SUPERA_PLANTILLA, R17_SUPERA_PLANTILLA_PROFESOR } from "../servicios/ayudas";
import type { Rol } from "../servicios/tipos";
import { Mensaje } from "./Mensaje";

const MSG_SIN_RESPUESTA = "El servicio no respondió. Intente de nuevo.";
const TEXTO_PREPARANDO = "Preparando R-17…";
/**
 * Mientras se arma el libro, el enlace se ve como el `boton` deshabilitado del sistema, porque un <a> nunca toma :disabled y
 * las variantes disabled: de `boton` no le llegan. El par tinta-suave sobre pendiente-fondo ya está en paresDeTexto.
 */
const OCUPADO =
  "aria-disabled:cursor-not-allowed aria-disabled:bg-pendiente-fondo aria-disabled:text-tinta-suave " +
  "aria-disabled:hover:bg-pendiente-fondo";

/**
 * Enlace de descarga del R-17 de una carga. Si el carga_id de la respuesta no es un entero positivo, urlR17 lanza
 * ErrorApi y el enlace no aparece, para que el resto de la pantalla siga sin una ruta fuera de /api/cargas/.
 *
 * Spec 013. El clic simple pide el libro con fetch y lo guarda con el nombre de la API, y un error (el 422 de una sección que
 * no cabe en la plantilla, un 409 u otro) se dice dentro de la pantalla en vez de reemplazar la aplicación por el JSON. El
 * clic con Ctrl, Mayús, Alt o Meta, o con otro botón, queda para el navegador, y el href sigue siendo el de siempre. Mientras
 * el Back arma el libro, el enlace dice «Preparando R-17…», lleva aria-disabled, se ve deshabilitado y los clics siguientes
 * se ignoran. Una región aria-live que siempre existe dice «Preparando R-17…» al lector de pantalla, como el .zip de P7, y
 * el enlace ya no lleva aria-busy, que le permitía al lector callar ese cambio (WCAG 2.2, 4.1.3). La región no usa
 * role="status", que P4 ya usa para sus avisos y que las pruebas de la spec 008 cuentan.
 *
 * Spec 024, US-319. Con `so`, P4 ofrece un enlace por SO y cada uno pide su libro y espera por su cuenta, con el mismo texto de espera.
 */
export function EnlaceR17({
  cargaId,
  so,
  className,
  rol,
  children,
}: {
  cargaId: number | null;
  /** Spec 024, US-319. Con el SO, el enlace pide la ruta 7 con so y el libro trae solo los PI de ese SO. */
  so?: number;
  className: string;
  rol: Rol;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pidiendo, setPidiendo] = useState(false);
  let ruta: string;
  try {
    ruta = urlR17(cargaId as number, so);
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
      const { blob, nombre } = await descargarR17(cargaId as number, so);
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
        className={`${className} ${OCUPADO}`}
        href={ruta}
        aria-disabled={pidiendo || undefined}
        onClick={(e) => void descargar(e)}
      >
        {pidiendo ? TEXTO_PREPARANDO : children}
      </a>
      <span aria-live="polite" data-componente="aviso-r17" className="sr-only">
        {pidiendo ? TEXTO_PREPARANDO : ""}
      </span>
      {error !== null && <Mensaje tipo="error">{error}</Mensaje>}
    </>
  );
}
