import { lecturaDelPaso, PASOS_R17, NO_DISPONIBLE, PASOS_R18, PUEDE_DESCARGARLO, type Marca } from "../servicios/siguiente_paso";

/** Spec 008, US-81, y spec 025, FR-293. El punto de cada marca, que acompaña a la palabra escrita y nunca la reemplaza. */
const punto: Record<Marca, string> = {
  Ahora: "border-ocre bg-ocre shadow-[inset_0_0_0_3px_var(--color-superficie)]",
  Hecho: "border-hecho-texto bg-hecho-texto",
  Corregir: "border-error-borde bg-corregir-fondo",
  Pendiente: "border-borde-campo bg-superficie",
};

/** La etiqueta de cada marca (`bg-ahora-fondo text-ahora-texto` y sus pares de estilos.ts). */
export const etiquetaDeMarca: Record<Marca, string> = {
  Ahora: "bg-ahora-fondo text-ahora-texto",
  Hecho: "bg-hecho-fondo text-hecho-texto",
  Corregir: "bg-corregir-fondo text-corregir-texto",
  Pendiente: "bg-pendiente-fondo text-pendiente-texto",
};

const esActual = (m: Marca | null) => m === "Ahora" || m === "Corregir";

/**
 * Spec 025, FR-293 y FR-297. El Camino de cuatro pasos del R-17 de una sección o del R-18 de un curso. Los pasos no son elementos de
 * lista, para que cada tarjeta de P2 siga siendo el único listitem de su sección (spec 007). El lector oye «Paso 2 de 4, ahora.
 * Escribir el análisis» una sola vez, porque el número, el punto y la marca visibles quedan ocultos para él. El paso 4 de un documento
 * declarado (marca null) dice «Puede descargarlo» sin etiqueta de color y con el punto hueco de «Pendiente» (AD-418). Con
 * `sinDescarga` (FR-351, la carga supera la plantilla) dice «No disponible» en el mismo lugar y con el mismo punto.
 */
export function CaminoDePasos({ tipo, marcas, sinDescarga = false }: { tipo: "R17" | "R18"; marcas: readonly (Marca | null)[]; sinDescarga?: boolean }) {
  const pasos = tipo === "R17" ? PASOS_R17 : PASOS_R18;
  return (
    <div role="group" aria-label={tipo === "R17" ? "Camino de la sección" : "Camino del R-18 del curso"} className="mt-4 border-t border-linea pt-4">
      {pasos.map((nombre, i) => {
        const marca = marcas[i] ?? null;
        const actual = esActual(marca);
        const ultimo = i === pasos.length - 1;
        return (
          <div
            key={nombre}
            data-paso
            aria-current={actual ? "step" : undefined}
            className={
              "relative flex flex-wrap items-center gap-x-3 gap-y-1 pl-8 " +
              (ultimo ? "" : "pb-4 before:absolute before:top-6 before:bottom-1 before:left-[9px] before:w-0.5 before:bg-linea")
            }
          >
            <span className="sr-only">{lecturaDelPaso(i + 1, marca, nombre, sinDescarga)}</span>
            <span aria-hidden="true" className={`absolute top-0.5 left-0 size-5 rounded-full border-2 ${punto[marca ?? "Pendiente"]}`} />
            <span aria-hidden="true" className={actual ? "text-base font-semibold text-tinta" : "text-base text-tinta-suave"}>
              {`${i + 1}. ${nombre}`}
            </span>
            {marca === null ? (
              <span aria-hidden="true" {...(sinDescarga ? { "data-sin-descarga": true } : { "data-descargable": true })} className="text-base text-tinta">
                {sinDescarga ? NO_DISPONIBLE : PUEDE_DESCARGARLO}
              </span>
            ) : (
              <span aria-hidden="true" data-marca className={`rounded-full px-2 py-0.5 text-base font-semibold ${etiquetaDeMarca[marca]}`}>
                {marca}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Spec 025, FR-294 y FR-297. La línea del paso bajo el título de P3, P4 y P12, en `text-base` y `tinta-suave`. */
export function LineaDelPaso({ texto }: { texto: string }) {
  return <p className="mb-4 text-base text-tinta-suave" data-componente="linea-del-paso">{texto}</p>;
}
