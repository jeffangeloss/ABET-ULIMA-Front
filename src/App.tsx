import { useEffect, useRef, useState } from "react";
import type { Textos } from "./componentes/AnalisisPorIndicador";
import { ActivarCuenta } from "./pantallas/ActivarCuenta";
import { AnalisisDelCurso } from "./pantallas/AnalisisDelCurso";
import { Avance } from "./pantallas/Avance";
import { Cargas } from "./pantallas/Cargas";
import { CompetenciasPorNivel } from "./pantallas/CompetenciasPorNivel";
import { HistoricoPorProfesor } from "./pantallas/HistoricoPorProfesor";
import { Mensajes } from "./pantallas/Mensajes";
import { Ingreso } from "./pantallas/Ingreso";
import { MisLogros } from "./pantallas/MisLogros";
import { MiSiguientePaso } from "./pantallas/MiSiguientePaso";
import { MisSecciones } from "./pantallas/MisSecciones";
import { ResultadoCarga } from "./pantallas/ResultadoCarga";
import { ResumenCurso } from "./pantallas/ResumenCurso";
import { SubirExport } from "./pantallas/SubirExport";
import { TrabajosDeLosAlumnos } from "./pantallas/TrabajosDeLosAlumnos";
import { Campana } from "./componentes/Campana";
import { LineaDeLoVencido } from "./componentes/LineaDeLoVencido";
import { PanelDeAvisos } from "./componentes/PanelDeAvisos";
import { botonSecundario } from "./componentes/estilos";
import { useHayChat, useHayChatConCarrera, usePedidosDeAvisos } from "./componentes/useAvisos";
import { useConteoDelMenu } from "./componentes/useConteoDelMenu";
import { haySesionMarcada } from "./servicios/cookie_companera";
import { memoriaVacia, olvidarParaUnCurso, olvidarTodo } from "./servicios/memoria_tablero";
import { alSesionVencida, cerrarSesion, epocaDeLosDatos, generacionDeLaSesion, listarPeriodos, sesionActual } from "./servicios/api";
import { avisosActuales, olvidarAvisos } from "./servicios/avisos";
import { MENSAJES, type Pedida } from "./servicios/mensajes";
import { contarLoPendiente } from "./servicios/pendientes";
import { fijarVigente, olvidarPrecarga, pantallaInicial, precargar, recursosDeLlegada, recursosDelFragmento, recursosDelMenu } from "./servicios/precarga";
import { puedeVerCompetencias, ROTULO_COMPETENCIAS_EN_EL_PLAN, rotuloDeAvance, rotuloDeHistorico, rotuloDeLogros, rotuloDeResumen, rotuloDeSecciones, vistaDelTablero } from "./servicios/rotulos";
import { MI_SIGUIENTE_PASO, nombreDelMenu, type Documento, type DocumentoR17 } from "./servicios/siguiente_paso";
import type { Constancia, Periodos, Seccion, Usuario } from "./servicios/tipos";

type Vista =
  /** Spec 025, US-322. P13 «Mi siguiente paso», la llegada del profesor y de la coordinación que dicta. */
  | { pantalla: "siguiente" }
  | { pantalla: "avance" }
  | { pantalla: "secciones" }
  | { pantalla: "cargas" }
  | { pantalla: "subir"; seccion: Seccion; reemplaza?: number }
  | {
      pantalla: "resultado";
      cargaId: number;
      constancia?: Constancia;
      /** Spec 005, US-54. El texto traído con «Llevar el texto a la carga N», solo en memoria. */
      textos?: Textos;
      /** Spec 005, US-52. La sección de la subida que terminó aquí, para «Subir otro archivo». */
      seccion?: Seccion;
      /** La carga que la subida rechazada pedía reemplazar, para que «Subir otro archivo» siga siendo un reemplazo. */
      reemplaza?: number;
      /** Spec 025, FR-283. El paso que pidió el botón de P13, que deja a la vista y con el foco lo que falta o «Guardar declaración». */
      paso?: 2 | 3 | 4;
    }
  | { pantalla: "logros" }
  /** Spec 009, US-92. P8. Desde la spec 026 (AD-436) también es del profesor, con sus secciones. La asignatura viene del enlace de P7 y va en el fragmento. */
  | { pantalla: "resumen"; asignatura?: string }
  /** Spec 011, US-182. P9, con la misma asignatura opcional en el fragmento y la misma apertura al profesor. */
  | { pantalla: "historico"; asignatura?: string }
  /** Spec 011, US-183. P10: la coordinación de la carrera ve el tablero y las demás cuentas leen que es de la carrera (spec 026, R26-028). */
  | { pantalla: "competencias" }
  /** Spec 022, US-279. P12 «R-18 del curso», solo de la coordinación. La asignatura es obligatoria y va en el fragmento. */
  | { pantalla: "r18"; asignatura: string }
  /** Spec 027, US-368. P14 «Trabajos de los alumnos», del profesor y de la coordinación que dicta la sección. Pide sus datos con el id del fragmento. */
  | { pantalla: "trabajos"; seccionId: number }
  /** Spec 028, US-394. P15 «Mensajes», de quien dicta o coordina un curso en el periodo vigente. */
  | { pantalla: "mensajes"; pedida?: Pedida };

type Pantalla = Vista["pantalla"];

/**
 * Spec 005, US-52 y J-34. Cada pantalla vive en el fragmento de la dirección. history.state lleva solo la ruta y la marca
 * del ingreso, nunca la constancia ni el borrador, y cada pantalla vuelve a pedir sus datos.
 */
interface EstadoDelHistorial {
  ruta: string;
  ingreso: string;
}

const ID = "([1-9][0-9]{0,14})";
const RUTA_CARGA = new RegExp(`^#/cargas/${ID}(?:\\?paso=([234]))?$`);
const RUTA_SUBIR = new RegExp(`^#/secciones/${ID}/subir(?:\\?reemplaza=${ID})?$`);
const RUTA_TRABAJOS = new RegExp(`^#/secciones/${ID}/trabajos$`);
const RUTA_RESUMEN = /^#\/resumen(?:\?asignatura=([0-9]{1,12}))?$/;
const RUTA_HISTORICO = /^#\/historico(?:\?asignatura=([0-9]{1,12}))?$/;
const RUTA_R18 = /^#\/r18\?asignatura=([0-9]{1,12})$/;
const RUTAS_FIJAS: Record<string, Vista> = {
  "#/siguiente": { pantalla: "siguiente" },
  "#/avance": { pantalla: "avance" },
  "#/secciones": { pantalla: "secciones" },
  "#/cargas": { pantalla: "cargas" },
  "#/logros": { pantalla: "logros" },
  "#/competencias": { pantalla: "competencias" },
  "#/mensajes": { pantalla: "mensajes" },
};

/** El fragmento de cada pantalla (frontend.md, sección 10.3). */
export function fragmentoDe(v: Vista): string {
  switch (v.pantalla) {
    case "subir":
      return `#/secciones/${v.seccion.seccion_id}/subir${v.reemplaza === undefined ? "" : `?reemplaza=${v.reemplaza}`}`;
    case "resultado":
      return `#/cargas/${v.cargaId}${v.paso === undefined ? "" : `?paso=${v.paso}`}`;
    case "resumen":
      return v.asignatura === undefined ? "#/resumen" : `#/resumen?asignatura=${v.asignatura}`;
    case "historico":
      return v.asignatura === undefined ? "#/historico" : `#/historico?asignatura=${v.asignatura}`;
    case "r18":
      return `#/r18?asignatura=${v.asignatura}`;
    case "trabajos":
      return `#/secciones/${v.seccionId}/trabajos`;
    default:
      return `#/${v.pantalla}`;
  }
}

/**
 * La pantalla de un fragmento, o null si es desconocido. P3 necesita la sección, así que solo vuelve si esta sesión ya la
 * abrió, y P3 recargada cae a la pantalla de llegada. P7 y P12 son solo de la coordinación. P8, P9 y P10 las abre toda cuenta con sesión (spec 026,
 * FR-313): el profesor ve su tablero en P8 y P9, y en P10 lee que las competencias son de la carrera.
 */
function vistaDe(fragmento: string, usuario: Usuario, secciones: Map<number, Seccion>): Vista | null {
  const fija = RUTAS_FIJAS[fragmento];
  // Spec 025, FR-288 y FR-353. P13 es de quien la tiene en el menú, que desde la entrega 2 es toda cuenta con sesión.
  if (fija?.pantalla === "siguiente") return conSiguientePaso(usuario) ? fija : null;
  if (fija?.pantalla === "mensajes") return puedeConversar(usuario) || coordinaCarrera(usuario) ? fija : null;
  if (fija) return fija.pantalla === "avance" && usuario.rol !== "COORDINADOR" ? null : fija;
  const resumen = RUTA_RESUMEN.exec(fragmento);
  if (resumen) return { pantalla: "resumen", asignatura: resumen[1] };
  const historico = RUTA_HISTORICO.exec(fragmento);
  if (historico) return { pantalla: "historico", asignatura: historico[1] };
  const r18 = RUTA_R18.exec(fragmento);
  if (r18) return usuario.rol === "COORDINADOR" ? { pantalla: "r18", asignatura: r18[1] } : null;
  const carga = RUTA_CARGA.exec(fragmento);
  if (carga) return { pantalla: "resultado", cargaId: Number(carga[1]), paso: carga[2] === undefined ? undefined : (Number(carga[2]) as 2 | 3 | 4) };
  // Spec 027. P14 no necesita la sección de P2: la ruta 32 trae el curso, la sección y el periodo, y responde 403 si no es de la cuenta.
  const trabajos = RUTA_TRABAJOS.exec(fragmento);
  if (trabajos) return { pantalla: "trabajos", seccionId: Number(trabajos[1]) };
  const subir = RUTA_SUBIR.exec(fragmento);
  const seccion = subir ? secciones.get(Number(subir[1])) : undefined;
  if (subir && seccion) return { pantalla: "subir", seccion, reemplaza: subir[2] === undefined ? undefined : Number(subir[2]) };
  return null;
}

/**
 * Spec 018, AD-225. P11 «Activar cuenta» vive en el fragmento «#/activar/<token>». El token se lee al cargar el módulo, antes
 * de que App pida la ruta 2 ni nada más, y la barra pasa a «#/activar» con history.replaceState, que no agrega una entrada
 * al historial. El token queda solo en memoria: no entra a history.state, ni a la dirección de ninguna ruta, ni al
 * almacenamiento del navegador. Devuelve el token, null si la dirección es «#/activar» sin token, o undefined si no es P11.
 */
const ENLACE_ACTIVAR = /^#\/activar(?:\/(.*))?$/;
function tomarEnlaceDeLaDireccion(): string | null | undefined {
  const m = ENLACE_ACTIVAR.exec(window.location.hash);
  if (!m) return undefined;
  if (m[1] === undefined) return null;
  window.history.replaceState(null, "", "#/activar");
  return m[1] === "" ? null : m[1];
}
const enlaceDeCarga = tomarEnlaceDeLaDireccion();

/** P11 en pantalla: el token en memoria (o null sin él) y una llave que monta la pantalla de nuevo con un enlace nuevo. */
interface EnlaceActivar {
  token: string | null;
  llave: number;
}

let marcas = 0;
/** Marca de un ingreso, que distingue las entradas del historial de esta sesión de las de otra. */
function nuevaMarca(): string {
  marcas += 1;
  return `${Date.now().toString(36)}-${marcas}`;
}

/** Spec 025, FR-288. «Mi siguiente paso» está en el menú de quien llega a P13. */
function conSiguientePaso(usuario: Usuario): boolean {
  return pantallaInicial(usuario) === "siguiente";
}

/** Spec 028, FR-383. Quien dicta o coordina un curso en el periodo vigente puede tener una conversación. */
function puedeConversar(usuario: Usuario): boolean {
  return usuario.dicta_en_periodo_vigente === true || (usuario.coordina_en_periodo_vigente ?? []).length > 0;
}

function coordinaCarrera(usuario: Usuario): boolean {
  return usuario.rol === "COORDINADOR" && (usuario.alcance?.carreras.length ?? 0) > 0;
}

/** J-46 de la spec 007, enmendada por J-201 de la spec 025. Destino al ingresar o al resolver un fragmento vacío o desconocido (US-52). */
export function pantallaDeLlegada(usuario: Usuario): Vista {
  return { pantalla: pantallaInicial(usuario) };
}

/** Botón del menú que lleva aria-current en la pantalla a la vista. P3 y P4 no marcan ninguno (spec 007, US-63). */
function actual(vista: Pantalla, del: Pantalla): "page" | undefined {
  return vista === del ? "page" : undefined;
}

/**
 * El botón de la pantalla actual se distingue también a la vista, no solo para el lector de pantalla: lleva un subrayado
 * naranja de la marca de 3 px sobre el encabezado blanco, y al pasar el puntero uno gris (spec 014, US-120).
 */
const botonDelMenu =
  "inline-flex min-h-10 items-center px-3 py-2 text-xs font-bold uppercase tracking-[0.04em] text-tinta " +
  "hover:shadow-[inset_0_-3px_0_var(--color-linea)] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco " +
  "aria-[current=page]:shadow-[inset_0_-3px_0_var(--color-marca)]";

/**
 * Spec 008, US-73. Periodos de la ruta 18 para una sesión y el elegido en la cabecera. Vive solo en memoria, sin el
 * almacenamiento del navegador, y se pierde al salir o al recargar la página (contrato, sección 15.2).
 */
interface EstadoPeriodo {
  correo: string;
  periodos: string[];
  /** Ninguno cuando la ruta 18 falla o no trae periodos, y las rutas 4, 8 y 12 siguen sin periodo, como antes. */
  elegido: string | undefined;
  /** Spec 025, FR-277. El vigente de la ruta 18, con el que P13 y el conteo del menú piden sus rutas aunque la cabecera muestre otro. */
  vigente: string | undefined;
}

/** Abre en el vigente si tiene secciones y, si no, en el más reciente con secciones (contrato, sección 15.2). */
function periodoInicial(p: Periodos): string | undefined {
  return p.periodos.includes(p.vigente) ? p.vigente : p.periodos[0];
}

// ADR-004, enmienda del 2026-12-07. La lectura de la cookie compañera vive en un servicio desde la spec 019 y se reexporta aquí.
export { haySesionMarcada };

/** El logo y el nombre del sistema de la cabecera, que P11 comparte con las pantallas de la sesión. */
function MarcaDelSistema() {
  return (
    <div className="flex items-center gap-3">
      <img src={`${import.meta.env.BASE_URL}logo-ulima.svg`} alt="Universidad de Lima" width={130} height={32} className="h-8 w-auto" />
      <span className="font-titulo text-lg font-bold uppercase tracking-[0.02em] text-tinta">ABET ULIMA</span>
    </div>
  );
}

/** Sesión actual, periodo elegido (spec 008) y pantalla visible. El resto del estado vive en la pantalla que lo usa. */
export function App() {
  // Sin la cookie compañera, P1 sale en el primer render y la ruta 2 no se pide.
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(() => (haySesionMarcada() ? undefined : null));
  const [vista, setVista] = useState<Vista>({ pantalla: "secciones" });
  /** Spec 018. Mientras haya un enlace, P11 se muestra fuera del árbol de la sesión, y ni vistaDe ni la ruta 2 deciden si aparece. */
  const [enlace, setEnlace] = useState<EnlaceActivar | null>(() =>
    enlaceDeCarga === undefined ? null : { token: enlaceDeCarga, llave: 0 },
  );
  const enP11 = enlace !== null;
  const [aviso, setAviso] = useState<string | undefined>(undefined);
  const [estadoPeriodo, setEstadoPeriodo] = useState<EstadoPeriodo | null>(null);
  /** Spec 005, AD-22. El usuario cuya P4 queda oculta bajo el ingreso tras un 401, con su texto en memoria. */
  const [retenido, setRetenido] = useState<Usuario | null>(null);
  /** Spec 022, AD-22. El periodo de la cabecera con que se dibujó P12 cuando un 401 la dejó oculta bajo el ingreso con texto sin guardar. */
  const [periodoRetenido, setPeriodoRetenido] = useState<string | null>(null);
  /** Sube cada vez que vuelve el mismo usuario, para que P4 reintente el guardado que recibió el 401. */
  const [sesion, setSesion] = useState(0);
  /** Spec 028. El panel de la campana, que se abre desde ella o desde la línea de lo vencido. */
  const [panelAbierto, setPanelAbierto] = useState(false);
  const correo = usuario?.correo;

  const usuarioRef = useRef(usuario);
  usuarioRef.current = usuario;
  const vistaRef = useRef(vista);
  const ingresoRef = useRef("");
  const fragmentoRef = useRef("");
  const pendienteRef = useRef(false);
  const seccionesRef = useRef(new Map<number, Seccion>());
  /** Spec 011, AD-242. La carrera y lo elegido en P8, P9 y P10, solo en memoria: se vacía al ingresar, al salir y al vencer la sesión. */
  const memoriaDelTablero = useRef(memoriaVacia());
  /** La ruta 18 que salió junto con la 2 al arrancar, para la sesión que esa ruta devuelva. */
  const periodosRef = useRef<Promise<Periodos> | null>(null);
  /** Spec 019, US-194. Las épocas y periodos cuya precarga del menú ya salió, para que salga una sola vez por cada par. */
  const menuPrecargado = useRef(new Set<string>());
  /** Spec 019, US-190. Falso cuando el mismo usuario recupera su P4 retenida (AD-22): esa sesión no tuvo llegada y no precarga nada. */
  const conLlegada = useRef(false);

  /** Muestra una pantalla y la guarda en el fragmento, con una entrada nueva o en lugar de la actual. */
  function ir(v: Vista, reemplazar = false) {
    setPanelAbierto(false);
    vistaRef.current = v;
    setVista(v);
    const ruta = fragmentoDe(v);
    const estado: EstadoDelHistorial = { ruta, ingreso: ingresoRef.current };
    if (reemplazar || window.location.hash === ruta) window.history.replaceState(estado, "", ruta);
    else window.history.pushState(estado, "", ruta);
    fragmentoRef.current = ruta;
  }

  /** Spec 028, FR-387. La conversación elegida va en la vista y no en la dirección ni en el historial. */
  const abrirMensajes = (pedida?: Pedida) => ir({ pantalla: "mensajes", pedida });

  /** Un ingreso nuevo, con su marca, en la pantalla del fragmento si la hay o en la de llegada. */
  function abrirSesion(u: Usuario, conFragmento: boolean) {
    ingresoRef.current = nuevaMarca();
    conLlegada.current = true;
    seccionesRef.current = new Map();
    olvidarTodo(memoriaDelTablero.current);
    const desdeFragmento = conFragmento ? vistaDe(window.location.hash, u, seccionesRef.current) : null;
    ir(desdeFragmento ?? pantallaDeLlegada(u), true);
  }

  // Spec 018. La sesión se pregunta cuando P11 no está en pantalla: con un enlace abierto la ruta 2 no se pide, y si la
  // persona sale de P11 sin activar, se pide entonces.
  useEffect(() => {
    if (enP11 || usuarioRef.current !== undefined) return;
    let vigente = true;
    // Con la cookie compañera, la ruta 2 y la 18 salen juntas. Si la sesión no vuelve, nadie lee esa ruta 18, así que su
    // rechazo se atiende aquí, y el ingreso que siga la pide otra vez.
    sesionActual()
      .then((u) => {
        if (!vigente) return;
        setUsuario(u);
        abrirSesion(u, true);
      })
      .catch(() => {
        if (!vigente) return;
        periodosRef.current = null;
        setUsuario(null);
      });
    // Sin aviso de vencimiento: su 401 llega con el de la ruta 2 y no debe cerrar un ingreso posterior.
    const periodos = listarPeriodos(false);
    void periodos.catch(() => undefined);
    periodosRef.current = periodos;
    // Spec 019, US-190. Los datos de la pantalla del fragmento salen a la vez, sin periodo y callados como la ruta 18. La limpieza
    // no los cancela: el segundo efecto de StrictMode se une a ellos, y P2 también al montarse.
    void precargar(recursosDelFragmento(window.location.hash), undefined, { avisar: false, recordar401: true });
    return () => {
      vigente = false;
      // Si P11 aparece antes de que vuelva la sesión, los periodos pedidos con ella no son de la cuenta que active el
      // enlace: la ruta 18 sale otra vez con la sesión nueva (revisión externa de la spec 018).
      if (periodosRef.current === periodos) periodosRef.current = null;
    };
  }, [enP11]);

  useEffect(() => {
    const quitar = alSesionVencida((detail) => {
      const actual = usuarioRef.current;
      // Sin usuario la sesión ya estaba vencida o cerrada: un 401 tardío ni pone el aviso ni desmonta la P4 retenida.
      if (!actual) return;
      usuarioRef.current = null;
      setAviso(detail);
      setUsuario(null);
      setEstadoPeriodo(null);
      olvidarTodo(memoriaDelTablero.current);
      olvidarPrecarga();
      olvidarAvisos();
      setPanelAbierto(false);
      // AD-22. Con texto sin guardar en P4 o en P12 (spec 022), la pantalla queda oculta bajo el ingreso en vez de desmontarse.
      const pantalla = vistaRef.current.pantalla;
      if (actual && (pantalla === "resultado" || pantalla === "r18") && pendienteRef.current) {
        setRetenido(actual);
        // El periodo de la cabecera se borra con la sesión, y P12 sigue pidiendo y guardando con el que la dibujó.
        setPeriodoRetenido(pantalla === "r18" ? (periodoActual.current ?? null) : null);
      } else {
        setPeriodoRetenido(null);
        vistaRef.current = { pantalla: "secciones" };
        setVista({ pantalla: "secciones" });
      }
    });
    // US-52. Atrás, adelante o un fragmento escrito en la dirección. Sin usuario, App muestra P1 con cualquier fragmento.
    const alCambiarDireccion = () => {
      const u = usuarioRef.current;
      const fragmento = window.location.hash;
      // Spec 018. Un fragmento de P11 no es una pantalla de la sesión: lo atiende alAbrirEnlace.
      if (!u || fragmento === fragmentoRef.current || ENLACE_ACTIVAR.test(fragmento)) return;
      fragmentoRef.current = fragmento;
      // Atrás no saca el foco del campo y P4 descarta al desmontarse lo que no se guardó. Con texto pendiente se quita el
      // foco antes de cambiar la vista, para que el onBlur de P4 envíe el guardado con la sesión vigente.
      if (pendienteRef.current && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      const estado = window.history.state as Partial<EstadoDelHistorial> | null;
      const deOtroIngreso = typeof estado?.ingreso === "string" && estado.ingreso !== ingresoRef.current;
      const v = deOtroIngreso ? null : vistaDe(fragmento, u, seccionesRef.current);
      if (v) {
        vistaRef.current = v;
        setVista(v);
      } else {
        ir(pantallaDeLlegada(u), true);
      }
    };
    window.addEventListener("popstate", alCambiarDireccion);
    window.addEventListener("hashchange", alCambiarDireccion);
    return () => {
      quitar();
      window.removeEventListener("popstate", alCambiarDireccion);
      window.removeEventListener("hashchange", alCambiarDireccion);
    };
  }, []);

  // Spec 018. Pegar un enlace en la misma pestaña solo cambia el fragmento y no carga el módulo de nuevo, así que el token
  // se lee también aquí, con el mismo reemplazo de la barra. Salir del fragmento de P11 deja la pantalla de la sesión.
  useEffect(() => {
    const alAbrirEnlace = () => {
      const token = tomarEnlaceDeLaDireccion();
      setEnlace((anterior) => {
        if (token === undefined) return null;
        // «#/activar» sin token, que es lo que deja el reemplazo, no cambia la pantalla que ya está.
        if (token === null && anterior) return anterior;
        return { token, llave: (anterior?.llave ?? 0) + 1 };
      });
    };
    window.addEventListener("hashchange", alAbrirEnlace);
    return () => window.removeEventListener("hashchange", alAbrirEnlace);
  }, []);

  // Spec 008, US-73. La ruta 18 se pide una vez por sesión, antes de P2, o se toma la que sale con la ruta 2 al arrancar.
  // Si falla, P2 sigue como hoy y sin mensaje.
  // El catch maneja el rechazo de listarPeriodos y el último then no rechaza, así que void solo marca la cadena.
  useEffect(() => {
    if (!usuario) return;
    let vigente = true;
    const generacion = generacionDeLaSesion();
    const { correo } = usuario;
    const pedido = periodosRef.current ?? listarPeriodos();
    periodosRef.current = null;
    void pedido
      .then((p): EstadoPeriodo => ({ correo, periodos: p.periodos, elegido: periodoInicial(p), vigente: p.vigente }))
      .catch((): EstadoPeriodo => ({ correo, periodos: [], elegido: undefined, vigente: undefined }))
      .then((e) => {
        if (!vigente || usuarioRef.current !== usuario || generacionDeLaSesion() !== generacion) return;
        // Spec 019. Registra el alias antes de montar la pantalla de esta sesión.
        fijarVigente(e.vigente);
        setEstadoPeriodo(e);
      });
    return () => {
      vigente = false;
    };
  }, [usuario]);

  async function salir() {
    const generacion = generacionDeLaSesion();
    await cerrarSesion().catch(() => undefined);
    // Un ingreso nuevo que llegó mientras el cierre estaba pendiente es otra sesión: este cierre ya no le toca.
    if (generacionDeLaSesion() !== generacion) return;
    // Un 401 que llegue antes del siguiente render ya no encuentra usuario.
    usuarioRef.current = null;
    olvidarTodo(memoriaDelTablero.current);
    olvidarPrecarga();
    olvidarAvisos();
    setPanelAbierto(false);
    setAviso(undefined);
    setUsuario(null);
    setRetenido(null);
    setPeriodoRetenido(null);
    setEstadoPeriodo(null);
    vistaRef.current = { pantalla: "secciones" };
    setVista({ pantalla: "secciones" });
    // US-52. Atrás desde P1 no muestra ninguna sección, porque las entradas anteriores son de otro ingreso.
    window.history.replaceState(null, "", "#/");
    fragmentoRef.current = "#/";
  }

  function alIngresar(u: Usuario) {
    usuarioRef.current = u;
    olvidarAvisos();
    setAviso(undefined);
    setUsuario(u);
    // AD-22. El mismo usuario recupera P4 con su texto y el guardado se reintenta. Otro usuario lo descarta.
    if (retenido && retenido.correo === u.correo) {
      conLlegada.current = false;
      setRetenido(null);
      setSesion((s) => s + 1);
      return;
    }
    setRetenido(null);
    setPeriodoRetenido(null);
    // Spec 019, US-190. Los datos de la pantalla de llegada salen en el mismo instante que la ruta 18.
    void precargar(recursosDeLlegada(u), undefined, { avisar: true });
    abrirSesion(u, false);
  }

  /** Spec 018. La ruta 27 abrió la sesión y P11 ya pidió la ruta 2: se llega con reemplazo a la pantalla de llegada. */
  function alActivar(u: Usuario) {
    usuarioRef.current = u;
    olvidarPrecarga();
    olvidarAvisos();
    setEstadoPeriodo(null);
    setEnlace(null);
    setAviso(undefined);
    setRetenido(null);
    setPeriodoRetenido(null);
    setUsuario(u);
    void precargar(recursosDeLlegada(u), undefined, { avisar: true });
    abrirSesion(u, false);
  }

  /** Spec 018. «Ir a ingresar» de P11: sin sesión, P1 en «#/ingreso», y con una sesión abierta, su pantalla de llegada. */
  function salirDeActivar() {
    setEnlace(null);
    const u = usuarioRef.current;
    if (u) {
      ir(pantallaDeLlegada(u), true);
    } else {
      window.history.replaceState(null, "", "#/ingreso");
      fragmentoRef.current = "#/ingreso";
    }
  }

  const volver = () => ir({ pantalla: "secciones" });
  const verLogros = () => ir({ pantalla: "logros" });
  // Un curso de P7 empieza de cero: ni la carrera ni lo que la pantalla tenía elegido valen. Desde el menú, se repone lo de la pantalla.
  const verResumen = (asignatura?: string) => {
    if (asignatura !== undefined) olvidarParaUnCurso(memoriaDelTablero.current, "resumen");
    ir({ pantalla: "resumen", asignatura });
  };
  const verHistorico = (asignatura?: string) => {
    if (asignatura !== undefined) olvidarParaUnCurso(memoriaDelTablero.current, "historico");
    ir({ pantalla: "historico", asignatura });
  };
  const verCompetencias = () => ir({ pantalla: "competencias" });
  const verR18 = (asignatura: string) => ir({ pantalla: "r18", asignatura });
  const verCarga = (cargaId: number) => ir({ pantalla: "resultado", cargaId });
  const verTrabajos = (seccionId: number) => ir({ pantalla: "trabajos", seccionId });
  /**
   * Spec 025, FR-277. P13 pide sus rutas con el periodo vigente aunque la cabecera muestre otro, así que al ir de P13 a P12 la cabecera
   * pasa al vigente, si está entre sus periodos, y P12 abre el R-18 que P13 mostraba. Desde P7 y P8 la cabecera no cambia.
   */
  const verR18DesdeP13 = (asignatura: string) => {
    setEstadoPeriodo((e) => (e !== null && e.vigente !== undefined && e.periodos.includes(e.vigente) ? { ...e, elegido: e.vigente } : e));
    verR18(asignatura);
  };
  /** Spec 025, FR-283 y FR-350. El botón de P13 lleva a P3 en el paso 1, a P4 con el paso en los pasos 2, 3 y 4, y a P12 en los del R-18. */
  const irAlPaso = (d: Documento) => {
    if (d.tipo === "R18") verR18DesdeP13(d.curso.asignatura);
    else if (d.paso === 1 || d.seccion.carga_id === null) subir(d.seccion);
    else ir({ pantalla: "resultado", cargaId: d.seccion.carga_id, paso: d.paso });
  };
  /** Spec 028, FR-385. La pantalla a la que lleva el único paso vencido, donde la línea de lo vencido no sale. */
  const enSuPantalla = (d: DocumentoR17) => {
    const v = vista;
    if (d.paso === 1 || d.seccion.carga_id === null) return v.pantalla === "subir" && v.seccion.seccion_id === d.seccion.seccion_id;
    return v.pantalla === "resultado" && v.cargaId === d.seccion.carga_id;
  };
  const subir = (seccion: Seccion, reemplaza?: number) => {
    seccionesRef.current.set(seccion.seccion_id, seccion);
    ir({ pantalla: "subir", seccion, reemplaza });
  };
  /** Tras la subida, P4 toma la entrada de P3 solo si la pantalla visible sigue siendo esa subida. */
  const alSubirConResultado = (seccion: Seccion, reemplaza: number | undefined, constancia: Constancia) => {
    const v = vistaRef.current;
    if (v.pantalla !== "subir" || v.seccion.seccion_id !== seccion.seccion_id || v.reemplaza !== reemplaza) return;
    ir({ pantalla: "resultado", cargaId: constancia.carga_id, constancia, seccion, reemplaza }, true);
  };
  const quien = usuario ?? retenido;
  const periodoListo = usuario ? estadoPeriodo?.correo === usuario.correo : false;
  const periodos = periodoListo ? estadoPeriodo!.periodos : [];
  const periodo = periodoListo ? estadoPeriodo!.elegido : undefined;
  const vigente = periodoListo ? estadoPeriodo!.vigente : undefined;
  const conEntrada = usuario ? conSiguientePaso(usuario) : false;
  const conteo = useConteoDelMenu(usuario, vigente, conEntrada && periodoListo);
  usePedidosDeAvisos(usuario);
  // Spec 028, FR-383. La entrada del menú y los botones «Escribir» salen con la misma condición. El chat vive en el periodo vigente aunque la
  // cabecera muestre otro, y si la ruta 18 falló vale el de la ruta 34.
  const hayChat = useHayChat();
  const hayChatConCarrera = useHayChatConCarrera();
  const conChatDocente = usuario ? hayChat && puedeConversar(usuario) : false;
  const soloCarrera = usuario ? coordinaCarrera(usuario) && !puedeConversar(usuario) : false;
  const conMensajes = conChatDocente || (usuario !== null && usuario !== undefined && coordinaCarrera(usuario) && hayChatConCarrera === true);
  const periodoDelChat = vigente ?? avisosActuales()?.periodo;
  const chat = conMensajes && periodoListo ? periodoDelChat : undefined;
  const chatDocente = conChatDocente && periodoListo ? periodoDelChat : undefined;
  // Una entrada directa de quien solo coordina carrera espera el dato de la ruta 34.
  useEffect(() => {
    if (soloCarrera && hayChatConCarrera === false && vistaRef.current.pantalla === "mensajes" && usuarioRef.current) {
      ir(pantallaDeLlegada(usuarioRef.current), true);
    }
  }, [soloCarrera, hayChatConCarrera, vista.pantalla]);
  /** FR-296. Si a la cuenta le queda otro pendiente después de declarar el R-17 de una sección, con la ruta 4 nueva. */
  const hayOtroPendiente = (excluir: number | string) =>
    usuario && conEntrada ? contarLoPendiente(usuario, vigente, excluir).then((n) => (n ?? 0) > 0) : Promise.resolve(false);
  const conSelector = periodos.length >= 2;
  // Spec 011, AD-243, enmienda del 2026-12-10 (ancho estable). La cabecera y el contenedor miden lo mismo en todas las
  // pantallas; solo P8, P9 y P10 usan todo el ancho y las demás van en una columna de max-w-3xl centrada.
  const usaTodoElAncho = usuario && (vista.pantalla === "resumen" || vista.pantalla === "historico" || vista.pantalla === "competencias");
  // Spec 014, US-288 (enmienda del 2026-12-10). Sin sesión, P1 es una tarjeta centrada sin la cabecera ni el borde naranja de la
  // página. El contenedor y main siguen siendo los mismos nodos, así que P4 oculta bajo el ingreso conserva su texto (AD-22).
  const enIngreso = usuario === null;
  // Cambiar el periodo monta de nuevo P2, P5 y P6, que piden sus rutas con el periodo elegido.
  const llave = periodo ?? "vigente";

  // Spec 019, US-194. Cuando la llegada del rol resolvió sus datos con el periodo listo, las otras pantallas de lista del menú se
  // piden en segundo plano, una vez por época y periodo. Nunca P8 a P10.
  const periodoActual = useRef(periodo);
  periodoActual.current = periodo;
  // App montada: un reintento que llega después de desmontarla no pide nada.
  const montada = useRef(false);
  useEffect(() => {
    montada.current = true;
    return () => {
      montada.current = false;
    };
  }, []);
  useEffect(() => {
    const u = usuarioRef.current;
    if (!u || !periodoListo || !conLlegada.current) return;
    const ingreso = ingresoRef.current;
    const intentar = () => {
      const epoca = epocaDeLosDatos();
      const marca = `${epoca}|${periodo ?? ""}`;
      if (menuPrecargado.current.has(marca)) return;
      menuPrecargado.current.add(marca);
      void precargar(recursosDeLlegada(u), periodo, { avisar: true }).then(() => {
        setTimeout(() => {
          // Una sesión que se cerró o cambió mientras tanto no precarga nada. Enmienda del 2026-12-10 (AD-259): tampoco la sesión
          // recuperada por AD-22, que no tiene llegada, ni otra sesión de la misma cuenta, que trae otra marca de ingreso.
          const mismaSesion =
            montada.current && conLlegada.current && ingresoRef.current === ingreso && usuarioRef.current?.correo === u.correo && periodoActual.current === periodo;
          if (!mismaSesion) return;
          // Enmienda del 2026-12-10 (revisión de la spec 019). Una escritura de esta misma sesión durante la llegada sube la época:
          // lo pedido puede ser viejo, así que la llegada y el menú se piden de nuevo con la época nueva.
          if (epocaDeLosDatos() !== epoca) intentar();
          else void precargar(recursosDelMenu(u), periodo, { avisar: true });
        }, 0);
      });
    };
    intentar();
  }, [correo, periodoListo, periodo]);

  if (enlace) {
    // Spec 018. P11 va fuera del árbol de la sesión, sin el correo, el menú ni «Salir», aunque haya una sesión abierta.
    return (
      <div className="min-h-screen border-t-4 border-marca bg-papel text-tinta md:border-t-0 md:border-l-8">
        <header className="border-b border-linea bg-superficie">
          <div className="mx-auto max-w-[1920px] px-pagina py-4">
            <MarcaDelSistema />
          </div>
        </header>
        <div className="mx-auto max-w-[1920px] px-pagina pb-12 pt-8">
          <main className="mx-auto max-w-3xl">
            <ActivarCuenta key={enlace.llave} token={enlace.token} alActivar={alActivar} alIrAIngresar={salirDeActivar} />
          </main>
        </div>
      </div>
    );
  }

  return (
    // La franja naranja es el borde de la página, sin nodos propios: arriba por debajo de 768 px y a la izquierda desde 768 px.
    // P1 no la lleva, porque su tarjeta trae la suya (US-288).
    <div className={enIngreso ? "min-h-screen bg-papel text-tinta" : "min-h-screen border-t-4 border-marca bg-papel text-tinta md:border-t-0 md:border-l-8"}>
      {/* La cuenta va junto al logo y al nombre del sistema y el menú con el periodo en la fila de abajo, como en un portal
          universitario. A 375 px cada grupo baja entero a su propia fila. */}
      {!enIngreso && (
      <header className="relative border-b border-linea bg-superficie">
        <div className="mx-auto max-w-[1920px] px-pagina py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <MarcaDelSistema />
            {usuario && (
              <div className="flex w-full items-center gap-x-3 text-sm sm:w-auto sm:flex-wrap sm:gap-y-2">
                {/* Spec 028, FR-366. La campana es el primer control de la cuenta y su panel va después en el DOM. */}
                <Campana abierto={panelAbierto} setAbierto={setPanelAbierto}>
                  <PanelDeAvisos usuario={usuario} vigente={vigente} listo={periodoListo} alIr={irAlPaso} chat={chat} alAbrirMensajes={abrirMensajes} />
                </Campana>
                <span className="min-w-0 flex-1 break-all text-tinta-suave sm:flex-initial">{usuario.correo}</span>
                <button type="button" className={botonSecundario} onClick={salir}>
                  Salir
                </button>
              </div>
            )}
          </div>
          {usuario && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
              {/* Pedido de Jefferson del 2026-12-14: los botones siguen el orden en que se llena el registro. Primero lo del
                  profesor (subir el export de cada sección, revisar las cargas y ver los logros por SO) y después lo de la
                  coordinación (seguir el avance, el resumen del curso con su R-18, el histórico y las competencias). Desde la spec 025
                  la llegada es P13 para el profesor y la coordinación que dicta, y P7 para la que no dicta (J-201). */}
              <nav aria-label="Menú principal" className="flex flex-wrap items-center gap-1">
                {/* Spec 025, FR-288 y FR-289. «Mi siguiente paso» va primera, con el conteo dentro del botón: un número de ancho fijo y
                    cifras tabulares que el lector no oye suelto, porque el nombre del botón ya lo dice. Sin región viva propia. */}
                {conEntrada && (
                  <button
                    type="button"
                    className={`${botonDelMenu} gap-2`}
                    aria-current={actual(vista.pantalla, "siguiente")}
                    onClick={() => ir({ pantalla: "siguiente" })}
                  >
                    <span data-rotulo aria-hidden="true">
                      {MI_SIGUIENTE_PASO}
                    </span>
                    <span className="sr-only">{nombreDelMenu(conteo ?? 0)}</span>
                    {conteo !== null && conteo > 0 && (
                      <span
                        aria-hidden="true"
                        data-conteo
                        className="inline-flex w-7 shrink-0 items-center justify-center rounded-full border border-tinta tabular-nums"
                      >
                        {conteo}
                      </span>
                    )}
                  </button>
                )}
                <button type="button" className={botonDelMenu} aria-current={actual(vista.pantalla, "secciones")} onClick={volver}>
                  {rotuloDeSecciones(usuario)}
                </button>
                <button
                  type="button"
                  className={botonDelMenu}
                  aria-current={actual(vista.pantalla, "cargas")}
                  onClick={() => ir({ pantalla: "cargas" })}
                >
                  Cargas
                </button>
                <button type="button" className={botonDelMenu} aria-current={actual(vista.pantalla, "logros")} onClick={verLogros}>
                  {rotuloDeLogros(usuario)}
                </button>
                {usuario.rol === "COORDINADOR" && (
                  <button
                    type="button"
                    className={botonDelMenu}
                    aria-current={actual(vista.pantalla, "avance")}
                    onClick={() => ir({ pantalla: "avance" })}
                  >
                    {rotuloDeAvance(usuario)}
                  </button>
                )}
                {conMensajes && (
                  <button type="button" className={botonDelMenu} aria-current={actual(vista.pantalla, "mensajes")} onClick={() => ir({ pantalla: "mensajes" })}>
                    {MENSAJES}
                  </button>
                )}
                <button
                  type="button"
                  className={botonDelMenu}
                  aria-current={actual(vista.pantalla, "resumen")}
                  onClick={() => verResumen()}
                >
                  {rotuloDeResumen(usuario)}
                </button>
                <button
                  type="button"
                  className={botonDelMenu}
                  aria-current={actual(vista.pantalla, "historico")}
                  onClick={() => verHistorico()}
                >
                  {rotuloDeHistorico(usuario)}
                </button>
                {puedeVerCompetencias(usuario) && (
                  <button
                    type="button"
                    className={botonDelMenu}
                    aria-current={actual(vista.pantalla, "competencias")}
                    onClick={verCompetencias}
                  >
                    {ROTULO_COMPETENCIAS_EN_EL_PLAN}
                  </button>
                )}
              </nav>
              {periodoListo && periodo !== undefined && !conSelector && (
                <span className="px-1 font-medium text-tinta">Periodo {periodo}</span>
              )}
              {periodoListo && conSelector && (
                <label className="flex items-center gap-2 font-medium">
                  Periodo
                  <select
                    className="min-h-10 rounded-sm border border-borde-campo bg-superficie px-2 py-1 text-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco"
                    value={periodo}
                    onChange={(e) => setEstadoPeriodo({ ...estadoPeriodo!, elegido: e.target.value })}
                  >
                    {periodos.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </div>
      </header>
      )}
      {usuario && periodoListo && vista.pantalla !== "siguiente" && (
        <LineaDeLoVencido usuario={usuario} vigente={vigente} enSuPantalla={enSuPantalla} alIrAlPaso={irAlPaso} alVerLosPasos={() => setPanelAbierto(true)} />
      )}
      <div className={enIngreso ? "flex min-h-screen items-center justify-center px-pagina py-8" : "mx-auto max-w-[1920px] px-pagina pb-12 pt-8"}>
        {/* Mientras responden la ruta 2 o la 18, main no muestra nada; solo el lector de pantalla oye «Cargando» (ADR-004, enmienda del 2026-12-07). */}
        <main className={enIngreso ? "w-full max-w-[30rem]" : usaTodoElAncho ? undefined : "mx-auto max-w-3xl"} aria-busy={usuario === undefined || (usuario !== null && !periodoListo)}>
          {/* Sin nada a la vista, el lector de pantalla sí oye que la página se prepara. */}
          {(usuario === undefined || (usuario && !periodoListo)) && (
            <p role="status" className="sr-only">
              Cargando
            </p>
          )}
          {usuario === null && (
            <Ingreso aviso={aviso} alIngresar={alIngresar} />
          )}
          {usuario && periodoListo && vista.pantalla === "siguiente" && (
            <MiSiguientePaso key={usuario.correo} usuario={usuario} vigente={vigente} alIrAlPaso={irAlPaso} alVerR18={verR18DesdeP13} chat={chat} alAbrirMensajes={abrirMensajes} />
          )}
          {usuario && periodoListo && vista.pantalla === "avance" && (
            <Avance
              key={llave}
              usuario={usuario}
              periodo={periodo}
              alVerCarga={verCarga}
              alVerResumen={verResumen}
              alVerHistorico={verHistorico}
              alVerR18={verR18}
              vigente={vigente}
              chat={chatDocente}
            />
          )}
          {usuario && periodoListo && vista.pantalla === "mensajes" && (!soloCarrera || hayChatConCarrera === true) && (
            <Mensajes
              key={usuario.correo}
              periodo={periodoDelChat}
              pedida={vista.pedida}
              coordinaCurso={(usuario.coordina_en_periodo_vigente ?? []).length > 0}
              coordinaCarrera={coordinaCarrera(usuario)}
            />
          )}
          {usuario && periodoListo && vista.pantalla === "resumen" && (
            // El periodo de la cabecera no remonta P8: cambia su segmentador de periodo sin pedir otra vez la ruta 28.
            <ResumenCurso key={vista.asignatura ?? ""} vista={vistaDelTablero(usuario)} periodo={periodo} asignaturaInicial={vista.asignatura} memoria={memoriaDelTablero.current} alVerR18={verR18} />
          )}
          {usuario && periodoListo && vista.pantalla === "historico" && (
            <HistoricoPorProfesor key={vista.asignatura ?? ""} vista={vistaDelTablero(usuario)} asignaturaInicial={vista.asignatura} memoria={memoriaDelTablero.current} />
          )}
          {usuario && periodoListo && vista.pantalla === "competencias" && (
            <CompetenciasPorNivel vista={vistaDelTablero(usuario)} memoria={memoriaDelTablero.current} />
          )}
          {quien && vista.pantalla === "r18" && quien.rol === "COORDINADOR" && (periodoListo || periodoRetenido !== null) && (
            // Spec 022. El periodo de la cabecera remonta P12: otro periodo empieza en la espera y sin el error de la descarga anterior.
            // AD-22. Tras un 401 con texto sin guardar, P12 sigue montada y oculta bajo el ingreso con el periodo con que se dibujó.
            <div hidden={!usuario}>
              <AnalisisDelCurso
                key={`${periodoListo ? llave : periodoRetenido}-${vista.asignatura}`}
                periodo={periodoListo ? periodo : (periodoRetenido ?? undefined)}
                asignatura={vista.asignatura}
                sesion={sesion}
                alCambiarPendiente={(p) => {
                  pendienteRef.current = p;
                }}
                // «Salir» deja usuarioRef en null y otro usuario lo deja con otro correo: en los dos P12 descarta sin enviar.
                descartaAlSalir={() => usuarioRef.current?.correo !== quien.correo}
                hayOtroPendiente={hayOtroPendiente}
                alIrAMiSiguientePaso={() => ir({ pantalla: "siguiente" })}
              />
            </div>
          )}
          {usuario && periodoListo && vista.pantalla === "secciones" && (
            <MisSecciones
              key={llave}
              usuario={usuario}
              periodo={periodo}
              conSelector={conSelector}
              alSubir={(seccion) => subir(seccion)}
              alVerResultado={verCarga}
              alVerTrabajos={verTrabajos}
            />
          )}
          {usuario && periodoListo && vista.pantalla === "trabajos" && (
            <TrabajosDeLosAlumnos key={vista.seccionId} seccionId={vista.seccionId} alIrASecciones={volver} />
          )}
          {usuario && periodoListo && vista.pantalla === "cargas" && (
            <Cargas
              key={llave}
              usuario={usuario}
              periodo={periodo}
              alVerResultado={verCarga}
              alReemplazar={(seccion, cargaId) => subir(seccion, cargaId)}
            />
          )}
          {usuario && vista.pantalla === "subir" && (
            <SubirExport
              key={`${vista.seccion.seccion_id}-${vista.reemplaza ?? "nueva"}`}
              seccion={vista.seccion}
              reemplaza={vista.reemplaza}
              chat={chatDocente}
              alVolver={volver}
              alVerResultado={verCarga}
              alResultado={(constancia) => alSubirConResultado(vista.seccion, vista.reemplaza, constancia)}
            />
          )}
          {quien && vista.pantalla === "resultado" && (
            // AD-22. Tras un 401 con texto sin guardar, P4 sigue montada y oculta bajo el ingreso.
            <div hidden={!usuario}>
              <ResultadoCarga
                key={vista.cargaId}
                cargaId={vista.cargaId}
                rol={quien.rol}
                // Tras un 401 P4 sigue oculta sin usuario, y su conversación se cierra.
                chat={chatDocente}
                pasoPedido={vista.paso}
                hayOtroPendiente={hayOtroPendiente}
                alIrAMiSiguientePaso={() => ir({ pantalla: "siguiente" })}
                constanciaInicial={vista.constancia}
                textosTraidos={vista.textos}
                sesion={sesion}
                alCambiarPendiente={(p) => {
                  pendienteRef.current = p;
                }}
                // «Salir» deja usuarioRef en null y otro usuario lo deja con otro correo: en los dos P4 descarta sin enviar.
                descartaAlSalir={() => usuarioRef.current?.correo !== quien.correo}
                alVolver={volver}
                alVerLogros={verLogros}
                rotuloLogros={rotuloDeLogros(quien)}
                alVerCarga={(cargaId, textos) => ir({ pantalla: "resultado", cargaId, textos })}
                alSubirOtro={vista.seccion ? () => subir(vista.seccion!, vista.reemplaza) : undefined}
              />
            </div>
          )}
          {usuario && periodoListo && vista.pantalla === "logros" && (
            <MisLogros key={llave} usuario={usuario} periodo={periodo} alVolver={volver} alVerCarga={verCarga} />
          )}
        </main>
      </div>
    </div>
  );
}
