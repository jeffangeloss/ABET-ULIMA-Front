import { BarraAlCien, GraficoDeArea, GraficoDeBarras, LeyendaDeSeries, type FilaDeBarraAlCien } from "../componentes/Graficos";
import { ordenDescendente } from "../servicios/evolucion";
import { estadoDeLaSeccion, medicionesEnElNivel, promedio, seccionesEnLaMeta } from "../servicios/formato";
import type { CifrasDelEstadio, EvolucionDeCompetencia as Respuesta } from "../servicios/tipos";
import { COLORES } from "./MisLogros";
import { TRAMOS } from "./ResumenCurso";

// P10, evolución de una competencia (spec 011, US-104, FR-011 y AD-109). Escribe lo que trae GET
// /api/resumen-carrera/competencias/evolucion (ruta 25) sin recalcular ninguna cifra (BR-RESULTADOS-11): por estadío, un área del
// promedio, barras al 100 % de las mediciones logradas y desaprobadas y barras de las secciones en la meta y debajo de ella, y al
// final una tabla con todas las cifras en orden cronológico. La unidad es la medición de un estudiante en un PI.

const SIN_MEDICION = "Sin medición en el periodo";
const SIN_NIVEL = "Sin nivel esperado definido";
const SIN_CARGA = "Sin carga publicada";
const ESTADIOS = ["INICIAL", "REFUERZO", "LOGRADO"];

/** Las cifras de un estadío en un periodo; undefined si la respuesta no trae ese estadío para el periodo. */
interface Punto {
  periodo: string;
  e: CifrasDelEstadio | undefined;
}

function puntosDe(respuesta: Respuesta, estadio: string): Punto[] {
  return respuesta.periodos.map((p) => ({ periodo: p.periodo, e: p.estadios.find((e) => e.estadio === estadio) }));
}

/** Los estadíos de la respuesta tal como llegan, o los tres de siempre. */
function estadiosDe(respuesta: Respuesta): string[] {
  const nombres = respuesta.periodos.find((p) => p.estadios.length > 0)?.estadios.map((e) => e.estadio);
  return nombres ?? ESTADIOS;
}

function conBarra(e: CifrasDelEstadio | undefined): e is CifrasDelEstadio & { logrados: number; desaprobados: number; pct_sobre_calificados: number } {
  return e !== undefined && e.calificados > 0 && e.logrados !== null && e.desaprobados !== null && e.pct_sobre_calificados !== null;
}

function motivoSinBarra(e: CifrasDelEstadio | undefined): string {
  return e === undefined || e.calificados === 0 ? SIN_MEDICION : SIN_NIVEL;
}

function conSingular(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

function AreaDelEstadio({ puntos }: { puntos: Punto[] }) {
  const orden = ordenDescendente(puntos, (p) => p.e?.promedio_nivel ?? null, (p) => p.periodo);
  return (
    <GraficoDeArea
      titulo="Promedio de calificación por periodo"
      orden="Periodos ordenados de mayor a menor promedio."
      categorias={orden.map((p) => {
        const valor = p.e?.promedio_nivel ?? null;
        return { rotulo: p.periodo, valor, lectura: valor === null ? `${p.periodo}, sin promedio` : `${p.periodo}, promedio ${promedio(valor)} de 4` };
      })}
    />
  );
}

function BarrasAlCienDelEstadio({ puntos }: { puntos: Punto[] }) {
  const orden = ordenDescendente(puntos, (p) => (conBarra(p.e) ? p.e.logrados : null), (p) => p.periodo);
  const filas: FilaDeBarraAlCien[] = orden.map((p) =>
    conBarra(p.e)
      ? { rotulo: p.periodo, logradas: p.e.logrados, desaprobadas: p.e.desaprobados, calificadas: p.e.calificados, pctLogradas: p.e.pct_sobre_calificados, metaPct: p.e.meta_pct, sinDato: "" }
      : { rotulo: p.periodo, logradas: null, desaprobadas: null, calificadas: p.e?.calificados ?? 0, pctLogradas: null, metaPct: null, sinDato: motivoSinBarra(p.e) },
  );
  return (
    <BarraAlCien
      titulo="Mediciones logradas y desaprobadas por periodo"
      orden="Cada barra suma el 100 % de las mediciones calificadas. Periodos ordenados de mayor a menor número de logradas."
      filas={filas}
      leyenda={
        <LeyendaDeSeries
          series={[
            { texto: "Logradas, en el nivel esperado o superior", hueca: false },
            { texto: "Desaprobadas, debajo del nivel esperado", hueca: false, color: TRAMOS.debajo },
          ]}
        />
      }
    />
  );
}

function BarrasDeSeccionesDelEstadio({ puntos }: { puntos: Punto[] }) {
  const publicada = (p: Punto) => p.e !== undefined && p.e.conteo_secciones.publicadas > 0;
  const orden = ordenDescendente(puntos, (p) => (publicada(p) ? p.e!.conteo_secciones.en_meta : null), (p) => p.periodo);
  return (
    <GraficoDeBarras
      titulo="Secciones en la meta y debajo de la meta por periodo"
      orden="Periodos ordenados de mayor a menor número de secciones en la meta."
      colores={{ solida: COLORES.enMeta, hueca: COLORES.debajo }}
      categorias={orden.map((p) => {
        if (!publicada(p)) {
          return { rotulo: p.periodo, aprobados: null, desaprobados: null, sinDato: SIN_CARGA, lectura: `${p.periodo}, ${SIN_CARGA.toLowerCase()}` };
        }
        const { en_meta: enMeta, debajo_de_la_meta: debajo } = p.e!.conteo_secciones;
        return {
          rotulo: p.periodo,
          aprobados: enMeta,
          desaprobados: debajo,
          sinDato: "",
          lectura: `${p.periodo}, ${conSingular(enMeta, "sección", "secciones")} en la meta y ${debajo} debajo de la meta`,
        };
      })}
      leyenda={
        <LeyendaDeSeries
          series={[
            { texto: "Secciones en la meta", hueca: false, color: COLORES.enMeta },
            { texto: "Secciones debajo de la meta", hueca: true, color: COLORES.debajo },
          ]}
        />
      }
    />
  );
}

/** Un estadío con sus tres gráficos, uno debajo de otro y en el orden del diseño. */
function BloqueDelEstadio({ estadio, respuesta }: { estadio: string; respuesta: Respuesta }) {
  const puntos = puntosDe(respuesta, estadio);
  return (
    <section className="mt-6 border-t border-linea pt-5">
      <h3 className="mb-2 font-titulo text-seccion font-semibold text-tinta">{estadio}</h3>
      <AreaDelEstadio puntos={puntos} />
      <BarrasAlCienDelEstadio puntos={puntos} />
      <BarrasDeSeccionesDelEstadio puntos={puntos} />
    </section>
  );
}

/** La cifra de un periodo en un estadío, escrita con las frases de la matriz. Lo que no se mide se dice con texto. */
function CeldaDeValores({ e }: { e: CifrasDelEstadio | undefined }) {
  if (e === undefined || (e.calificados === 0 && e.conteo_secciones.publicadas === 0)) {
    return <td className="min-w-48 p-3 align-top text-sm text-tinta-suave">{SIN_MEDICION}</td>;
  }
  const { conteo_secciones: conteo } = e;
  return (
    <td className="min-w-48 p-3 align-top text-sm text-tinta">
      <span className="block font-medium">
        {e.calificados === 0 ? SIN_MEDICION : conBarra(e) ? medicionesEnElNivel(e.logrados, e.calificados, e.pct_sobre_calificados) : SIN_NIVEL}
      </span>
      {e.promedio_nivel !== null && (
        <span className="block">{`Promedio ${promedio(e.promedio_nivel)}${e.en_meta === null ? "" : ` · ${estadoDeLaSeccion(e.en_meta)}`}`}</span>
      )}
      {conteo.publicadas > 0 && <span className="block text-tinta-suave">{seccionesEnLaMeta(conteo.en_meta, conteo.publicadas)}</span>}
    </td>
  );
}

function TablaDeValores({ respuesta, estadios, competencia }: { respuesta: Respuesta; estadios: string[]; competencia: string }) {
  return (
    <>
      <h3 className="mb-2 mt-6 font-titulo text-seccion font-semibold text-tinta">Valores por periodo</h3>
      <div
        role="region"
        aria-label={`Valores por periodo de ${competencia}`}
        tabIndex={0} // NOSONAR: región desplazable con role y nombre, como la matriz.
        className="overflow-x-auto rounded-tarjeta border border-linea bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
      >
        <table className="w-full border-collapse text-left">
          <thead className="bg-pendiente-fondo text-tinta">
            <tr className="border-b border-borde-campo">
              <th scope="col" className="px-3 py-2 text-sm font-semibold">Periodo</th>
              {estadios.map((nombre) => (
                <th key={nombre} scope="col" className="px-3 py-2 text-sm font-semibold">
                  {nombre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {respuesta.periodos.map((p) => (
              <tr key={p.periodo} className="border-b border-linea last:border-b-0">
                <th scope="row" className="p-3 text-left align-top font-semibold text-tinta">
                  {p.periodo}
                </th>
                {estadios.map((nombre) => (
                  <CeldaDeValores key={nombre} e={p.estadios.find((e) => e.estadio === nombre)} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** True si algún estadío de algún periodo trae cifras provisionales, para la franja única de la pantalla. */
export function evolucionProvisional(respuesta: Respuesta | null): boolean {
  return respuesta?.periodos.some((p) => p.estadios.some((e) => e.provisional)) ?? false;
}

/** Los tres bloques por estadío y la tabla de valores de una competencia. Sin periodos, lo dice con texto y no dibuja nada. */
export function EvolucionDeLaCompetencia({ respuesta, competencia }: { respuesta: Respuesta; competencia: string }) {
  if (respuesta.periodos.length === 0) {
    return <p className="mt-4 rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium">Esta competencia no tiene periodos con secciones para su cuenta.</p>;
  }
  const estadios = estadiosDe(respuesta);
  return (
    <>
      {estadios.map((nombre) => (
        <BloqueDelEstadio key={nombre} estadio={nombre} respuesta={respuesta} />
      ))}
      <TablaDeValores respuesta={respuesta} estadios={estadios} competencia={competencia} />
    </>
  );
}
