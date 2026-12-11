import { useMemo } from "react";
import { BarraDelLienzo, Franja } from "../componentes/Franja";
import { Titulo } from "../componentes/Titulo";
import { PantallaDelTablero } from "../componentes/tablero/PantallaDelTablero";
import { BarraAlCien, GraficoDeBarrasApiladas, GraficoDeLineas } from "../componentes/tablero/Graficos";
import { Caja, Lienzo } from "../componentes/tablero/Lienzo";
import { SegmentadorDeMosaicos } from "../componentes/tablero/Segmentadores";
import { TablaDelTablero } from "../componentes/tablero/TablaDelTablero";
import { SinDatos, Visual } from "../componentes/tablero/Visual";
import { useSegmentadores } from "../componentes/tablero/useSegmentadores";
import { ROTULO_COMPETENCIAS } from "../servicios/rotulos";
import type { MemoriaDelTablero } from "../servicios/memoria_tablero";
import { estadoInicial, registrosDe, type Estado } from "../servicios/segmentadores";
import { SIN_DATO, textoPorcentajeDecimas, textoPromedio, type RespuestaTablero } from "../servicios/tablero";
import { ordenarPeriodos, porPeriodo, tablaDeSecciones, tonosPorRango } from "../servicios/tablero_vistas";

// P10 «Competencias por nivel» (spec 011, enmienda del 2026-12-09, US-183 y US-184). Replica la página «Resumen Competencias - Nivel»
// del tablero: cinco segmentadores sin elegir, el área por periodo, las barras de secciones, la barra al 100 % de alumnos y la tabla
// de secciones coloreada por el rango de sus porcentajes. Es de la coordinación de la carrera, como siempre.

const POS = {
  periodo: { x: 31, y: 57, w: 334, h: 90 },
  so: { x: 31, y: 161, w: 334, h: 89 },
  // Enmienda del 2026-12-11 (como P8 el 2026-12-10): en el .pbix el PI mide 86, Nivel Asignatura empieza en 396 y Competencia en
  // 540. Con 86 no caben dos filas de mosaicos de 24 px; el PI crece a 180 y las dos cajas de abajo bajan 94 con su alto de siempre.
  pi: { x: 31, y: 274, w: 333, h: 180 },
  nivel: { x: 31, y: 490, w: 333, h: 116 },
  competencia: { x: 32, y: 634, w: 333, h: 313 },
  area: { x: 416, y: 57, w: 1447, h: 455 },
  barras: { x: 416, y: 512, w: 736, h: 329 },
  alCien: { x: 416, y: 841, w: 736, h: 173 },
  tabla: { x: 1152, y: 512, w: 712, h: 501 },
} as const;

/** Los alumnos aprobados de una celda: «Sin dato» cuando ninguna fila trae logrados, nunca 0. */
const textoDeAprobados = (n: number | null) => (n === null ? SIN_DATO : String(n));

export function TableroDeCompetencias({
  datos,
  estadoInicial: inicial,
  alCambiar,
}: {
  datos: RespuestaTablero;
  estadoInicial?: Estado;
  alCambiar?: (estado: Estado) => void;
}) {
  const registros = useMemo(() => registrosDe(datos), [datos]);
  const s = useSegmentadores(registros, inicial ?? estadoInicial(), alCambiar);
  const { enVista } = s;
  const periodos = useMemo(() => porPeriodo(enVista), [enVista]);
  const porPromedio = useMemo(() => ordenarPeriodos(periodos, (p) => p.promedio), [periodos]);
  const porAprobadas = useMemo(() => ordenarPeriodos(periodos, (p) => p.aprobadas), [periodos]);
  const porAprobados = useMemo(() => ordenarPeriodos(periodos, (p) => p.aprobados), [periodos]);
  const tabla = useMemo(() => tablaDeSecciones(enVista, s.unCurso, "porcentaje"), [enVista, s.unCurso]);
  const tonos = useMemo(() => tonosPorRango(tabla.filas.map((f) => f.porcentaje)), [tabla]);
  const vacio = enVista.length === 0;
  const provisional = enVista.some((r) => r.fila.provisional);

  return (
    <>
      <BarraDelLienzo reserva="franja">{provisional && <Franja />}</BarraDelLienzo>
      <Lienzo nombre="Tablero de Resumen Competencias - Nivel">
        <Caja pos={POS.periodo} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="Periodo" opciones={s.opcionesDe("periodo")} alElegir={s.elegir("periodo")} />
        </Caja>
        <Caja pos={POS.so} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="SO" opciones={s.opcionesDe("so")} alElegir={s.elegir("so")} />
        </Caja>
        <Caja pos={POS.pi} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="PI" opciones={s.opcionesDe("pi")} alElegir={s.elegir("pi")} />
        </Caja>
        <Caja pos={POS.nivel} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="Nivel Asignatura" opciones={s.opcionesDe("nivel")} alElegir={s.elegir("nivel")} columnas={3} />
        </Caja>
        <Caja pos={POS.competencia} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="Competencia" opciones={s.opcionesDe("competencia")} alElegir={s.elegir("competencia")} columnas={3} />
        </Caja>

        <Caja pos={POS.area} tipo="grafico">
          <Visual titulo="Promedio de CALIFICACIÓN" subtitulo="por Periodo" tipo="area">
            {(id) =>
              vacio ? (
                <SinDatos />
              ) : (
                <GraficoDeLineas
                  idTitulo={id}
                  nombre="Promedio de CALIFICACIÓN por Periodo"
                  unidad="Periodo"
                  conLeyenda={false}
                  categorias={porPromedio.map((p) => p.periodo)}
                  series={[{ nombre: "Promedio de CALIFICACIÓN", area: true, valores: porPromedio.map((p) => (p.promedio === null ? null : p.promedio / 100)) }]}
                  formatoDeValor={(v) => textoPromedio(Math.round(v * 100))}
                />
              )
            }
          </Visual>
        </Caja>
        <Caja pos={POS.barras} tipo="grafico">
          <Visual titulo="Secciones Aprobadas y Secciones No Aprobadas" subtitulo="por Periodo" tipo="barras">
            {(id) =>
              vacio ? (
                <SinDatos />
              ) : (
                <GraficoDeBarrasApiladas
                  idTitulo={id}
                  nombre="Secciones Aprobadas y Secciones No Aprobadas por Periodo"
                  unidad="Periodo"
                  nombreA="Secciones Aprobadas"
                  nombreB="Secciones No Aprobadas"
                  filas={porAprobadas.map((p) => ({ nombre: p.periodo, a: p.aprobadas, b: p.noAprobadas }))}
                />
              )
            }
          </Visual>
        </Caja>
        <Caja pos={POS.alCien} tipo="grafico">
          <Visual titulo="Alumnos Aprobados y Alumnos Desaprobados" subtitulo="por Periodo" tipo="alcien">
            {(id) =>
              vacio ? (
                <SinDatos />
              ) : (
                <BarraAlCien
                  idTitulo={id}
                  nombre="Alumnos Aprobados y Alumnos Desaprobados por Periodo"
                  conEje={false}
                  unidad="Periodo"
                  nombreA="Alumnos Aprobados"
                  nombreB="Alumnos Desaprobados"
                  filas={porAprobados.map((p) => ({ nombre: p.periodo, a: p.aprobados, b: p.desaprobados }))}
                />
              )
            }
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
                  columnas={[
                    { titulo: "SECCIÓN" },
                    { titulo: "PROFESOR" },
                    { titulo: "Alumnos Aprobados", derecha: true },
                    { titulo: "Promedio Nota", derecha: true },
                    { titulo: "% Alumnos 3-4", derecha: true, ordenada: true },
                  ]}
                  filas={tabla.filas.map((f, i) => ({
                    clave: f.clave,
                    celdas: [
                      { texto: f.etiqueta },
                      { texto: f.profesores },
                      { texto: textoDeAprobados(f.aprobados) },
                      { texto: textoPromedio(f.promedio) },
                      { texto: textoPorcentajeDecimas(f.porcentaje), tono: tonos[i] ?? undefined },
                    ],
                  }))}
                  total={[
                    { texto: "Total" },
                    { texto: "" },
                    { texto: textoDeAprobados(tabla.total.aprobados) },
                    { texto: textoPromedio(tabla.total.promedio) },
                    { texto: textoPorcentajeDecimas(tabla.total.porcentaje) },
                  ]}
                />
              )
            }
          </Visual>
        </Caja>
      </Lienzo>
    </>
  );
}

/** P10. Solo de la coordinación de la carrera: la del curso no la tiene y la pantalla lo dice sin pedir nada. */
export function CompetenciasPorNivel({ deCurso = false, memoria }: { deCurso?: boolean; memoria?: MemoriaDelTablero }) {
  if (deCurso) {
    return (
      <>
        <Titulo>{ROTULO_COMPETENCIAS}</Titulo>
        <p className="rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium">
          Las competencias son de la coordinación de la carrera.
        </p>
      </>
    );
  }
  return (
    <PantallaDelTablero titulo={ROTULO_COMPETENCIAS} espera="Cargando las competencias por nivel…" pantalla="competencias" memoria={memoria}>
      {(datos, contexto) => (
        <TableroDeCompetencias datos={datos} estadoInicial={contexto.repuesto?.estado} alCambiar={(estado) => contexto.guardar(estado)} />
      )}
    </PantallaDelTablero>
  );
}
