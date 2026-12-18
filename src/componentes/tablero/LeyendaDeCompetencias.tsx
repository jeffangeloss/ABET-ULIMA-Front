// Spec 011, enmienda del 2026-12-10, y spec 026 (J-209). Fuera del lienzo, una lista de definiciones dice el nombre de cada competencia del mosaico
// «Competencia» (G4, E1…) y el Student Outcome (SO) al que corresponde. Solo la pinta quien tiene el mosaico, que es la coordinación de la carrera.
import type { EntradaDeLeyenda } from "../../servicios/tablero_vistas";

export function LeyendaDeCompetencias({ entradas }: { entradas: EntradaDeLeyenda[] }) {
  return (
    <section aria-labelledby="titulo-leyenda-competencias" data-componente="leyenda-competencias" className="mt-6 max-w-3xl">
      <h2 id="titulo-leyenda-competencias" className="mb-2 font-titulo text-seccion font-semibold text-tinta">
        Competencias y Student Outcomes
      </h2>
      <dl className="space-y-3">
        {entradas.map((e) => (
          <div key={e.clave}>
            <dt className="font-semibold text-tinta">{e.rotulo}</dt>
            {e.so.length === 0 ? (
              <dd className="text-sm text-tinta-suave">Sin Student Outcome asociado.</dd>
            ) : (
              e.so.map((so) => (
                <dd key={so.numero} className="text-sm text-tinta-suave">
                  {so.texto}
                </dd>
              ))
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
