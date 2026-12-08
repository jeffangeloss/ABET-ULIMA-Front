import { colorDeRango, posicionEnRango, type PosicionEnRango } from "../servicios/evolucion";
import { enumerar, estadoDeLaSeccion, fraccion, mediciones, meta, porcentaje, promedio } from "../servicios/formato";
import type { SeccionDeLaCelda } from "../servicios/tipos";

// Spec 011, US-101 y FR-011. La tabla de secciones de un periodo con su profesor, y el porcentaje con un fondo de coral a verde
// azulado según su lugar entre el menor y el mayor de esa misma tabla. El color no dice si la sección cumple la meta: eso lo
// dice el texto de su fila. La tabla no reordena ni recalcula nada (BR-RESULTADOS-11), porque la API ya trae el orden. La usan P9,
// con la sección como encabezado de la fila y alumnos, y P10 (US-103), con la asignatura como encabezado y mediciones.

/**
 * Una fila de la tabla. Las secciones de la ruta 23 traen además `seccion_id` y `sin_evidencia`, y las de la ruta 24, que
 * P10 junta con su asignatura, no traen ninguno de los dos.
 */
export type FilaDeSeccion = Pick<
  SeccionDeLaCelda,
  "numero" | "estado" | "profesores" | "logrados" | "calificados" | "promedio_nivel" | "pct_sobre_calificados" | "en_meta"
> & { sin_evidencia?: number | null; asignatura?: { codigo: string; nombre: string } };

/** «curso» es P9, con alumnos y la sección primero. «carrera» es P10, con mediciones y la asignatura primero. */
export type Variante = "curso" | "carrera";

// La variante «carrera» tiene siete columnas y va en los 734 px de la columna a 1100 px: reparte con menos relleno, deja que
// «12 de 15 mediciones» baje de línea y da a profesor y asignatura 128 px. A 375 px la región sigue desplazándose por dentro.
const celdaDe = (deCarrera: boolean) => `${deCarrera ? "px-2" : "px-3"} py-2 align-top`;

/** El valor de data-rango de una posición, para que Vitest compruebe el color sin leer estilos calculados. */
function marcaDeRango(posicion: PosicionEnRango): string {
  if (posicion === null) return "ninguno";
  if (posicion === "neutro") return "neutro";
  if (posicion <= 0) return "bajo";
  return posicion >= 100 ? "alto" : String(posicion);
}

function FilaDeRango({
  s,
  nivelEsperado,
  visibles,
  variante,
}: {
  s: FilaDeSeccion;
  nivelEsperado: number | null;
  visibles: Array<number | null>;
  variante: Variante;
}) {
  const deCarrera = variante === "carrera";
  const celda = celdaDe(deCarrera);
  const ancho = deCarrera ? "min-w-32" : "min-w-40";
  const numero = deCarrera ? <td className={`${celda} font-semibold text-tinta`}>{s.numero}</td> : null;
  const encabezado = deCarrera ? (
    <th scope="row" className={`${celda} ${ancho} wrap-anywhere text-tinta`}>
      <span className="block font-semibold">{s.asignatura?.codigo}</span>
      <span className="block text-xs font-normal text-tinta-suave">{s.asignatura?.nombre}</span>
    </th>
  ) : (
    <th scope="row" className={`${celda} font-semibold text-tinta`}>
      {s.numero}
    </th>
  );
  const profesor =
    s.profesores.length === 0 ? (
      <td className={`${celda} ${ancho} wrap-anywhere text-tinta-suave`}>Sin profesor asignado</td>
    ) : (
      <td className={`${celda} ${ancho} wrap-anywhere`}>{enumerar(s.profesores)}</td>
    );
  // Cada cifra se escribe según su propia disponibilidad: sin nivel esperado no hay logrados ni porcentaje, pero el promedio sí.
  const hayCifra = s.promedio_nivel !== null || s.pct_sobre_calificados !== null || (s.calificados ?? 0) > 0;
  if (s.estado !== "PUBLICADA" || !hayCifra) {
    const texto =
      s.estado !== "PUBLICADA"
        ? "Sin carga publicada"
        : nivelEsperado === null
          ? "Sin nivel esperado, sin porcentaje"
          : s.sin_evidencia === undefined
            ? "Sin calificaciones"
            : `Sin calificaciones (${s.sin_evidencia ?? 0} sin evidencia)`;
    return (
      <tr className="border-b border-linea last:border-b-0">
        {encabezado}
        {numero}
        {profesor}
        <td colSpan={4} className={`${celda} text-tinta-suave`}>
          {texto}
        </td>
      </tr>
    );
  }
  const posicion = posicionEnRango(s.pct_sobre_calificados, visibles);
  let aprobados: string;
  if (s.logrados === null || s.calificados === null) aprobados = "Sin nivel esperado";
  else if (deCarrera) aprobados = `${s.logrados} de ${mediciones(s.calificados)}`;
  else aprobados = `${fraccion(s.logrados, s.calificados)} ${s.calificados === 1 ? "alumno" : "alumnos"}`;
  return (
    <tr className="border-b border-linea last:border-b-0">
      {encabezado}
      {numero}
      {profesor}
      <td className={`${celda} ${deCarrera ? "" : "whitespace-nowrap"}`}>
        {aprobados}
        {(s.sin_evidencia ?? 0) > 0 && <span className="block text-xs text-tinta-suave">{`${s.sin_evidencia} sin evidencia`}</span>}
      </td>
      <td className={`${celda} whitespace-nowrap`}>{s.promedio_nivel === null ? "Sin dato" : promedio(s.promedio_nivel)}</td>
      <td
        data-rango={marcaDeRango(posicion)}
        className={`${celda} whitespace-nowrap font-semibold text-tinta`}
        style={{ backgroundColor: colorDeRango(posicion) }}
      >
        {s.pct_sobre_calificados === null ? <span className="font-normal">Sin porcentaje</span> : porcentaje(s.pct_sobre_calificados)}
      </td>
      <td className={celda}>{estadoDeLaSeccion(s.en_meta)}</td>
    </tr>
  );
}

/**
 * La tabla de secciones, dentro de una región desplazable con nombre como la de P8. El rango del color son los porcentajes no
 * nulos de las filas que recibe, así que un filtro de profesor recalcula el color con las secciones que quedan.
 */
export function TablaPorRango({
  etiqueta,
  secciones,
  nivelEsperado,
  metaPct,
  variante = "curso",
}: {
  /** El nombre de la región, como «Secciones de 2025-2 del PI 6.1». */
  etiqueta: string;
  secciones: readonly FilaDeSeccion[];
  nivelEsperado: number | null;
  metaPct: number | null;
  variante?: Variante;
}) {
  const deCarrera = variante === "carrera";
  const visibles = secciones.map((s) => s.pct_sobre_calificados);
  const columna = deCarrera ? "px-2 py-2" : "px-3 py-2";
  return (
    <>
      {metaPct !== null && <p className="mb-2 text-sm text-tinta-suave">{`Meta ${meta(metaPct)}.`}</p>}
      <div
        role="region"
        aria-label={etiqueta}
        tabIndex={0} // NOSONAR: región desplazable con role y nombre, como TablaDeSecciones de P8.
        className="overflow-x-auto rounded-tarjeta border border-linea bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-pendiente-fondo text-tinta">
            <tr className="border-b border-borde-campo">
              {deCarrera && <th scope="col" className={`${columna} font-semibold`}>Asignatura</th>}
              <th scope="col" className={`${columna} font-semibold`}>Sección</th>
              <th scope="col" className={`${columna} font-semibold`}>Profesor</th>
              <th scope="col" className={`${columna} font-semibold`}>{deCarrera ? "Aprobadas" : "Aprobados"}</th>
              <th scope="col" className={`${columna} font-semibold`}>Promedio</th>
              <th scope="col" className={`${columna} font-semibold`}>Porcentaje</th>
              <th scope="col" className={`${columna} font-semibold`}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {secciones.map((s) => (
              <FilaDeRango key={`${s.asignatura?.codigo ?? ""}-${s.numero}`} s={s} nivelEsperado={nivelEsperado} visibles={visibles} variante={variante} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** La leyenda de la escala, una sola vez por pantalla: una muestra de coral a verde azulado y lo que significa. */
export function LeyendaDelRango() {
  return (
    <div className="my-4 flex items-center gap-3">
      <span
        data-muestra-rango
        aria-hidden="true"
        className="inline-block h-3 w-12 shrink-0"
        style={{ backgroundImage: "linear-gradient(to right, var(--color-rango-bajo), var(--color-rango-alto))" }}
      />
      <p className="text-sm text-tinta-suave">
        Color del porcentaje en cada tabla de secciones: coral el menor y verde azulado el mayor. No indica la meta.
      </p>
    </div>
  );
}
