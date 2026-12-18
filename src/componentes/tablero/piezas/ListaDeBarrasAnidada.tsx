// Spec 026, T794 (US-349, US-351 y US-352). Nested bar list: la fila madre, con barra gruesa, y debajo sus hijas, con sangría y barra fina,
// sobre la misma pista y la misma meta. Una madre sin hijas es una sola fila, como «SO 4 (PI 4.1)» o un profesor con una sola sección.
import { BarrasConMeta } from "./BarrasConMeta";
import type { FilaDeBarra, PropsDeListaDeBarrasAnidada } from "./tipos";

export function ListaDeBarrasAnidada({ idTitulo, nombre, columna, grupos, meta }: PropsDeListaDeBarrasAnidada) {
  const filas: FilaDeBarra[] = grupos.flatMap((g) => [{ ...g.madre, nivel: 0 as const }, ...g.hijas.map((h) => ({ ...h, nivel: 1 as const }))]);
  return <BarrasConMeta idTitulo={idTitulo} nombre={nombre} columna={columna} filas={filas} meta={meta} />;
}
