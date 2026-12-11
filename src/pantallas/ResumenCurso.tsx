import { useEffect, useMemo, useRef, useState } from "react";
import { BarraDelLienzo, Franja } from "../componentes/Franja";
import { botonSecundario } from "../componentes/estilos";
import { PantallaDelTablero, type ContextoDelTablero } from "../componentes/tablero/PantallaDelTablero";
import { BarraAlCien, GraficoCircular, GraficoDeColumnas } from "../componentes/tablero/Graficos";
import { Caja, Lienzo } from "../componentes/tablero/Lienzo";
import { SegmentadorDeLista, SegmentadorDeMosaicos, SegmentadorJerarquico } from "../componentes/tablero/Segmentadores";
import { TablaDelTablero, type Celda } from "../componentes/tablero/TablaDelTablero";
import { SinDatos, Tarjeta, Visual } from "../componentes/tablero/Visual";
import { useSegmentadores } from "../componentes/tablero/useSegmentadores";
import type { MemoriaDelTablero } from "../servicios/memoria_tablero";
import { estadoInicial, registrosDe, transicion } from "../servicios/segmentadores";
import { ROTULO_RESUMEN } from "../servicios/rotulos";
import {
  aprobadosYDesaprobados,
  textoPorcentajeCentesimas,
  textoPorcentajeDecimas,
  textoPromedio,
  type RespuestaTablero,
} from "../servicios/tablero";
import { columnasPorProfesorYPi, contarSecciones, leyendaDeCompetencias, tablaDeSecciones, type EntradaDeLeyenda } from "../servicios/tablero_vistas";

// P8 «Resumen del curso» (spec 011, enmienda del 2026-12-09, US-180, US-181, US-184 y US-185). Replica la página «Resumen Curso» del
// tablero de Stefanny en Power BI: lee la ruta 28 una sola vez y filtra y suma en el navegador. Las medidas están en
// src/servicios/tablero.ts, el estado de los segmentadores en src/servicios/segmentadores.ts y el diseño en
// design-system/abet-ulima/pages/tableros.md. La franja de cifras provisionales y la entrada a P12 «R-18 del curso» (spec 022, US-279) van sobre el lienzo.

interface Props {
  /** El periodo elegido en la cabecera: nace elegido en «AÑO, CICLO» (US-185). */
  periodo?: string;
  /** El curso que trae el enlace de P7: nace elegido en «CURSO». */
  asignaturaInicial?: string;
  /** Spec 022, US-279. Abre P12 del curso. Sin esta función, P8 no ofrece la entrada. */
  alVerR18?: (asignatura: string) => void;
}

const POS = {
  anioCiclo: { x: 24, y: 41, w: 446, h: 109 },
  // En el .pbix mide 108 y se mete 27 px en la caja del PI; aquí termina donde empieza esa caja, para que una lista de varios cursos
  // no tape el título «PI».
  curso: { x: 24, y: 160, w: 426, h: 81 },
  // En el .pbix el PI mide 77 y PROFESOR empieza en 346 y mide 387. Enmienda del 2026-12-10: con 77 los 6 PI de un curso quedaban
  // cortados, así que el PI crece a 180 (3 filas desde el lienzo más angosto) y PROFESOR cede ese alto y termina en 733, como antes.
  pi: { x: 24, y: 241, w: 426, h: 180 },
  profesor: { x: 24, y: 449, w: 426, h: 284 },
  seccion: { x: 24, y: 755, w: 426, h: 164 },
  nivel: { x: 24, y: 942, w: 207, h: 101 },
  competencia: { x: 241, y: 942, w: 193, h: 101 },
  columnas: { x: 460, y: 27, w: 1460, h: 481 },
  profesores: { x: 460, y: 507, w: 233, h: 142 },
  promedio: { x: 460, y: 649, w: 233, h: 144 },
  torta: { x: 693, y: 507, w: 694, h: 573 },
  tabla: { x: 1387, y: 507, w: 533, h: 370 },
  barra: { x: 1387, y: 877, w: 533, h: 203 },
} as const;

export function TableroDeResumen({ datos, periodo, asignaturaInicial, alVerR18, contexto }: Props & { datos: RespuestaTablero; contexto?: ContextoDelTablero }) {
  const registros = useMemo(() => registrosDe(datos), [datos]);
  const [inicial] = useState(() => {
    const repuesto = contexto?.repuesto;
    if (repuesto !== undefined) {
      // Lo que quedó elegido vuelve, y si la cabecera cambió de periodo mientras P8 no estaba, P8 repone el de la cabecera.
      return repuesto.periodoDeCabecera === periodo ? repuesto.estado : transicion(repuesto.estado, { tipo: "cabecera", periodo });
    }
    return estadoInicial({ periodo: periodo === undefined ? [] : [periodo], curso: asignaturaInicial === undefined ? [] : [asignaturaInicial] });
  });
  const s = useSegmentadores(registros, inicial, (estado) => contexto?.guardar(estado, periodo));
  const { enVista } = s;
  // Al cambiar el periodo de la cabecera, P8 repone su segmentador de periodo sin pedir otra vez la ruta 28.
  const periodoPrevio = useRef(periodo);
  const { reponerPeriodo } = s;
  useEffect(() => {
    if (periodoPrevio.current === periodo) return;
    periodoPrevio.current = periodo;
    reponerPeriodo(periodo);
  }, [periodo, reponerPeriodo]);
  const vacio = enVista.length === 0;

  const tabla = useMemo(() => tablaDeSecciones(enVista, s.unCurso, "profesor"), [enVista, s.unCurso]);
  const columnas = useMemo(() => columnasPorProfesorYPi(enVista, s.estado.elegidos.profesor), [enVista, s.estado.elegidos.profesor]);
  const conteo = useMemo(() => contarSecciones(enVista), [enVista]);
  const alumnos = useMemo(() => aprobadosYDesaprobados(enVista.map((r) => r.fila)), [enVista]);
  // Enmienda del 2026-12-10. La leyenda de debajo del lienzo nombra las competencias que ofrece el segmentador «Competencia» ahora.
  const leyenda = leyendaDeCompetencias(registros, s.opcionesDe("competencia").map((o) => o.clave));

  const asignaturas = new Set(enVista.map((r) => r.seccion.asignatura));
  const periodos = new Set(enVista.map((r) => r.seccion.periodo));
  // La entrada abre P12 con el periodo de la cabecera, así que solo existe cuando el único periodo a la vista es ese (revisión de la 022).
  const unicoPeriodo = periodos.size === 1 ? [...periodos][0] : undefined;
  const r18 = asignaturas.size === 1 && unicoPeriodo !== undefined && unicoPeriodo === periodo ? { asignatura: [...asignaturas][0] } : null;
  const provisional = enVista.some((r) => r.fila.provisional);

  const celdaDeMeta = (porcentaje: number | null, enMeta: boolean | null): Celda => {
    if (porcentaje === null) return { texto: textoPorcentajeDecimas(null) };
    if (enMeta === null) return { texto: textoPorcentajeDecimas(porcentaje), nota: "Sin meta definida" };
    return { texto: textoPorcentajeDecimas(porcentaje), tono: enMeta ? "en-meta" : "bajo-meta" };
  };
  const rebanada = (nombre: string, n: number, porcentaje: number | null) => ({
    nombre,
    valor: n,
    rotulo: `${n} (${textoPorcentajeCentesimas(porcentaje)})`,
  });

  return (
    <>
      <BarraDelLienzo reserva="franja-y-r18">
        {provisional && <Franja />}
        {r18 !== null && alVerR18 !== undefined && (
          <div className="my-3">
            <button type="button" className={botonSecundario} onClick={() => alVerR18(r18.asignatura)}>
              Ver el R-18 del curso
            </button>
          </div>
        )}
      </BarraDelLienzo>
      <Lienzo nombre="Tablero de Resumen Curso">
        <Caja pos={POS.anioCiclo} tipo="segmentador">
          <SegmentadorJerarquico titulo="AÑO, CICLO" opciones={s.opcionesDe("periodo")} alMarcar={s.marcarPeriodos} />
        </Caja>
        <Caja pos={POS.curso} tipo="segmentador">
          <SegmentadorDeLista titulo="CURSO" opciones={s.opcionesDe("curso")} alElegir={s.elegir("curso")} />
        </Caja>
        <Caja pos={POS.pi} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="PI" opciones={s.opcionesDe("pi")} alElegir={s.elegir("pi")} anchoMinimo={48} />
        </Caja>
        <Caja pos={POS.profesor} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="PROFESOR" opciones={s.opcionesDe("profesor")} alElegir={s.elegir("profesor")} columnas={3} />
        </Caja>
        <Caja pos={POS.seccion} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="SECCIÓN" opciones={s.opcionesDe("seccion")} alElegir={s.elegir("seccion")} columnas={3} />
        </Caja>
        <Caja pos={POS.nivel} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="Nivel" opciones={s.opcionesDe("nivel")} alElegir={s.elegir("nivel")} />
        </Caja>
        <Caja pos={POS.competencia} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="Competencia" opciones={s.opcionesDe("competencia")} alElegir={s.elegir("competencia")} />
        </Caja>

        <Caja pos={POS.columnas} tipo="grafico">
          <Visual titulo="Promedio de CALIFICACIÓN" subtitulo="por PROFESOR y PI" tipo="columnas">
            {(id) =>
              vacio ? (
                <SinDatos />
              ) : (
                <GraficoDeColumnas
                  idTitulo={id}
                  nombre="Promedio de CALIFICACIÓN por PROFESOR y PI"
                  unidad="Profesor"
                  series={columnas.pis}
                  categorias={columnas.categorias.map((c) => ({ nombre: c.profesor, valores: columnas.pis.map((pi) => c.valores[pi]) }))}
                />
              )
            }
          </Visual>
        </Caja>
        <Caja pos={POS.profesores} tipo="grafico">
          <Tarjeta rotulo="% Profesores Aprobados" cifra={textoPorcentajeCentesimas(conteo.porcentajeAprobadas)} />
        </Caja>
        <Caja pos={POS.promedio} tipo="grafico">
          <Tarjeta rotulo="Promedio Nota" cifra={textoPromedio(tabla.total.promedio)} />
        </Caja>
        <Caja pos={POS.torta} tipo="grafico">
          <Visual titulo="Secciones Aprobadas y Secciones No Aprobadas" tipo="torta">
            {(id) => (
              <GraficoCircular
                idTitulo={id}
                nombre="Secciones Aprobadas y Secciones No Aprobadas"
                unidad="Resultado"
                rebanadas={[
                  rebanada("Secciones Aprobadas", conteo.aprobadas, conteo.porcentajeAprobadas),
                  rebanada("Secciones No Aprobadas", conteo.noAprobadas, conteo.porcentajeNoAprobadas),
                ]}
              />
            )}
          </Visual>
        </Caja>
        <Caja pos={POS.tabla} tipo="grafico">
          <Visual titulo="Secciones" tipo="tabla" tituloOculto>
            {() =>
              vacio ? (
                <SinDatos />
              ) : (
                <TablaDelTablero
                  nombre="Secciones"
                  columnas={[{ titulo: "SECCIÓN" }, { titulo: "PROFESOR", ordenada: true }, { titulo: "Promedio Nota", derecha: true }, { titulo: "% Alumnos 3-4", derecha: true }]}
                  filas={tabla.filas.map((f) => ({
                    clave: f.clave,
                    celdas: [{ texto: f.etiqueta }, { texto: f.profesores }, { texto: textoPromedio(f.promedio) }, celdaDeMeta(f.porcentaje, f.enMeta)],
                  }))}
                  total={[{ texto: "Total" }, { texto: "" }, { texto: textoPromedio(tabla.total.promedio) }, { texto: textoPorcentajeDecimas(tabla.total.porcentaje) }]}
                />
              )
            }
          </Visual>
        </Caja>
        <Caja pos={POS.barra} tipo="grafico">
          <Visual titulo="Alumnos Aprobados y Alumnos Desaprobados" tipo="barra">
            {(id) => (
              <BarraAlCien
                idTitulo={id}
                nombre="Alumnos Aprobados y Alumnos Desaprobados"
                unidad="Total"
                nombreA="Alumnos Aprobados"
                nombreB="Alumnos Desaprobados"
                filas={[{ a: alumnos.aprobados, b: alumnos.desaprobados }]}
              />
            )}
          </Visual>
        </Caja>
      </Lienzo>
      {leyenda !== null && leyenda.length > 0 && <LeyendaDeCompetencias entradas={leyenda} />}
    </>
  );
}

/**
 * Enmienda del 2026-12-10 de la spec 011. Fuera del lienzo, que sigue idéntico al .pbix, una lista de definiciones dice el nombre de
 * cada competencia del segmentador «Competencia» (G4, E1…) y el Student Outcome (SO) al que corresponde.
 */
function LeyendaDeCompetencias({ entradas }: { entradas: EntradaDeLeyenda[] }) {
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

/** P8. La ruta 28 una sola vez, y el tablero con sus segmentadores. */
export function ResumenCurso({ periodo, asignaturaInicial, alVerR18, memoria }: Props & { memoria?: MemoriaDelTablero }) {
  return (
    <PantallaDelTablero titulo={ROTULO_RESUMEN} espera="Cargando el tablero del curso…" pantalla="resumen" memoria={memoria} asignaturaInicial={asignaturaInicial}>
      {(datos, contexto) => <TableroDeResumen datos={datos} periodo={periodo} asignaturaInicial={contexto.asignaturaInicial} alVerR18={alVerR18} contexto={contexto} />}
    </PantallaDelTablero>
  );
}
