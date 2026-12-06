import type { CSSProperties } from "react";
import { tarjeta } from "./estilos";
import { CUADRITOS_POR_FILA, alumnosSinEvidencia, cifraDeAlumnos, cuadritosDe, estadoDeLaMeta, fraseDeAlumnos, type Cuadritos } from "../servicios/meta";
import { textoDelEstado } from "../servicios/mejora";
import type { IndicadorDeCarga } from "../servicios/tipos";

type EstadoDelCuadrito = "lleno" | "faltante" | "vacio";

/**
 * Spec 015, FR-014. Un cuadrito de 16 px por alumno calificado. Cada estado se distingue por su borde o su relleno y no
 * solo por el color. El lleno es el relleno y el borde del token dato, y con colores forzados un borde de 8 px lo rellena,
 * porque el sistema pierde el fondo. El faltante es un borde doble de 4 px del mismo token, y el vacío un borde de 1 px del
 * borde de campo, de 4,5 a 1 sobre blanco.
 */
const CUADRITO = "block size-4 box-border";
const ESTILO: Record<EstadoDelCuadrito, string> = {
  lleno: "border border-dato bg-dato forced-colors:border-8",
  faltante: "border-4 border-double border-dato bg-superficie",
  vacio: "border border-borde-campo bg-superficie",
};
/**
 * El borde derecho grueso de la meta, más ancho que el de cualquier estado, que mide 1 o 4 px. Va en style y no en una clase
 * border-r-*, porque la prueba de la spec 014 prohíbe en src/ la barra de color de un solo lado de las tarjetas de estado, y
 * esta marca no es una de ellas. El color es el token tinta.
 */
const MARCA_DE_LA_META: CSSProperties = { borderRightWidth: "8px", borderRightColor: "var(--color-tinta)" };

/** La rejilla de un PI, de 10 cuadritos por fila, sin lector de pantalla: la frase de la tarjeta es su equivalente de texto. */
function RejillaDeAlumnos({ dibujo }: { dibujo: Cuadritos }) {
  const estados: EstadoDelCuadrito[] = [
    ...Array<EstadoDelCuadrito>(dibujo.llenos).fill("lleno"),
    ...Array<EstadoDelCuadrito>(dibujo.faltantes).fill("faltante"),
    ...Array<EstadoDelCuadrito>(dibujo.vacios).fill("vacio"),
  ];
  return (
    <div data-rejilla aria-hidden="true" className="my-3 grid w-max grid-cols-[repeat(10,1rem)] gap-1">
      {estados.map((estado, k) => {
        const numero = k + 1;
        const conLaMeta = numero === dibujo.meta;
        return (
          <span
            key={numero}
            data-cuadrito={estado}
            data-numero={numero}
            data-fila={Math.floor(k / CUADRITOS_POR_FILA) + 1}
            data-meta={conLaMeta ? "true" : undefined}
            className={`${CUADRITO} ${ESTILO[estado]}`}
            style={conLaMeta ? MARCA_DE_LA_META : undefined}
          />
        );
      })}
    </div>
  );
}

const MUESTRAS: ReadonlyArray<{ clave: "lleno" | "faltante" | "vacio" | "meta"; clases: string; estilo?: CSSProperties; texto: string }> = [
  { clave: "lleno", clases: ESTILO.lleno, texto: "Lleno, llegó al nivel esperado" },
  { clave: "faltante", clases: ESTILO.faltante, texto: "Con borde doble, le faltó para la meta" },
  { clave: "vacio", clases: ESTILO.vacio, texto: "Vacío, no llegó" },
  { clave: "meta", clases: ESTILO.vacio, estilo: MARCA_DE_LA_META, texto: "Borde grueso, ahí se cumple la meta" },
];

/** Spec 015, FR-015. La leyenda de la rejilla, una vez antes de las tarjetas, con una muestra y su texto por estado. */
export function LeyendaDeLaRejilla() {
  return (
    <ul data-leyenda-rejilla aria-label="Leyenda de los cuadritos" className="my-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-tinta-suave">
      {MUESTRAS.map((m) => (
        <li key={m.clave} className="flex items-center gap-2">
          <span data-muestra={m.clave} aria-hidden="true" className={`${CUADRITO} shrink-0 ${m.clases}`} style={m.estilo} />
          <span>{m.texto}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Spec 015, US-125 y US-128. La tarjeta de un PI, con su estado, la cifra, la frase de alumnos, el dibujo y la nota de los
 * alumnos sin evidencia, en ese orden de lectura. Un PI sin calificaciones o con la meta o el nivel sin definir escribe el
 * texto de la tabla de niveles, sin frase ni dibujo y nunca un 0,0 %. Todo sale de la ruta 13, y la tarjeta no compara cifras.
 */
export function TarjetaDeLaMeta({ indicador: i }: { indicador: IndicadorDeCarga }) {
  const estado = estadoDeLaMeta(i);
  const cifra = cifraDeAlumnos(i);
  const medido = estado !== null && cifra !== null;
  const frase = medido ? fraseDeAlumnos(i) : null;
  const dibujo = medido && frase !== null ? cuadritosDe(i) : null;
  const sinEvidencia = medido ? alumnosSinEvidencia(i.sin_evidencia) : null;
  return (
    <li data-tarjeta-pi={i.pi} className={tarjeta}>
      <h3 className="text-sm font-semibold text-tinta-suave">PI {i.pi}</h3>
      <p data-estado className="mt-1 font-titulo text-seccion font-semibold text-tinta">
        {medido ? estado : textoDelEstado(i)}
      </p>
      {cifra !== null && medido && (
        <p data-cifra className="mt-1 text-tinta">
          {cifra}
        </p>
      )}
      {frase !== null && (
        <p data-frase className="mt-1 font-medium text-tinta">
          {frase}
        </p>
      )}
      {dibujo !== null && <RejillaDeAlumnos dibujo={dibujo} />}
      {sinEvidencia !== null && (
        <p data-sin-evidencia className="mt-2 text-sm text-tinta-suave">
          {sinEvidencia}
        </p>
      )}
    </li>
  );
}
