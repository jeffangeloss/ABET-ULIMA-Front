import { useEffect, useId, useLayoutEffect, useRef, type FormEvent } from "react";
import { botonLegible, botonSecundarioLegible, campoLegible } from "./estilos";
import { EsqueletoDeFilas } from "./EsqueletoDeFilas";
import { Mensaje } from "./Mensaje";
import { useConversacion, type Borradores } from "./useConversacion";
import { horaDeLima } from "../servicios/formato";
import {
  ACTUALIZAR,
  AVISO_FIJO,
  CERRAR_LA_CONVERSACION,
  claveDe,
  contadorDe,
  ENVIANDO,
  ENVIAR_MENSAJE,
  ESCRIBA_SU_MENSAJE,
  FALLA_DE_LOS_MENSAJES,
  largoDe,
  MENSAJES_NUEVOS,
  nombreDelLado,
  parejaDe,
  QUIEN_LA_LEE,
  quienesLeenElHilo,
  SIN_COORDINACION,
  SIN_DOCENTE_EN_EL_CURSO,
  SIN_OTRA_COORDINACION_DE_CARRERA,
  TODAVIA_NO_HAY,
  TOPE_DEL_MENSAJE,
  ultimaRevision,
  USTED,
  VER_ANTERIORES,
  VOLVER_A_CARGAR_LOS_MENSAJES,
  type Resumen,
} from "../servicios/mensajes";

/** A cuántos píxeles del final la lista cuenta como «al final» y sigue al mensaje nuevo. */
const CERCA_DEL_FINAL = 40;
const estaAlFinal = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight < CERCA_DEL_FINAL;

/** El alto que deja la conversación entera a la vista: el de la ventana menos lo demás de la conversación, entre 9 y 20 rem. */
const ALTO_DE_LA_LISTA = "max-h-[clamp(9rem,100svh_-_35rem,20rem)] min-[56.25rem]:max-h-[clamp(9rem,100svh_-_31rem,20rem)]";

interface Props {
  periodo: string;
  conversacion: Resumen;
  /** R28-016. Con quién es, ya escrita con la lista de la ruta 39. */
  contraparte: string;
  /** Los de la pantalla que la abre. */
  borradores: Borradores;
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
  const clave = `${props.periodo}#${claveDe(props.conversacion)}`;
  return <Abierta key={clave} clave={clave} {...props} />;
}

function Abierta({ clave, periodo, conversacion, contraparte, borradores, vez = 0, alLeer, alCerrar }: Props & { clave: string }) {
  const { lado } = conversacion;
  const hilo = "carrera" in conversacion ? conversacion : undefined;
  const c = useConversacion({
    destino: { periodo, ...parejaDe(conversacion) },
    lado,
    sinLeer: conversacion.sin_leer,
    puedeEscribir: conversacion.puede_escribir,
    borradores,
    clave,
    alLeer: () => alLeer?.(claveDe(conversacion)),
  });
  const prefijo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  const seccion = useRef<HTMLElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const motivoRef = useRef<HTMLDivElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const alFinal = useRef(true);
  const primeraVista = useRef(true);
  /** Lo que medía la lista antes de sumar los anteriores encima. */
  const antesDeSumar = useRef<{ alto: number; arriba: number } | null>(null);

  const { actualizar } = c;
  const vezAnterior = useRef(vez);
  // La página se mueve lo justo para que la conversación entera quede a la vista, o su comienzo si no cabe. `focus()` solo mueve lo que no
  // se ve, y con el título asomado abajo no movía nada.
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    seccion.current?.scrollIntoView?.({ block: "nearest" });
    if (vezAnterior.current !== vez) actualizar();
    vezAnterior.current = vez;
  }, [vez, actualizar]);
  // La lista mide más que su esqueleto: al llegar los mensajes se acomoda otra vez, si la persona sigue en el título.
  useEffect(() => {
    if (c.cargada && document.activeElement === titulo.current) seccion.current?.scrollIntoView?.({ block: "nearest" });
  }, [c.cargada]);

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
    } else if (alFinal.current) {
      const nuevo = primeraVista.current ? el.querySelector<HTMLElement>("[data-nuevo]") : null;
      // Al abrir con mensajes sin leer, la lista empieza en el divisor. Si lo nuevo cabe entero, el navegador la deja al final.
      el.scrollTop = nuevo === null ? el.scrollHeight : nuevo.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
      alFinal.current = estaAlFinal(el);
    }
    if (c.cargada) primeraVista.current = false;
  }, [c.mensajes, c.cargada]);

  // Si la escritura se cierra con el foco en el formulario, el foco va al motivo, que así también se lee. Al abrir, el foco está en el título.
  useLayoutEffect(() => {
    if (!c.escribible && document.activeElement === document.body) motivoRef.current?.focus();
  }, [c.escribible]);

  // Un 403 quita el formulario y los mensajes. Si el foco estaba en ellos va al título, que sigue; el motivo ya se anuncia como alerta.
  useLayoutEffect(() => {
    if (c.sinAcceso !== null && document.activeElement === document.body) titulo.current?.focus();
  }, [c.sinAcceso]);

  // El botón deshabilitado mientras responde la ruta 41 pierde el foco, que vuelve al campo con el envío hecho o rechazado, salvo que la
  // persona ya lo haya puesto fuera de la conversación. Va con el dibujo, para que ninguna tecla caiga entre el botón de vuelta y el foco.
  const enviaba = useRef(false);
  useLayoutEffect(() => {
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

  const largo = largoDe(c.texto);
  const sinContraparte = lado === "COORDINACION"
    ? (hilo === undefined ? SIN_DOCENTE_EN_EL_CURSO : SIN_OTRA_COORDINACION_DE_CARRERA)
    : SIN_COORDINACION;
  const enviar = () => {
    alFinal.current = true;
    void c.enviar(() => campoRef.current?.focus());
  };
  // El botón se va con el reintento que sale bien, así que el foco pasa al título en vez de caer en `body`.
  const reintentar = (pedir: () => void) => {
    titulo.current?.focus();
    pedir();
  };
  const verAnteriores = () =>
    void c.verAnteriores(() => {
      const el = lista.current;
      if (el !== null) antesDeSumar.current = { alto: el.scrollHeight, arriba: el.scrollTop };
    });

  return (
    <section
      ref={seccion}
      data-componente="conversacion"
      aria-labelledby={`${prefijo}-titulo`}
      className={`${marco} min-h-0 scroll-my-5`}
    >
      {encabezado}
      <p className="text-base text-tinta">{hilo === undefined ? QUIEN_LA_LEE : quienesLeenElHilo(hilo)}</p>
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
          <div
            ref={lista}
            role="log"
            aria-live="polite"
            aria-labelledby={`${prefijo}-titulo`}
            tabIndex={c.mensajes.length === 0 ? undefined : 0}
            className={`${ALTO_DE_LA_LISTA} overflow-y-auto [overflow-anchor:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco`}
            onScroll={(e) => {
              alFinal.current = estaAlFinal(e.currentTarget);
            }}
          >
            {c.mensajes.length > 0 && (
              <ol role="list" className="flex flex-col gap-2">
                {c.mensajes.map((m) => {
                  const propio = m.lado === lado;
                  return (
                    <li key={m.mensaje_id} data-mensaje={m.mensaje_id} data-nuevo={m.mensaje_id === c.primerNuevo ? "" : undefined}>
                      {m.mensaje_id === c.primerNuevo && (
                        <p className="mb-2 flex items-center gap-3 text-sm text-tinta-suave">
                          <span aria-hidden="true" className="flex-1 border-t border-linea" />
                          {MENSAJES_NUEVOS}
                          <span aria-hidden="true" className="flex-1 border-t border-linea" />
                        </p>
                      )}
                      <div className={`rounded-sm border p-3 text-tinta ${propio ? "ml-8 border-borde-campo bg-superficie sm:ml-16" : "mr-8 border-linea bg-papel sm:mr-16"}`}>
                        <p className="text-sm">
                          <span className="font-semibold">{hilo === undefined ? (propio ? USTED : contraparte) : nombreDelLado(hilo, m.lado)}</span> <span className="inline-block">{horaDeLima(m.enviado_en)}</span>
                        </p>
                        <p className="mt-1 text-base break-words whitespace-pre-wrap">{m.texto}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </>
      )}
      {c.cargada && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" className={botonSecundarioLegible} onClick={() => void actualizar()}>
            {ACTUALIZAR}
          </button>
          {c.ultimaRevision !== null && c.falla !== "nuevos" && <p className="text-sm text-tinta-suave">{ultimaRevision(c.ultimaRevision)}</p>}
        </div>
      )}
      {c.falla !== null && (
        <Mensaje tipo="error">
          <p>{FALLA_DE_LOS_MENSAJES}</p>
          {/* Con la conversación cargada, lo nuevo se reintenta con «Actualizar», que ya está a la vista. */}
          {(c.falla === "anteriores" || !c.cargada) && (
            <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => reintentar(c.falla === "anteriores" ? verAnteriores : () => void actualizar())}>
              {VOLVER_A_CARGAR_LOS_MENSAJES}
            </button>
          )}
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
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <label htmlFor={`${prefijo}-campo`} className="text-base font-medium text-tinta">
                {ESCRIBA_SU_MENSAJE}
              </label>
              <p className={`text-sm tabular-nums ${largo > TOPE_DEL_MENSAJE ? "font-semibold text-error-texto" : "text-tinta-suave"}`}>{contadorDe(largo)}</p>
            </div>
            <textarea
              id={`${prefijo}-campo`}
              ref={campoRef}
              rows={3}
              autoComplete="off"
              className={campoLegible}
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
          </div>
          {c.errorDeEnvio !== null && (
            <Mensaje tipo="error" id={`${prefijo}-error`}>
              {c.errorDeEnvio}
            </Mensaje>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={`${botonLegible} min-w-38`} disabled={c.enviando} aria-disabled={!c.cargada}>
              {c.enviando ? ENVIANDO : ENVIAR_MENSAJE}
            </button>
            {cerrar}
          </div>
        </form>
      ) : (
        <>
          <div ref={motivoRef} tabIndex={-1} className="outline-none">
            <Mensaje tipo="aviso" nota>
              {c.motivo ?? sinContraparte}
            </Mensaje>
          </div>
          <div>{cerrar}</div>
        </>
      )}
    </section>
  );
}
