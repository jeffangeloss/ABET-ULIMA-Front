import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Conversacion } from "../componentes/Conversacion";
import { Esqueleto } from "../componentes/Esqueleto";
import { Mensaje } from "../componentes/Mensaje";
import { RecordatoriosDelCurso, type ChatDeLaFila } from "../componentes/RecordatoriosDelCurso";
import { FechaDeLaCarrera } from "../componentes/TarjetaDeLaFecha";
import { Titulo } from "../componentes/Titulo";
import { botonSecundario, botonSecundarioLegible, tarjeta } from "../componentes/estilos";
import type { Borradores } from "../componentes/useConversacion";
import { useConversaciones } from "../componentes/useConversaciones";
import { useDatosRecordados } from "../componentes/useDatosRecordados";
import { descargarZipDelCurso, ErrorApi } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import { claveDe, contraparteDe, escribirAlDocente } from "../servicios/mensajes";
import { conteoR17 } from "../servicios/siguiente_paso";
import { R17_DECLARADO } from "../servicios/recordatorios";
import { rotuloDeAvance, sinSecciones } from "../servicios/rotulos";
import type { Avance as RespuestaAvance, Etapa, SeccionDeAvance, TrabajosDeAvance, Usuario } from "../servicios/tipos";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

interface Props {
  usuario: Usuario;
  /** Spec 008, US-73. El periodo elegido en la cabecera, o ninguno para el vigente de la API. */
  periodo?: string;
  /** Abre P4 de la carga publicada de una sección, el único lugar del R-17 (J-32 de la spec 005). */
  alVerCarga: (cargaId: number) => void;
  /** Spec 009, US-92. Abre P8 del curso. Sin esta función, P7 no ofrece el enlace. */
  alVerResumen?: (asignatura: string) => void;
  /** Spec 011, US-101. Abre P9 del curso. Sin esta función, P7 no ofrece el enlace. */
  alVerHistorico?: (asignatura: string) => void;
  /**
   * Spec 025, FR-347 (enmienda del 2026-12-18). Abre P12 del curso desde el botón fijo de la cabecera de su tarjeta, en todos los
   * estados del curso. Sin esta función, P7 no ofrece el botón. Reemplaza al botón bajo el error del .zip de FR-269 (AD-476).
   */
  alVerR18?: (asignatura: string) => void;
  /** Spec 028, FR-371. El periodo vigente de la ruta 18. Sin él, P7 trata el periodo de la ruta 17 como vigente. */
  vigente?: string;
  /** Spec 028, FR-386. El periodo vigente si la cuenta tiene «Mensajes», para ofrecer «Escribir» en cada fila de sus cursos. */
  chat?: string;
}

/** Texto de cada etapa de J-48 (propuestas de US-65 de la spec 007). Una etapa que la API sume después se muestra tal cual. */
const TEXTO: Record<Etapa, string> = {
  PUBLICADA: "Publicada",
  CON_RECHAZO: "La última carga se rechazó",
  SIN_CARGA: "Sin carga",
  SIN_PROFESOR: "Sin profesor asignado",
  SIN_PLAN: "Sin plan de medición",
};

/**
 * Spec 008, US-81. Marca de color de cada etapa, oculta al lector de pantalla, porque el texto ya dice la etapa. Los
 * colores son los de los pares de componente de estilos.ts contra la superficie, y la sección sin plan lleva un punto
 * hueco para no confundirse con la que no tiene profesor.
 */
const MARCA: Record<Etapa, string> = {
  PUBLICADA: "border-hecho-texto bg-hecho-texto",
  CON_RECHAZO: "border-error-borde bg-error-borde",
  SIN_CARGA: "border-ocre bg-ocre",
  SIN_PROFESOR: "border-borde-campo bg-borde-campo",
  SIN_PLAN: "border-borde-campo bg-superficie",
};

/**
 * Spec 012, US-112. Texto del motivo por el que una sección no tiene su R-17 listo (BR-AVANCE-06). SUPERA_PLANTILLA reutiliza el
 * mensaje de la ruta 7 como propuesta, porque ningún escenario lo fija (frontend.md, sección 15.4). Un motivo que la API sume
 * después se muestra tal cual, como las etapas.
 */
export const MOTIVO: Record<string, string> = {
  DECLARACION_PENDIENTE: "Declaración pendiente.",
  SIN_CARGA_PUBLICADA: "Sin carga publicada.",
  SUPERA_PLANTILLA: "La sección supera las filas de la plantilla del R-17.",
};

/**
 * Spec 012, FR-011 enmendado el 2026-12-15 y FR-012 (propuestas). Sin enlace mientras D-63 siga abierta. Desde la
 * 0.17.1 nombra también «Cargar y descomprimir», la opción de Learn 4001.9 que T080 encontró en Staging.
 */
const INSTRUCCIONES_DEL_ZIP =
  "Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre " +
  "del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y " +
  "luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. " +
  "Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las " +
  "secciones.";
/**
 * Spec 024, FR-256 (J-197) y FR-271 (enmienda del 2026-12-15, empieza con la condición del R-18). La ayuda con un .zip por SO, junto a los botones por SO. Ya no dice que la carpeta del curso lleva el nombre
 * del .zip, porque el Portafolio se guarda como Ciclo, SO y curso. Sin el campo so, queda la de arriba.
 */
const INSTRUCCIONES_DEL_ZIP_POR_SO =
  "Cada .zip trae el R-18 de su SO, así que el análisis del curso debe estar declarado antes de descargarlo. " +
  "Suba cada .zip en el Portafolio de Medición, dentro de la carpeta del curso en la carpeta de su SO. Entre primero a esa " +
  "carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir». " +
  "Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta.";
const FRANJA_PROVISIONAL =
  "Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.";

/**
 * Spec 012, US-112. Las cifras del R-17 de un curso, tal como las manda la ruta 17 y sin recalcular la disponibilidad (FR-009).
 * Es null si la API no trae el campo r17 en ninguna sección, que es un Back anterior, y entonces P7 no habla del .zip.
 */
function r17DelCurso(secciones: SeccionDeAvance[]): { listas: number; total: number; hayProvisionales: boolean } | null {
  if (!secciones.some((s) => s.r17)) return null;
  const listas = secciones.flatMap(({ r17 }) => r17?.listo === true ? [r17] : []);
  return {
    listas: listas.length,
    total: secciones.length,
    hayProvisionales: listas.some(({ provisional }) => provisional === true || provisional === undefined),
  };
}

/**
 * Spec 024, FR-253. Los SO del curso, sin repetir y de menor a mayor, que salen de la unión del campo so de sus secciones. Una lista
 * vacía, o sin el campo en ninguna sección (un Back anterior), deja el botón de hoy (AD-403). Un valor fuera de 1 a 20 no arma botón.
 */
function sosDelCurso(secciones: SeccionDeAvance[]): number[] {
  const sos = secciones.flatMap(({ so }) => so ?? []).filter((n) => Number.isInteger(n) && n >= 1 && n <= 20);
  return [...new Set(sos)].sort((a, b) => a - b);
}

/** «1 de 5 secciones con carga publicada.», con las cifras del conteo de la API (FR-009 de la spec 007). */
function resumen(conteo: RespuestaAvance["conteo"]): string {
  const secciones = conteo.secciones === 1 ? "sección" : "secciones";
  return `${conteo.PUBLICADA} de ${conteo.secciones} ${secciones} con carga publicada.`;
}

function lineaSinPlan(n: number): string {
  return n === 1
    ? "1 sección sin plan de medición, en la que su profesor no puede subir el export de Blackboard."
    : `${n} secciones sin plan de medición, en las que sus profesores no pueden subir el export de Blackboard.`;
}

/** Las secciones agrupadas por asignatura en el orden de la API, sin un orden por resultado (J-28 de la spec 004). */
function porAsignatura(secciones: SeccionDeAvance[]): SeccionDeAvance[][] {
  const grupos = new Map<string, SeccionDeAvance[]>();
  for (const s of secciones) {
    const grupo = grupos.get(s.asignatura.codigo);
    if (grupo) grupo.push(s);
    else grupos.set(s.asignatura.codigo, [s]);
  }
  return [...grupos.values()];
}

/**
 * Spec 027, FR-342 y AD-465. La línea de los trabajos de los alumnos de una sección, con los textos de R27-018 a R27-021. Es texto dentro
 * de la lista, sin columna, color ni icono, y sin el campo o con null no se dibuja.
 */
function lineaDeTrabajos(t: TrabajosDeAvance): string {
  switch (t.estado) {
    case "COMPLETO":
      return `Trabajos de los alumnos, ${t.ligados} de ${t.evaluados} evaluados, completo.`;
    case "INCOMPLETO":
      return `Trabajos de los alumnos, ${t.ligados} de ${t.evaluados} evaluados.`;
    case "SIN_REVISAR":
      return "Trabajos de los alumnos sin revisar.";
    case "REVISAR_DE_NUEVO":
      return "Trabajos de los alumnos por revisar de nuevo, el export o la plantilla cambió.";
    default:
      return "";
  }
}

/**
 * Spec 028, FR-371 y R28-033. Lo que dice la fila de la coordinación del curso de una sección: «R-17 declarado» si su R-17 está listo, el
 * motivo de hoy si falta la declaración y el rótulo de la etapa en los demás casos. Sin el campo r17 es la etapa, como la tabla de hoy.
 */
function estadoDeLaFila(s: SeccionDeAvance): string {
  if (s.etapa === "PUBLICADA" && s.r17) {
    if (s.r17.listo) return R17_DECLARADO;
    if (s.r17.motivo !== null) return MOTIVO[s.r17.motivo] ?? s.r17.motivo;
  }
  return TEXTO[s.etapa] ?? s.etapa;
}

/**
 * P7 Avance del registro (US-65 de la spec 007 y US-79 de la spec 008). La etapa de cada sección al alcance de la
 * coordinación, con un resumen y un filtro que viven solo en el estado de React, sin el almacenamiento del navegador
 * (FR-012 de la spec 007). No muestra los correos del campo profesores, que esperan a D-47 y a D-51.
 */
export function Avance({ usuario, periodo, alVerCarga, alVerResumen, alVerHistorico, alVerR18, vigente, chat }: Props) {
  // Spec 019, US-192. La ruta 17 sale de la memoria de la pestaña. Si la actualización cambia el conteo, su región de estado lo
  // anuncia otra vez, y se acepta (AD de la spec 019).
  const { datos: avance, error } = useDatosRecordados<RespuestaAvance>(["avance"], periodo, ({ avance }) => avance!);
  const [soloFaltan, setSoloFaltan] = useState(false);
  /**
   * Cómo terminó la ruta 36 de cada curso de un periodo: con la tabla de hoy (404, falla o sin secciones, true) o con sus filas (false). El
   * casillero actúa solo sobre los cursos con la tabla de hoy y sobre los que no tienen la vista de recordatorios; un curso que aún espera a
   * la ruta 36 no cuenta, para que el casillero no parpadee. Se guarda con su periodo, así que al cambiar de periodo empieza de cero.
   */
  const [terminados, setTerminados] = useState<{ periodo: string; cursos: ReadonlyMap<string, boolean> }>({ periodo: "", cursos: new Map() });
  const alTerminarLaRuta36 = useCallback((periodoDelCurso: string, codigo: string, tabla: boolean) => {
    setTerminados((actual) => {
      if (actual.periodo === periodoDelCurso && actual.cursos.get(codigo) === tabla) return actual;
      const cursos = new Map(actual.periodo === periodoDelCurso ? actual.cursos : []);
      cursos.set(codigo, tabla);
      return { periodo: periodoDelCurso, cursos };
    });
  }, []);
  /**
   * Spec 012 y spec 024. Los .zip que se están armando, por la clave del botón: el código del curso para el botón de hoy y
   * «código#so» para cada botón por SO, y el detalle del último error y el aviso del R-18 de cada clave.
   */
  const [armando, setArmando] = useState<ReadonlySet<string>>(new Set());
  // AD-476 (2026-12-18). El error del .zip se queda y su detail manda a la página del R-18. La salida es el botón fijo de la cabecera
  // de la tarjeta, así que P7 ya no guarda el código X-ABET-R18 de cada rechazo.
  const [erroresDelZip, setErroresDelZip] = useState<Record<string, string>>({});
  /** Los botones de descarga por su clave, y la clave a la que debe volver el foco cuando termina su petición. */
  const botones = useRef(new Map<string, HTMLButtonElement | null>());
  const [devolverFoco, setDevolverFoco] = useState<string | null>(null);
  /** La clave del último botón pulsado, que es a quien le toca el foco cuando varias descargas terminan en otro orden. */
  const ultimoPulsado = useRef<string | null>(null);
  const prefijo = useId();
  // Spec 028, FR-386. Una sola conversación abierta en P7, en la fila de una sección. La ruta 39 se pide una vez para todos los cursos.
  const { lista, alLeer } = useConversaciones(chat !== undefined && avance?.periodo === chat ? chat : undefined);
  const [conversando, setConversando] = useState<{ seccion: number; clave: string; vez: number } | null>(null);
  const cerrarConversacion = useCallback(() => setConversando(null), []);
  const borradores = useRef<Borradores>(new Map());
  const botonesDeEscribir = useRef(new Map<string, HTMLButtonElement | null>());

  const sin = <T,>(registro: Record<string, T>, clave: string) => {
    const { [clave]: _anterior, ...resto } = registro;
    return resto;
  };

  async function descargarZip(clave: string, codigo: string, periodoAvance: string, so?: number) {
    ultimoPulsado.current = clave;
    setArmando((actual) => new Set(actual).add(clave));
    setErroresDelZip((actuales) => sin(actuales, clave));
    try {
      const { blob, nombre } = await descargarZipDelCurso(periodoAvance, codigo, so);
      guardarArchivo(blob, nombre);
    } catch (e) {
      const detalle = e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE;
      setErroresDelZip((actuales) => ({ ...actuales, [clave]: detalle }));
    } finally {
      setArmando((actual) => {
        const resto = new Set(actual);
        resto.delete(clave);
        return resto;
      });
      setDevolverFoco(clave);
    }
  }

  // El botón deshabilitado pierde el foco, así que al terminar la petición el foco vuelve a él, salvo que la persona ya lo haya
  // puesto en otro control mientras esperaba. Si terminó una descarga que no es la del último botón pulsado y esa sigue en espera,
  // el foco no se mueve, para que no quede en un botón viejo cuando la última termine.
  useEffect(() => {
    if (devolverFoco === null) return;
    const ultimo = ultimoPulsado.current;
    const cedeAlUltimo = ultimo !== null && devolverFoco !== ultimo && armando.has(ultimo);
    const boton = botones.current.get(devolverFoco);
    const enfocado = document.activeElement;
    if (!cedeAlUltimo && boton && !boton.disabled && (enfocado === null || enfocado === document.body || enfocado === boton)) boton.focus();
    setDevolverFoco(null);
  }, [devolverFoco, armando]);

  // Spec 013. Una sección publicada cuyo R-17 no está listo todavía falta (declaración pendiente o fuera de la plantilla).
  // Sin el campo r17, que es un Back anterior, falta solo la que no está publicada.
  // Spec 028, FR-371. La coordinación del curso envía recordatorios y lee la fecha, y la de la carrera fija la fecha de cada carrera de su
  // alcance. Una cuenta de la carrera sin filas de carrera no ve la tarjeta, y ninguna de las dos vistas toca el resto de P7.
  const esCoordinacion = usuario.rol === "COORDINADOR";
  const esDelCurso = esCoordinacion && usuario.alcance?.tipo === "CURSO";
  // FR-371. Una cuenta con filas de carrera y de curso trae el tipo CARRERA (BR-ACCESO-13) y recuerda en los cursos de `coordina_en_periodo_vigente`.
  const cursosQueCoordina = esCoordinacion ? usuario.coordina_en_periodo_vigente ?? [] : [];
  // En un periodo que no es el vigente las rutas 37 y 38 responden 409: P7 dice la lectura y no ofrece enviar ni cambiar la fecha.
  const esVigente = avance === null || vigente === undefined || avance.periodo === vigente;
  const carreras = usuario.rol === "COORDINADOR" && usuario.alcance?.tipo === "CARRERA" ? usuario.alcance.carreras : [];
  const periodoDeLaFecha = avance?.periodo ?? periodo;
  /** La vista con recordatorios (ruta 36) de un curso, y si de verdad la dibuja o terminó con la tabla de hoy. */
  const conRecordatoriosDe = (codigo: string) => esDelCurso || (esVigente && cursosQueCoordina.includes(codigo));
  const resultadoDeLaRuta36 = (codigo: string) => (avance !== null && terminados.periodo === avance.periodo ? terminados.cursos.get(codigo) : undefined);
  const terminoConLaTabla = (codigo: string) => resultadoDeLaRuta36(codigo) === true;
  /** Los cursos sobre los que actúa el casillero: sin la vista de recordatorios o que terminaron con la tabla de hoy. */
  const conTablaDeHoy = (codigo: string) => !conRecordatoriosDe(codigo) || terminoConLaTabla(codigo);
  // Spec 013. Una sección publicada cuyo R-17 no está listo todavía falta (declaración pendiente o fuera de la plantilla).
  // Sin el campo r17, que es un Back anterior, falta solo la que no está publicada.
  const visibles = avance ? avance.secciones.filter((s) => !soloFaltan || !conTablaDeHoy(s.asignatura.codigo) || s.etapa !== "PUBLICADA" || s.r17?.listo === false) : [];

  function chatDe(codigo: string, seccion: number, numero: string): ChatDeLaFila | null {
    if (lista.tipo !== "lista" || chat === undefined) return null;
    const suyas = lista.conversaciones.filter((c) => c.lado === "COORDINACION" && c.asignatura === codigo && c.secciones.includes(numero));
    if (suyas.length === 0) return null;
    const abierta = conversando?.seccion === seccion ? suyas.find((c) => claveDe(c) === conversando.clave) : undefined;
    const enLaFila = (clave: string) => `${seccion}|${clave}`;
    return {
      botones: suyas.map((c) => (
        <button
          key={claveDe(c)}
          type="button"
          ref={(el) => void botonesDeEscribir.current.set(enLaFila(claveDe(c)), el)}
          className={`${botonSecundarioLegible} py-2.5`}
          aria-expanded={c === abierta}
          onClick={() => setConversando((a) => ({ seccion, clave: claveDe(c), vez: (a?.vez ?? 0) + 1 }))}
        >
          {escribirAlDocente(c, numero, lista.conversaciones)}
        </button>
      )),
      conversacion: abierta !== undefined && (
        <div className="mt-3 border-t border-linea pt-3">
          <Conversacion
            periodo={chat}
            conversacion={abierta}
            contraparte={contraparteDe(abierta, lista.conversaciones, numero)}
            borradores={borradores.current}
            vez={conversando!.vez}
            alLeer={alLeer}
            alCerrar={() => {
              cerrarConversacion();
              botonesDeEscribir.current.get(enLaFila(claveDe(abierta)))?.focus();
            }}
          />
        </div>
      ),
    };
  }

  return (
    <>
      <Titulo>{rotuloDeAvance(usuario)}</Titulo>
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      {periodoDeLaFecha !== undefined && carreras.map((c) => <FechaDeLaCarrera key={`${periodoDeLaFecha}#${c}`} periodo={periodoDeLaFecha} carrera={c} conCodigo={carreras.length > 1} soloLectura={!esVigente} cerrada={conversando !== null} alAbrir={cerrarConversacion} />)}
      {!error && avance === null && <Esqueleto forma="p7" texto="Cargando el avance del registro" />}
      {avance !== null && avance.secciones.length === 0 && (
        <div className="rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta">
          <p className="font-medium">{sinSecciones(usuario)}</p>
        </div>
      )}
      {avance !== null && avance.secciones.length > 0 && (
        <>
          <div className={tarjeta}>
            <p role="status" className="font-titulo text-seccion font-semibold text-tinta">
              {resumen(avance.conteo)}
            </p>
            {avance.conteo.SIN_PLAN > 0 && (
              <p className="mt-1 text-sm text-tinta-suave">{lineaSinPlan(avance.conteo.SIN_PLAN)}</p>
            )}
          </div>
          {avance.secciones.some((s) => conTablaDeHoy(s.asignatura.codigo)) ? <label className="my-4 flex min-h-10 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="size-6 shrink-0 accent-institucional focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
              checked={soloFaltan}
              onChange={(e) => {
                setSoloFaltan(e.target.checked);
                // El casillero puede ocultar la fila de la conversación, y ocultarla la cierra.
                if (e.target.checked) cerrarConversacion();
              }}
            />
            Mostrar solo las secciones que faltan
          </label> : <div className="mt-4" />}
          {visibles.length === 0 && <p className="text-sm text-tinta-suave">No falta ninguna sección.</p>}
          <div className="space-y-4">
            {porAsignatura(visibles).map((grupo) => {
              const { codigo, nombre } = grupo[0].asignatura;
              const idTitulo = `${prefijo}-asignatura-${codigo}`;
              const idInstrucciones = `${prefijo}-zip-${codigo}`;
              // El conteo es del curso entero de la respuesta, no de las filas que deja ver el filtro.
              const delCurso = avance === null ? [] : avance.secciones.filter((s) => s.asignatura.codigo === codigo);
              const r17 = avance === null ? null : r17DelCurso(delCurso);
              // Spec 024, FR-253. Con el campo so en las secciones, un botón por SO en lugar del botón del curso.
              const sos = sosDelCurso(delCurso);
              // La vista con recordatorios lleva el .zip después de las filas, para que el envío y las filas queden arriba. Un curso que termina con la tabla de hoy lo deja donde está hoy; mientras la ruta 36 responde ya va después, para que no salte al cargar.
              const conRecordatorios = conRecordatoriosDe(codigo);
              const zipDespues = conRecordatorios && resultadoDeLaRuta36(codigo) !== true;
              const descargas = r17 !== null && (
                    <div className="mt-3">
                      {r17.listas === 0 ? (
                        <p className="text-sm text-tinta-suave">Ninguna sección del curso tiene R-17 listo.</p>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-tinta">{conteoR17(r17.listas, r17.total)}</p>
                          {sos.length > 0 ? (
                            <div className="mt-2 flex flex-wrap items-start gap-x-3 gap-y-2">
                              {sos.map((so) => {
                                const clave = `${codigo}#${so}`;
                                const esperando = armando.has(clave);
                                return (
                                  <div key={so} className="flex flex-col items-start gap-1">
                                    <button
                                      type="button"
                                      className={botonSecundario}
                                      ref={(el) => void botones.current.set(clave, el)}
                                      aria-describedby={idInstrucciones}
                                      disabled={esperando}
                                      onClick={() => void descargarZip(clave, codigo, avance!.periodo, so)}
                                    >
                                      {esperando ? "Preparando el .zip…" : `Descargar el .zip del SO ${so}`}
                                    </button>
                                    {/* Existe vacía desde el primer dibujo y no mueve el foco. Dice la espera al lector de pantalla, porque el botón deshabilitado pierde el foco. */}
                                    <p role="status" className="max-w-prose text-sm text-tinta-suave">
                                      {esperando ? <span className="sr-only">Preparando el .zip…</span> : ""}
                                    </p>
                                    {erroresDelZip[clave] && <Mensaje tipo="error">{erroresDelZip[clave]}</Mensaje>}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <>
                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                                <button
                                  type="button"
                                  className={botonSecundario}
                                  ref={(el) => void botones.current.set(codigo, el)}
                                  aria-describedby={idInstrucciones}
                                  disabled={armando.size > 0}
                                  onClick={() => void descargarZip(codigo, codigo, avance!.periodo)}
                                >
                                  {armando.has(codigo) ? "Preparando el .zip…" : "Descargar los R-17 del curso (.zip)"}
                                </button>
                              </div>
                              {/* El botón deshabilitado pierde el foco, así que la región de estado dice el cambio a quien usa un lector de pantalla. */}
                              <p role="status" className="sr-only">
                                {armando.has(codigo) ? "Preparando el .zip…" : ""}
                              </p>
                              {erroresDelZip[codigo] && <Mensaje tipo="error">{erroresDelZip[codigo]}</Mensaje>}
                            </>
                          )}
                          <p id={idInstrucciones} className="mt-2 text-sm text-tinta-suave">
                            {sos.length > 0 ? INSTRUCCIONES_DEL_ZIP_POR_SO : INSTRUCCIONES_DEL_ZIP}
                          </p>
                          {r17.hayProvisionales && <Mensaje tipo="aviso">{FRANJA_PROVISIONAL}</Mensaje>}
                        </>
                      )}
                    </div>
                  );
              return (
                <section key={codigo} aria-labelledby={idTitulo} className={tarjeta}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <h2 id={idTitulo} className="font-titulo text-seccion font-semibold text-tinta">
                      {`${codigo} ${nombre}`}
                    </h2>
                    {(alVerResumen || alVerHistorico || alVerR18) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {alVerResumen && (
                          <button type="button" className={botonSecundario} aria-describedby={idTitulo} onClick={() => alVerResumen(codigo)}>
                            Ver el resumen del curso
                          </button>
                        )}
                        {alVerHistorico && (
                          <button type="button" className={botonSecundario} aria-describedby={idTitulo} onClick={() => alVerHistorico(codigo)}>
                            Ver el histórico por profesor
                          </button>
                        )}
                        {/* FR-347. Fijo en todos los estados del curso y sin pedir la ruta 29 hasta que se pulsa. */}
                        {alVerR18 && (
                          <button type="button" className={botonSecundario} aria-describedby={idTitulo} onClick={() => alVerR18(codigo)}>
                            Ver el R-18 del curso
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {!zipDespues && descargas}
                  {(() => {
                    const tabla = (
                    <ul className="mt-2 divide-y divide-linea">
                      {grupo.map((s) => {
                        const idFila = `${prefijo}-seccion-${s.seccion_id}`;
                        const suChat = chatDe(codigo, s.seccion_id, s.numero);
                        return (
                          <li key={s.seccion_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                            <span className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                data-etapa={s.etapa}
                                className={`size-3 shrink-0 rounded-full border-2 ${MARCA[s.etapa] ?? MARCA.SIN_PLAN}`}
                              />
                              <span id={idFila} className="font-medium text-tinta">
                                {`${s.numero} · ${TEXTO[s.etapa] ?? s.etapa}`}
                              </span>
                            </span>
                            {s.r17?.listo === false && s.r17.motivo !== null && (
                              <span className="basis-full pl-6 text-sm text-tinta-suave">{MOTIVO[s.r17.motivo] ?? s.r17.motivo}</span>
                            )}
                            {s.trabajos != null && (
                              <span data-componente="trabajos" className="basis-full pl-6 text-sm text-tinta-suave">{lineaDeTrabajos(s.trabajos)}</span>
                            )}
                            {s.carga_id !== null && (
                              <button
                                type="button"
                                className={botonSecundario}
                                aria-describedby={idFila}
                                onClick={() => alVerCarga(s.carga_id!)}
                              >
                                Ver resultado
                              </button>
                            )}
                            {suChat !== null && <div className="flex basis-full flex-wrap items-center gap-2">{suChat.botones}</div>}
                            {suChat?.conversacion && <div className="basis-full">{suChat.conversacion}</div>}
                          </li>
                        );
                      })}
                    </ul>
                    );
                    return avance !== null && conRecordatorios ? (
                      <RecordatoriosDelCurso
                        key={`${avance.periodo}#${codigo}`}
                        periodo={avance.periodo}
                        curso={{ codigo, nombre }}
                        seccionesDelCurso={delCurso}
                        alTerminar={alTerminarLaRuta36}
                        estadoDe={estadoDeLaFila}
                        trabajosDe={(x) => lineaDeTrabajos(x.trabajos!)}
                        alVerCarga={alVerCarga}
                        tablaDeHoy={tabla}
                        soloLectura={!esVigente}
                        chatDe={(seccion, numero) => chatDe(codigo, seccion, numero)}
                        conversando={conversando?.seccion ?? null}
                        alCerrarConversacion={cerrarConversacion}
                      />
                    ) : (
                      tabla
                    );
                  })()}
                  {zipDespues && descargas}
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
