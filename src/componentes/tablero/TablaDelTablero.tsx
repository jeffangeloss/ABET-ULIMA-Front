// Spec 011, AD-243 y AD-244. La tabla de secciones con fila Total de P8 y P10 (design-system/abet-ulima/pages/tableros.md, sección 4):
// cabecera sin fondo con línea inferior de tinta y fija al desplazar, filas sin bordes, el porcentaje con fondo de color en toda la
// celda y la fila Total en negrita con línea superior. Cada color lleva su texto para el lector de pantalla.
import type { ReactNode } from "react";

export interface ColumnaDeTabla {
  titulo: string;
  /** Las cifras se alinean a la derecha y los nombres a la izquierda. */
  derecha?: boolean;
  /** La columna por la que está ordenada la tabla, con su flecha y `aria-sort`. */
  ordenada?: boolean;
}

export type TonoDeCelda = "en-meta" | "bajo-meta" | "rango-alto" | "rango-bajo";

const FONDO: Record<TonoDeCelda, string> = {
  "en-meta": "bg-tablero-en-meta text-tablero-tinta",
  "bajo-meta": "bg-tablero-bajo-meta text-tablero-tinta",
  "rango-alto": "bg-tablero-rango-alto text-tablero-tinta",
  "rango-bajo": "bg-tablero-rango-bajo text-tablero-tinta",
};

const TEXTO_DEL_TONO: Record<TonoDeCelda, string> = {
  "en-meta": "En la meta",
  "bajo-meta": "Debajo de la meta",
  "rango-alto": "Tramo alto del rango",
  "rango-bajo": "Tramo bajo del rango",
};

/**
 * Una señal que no depende del color (WCAG 1.4.1): un borde izquierdo de 3 px en tinta en las celdas debajo de la meta (P8) y en
 * el tramo bajo del rango (P10). #67A897 y #DA9C8B dan solo 1,19 a 1 entre sí, y con daltonismo rojo-verde se confunden.
 */
const SEÑAL: Partial<Record<TonoDeCelda, string>> = {
  "bajo-meta": "border-l-[3px] border-l-tablero-tinta",
  "rango-bajo": "border-l-[3px] border-l-tablero-tinta",
};

/** Una celda con su texto, un fondo de color si tiene tono y, siempre con color, el texto oculto que dice qué significa. */
export interface Celda {
  texto: string;
  tono?: TonoDeCelda;
  /** Un texto visible debajo de la cifra, como «Sin meta definida». */
  nota?: string;
}

export function TablaDelTablero({
  nombre,
  columnas,
  filas,
  total,
}: {
  nombre: string;
  columnas: readonly ColumnaDeTabla[];
  filas: readonly { clave: string; celdas: readonly Celda[] }[];
  total: readonly Celda[];
}) {
  const alinear = (c: ColumnaDeTabla) => (c.derecha ? "text-right" : "text-left");
  const claseDeCelda = (c: Celda) => (c.tono ? `${FONDO[c.tono]} ${SEÑAL[c.tono] ?? ""}` : "");
  // El texto del tono también va en el `title`, para quien ve la pantalla con el mouse; el `sr-only` es para el lector de pantalla.
  const tituloDeCelda = (c: Celda) => (c.tono ? TEXTO_DEL_TONO[c.tono] : undefined);
  const celda = (c: Celda): ReactNode => (
    <>
      {c.texto}
      {c.nota !== undefined && <span className="block text-[12px] leading-tight">{c.nota}</span>}
      {c.tono !== undefined && <span className="sr-only"> {TEXTO_DEL_TONO[c.tono]}</span>}
    </>
  );
  return (
    <div
      role="region"
      aria-label={nombre}
      tabIndex={0} // NOSONAR: región desplazable con role y nombre (US-82 de la spec 008, AD-243).
      className="tablero-desplazable min-h-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
    >
      <table aria-label={nombre} className="w-full min-w-[460px] border-collapse text-[13px] font-normal text-tablero-tinta">
        <thead className="sticky top-0 z-10 bg-tablero-fondo">
          <tr className="border-b border-tablero-tinta">
            {columnas.map((c) => (
              <th
                key={c.titulo}
                scope="col"
                aria-sort={c.ordenada ? "descending" : undefined}
                className={`px-2 pb-1 pt-0 text-[13px] font-normal normal-case tracking-normal ${alinear(c)}`}
              >
                {c.titulo}
                {c.ordenada && (
                  <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true" className={`mt-0.5 block fill-tablero-tinta ${c.derecha ? "ml-auto" : ""}`}>
                    <path d="M0 0h8L4 5z" />
                  </svg>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.clave}>
              {f.celdas.map((c, i) =>
                i === 0 ? (
                  <th key={columnas[i].titulo} scope="row" title={tituloDeCelda(c)} className={`px-2 py-0.5 font-normal ${alinear(columnas[i])} ${claseDeCelda(c)}`}>
                    {celda(c)}
                  </th>
                ) : (
                  <td key={columnas[i].titulo} title={tituloDeCelda(c)} className={`px-2 py-0.5 ${alinear(columnas[i])} ${claseDeCelda(c)}`}>
                    {celda(c)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
        <tfoot className="sticky bottom-0 bg-tablero-fondo">
          <tr className="border-t border-tablero-tinta font-bold">
            {total.map((c, i) =>
              i === 0 ? (
                <th key={columnas[i].titulo} scope="row" className={`px-2 py-0.5 font-bold ${alinear(columnas[i])}`}>
                  {celda(c)}
                </th>
              ) : (
                <td key={columnas[i].titulo} className={`px-2 py-0.5 ${alinear(columnas[i])}`}>
                  {celda(c)}
                </td>
              ),
            )}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
