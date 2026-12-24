import { Fragment, useEffect, useId, useLayoutEffect, useRef, type FormEvent } from "react";
import { botonLegible, botonSecundarioLegible, campo } from "./estilos";
import { EsqueletoDeFilas } from "./EsqueletoDeFilas";
import { Mensaje } from "./Mensaje";
import { useConversacion } from "./useConversacion";
import { horaDeLima } from "../servicios/formato";
import {
  ACTUALIZAR,
  AVISO_FIJO,
  CERRAR_LA_CONVERSACION,
  claveDe,
  contadorDe,
  DEJO_DE_ACTUALIZARSE,
  ENVIANDO,
  ENVIAR_MENSAJE,
  ESCRIBA_SU_MENSAJE,
  FALLA_DE_LOS_MENSAJES,
  largoDe,
  MENSAJES_NUEVOS,
  QUIEN_LA_LEE,
  seActualizaSola,
  SIN_COORDINACION,
  SIN_DOCENTE_EN_EL_CURSO,
  TODAVIA_NO_HAY,
  USTED,
  VER_ANTERIORES,
  VOLVER_A_CARGAR_LOS_MENSAJES,
  type ResumenDeConversacion,
} from "../servicios/mensajes";

/** A cuántos píxeles del final la lista cuenta como «al final» y sigue al mensaje nuevo. */
const CERCA_DEL_FINAL = 40;

interface Props {
  periodo: string;
  conversacion: ResumenDeConversacion;
  /** R28-016. Con quién es, ya escrita con la lista de la ruta 39. */
  contraparte: string;
  /** Sube cuando la persona vuelve a abrir la misma conversación: el foco va otra vez al título y se consulta en ese momento. */
  vez?: number;
  alLeer?: (clave: string) => void;
  /** Cierra la conversación. Quien la abrió devuelve el foco a su botón. */
  alCerrar: () => void;
}

/**
 * Spec 028, FR-386. La conversación de P15, P3, P4 y la fila de P7, con las piezas y el orden de `pages/mensajes.md`, sección 2. Se monta
 * con la clave de su pareja: abrir otra desmonta esta y cancela su consulta pendiente.
 */
export function Conversacion(props: Props) {
  return <Abierta key={`${props.periodo}#${claveDe(props.conversacion)}`} {...props} />;
}

function Abierta({ periodo, conversacion, contraparte, vez = 0, alLeer, alCerrar }: Props) {
  const { asignatura, lado, profesor } = conversacion;
  const c = useConversacion({
    destino: { periodo, asignatura, profesor },
    lado,
    sinLeer: conversacion.sin_leer,
    puedeEscribir: conversacion.puede_escribir,
    alLeer: () => alLeer?.(claveDe(conversacion)),
  });
  const prefijo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const alFinal = useRef(true);
  /** Lo que medía la lista antes de sumar los anteriores encima. */
  const antesDeSumar = useRef<{ alto: number; arriba: number } | null>(null);

  const { reanudar } = c;
  const vezAnterior = useRef(vez);
  useEffect(() => {
    titulo.current?.focus();
    if (vezAnterior.current !== vez) reanudar();
    vezAnterior.current = vez;
  }, [vez, reanudar]);

  // El mensaje que se leía sigue en su lugar al sumar los anteriores, y la lista sigue al final solo si ya estaba ahí.
  useLayoutEffect(() => {
    const el = lista.current;
    if (el === null) return;
    const medida = antesDeSumar.current;
    antesDeSumar.current = null;
    if (medida !== null) {
      el.scrollTop = medida.arriba + el.scrollHeight - medida.alto;
      // «Ver mensajes anteriores» pudo irse con el foco puesto.
      if (document.activeElement === document.body) el.focus();
    } else if (alFinal.current) el.scrollTop = el.scrollHeight;
  }, [c.mensajes, c.cargada]);

  // El botón deshabilitado mientras responde la ruta 41 pierde el foco, que vuelve al campo con el envío hecho o rechazado, salvo que la
  // persona ya lo haya puesto fuera de la conversación.
  const enviaba = useRef(false);
  useEffect(() => {
    const enfocado = document.activeElement;
    const sigueAqui = enfocado === null || enfocado === document.body || campoRef.current?.closest("section")?.contains(enfocado);
    if (enviaba.current && !c.enviando && sigueAqui) campoRef.current?.focus();
    enviaba.current = c.enviando;
  }, [c.enviando]);

  const marco = "flex flex-col gap-3";
  const encabezado = (
    <h2 id={`${prefijo}-titulo`} ref={titulo} tabIndex={-1} className="font-titulo text-seccion font-semibold break-words text-tinta outline-none">
      {contraparte}
    </h2>
  );
  const cerrar = (
    <button type="button" className={botonSecundarioLegible} onClick={alCerrar}>
      {CERRAR_LA_CONVERSACION}
    </button>
  );

  if (c.sinAcceso !== null) {
    return (
      <section data-componente="conversacion" aria-labelledby={`${prefijo}-titulo`} className={marco}>
        {encabezado}
        <Mensaje tipo="error">{c.sinAcceso}</Mensaje>
        <div>{cerrar}</div>
      </section>
    );
  }

  const enviar = () => {
    alFinal.current = true;
    void c.enviar();
  };
  const verAnteriores = () =>
    void c.verAnteriores(() => {
      const el = lista.current;
      if (el !== null) antesDeSumar.current = { alto: el.scrollHeight, arriba: el.scrollTop };
    });

  return (
    <section
      data-componente="conversacion"
      aria-labelledby={`${prefijo}-titulo`}
      className={marco}
      onPointerDown={c.anotarActividad}
      onKeyDown={c.anotarActividad}
      onWheel={c.anotarActividad}
    >
      {encabezado}
      <p className="text-base text-tinta">{QUIEN_LA_LEE}</p>
      {c.hayAnteriores && (
        <div>
          <button type="button" className={botonSecundarioLegible} aria-disabled={c.cargandoAnteriores} onClick={verAnteriores}>
            {VER_ANTERIORES}
          </button>
        </div>
      )}
      {!c.cargada && c.falla === null && <EsqueletoDeFilas />}
      {c.cargada && (
        <>
          {c.mensajes.length === 0 && <p className="text-base text-tinta">{TODAVIA_NO_HAY}</p>}
          <ol
            ref={lista}
            role="log"
            aria-live="polite"
            aria-labelledby={`${prefijo}-titulo`}
            tabIndex={c.mensajes.length === 0 ? undefined : 0}
            className="flex max-h-56 flex-col min-[900px]:max-h-80 gap-2 overflow-y-auto [overflow-anchor:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
            onScroll={(e) => {
              const el = e.currentTarget;
              alFinal.current = el.scrollHeight - el.scrollTop - el.clientHeight < CERCA_DEL_FINAL;
            }}
          >
            {c.mensajes.map((m) => {
              const propio = m.lado === lado;
              return (
                <Fragment key={m.mensaje_id}>
                  {m.mensaje_id === c.primerNuevo && (
                    <li className="flex items-center gap-3 text-sm text-tinta-suave">
                      <span aria-hidden="true" className="flex-1 border-t border-linea" />
                      {MENSAJES_NUEVOS}
                      <span aria-hidden="true" className="flex-1 border-t border-linea" />
                    </li>
                  )}
                  <li data-mensaje={m.mensaje_id} className={`rounded-sm border p-3 text-tinta ${propio ? "border-borde-campo bg-superficie" : "border-linea bg-papel"}`}>
                    <p className="text-sm">
                      <span className="font-semibold">{propio ? USTED : contraparte}</span> <span>{horaDeLima(m.enviado_en)}</span>
                    </p>
                    <p className="mt-1 text-base break-words whitespace-pre-wrap">{m.texto}</p>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </>
      )}
      {c.pausada ? (
        <Mensaje tipo="aviso">
          <p>{DEJO_DE_ACTUALIZARSE}</p>
          <button
            type="button"
            className={`mt-2 ${botonSecundarioLegible}`}
            onClick={() => {
              // El botón se va con la pausa, así que el foco vuelve al título.
              titulo.current?.focus();
              reanudar();
            }}
          >
            {ACTUALIZAR}
          </button>
        </Mensaje>
      ) : (
        c.ultimaRevision !== null && <p className="text-sm text-tinta-suave">{seActualizaSola(c.ultimaRevision)}</p>
      )}
      {c.falla !== null && (
        <Mensaje tipo="error">
          <p>{FALLA_DE_LOS_MENSAJES}</p>
          <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={c.falla === "anteriores" ? verAnteriores : reanudar}>
            {VOLVER_A_CARGAR_LOS_MENSAJES}
          </button>
        </Mensaje>
      )}
      {c.escribible ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            enviar();
          }}
        >
          <Mensaje tipo="aviso" nota id={`${prefijo}-aviso`}>
            <p className="text-base font-semibold text-tinta">{AVISO_FIJO}</p>
          </Mensaje>
          <div>
            <label htmlFor={`${prefijo}-campo`} className="text-base font-medium text-tinta">
              {ESCRIBA_SU_MENSAJE}
            </label>
            <textarea
              id={`${prefijo}-campo`}
              ref={campoRef}
              rows={3}
              autoComplete="off"
              className={campo}
              value={c.texto}
              readOnly={c.enviando}
              aria-invalid={c.errorDeEnvio !== null}
              aria-describedby={`${prefijo}-aviso${c.errorDeEnvio === null ? "" : ` ${prefijo}-error`}`}
              onChange={(e) => c.escribir(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
                e.preventDefault();
                enviar();
              }}
            />
            <p className="mt-1 text-right text-sm tabular-nums text-tinta-suave">{contadorDe(largoDe(c.texto))}</p>
          </div>
          {c.errorDeEnvio !== null && (
            <Mensaje tipo="error" id={`${prefijo}-error`}>
              {c.errorDeEnvio}
            </Mensaje>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={botonLegible} disabled={c.enviando} aria-disabled={!c.cargada}>
              {c.enviando ? ENVIANDO : ENVIAR_MENSAJE}
            </button>
            {cerrar}
          </div>
        </form>
      ) : (
        <>
          <Mensaje tipo="aviso" nota>
            {c.motivo ?? (lado === "PROFESOR" ? SIN_COORDINACION : SIN_DOCENTE_EN_EL_CURSO)}
          </Mensaje>
          <div>{cerrar}</div>
        </>
      )}
    </section>
  );
}
