import { BarraDelLienzo, Franja } from "../componentes/Franja";
import { Titulo } from "../componentes/Titulo";
import { PantallaDelTablero } from "../componentes/tablero/PantallaDelTablero";
import { TableroPorRol } from "../componentes/tablero/TableroPorRol";
import { FRASE_COMPETENCIAS_DE_LA_CARRERA, ROTULO_COMPETENCIAS_EN_EL_PLAN, type VistaDelTablero } from "../servicios/rotulos";
import type { MemoriaDelTablero } from "../servicios/memoria_tablero";
import { estadoInicial, type Estado } from "../servicios/segmentadores";
import type { RespuestaTablero } from "../servicios/tablero";

// P10 «Competencias por nivel del curso en el plan» (spec 011, enmienda del 2026-12-09, y spec 026, T797, AD-452). Es de la coordinación de la
// carrera, y trae una sola pieza de barras por nivel del curso en el plan y competencia, sin tabla. Lo que dibuja lo decide el modelo de
// src/servicios/piezas_del_tablero.ts.

export function TableroDeCompetencias({
  datos,
  estadoInicial: inicial,
  alCambiar,
  titular,
}: {
  datos: RespuestaTablero;
  estadoInicial?: Estado;
  alCambiar?: (estado: Estado) => void;
  titular?: (titulo: string) => void;
}) {
  return (
    <TableroPorRol
      vista="CARRERA"
      pantalla="P10"
      datos={datos}
      nombreDelLienzo="Tablero de Resumen Competencias - Nivel"
      estadoInicial={inicial ?? estadoInicial()}
      alCambiar={alCambiar}
      titular={titular}
      barra={(enVista) => <BarraDelLienzo reserva="franja">{enVista.some((r) => r.fila.provisional) && <Franja />}</BarraDelLienzo>}
    />
  );
}

/** P10. Solo de la coordinación de la carrera: el profesor y la coordinación del curso leen que es de la carrera, sin pedir nada (R26-028). */
export function CompetenciasPorNivel({ vista = "CARRERA", memoria }: { vista?: VistaDelTablero; memoria?: MemoriaDelTablero }) {
  if (vista !== "CARRERA") {
    return (
      <>
        <Titulo>{ROTULO_COMPETENCIAS_EN_EL_PLAN}</Titulo>
        <p className="rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium">{FRASE_COMPETENCIAS_DE_LA_CARRERA}</p>
      </>
    );
  }
  return (
    <PantallaDelTablero titulo={ROTULO_COMPETENCIAS_EN_EL_PLAN} espera="Cargando las competencias por nivel…" pantalla="competencias" memoria={memoria}>
      {(datos, contexto) => (
        <TableroDeCompetencias datos={datos} estadoInicial={contexto.repuesto?.estado} alCambiar={(estado) => contexto.guardar(estado)} titular={contexto.titular} />
      )}
    </PantallaDelTablero>
  );
}
