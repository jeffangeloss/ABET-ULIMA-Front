import { useEffect, useId, useRef, useState } from "react";
import { Conversacion } from "../componentes/Conversacion";
import { EsqueletoDeFilas } from "../componentes/EsqueletoDeFilas";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { botonSecundarioLegible, tarjeta } from "../componentes/estilos";
import type { Borradores } from "../componentes/useConversacion";
import { useConversaciones } from "../componentes/useConversaciones";
import { horaDeLima } from "../servicios/formato";
import {
  AYUDA_SIN_CONVERSACIONES_COORDINACION,
  AYUDA_SIN_CONVERSACIONES_DOCENTE,
  AYUDA_SIN_CONVERSACIONES_CARRERA,
  AYUDA_SIN_CONVERSACIONES_CURSO_Y_CARRERA,
  claveDe,
  contraparteDe,
  contraparteDelHilo,
  detalleDelHilo,
  FALLA_DE_LAS_CONVERSACIONES,
  lineaSinLeer,
  lineaSinLeerDelHilo,
  MENSAJE_NUEVO,
  MENSAJES,
  seccionesDe,
  SIN_CONVERSACIONES,
  VOLVER_A_CARGAR_LAS_CONVERSACIONES,
  type Pedida,
  type Resumen,
} from "../servicios/mensajes";

/**
 * Spec 028, US-394. P15 «Mensajes»: las conversaciones de la cuenta en el periodo vigente, en el orden de la ruta 39, y la elegida debajo a
 * 375 px o a su lado desde 56,25 rem (900 px con la letra de siempre). Una sola abierta a la vez. Sin el nombre, el correo ni el identificador de ninguna cuenta.
 * `pedida` es la conversación que eligió la línea del panel o de P13, y llega por memoria (FR-387).
 */
export function Mensajes({ periodo, pedida, coordinaCurso, coordinaCarrera }: {
  periodo: string | undefined;
  pedida?: Pedida;
  coordinaCurso: boolean;
  coordinaCarrera: boolean;
}) {
  const { lista, recargar, alLeer } = useConversaciones(periodo);
  const [abierta, setAbierta] = useState<{ clave: string; vez: number } | null>(null);
  useEffect(() => {
    if (pedida !== undefined) setAbierta((a) => ({ clave: claveDe(pedida), vez: (a?.vez ?? 0) + 1 }));
  }, [pedida]);
  const borradores = useRef<Borradores>(new Map());
  const filas = useRef(new Map<string, HTMLButtonElement | null>());
  const prefijo = useId();
  const conversaciones = lista.tipo === "lista" ? lista.conversaciones : [];
  const hilos = lista.tipo === "lista" && (coordinaCarrera || coordinaCurso) ? lista.con_la_carrera : undefined;
  const todas = [...conversaciones, ...(hilos ?? [])];
  const elegida = todas.find((c) => claveDe(c) === abierta?.clave);
  const contraparte = (c: Resumen) => "carrera" in c ? contraparteDelHilo(c) : contraparteDe(c, conversaciones);

  let ayuda = AYUDA_SIN_CONVERSACIONES_DOCENTE;
  if (coordinaCurso) ayuda = hilos === undefined ? AYUDA_SIN_CONVERSACIONES_COORDINACION : AYUDA_SIN_CONVERSACIONES_CURSO_Y_CARRERA;
  else if (coordinaCarrera && hilos !== undefined) ayuda = AYUDA_SIN_CONVERSACIONES_CARRERA;

  return (
    <>
      <Titulo>{MENSAJES}</Titulo>
      {periodo !== undefined && lista.tipo === "cargando" && <EsqueletoDeFilas />}
      {(periodo === undefined || lista.tipo === "falla") && (
        <Mensaje tipo="error">
          <p>{FALLA_DE_LAS_CONVERSACIONES}</p>
          <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={recargar}>
            {VOLVER_A_CARGAR_LAS_CONVERSACIONES}
          </button>
        </Mensaje>
      )}
      {lista.tipo === "lista" && todas.length === 0 && (
        <>
          <p className="text-base text-tinta">{SIN_CONVERSACIONES}</p>
          <p className="mt-2 text-base text-tinta">{ayuda}</p>
        </>
      )}
      {todas.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-6 min-[56.25rem]:grid-cols-[18rem_minmax(26rem,1fr)]">
          <ul aria-label={MENSAJES} className="flex min-w-0 flex-col gap-2">
            {todas.map((c, i) => {
              const clave = claveDe(c);
              const nueva = c.sin_leer > 0;
              const detalle = "carrera" in c ? detalleDelHilo(c) : seccionesDe(c);
              const nombre = contraparte(c);
              const etiqueta = nueva ? ("carrera" in c ? lineaSinLeerDelHilo(c) : lineaSinLeer(c, conversaciones)) : nombre;
              return (
                <li key={clave}>
                  <button
                    type="button"
                    ref={(el) => void filas.current.set(clave, el)}
                    aria-label={etiqueta}
                    aria-describedby={`${prefijo}-${i}`}
                    aria-current={clave === abierta?.clave ? "true" : undefined}
                    className="flex min-h-11 w-full flex-col items-start gap-1 rounded-sm border border-linea bg-superficie p-3 text-left text-tinta hover:bg-papel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco aria-[current=true]:border-tinta"
                    onClick={() => setAbierta((a) => ({ clave, vez: (a?.vez ?? 0) + 1 }))}
                  >
                    <span className="text-base font-semibold break-words">{nombre}</span>
                    <span id={`${prefijo}-${i}`} className="flex flex-col gap-1 text-base">
                      {detalle !== "" && <span>{detalle}</span>}
                      {c.ultimo_en !== null && <span className="text-tinta-suave">{horaDeLima(c.ultimo_en)}</span>}
                    </span>
                    {nueva && <span className="rounded-full border border-borde-campo bg-superficie px-2 py-0.5 text-base text-tinta">{MENSAJE_NUEVO}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          {elegida !== undefined && periodo !== undefined && (
            <div className={`min-w-0 min-[56.25rem]:alta:sticky min-[56.25rem]:alta:top-5 min-[56.25rem]:alta:flex min-[56.25rem]:alta:max-h-[calc(100svh-2.5rem)] min-[56.25rem]:alta:flex-col ${tarjeta}`}>
              <Conversacion
                periodo={periodo}
                conversacion={elegida}
                contraparte={contraparte(elegida)}
                borradores={borradores.current}
                vez={abierta!.vez}
                alLeer={alLeer}
                alCerrar={() => {
                  setAbierta(null);
                  filas.current.get(claveDe(elegida))?.focus();
                }}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
