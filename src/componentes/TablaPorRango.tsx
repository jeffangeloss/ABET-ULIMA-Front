import { colorDeRango, posicionEnRango, type PosicionEnRango } from "../servicios/evolucion";
import { estadoDeLaSeccion, fraccion, meta, porcentaje, promedio, enumerar } from "../servicios/formato";
import type { SeccionDeLaEvolucion } from "../servicios/tipos";

// Spec 011, US-101 y FR-011. La tabla de secciones de un periodo con su profesor, y el porcentaje con un fondo de coral a verde
// azulado según su lugar entre el menor y el mayor de esa misma tabla. El color no dice si la sección cumple la meta: eso lo
// dice el texto de su fila. La tabla no reordena ni recalcula nada (BR-RESULTADOS-11), porque la API ya trae el orden.

const celda = "px-3 py-2 align-top";

/** El valor de data-rango de una posición, para que Vitest compruebe el color sin leer estilos calculados. */
function marcaDeRango(posicion: PosicionEnRango): string {
  if (posicion === null) return "ninguno";
  if (posicion === "neutro") return "neutro";
  if (posicion <= 0) return "bajo";
  return posicion >= 100 ? "alto" : String(posicion);
}

function FilaDeRango({ s, nivelEsperado, visibles }: { s: SeccionDeLaEvolucion; nivelEsperado: number | null; visibles: Array<number | null> }) {
  const encabezado = (
    <th scope="row" className={`${celda} font-semibold text-tinta`}>
      {s.numero}
    </th>
  );
  const profesor =
    s.profesores.length === 0 ? (
      <td className={`${celda} min-w-40 text-tinta-suave`}>Sin profesor asignado</td>
    ) : (
      <td className={`${celda} min-w-40`}>{enumerar(s.profesores)}</td>
    );
  if (s.pct_sobre_calificados === null || s.logrados === null || s.calificados === null) {
    const texto =
      s.estado !== "PUBLICADA"
        ? "Sin carga publicada"
        : nivelEsperado === null
          ? "Sin nivel esperado, sin porcentaje"
          : `Sin calificaciones (${s.sin_evidencia ?? 0} sin evidencia)`;
    return (
      <tr className="border-b border-linea last:border-b-0">
        {encabezado}
        {profesor}
        <td colSpan={4} className={`${celda} text-tinta-suave`}>
          {texto}
        </td>
      </tr>
    );
  }
  const posicion = posicionEnRango(s.pct_sobre_calificados, visibles);
  return (
    <tr className="border-b border-linea last:border-b-0">
      {encabezado}
      {profesor}
      <td className={`${celda} whitespace-nowrap`}>
        {`${fraccion(s.logrados, s.calificados)} ${s.calificados === 1 ? "alumno" : "alumnos"}`}
        {(s.sin_evidencia ?? 0) > 0 && <span className="block text-xs text-tinta-suave">{`${s.sin_evidencia} sin evidencia`}</span>}
      </td>
      <td className={`${celda} whitespace-nowrap`}>{s.promedio_nivel === null ? "Sin dato" : promedio(s.promedio_nivel)}</td>
      <td
        data-rango={marcaDeRango(posicion)}
        className={`${celda} whitespace-nowrap font-semibold text-tinta`}
        style={{ backgroundColor: colorDeRango(posicion) }}
      >
        {porcentaje(s.pct_sobre_calificados)}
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
}: {
  /** El nombre de la región, como «Secciones de 2025-2 del PI 6.1». */
  etiqueta: string;
  secciones: SeccionDeLaEvolucion[];
  nivelEsperado: number | null;
  metaPct: number | null;
}) {
  const visibles = secciones.map((s) => s.pct_sobre_calificados);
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
              <th scope="col" className="px-3 py-2 font-semibold">Sección</th>
              <th scope="col" className="px-3 py-2 font-semibold">Profesor</th>
              <th scope="col" className="px-3 py-2 font-semibold">Aprobados</th>
              <th scope="col" className="px-3 py-2 font-semibold">Promedio</th>
              <th scope="col" className="px-3 py-2 font-semibold">Porcentaje</th>
              <th scope="col" className="px-3 py-2 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {secciones.map((s) => (
              <FilaDeRango key={s.seccion_id} s={s} nivelEsperado={nivelEsperado} visibles={visibles} />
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
