import { useState } from "react";
import { BarraDelLienzo, Franja } from "../componentes/Franja";
import { botonSecundario } from "../componentes/estilos";
import { PantallaDelTablero, type ContextoDelTablero } from "../componentes/tablero/PantallaDelTablero";
import { TableroPorRol } from "../componentes/tablero/TableroPorRol";
import type { MemoriaDelTablero } from "../servicios/memoria_tablero";
import { estadoInicial, transicion, type Estado } from "../servicios/segmentadores";
import { rotuloDeResumenDe, type VistaDelTablero } from "../servicios/rotulos";
import type { RespuestaTablero } from "../servicios/tablero";

// P8 «Resumen del curso» (spec 009 y spec 011, y desde la spec 026 el tablero por rol, T795). Lee la ruta 28 una sola vez y filtra y suma en el
// navegador. Qué piezas dibuja según la cuenta (profesor, curso con varios profesores o con uno, carrera con o sin curso) lo decide el modelo de
// src/servicios/piezas_del_tablero.ts, y la disposición vive en src/componentes/tablero/TableroPorRol.tsx. El diseño está en
// design-system/abet-ulima/pages/tableros.md. La franja de cifras provisionales y la entrada a P12 «R-18 del curso» (spec 022, US-279) van sobre el lienzo.

interface Props {
  /** El periodo elegido en la cabecera: nace elegido en «AÑO, CICLO» (US-185). */
  periodo?: string;
  /** El curso que trae el enlace de P7: nace elegido en «CURSO». */
  asignaturaInicial?: string;
  /** Spec 022, US-279. Abre P12 del curso. Sin esta función, P8 no ofrece la entrada. */
  alVerR18?: (asignatura: string) => void;
  /** Spec 026, AD-440. El tablero que ve la cuenta. Sin él, el de la coordinación de la carrera, que es el de siempre. */
  vista?: VistaDelTablero;
}

export function TableroDeResumen({
  datos,
  periodo,
  asignaturaInicial,
  alVerR18,
  contexto,
  vista = "CARRERA",
}: Props & { datos: RespuestaTablero; contexto?: ContextoDelTablero }) {
  const [inicial] = useState<Estado>(() => {
    const repuesto = contexto?.repuesto;
    if (repuesto !== undefined) {
      // Lo que quedó elegido vuelve, y si la cabecera cambió de periodo mientras P8 no estaba, P8 repone el de la cabecera.
      return repuesto.periodoDeCabecera === periodo ? repuesto.estado : transicion(repuesto.estado, { tipo: "cabecera", periodo });
    }
    return estadoInicial({ periodo: periodo === undefined ? [] : [periodo], curso: asignaturaInicial === undefined ? [] : [asignaturaInicial] });
  });
  return (
    <TableroPorRol
      vista={vista}
      pantalla="P8"
      datos={datos}
      nombreDelLienzo="Tablero de Resumen Curso"
      estadoInicial={inicial}
      alCambiar={(estado) => contexto?.guardar(estado, periodo)}
      titular={contexto?.titular}
      periodoDeCabecera={periodo}
      barra={(enVista) => {
        // La entrada abre P12 con el periodo de la cabecera, así que solo existe cuando el único periodo a la vista es ese (revisión de la 022).
        // P12 es de la coordinación: el profesor no la tiene.
        const asignaturas = new Set(enVista.map((r) => r.seccion.asignatura));
        const periodos = new Set(enVista.map((r) => r.seccion.periodo));
        const unicoPeriodo = periodos.size === 1 ? [...periodos][0] : undefined;
        const r18 = vista !== "PROFESOR" && asignaturas.size === 1 && unicoPeriodo !== undefined && unicoPeriodo === periodo ? [...asignaturas][0] : null;
        return (
          <BarraDelLienzo reserva="franja-y-r18">
            {enVista.some((r) => r.fila.provisional) && <Franja />}
            {r18 !== null && alVerR18 !== undefined && (
              <div className="my-3">
                <button type="button" className={botonSecundario} onClick={() => alVerR18(r18)}>
                  Ver el R-18 del curso
                </button>
              </div>
            )}
          </BarraDelLienzo>
        );
      }}
    />
  );
}

/** P8. La ruta 28 una sola vez, y el tablero por rol con sus mosaicos. */
export function ResumenCurso({ periodo, asignaturaInicial, alVerR18, memoria, vista = "CARRERA" }: Props & { memoria?: MemoriaDelTablero }) {
  return (
    <PantallaDelTablero
      titulo={rotuloDeResumenDe(vista)}
      tituloConCurso={rotuloDeResumenDe(vista, true)}
      espera="Cargando el tablero del curso…"
      pantalla="resumen"
      vista={vista}
      memoria={memoria}
      asignaturaInicial={asignaturaInicial}
    >
      {(datos, contexto) => <TableroDeResumen datos={datos} periodo={periodo} asignaturaInicial={contexto.asignaturaInicial} alVerR18={alVerR18} contexto={contexto} vista={vista} />}
    </PantallaDelTablero>
  );
}
