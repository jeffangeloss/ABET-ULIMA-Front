// Spec 019, US-195 y US-196. Skeleton loader de las pantallas de lista (design-system/abet-ulima/MASTER.md, pieza «Esqueleto»).
// Cada forma copia la maqueta de su pantalla con cajas `papel` sobre la `superficie` de la tarjeta, con los mismos altos de línea,
// márgenes y botones, para que al llegar los datos nada salte. Sin colores, sombras ni tokens nuevos, y la única animación es el
// latido de motion-safe, que con prefers-reduced-motion queda quieto.
//
// Enmienda del 2026-12-10 (revisión de la spec 019). Las cajas que van fuera de una tarjeta, sobre el `papel` de la página, son
// `linea`, porque papel sobre papel no se ve. Con forced-colors toda caja toma el color del sistema GrayText, porque el navegador
// pinta los fondos con el del lienzo y la espera quedaría como marcos vacíos. El humo e2e/precarga.spec.ts mide a 375 y a 1100 px
// la posición y el alto de las tarjetas de P2, P5 y P6, y en P7 el resumen, el encabezado del curso y la primera fila, porque el
// bloque del R-17 y el número de filas de cada curso dependen de los datos.
//
// Arreglo del 2026-12-10 (hallazgo O2 de la spec 020). La tarjeta de P2 deja de partir el título, el paso 1, el paso 2 y lo que
// falta en anchos distintos, y el esqueleto los partía todos juntos en 640 px, así que entre 393 y 639 px quedaba de 24 a 116 px
// más alto. Ahora cada una de esas piezas toma su alto de su propio texto, invisible (`Reserva`), y P2 se mide además en cada
// ancho de 360 a 640 px.
import type { ReactNode } from "react";
import { tarjeta } from "./estilos";

export type FormaDelEsqueleto = "p2-profesor" | "p2-coordinacion" | "p5" | "p6" | "p7" | "p7-filas";

/** Dónde va la caja: sobre la superficie de una tarjeta o sobre el papel de la página. */
type Fondo = "tarjeta" | "pagina";

const COLORES_FORZADOS = "forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]";
const caja = (fondo: Fondo) => `rounded-sm ${fondo === "tarjeta" ? "bg-papel" : "bg-linea"} motion-safe:animate-pulse ${COLORES_FORZADOS}`;

/** Una línea de texto: la fila mide lo que mide la línea real y la barra va centrada en ella. */
function Linea({
  alto,
  ancho,
  clase = "",
  reserva,
  fondo = "tarjeta",
}: {
  alto: "h-4" | "h-5" | "h-6";
  ancho: string;
  clase?: string;
  reserva?: string;
  fondo?: Fondo;
}) {
  return (
    <div data-reserva={reserva} className={`flex ${alto} items-center ${clase}`}>
      <div className={`h-3 ${ancho} ${caja(fondo)}`} />
    </div>
  );
}

/** Un botón de 40 px de alto, como `boton` y `botonSecundario`, salvo que `alto` reserve las dos líneas de un rótulo largo. */
function Boton({ ancho, alto = "h-10", clase = "" }: { ancho: string; alto?: string; clase?: string }) {
  return <div className={`${alto} shrink-0 ${ancho} ${caja("tarjeta")} ${clase}`} />;
}

/**
 * Un texto que el esqueleto reserva con el texto mismo, invisible y sin nodo de texto: `.esqueleto-texto` de src/index.css lo
 * pone como contenido generado desde `data-texto`. Con la tipografía de la pieza real ocupa lo mismo que ella y parte en los
 * mismos anchos, con cualquier fuente.
 */
function Texto({ texto, clase = "" }: { texto: string; clase?: string }) {
  return <span data-texto={texto} className={`esqueleto-texto invisible ${clase}`} />;
}

/**
 * Una pieza que toma su alto de un texto reservado y dibuja encima sus barras, recortadas a ese alto, así que muestra tantas
 * filas como líneas ocupa la pieza real a ese ancho.
 */
function Reserva({ texto, children }: { texto: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      {texto}
      <div className="absolute inset-0 overflow-hidden">{children}</div>
    </div>
  );
}

/**
 * El esqueleto no conoce el rótulo de la sección (`etiquetaSeccion`), así que reserva el título con el de la tarjeta que mide
 * e2e/precarga.spec.ts. Un rótulo más largo, como los de Ambiental, puede ocupar una línea más que este en algunos anchos.
 */
const TITULO_DE_MUESTRA = "5643 Química General, sección 701, 2026-1";

/**
 * Spec 025, FR-293. El Camino de 4 pasos y lo que falta de una sección publicada en src/pantallas/MisSecciones.tsx, en el paso 2,
 * con las clases de src/componentes/CaminoDePasos.tsx.
 */
const PASOS_DE_MUESTRA = [
  { texto: "1. Subir el export", marca: "Hecho", actual: false },
  { texto: "2. Escribir el análisis", marca: "Ahora", actual: true },
  { texto: "3. Declarar el R-17", marca: "Pendiente", actual: false },
  { texto: "4. Descargar el R-17", marca: "Pendiente", actual: false },
] as const;
const FALTA_DE_MUESTRA = "Revise el resultado de la carga para completar lo que falte y descargar el R-17.";

/**
 * Un paso del camino, con la fila de flex del paso real: la marca baja a otra fila cuando no cabe junto al texto, y el texto
 * parte su línea cuando no cabe solo.
 */
function Paso({ texto, marca, actual, children }: { texto: string; marca: string; actual: boolean; children: ReactNode }) {
  return (
    <Reserva
      texto={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-8">
          <Texto texto={texto} clase={actual ? "text-base font-semibold" : "text-base"} />
          <Texto texto={marca} clase="rounded-full px-2 py-0.5 text-base font-semibold" />
        </div>
      }
    >
      {children}
    </Reserva>
  );
}

/**
 * P2. La tarjeta de una sección, con el Camino de 4 pasos (spec 025) y lo que falta para el profesor, y simple para la coordinación. El
 * título, cada paso y lo que falta toman su alto de su propio texto (`Reserva`), y el PI del plan y el estado son una línea cada
 * uno, como en la tarjeta medida desde 360 px. Medido en e2e/precarga.spec.ts a 375, 400, 480, 560, 639 y 1100 px y en cada
 * ancho de 360 a 640 px.
 */
function TarjetaDeSeccion({ conCamino }: { conCamino: boolean }) {
  return (
    <div data-caja className={tarjeta}>
      <Reserva texto={<Texto texto={TITULO_DE_MUESTRA} clase="block font-titulo text-seccion font-semibold" />}>
        <Linea alto="h-6" ancho="w-3/4" />
        <Linea alto="h-6" ancho="w-1/2" />
      </Reserva>
      <Linea alto="h-5" ancho="w-1/3" clase="mt-1" />
      <Linea alto="h-5" ancho="w-1/2" />
      {conCamino && (
        <div data-reserva="camino" className="mt-4 border-t border-linea pt-4">
          {PASOS_DE_MUESTRA.map((paso, i) => (
            <div key={paso.texto} className={i === PASOS_DE_MUESTRA.length - 1 ? "" : "pb-4"}>
              <Paso {...paso}>
                <Linea alto="h-6" ancho="w-1/2" />
                <Linea alto="h-6" ancho="w-1/3" />
              </Paso>
            </div>
          ))}
        </div>
      )}
      {conCamino && (
        <div data-reserva="falta" className="mt-4">
          <Reserva texto={<Texto texto={FALTA_DE_MUESTRA} clase="block text-sm font-medium" />}>
            <Linea alto="h-5" ancho="w-full" />
            <Linea alto="h-5" ancho="w-2/3" />
          </Reserva>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton ancho="w-32" />
        <Boton ancho="w-28" />
      </div>
    </div>
  );
}

/**
 * P5. Una carga dentro de su sección: número, estado, la marca de la vigente (la primera de la sección suele ser la publicada),
 * hora, filas, archivo, huella, quién la subió y el botón de la constancia.
 */
function TarjetaDeCarga({ conMarca }: { conMarca: boolean }) {
  return (
    <div data-caja data-reserva="carga" className={tarjeta}>
      <Linea alto="h-5" ancho="w-1/4" />
      <Linea alto="h-5" ancho="w-1/3" />
      {conMarca && <Linea alto="h-5" ancho="w-1/5" />}
      <div className="mt-2 space-y-0.5">
        <Linea alto="h-5" ancho="w-2/5" />
        <Linea alto="h-5" ancho="w-3/5" />
        <Linea alto="h-5" ancho="w-1/2" />
        <Linea alto="h-5" ancho="w-1/3" />
        <Linea alto="h-5" ancho="w-2/5" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton ancho="w-36" />
      </div>
    </div>
  );
}

function FormaP5() {
  return (
    <div data-reserva="seccion" className="mb-8">
      <Linea alto="h-6" ancho="w-3/4" clase="mb-3" fondo="pagina" />
      <div className="space-y-3">
        <TarjetaDeCarga conMarca />
        <TarjetaDeCarga conMarca={false} />
      </div>
    </div>
  );
}

/**
 * P6. La línea del periodo, la tarjeta de una sección publicada con su franja provisional, y un SO con la tarjeta de un PI, su
 * frase, su instrumento, su barra y su reparto por nivel. Por debajo de 640 px el periodo, la franja, el botón de la carga y el reparto por nivel del PI parten su
 * línea, y el esqueleto lo reserva solo ahí (`sm:hidden`).
 */
function FormaP6() {
  return (
    <>
      <div className="mb-6 max-w-prose">
        <Linea alto="h-5" ancho="w-full" fondo="pagina" />
        <Linea alto="h-5" ancho="w-2/3" fondo="pagina" />
        <Linea alto="h-5" ancho="w-1/3" clase="sm:hidden" fondo="pagina" />
      </div>
      <div className="mb-6">
        <Linea alto="h-6" ancho="w-1/4" clase="mb-3" fondo="pagina" />
        <Linea alto="h-5" ancho="w-1/2" clase="mb-2" fondo="pagina" />
        <div data-caja data-reserva="seccion" className={tarjeta}>
          <Linea alto="h-6" ancho="w-1/2" />
          <Linea alto="h-5" ancho="w-1/4" clase="mt-1" />
          <div data-reserva="franja" className="my-3 rounded-sm border border-linea px-3 py-2">
            <Linea alto="h-5" ancho="w-full" />
            <Linea alto="h-5" ancho="w-1/2" clase="sm:hidden" />
          </div>
          <Boton ancho="w-56" alto="h-[3.625rem] sm:h-10" />
        </div>
      </div>
      <div className="mb-8 border-t border-linea pt-5">
        <Linea alto="h-6" ancho="w-1/5" fondo="pagina" />
        <Linea alto="h-5" ancho="w-3/4" clase="mt-1 mb-3" fondo="pagina" />
        <div data-caja data-reserva="so" className={tarjeta}>
          <Linea alto="h-6" ancho="w-4/5" />
          <Linea alto="h-6" ancho="w-1/2" clase="sm:hidden" />
          <Linea alto="h-6" ancho="w-2/3" clase="mt-1" />
          <Linea alto="h-5" ancho="w-1/3" clase="mt-1" />
          <div className="mt-3">
            <div className={`h-3 w-full ${caja("tarjeta")}`} />
            <Linea alto="h-4" ancho="w-1/5" clase="mt-1" />
          </div>
          <div className="mt-3">
            <Linea alto="h-4" ancho="w-2/3" />
            <Linea alto="h-4" ancho="w-1/3" clase="sm:hidden" />
            <div className={`mt-1 h-4 w-full ${caja("tarjeta")}`} />
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * P7. La tarjeta del resumen, la casilla del filtro y un curso con su encabezado y sus dos botones, la línea del R-17 y sus
 * secciones, la primera con «Ver resultado».
 */
function FormaP7() {
  return (
    <>
      <div data-caja data-reserva="resumen" className={tarjeta}>
        <Linea alto="h-6" ancho="w-3/4" />
      </div>
      <div className="my-4 flex min-h-10 items-center gap-2">
        <div className={`size-6 shrink-0 ${caja("pagina")}`} />
        <div className={`h-3 w-1/2 ${caja("pagina")}`} />
      </div>
      <div className="space-y-4">
        <div data-caja data-reserva="curso" className={tarjeta}>
          <div data-reserva="encabezado" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <Linea alto="h-6" ancho="w-48" />
            <div className="flex flex-wrap items-center gap-2">
              <Boton ancho="w-48" />
              <Boton ancho="w-56" />
            </div>
          </div>
          <Linea alto="h-5" ancho="w-1/2" clase="mt-3" />
          <div className="mt-2 divide-y divide-linea">
            {[0, 1, 2].map((k) => (
              <div key={k} data-reserva="seccion" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                <div className="flex items-center gap-3">
                  <div className={`size-3 shrink-0 rounded-full ${caja("tarjeta")}`} />
                  <Linea alto="h-6" ancho="w-32" />
                </div>
                {k === 0 && <Boton ancho="w-28" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/** Spec 028, pages/avisos.md sección 5. Las 4 filas de sección de P7 mientras responde la ruta 36, con el mismo alto de las filas reales. */
function FormaP7Filas() {
  return (
    <div className="mt-2 divide-y divide-linea">
      {[0, 1, 2, 3].map((k) => (
        <div key={k} data-reserva="seccion" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
          <div className="flex items-center gap-3">
            <div className={`size-3 shrink-0 rounded-full ${caja("tarjeta")}`} />
            <Linea alto="h-6" ancho="w-32" />
          </div>
          {k === 0 && <Boton ancho="w-28" />}
        </div>
      ))}
    </div>
  );
}

/**
 * La espera de P2, P5, P6 y P7. Lleva role="status" y dice a quien usa un lector de pantalla el mismo texto de antes («Cargando
 * secciones», «Cargando las cargas»…), que no se ve; las cajas quedan ocultas para él. Enmienda del 2026-12-10 (AD-269
 * enmendado): aria-busy va en el contenedor de las cajas y no en la región que anuncia la espera, porque un lector que respeta
 * aria-busy podría callar esa región hasta que se desmonta.
 */
export function Esqueleto({ forma, texto }: { forma: FormaDelEsqueleto; texto: string }) {
  return (
    <div role="status" data-componente="esqueleto" data-forma={forma}>
      <span className="sr-only">{texto}</span>
      <div aria-hidden="true" aria-busy="true">
        {(forma === "p2-profesor" || forma === "p2-coordinacion") && (
          <div className="space-y-4">
            <TarjetaDeSeccion conCamino={forma === "p2-profesor"} />
            <TarjetaDeSeccion conCamino={forma === "p2-profesor"} />
          </div>
        )}
        {forma === "p5" && <FormaP5 />}
        {forma === "p6" && <FormaP6 />}
        {forma === "p7" && <FormaP7 />}
        {forma === "p7-filas" && <FormaP7Filas />}
      </div>
    </div>
  );
}
