import { useEffect, useRef, useState } from "react";
import { descargarR18DelCurso, ErrorApi } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import { olvidarLoPendiente } from "../servicios/precarga";
import { Mensaje } from "./Mensaje";
import { botonSecundario, botonSecundarioLegible } from "./estilos";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

/** Spec 022, US-286 y FR-181. Los textos de la descarga del R-18 oficial, pasados por el MASTER.md (sección de P12). */
const BOTON_R18 = "Descargar el R-18";
const PREPARANDO_R18 = "Preparando el R-18…";

/**
 * Spec 022, US-286. La descarga del R-18 oficial de P12 con la ruta 22. La región de estado existe vacía desde el primer dibujo de
 * P12, haya o no botón, porque un botón deshabilitado pierde el foco y su cambio de nombre no se anuncia. El botón existe solo
 * cuando la ruta 22 respondería 200 (`disponible`) y nunca aparece deshabilitado como pista de lo que falta. Mientras el Back
 * arma el libro dice «Preparando el R-18…», queda deshabilitado y no envía un segundo pedido. Un error escribe el detail de la API
 * debajo del botón y lo deja habilitado. P12 la monta con una `key` por periodo y curso, así que otro periodo empieza sin el error
 * del anterior. Al terminar, el foco vuelve al botón solo si quedó en el `body` por haberlo deshabilitado.
 *
 * Spec 025, entrega 2 (FR-290 y FR-305). Un 200 olvida la ruta 4 recordada, sin subir la época, y avisa con `alDescargar`, para que el
 * conteo del menú vuelva a pedir la ruta 29. En P13, el paso 4 de la tarjeta lo monta con su texto «Descargar el R-18 del curso {curso}»
 * y el Primary button.
 */
export function DescargaDelR18({
  periodo,
  asignatura,
  disponible,
  enAviso = false,
  texto = BOTON_R18,
  clase,
  alDescargar,
}: {
  periodo: string;
  asignatura: string;
  disponible: boolean;
  /** Spec 025, FR-296. Dentro del aviso tras declarar, el botón va con 16 px. */
  enAviso?: boolean;
  /** Spec 025, R25-051. El rótulo del botón: en P13, «Descargar el R-18 del curso {curso}». */
  texto?: string;
  /** Spec 025, FR-305. La clase del botón, si no es la de P12 ni la del aviso: en P13, el Primary button de la tarjeta. */
  clase?: string;
  /** Spec 025, FR-290. Se llama después de un 200, con el libro ya entregado al navegador. */
  alDescargar?: () => void;
}) {
  const [armando, setArmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  // Lo que armando valía en el efecto anterior: el foco vuelve solo cuando pasa de true a false, como en «Guardar declaración».
  const estabaArmando = useRef(false);

  async function descargar() {
    if (armando) return;
    setArmando(true);
    setError(null);
    try {
      const { blob, nombre } = await descargarR18DelCurso(periodo, asignatura);
      guardarArchivo(blob, nombre);
      olvidarLoPendiente();
      alDescargar?.();
    } catch (e) {
      setError(e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE);
    } finally {
      setArmando(false);
    }
  }

  // El botón deshabilitado pierde el foco en el navegador. Al terminar la petición vuelve a él si nadie lo llevó a otro lugar.
  useEffect(() => {
    const terminoDeArmar = estabaArmando.current && !armando;
    estabaArmando.current = armando;
    if (!terminoDeArmar) return;
    if (document.activeElement === document.body || document.activeElement === null) boton.current?.focus();
  }, [armando]);

  return (
    <>
      <p role="status" data-componente="estado-r18" className="sr-only">
        {armando ? PREPARANDO_R18 : ""}
      </p>
      {disponible && (
        // Spec 025, FR-348. Fuera del aviso va antes del análisis por indicador, con el mismo aire que deja el estado del curso.
        <div className={enAviso ? "" : "mb-6"}>
          <button ref={boton} type="button" className={clase ?? (enAviso ? botonSecundarioLegible : botonSecundario)} disabled={armando} onClick={() => void descargar()}>
            {armando ? PREPARANDO_R18 : texto}
          </button>
          {error !== null && <Mensaje tipo="error">{error}</Mensaje>}
        </div>
      )}
    </>
  );
}
