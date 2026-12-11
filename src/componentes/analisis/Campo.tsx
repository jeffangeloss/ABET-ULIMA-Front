// Spec 022, T351 (J-176). El campo de texto con su contador «N de 800 caracteres», extraído de AnalisisPorIndicador.tsx para que P12
// lo comparta sin cambiar P4.
import { campo } from "../estilos";
import { contarCaracteres, msgTope } from "../../servicios/mejora";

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
        rows={3}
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
