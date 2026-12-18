// Spec 026, T794 (US-346 y US-361). Bullet chart: la tarjeta de la meta. La cifra una sola vez, su denominador, una barra con la marca
// de la meta, el estado y la distancia. Con metas distintas no hay meta, y entonces ni marca ni estado: el aviso dice por qué (AD-445).
import { EstadoDeLaMeta } from "./EstadoDeLaMeta";
import {
  COLORES_FORZADOS,
  Dibujo,
  LineaDeLaMeta,
  Medida,
  TEXTO_DEL_EJE,
  TablaOculta,
  anchoDeTexto,
  f2,
  textoDeEstado,
} from "./comun";
import type { PropsDeTarjetaDeLaMeta } from "./tipos";

const ALTO = 78;
/** Un espacio que no se parte, para que «0 %» no quede en dos líneas. */
const NBSP = " ";

const entre0y1 = (x: number): number => Math.max(0, Math.min(1, x));

export function TarjetaDeLaMeta({ idTitulo, nombre, decimas, cifra, denominador, meta, estado, distancia, lineas = [], avisoDeMetas }: PropsDeTarjetaDeLaMeta) {
  const filasOcultas: string[][] = [["Con nivel 3 o 4", cifra], ["Cantidad", denominador]];
  if (meta !== null) filasOcultas.push(["Meta", meta.texto]);
  if (estado !== null) filasOcultas.push(["Estado", textoDeEstado(estado)]);
  if (distancia !== null) filasOcultas.push(["Distancia con la meta", distancia]);
  return (
    <div data-pieza-html="tarjeta-de-la-meta" className="flex flex-col gap-1">
      <p className="text-[13px] leading-[1.4] text-tablero-tinta-suave">{denominador}</p>
      <Medida>
        {(ancho) => {
          // La cifra va a la derecha de la barra, a 28 px, y la barra ocupa lo que queda.
          const anchoDeCifra = anchoDeTexto(cifra, 28) + 2;
          const fin = ancho - anchoDeCifra - 16;
          const xMeta = meta === null ? 0 : f2((fin * meta.decimas) / 1000);
          const anchoDeRotulo = meta === null ? 0 : anchoDeTexto(`Meta ${meta.texto}`, 12);
          // El rótulo de la meta se centra en su marca, salvo que se saldría del dibujo: entonces se alinea al borde.
          const alFinal = meta !== null && xMeta + anchoDeRotulo / 2 > ancho;
          return (
            <Dibujo ancho={ancho} alto={ALTO} idTitulo={idTitulo} pieza="tarjeta-de-la-meta">
              <rect data-pista="" x={0} y={24} width={f2(fin)} height={24} strokeWidth="1" className={`fill-tablero-marco stroke-tablero-desplazamiento ${COLORES_FORZADOS}`} />
              <rect data-barra="" x={0} y={24} width={f2(fin * entre0y1(decimas / 1000))} height={24} className={`fill-tablero-serie-1 ${COLORES_FORZADOS}`} />
              {meta !== null && (
                <>
                  <LineaDeLaMeta x1={xMeta} x2={xMeta} y1={18} y2={54} />
                  <text x={alFinal ? ancho : xMeta} y={12} textAnchor={alFinal ? "end" : "middle"} className={TEXTO_DEL_EJE}>
                    {`Meta ${meta.texto}`}
                  </text>
                </>
              )}
              <text x={0} y={72} className={TEXTO_DEL_EJE}>{`0${NBSP}%`}</text>
              <text x={f2(fin / 2)} y={72} textAnchor="middle" className={TEXTO_DEL_EJE}>{`50${NBSP}%`}</text>
              <text x={f2(fin)} y={72} textAnchor="end" className={TEXTO_DEL_EJE}>{`100${NBSP}%`}</text>
              <text data-cifra="" x={ancho} y={46} textAnchor="end" className="fill-tablero-tinta text-[28px]">
                {cifra}
              </text>
            </Dibujo>
          );
        }}
      </Medida>
      {(estado !== null || distancia !== null) && (
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-[1.4] text-tablero-tinta">
          {estado !== null && <EstadoDeLaMeta estado={estado} />}
          {distancia !== null && <span>{distancia}</span>}
        </p>
      )}
      {lineas.map((l) => (
        <p key={l} className="text-[13px] leading-[1.4] text-tablero-tinta">
          {l}
        </p>
      ))}
      {meta === null && avisoDeMetas ? <p className="text-[13px] leading-[1.4] text-tablero-tinta">{avisoDeMetas}</p> : null}
      <TablaOculta nombre={nombre} columnas={["Medida", "Valor"]} filas={filasOcultas} />
    </div>
  );
}
