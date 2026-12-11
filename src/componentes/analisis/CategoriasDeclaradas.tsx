// Spec 022, K6. Las categorías de lo declarado, extraídas de AnalisisPorIndicador.tsx para que P12 las comparta con P4 sin cambiarla.
import { Insignia } from "./Insignia";
import { SIN_CLASIFICAR } from "../../servicios/mejora";
import type { Categoria, Clasificacion, CodigoCategoria } from "../../servicios/tipos";

/** Lo que estas piezas leen de un registro declarado: su PI y sus dos listas, que un Back anterior no manda. */
export type RegistroConCategorias = { pi: string } & Clasificacion;

/** Spec 017, US-149. Una declaración sin ninguna categoría, que es la de antes de V1_17 o la hecha con la exigencia apagada. */
export const estaSinClasificar = (r: Clasificacion) =>
  r.categorias_causa !== undefined && r.categorias_causa.length === 0 && (r.categorias_accion ?? []).length === 0;

function FilaDeInsignias({ rotulo, codigos, catalogo }: { rotulo: string; codigos: CodigoCategoria[]; catalogo: Categoria[] }) {
  return (
    <>
      <dt className="font-medium text-tinta-suave">{rotulo}</dt>
      <dd>
        <ul className="flex flex-wrap gap-2">
          {codigos.length === 0 ? (
            <li>
              <Insignia sinClasificar>{SIN_CLASIFICAR}</Insignia>
            </li>
          ) : (
            codigos.map((c) => (
              <li key={c}>
                <Insignia>{catalogo.find((k) => k.codigo === c)?.nombre ?? c}</Insignia>
              </li>
            ))
          )}
        </ul>
      </dd>
    </>
  );
}

/**
 * Spec 017, US-149. Las categorías de lo declarado, para el profesor y para la coordinación. Sin la clave de las listas en
 * la declaración (un Back anterior) no existe, y con las dos listas vacías dice «Sin clasificar» una vez por PI.
 */
export function CategoriasDeclaradas({ registro, catalogo }: { registro: RegistroConCategorias | undefined; catalogo: Categoria[] | undefined }) {
  if (!registro || !catalogo || registro.categorias_causa === undefined) return null;
  return (
    <div role="group" aria-label={`Categorías declaradas de ${registro.pi}`} className="mt-2 text-sm text-tinta">
      {estaSinClasificar(registro) ? (
        <Insignia sinClasificar>{SIN_CLASIFICAR}</Insignia>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1">
          <FilaDeInsignias rotulo="Causa" codigos={registro.categorias_causa} catalogo={catalogo} />
          <FilaDeInsignias rotulo="Acción" codigos={registro.categorias_accion ?? []} catalogo={catalogo} />
        </dl>
      )}
    </div>
  );
}
