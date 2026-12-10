import { transicion, type Estado, type Segmentador } from "../../src/servicios/segmentadores";

/** Un clic sobre un valor de un segmentador, con Ctrl o Cmd si `suma`. */
export function elegir(e: Estado, segmentador: Segmentador, valor: string, suma = false): Estado {
  return transicion(e, { tipo: "elegir", segmentador, valor, suma });
}
