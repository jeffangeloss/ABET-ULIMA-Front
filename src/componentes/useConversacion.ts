import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorApi } from "../servicios/api";
import { pedirAvisosDeNuevo } from "../servicios/avisos";
import { horaCorta } from "../servicios/formato";
import {
  CLAVE_YA_USADA,
  enviarMensaje,
  LARGO_DEL_MENSAJE,
  largoDe,
  leerMensajes,
  marcarLeida,
  TOPE_DEL_MENSAJE,
  type Destino,
  type Lado,
  type MensajeDeTexto,
} from "../servicios/mensajes";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

/** FR-382. Cada cuánto se consulta la ruta 40, hasta cuánto se espacia tras una falla y cuánto dura sin actividad antes de la pausa. */
const ESPERA_MS = 30_000;
const ESPERA_MAXIMA_MS = 120_000;
const SIN_ACTIVIDAD_MS = 5 * 60_000;

/**
 * Lo escrito y no enviado de cada conversación, en la memoria de la pantalla que las abre: se va con ella. Guarda también la clave del
 * último intento, para que reenviar el mismo texto tras cerrar y volver a abrir no lo duplique.
 */
export type Borradores = Map<string, { texto: string; envio: string | null }>;

/** Une dos tramos sin repetir un mensaje, en el orden de `mensaje_id`, que es el de llegada. */
function unir(a: readonly MensajeDeTexto[], b: readonly MensajeDeTexto[]): MensajeDeTexto[] {
  return [...new Map([...a, ...b].map((m) => [m.mensaje_id, m])).values()].sort((x, y) => x.mensaje_id - y.mensaje_id);
}

/**
 * Spec 028, FR-375 a FR-382. Lo que sabe una conversación abierta. Montarla la abre y pide la ruta 40, y desmontarla la cierra y cancela su
 * consulta pendiente. Mientras está a la vista consulta cada 30 segundos desde que terminó la anterior, así que nunca hay dos a la vez. Los mensajes viven solo aquí, y el texto a medio escribir también en `borradores`. El 401 de cualquiera de sus rutas lo avisa `pedir`.
 */
export function useConversacion({
  destino,
  lado,
  sinLeer,
  puedeEscribir,
  borradores,
  clave,
  alLeer,
}: {
  destino: Destino;
  lado: Lado;
  sinLeer: number;
  puedeEscribir: boolean;
  borradores: Borradores;
  /** La de esta conversación en `borradores`. */
  clave: string;
  alLeer?: () => void;
}) {
  const { periodo, asignatura, profesor } = destino;
  const [mensajes, setMensajes] = useState<MensajeDeTexto[]>([]);
  const [cargada, setCargada] = useState(false);
  const [hayAnteriores, setHayAnteriores] = useState(false);
  const [falla, setFalla] = useState<"nuevos" | "anteriores" | null>(null);
  const [sinAcceso, setSinAcceso] = useState<string | null>(null);
  const [escribible, setEscribible] = useState(puedeEscribir);
  /** El `detail` del 409 que cerró la escritura, que manda sobre el texto que deduce la pantalla. */
  const [motivo, setMotivo] = useState<string | null>(null);
  const [texto, setTexto] = useState(() => borradores.get(clave)?.texto ?? "");
  const [errorDeEnvio, setErrorDeEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [cargandoAnteriores, setCargandoAnteriores] = useState(false);
  /** Hasta qué mensaje estaba leída al abrirla o al enviar. Lo de la otra parte que sigue lleva el divisor encima, también tras la ruta 42. */
  const [leidoHasta, setLeidoHasta] = useState(0);

  const [ultimaRevision, setUltimaRevision] = useState<string | null>(null);
  const [pausada, setPausada] = useState(false);

  const consulta = useRef<AbortController | null>(null);
  const anteriores = useRef<AbortController | null>(null);
  /** El último mensaje que trajo la ruta 40. El de un envío no cuenta, porque puede haber uno anterior que todavía no llegó. */
  const ultimoRecibido = useRef<number | null>(null);
  /** El último mensaje de la otra parte que trajo la ruta 40, y hasta cuál salió ya la ruta 42. */
  const ultimoAjeno = useRef(0);
  const marcado = useRef(0);
  const montada = useRef(false);
  const perdida = useRef(false);
  const enCurso = useRef(false);
  const envio = useRef<string | null>(borradores.get(clave)?.envio ?? null);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const relojDeLaPausa = useRef<ReturnType<typeof setTimeout>>(undefined);
  const espera = useRef(ESPERA_MS);
  const enPausa = useRef(false);
  const alLeerRef = useRef(alLeer);
  alLeerRef.current = alLeer;
  const destinoRef = useRef(destino);
  destinoRef.current = destino;
  const inicial = useRef({ lado, sinLeer });

  const perderElAcceso = useCallback((detail: string) => {
    perdida.current = true;
    clearTimeout(reloj.current);
    clearTimeout(relojDeLaPausa.current);
    consulta.current?.abort();
    anteriores.current?.abort();
    envio.current = null;
    borradores.delete(clave);
    setMensajes([]);
    setTexto("");
    setErrorDeEnvio(null);
    setSinAcceso(detail);
  }, [borradores, clave]);

  /** FR-379. Marca lo que se ve, si trae algo de la otra parte que falta marcar. Con la pestaña oculta o tras una falla queda para la próxima. */
  const marcar = useCallback(() => {
    const hasta = ultimoRecibido.current;
    if (hasta === null || document.visibilityState !== "visible" || ultimoAjeno.current <= marcado.current) return;
    const antes = marcado.current;
    marcado.current = hasta;
    marcarLeida(destinoRef.current, hasta)
      .then(() => {
        // Aunque la conversación ya se cerró, la lectura quedó anotada y la campana tiene que bajar.
        void pedirAvisosDeNuevo();
        alLeerRef.current?.();
      })
      .catch((e: unknown) => {
        if (marcado.current === hasta) marcado.current = antes;
        if (e instanceof ErrorApi && e.status === 403) perderElAcceso(e.detail);
      });
  }, [perderElAcceso]);

  const consultarRef = useRef<() => void>(() => {});
  /** Cuenta la espera de la próxima consulta, salvo que nadie mire. */
  const programar = useCallback(() => {
    clearTimeout(reloj.current);
    if (!montada.current || perdida.current || enPausa.current || document.visibilityState !== "visible") return;
    reloj.current = setTimeout(() => consultarRef.current(), espera.current);
  }, []);

  /** La cuenta hizo algo aquí: los 5 minutos de la pausa empiezan de nuevo. */
  const anotarActividad = useCallback(() => {
    clearTimeout(relojDeLaPausa.current);
    if (perdida.current || enPausa.current) return;
    relojDeLaPausa.current = setTimeout(() => {
      enPausa.current = true;
      clearTimeout(reloj.current);
      setPausada(true);
    }, SIN_ACTIVIDAD_MS);
  }, []);

  const quitarLaPausa = useCallback(() => {
    enPausa.current = false;
    setPausada(false);
    anotarActividad();
  }, [anotarActividad]);

  /** Pide lo nuevo a la ruta 40, en una sola consulta a la vez: la que estaba en curso se cancela. */
  const consultar = useCallback(async () => {
    if (perdida.current) return;
    clearTimeout(reloj.current);
    consulta.current?.abort();
    const control = new AbortController();
    consulta.current = control;
    try {
      let hayMas = true;
      while (hayMas) {
        const desde = ultimoRecibido.current;
        const pagina = await leerMensajes(destinoRef.current, desde === null ? {} : { desde }, control.signal);
        if (control.signal.aborted) return;
        const ultimo = pagina.mensajes.at(-1)?.mensaje_id ?? null;
        if (desde === null) {
          setHayAnteriores(pagina.hay_mas);
          const { sinLeer } = inicial.current;
          const ajenos = pagina.mensajes.filter((m) => m.lado !== inicial.current.lado);
          const primero = sinLeer > 0 ? ajenos.at(-Math.min(sinLeer, ajenos.length)) : undefined;
          setLeidoHasta(primero === undefined ? (ultimo ?? 0) : primero.mensaje_id - 1);
        }
        if (ultimo !== null) ultimoRecibido.current = ultimo;
        setMensajes((m) => unir(m, pagina.mensajes));
        setEscribible(pagina.puede_escribir);
        if (pagina.puede_escribir) setMotivo(null);
        ultimoAjeno.current = pagina.mensajes.filter((m) => m.lado !== inicial.current.lado).at(-1)?.mensaje_id ?? ultimoAjeno.current;
        marcar();
        // Sin `desde`, `hay_mas` habla de los anteriores, que los pide la persona.
        hayMas = desde !== null && pagina.hay_mas && ultimo !== null;
      }
      setCargada(true);
      setFalla(null);
      setUltimaRevision(horaCorta(new Date().toISOString()));
      espera.current = ESPERA_MS;
      programar();
    } catch (e) {
      if (control.signal.aborted) return;
      if (e instanceof ErrorApi && e.status === 403) perderElAcceso(e.detail);
      else {
        setFalla("nuevos");
        espera.current = Math.min(espera.current * 2, ESPERA_MAXIMA_MS);
        // Un 401 lleva al ingreso y un 404 es un Back sin esta ruta: ninguno se vuelve a pedir por reloj.
        if (!(e instanceof ErrorApi && (e.status === 401 || e.status === 404))) programar();
      }
    }
  }, [marcar, perderElAcceso, programar]);
  consultarRef.current = () => void consultar();

  /** Abrir otra vez, volver a la pestaña o pulsar «Actualizar» consultan en ese momento y cuentan de nuevo, también desde la pausa. */
  const reanudar = useCallback(() => {
    quitarLaPausa();
    void consultar();
  }, [quitarLaPausa, consultar]);

  useEffect(() => {
    montada.current = true;
    reanudar();
    const alCambiarLaPestana = () => {
      if (document.visibilityState === "visible") return reanudar();
      clearTimeout(reloj.current);
      clearTimeout(relojDeLaPausa.current);
    };
    document.addEventListener("visibilitychange", alCambiarLaPestana);
    return () => {
      montada.current = false;
      document.removeEventListener("visibilitychange", alCambiarLaPestana);
      clearTimeout(reloj.current);
      clearTimeout(relojDeLaPausa.current);
      consulta.current?.abort();
      anteriores.current?.abort();
    };
  }, [reanudar, periodo, asignatura, profesor]);

  /** «Ver mensajes anteriores». `antesDeSumar` mide la lista para que el mensaje que se leía siga en su lugar. */
  async function verAnteriores(antesDeSumar: () => void) {
    if (anteriores.current !== null || mensajes.length === 0) return;
    const control = new AbortController();
    anteriores.current = control;
    setCargandoAnteriores(true);
    try {
      const pagina = await leerMensajes(destino, { antes: mensajes[0].mensaje_id }, control.signal);
      if (control.signal.aborted) return;
      antesDeSumar();
      setMensajes((m) => unir(pagina.mensajes, m));
      setHayAnteriores(pagina.hay_mas);
      setFalla(null);
    } catch (e) {
      if (control.signal.aborted) return;
      if (e instanceof ErrorApi && e.status === 403) perderElAcceso(e.detail);
      else setFalla("anteriores");
    } finally {
      if (anteriores.current === control) anteriores.current = null;
      setCargandoAnteriores(false);
    }
  }

  function escribir(valor: string) {
    // Un texto editado es otro mensaje, así que lleva otra clave de envío.
    envio.current = null;
    if (valor === "") borradores.delete(clave);
    else borradores.set(clave, { texto: valor, envio: null });
    setTexto(valor);
    if (enPausa.current) reanudar();
    else anotarActividad();
  }

  /** `alCorregir` corre si el texto no sale por su largo: la persona lo corrige en el campo. */
  async function enviar(alCorregir: () => void) {
    if (enCurso.current || !cargada) return;
    const estabaEnPausa = enPausa.current;
    if (texto.trim() === "" || largoDe(texto) > TOPE_DEL_MENSAJE) {
      setErrorDeEnvio(LARGO_DEL_MENSAJE);
      alCorregir();
      return;
    }
    enCurso.current = true;
    quitarLaPausa();
    setEnviando(true);
    setErrorDeEnvio(null);
    const intento = (envio.current ??= crypto.randomUUID());
    borradores.set(clave, { texto, envio: intento });
    // Con la conversación cerrada a mitad del envío, el borrador puede ser ya otro texto, que se conserva.
    const sigueSiendoEste = () => borradores.get(clave)?.envio === intento;
    try {
      const enviado = await enviarMensaje(destino, texto, intento);
      if (sigueSiendoEste()) borradores.delete(clave);
      if (!montada.current || perdida.current) return;
      envio.current = null;
      setTexto("");
      setMensajes((m) => unir(m, [enviado]));
      setLeidoHasta(enviado.mensaje_id);
      void consultar();
    } catch (e) {
      const claveUsada = e instanceof ErrorApi && e.status === 409 && e.detail === CLAVE_YA_USADA;
      if (claveUsada && sigueSiendoEste()) borradores.set(clave, { texto, envio: null });
      if (!montada.current && !(e instanceof ErrorApi && e.status === 403)) return;
      if (!(e instanceof ErrorApi)) setErrorDeEnvio(MSG_NO_RESPONDE);
      else if (e.status === 403) perderElAcceso(e.detail);
      else if (e.status === 409 && !claveUsada) {
        setMotivo(e.detail);
        setEscribible(false);
      } else {
        if (claveUsada) envio.current = null;
        setErrorDeEnvio(e.detail || MSG_NO_RESPONDE);
      }
      // Un envío rechazado desde la pausa no consulta en ese momento, pero la cuenta vuelve a empezar.
      if (estabaEnPausa) programar();
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }

  const primerNuevo = mensajes.find((m) => m.lado !== lado && m.mensaje_id > leidoHasta)?.mensaje_id ?? null;
  return { mensajes, primerNuevo, cargada, hayAnteriores, cargandoAnteriores, falla, sinAcceso, escribible, motivo, texto, errorDeEnvio, enviando, ultimaRevision, pausada, reanudar, anotarActividad, verAnteriores, escribir, enviar };
}
