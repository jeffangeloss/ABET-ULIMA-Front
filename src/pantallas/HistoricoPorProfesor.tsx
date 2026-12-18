import { BarraDelLienzo, Franja } from "../componentes/Franja";
import { PantallaDelTablero } from "../componentes/tablero/PantallaDelTablero";
import { TableroPorRol } from "../componentes/tablero/TableroPorRol";
import { rotuloDeHistoricoDe, type VistaDelTablero } from "../servicios/rotulos";
import type { MemoriaDelTablero } from "../servicios/memoria_tablero";
import { estadoInicial, type Estado } from "../servicios/segmentadores";
import type { RespuestaTablero } from "../servicios/tablero";

// P9 «Histórico por profesor» (spec 011, enmienda del 2026-12-09, y desde la spec 026 el tablero por rol, T796): la línea única del profesor y
// del curso con un solo profesor, los gráficos pequeños del curso con varios y los de la carrera por curso. Lo que dibuja lo decide el modelo de
// src/servicios/piezas_del_tablero.ts. Lee la ruta 28 una sola vez.

/** El tablero de P9 con sus datos. `estadoInicial` trae lo elegido de antemano (el curso de P7). */
export function TableroHistorico({
  datos,
  estadoInicial: inicial,
  alCambiar,
  titular,
  vista = "CARRERA",
}: {
  datos: RespuestaTablero;
  estadoInicial: Estado;
  alCambiar?: (estado: Estado) => void;
  titular?: (titulo: string) => void;
  vista?: VistaDelTablero;
}) {
  return (
    <TableroPorRol
      vista={vista}
      pantalla="P9"
      datos={datos}
      nombreDelLienzo="Tablero de Histórico por Profesor"
      estadoInicial={inicial}
      alCambiar={alCambiar}
      titular={titular}
      barra={(enVista) => <BarraDelLienzo reserva="franja">{enVista.some((r) => r.fila.provisional) && <Franja />}</BarraDelLienzo>}
    />
  );
}

/** P9. Con el curso de P7 (`#/historico?asignatura=5643`) nace con ese curso elegido y sin ningún periodo elegido. */
export function HistoricoPorProfesor({
  asignaturaInicial,
  memoria,
  vista = "CARRERA",
}: {
  asignaturaInicial?: string;
  memoria?: MemoriaDelTablero;
  vista?: VistaDelTablero;
}) {
  return (
    <PantallaDelTablero
      titulo={rotuloDeHistoricoDe(vista)}
      tituloConCurso={rotuloDeHistoricoDe(vista, true)}
      espera="Cargando el histórico por profesor…"
      pantalla="historico"
      vista={vista}
      memoria={memoria}
      asignaturaInicial={asignaturaInicial}
    >
      {(datos, contexto) => (
        <TableroHistorico
          datos={datos}
          estadoInicial={contexto.repuesto?.estado ?? estadoInicial({ curso: contexto.asignaturaInicial === undefined ? [] : [contexto.asignaturaInicial] })}
          alCambiar={(estado) => contexto.guardar(estado)}
          titular={contexto.titular}
          vista={vista}
        />
      )}
    </PantallaDelTablero>
  );
}
