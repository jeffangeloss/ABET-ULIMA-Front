// Spec 026, T794 (US-348, US-349, US-351 a US-354 y US-361). Horizontal bar chart with target line: una fila por elemento, con la barra en
// `tablero-serie-1` sobre una pista de `tablero-marco`, la cifra a la derecha, el estado con ícono y texto, y una línea vertical en la
// meta que cruza todas las filas. Una fila puede ser hija de la de arriba (nivel 1: sangría y barra fina) y puede traer un texto final,
// como «faltan 3 alumnos con nivel 3 o 4». Las etiquetas son HTML sobre el dibujo, para que lleven su globo (AD-451) y se enfoquen con el teclado.
// El dibujo no sabe qué es una sección o un PI: recibe filas con sus textos y su estado, y solo calcula dónde caen.
import type { ReactNode } from "react";
import { EtiquetaConGlobo } from "./EtiquetaConGlobo";
import {
  COLORES_FORZADOS,
  COLUMNA_DE_CIFRA,
  COLUMNA_DE_DESCRIPCION,
  COLUMNA_DE_ESTADO,
  COLUMNA_DE_FALTANTES,
  Dibujo,
  LineaDeLaMeta,
  MarcaDeEstadoSvg,
  Medida,
  TEXTO_BAJO_META,
  TEXTO_DEL_EJE,
  TEXTO_EN_META,
  TEXTO_SIN_DATOS,
  TablaOculta,
  anchoDeTexto,
  f2,
  partir,
  textoDeEstado,
} from "./comun";
import type { FilaDeBarra, PropsDeBarrasConMeta } from "./tipos";

const SANGRIA = 16;
const SEPARACION = 10;
const BARRA_GRUESA = 16;
const BARRA_FINA = 8;
const LADO_DE_LA_MARCA = 18;
/** Debajo de esta pista el estado y el texto final pasan a una tercera línea y la barra ocupa todo el ancho. */
const PISTA_MINIMA = 140;
const NBSP = " ";

interface Caja {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface FilaDispuesta {
  fila: FilaDeBarra;
  fina: boolean;
  sangria: number;
  y: number;
  alto: number;
  centro: number;
  alturaDeBarra: number;
  /** El alto de la zona de la barra: el de la barra o, en una fila sin datos, el de su nota. */
  zona: number;
  etiqueta: Caja;
  cifraX: number;
  cifraY: number;
  estado: { x: number; y: number; escala: number } | null;
  derecha: { x: number; y: number } | null;
  nota: { x: number; arriba: number; lineas: string[] } | null;
}

interface Disposicion {
  filas: FilaDispuesta[];
  alto: number;
  x0: number;
  pista: number;
  fondo: number;
  /** Con la pista angosta cada fila pone su estado y su texto final en una línea propia, debajo de la barra. */
  compacto: boolean;
}

/** Dónde cae cada elemento de cada fila para un ancho dado. Es solo geometría: no mira qué dice ninguna cifra. */
function disponer(filas: readonly FilaDeBarra[], ancho: number, hayMeta: boolean): Disposicion {
  const fina = (f: FilaDeBarra) => f.nivel === 1;
  const pxEtiqueta = (f: FilaDeBarra) => (fina(f) ? 12 : 13);
  const mayor = (valores: number[]) => (valores.length === 0 ? 0 : Math.max(...valores));
  const etiquetaMasLarga = mayor(filas.map((f) => anchoDeTexto(f.etiqueta, pxEtiqueta(f)) + (fina(f) ? SANGRIA : 0)));
  const anchoDeEtiqueta = Math.min(Math.ceil(etiquetaMasLarga) + 2, Math.round(ancho * 0.4));
  const anchoDeCifra = mayor(filas.map((f) => anchoDeTexto(f.cifra, 13))) + 2;
  const conEstado = filas.some((f) => f.estado !== null);
  const anchoDeEstado = conEstado ? LADO_DE_LA_MARCA + 6 + Math.max(anchoDeTexto(TEXTO_EN_META, 12), anchoDeTexto(TEXTO_BAJO_META, 12)) : 0;
  const anchoDeDerecha = mayor(filas.map((f) => (f.derecha ? anchoDeTexto(f.derecha, 12) + 2 : 0)));
  const pistaAncha = ancho - anchoDeEtiqueta - 2 * SEPARACION - anchoDeCifra - (conEstado ? SEPARACION + anchoDeEstado : 0) - (anchoDeDerecha ? SEPARACION + anchoDeDerecha : 0);
  const compacto = pistaAncha < PISTA_MINIMA;
  const x0 = compacto ? 0 : anchoDeEtiqueta + SEPARACION;
  const pista = compacto ? Math.max(ancho - SEPARACION - anchoDeCifra, 60) : pistaAncha;
  const xDeCifra = x0 + pista + SEPARACION;
  const xDeEstado = xDeCifra + anchoDeCifra + SEPARACION;
  const xDeDerecha = xDeEstado + (conEstado ? anchoDeEstado + SEPARACION : 0);

  let y = hayMeta ? 26 : 8;
  const dispuestas = filas.map<FilaDispuesta>((fila) => {
    const esFina = fina(fila);
    const sangria = esFina ? SANGRIA : 0;
    const interlinea = esFina ? 15 : 16;
    const alturaDeBarra = esFina ? BARRA_FINA : BARRA_GRUESA;
    const anchoDelRotulo = compacto ? ancho - sangria : anchoDeEtiqueta - sangria;
    const lineasDeEtiqueta = partir(fila.etiqueta, anchoDelRotulo, pxEtiqueta(fila)).length;
    const lineasDeNota = fila.decimas === null && fila.nota ? partir(fila.nota, Math.max(pista - 16, 40), 12) : [];
    const zona = Math.max(alturaDeBarra, lineasDeNota.length * 15);
    const escala = esFina ? 0.78 : 1;
    const conTercera = compacto && (fila.estado !== null || !!fila.derecha);
    let alto: number;
    let centro: number;
    let etiqueta: Caja;
    if (compacto) {
      const altoDeEtiqueta = lineasDeEtiqueta * interlinea;
      alto = 6 + altoDeEtiqueta + 4 + zona + (conTercera ? 4 + LADO_DE_LA_MARCA * escala : 0) + 8;
      centro = y + 6 + altoDeEtiqueta + 4 + zona / 2;
      etiqueta = { left: sangria, top: y + 6, width: anchoDelRotulo, height: altoDeEtiqueta };
    } else {
      alto = esFina ? Math.max(28, lineasDeEtiqueta * interlinea + 8, zona + 12) : Math.max(36, lineasDeEtiqueta * interlinea + 10, zona + 14);
      centro = y + alto / 2;
      etiqueta = { left: sangria, top: y, width: anchoDelRotulo, height: alto };
    }
    const terceraY = centro + zona / 2 + 4;
    const estado = fila.estado === null ? null : compacto ? { x: sangria, y: terceraY, escala } : { x: xDeEstado, y: centro - 9 * escala, escala };
    const derecha = !fila.derecha
      ? null
      : compacto
        ? { x: sangria + (fila.estado !== null ? LADO_DE_LA_MARCA * escala + 6 + anchoDeTexto(textoDeEstado(fila.estado), 12) + SEPARACION : 0), y: terceraY + 9 * escala + 4 }
        : { x: xDeDerecha, y: centro + 4.5 };
    const dispuesta: FilaDispuesta = {
      fila,
      fina: esFina,
      sangria,
      y,
      alto,
      centro,
      alturaDeBarra,
      zona,
      etiqueta,
      cifraX: xDeCifra,
      cifraY: f2(centro + 4.5),
      estado,
      derecha,
      nota: lineasDeNota.length === 0 ? null : { x: x0 + 8, arriba: centro - (lineasDeNota.length * 15) / 2, lineas: lineasDeNota },
    };
    y += alto;
    return dispuesta;
  });
  return { filas: dispuestas, alto: y + 28, x0, pista, fondo: y, compacto };
}

/** Un valor en décimas de porcentaje a un ancho de pista; fuera de 0 a 100 % queda en el borde. */
const largoDe = (decimas: number, pista: number): number => f2((pista * Math.max(0, Math.min(1000, decimas))) / 1000);

export function BarrasConMeta({ idTitulo, nombre, columna, filas, meta }: PropsDeBarrasConMeta) {
  if (filas.length === 0) return null;
  const conFaltantes = filas.some((f) => f.derecha);
  const conDescripcion = filas.some((f) => f.descripcion);
  const columnas = [columna, COLUMNA_DE_CIFRA, COLUMNA_DE_ESTADO, ...(conFaltantes ? [COLUMNA_DE_FALTANTES] : []), ...(conDescripcion ? [COLUMNA_DE_DESCRIPCION] : [])];
  const filasOcultas = filas.map((f) => [
    f.etiqueta,
    f.decimas === null || f.cifra === "" ? TEXTO_SIN_DATOS : f.cifra,
    textoDeEstado(f.estado),
    ...(conFaltantes ? [f.derecha ?? "Ninguno"] : []),
    ...(conDescripcion ? [f.descripcion ?? ""] : []),
  ]);
  return (
    <div data-pieza-html="barras-con-meta">
      <Medida>
        {(ancho) => {
          const d = disponer(filas, ancho, meta !== null);
          const xMeta = meta === null ? 0 : f2(d.x0 + (d.pista * meta.decimas) / 1000);
          const anchoDeRotulo = meta === null ? 0 : anchoDeTexto(`Meta ${meta.texto}`, 12);
          const alFinal = xMeta + anchoDeRotulo / 2 > ancho;
          const etiquetas: ReactNode[] = d.filas.map((f) => (
            <div
              key={f.fila.clave}
              data-etiqueta-fila={f.fila.clave}
              style={{ left: f.etiqueta.left, top: f.etiqueta.top, width: f.etiqueta.width, height: f.etiqueta.height }}
              className={`absolute flex items-center text-tablero-tinta ${f.fina ? "text-[12px] leading-[15px]" : "text-[13px] leading-4"}`}
            >
              <EtiquetaConGlobo etiqueta={f.fila.etiqueta} descripcion={f.fila.descripcion} />
            </div>
          ));
          return (
            <>
              <Dibujo ancho={ancho} alto={d.alto} idTitulo={idTitulo} pieza="barras-con-meta">
                {d.filas.map((f, i) => {
                  const { fila } = f;
                  const { decimas } = fila;
                  const siguienteEsHija = d.filas[i + 1]?.fina === true;
                  return (
                    <g key={fila.clave} data-fila={fila.clave} data-estado={fila.estado ?? "sin-datos"}>
                      {i < d.filas.length - 1 && !siguienteEsHija && (
                        <line x1={0} x2={ancho} y1={f.y + f.alto} y2={f.y + f.alto} strokeWidth="1" className="stroke-tablero-rejilla" />
                      )}
                      {decimas !== null && (
                        <>
                          <rect data-pista="" x={d.x0} y={f2(f.centro - f.alturaDeBarra / 2)} width={f2(d.pista)} height={f.alturaDeBarra} strokeWidth="1" className={`fill-tablero-marco stroke-tablero-desplazamiento ${COLORES_FORZADOS}`} />
                          <rect data-barra="" data-decimas={decimas} x={d.x0} y={f2(f.centro - f.alturaDeBarra / 2)} width={largoDe(decimas, d.pista)} height={f.alturaDeBarra} className={`fill-tablero-serie-1 ${COLORES_FORZADOS}`} />
                        </>
                      )}
                      {f.nota !== null && (
                        <text x={f.nota.x} y={f2(f.nota.arriba + 11)} className={TEXTO_DEL_EJE}>
                          {f.nota.lineas.map((l, k) => (
                            <tspan key={l} x={f.nota!.x} dy={k === 0 ? 0 : 15}>
                              {l}
                            </tspan>
                          ))}
                        </text>
                      )}
                      {fila.cifra !== "" && (
                        <text data-cifra="" x={f.cifraX} y={f.cifraY} className={`fill-tablero-tinta ${f.fina ? "text-[12px]" : "text-[13px]"}`}>
                          {fila.cifra}
                        </text>
                      )}
                      {f.estado !== null && fila.estado !== null && (
                        <>
                          <MarcaDeEstadoSvg estado={fila.estado} x={f2(f.estado.x)} y={f2(f.estado.y)} escala={f.estado.escala} />
                          <text data-estado-texto="" x={f2(f.estado.x + LADO_DE_LA_MARCA * f.estado.escala + 6)} y={f2(f.estado.y + 9 * f.estado.escala + 4)} className="fill-tablero-tinta text-[12px]">
                            {textoDeEstado(fila.estado)}
                          </text>
                        </>
                      )}
                      {f.derecha !== null && fila.derecha && (
                        <text data-derecha="" x={f2(f.derecha.x)} y={f2(f.derecha.y)} className={TEXTO_DEL_EJE}>
                          {fila.derecha}
                        </text>
                      )}
                    </g>
                  );
                })}
                {meta !== null && (
                  <>
                    {d.compacto ? (
                      // Con el texto del estado debajo de cada barra, una sola línea lo cruzaría: la meta se marca en la zona de cada barra.
                      d.filas.map((f) => <LineaDeLaMeta key={f.fila.clave} x1={xMeta} x2={xMeta} y1={f2(f.centro - f.zona / 2 - 4)} y2={f2(f.centro + f.zona / 2 + 4)} />)
                    ) : (
                      <LineaDeLaMeta x1={xMeta} x2={xMeta} y1={20} y2={d.fondo + 2} />
                    )}
                    <text x={alFinal ? ancho : xMeta} y={12} textAnchor={alFinal ? "end" : "middle"} className={TEXTO_DEL_EJE}>
                      {`Meta ${meta.texto}`}
                    </text>
                  </>
                )}
                <line x1={d.x0} x2={f2(d.x0 + d.pista)} y1={d.fondo + 2} y2={d.fondo + 2} strokeWidth="1" className="stroke-tablero-desplazamiento" />
                <text x={d.x0} y={d.fondo + 18} className={TEXTO_DEL_EJE}>{`0${NBSP}%`}</text>
                <text x={f2(d.x0 + d.pista / 2)} y={d.fondo + 18} textAnchor="middle" className={TEXTO_DEL_EJE}>{`50${NBSP}%`}</text>
                <text x={f2(d.x0 + d.pista)} y={d.fondo + 18} textAnchor="end" className={TEXTO_DEL_EJE}>{`100${NBSP}%`}</text>
              </Dibujo>
              {etiquetas}
            </>
          );
        }}
      </Medida>
      <TablaOculta nombre={nombre} columnas={columnas} filas={filasOcultas} />
    </div>
  );
}
