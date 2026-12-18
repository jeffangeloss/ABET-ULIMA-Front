// Spec 011, AD-242. El estado en memoria de los segmentadores de una pantalla del tablero y lo que se calcula de él: las filas
// visibles, si son de un solo curso y las opciones de cada segmentador. Nunca guarda nada en el navegador.
import { useEffect, useMemo, useState } from "react";
import {
  esUnCurso,
  opciones,
  transicion,
  visibles,
  type Estado,
  type Opcion,
  type Registro,
  type Segmentador,
} from "../../servicios/segmentadores";

/** `alCambiar` recibe el estado tras cada cambio, para que la pantalla lo anote en la memoria de App. */
export function useSegmentadores(registros: readonly Registro[], inicial: Estado, alCambiar?: (estado: Estado) => void) {
  const [estado, setEstado] = useState<Estado>(inicial);
  useEffect(() => {
    alCambiar?.(estado);
  }, [estado, alCambiar]);
  const enVista = useMemo(() => visibles(registros, estado), [registros, estado]);
  const unCurso = useMemo(() => esUnCurso(enVista), [enVista]);
  return {
    estado,
    enVista,
    unCurso,
    opcionesDe: (segmentador: Segmentador): Opcion[] => opciones(registros, estado, segmentador),
    elegir: (segmentador: Segmentador) => (valor: string, suma: boolean) =>
      setEstado((e) => transicion(e, { tipo: "elegir", segmentador, valor, suma })),
    marcarPeriodos: (periodos: readonly string[], marcar: boolean) =>
      setEstado((e) => transicion(e, { tipo: "periodos", periodos, marcar })),
    reponerPeriodo: (periodo: string | undefined) => setEstado((e) => transicion(e, { tipo: "cabecera", periodo })),
    limpiar: (segmentadores: readonly Segmentador[]) => setEstado((e) => transicion(e, { tipo: "limpiar", segmentadores })),
    aplicarTexto: (texto: string) => setEstado((e) => transicion(e, { tipo: "texto", texto })),
  };
}
