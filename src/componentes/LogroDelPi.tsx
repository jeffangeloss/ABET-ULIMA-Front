import { tarjeta } from "./estilos";
import { alumnos, fraccion, meta, porcentaje } from "../servicios/formato";
import { fraseDeAlumnos } from "../servicios/meta";
import type { Indicador } from "../servicios/tipos";

// La tarjeta del logro de un PI frente a la meta, que comparten P6 «Mis logros» y la sección «Cómo va su sección» de P4
// (spec 021, J-181, enmienda del 2026-12-11 de J-161). Muestra las cifras de la API tal como llegan, sin recalcularlas.

/**
 * Colores de las barras, en hexadecimal para que las pruebas midan su contraste. El tramo lleno y la línea de la meta
 * contrastan al menos 3 a 1 con el fondo (criterio 1.4.11 de WCAG), y el texto blanco de cada tramo de los niveles,
 * al menos 4,5 a 1. Los niveles van en una escala azul y no en rojo y verde, porque el nivel que alcanza la meta lo
 * fija el conjunto de reglas. El estado nunca depende solo del color, porque cada fila lo escribe.
 */
export const COLORES = {
  fondo: "#e6e6e6",
  enMeta: "#047857",
  debajo: "#b45309",
  meta: "#0f172a",
  niveles: ["#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a"],
} as const;

/** Cifra del logro, con los dos porcentajes de D-05 cuando hay estudiantes sin evidencia. */
function cifraDelLogro(i: Indicador): string {
  const sobreCalificados = `${porcentaje(i.pct_sobre_calificados!)} (${fraccion(i.logrados!, i.calificados)})`;
  if (i.sin_evidencia === 0 || i.pct_sobre_total === null) return sobreCalificados;
  return (
    `${porcentaje(i.pct_sobre_calificados!)} de los calificados (${fraccion(i.logrados!, i.calificados)}) y ` +
    `${porcentaje(i.pct_sobre_total)} del total (${fraccion(i.logrados!, i.total)}), con ${alumnos(i.sin_evidencia)} sin evidencia`
  );
}

/**
 * Spec 008, US-78. Lo que dice la barra del logro a un lector de pantalla, con el porcentaje, la meta y el resultado
 * escritos, como «Logro 76,5 %, meta 80 %, debajo de la meta» (propuesta).
 */
function etiquetaDeLaBarra(i: Indicador, estado?: string): string {
  // Spec 021, J-181, revisión del 2026-12-11: con `estado` (P4) la barra dice la misma palabra del semáforo de su fila.
  const resultado = estado !== undefined ? estado.charAt(0).toLowerCase() + estado.slice(1) : i.en_meta ? "en la meta" : "debajo de la meta";
  return `Logro ${porcentaje(i.pct_sobre_calificados!)}, meta ${meta(i.meta_pct!)}, ${resultado}`;
}

/**
 * La barra del logro. El dibujo sigue con aria-hidden (US-41 de la spec 004) y el elemento que lo envuelve, con
 * role="img", le da al lector de pantalla su aria-label (US-78 de la spec 008).
 */
function BarraDelLogro({ indicador, estado }: { indicador: Indicador; estado?: string }) {
  const logro = indicador.pct_sobre_calificados!;
  const laMeta = indicador.meta_pct!;
  return (
    <div className="mt-3">
      <div role="img" aria-label={etiquetaDeLaBarra(indicador, estado)}>
        <div data-barra="logro" aria-hidden="true" className="relative h-3 w-full rounded forced-colors:forced-color-adjust-none" style={{ backgroundColor: COLORES.fondo }}>
          <div
            data-lleno
            className="h-3 rounded"
            style={{ width: `${logro}%`, backgroundColor: indicador.en_meta ? COLORES.enMeta : COLORES.debajo }}
          />
          <div data-meta className="absolute -top-1 h-5 w-0.5 shadow-[0_0_0_1px_var(--color-superficie)]" style={{ left: `${laMeta}%`, backgroundColor: COLORES.meta }} />
        </div>
      </div>
      <p className="mt-1 text-xs text-tinta-suave">Meta {meta(laMeta)}</p>
    </div>
  );
}

function RepartoPorNivel({ indicador }: { indicador: Indicador }) {
  const conteos = indicador.estudiantes_por_nivel;
  const texto = conteos.map((n, i) => `${alumnos(n)} en nivel ${i + 1}`).join(", ");
  return (
    <div className="mt-3">
      <p className="text-xs text-tinta-suave">{texto}</p>
      <div data-barra="niveles" aria-hidden="true" className="mt-1 flex h-4 w-full gap-px overflow-hidden rounded bg-superficie text-[10px] forced-colors:forced-color-adjust-none">
        {conteos.map((n, i) =>
          n > 0 ? (
            <div
              key={i}
              className="flex items-center justify-center text-sobre-institucional"
              style={{ width: `${(n / indicador.calificados) * 100}%`, backgroundColor: COLORES.niveles[i] }}
            >
              {n}
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}

/**
 * «5.1 · Sección 412 de 450002 · 81,8 % (9 de 11) · En la meta», o lo que no se mide escrito con texto. P4 no pasa la
 * sección, pero sí el `estado` de su semáforo (spec 021, J-181, revisión del 2026-12-11): la tarjeta usa las palabras de su
 * fila y de la leyenda. P6 no tiene semáforo y deduce el texto de en_meta.
 */
function primeraLinea(i: Indicador, seccion?: string, estado?: string): string {
  const partes: string[] = [i.pi];
  if (seccion !== undefined) partes.push(seccion);
  if (i.nivel_esperado === null) {
    partes.push("Sin nivel esperado definido");
  } else if (i.pct_sobre_calificados === null || i.logrados === null) {
    partes.push(`Sin calificaciones (${alumnos(i.sin_evidencia)} sin evidencia)`);
  } else {
    partes.push(cifraDelLogro(i));
    partes.push(estado ?? (i.en_meta === true ? "En la meta" : i.en_meta === false ? "Debajo de la meta" : "Sin meta definida"));
  }
  return partes.join(" · ");
}

/** El PI con su línea, la frase de alumnos, el instrumento, la barra del logro y el reparto por nivel. */
export function TarjetaDelLogro({ indicador, seccion, estado }: { indicador: Indicador; seccion?: string; estado?: string }) {
  const conBarra = indicador.pct_sobre_calificados !== null && indicador.meta_pct !== null && indicador.en_meta !== null;
  // Spec 015, US-127. La misma frase de alumnos de P4, en un elemento propio debajo de la línea vigente, que no cambia. Lo que
  // no se mide trae las tres cifras en null o sin ellas, y no lleva frase.
  const frase = fraseDeAlumnos(indicador);
  return (
    <li className={tarjeta} data-logro-pi={indicador.pi}>
      <p className="font-semibold text-tinta">{primeraLinea(indicador, seccion, estado)}</p>
      {frase !== null && (
        <p data-frase-alumnos className="mt-1 text-tinta">
          {frase}
        </p>
      )}
      {indicador.instrumento !== null && <p className="mt-1 text-sm text-tinta-suave">Instrumento: {indicador.instrumento}</p>}
      {conBarra && <BarraDelLogro indicador={indicador} estado={estado} />}
      {indicador.calificados > 0 && <RepartoPorNivel indicador={indicador} />}
    </li>
  );
}
