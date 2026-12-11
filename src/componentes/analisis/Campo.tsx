// Spec 022, T351 (J-176). El campo de texto con su contador «N de 800 caracteres», extraído de AnalisisPorIndicador.tsx para que P12
// lo comparta sin cambiar P4.
import { campo } from "../estilos";
import { contarCaracteres, msgTope } from "../../servicios/mejora";

/**
 * Pedido de Jefferson del 2026-12-11, con una captura de una causa estirada a mano: «tamaño predeterminado de todos los cuadros». Cada
 * campo abre con los renglones que ocupa su tope en el ancho de la columna (724 px): 561 caracteres son 6 renglones y 800 son 8, medidos
 * con texto corrido. 90 caracteres por renglón deja uno de sobra para una letra más ancha. Todos los campos de una pantalla comparten el
 * tope, así que miden lo mismo.
 */
const CARACTERES_POR_RENGLON = 90;
export const renglonesDelCampo = (tope: number) => Math.max(3, Math.ceil(tope / CARACTERES_POR_RENGLON));

export function Campo({
  id,
  rotulo,
  valor,
  alCambiar,
  alSalir,
  tope,
}: {
  id: string;
  rotulo: string;
  tope: number;
  valor: string;
  alCambiar: (valor: string) => void;
  alSalir: () => void;
}) {
  const cuenta = contarCaracteres(valor);
  const demasiado = cuenta > tope;
  return (
    <div className="mt-3">
      <label htmlFor={id} className="text-sm font-medium text-tinta">
        {rotulo}
      </label>
      {/* Sin maxLength, porque el navegador cuenta unidades de UTF-16 y el Back cuenta puntos de código (J-39). */}
      <textarea
        id={id}
        rows={renglonesDelCampo(tope)}
        className={campo}
        value={valor}
        aria-invalid={demasiado}
        aria-describedby={`${id}-cuenta`}
        onChange={(e) => alCambiar(e.target.value)}
        onBlur={alSalir}
      />
      <p id={`${id}-cuenta`} className={`mt-1 text-xs ${demasiado ? "font-semibold text-error-texto" : "text-tinta-suave"}`}>
        {cuenta} de {tope} caracteres
        {demasiado && <span className="block">{msgTope(tope)}</span>}
      </p>
    </div>
  );
}
