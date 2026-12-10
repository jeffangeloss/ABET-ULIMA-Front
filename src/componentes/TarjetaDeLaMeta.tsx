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
// --b es el ancho del borde de cada estado, que la barra de la meta suma a su distancia porque se mide desde el borde interior.
const ESTILO: Record<EstadoDelCuadrito, string> = {
  lleno: "border border-dato bg-dato [--b:1px] forced-colors:border-8 forced-colors:[--b:8px]",
  faltante: "border-4 border-double border-dato bg-superficie [--b:4px]",
  vacio: "border border-borde-campo bg-superficie [--b:1px]",
};

/**
 * La marca de la meta, una barra de tinta de 4 px en el hueco de 10 px a la derecha del cuadrito, con 3 px de blanco a cada
 * lado, y 3 px más alta que él arriba y abajo. Es una pieza propia y no un borde del cuadrito, así que se ve igual sobre un
 * lleno, un faltante o un vacío (la guardia de la spec 014 prohíbe además la barra de un solo lado). Con colores forzados
 * conserva su relleno con CanvasText, porque el sistema quita los fondos.
 */
function MarcaDeLaMeta() {
  return (
    <span
      data-marca-meta
      aria-hidden="true"
      className="absolute right-[calc(-7px-var(--b))] top-[calc(-3px-var(--b))] bottom-[calc(-3px-var(--b))] block w-1 bg-tinta forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText]"
    />
  );
}

/** La rejilla de un PI, de 10 cuadritos por fila, sin lector de pantalla: la frase de la tarjeta es su equivalente de texto. */
function RejillaDeAlumnos({ dibujo }: { dibujo: Cuadritos }) {
  const estados: EstadoDelCuadrito[] = [
    ...Array<EstadoDelCuadrito>(dibujo.llenos).fill("lleno"),
    ...Array<EstadoDelCuadrito>(dibujo.faltantes).fill("faltante"),
    ...Array<EstadoDelCuadrito>(dibujo.vacios).fill("vacio"),
  ];
  return (
    <div data-rejilla aria-hidden="true" className="my-3 grid w-max grid-cols-[repeat(10,1rem)] gap-x-2.5 gap-y-2">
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
            className={`${CUADRITO} ${ESTILO[estado]}${conLaMeta ? " relative" : ""}`}
          >
            {conLaMeta && <MarcaDeLaMeta />}
          </span>
        );
      })}
    </div>
  );
}

const MUESTRAS: ReadonlyArray<{ clave: "lleno" | "faltante" | "vacio" | "meta"; clases: string; texto: string }> = [
  { clave: "lleno", clases: ESTILO.lleno, texto: "Alumno que llegó al nivel esperado" },
  { clave: "faltante", clases: ESTILO.faltante, texto: "Alumno que a la sección le faltó para llegar a la meta" },
  { clave: "vacio", clases: ESTILO.vacio, texto: "Otro alumno que no llegó al nivel esperado" },
  // La muestra de la meta es un cuadrito vacío con su barra, y su margen deja la barra lejos del texto.
  { clave: "meta", clases: `${ESTILO.vacio} relative mr-2`, texto: "Alumno con el que la sección llega a la meta" },
];

/** Spec 015, FR-015. La leyenda de la rejilla, una vez antes de las tarjetas, con una muestra y su texto por estado. */
export function LeyendaDeLaRejilla() {
  return (
    <ul data-leyenda-rejilla aria-label="Leyenda de los cuadritos" className="my-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-tinta-suave">
      {MUESTRAS.map((m) => (
        <li key={m.clave} className="flex items-center gap-2">
          <span data-muestra={m.clave} aria-hidden="true" className={`${CUADRITO} shrink-0 ${m.clases}`}>
            {m.clave === "meta" && <MarcaDeLaMeta />}
          </span>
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
  const dibujo = medido ? cuadritosDe(i) : null;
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
