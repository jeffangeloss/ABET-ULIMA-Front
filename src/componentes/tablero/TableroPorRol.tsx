// Spec 026, T795 a T798 (FR-314 y AD-448). El tablero por rol de P8, P9 y P10: lee el estado de los segmentadores, pide el modelo de la pantalla
// a `armarPantalla` y lo dibuja. El título, la línea de contexto, la leyenda del estado, el vacío, el riel y las piezas salen del modelo; este
// componente decide solo la disposición (pages/tableros.md, «Cambio del 2026-12-17»): el riel a la izquierda, la tarjeta de la meta en 5
// columnas y la primera pieza en 7, y todo a 12 columnas bajo 900 px del contenedor.
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { armarPantalla, descripcionesDePi, type PantallaDelModelo } from "../../servicios/piezas_del_tablero";
import type { VistaDelTablero } from "../../servicios/rotulos";
import { registrosDe, type Estado, type Registro } from "../../servicios/segmentadores";
import type { RespuestaTablero } from "../../servicios/tablero";
import { leyendaDeCompetencias } from "../../servicios/tablero_vistas";
import { LeyendaDeCompetencias } from "./LeyendaDeCompetencias";
import { PiezaDelModelo } from "./PiezasDelModelo";
import { LeyendaDelEstado } from "./piezas/EstadoDeLaMeta";
import { Riel } from "./Riel";
import { useSegmentadores } from "./useSegmentadores";
import { useTamano } from "./useTamano";

/** Bajo este ancho de contenedor el riel se pliega detrás de su botón. */
export const ANCHO_PARA_PLEGAR = 768;

interface Props {
  vista: VistaDelTablero;
  pantalla: PantallaDelModelo;
  datos: RespuestaTablero;
  /** El nombre del lienzo para el lector de pantalla. */
  nombreDelLienzo: string;
  estadoInicial: Estado;
  alCambiar?: (estado: Estado) => void;
  /** El título de la pantalla, que cambia con las filas filtradas (AD-453). Lo recibe la envoltura. */
  titular?: (titulo: string) => void;
  /** El periodo de la cabecera (P8): al cambiar, el mosaico de periodo lo repone sin pedir otra vez la ruta 28. */
  periodoDeCabecera?: string;
  /** Lo que va sobre el lienzo, como la franja provisional y la entrada al R-18, con las filas a la vista. */
  barra?: (enVista: readonly Registro[]) => ReactNode;
}

const TEXTO_DE_VACIO = "rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium text-tinta";

export function TableroPorRol({ vista, pantalla, datos, nombreDelLienzo, estadoInicial, alCambiar, titular, periodoDeCabecera, barra }: Props) {
  const registros = useMemo(() => registrosDe(datos), [datos]);
  const s = useSegmentadores(registros, estadoInicial, alCambiar);
  const { enVista, estado, reponerPeriodo, limpiar } = s;
  const { ref, ancho } = useTamano({ ancho: 1180, alto: 0 });

  const periodoPrevio = useRef(periodoDeCabecera);
  useEffect(() => {
    if (periodoPrevio.current === periodoDeCabecera) return;
    periodoPrevio.current = periodoDeCabecera;
    reponerPeriodo(periodoDeCabecera);
  }, [periodoDeCabecera, reponerPeriodo]);

  // Sin un curso elegido, la carrera no ofrece profesor ni sección, y lo que quedara elegido de un curso anterior no se queda filtrando a ciegas.
  const hayCurso = estado.elegidos.curso.length === 1;
  const quedaDeUnCurso = estado.elegidos.profesor.length > 0 || estado.elegidos.seccion.length > 0;
  // US-399. La coordinación del curso sí los ofrece sin curso elegido, así que ahí solo se limpian al quitar el curso.
  const habiaCurso = useRef(hayCurso);
  useEffect(() => {
    const seQuitoElCurso = habiaCurso.current && !hayCurso;
    habiaCurso.current = hayCurso;
    const sobran = vista === "CARRERA" ? !hayCurso : vista === "CURSO" && seQuitoElCurso;
    if (sobran && quedaDeUnCurso) limpiar(["profesor", "seccion"]);
  }, [vista, hayCurso, quedaDeUnCurso, limpiar]);

  const modelo = useMemo(() => armarPantalla({ vista, pantalla, respuesta: datos, estado, enVista }), [vista, pantalla, datos, estado, enVista]);
  const descripciones = useMemo(() => descripcionesDePi(datos), [datos]);
  useLayoutEffect(() => {
    titular?.(modelo.titulo);
  }, [titular, modelo.titulo]);

  // J-209. La leyenda nombra las competencias que ofrece el mosaico «Competencia» ahora, y solo existe donde el modelo lo dice.
  const entradasDeLeyenda = modelo.leyendaDeCompetencias ? leyendaDeCompetencias(registros, s.opcionesDe("competencia").map((o) => o.clave), datos.indicadores) : null;

  if (datos.filas.length === 0) {
    return <p className={TEXTO_DE_VACIO}>{modelo.vacio}</p>;
  }

  const conTarjeta = modelo.piezas.length > 1 && modelo.piezas[0].tipo === "meta";
  const claseDe = (i: number): string => `col-span-12 min-w-0 ${conTarjeta && i === 0 ? "@min-[900px]:col-span-5" : ""} ${conTarjeta && i === 1 ? "@min-[900px]:col-span-7" : ""}`;
  return (
    <>
      {barra?.(enVista)}
      <div ref={ref} data-componente="lienzo" className="tablero-contenedor rounded-sm">
        <div role="group" aria-label={nombreDelLienzo} className="flex flex-col gap-3 bg-tablero-fondo p-3 text-tablero-tinta">
          {modelo.contexto !== null || modelo.leyenda !== null ? (
            <div className="flex flex-col gap-2">
              {modelo.contexto !== null && (
                <p data-componente="linea-de-contexto" className="m-0 text-[14px] leading-[1.4]">
                  {modelo.contexto}
                </p>
              )}
              {modelo.leyenda !== null && <LeyendaDelEstado enMeta={modelo.leyenda.enMeta} bajoMeta={modelo.leyenda.bajoMeta} conPuntos={modelo.leyenda.forma === "puntos"} />}
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-3 @min-[1180px]:grid-cols-[260px_minmax(0,1fr)]">
            <Riel mosaicos={modelo.mosaicos} s={s} descripcionesDePi={descripciones} plegable={ancho < ANCHO_PARA_PLEGAR} />
            <div className="@container min-w-0">
              {modelo.vacio !== null ? (
                <p className={TEXTO_DE_VACIO}>{modelo.vacio}</p>
              ) : (
                <div className="grid grid-cols-12 gap-3">
                  {modelo.piezas.map((p, i) => (
                    <div key={p.id} className={claseDe(i)}>
                      <PiezaDelModelo pieza={p} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {entradasDeLeyenda !== null && entradasDeLeyenda.length > 0 && <LeyendaDeCompetencias entradas={entradasDeLeyenda} />}
    </>
  );
}
