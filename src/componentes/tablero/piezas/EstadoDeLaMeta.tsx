// Spec 026, T794 (US-356 y US-361). El estado de una fila frente a la meta con ícono y texto («✓ En la meta» o «✕ Debajo de la meta») y
// la leyenda que lo explica una vez por pantalla. El color nunca está solo: el ícono, la palabra y el contorno dicen lo mismo
// (design-system/abet-ulima/pages/tableros.md, secciones 6 y «Cambio del 2026-12-17»).
import { IconoDeEstado, TEXTO_BAJO_META, TEXTO_EN_META } from "./comun";
import type { EstadoDeMeta, PropsDeEstadoDeLaMeta, PropsDeLeyendaDelEstado } from "./tipos";

/**
 * El contorno de cada estado. Debajo de la meta lleva 2 px en la tinta, y con colores forzados discontinuo; en la meta, 1 px en la
 * tinta suave. Es un borde completo y no una barra de un lado.
 */
const CLASES_DE_ESTADO: Record<EstadoDeMeta, string> = {
  "en-meta": "border border-tablero-tinta-suave bg-tablero-en-meta text-tablero-tinta",
  "bajo-meta": "border-2 border-tablero-tinta bg-tablero-bajo-meta text-tablero-tinta forced-colors:border-dashed",
};

const TEXTO_DE_ESTADO: Record<EstadoDeMeta, string> = { "en-meta": TEXTO_EN_META, "bajo-meta": TEXTO_BAJO_META };

/** Status badge: el estado de una pieza escrita en HTML, como la tarjeta de la meta. */
export function EstadoDeLaMeta({ estado }: PropsDeEstadoDeLaMeta) {
  return (
    <span
      data-estado={estado}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-[13px] leading-[1.4] ${CLASES_DE_ESTADO[estado]}`}
    >
      <IconoDeEstado estado={estado} />
      {TEXTO_DE_ESTADO[estado]}
    </span>
  );
}

const CLASES_DEL_PUNTO: Record<EstadoDeMeta, string> = {
  "en-meta": "inline-block size-3 shrink-0 rounded-full bg-tablero-serie-1",
  "bajo-meta": "inline-block size-3 shrink-0 rounded-full border-[1.5px] border-tablero-tinta bg-tablero-bajo-meta",
};

/**
 * El marcador de estado del histórico, el mismo de la leyenda y de los puntos de las líneas: un punto lleno en la meta y uno con borde debajo. Lo usan
 * la leyenda y las filas compactas de los gráficos pequeños, para que P9 tenga una sola codificación.
 */
export function PuntoDeEstado({ estado, enLeyenda = false }: PropsDeEstadoDeLaMeta & { enLeyenda?: boolean }) {
  const marca = enLeyenda ? { "data-punto-de-leyenda": estado } : { "data-punto-de-estado": estado };
  return <span {...marca} aria-hidden="true" className={CLASES_DEL_PUNTO[estado]} />;
}

/** El estado de una fila del histórico: el punto de la leyenda y el texto del estado, sin el contorno del Status badge de las barras. */
export function EstadoConPunto({ estado }: PropsDeEstadoDeLaMeta) {
  return (
    <span data-estado={estado} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] leading-[1.4] text-tablero-tinta">
      <PuntoDeEstado estado={estado} />
      {TEXTO_DE_ESTADO[estado]}
    </span>
  );
}

const MUESTRA = "inline-flex h-4 w-[18px] shrink-0 items-center justify-center rounded-sm";

/**
 * Legend: «✓ En la meta, 80 % o más» y «✕ Debajo de la meta», una vez bajo la línea de contexto. En el histórico usa los puntos de las
 * líneas, que son lo que ahí marca el estado, y no la marca de las barras.
 */
export function LeyendaDelEstado({ enMeta, bajoMeta, conPuntos = false }: PropsDeLeyendaDelEstado) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] leading-[1.4] text-tablero-tinta-suave" data-leyenda-del-estado="">
      <li className="inline-flex items-center gap-1.5">
        {conPuntos ? (
          <PuntoDeEstado estado="en-meta" enLeyenda />
        ) : (
          <span aria-hidden="true" className={`${MUESTRA} ${CLASES_DE_ESTADO["en-meta"]}`}>
            <IconoDeEstado estado="en-meta" lado={12} />
          </span>
        )}
        {enMeta}
      </li>
      <li className="inline-flex items-center gap-1.5">
        {conPuntos ? (
          <PuntoDeEstado estado="bajo-meta" enLeyenda />
        ) : (
          <span aria-hidden="true" className={`${MUESTRA} ${CLASES_DE_ESTADO["bajo-meta"]}`}>
            <IconoDeEstado estado="bajo-meta" lado={12} />
          </span>
        )}
        {bajoMeta}
      </li>
    </ul>
  );
}
