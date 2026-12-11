// Spec 022, K6. El grupo de casillas de categorías de P4 (spec 017), extraído de AnalisisPorIndicador.tsx para que P12 lo comparta sin cambiarlo.
import type { Categoria, CodigoCategoria } from "../../servicios/tipos";

/**
 * Spec 017, US-148. Las cuatro categorías de un campo como un fieldset con su legend y una casilla por categoría, que deja
 * visible solo su nombre. Debajo de la leyenda va un disclosure nativo cerrado, con la ayuda de la ruta 14 en una description
 * list en el orden del catálogo, y cada casilla la enlaza con aria-describedby hacia su dd, que la descripción accesible
 * incluye aunque el disclosure esté cerrado. El orden del foco es leyenda, resumen y cuatro casillas. El guardado sale al
 * sacar el foco del grupo y no entre una casilla y otra.
 */
export function GrupoDeCategorias({
  id,
  leyenda,
  catalogo,
  marcadas,
  alCambiar,
  alSalir,
}: {
  id: string;
  leyenda: string;
  catalogo: Categoria[];
  marcadas: CodigoCategoria[];
  alCambiar: (codigo: CodigoCategoria, marcada: boolean) => void;
  alSalir: () => void;
}) {
  return (
    <fieldset
      className="mt-3 min-w-0"
      onBlur={(e) => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) alSalir();
      }}
    >
      <legend className="text-sm font-medium text-tinta">{leyenda}</legend>
      <details className="group">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-medium text-institucional underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco">
          <span aria-hidden="true" className="w-3 text-center group-open:hidden">
            +
          </span>
          <span aria-hidden="true" className="hidden w-3 text-center group-open:inline">
            −
          </span>
          Ver qué cubre cada categoría
        </summary>
        <dl className="grid gap-y-3 pb-2 pt-1 text-sm sm:grid-cols-2 sm:gap-x-6">
          {catalogo.map((c) => (
            <div key={c.codigo}>
              <dt className="font-medium text-tinta">{c.nombre}</dt>
              <dd id={`${id}-${c.codigo}-ayuda`} className="text-tinta-suave">
                {c.ayuda}
              </dd>
            </div>
          ))}
        </dl>
      </details>
      <div className="grid gap-x-6 sm:grid-cols-2">
        {catalogo.map((c) => (
          <label key={c.codigo} className="flex min-h-11 items-center gap-2 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-institucional focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
              checked={marcadas.includes(c.codigo)}
              aria-describedby={`${id}-${c.codigo}-ayuda`}
              onChange={(e) => alCambiar(c.codigo, e.target.checked)}
            />
            {c.nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
