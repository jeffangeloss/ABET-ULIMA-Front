import { useId, useState } from "react";
import { descargarR18DelCurso, ErrorApi } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import { Mensaje } from "./Mensaje";
import { botonSecundario } from "./estilos";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

/** Spec 016, FR-012. Los textos del botón del R-18, de su espera y de su aviso, pasados por el MASTER.md (sección «Spec 016»). */
const BOTON_R18 = "Descargar el R-18 del curso (propuesta)";
const PREPARANDO_R18 = "Preparando el R-18…";
const AVISO_R18 = "Este formato es una propuesta y no es la plantilla oficial del R-18 de la carrera.";

/**
 * Spec 016, US-132. El botón secundario que descarga el R-18 propuesto del curso con la ruta 22. Mientras el Back arma el
 * libro dice «Preparando el R-18…» y queda deshabilitado, y una región de estado que siempre existe lo dice al lector de
 * pantalla, porque un botón deshabilitado pierde el foco. Un error escribe el detail de la API debajo del botón y lo deja
 * habilitado. P8 lo monta con una `key` por periodo y curso, así que otro curso empieza sin el error del anterior. Desde la
 * enmienda del 2026-12-09 va sobre el lienzo de P8, con el curso y el periodo que dejan los segmentadores.
 */
export function BotonDelR18({ periodo, asignatura }: { periodo: string; asignatura: string }) {
  const [armando, setArmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idAviso = useId();

  async function descargar() {
    setArmando(true);
    setError(null);
    try {
      const { blob, nombre } = await descargarR18DelCurso(periodo, asignatura);
      guardarArchivo(blob, nombre);
    } catch (e) {
      setError(e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE);
    } finally {
      setArmando(false);
    }
  }

  return (
    <div className="mb-6">
      <button type="button" className={botonSecundario} aria-describedby={idAviso} disabled={armando} onClick={() => void descargar()}>
        {armando ? PREPARANDO_R18 : BOTON_R18}
      </button>
      <p role="status" data-componente="estado-r18" className="sr-only">
        {armando ? PREPARANDO_R18 : ""}
      </p>
      <p id={idAviso} className="mt-2 max-w-prose text-sm text-tinta-suave">
        {AVISO_R18}
      </p>
      {error !== null && <Mensaje tipo="error">{error}</Mensaje>}
    </div>
  );
}
