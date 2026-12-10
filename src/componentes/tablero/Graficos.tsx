// Spec 011, AD-243. Los gráficos del tablero, dibujados a mano en SVG (sin bibliotecas) con las medidas de
// design-system/abet-ulima/pages/tableros.md. Cada uno es un `svg` con `role="img"` nombrado por el título de su visual y lleva debajo
// una tabla `sr-only` con las mismas cifras que dibuja. Los tamaños de texto son de píxeles y no escalan con el lienzo.
import type { ReactNode } from "react";
import { textoDeMarca, ejeAjustado, ejeDesdeCero, enDosLineas } from "./ejes";
import { Leyenda, SinDatos, type ElementoDeLeyenda } from "./Visual";
import { Medido, useTamano } from "./Lienzo";

/** Cómo se dibuja la serie `i`: su relleno, el trazo de sus líneas y, si el relleno no llega a 3 a 1 contra el fondo, un borde de 1 px. */
export interface EstiloDeSerie {
  relleno: string;
  trazo: string;
  borde?: string;
}

/**
 * Las series, en el orden de dataColors del tema Frontier del .pbix (tableros.md, sección 2). Las clases van escritas enteras para que
 * Tailwind las encuentre. La serie dos, la cinco y de la siete a la doce no llegan a 3 a 1 contra el fondo (WCAG 1.4.11) y llevan un
 * borde de 1 px de un token que sí llega, comprobado en `paresDeComponente` de src/componentes/estilos.ts. Ninguna usa opacidad.
 */
const SERIES: readonly EstiloDeSerie[] = [
  { relleno: "fill-tablero-serie-1", trazo: "stroke-tablero-serie-1" },
  { relleno: "fill-tablero-serie-2", trazo: "stroke-tablero-serie-2-borde", borde: "stroke-tablero-serie-2-borde" },
  { relleno: "fill-tablero-serie-3", trazo: "stroke-tablero-serie-3" },
  { relleno: "fill-tablero-serie-4", trazo: "stroke-tablero-serie-4" },
  { relleno: "fill-tablero-serie-5", trazo: "stroke-tablero-serie-5-borde", borde: "stroke-tablero-serie-5-borde" },
  { relleno: "fill-tablero-serie-6", trazo: "stroke-tablero-serie-6" },
  { relleno: "fill-tablero-serie-7", trazo: "stroke-tablero-serie-7-borde", borde: "stroke-tablero-serie-7-borde" },
  { relleno: "fill-tablero-serie-8", trazo: "stroke-tablero-serie-8-borde", borde: "stroke-tablero-serie-8-borde" },
  { relleno: "fill-tablero-serie-9", trazo: "stroke-tablero-serie-9-borde", borde: "stroke-tablero-serie-9-borde" },
  { relleno: "fill-tablero-serie-10", trazo: "stroke-tablero-serie-10-borde", borde: "stroke-tablero-serie-10-borde" },
  { relleno: "fill-tablero-serie-11", trazo: "stroke-tablero-serie-11-borde", borde: "stroke-tablero-serie-11-borde" },
  { relleno: "fill-tablero-serie-12", trazo: "stroke-tablero-serie-12-borde", borde: "stroke-tablero-serie-12-borde" },
];

/** La serie `i`; pasada la doce, los colores vuelven a empezar. */
export function estiloDeSerie(i: number): EstiloDeSerie {
  return SERIES[i % SERIES.length];
}

/** Con colores forzados el sistema pinta el relleno de un solo color, así que cada marca conserva su contorno de 1 px en el texto. */
const COLORES_FORZADOS = "forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:1]";

export function elementoDeLeyenda(nombre: string, i: number): ElementoDeLeyenda {
  const e = estiloDeSerie(i);
  return { nombre, relleno: e.relleno, borde: e.borde };
}

const TEXTO_EJE = "fill-tablero-tinta-suave text-[12px]";
const TEXTO_ETIQUETA = "fill-tablero-tinta text-[12px]";
/** Ancho medio de un carácter de Verdana a 12 px, para calcular cuánto cabe. */
const ANCHO_CARACTER = 7.3;
/** Ancho de un dígito de Verdana a 12 px (0,636 em), el carácter más ancho de un rótulo de datos como «2 (66,67 %)». */
const ANCHO_DIGITO = 7.6;

function TablaParaElLector({ nombre, columnas, filas }: { nombre: string; columnas: readonly string[]; filas: readonly (readonly (string | number)[])[] }) {
  // El `sr-only` va en un div y no en la tabla: una tabla ignora el ancho de 1 px y su contenido ensancharía la página a 375 px.
  return (
    <div className="sr-only">
      <table>
        <caption>{nombre}</caption>
        <thead>
          <tr>
            {columnas.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={String(fila[0])}>
              <th scope="row">{fila[0]}</th>
              {fila.slice(1).map((celda, i) => (
                <td key={columnas[i + 1]}>{celda}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Svg({ ancho, alto, idTitulo, children }: { ancho: number; alto: number; idTitulo: string; children: ReactNode }) {
  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-labelledby={idTitulo} className="block">
      {children}
    </svg>
  );
}

const aDecimal = (centesimas: number) => centesimas / 100;
const textoCentesimas = (c: number) => (c / 100).toFixed(2).replace(".", ",");

// --- Columnas agrupadas ---

export interface CategoriaDeColumnas {
  nombre: string;
  /** Un valor por serie, en centésimas, o null si la serie no tiene dato. */
  valores: (number | null)[];
}

/** El gráfico de columnas agrupadas: una columna por serie dentro de cada categoría, con el eje desde 0 en enteros. */
export function GraficoDeColumnas({
  idTitulo: id,
  nombre,
  categorias,
  series,
  unidad,
}: {
  idTitulo: string;
  nombre: string;
  categorias: readonly CategoriaDeColumnas[];
  series: readonly string[];
  unidad: string;
}) {
  if (categorias.length === 0) return <SinDatos />;
  const maximo = Math.max(...categorias.flatMap((c) => c.valores.filter((v): v is number => v !== null)).map(aDecimal), 0);
  const eje = ejeDesdeCero(maximo);
  return (
    <>
      <Medido nombre={`${nombre}, desplazable`} anchoMinimo={Math.max(520, categorias.length * 64 + 48)}>
        {(ancho, alto) => {
          const izq = 32;
          const arriba = 8;
          const abajo = 48;
          const anchoUtil = ancho - izq - 8;
          const altoUtil = alto - arriba - abajo;
          const banda = anchoUtil / categorias.length;
          const anchoDeColumna = Math.min((banda * 0.7) / series.length, 56);
          const y = (v: number) => arriba + altoUtil - (v / eje.maximo) * altoUtil;
          const maxCaracteres = Math.max(Math.floor((banda - 4) / ANCHO_CARACTER), 5);
          return (
            <Svg ancho={ancho} alto={alto} idTitulo={id}>
              {eje.marcas.map((m) => (
                <g key={m}>
                  <line x1={izq} x2={ancho - 8} y1={y(m)} y2={y(m)} strokeWidth="1" className="stroke-tablero-rejilla" />
                  <text x={izq - 6} y={y(m) + 4} textAnchor="end" className={TEXTO_EJE}>
                    {textoDeMarca(m, eje.paso)}
                  </text>
                </g>
              ))}
              {categorias.map((c, i) => {
                const centro = izq + banda * (i + 0.5);
                const inicio = centro - (anchoDeColumna * series.length) / 2;
                const lineas = enDosLineas(c.nombre, maxCaracteres);
                return (
                  <g key={c.nombre}>
                    <title>{c.nombre}</title>
                    {c.valores.map((v, k) => {
                      if (v === null) return null;
                      const e = estiloDeSerie(k);
                      return (
                        <rect
                          key={series[k]}
                          x={inicio + k * anchoDeColumna}
                          y={y(aDecimal(v))}
                          width={anchoDeColumna}
                          height={Math.max(y(0) - y(aDecimal(v)), 0)}
                          data-serie={series[k]}
                          data-valor={aDecimal(v)}
                          strokeWidth={e.borde ? 1 : 0}
                          className={`${e.relleno} ${e.borde ?? ""} ${COLORES_FORZADOS}`}
                        />
                      );
                    })}
                    {lineas.map((l, k) =>
                      l === undefined ? null : (
                        <text key={l} x={centro} y={y(0) + 16 + k * 14} textAnchor="middle" className={TEXTO_EJE}>
                          {l}
                        </text>
                      ),
                    )}
                  </g>
                );
              })}
            </Svg>
          );
        }}
      </Medido>
      <Leyenda elementos={series.map((s, i) => elementoDeLeyenda(s, i))} />
      <TablaParaElLector
        nombre={`${nombre}, cifras`}
        columnas={[unidad, ...series]}
        filas={categorias.map((c) => [c.nombre, ...c.valores.map((v) => (v === null ? "Sin dato" : textoCentesimas(v)))])}
      />
    </>
  );
}

// --- Área y líneas con marcadores ---

export interface SerieDeLineas {
  nombre: string;
  valores: (number | null)[];
  /** Dibuja el área bajo la línea, en la misma serie al 40 %. */
  area?: boolean;
}

/**
 * El gráfico de área y el de líneas con marcadores: un punto por categoría en el orden dado, con el eje y ajustado a los datos, que no
 * parte de 0. Con una sola categoría no hay línea ni área, solo el marcador, como en el tablero.
 */
export function GraficoDeLineas({
  idTitulo: id,
  nombre,
  categorias,
  series,
  formatoDeValor,
  unidad,
  conLeyenda,
  conteo,
}: {
  idTitulo: string;
  nombre: string;
  categorias: readonly string[];
  series: readonly SerieDeLineas[];
  formatoDeValor: (v: number) => string;
  unidad: string;
  conLeyenda: boolean;
  /** Las series son conteos de alumnos: el eje parte de 0 y su paso es un entero. Sin decirlo, lo son si ninguna serie lleva área. */
  conteo?: boolean;
}) {
  const todos = series.flatMap((s) => s.valores.filter((v): v is number => v !== null));
  if (categorias.length === 0 || todos.length === 0) return <SinDatos />;
  const eje = ejeAjustado(todos, { conteo: conteo ?? !series.some((s) => s.area) });
  return (
    <>
      <Medido nombre={`${nombre}, desplazable`} anchoMinimo={Math.max(480, categorias.length * 56 + 48)}>
        {(ancho, alto) => {
          const marcas = eje.marcas.map((m) => textoDeMarca(m, eje.paso));
          const izq = Math.max(...marcas.map((m) => m.length)) * ANCHO_CARACTER + 16;
          const arriba = 12;
          const abajo = 28;
          const anchoUtil = ancho - izq - 12;
          const altoUtil = alto - arriba - abajo;
          const banda = anchoUtil / categorias.length;
          const x = (i: number) => izq + banda * (i + 0.5);
          const y = (v: number) => arriba + altoUtil - ((v - eje.minimo) / (eje.maximo - eje.minimo)) * altoUtil;
          return (
            <Svg ancho={ancho} alto={alto} idTitulo={id}>
              {eje.marcas.map((m, i) => (
                <g key={m}>
                  <line x1={izq} x2={ancho - 12} y1={y(m)} y2={y(m)} strokeWidth="1" className="stroke-tablero-rejilla" />
                  <text x={izq - 8} y={y(m) + 4} textAnchor="end" className={TEXTO_EJE}>
                    {marcas[i]}
                  </text>
                </g>
              ))}
              {categorias.map((c, i) => (
                <text key={c} x={x(i)} y={arriba + altoUtil + 18} textAnchor="middle" className={TEXTO_EJE}>
                  {c}
                </text>
              ))}
              {series.map((s, k) => {
                const e = estiloDeSerie(k);
                const puntos = s.valores.flatMap((v, i) => (v === null ? [] : [{ i, v }]));
                const trazo = puntos.map((p) => `${x(p.i)},${y(p.v)}`).join(" ");
                return (
                  <g key={s.nombre}>
                    {puntos.length > 1 && s.area && (
                      <polygon
                        points={`${x(puntos[0].i)},${y(eje.minimo)} ${trazo} ${x(puntos[puntos.length - 1].i)},${y(eje.minimo)}`}
                        fillOpacity="0.4"
                        className={e.relleno}
                      />
                    )}
                    {puntos.length > 1 && <polyline points={trazo} fill="none" strokeWidth="2" className={`${e.trazo} forced-colors:stroke-[CanvasText]`} />}
                    {puntos.map((p) => (
                      <circle
                        key={p.i}
                        cx={x(p.i)}
                        cy={y(p.v)}
                        r="3"
                        data-serie={s.nombre}
                        data-periodo={categorias[p.i]}
                        data-valor={p.v}
                        strokeWidth={e.borde ? 1 : 0}
                        className={`${e.relleno} ${e.borde ?? ""} forced-colors:fill-[CanvasText] forced-colors:stroke-[CanvasText]`}
                      />
                    ))}
                  </g>
                );
              })}
            </Svg>
          );
        }}
      </Medido>
      {conLeyenda && <Leyenda elementos={series.map((s, k) => elementoDeLeyenda(s.nombre, k))} />}
      <TablaParaElLector
        nombre={`${nombre}, cifras`}
        columnas={[unidad, ...series.map((s) => s.nombre)]}
        filas={categorias.map((c, i) => [c, ...series.map((s) => (s.valores[i] === null || s.valores[i] === undefined ? "Sin dato" : formatoDeValor(s.valores[i]!)))])}
      />
    </>
  );
}

// --- Barras horizontales apiladas ---

export interface FilaDeBarras {
  nombre: string;
  a: number;
  b: number;
}

/** Una barra horizontal por categoría con el tramo de la serie uno y el de la serie dos, y el eje de conteo abajo. */
export function GraficoDeBarrasApiladas({
  idTitulo: id,
  nombre,
  filas,
  nombreA,
  nombreB,
  unidad,
}: {
  idTitulo: string;
  nombre: string;
  filas: readonly FilaDeBarras[];
  nombreA: string;
  nombreB: string;
  unidad: string;
}) {
  if (filas.length === 0) return <SinDatos />;
  const maximo = Math.max(...filas.map((f) => f.a + f.b), 1);
  const eje = ejeDesdeCero(maximo);
  return (
    <>
      <Medido nombre={`${nombre}, desplazable`} anchoMinimo={Math.max(480, 120)}>
        {(ancho, alto) => {
          const izq = Math.max(...filas.map((f) => f.nombre.length)) * ANCHO_CARACTER + 16;
          const arriba = 8;
          const abajo = 28;
          const anchoUtil = ancho - izq - 12;
          const altoUtil = alto - arriba - abajo;
          const banda = altoUtil / filas.length;
          const alturaDeBarra = Math.min(banda * 0.6, 32);
          const x = (v: number) => izq + (v / eje.maximo) * anchoUtil;
          return (
            <Svg ancho={ancho} alto={alto} idTitulo={id}>
              {eje.marcas.map((m) => (
                <g key={m}>
                  <line x1={x(m)} x2={x(m)} y1={arriba} y2={arriba + altoUtil} strokeWidth="1" className="stroke-tablero-rejilla" />
                  <text x={x(m)} y={arriba + altoUtil + 18} textAnchor="middle" className={TEXTO_EJE}>
                    {textoDeMarca(m, eje.paso)}
                  </text>
                </g>
              ))}
              {filas.map((f, i) => {
                const yBarra = arriba + banda * i + (banda - alturaDeBarra) / 2;
                const ea = estiloDeSerie(0);
                const eb = estiloDeSerie(1);
                return (
                  <g key={f.nombre}>
                    <text x={izq - 8} y={yBarra + alturaDeBarra / 2 + 4} textAnchor="end" className={TEXTO_EJE}>
                      {f.nombre}
                    </text>
                    {f.a > 0 && (
                      <rect x={x(0)} y={yBarra} width={Math.max(x(f.a) - x(0) - (f.b > 0 ? 1 : 0), 0)} height={alturaDeBarra} data-serie="a" data-valor={f.a} className={`${ea.relleno} ${COLORES_FORZADOS}`} strokeWidth="0" />
                    )}
                    {f.b > 0 && (
                      <rect
                        x={x(f.a) + (f.a > 0 ? 0.5 : 0)}
                        y={yBarra + 0.5}
                        width={Math.max(x(f.a + f.b) - x(f.a) - (f.a > 0 ? 1 : 0), 0)}
                        height={alturaDeBarra - 1}
                        data-serie="b"
                        data-valor={f.b}
                        strokeWidth="1"
                        className={`${eb.relleno} ${eb.borde} ${COLORES_FORZADOS}`}
                      />
                    )}
                  </g>
                );
              })}
            </Svg>
          );
        }}
      </Medido>
      <Leyenda elementos={[elementoDeLeyenda(nombreA, 0), elementoDeLeyenda(nombreB, 1)]} />
      <TablaParaElLector nombre={`${nombre}, cifras`} columnas={[unidad, nombreA, nombreB]} filas={filas.map((f) => [f.nombre, f.a, f.b])} />
    </>
  );
}

// --- Barra apilada al 100 % ---

export interface FilaAlCien {
  /** Sin nombre, la barra es una sola y no lleva rótulo a la izquierda. */
  nombre?: string;
  /** Sin dato (null) no se dibuja como 0: la fila sin ningún dato no tiene barra, y la tabla del lector dice «Sin dato». */
  a: number | null;
  b: number | null;
}

const porcentajeDe = (parte: number, total: number): number => Math.round((parte * 10000) / total) / 100;

const GROSOR_AL_CIEN = 8;
/** El aire mínimo de una barra al 100 % por encima y por debajo, sumado: con él, cada fila ocupa al menos 14 px. */
const AIRE_AL_CIEN = 6;
const ALTO_DEL_EJE = 24;

/**
 * La barra delgada al 100 %: un tramo de la serie uno y otro de la serie dos, con el eje 0 %, 50 % y 100 % si `conEje` y la leyenda
 * abajo. Cada fila tiene un alto mínimo: si la caja es más baja, la región se desplaza hacia abajo y la barra nunca se recorta.
 */
export function BarraAlCien({
  idTitulo: id,
  nombre,
  filas,
  nombreA,
  nombreB,
  unidad,
  conEje = true,
}: {
  idTitulo: string;
  nombre: string;
  filas: readonly FilaAlCien[];
  nombreA: string;
  nombreB: string;
  unidad: string;
  /** Con eje, «0 %, 50 % y 100 %» abajo. Sin eje, como en P10 del tablero, la barra usa todo el alto. */
  conEje?: boolean;
}) {
  const conDatos = filas.flatMap((f) => ((f.a ?? 0) + (f.b ?? 0) > 0 ? [{ nombre: f.nombre, a: f.a ?? 0, b: f.b ?? 0 }] : []));
  if (conDatos.length === 0) return <SinDatos />;
  const abajo = conEje ? ALTO_DEL_EJE : 0;
  return (
    <>
      <Medido nombre={`${nombre}, desplazable`} altoMinimo={abajo + (GROSOR_AL_CIEN + AIRE_AL_CIEN) * conDatos.length}>
        {(ancho, alto) => {
          const izq = conDatos.some((f) => f.nombre) ? Math.max(...conDatos.map((f) => (f.nombre ?? "").length)) * ANCHO_CARACTER + 16 : 12;
          const anchoUtil = ancho - izq - 24;
          const banda = (alto - abajo) / conDatos.length;
          const grosor = GROSOR_AL_CIEN;
          const ea = estiloDeSerie(0);
          const eb = estiloDeSerie(1);
          return (
            <Svg ancho={ancho} alto={alto} idTitulo={id}>
              {(conEje ? [0, 50, 100] : []).map((p) => (
                <text key={p} x={izq + (p / 100) * anchoUtil} y={alto - 6} textAnchor={p === 0 ? "start" : p === 100 ? "end" : "middle"} className={TEXTO_EJE}>
                  {`${p} %`}
                </text>
              ))}
              {conDatos.map((f, i) => {
                const total = f.a + f.b;
                const pa = porcentajeDe(f.a, total);
                const y = banda * i + (banda - grosor) / 2;
                const anchoA = (f.a / total) * anchoUtil;
                return (
                  <g key={f.nombre ?? "barra"}>
                    {f.nombre && (
                      <text x={izq - 8} y={y + grosor + 3} textAnchor="end" className={TEXTO_EJE}>
                        {f.nombre}
                      </text>
                    )}
                    {f.a > 0 && (
                      <rect x={izq} y={y} width={Math.max(anchoA - (f.b > 0 ? 1 : 0), 0)} height={grosor} data-serie="aprobados" data-valor={f.a} data-porcentaje={pa} strokeWidth="0" className={`${ea.relleno} ${COLORES_FORZADOS}`} />
                    )}
                    {f.b > 0 && (
                      <rect
                        x={izq + anchoA + (f.a > 0 ? 0.5 : 0)}
                        y={y + 0.5}
                        width={Math.max(anchoUtil - anchoA - (f.a > 0 ? 1 : 0), 0)}
                        height={grosor - 1}
                        data-serie="desaprobados"
                        data-valor={f.b}
                        data-porcentaje={porcentajeDe(f.b, total)}
                        strokeWidth="1"
                        className={`${eb.relleno} ${eb.borde} ${COLORES_FORZADOS}`}
                      />
                    )}
                  </g>
                );
              })}
            </Svg>
          );
        }}
      </Medido>
      <Leyenda elementos={[elementoDeLeyenda(nombreA, 0), elementoDeLeyenda(nombreB, 1)]} />
      <TablaParaElLector
        nombre={`${nombre}, cifras`}
        columnas={[unidad, nombreA, nombreB]}
        filas={filas.map((f, i) => [f.nombre ?? `Total ${i + 1}`, f.a ?? "Sin dato", f.b ?? "Sin dato"])}
      />
    </>
  );
}

// --- Torta ---

export interface Rebanada {
  nombre: string;
  valor: number;
  /** El rótulo de datos, «3 (16,67 %)». */
  rotulo: string;
}

/** Lo que mide la línea guía y la sangría del texto desde el borde de la torta: 14 + 14 px de línea y 4 px hasta el rótulo. */
const SALIDA_DEL_ROTULO = 32;
/** Lo mínimo que debe quedarle a la torta con la leyenda al lado; con menos, la leyenda pasa debajo. */
const ANCHO_MINIMO_DE_TORTA = 320;

/**
 * La torta con rótulos de datos unidos por una línea guía. El radio sale del ancho real del rótulo más largo, para que ninguno se corte,
 * y la leyenda va a la derecha mientras a la torta le queden 320 px, y debajo si no.
 */
export function GraficoCircular({
  idTitulo: id,
  nombre,
  rebanadas,
  unidad,
}: {
  idTitulo: string;
  nombre: string;
  rebanadas: readonly Rebanada[];
  unidad: string;
}) {
  const marco = useTamano({ ancho: 640, alto: 300 });
  const total = rebanadas.reduce((s, r) => s + r.valor, 0);
  if (total === 0) return <SinDatos />;
  const anchoDeLeyenda = Math.max(...rebanadas.map((r) => r.nombre.length)) * ANCHO_CARACTER + 8 + 4 + 16;
  const alLado = marco.ancho - anchoDeLeyenda >= ANCHO_MINIMO_DE_TORTA;
  const largoDelRotulo = Math.max(...rebanadas.filter((r) => r.valor > 0).map((r) => r.rotulo.length)) * ANCHO_DIGITO;
  return (
    <div
      ref={marco.ref}
      data-torta=""
      data-disposicion={alLado ? "al-lado" : "debajo"}
      className={`flex min-h-0 flex-1 ${alLado ? "gap-4" : "flex-col gap-2"}`}
    >
      <Medido nombre={`${nombre}, desplazable`}>
        {(ancho, alto) => {
          const cx = ancho / 2;
          const cy = alto / 2;
          // Un radio de 12 px como piso evita una tajada sin tamaño; solo se alcanza con menos de unos 260 px de ancho.
          const radio = Math.max(Math.min(alto / 2 - 24, ancho / 2 - SALIDA_DEL_ROTULO - largoDelRotulo), 12);
          let inicio = -Math.PI / 2;
          return (
            <Svg ancho={ancho} alto={alto} idTitulo={id}>
              {rebanadas.map((r, i) => {
                if (r.valor === 0) return null;
                const e = estiloDeSerie(i);
                const barrido = (r.valor / total) * Math.PI * 2;
                const fin = inicio + barrido;
                const medio = inicio + barrido / 2;
                const punto = (a: number, rad: number) => [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
                const [x1, y1] = punto(inicio, radio);
                const [x2, y2] = punto(fin, radio);
                const [bx, by] = punto(medio, radio);
                const [ex, ey] = punto(medio, radio + 14);
                const derecha = Math.cos(medio) >= 0;
                const xr = ex + (derecha ? 14 : -14);
                inicio = fin;
                return (
                  <g key={r.nombre}>
                    {rebanadas.filter((o) => o.valor > 0).length === 1 ? (
                      <circle cx={cx} cy={cy} r={radio} data-serie={r.nombre} data-valor={r.valor} strokeWidth="1" className={`${e.relleno} ${e.borde ?? "stroke-tablero-fondo"} ${COLORES_FORZADOS}`} />
                    ) : (
                      <path
                        d={`M${cx},${cy} L${x1},${y1} A${radio},${radio} 0 ${barrido > Math.PI ? 1 : 0} 1 ${x2},${y2} Z`}
                        data-serie={r.nombre}
                        data-valor={r.valor}
                        strokeWidth="1"
                        className={`${e.relleno} ${e.borde ?? "stroke-tablero-fondo"} ${COLORES_FORZADOS}`}
                      />
                    )}
                    <polyline points={`${bx},${by} ${ex},${ey} ${xr},${ey}`} fill="none" strokeWidth="1" className="stroke-tablero-tinta-suave" />
                    <text x={xr + (derecha ? 4 : -4)} y={ey + 4} textAnchor={derecha ? "start" : "end"} className={TEXTO_ETIQUETA}>
                      {r.rotulo}
                    </text>
                  </g>
                );
              })}
            </Svg>
          );
        }}
      </Medido>
      {/* Solo la leyenda se centra: el medidor se estira al alto de la caja, o la torta queda en una región de 0 px. */}
      <div className={alLado ? "shrink-0 self-center" : "shrink-0"}>
        <Leyenda vertical={alLado} elementos={rebanadas.map((r, i) => elementoDeLeyenda(r.nombre, i))} />
      </div>
      <TablaParaElLector nombre={`${nombre}, cifras`} columnas={[unidad, "Secciones"]} filas={rebanadas.map((r) => [r.nombre, r.rotulo])} />
    </div>
  );
}
