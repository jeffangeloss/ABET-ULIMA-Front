// Spec 022, T351 (J-176). El guardado automático con versión de P4, extraído de AnalisisPorIndicador.tsx sin cambiar su comportamiento
// para que P12 lo comparta. El borrador se guarda tras la pausa de 2,5 s, a lo sumo a los 15 s de escribir sin pausa y al salir del
// campo, con un PUT a la vez y una sola versión. El hook no sabe de la ruta: recibe cómo armar el cuerpo y cómo enviarlo.
import { useEffect, useRef, useState } from "react";
import { ErrorApi } from "../../servicios/api";
import { horaCorta } from "../../servicios/formato";
import { msgTope } from "../../servicios/mejora";

/** J-30. 2,5 s después de la última tecla, con un máximo de 15 s si se escribe sin pausa. */
export const PAUSA_MS = 2500;
export const MAXIMO_MS = 15_000;

/** Lo que la pantalla dice del último guardado. `B` es el borrador vigente que trae el 409 de otra pestaña. */
export type Guardado<B> =
  | { tipo: "nada" }
  | { tipo: "guardando" }
  | { tipo: "guardado"; hora: string }
  | { tipo: "error" }
  | { tipo: "rechazo"; detalle: string }
  | { tipo: "conflicto"; detalle: string; borrador: B }
  | { tipo: "reemplazada"; detalle: string; cargaNueva: number };

/** El error o el rechazo del último guardado, que sigue en pantalla mientras sale el siguiente. */
export type FalloDeGuardado<B> = Extract<Guardado<B>, { tipo: "error" | "rechazo" }>;

export interface OpcionesDelGuardado<T, C, B> {
  /** Los textos de partida, que se piden una sola vez al montar. */
  textosIniciales: () => T;
  /** La versión del borrador leída, 0 sin borrador. */
  versionInicial: number;
  /** El cuerpo del PUT con los textos y la versión vigente. */
  armar: (textos: T, version: number) => C;
  /** La clave que repite un cuerpo rechazado con 422, para no enviarlo otra vez mientras el texto no cambie (US-53). */
  claveDe: (cuerpo: C) => string;
  /** El PUT. Con `keepalive` sale aunque la página se cierre. */
  enviar: (cuerpo: C, opciones: { keepalive: boolean }) => Promise<{ version: number; actualizado_en: string | null }>;
  /** Verdadero si algún campo pasa el tope, y entonces no se envía. */
  excede: (textos: T) => boolean;
  tope: number;
  /** Si al exceder el tope el guardado dice «Cada campo admite hasta N caracteres.». P4 lo apaga porque cada campo ya lo dice bajo su contador (spec 021). */
  avisarTope?: boolean;
  /** El borrador vigente del 409 por versión, o null si el error no lo trae. */
  borradorDelConflicto: (error: ErrorApi) => B | null;
  /** Verdadero si los textos de partida se guardan al montar sin esperar a que la persona escriba (US-54). */
  guardarAlMontar?: boolean;
  /** Sube cada vez que App vuelve a tener sesión, para reintentar el guardado que recibió un 401 (AD-22). */
  sesion?: number;
  /** Avisa si hay texto sin guardar, para que un 401 deje la pantalla oculta bajo el ingreso en vez de desmontarla. */
  alCambiarPendiente?: (pendiente: boolean) => void;
  /** Al desmontarse con texto sin guardar se envía, salvo que esto responda que la salida lo descarta («Salir», otro usuario). */
  descartaAlSalir?: () => boolean;
  /** Se llama cuando el PUT responde 200, antes de decir «Borrador guardado a las…». */
  alGuardar?: () => void;
}

export function useGuardadoConVersion<T, C, B>(opciones: OpcionesDelGuardado<T, C, B>) {
  const { armar, claveDe, enviar, excede, tope, borradorDelConflicto, alGuardar, sesion } = opciones;
  const avisarTope = opciones.avisarTope ?? true;
  const [textos, setTextos] = useState<T>(opciones.textosIniciales);
  const [guardado, setGuardadoCrudo] = useState<Guardado<B>>({ tipo: "nada" });
  // El error o el rechazo del último guardado sigue en pantalla mientras sale el siguiente, para que quitarlo no desplace las
  // casillas entre el mousedown y el mouseup del clic que lo provoca. Lo quita la respuesta del Back.
  const [fallo, setFallo] = useState<FalloDeGuardado<B> | null>(null);
  function setGuardado(g: Guardado<B>) {
    setGuardadoCrudo(g);
    if (g.tipo === "error" || g.tipo === "rechazo") setFallo(g);
    else if (g.tipo !== "guardando") setFallo(null);
  }

  const textosRef = useRef(textos);
  const versionRef = useRef(opciones.versionInicial);
  const sucioRef = useRef(false);
  const enVueloRef = useRef<Promise<boolean> | null>(null);
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const primerCambioRef = useRef<number | null>(null);
  /** Los registros que la API rechazó con 422, para no repetir el PUT mientras el texto no cambie (US-53). */
  const rechazadoRef = useRef<string | null>(null);
  /** Un 409 por versión o por reemplazo detiene el guardado automático hasta que la persona elige. */
  const detenidoRef = useRef(false);
  const esperaSesionRef = useRef(false);
  const avisarRef = useRef(opciones.alCambiarPendiente);
  avisarRef.current = opciones.alCambiarPendiente;
  const descartaRef = useRef(opciones.descartaAlSalir);
  descartaRef.current = opciones.descartaAlSalir;
  /** Verdadero desde que la pantalla se desmontó. Solo entonces «Salir» o el cambio de usuario descartan: con la pantalla oculta bajo el ingreso, usuarioRef es null y no debe frenar el reintento de AD-22. */
  const desmontadoRef = useRef(false);
  const descartado = () => desmontadoRef.current && descartaRef.current?.() === true;

  function limpiarTemporizador() {
    if (temporizadorRef.current !== null) clearTimeout(temporizadorRef.current);
    temporizadorRef.current = null;
  }

  function programar() {
    if (detenidoRef.current) return;
    const ahora = Date.now();
    primerCambioRef.current ??= ahora;
    limpiarTemporizador();
    const espera = Math.max(0, Math.min(PAUSA_MS, MAXIMO_MS - (ahora - primerCambioRef.current)));
    temporizadorRef.current = setTimeout(() => void guardarRef.current(), espera);
  }

  async function guardar(keepalive = false): Promise<boolean> {
    limpiarTemporizador();
    if (enVueloRef.current || detenidoRef.current || descartado()) return false;
    const t = textosRef.current;
    if (excede(t)) {
      if (avisarTope) setGuardado({ tipo: "rechazo", detalle: msgTope(tope) });
      return false;
    }
    const cuerpo = armar(t, versionRef.current);
    const clave = claveDe(cuerpo);
    if (clave === rechazadoRef.current) return false;
    sucioRef.current = false;
    primerCambioRef.current = null;
    setGuardado({ tipo: "guardando" });
    const promesa = (async () => {
      try {
        const r = await enviar(cuerpo, { keepalive });
        versionRef.current = r.version;
        rechazadoRef.current = null;
        alGuardar?.();
        setGuardado({ tipo: "guardado", hora: horaCorta(r.actualizado_en ?? new Date().toISOString()) });
        // Un PUT que responde después de «Salir» o del cambio de usuario no programa otro: el texto pendiente se descarta (AD-22).
        if (sucioRef.current && !descartado()) programar();
        // Desmontado, la limpieza ya avisó a App, que puede tener otra pantalla con texto pendiente.
        else if (!desmontadoRef.current) avisarRef.current?.(false);
        return true;
      } catch (e) {
        sucioRef.current = true;
        const vigente = e instanceof ErrorApi ? borradorDelConflicto(e) : null;
        if (!(e instanceof ErrorApi)) {
          setGuardado({ tipo: "error" });
        } else if (e.status === 401) {
          // App deja la pantalla oculta bajo el ingreso con el texto en memoria y sube «sesion» cuando vuelve el mismo usuario.
          esperaSesionRef.current = true;
          setGuardado({ tipo: "error" });
        } else if (e.status === 409 && e.reemplazadaPor !== null) {
          detenidoRef.current = true;
          setGuardado({ tipo: "reemplazada", detalle: e.detail, cargaNueva: e.reemplazadaPor });
        } else if (e.status === 409 && vigente !== null) {
          detenidoRef.current = true;
          setGuardado({ tipo: "conflicto", detalle: e.detail, borrador: vigente });
        } else if (e.status === 422 || e.status === 409) {
          rechazadoRef.current = clave;
          setGuardado({ tipo: "rechazo", detalle: e.detail });
        } else {
          setGuardado({ tipo: "error" });
        }
        return false;
      } finally {
        enVueloRef.current = null;
      }
    })();
    enVueloRef.current = promesa;
    return promesa;
  }
  const guardarRef = useRef(guardar);
  guardarRef.current = guardar;

  /** Aplica un cambio a los textos, marca la pantalla como sucia y programa el guardado tras la pausa. */
  function cambiar(actualizar: (actuales: T) => T) {
    const nuevos = actualizar(textosRef.current);
    textosRef.current = nuevos;
    setTextos(nuevos);
    sucioRef.current = true;
    avisarRef.current?.(true);
    programar();
  }

  /** Al salir de un campo, guarda sin esperar la pausa si hay algo sin guardar. */
  function salir() {
    if (sucioRef.current) void guardar();
  }

  // El texto traído de la carga reemplazada se guarda en esta carga sin esperar a que la persona escriba.
  const traidoRef = useRef(opciones.guardarAlMontar === true);
  useEffect(() => {
    if (!traidoRef.current) return;
    traidoRef.current = false;
    sucioRef.current = true;
    avisarRef.current?.(true);
    void guardarRef.current();
  }, []);

  // AD-22. Con la sesión de vuelta, el guardado que recibió el 401 sale otra vez con la misma versión.
  useEffect(() => {
    if (!esperaSesionRef.current) return;
    esperaSesionRef.current = false;
    void guardarRef.current();
  }, [sesion]);

  // J-30. Al salir de la página, el borrador pendiente sale con keepalive.
  useEffect(() => {
    const alOcultar = () => {
      if (sucioRef.current) void guardarRef.current(true);
    };
    window.addEventListener("pagehide", alOcultar);
    desmontadoRef.current = false;
    return () => {
      window.removeEventListener("pagehide", alOcultar);
      desmontadoRef.current = true;
      // Dejar la pantalla con texto o casillas sin guardar envía el guardado con keepalive, porque Safari y Firefox de macOS no enfocan
      // la casilla con el clic y su salida de foco nunca ocurre. «Salir» y el cambio de usuario descartan (AD-22).
      limpiarTemporizador();
      if (sucioRef.current && !detenidoRef.current && !descartado()) void guardarRef.current(true);
      avisarRef.current?.(false);
    };
  }, []);

  /**
   * Al cambiar de pestaña de PI (spec 021): guarda lo pendiente. Con un PUT en vuelo espera a que termine bien y entonces envía lo que
   * quedó sucio, salvo que la salida lo descarte.
   */
  function guardarPendiente() {
    if (!sucioRef.current) return;
    const enVuelo = enVueloRef.current;
    if (enVuelo) {
      void enVuelo.then((bien) => {
        if (bien && sucioRef.current && !descartaRef.current?.()) void guardar();
      });
    } else {
      void guardar();
    }
  }

  /** El 409 de otra pestaña, «Conservar el texto de esta pantalla»: sigue con la versión vigente y guarda lo de la pantalla. */
  function conservarPantalla(version: number) {
    versionRef.current = version;
    detenidoRef.current = false;
    sucioRef.current = true;
    void guardar();
  }

  /** El 409 de otra pestaña, «Usar el texto guardado»: la pantalla toma los textos y la versión vigentes. */
  function usarGuardado(version: number, nuevos: T) {
    textosRef.current = nuevos;
    setTextos(nuevos);
    versionRef.current = version;
    detenidoRef.current = false;
    sucioRef.current = false;
    setGuardado({ tipo: "nada" });
    avisarRef.current?.(false);
  }

  /**
   * Antes de declarar. Espera al guardado en vuelo y envía el pendiente (o el arreglo vacío si todavía no hay versión). Devuelve la
   * versión que quedó guardada, o null si el guardado no salió bien y no se debe declarar.
   */
  async function asegurarGuardado(): Promise<number | null> {
    limpiarTemporizador();
    while (enVueloRef.current) await enVueloRef.current;
    if (sucioRef.current || versionRef.current === 0) {
      const bien = await guardar();
      if (!bien) return null;
    }
    return versionRef.current;
  }

  /** El 409 por versión que llegó al declarar: detiene el guardado automático y ofrece elegir. */
  function marcarConflicto(detalle: string, borrador: B) {
    detenidoRef.current = true;
    setGuardado({ tipo: "conflicto", detalle, borrador });
  }

  return {
    textos,
    /** La versión del último guardado, para saber si un guardado llegó mientras una declaración estaba en vuelo. */
    versionGuardada: () => versionRef.current,
    /** Los textos al instante, sin esperar al dibujo, para llevarlos a otra pantalla. */
    textosActuales: () => textosRef.current,
    guardado,
    fallo,
    cambiar,
    salir,
    guardarPendiente,
    conservarPantalla,
    usarGuardado,
    asegurarGuardado,
    marcarConflicto,
  };
}
