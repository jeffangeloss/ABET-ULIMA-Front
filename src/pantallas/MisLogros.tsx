import { Esqueleto } from "../componentes/Esqueleto";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { botonSecundario, tarjeta } from "../componentes/estilos";
import { useDatosRecordados } from "../componentes/useDatosRecordados";
import { TarjetaDelLogro } from "../componentes/LogroDelPi";
import { franjaProvisional } from "../servicios/formato";
import { esperaDeLogros, sinSecciones, tituloDeLogros } from "../servicios/rotulos";
import type { Resultados, SeccionConLogros, Usuario } from "../servicios/tipos";

// P6 Mis logros por SO (spec 004 del Back, US-37 a US-44, docs/01-arquitectura/frontend.md, sección 9). Muestra las cifras
// de GET /api/resultados tal como llegan, sin recalcularlas ni compararlas, y nada que se guarde en el navegador.

// COLORES vive con la tarjeta del logro; se reexporta para quien lo importaba desde P6.
export { COLORES } from "../componentes/LogroDelPi";

interface Props {
  usuario: Usuario;
  /** Spec 008, US-73. El periodo elegido en la cabecera, o ninguno para el vigente de la API. */
  periodo?: string;
  alVolver: () => void;
  /** Spec 005, J-32. Abre P4 de la carga publicada de una sección, el único lugar que ofrece el R-17. */
  alVerCarga?: (cargaId: number) => void;
}

function nombreDeSeccion(s: SeccionConLogros): string {
  return `Sección ${s.numero} de ${s.asignatura.codigo}`;
}

/** Un carga_id de la API que abre P4, un entero positivo, o null (como urlR17 antes de la spec 005). */
function cargaQueSeAbre(s: SeccionConLogros): number | null {
  return Number.isSafeInteger(s.carga_id) && (s.carga_id as number) > 0 ? s.carga_id : null;
}

function SeccionDelReporte({ seccion, alVerCarga }: { seccion: SeccionConLogros; alVerCarga?: (cargaId: number) => void }) {
  const cargaId = cargaQueSeAbre(seccion);
  const franja = franjaProvisional(seccion);
  return (
    <li className={tarjeta}>
      <p className="font-titulo text-seccion font-semibold text-tinta">{nombreDeSeccion(seccion)}</p>
      {seccion.estado === "PUBLICADA" ? (
        <>
          <p className="mt-1 text-sm text-tinta-suave">Publicada</p>
          {franja && <p className="my-3 rounded-sm border border-aviso-borde bg-aviso-fondo px-3 py-2 text-sm text-aviso-texto">{franja}</p>}
          {/* Spec 005, J-32. P6 lleva a P4, que ofrece el R-17 solo con la declaración, en lugar del enlace de FR-015 de la spec 004. */}
          {cargaId !== null && alVerCarga && (
            <button type="button" className={botonSecundario} onClick={() => alVerCarga(cargaId)}>
              Ver el resultado de la carga de la {nombreDeSeccion(seccion).toLowerCase()}
            </button>
          )}
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-tinta-suave">Sin carga publicada</p>
          {seccion.pi.length > 0 ? (
            <p className="text-sm text-tinta-suave">PI del plan: {seccion.pi.join(", ")}</p>
          ) : (
            <p className="text-sm text-tinta-suave">La carrera aún no registra el plan de medición de esta sección</p>
          )}
        </>
      )}
    </li>
  );
}

/** Secciones agrupadas por asignatura, en el orden de la API, que es el de su código y su número y nunca el del logro. */
function porAsignatura(secciones: SeccionConLogros[]): SeccionConLogros[][] {
  const grupos: SeccionConLogros[][] = [];
  for (const s of secciones) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo[0].asignatura.codigo === s.asignatura.codigo) ultimo.push(s);
    else grupos.push([s]);
  }
  return grupos;
}

/** P6. Los logros de cada PI de las secciones del usuario, agrupados por SO y frente a la meta. */
export function MisLogros({ usuario, periodo, alVolver, alVerCarga }: Props) {
  // Spec 019, US-192. La ruta 12 sale de la memoria de la pestaña y se actualiza sin aviso.
  const { datos: resultados, error } = useDatosRecordados<Resultados>(["resultados"], periodo, ({ resultados }) => resultados!);

  const titulo = tituloDeLogros(usuario);
  const secciones = resultados?.secciones ?? [];

  return (
    <>
      <Titulo>{titulo}</Titulo>
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      {!error && resultados === null && <Esqueleto forma="p6" texto={esperaDeLogros(usuario)} />}
      {resultados !== null && secciones.length === 0 && (
        <p className="rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium">
          {sinSecciones(usuario)}
        </p>
      )}
      {resultados !== null && secciones.length > 0 && (
        <>
          <p className="mb-6 max-w-prose text-sm text-tinta-suave">
            Periodo {resultados.periodo}. Cada fila compara un Indicador de Desempeño (PI) de una sección con la meta de la carrera, con las cifras del
            R-17 de su carga.
          </p>
          <section aria-labelledby="titulo-secciones" className="mb-6">
            <h2 id="titulo-secciones" className="mb-3 font-titulo text-seccion font-semibold text-tinta">
              Secciones
            </h2>
            {porAsignatura(secciones).map((grupo) => (
              <div key={grupo[0].asignatura.codigo} className="mb-4">
                <h3 className="mb-2 text-sm font-semibold text-tinta-suave">
                  {grupo[0].asignatura.codigo} {grupo[0].asignatura.nombre}
                </h3>
                <ul className="space-y-3">
                  {grupo.map((s) => (
                    <SeccionDelReporte key={s.seccion_id} seccion={s} alVerCarga={alVerCarga} />
                  ))}
                </ul>
              </div>
            ))}
          </section>
          {resultados.so.map((so) => {
            const filas = secciones.flatMap((s) =>
              s.indicadores.filter((i) => i.so === so.numero).map((i) => ({ seccion: s, indicador: i })),
            );
            return (
              <section
                key={so.numero}
                aria-labelledby={`titulo-so-${so.numero}`}
                className="mb-8 border-t border-linea pt-5"
              >
                <h2 id={`titulo-so-${so.numero}`} className="font-titulo text-seccion font-semibold text-tinta">
                  SO {so.numero}
                </h2>
                <p className="mt-1 mb-3 max-w-prose text-sm text-tinta-suave">{so.descripcion}</p>
                {filas.length === 0 ? (
                  <p className="text-sm text-tinta-suave">Ninguna sección con carga publicada mide este SO.</p>
                ) : (
                  <ul className="space-y-3">
                    {filas.map(({ seccion, indicador }) => (
                      <TarjetaDelLogro key={`${seccion.seccion_id}-${indicador.pi}`} indicador={indicador} seccion={nombreDeSeccion(seccion)} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </>
      )}
      <div className="mt-6">
        <button type="button" className={botonSecundario} onClick={alVolver}>
          Volver
        </button>
      </div>
    </>
  );
}
