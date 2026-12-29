import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { botonLegible, botonSecundarioLegible } from "./estilos";
import { Esqueleto } from "./Esqueleto";
import { Mensaje } from "./Mensaje";
import { TarjetaDeLaFecha } from "./TarjetaDeLaFecha";
import { ErrorApi } from "../servicios/api";
import {
  CANCELAR,
  cumpleElFiltro,
  ENVIAR,
  ENVIAR_RECORDATORIO,
  enviablesDe,
  enviarAVarias,
  enviarALaSeccion,
  enviarElRecordatorioA,
  enviarRecordatorios,
  fallaDelAvance,
  lecturaDelUltimo,
  MOSTRAR_SECCIONES,
  obtenerRecordatorios,
  OPCIONES_DEL_FILTRO,
  porNumero,
  RECIENTE,
  resultadoDelEnvio,
  seEnviaA,
  SIN_DOCENTE,
  textoDelFiltro,
  tituloDeLaFecha,
  VOLVER_A_CARGAR_EL_AVANCE,
  type OpcionDelFiltro,
  type RecordatoriosDelCurso as Datos,
  type SeccionDeRecordatorios,
} from "../servicios/recordatorios";
import type { SeccionDeAvance } from "../servicios/tipos";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

type Estado =
  | { tipo: "cargando" }
  /** La ruta 36 no existe en este Back: P7 se ve como hoy y no dice nada. */
  | { tipo: "ausente" }
  | { tipo: "falla"; detalle: string | null }
  | { tipo: "lista"; datos: Datos };

/** Lo que el chat suma a la fila de una sección. */
export interface ChatDeLaFila {
  botones: ReactNode;
  conversacion: ReactNode;
}

/** Lo que se dijo del último envío, y junto a qué sección. */
interface Resultado {
  tipo: "confirmacion" | "error";
  texto: string;
  /** El `seccion_id` de la fila donde se dice, o null para decirlo bajo el botón del curso. */
  seccion: number | null;
}

/**
 * Spec 028, US-388 y FR-371. La vista de P7 de la coordinación del curso para un curso: la fecha del registro en lectura, el envío del
 * recordatorio a todas las secciones enviables o a una, su confirmación en línea, el filtro y las filas que reemplazan a la tabla de hoy.
 * Pide la ruta 36 del curso. Sin ella (404) o mientras responde, `tablaDeHoy` es lo que P7 dibuja hoy, y si falla la dice y la conserva.
 */
export function RecordatoriosDelCurso({
  periodo,
  curso,
  seccionesDelCurso,
  alTerminar,
  estadoDe,
  trabajosDe,
  alVerCarga,
  tablaDeHoy,
  soloLectura = false,
  chatDe,
  conversando = null,
  alCerrarConversacion,
}: {
  periodo: string;
  curso: { codigo: string; nombre: string };
  seccionesDelCurso: SeccionDeAvance[];
  /** Avisa cuando la ruta 36 termina si el curso quedó con la tabla de hoy (404, falla o sin secciones), para que el casillero de P7 actúe solo sobre esos cursos. */
  alTerminar: (periodo: string, codigo: string, conLaTabla: boolean) => void;
  estadoDe: (s: SeccionDeAvance) => string;
  trabajosDe: (s: SeccionDeAvance) => string;
  alVerCarga: (cargaId: number) => void;
  tablaDeHoy: ReactNode;
  /** FR-371. En un periodo que no es el vigente las rutas 37 y 38 responden 409: se ve la lectura y no se ofrece enviar. */
  soloLectura?: boolean;
  /** Spec 028, FR-386. Los botones «Escribir» de una sección y, si está abierta, su conversación. */
  chatDe?: (seccionId: number, numero: string) => ChatDeLaFila | null;
  /** La sección de P7 con la conversación abierta, de este curso o de otro, o null. Solo se abre una cosa a la vez. */
  conversando?: number | null;
  alCerrarConversacion?: () => void;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [vuelta, setVuelta] = useState(0);
  const [filtro, setFiltro] = useState<OpcionDelFiltro>("Todas");
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const botonDelCurso = useRef<HTMLButtonElement>(null);
  const prefijo = useId();

  useEffect(() => {
    let vigente = true;
    obtenerRecordatorios(periodo, curso.codigo)
      .then((datos) => vigente && setEstado({ tipo: "lista", datos }))
      .catch((e: unknown) => {
        if (!vigente) return;
        if (e instanceof ErrorApi && e.status === 404) setEstado({ tipo: "ausente" });
        else setEstado({ tipo: "falla", detalle: e instanceof ErrorApi && e.status === 403 ? e.detail : null });
      });
    return () => {
      vigente = false;
    };
  }, [periodo, curso.codigo, vuelta]);

  // Mientras la ruta 36 responde el curso no cuenta como tabla de hoy, así que el casillero no aparece y desaparece. Al reintentar se conserva lo último.
  const terminada = estado.tipo !== "cargando";
  const conLaTabla = estado.tipo === "ausente" || estado.tipo === "falla" || (estado.tipo === "lista" && estado.datos.secciones.length === 0);
  // En el efecto de diseño, para que el .zip pase arriba en el mismo dibujo en que la tabla de hoy reemplaza al esqueleto y no salte después.
  useLayoutEffect(() => {
    if (terminada) alTerminar(periodo, curso.codigo, conLaTabla);
  }, [alTerminar, periodo, curso.codigo, terminada, conLaTabla]);

  useEffect(() => {
    if (conversando !== null) setConfirmando(false);
  }, [conversando]);

  // Tras enviar, el foco va a lo que se dijo (pages/avisos.md, sección 4): se enfoca el aviso cuando se dibuja, en su fila o bajo el botón del curso.
  const alDibujarseElAviso = useCallback((el: HTMLDivElement | null) => el?.focus(), []);

  if (estado.tipo === "cargando") return <Esqueleto forma="p7-filas" texto="Cargando el avance del registro" />;
  if (estado.tipo === "ausente") return <>{tablaDeHoy}</>;
  if (estado.tipo === "falla") {
    return (
      <>
        {estado.detalle !== null ? (
          <Mensaje tipo="error">{estado.detalle}</Mensaje>
        ) : (
          <Mensaje tipo="error">
            <p>{fallaDelAvance(curso.codigo)}</p>
            <button
              type="button"
              className={`mt-2 ${botonSecundarioLegible}`}
              onClick={() => {
                setEstado({ tipo: "cargando" });
                setVuelta((v) => v + 1);
              }}
            >
              {VOLVER_A_CARGAR_EL_AVANCE}
            </button>
          </Mensaje>
        )}
        {tablaDeHoy}
      </>
    );
  }

  const { datos } = estado;
  if (datos.secciones.length === 0) return <>{tablaDeHoy}</>;
  const secciones = [...datos.secciones].sort(porNumero);
  const enviables = enviablesDe(secciones);
  const n = soloLectura ? 0 : enviables.length;
  const cuentas: Record<OpcionDelFiltro, number> = {
    Todas: secciones.length,
    Faltan: secciones.filter((s) => cumpleElFiltro(s, "Faltan")).length,
    "Sin leer": secciones.filter((s) => cumpleElFiltro(s, "Sin leer")).length,
  };
  // Una opción en 0 queda deshabilitada, y si era la elegida la lista vuelve a mostrarlas todas.
  const activa: OpcionDelFiltro = cuentas[filtro] === 0 ? "Todas" : filtro;
  const deAvance = new Map(seccionesDelCurso.map((s) => [s.seccion_id, s]));
  const filas = secciones.filter((s) => cumpleElFiltro(s, activa));
  const numeroDe = (id: number) => datos.secciones.find((s) => s.seccion_id === id)?.numero ?? "";
  const varias = confirmando && n >= 2;

  /** Manda las secciones dadas a la ruta 37 y dice el resultado en pasado. Un 409 o un 403 dicen su `detail`. */
  async function enviar(ids: number[], dondeSeDice: number | null) {
    setEnviando(true);
    setResultado(null);
    try {
      const r = await enviarRecordatorios(periodo, curso.codigo, ids);
      setConfirmando(false);
      setResultado({ tipo: "confirmacion", texto: resultadoDelEnvio(r, ids.length, numeroDe), seccion: dondeSeDice });
    } catch (e) {
      setConfirmando(false);
      setResultado({ tipo: "error", texto: e instanceof ErrorApi && e.detail !== "" ? e.detail : MSG_NO_RESPONDE, seccion: dondeSeDice });
    } finally {
      setEnviando(false);
      // Lo que se envió o se rechazó cambia la ruta 36, así que se pide otra vez.
      setVuelta((v) => v + 1);
    }
  }

  // Si la fila donde se iba a decir el resultado ya no se ve (el filtro la dejó fuera), se dice bajo el botón del curso.
  const filaVisible = (id: number | null) => id !== null && filas.some((f) => f.seccion_id === id);
  const dichoEn = (id: number | null) =>
    resultado !== null && (id === null ? !filaVisible(resultado.seccion) : resultado.seccion === id && filaVisible(id)) ? (
      <div ref={alDibujarseElAviso} tabIndex={-1} data-componente="resultado-del-envio">
        <Mensaje tipo={resultado.tipo}>{resultado.texto}</Mensaje>
      </div>
    ) : null;

  return (
    <>
      {datos.fecha_limite !== null && <TarjetaDeLaFecha titulo={tituloDeLaFecha()} fecha={datos.fecha_limite} anidada />}
      {n > 0 && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              ref={botonDelCurso}
              type="button"
              className={varias || conversando !== null ? botonSecundarioLegible : botonLegible}
              disabled={enviando}
              onClick={() => {
                if (n === 1) return void enviar(enviables.map((s) => s.seccion_id), null);
                alCerrarConversacion?.();
                setConfirmando(true);
              }}
            >
              {enviarAVarias(n)}
            </button>
          </div>
          {varias && (
            <div role="group" aria-labelledby={`${prefijo}-confirma`} className="mt-3 rounded-sm border border-borde-campo bg-papel p-3">
              <p id={`${prefijo}-confirma`} className="text-base text-tinta">
                {seEnviaA(n)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className={botonLegible} aria-label={enviarElRecordatorioA(n)} disabled={enviando} onClick={() => void enviar(enviables.map((s) => s.seccion_id), null)}>
                  {ENVIAR}
                </button>
                <button
                  type="button"
                  className={botonSecundarioLegible}
                  disabled={enviando}
                  onClick={() => {
                    setConfirmando(false);
                    setTimeout(() => botonDelCurso.current?.focus(), 0);
                  }}
                >
                  {CANCELAR}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {dichoEn(null)}
      <fieldset className="mt-3 border-0 p-0">
        <legend className="sr-only">{MOSTRAR_SECCIONES}</legend>
        <div className="flex flex-wrap items-center gap-2">
          {OPCIONES_DEL_FILTRO.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={activa === o}
              disabled={cuentas[o] === 0 && o !== "Todas"}
              className={`${botonSecundarioLegible} ${activa === o ? "border-2" : ""}`}
              onClick={() => {
                setFiltro(o);
                // La conversación de una fila que el filtro oculta se cierra, y no vuelve sola al mostrarla.
                const suya = secciones.find((s) => s.seccion_id === conversando);
                if (suya !== undefined && !cumpleElFiltro(suya, o)) alCerrarConversacion?.();
              }}
            >
              {textoDelFiltro(o, cuentas[o])}
            </button>
          ))}
        </div>
      </fieldset>
      <ul className="mt-2 divide-y divide-linea">
        {filas.map((s) => (
          <Fila
            key={s.seccion_id}
            s={s}
            deAvance={deAvance.get(s.seccion_id)}
            idFila={`${prefijo}-seccion-${s.seccion_id}`}
            enviando={enviando}
            estadoDe={estadoDe}
            trabajosDe={trabajosDe}
            alVerCarga={alVerCarga}
            soloLectura={soloLectura}
            alEnviar={() => void enviar([s.seccion_id], s.seccion_id)}
            dicho={dichoEn(s.seccion_id)}
            chat={chatDe?.(s.seccion_id, s.numero) ?? null}
          />
        ))}
      </ul>
    </>
  );
}

/** Una sección: su número, su estado, la lectura de su último recordatorio y sus botones. Sin nombres ni correos de docentes. */
function Fila({
  s,
  deAvance,
  idFila,
  enviando,
  estadoDe,
  trabajosDe,
  alVerCarga,
  alEnviar,
  dicho,
  soloLectura,
  chat,
}: {
  s: SeccionDeRecordatorios;
  deAvance: SeccionDeAvance | undefined;
  idFila: string;
  enviando: boolean;
  estadoDe: (s: SeccionDeAvance) => string;
  trabajosDe: (s: SeccionDeAvance) => string;
  alVerCarga: (cargaId: number) => void;
  alEnviar: () => void;
  dicho: ReactNode;
  soloLectura: boolean;
  chat: ChatDeLaFila | null;
}) {
  const lectura = s.ultimo === null ? null : lecturaDelUltimo(s.ultimo);
  const trabajos = deAvance?.trabajos != null ? trabajosDe(deAvance) : "";
  const puedeRecordar = !soloLectura && s.pendiente && s.docentes > 0;
  const idHoy = `${idFila}-hoy`;
  return (
    <li data-seccion={s.numero} className="py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 sm:flex-1">
        <h3 id={idFila} className="font-medium text-tinta">{`Sección ${s.numero}`}</h3>
        {deAvance && <p data-estado="" className="text-base text-tinta">{estadoDe(deAvance)}</p>}
        {lectura !== null && (
          <p data-lectura="" className="text-base text-tinta-suave">
            <span>{lectura.frase}</span>
            {lectura.marca !== null && (
              <>
                {" "}
                <span className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-semibold ${lectura.marca === "Leído" ? "border-confirmacion-borde bg-confirmacion-fondo text-confirmacion-texto" : "border-aviso-borde bg-aviso-fondo text-aviso-texto"}`}>{lectura.marca}</span>
                <span className="sr-only">.</span>
              </>
            )}
          </p>
        )}
        {!soloLectura && s.pendiente && s.docentes === 0 && <p className="text-base text-tinta-suave">{SIN_DOCENTE}</p>}
        {puedeRecordar && s.recordada_hoy && (
          <p id={idHoy} className="text-base text-tinta-suave">
            {RECIENTE}
          </p>
        )}
        {trabajos !== "" && (
          <p data-componente="trabajos" className="text-base text-tinta-suave">
            {trabajos}
          </p>
        )}
        {dicho}
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-nowrap sm:justify-end">
        {puedeRecordar && (
          <button
            type="button"
            className={botonSecundarioLegible}
            aria-label={enviarALaSeccion(s.numero)}
            aria-describedby={s.recordada_hoy ? idHoy : undefined}
            disabled={s.recordada_hoy || enviando}
            onClick={alEnviar}
          >
            {ENVIAR_RECORDATORIO}
          </button>
        )}
        {deAvance?.carga_id != null && (
          <button type="button" className={botonSecundarioLegible} aria-describedby={idFila} onClick={() => alVerCarga(deAvance.carga_id!)}>
            Ver resultado
          </button>
        )}
      </div>
      </div>
      {chat !== null && <div className="mt-2 flex flex-wrap items-center gap-2 sm:justify-end">{chat.botones}</div>}
      {chat?.conversacion}
    </li>
  );
}
