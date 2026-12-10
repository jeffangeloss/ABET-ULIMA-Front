// Spec 011, US-180 a US-183. Lo que dibujan P8, P9 y P10, calculado sobre las filas que dejan los segmentadores. Agrupa por sección,
// por profesor y por periodo y calcula cada grupo sumando sus filas con las medidas de tablero.ts. No lee el DOM ni guarda nada.
import { etiquetaDeSeccion, claveDeSeccion, type Registro } from "./segmentadores";
import {
  aprobadosYDesaprobados,
  EN_BLANCO,
  enMeta,
  metaDeFilas,
  porcentajeDeFilas,
  porcentajeDeSecciones,
  promedioDeFilas,
  seccionAprobada,
  type FilaDelTablero,
} from "./tablero";

const ORDEN = new Intl.Collator("es", { numeric: true });

function agrupar<T, K>(items: readonly T[], clave: (t: T) => K): Map<K, T[]> {
  const grupos = new Map<K, T[]>();
  for (const i of items) {
    const k = clave(i);
    const g = grupos.get(k);
    if (g) g.push(i);
    else grupos.set(k, [i]);
  }
  return grupos;
}

const filasDe = (rs: readonly Registro[]): FilaDelTablero[] => rs.map((r) => r.fila);

/** Más alto primero y los nulos al final. */
const descendente = (a: number | null, b: number | null): number => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : b - a);

// --- Tabla de secciones (P8 y P10) ---

export interface CifrasDeTabla {
  promedio: number | null;
  porcentaje: number | null;
  /** Los alumnos aprobados: la suma de logrados, o nulo si ninguna fila trae logrados. */
  aprobados: number | null;
}

export interface FilaDeSeccion extends CifrasDeTabla {
  clave: string;
  etiqueta: string;
  profesores: string;
  /** La meta común de sus filas, en décimas. */
  meta: number | null;
  enMeta: boolean | null;
}

function cifras(filas: readonly FilaDelTablero[]): CifrasDeTabla {
  return { promedio: promedioDeFilas(filas), porcentaje: porcentajeDeFilas(filas), aprobados: aprobadosYDesaprobados(filas).aprobados };
}

/**
 * Una fila por lo que se ve, como Power BI: la etiqueta de la sección y el texto de sus profesores. Suma las filas de todos los
 * periodos visibles con las mismas medidas, igual que el segmentador «SECCIÓN», que une los periodos; y la fila Total, la de todas.
 * P8 ordena por profesor descendente y P10 por porcentaje descendente con los nulos al final.
 */
export function tablaDeSecciones(
  enVista: readonly Registro[],
  unCurso: boolean,
  orden: "profesor" | "porcentaje",
): { filas: FilaDeSeccion[]; total: CifrasDeTabla } {
  const grupos = agrupar(enVista, (r) => {
    const profesores = r.seccion.profesores.length === 0 ? EN_BLANCO : r.seccion.profesores.join(", ");
    return `${etiquetaDeSeccion(claveDeSeccion(r.seccion), unCurso)}\u0000${profesores}`;
  });
  const filas: FilaDeSeccion[] = [...grupos].map(([clave, rs]) => {
    const f = filasDe(rs);
    const meta = metaDeFilas(f);
    const seccion = rs[0].seccion;
    const porcentaje = porcentajeDeFilas(f);
    return {
      ...cifras(f),
      clave,
      etiqueta: etiquetaDeSeccion(claveDeSeccion(seccion), unCurso),
      profesores: seccion.profesores.length === 0 ? EN_BLANCO : seccion.profesores.join(", "),
      meta,
      enMeta: enMeta(porcentaje, meta),
    };
  });
  filas.sort((a, b) => {
    const principal = orden === "profesor" ? ORDEN.compare(b.profesores, a.profesores) : descendente(a.porcentaje, b.porcentaje);
    return principal || ORDEN.compare(a.etiqueta, b.etiqueta) || ORDEN.compare(a.profesores, b.profesores);
  });
  return { filas, total: cifras(filasDe(enVista)) };
}

// --- Columnas por profesor y PI (P8) ---

export interface CategoriaDeColumnas {
  profesor: string;
  /** El promedio de todas las filas del profesor, en centésimas: el que ordena. */
  promedio: number | null;
  /** El promedio de cada PI, en centésimas. */
  valores: Record<string, number | null>;
}

/**
 * Una categoría por profesor, por el promedio de mayor a menor, y una columna por PI. Una sección con varios profesores suma a cada
 * uno. Con profesores elegidos, solo se dibujan ellos: el segmentador filtra a los profesores y no solo a las secciones.
 */
export function columnasPorProfesorYPi(
  enVista: readonly Registro[],
  profesoresElegidos: readonly string[],
): { categorias: CategoriaDeColumnas[]; pis: string[] } {
  const porProfesor = new Map<string, FilaDelTablero[]>();
  for (const r of enVista) {
    for (const nombre of r.profesores) {
      if (profesoresElegidos.length > 0 && !profesoresElegidos.includes(nombre)) continue;
      const lista = porProfesor.get(nombre);
      if (lista) lista.push(r.fila);
      else porProfesor.set(nombre, [r.fila]);
    }
  }
  const pis = [...new Set(enVista.map((r) => r.fila.pi))].sort(ORDEN.compare);
  const categorias = [...porProfesor].map(([profesor, filas]) => {
    const valores: Record<string, number | null> = {};
    for (const pi of pis) valores[pi] = promedioDeFilas(filas.filter((f) => f.pi === pi));
    return { profesor, promedio: promedioDeFilas(filas), valores };
  });
  categorias.sort((a, b) => descendente(a.promedio, b.promedio) || ORDEN.compare(a.profesor, b.profesor));
  return { categorias, pis };
}

// --- Secciones aprobadas (P8, y por periodo en P10) ---

export interface ConteoDeSecciones {
  aprobadas: number;
  noAprobadas: number;
  porcentajeAprobadas: number | null;
  porcentajeNoAprobadas: number | null;
}

/** Cada sección suma sus filas visibles y está aprobada si llega a su meta. Las secciones sin veredicto no cuentan. */
export function contarSecciones(enVista: readonly Registro[]): ConteoDeSecciones {
  let aprobadas = 0;
  let noAprobadas = 0;
  for (const rs of agrupar(enVista, (r) => r.fila.seccion).values()) {
    const veredicto = seccionAprobada(filasDe(rs));
    if (veredicto === true) aprobadas += 1;
    else if (veredicto === false) noAprobadas += 1;
  }
  const total = aprobadas + noAprobadas;
  return {
    aprobadas,
    noAprobadas,
    porcentajeAprobadas: porcentajeDeSecciones(aprobadas, total),
    porcentajeNoAprobadas: porcentajeDeSecciones(noAprobadas, total),
  };
}

// --- Por periodo (P9 y P10) ---

export interface CifrasDePeriodo extends ConteoDeSecciones {
  periodo: string;
  promedio: number | null;
  aprobados: number | null;
  desaprobados: number | null;
}

/** Un resumen por periodo, en orden cronológico. Quien dibuja los ordena como pide su gráfico. */
export function porPeriodo(enVista: readonly Registro[]): CifrasDePeriodo[] {
  return [...agrupar(enVista, (r) => r.seccion.periodo)]
    .map(([periodo, rs]) => ({
      periodo,
      promedio: promedioDeFilas(filasDe(rs)),
      ...aprobadosYDesaprobados(filasDe(rs)),
      ...contarSecciones(rs),
    }))
    .sort((a, b) => ORDEN.compare(a.periodo, b.periodo));
}

/** Ordena los periodos por una medida de mayor a menor, con los nulos al final y el periodo más reciente primero en los empates. */
export function ordenarPeriodos(periodos: readonly CifrasDePeriodo[], medida: (p: CifrasDePeriodo) => number | null): CifrasDePeriodo[] {
  return [...periodos].sort((a, b) => descendente(medida(a), medida(b)) || ORDEN.compare(b.periodo, a.periodo));
}

// --- Color por rango (P10) ---

export type TonoDeRango = "rango-alto" | "rango-bajo";

/**
 * El tramo de cada porcentaje, en décimas, según el rango de los visibles: desde el mínimo más el 80 % de la diferencia es el tramo
 * alto. Con una sola fila o con todas iguales, el corte es el mínimo y todas van en el tramo alto, como en Power BI. Un nulo va sin
 * color. Compara con enteros: `5 v >= 5 mín + 4 (máx - mín)`.
 */
export function tonosPorRango(porcentajes: readonly (number | null)[]): (TonoDeRango | null)[] {
  const presentes = porcentajes.filter((p): p is number => p !== null);
  if (presentes.length === 0) return porcentajes.map(() => null);
  const minimo = Math.min(...presentes);
  const maximo = Math.max(...presentes);
  return porcentajes.map((p) => (p === null ? null : 5 * p >= 5 * minimo + 4 * (maximo - minimo) ? "rango-alto" : "rango-bajo"));
}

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
export function leyendaDeCompetencias(registros: readonly Registro[], ofrecidas: readonly string[]): EntradaDeLeyenda[] | null {
  const competencias = registros.flatMap((r) => r.fila.competencias.map((c) => ({ carrera: r.fila.carrera, c })));
  if (!competencias.some(({ c }) => c.nombre !== undefined || c.so !== undefined)) return null;
  const descripciones = new Map<string, string>();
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
