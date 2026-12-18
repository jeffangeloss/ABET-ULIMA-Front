// Spec 026, T794 (US-347 y US-350). El dibujo de una línea con marcadores, la cifra sobre cada punto y la meta discontinua, que comparten
// el histórico de una línea y cada gráfico pequeño. Un periodo del eje sin punto (valor nulo) deja un hueco en la línea. Con un solo
// punto no hay línea: solo el marcador. La escala viene en las marcas del eje y, y es la misma para quien la comparta.
import {
  COLORES_FORZADOS,
  Dibujo,
  LineaDeLaMeta,
  TEXTO_DEL_EJE,
  TRAZO_FORZADO,
  anchoDeTexto,
  f2,
} from "./comun";
import type { MarcaDeEje, MetaDeLaPieza, PuntoDeLinea } from "./tipos";

export interface PropsDeGraficaDeLinea {
  ancho: number;
  alto: number;
  idTitulo: string;
  periodos: readonly string[];
  /** Un punto o nulo por periodo del eje, en su orden. */
  valores: readonly (PuntoDeLinea | null)[];
  meta: MetaDeLaPieza | null;
  marcasDeY: readonly MarcaDeEje[];
  /** La clase `stroke` del color que rodea la cifra y el marcador: el del fondo sobre el que se dibuja. */
  halo: string;
}

const ROTULO = "fill-tablero-tinta text-[12px] [paint-order:stroke] [stroke-width:3px] [stroke-linejoin:round] forced-colors:stroke-[Canvas]";

export function GraficaDeLinea({ ancho, alto, idTitulo, periodos, valores, meta, marcasDeY, halo }: PropsDeGraficaDeLinea) {
  const minimo = marcasDeY[0].decimas;
  const maximo = marcasDeY[marcasDeY.length - 1].decimas;
  const izquierda = Math.max(...marcasDeY.map((m) => anchoDeTexto(m.texto, 12))) + 14;
  const derecha = ancho < 420 ? 44 : 82;
  const arriba = 28;
  const abajo = 28;
  const anchoUtil = ancho - izquierda - derecha;
  const altoUtil = alto - arriba - abajo;
  const hueco = Math.min(28, anchoUtil / 4);
  const n = periodos.length;
  const x = (i: number) => f2(izquierda + hueco + (n === 1 ? (anchoUtil - 2 * hueco) / 2 : ((anchoUtil - 2 * hueco) * i) / (n - 1)));
  const y = (decimas: number) => f2(arriba + altoUtil - ((decimas - minimo) / (maximo - minimo)) * altoUtil);

  // La línea se corta en cada periodo sin punto, y un tramo de un solo punto no dibuja nada.
  const tramos: string[] = [];
  let actual: string[] = [];
  const cerrar = () => {
    if (actual.length >= 2) tramos.push(actual.map((p, k) => `${k === 0 ? "M" : "L"}${p}`).join(" "));
    actual = [];
  };
  valores.forEach((v, i) => {
    if (v === null || v.decimas === null) cerrar();
    else actual.push(`${x(i)} ${y(v.decimas)}`);
  });
  cerrar();

  const yDeMeta = meta === null ? 0 : y(meta.decimas);
  const rotuloUnaLinea = derecha >= 70;
  return (
    <Dibujo ancho={ancho} alto={alto} idTitulo={idTitulo} pieza="linea-con-rotulos">
      {marcasDeY.map((m) => (
        <g key={m.decimas}>
          <line data-marca-y={m.decimas} x1={izquierda} x2={ancho - derecha} y1={y(m.decimas)} y2={y(m.decimas)} strokeWidth="1" className="stroke-tablero-rejilla" />
          <text data-marca-y-texto="" x={izquierda - 6} y={f2(y(m.decimas) + 4)} textAnchor="end" className={TEXTO_DEL_EJE}>
            {m.texto}
          </text>
        </g>
      ))}
      {meta !== null && (
        <>
          <LineaDeLaMeta x1={izquierda} x2={ancho - derecha + 6} y1={yDeMeta} y2={yDeMeta} fondo={halo} />
          {rotuloUnaLinea ? (
            <text x={ancho - derecha + 10} y={f2(yDeMeta + 4)} className={TEXTO_DEL_EJE}>{`Meta ${meta.texto}`}</text>
          ) : (
            <>
              <text x={ancho - derecha + 9} y={f2(yDeMeta - 2)} className={TEXTO_DEL_EJE}>Meta</text>
              <text x={ancho - derecha + 9} y={f2(yDeMeta + 12)} className={TEXTO_DEL_EJE}>{meta.texto}</text>
            </>
          )}
        </>
      )}
      {tramos.map((d) => (
        <path key={d} d={d} fill="none" strokeWidth="2" className={`stroke-tablero-serie-1 ${TRAZO_FORZADO}`} />
      ))}
      {periodos.map((periodo, i) => (
        <text key={periodo} data-periodo-texto="" x={x(i)} y={alto - 8} textAnchor="middle" className={TEXTO_DEL_EJE}>
          {periodo}
        </text>
      ))}
      {valores.map((v, i) => {
        if (v === null || v.decimas === null) return null;
        const cy = y(v.decimas);
        const bajo = v.estado === "bajo-meta";
        // Debajo de la meta la cifra va abajo del punto y, si llega, arriba, para que la línea de la meta no la cruce.
        const sobre = bajo ? cy + 22 > alto - abajo + 6 : cy - 11 >= 14;
        return (
          <g key={periodos[i]}>
            <circle
              data-punto=""
              data-periodo={periodos[i]}
              cx={x(i)}
              cy={cy}
              r={5}
              strokeWidth={bajo ? 1.5 : 1}
              className={bajo ? `fill-tablero-bajo-meta stroke-tablero-tinta ${COLORES_FORZADOS}` : `fill-tablero-serie-1 ${halo} ${COLORES_FORZADOS}`}
            />
            <text data-rotulo-dato="" x={x(i)} y={f2(sobre ? cy - 11 : cy + 20)} textAnchor="middle" className={`${ROTULO} ${halo}`}>
              {v.cifra}
            </text>
          </g>
        );
      })}
    </Dibujo>
  );
}
