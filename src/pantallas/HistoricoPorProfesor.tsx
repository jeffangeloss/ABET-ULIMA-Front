import { useMemo } from "react";
import { BarraDelLienzo, Franja } from "../componentes/Franja";
import { PantallaDelTablero } from "../componentes/tablero/PantallaDelTablero";
import { GraficoDeLineas } from "../componentes/tablero/Graficos";
import { Caja, Lienzo } from "../componentes/tablero/Lienzo";
import { SegmentadorDeMosaicos, SegmentadorDeTexto, SegmentadorJerarquico } from "../componentes/tablero/Segmentadores";
import { SinDatos, Visual } from "../componentes/tablero/Visual";
import { useSegmentadores } from "../componentes/tablero/useSegmentadores";
import { ROTULO_HISTORICO } from "../servicios/rotulos";
import type { MemoriaDelTablero } from "../servicios/memoria_tablero";
import { estadoInicial, registrosDe, type Estado } from "../servicios/segmentadores";
import { textoPromedio, type RespuestaTablero } from "../servicios/tablero";
import { ordenarPeriodos, porPeriodo } from "../servicios/tablero_vistas";

// P9 «Histórico por profesor» (spec 011, enmienda del 2026-12-09, US-182, US-184, US-185 y US-186). Replica la página «Histórico por
// Profesor» del tablero: seis segmentadores y dos gráficos por periodo, sin tabla. Lee la ruta 28 una sola vez.

const POS = {
  // En el .pbix mide 130 y se mete 10 px en la caja del curso; aquí termina donde empieza esa caja, para que varios años abiertos no
  // tapen el título «CURSO».
  anioCiclo: { x: 8, y: 41, w: 515, h: 120 },
  curso: { x: 16, y: 161, w: 499, h: 80 },
  // Enmienda del 2026-12-11 (como P8 el 2026-12-10): en el .pbix el PI mide 76 y PROFESOR empieza en 343 y mide 455. Con 76 no caben
  // dos filas de mosaicos de 24 px y se cortaba la segunda; PROFESOR cede ese alto y sigue terminando en 798.
  pi: { x: 16, y: 251, w: 499, h: 180 },
  profesor: { x: 16, y: 447, w: 499, h: 351 },
  competencia: { x: 16, y: 813, w: 499, h: 141 },
  nivel: { x: 32, y: 966, w: 250, h: 74 },
  area: { x: 531, y: 40, w: 1390, h: 672 },
  lineas: { x: 531, y: 712, w: 1390, h: 342 },
} as const;

const NOMBRE_DEL_AREA = "Promedio de CALIFICACIÓN por Periodo";
const NOMBRE_DE_LINEAS = "Alumnos Aprobados y Alumnos Desaprobados por Periodo";

/** El tablero de P9 con sus datos. `estadoInicial` trae lo elegido de antemano (el curso de P7). */
export function TableroHistorico({
  datos,
  estadoInicial: inicial,
  alCambiar,
}: {
  datos: RespuestaTablero;
  estadoInicial: Estado;
  alCambiar?: (estado: Estado) => void;
}) {
  const registros = useMemo(() => registrosDe(datos), [datos]);
  const s = useSegmentadores(registros, inicial, alCambiar);
  const { enVista } = s;
  const periodos = useMemo(() => porPeriodo(enVista), [enVista]);
  const porPromedio = useMemo(() => ordenarPeriodos(periodos, (p) => p.promedio), [periodos]);
  const porAprobados = useMemo(() => ordenarPeriodos(periodos, (p) => p.aprobados), [periodos]);
  const decimal = (c: number | null) => (c === null ? null : c / 100);

  const provisional = enVista.some((r) => r.fila.provisional);

  return (
    <>
      <BarraDelLienzo reserva="franja">{provisional && <Franja />}</BarraDelLienzo>
      <Lienzo nombre="Tablero de Histórico por Profesor">
        <Caja pos={POS.anioCiclo} tipo="segmentador">
          <SegmentadorJerarquico titulo="AÑO, CICLO" opciones={s.opcionesDe("periodo")} alMarcar={s.marcarPeriodos} />
        </Caja>
        <Caja pos={POS.curso} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="CURSO" opciones={s.opcionesDe("curso")} alElegir={s.elegir("curso")} />
        </Caja>
        <Caja pos={POS.pi} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="PI" opciones={s.opcionesDe("pi")} alElegir={s.elegir("pi")} />
        </Caja>
        <Caja pos={POS.profesor} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="PROFESOR" opciones={s.opcionesDe("profesor")} alElegir={s.elegir("profesor")} columnas={3} />
        </Caja>
        <Caja pos={POS.competencia} tipo="segmentador">
          <SegmentadorDeTexto titulo="Competencia" ayuda="Escriba la competencia" aplicado={s.estado.texto} filas={enVista.length} alAplicar={s.aplicarTexto} />
        </Caja>
        <Caja pos={POS.nivel} tipo="segmentador">
          <SegmentadorDeMosaicos titulo="Nivel" opciones={s.opcionesDe("nivel")} alElegir={s.elegir("nivel")} />
        </Caja>

        <Caja pos={POS.area} tipo="grafico">
          <Visual titulo="Promedio de CALIFICACIÓN" subtitulo="por Periodo" tipo="area">
            {(id) =>
              periodos.length === 0 ? (
                <SinDatos />
              ) : (
                <GraficoDeLineas
                  idTitulo={id}
                  nombre={NOMBRE_DEL_AREA}
                  unidad="Periodo"
                  conLeyenda={false}
                  categorias={porPromedio.map((p) => p.periodo)}
                  series={[{ nombre: "Promedio de CALIFICACIÓN", area: true, valores: porPromedio.map((p) => decimal(p.promedio)) }]}
                  formatoDeValor={(v) => textoPromedio(Math.round(v * 100))}
                />
              )
            }
          </Visual>
        </Caja>
        <Caja pos={POS.lineas} tipo="grafico">
          <Visual titulo="Alumnos Aprobados y Alumnos Desaprobados" subtitulo="por Periodo" tipo="lineas">
            {(id) =>
              periodos.length === 0 ? (
                <SinDatos />
              ) : (
                <GraficoDeLineas
                  idTitulo={id}
                  nombre={NOMBRE_DE_LINEAS}
                  unidad="Periodo"
                  conLeyenda
                  categorias={porAprobados.map((p) => p.periodo)}
                  series={[
                    { nombre: "Alumnos Aprobados", valores: porAprobados.map((p) => p.aprobados) },
                    { nombre: "Alumnos Desaprobados", valores: porAprobados.map((p) => p.desaprobados) },
                  ]}
                  formatoDeValor={String}
                />
              )
            }
          </Visual>
        </Caja>
      </Lienzo>
    </>
  );
}

/** P9. Con el curso de P7 (`#/historico?asignatura=5643`) nace con ese curso elegido y sin ningún periodo elegido. */
export function HistoricoPorProfesor({ asignaturaInicial, memoria }: { asignaturaInicial?: string; memoria?: MemoriaDelTablero }) {
  return (
    <PantallaDelTablero titulo={ROTULO_HISTORICO} espera="Cargando el histórico por profesor…" pantalla="historico" memoria={memoria} asignaturaInicial={asignaturaInicial}>
      {(datos, contexto) => (
        <TableroHistorico
          datos={datos}
          estadoInicial={contexto.repuesto?.estado ?? estadoInicial({ curso: contexto.asignaturaInicial === undefined ? [] : [contexto.asignaturaInicial] })}
          alCambiar={(estado) => contexto.guardar(estado)}
        />
      )}
    </PantallaDelTablero>
  );
}
