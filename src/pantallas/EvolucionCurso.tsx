import { useId, useState } from "react";
import { GraficoDeArea, GraficoDeBarras, LeyendaDeSeries } from "../componentes/Graficos";
import { LeyendaDelRango, TablaPorRango } from "../componentes/TablaPorRango";
import { ordenDescendente } from "../servicios/evolucion";
import { alumnos, estadoDelCurso, fraccion, porcentaje, promedio } from "../servicios/formato";
import type { EvolucionCurso, IndicadorDeLaEvolucion, PeriodoDeLaEvolucion } from "../servicios/tipos";
import { Franja } from "./ResumenCurso";

// P9 Evolución del curso (spec 011, US-101, FR-011 y AD-109). Dibuja lo que trae GET /api/resumen-curso/evolucion (ruta 23) sin
// recalcular ninguna cifra (BR-RESULTADOS-11): el área del promedio y las barras de aprobados y desaprobados en SVG (J-114), la
// lista de periodos con las frases de P8 y, en cada periodo, la tabla de sus secciones con el color del porcentaje por rango.
// El diseño está en design-system/abet-ulima/pages/p9-evolucion.md.

const SIN_CARGA = "Sin carga publicada";
const SIN_CALIFICADOS = "Sin calificados";
const SIN_NIVEL = "Sin nivel esperado";

/** Por qué un periodo no tiene barras: sin carga publicada, sin calificados o sin nivel esperado. Vacío si tiene cifras. */
function motivoSinBarras(p: PeriodoDeLaEvolucion): string {
  if (p.conteo_secciones.publicadas === 0) return SIN_CARGA;
  if (p.curso.calificados === 0) return SIN_CALIFICADOS;
  if (p.nivel_esperado === null || p.curso.logrados === null || p.curso.desaprobados === null) return SIN_NIVEL;
  return "";
}

function conSingular(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** El gráfico de área: el promedio de cada periodo, por promedio descendente y con los nulos al final. */
function AreaDelPi({ periodos }: { periodos: PeriodoDeLaEvolucion[] }) {
  const orden = ordenDescendente(periodos, (p) => p.curso.promedio_nivel, (p) => p.periodo);
  return (
    <GraficoDeArea
      titulo="Promedio de calificación por periodo"
      orden="Periodos ordenados de mayor a menor promedio."
      categorias={orden.map((p) => ({
        rotulo: p.periodo,
        valor: p.curso.promedio_nivel,
        lectura: p.curso.promedio_nivel === null ? `${p.periodo}, sin promedio` : `${p.periodo}, promedio ${promedio(p.curso.promedio_nivel)} de 4`,
      }))}
    />
  );
}

/** Las barras agrupadas: aprobados y desaprobados de cada periodo, por aprobados descendentes y con los nulos al final. */
function BarrasDelPi({ periodos }: { periodos: PeriodoDeLaEvolucion[] }) {
  const orden = ordenDescendente(periodos, (p) => (motivoSinBarras(p) === "" ? p.curso.logrados : null), (p) => p.periodo);
  return (
    <GraficoDeBarras
      titulo="Alumnos aprobados y desaprobados por periodo"
      orden="Periodos ordenados de mayor a menor número de aprobados."
      categorias={orden.map((p) => {
        const motivo = motivoSinBarras(p);
        return {
          rotulo: p.periodo,
          aprobados: motivo === "" ? p.curso.logrados : null,
          desaprobados: motivo === "" ? p.curso.desaprobados : null,
          sinDato: motivo,
          lectura:
            motivo === ""
              ? `${p.periodo}, ${conSingular(p.curso.logrados ?? 0, "aprobado", "aprobados")} y ${conSingular(p.curso.desaprobados ?? 0, "desaprobado", "desaprobados")}`
              : `${p.periodo}, ${motivo.toLowerCase()}`,
        };
      })}
      leyenda={
        <LeyendaDeSeries
          series={[
            { texto: "Aprobados, en el nivel esperado o superior", hueca: false },
            { texto: "Desaprobados, debajo del nivel esperado", hueca: true },
          ]}
        />
      }
    />
  );
}

/** Las frases del periodo, o con texto lo que no se mide. Nunca dibuja ni escribe un 0 % para un nulo (SC-004 de la spec 004). */
function CifrasDelPeriodo({ p }: { p: PeriodoDeLaEvolucion }) {
  const { curso, conteo_secciones: conteo } = p;
  if (conteo.publicadas === 0) return <p className="font-medium text-tinta">{SIN_CARGA}</p>;
  if (curso.calificados === 0) return <p className="font-medium text-tinta">Las cargas publicadas no tienen estudiantes calificados.</p>;
  const faltantes = conteo.total - conteo.publicadas;
  return (
    <>
      <ul className="space-y-1">
        {curso.pct_sobre_calificados === null || curso.logrados === null ? (
          <li className="font-medium text-tinta">Sin nivel esperado definido</li>
        ) : (
          <li className="font-semibold text-tinta">
            {`${fraccion(curso.logrados, curso.calificados)} alumnos en el nivel esperado o superior (${porcentaje(curso.pct_sobre_calificados)})`}
          </li>
        )}
        {curso.promedio_nivel !== null && <li className="text-tinta">{`Promedio de calificación ${promedio(curso.promedio_nivel)} de 4`}</li>}
        <li className="text-tinta">{`${conteo.en_meta} de ${conteo.publicadas} ${conteo.publicadas === 1 ? "sección publicada" : "secciones publicadas"} en la meta`}</li>
        {faltantes > 0 && <li className="text-tinta">{`${faltantes} ${faltantes === 1 ? "sección" : "secciones"} sin carga publicada`}</li>}
        {curso.sin_evidencia > 0 && (
          <li className="text-sm text-tinta-suave">
            {curso.sin_evidencia === 1
              ? "1 alumno sin evidencia, que no entra en el porcentaje ni en el promedio"
              : `${alumnos(curso.sin_evidencia)} sin evidencia, que no entran en el porcentaje ni en el promedio`}
          </li>
        )}
      </ul>
      {curso.pct_sobre_calificados !== null && <p className="mt-2 text-sm font-medium text-tinta">{estadoDelCurso(curso, p.meta_pct)}</p>}
    </>
  );
}

/**
 * Las secciones de un periodo en un disclosure nativo, cerrado al cargar y con varios abiertos a la vez. La tabla se dibuja solo
 * con el disclosure abierto, que se sigue con el evento toggle del propio elemento.
 */
function SeccionesDelPeriodo({ p, pi }: { p: PeriodoDeLaEvolucion; pi: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <details className="group mt-3" onToggle={(e) => setAbierto(e.currentTarget.open)}>
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="relative size-3 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:-translate-y-1/2 before:bg-tinta after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:bg-tinta group-open:after:hidden"
        />
        {`Secciones de ${p.periodo} (${p.secciones.length})`}
      </summary>
      {abierto && (
        <div className="mt-2">
          <TablaPorRango
            etiqueta={`Secciones de ${p.periodo} del PI ${pi}`}
            secciones={p.secciones}
            nivelEsperado={p.nivel_esperado}
            metaPct={p.meta_pct}
          />
        </div>
      )}
    </details>
  );
}

function FilaDelPeriodo({ p, pi }: { p: PeriodoDeLaEvolucion; pi: string }) {
  return (
    <li className="border-b border-linea py-4">
      <h3 className="mb-2 font-titulo font-semibold text-tinta">{p.periodo}</h3>
      <CifrasDelPeriodo p={p} />
      {p.nivel_esperado !== null && <p className="mt-1 text-sm text-tinta-suave">{`Nivel esperado ${p.nivel_esperado} de 4`}</p>}
      <SeccionesDelPeriodo p={p} pi={pi} />
    </li>
  );
}

/** Un PI con sus dos gráficos y la lista de sus periodos, en el orden de la respuesta (porcentaje descendente, FR-003). */
function BloqueDelPi({ indicador }: { indicador: IndicadorDeLaEvolucion }) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-pi`} className="mb-8 border-t border-linea pt-5">
      <h2 id={`${id}-pi`} className="font-titulo text-seccion font-semibold text-tinta">
        {`PI ${indicador.pi} del SO ${indicador.so}`}
      </h2>
      <AreaDelPi periodos={indicador.periodos} />
      <BarrasDelPi periodos={indicador.periodos} />
      <ol aria-label={`Periodos del PI ${indicador.pi}, de mayor a menor porcentaje`}>
        {indicador.periodos.map((p) => (
          <FilaDelPeriodo key={p.periodo} p={p} pi={indicador.pi} />
        ))}
      </ol>
    </section>
  );
}

/**
 * Lo que P9 dibuja de una respuesta de la ruta 23 con cifras: la franja provisional una sola vez por pantalla (FR-011), la
 * leyenda del color del porcentaje una sola vez y un bloque por PI. Con `indicadores` vacío no dibuja nada.
 */
export function ResultadoDeLaEvolucion({ evolucion }: { evolucion: EvolucionCurso }) {
  const provisional = evolucion.indicadores.some((i) => i.periodos.some((p) => p.provisional));
  return (
    <>
      {provisional && <Franja />}
      <LeyendaDelRango />
      {evolucion.indicadores.map((i) => (
        <BloqueDelPi key={`${i.so}-${i.pi}`} indicador={i} />
      ))}
    </>
  );
}
