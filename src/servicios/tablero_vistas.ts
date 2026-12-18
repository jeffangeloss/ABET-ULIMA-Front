// Spec 011, US-180 a US-183, y spec 026. De lo que calculaba este módulo para las tablas, las columnas y los gráficos de P8, P9 y P10 solo queda la
// leyenda de competencias y SO (J-209): lo demás pasó a `piezas_del_tablero.ts` o se retiró (AD-443). No lee el DOM ni guarda nada.
import type { Registro } from "./segmentadores";
import { EN_BLANCO, type IndicadorDelTablero } from "./tablero";

/** Una competencia de la leyenda de P8, con el SO de cada renglón. `descripcion` falta si la ruta 28 no la trae. */
export interface EntradaDeLeyenda {
  /** Carrera y código, única en la leyenda, para la clave de React. */
  clave: string;
  codigo: string;
  /** «G4 · Trabajo colaborativo», o solo «G4» si la ruta 28 no manda el nombre, con «(AMB)» al final si la respuesta trae varias carreras. */
  rotulo: string;
  /** Un renglón por SO, «SO 5. Habilidad para…» o solo «SO 5». Vacío si la competencia no tiene SO. */
  so: { numero: number; texto: string }[];
}

/**
 * La leyenda de competencias y SO de P8 (enmienda del 2026-12-10): una entrada por cada competencia que ofrece el segmentador
 * «Competencia», en su orden. Sale de todas las filas de la respuesta, no solo de las que dejan los segmentadores, porque la
 * opción ya está elegida por ellos. Con alcance CURSO la ruta 28 puede mezclar carreras con catálogos distintos (Química General es
 * común a tres), y el mismo código o el mismo número de SO puede tener otro nombre u otra descripción en cada una, así que todo se
 * agrupa por carrera y, si hay más de una, el rótulo la dice. Devuelve null si la respuesta no trae ningún `nombre` ni `so` en sus
 * competencias (un Back anterior), y entonces P8 no escribe la leyenda.
 */
export function leyendaDeCompetencias(registros: readonly Registro[], ofrecidas: readonly string[], indicadores: readonly IndicadorDelTablero[] = []): EntradaDeLeyenda[] | null {
  const competencias = registros.flatMap((r) => r.fila.competencias.map((c) => ({ carrera: r.fila.carrera, c })));
  if (!competencias.some(({ c }) => c.nombre !== undefined || c.so !== undefined)) return null;
  // La descripción del SO sale de `indicadores` (spec 026, 17.5) y, a falta de la lista, de la que traía cada fila antes.
  const descripciones = new Map<string, string>();
  for (const i of indicadores) {
    const d = i.so_descripcion?.trim();
    const clave = `${i.carrera}|${i.so}`;
    if (d && !descripciones.has(clave)) descripciones.set(clave, d);
  }
  for (const r of registros) {
    const d = r.fila.so_descripcion?.trim();
    const clave = `${r.fila.carrera}|${r.fila.so}`;
    if (d && !descripciones.has(clave)) descripciones.set(clave, d);
  }
  const carreras = [...new Set(registros.map((r) => r.fila.carrera))].sort((a, b) => a.localeCompare(b, "es"));
  const varias = carreras.length > 1;
  return ofrecidas
    .filter((codigo) => codigo !== EN_BLANCO)
    .flatMap((codigo) =>
      carreras.flatMap((carrera) => {
        const suyas = competencias.filter((x) => x.carrera === carrera && x.c.codigo === codigo).map((x) => x.c);
        if (suyas.length === 0) return [];
        const nombre = suyas.find((c) => c.nombre?.trim())?.nombre?.trim();
        const numeros = [...new Set(suyas.flatMap((c) => c.so ?? []))].sort((a, b) => a - b);
        const base = nombre ? `${codigo} · ${nombre}` : codigo;
        return [
          {
            clave: `${carrera}|${codigo}`,
            codigo,
            rotulo: varias ? `${base} (${carrera})` : base,
            so: numeros.map((numero) => {
              const d = descripciones.get(`${carrera}|${numero}`);
              return { numero, texto: d ? `SO ${numero}. ${d}` : `SO ${numero}` };
            }),
          },
        ];
      }),
    );
}
