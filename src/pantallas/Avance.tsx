import { useId, useState } from "react";
import { Esqueleto } from "../componentes/Esqueleto";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { botonSecundario, tarjeta } from "../componentes/estilos";
import { useDatosRecordados } from "../componentes/useDatosRecordados";
import { descargarZipDelCurso, ErrorApi } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import { rotuloDeAvance, sinSecciones } from "../servicios/rotulos";
import type { Avance as RespuestaAvance, Etapa, SeccionDeAvance, Usuario } from "../servicios/tipos";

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

/** «2 de 4 secciones con R-17 listo.» El singular del escenario «1 de 1» sigue el de resumen(). */
export function conteoR17(listas: number, total: number): string {
  return `${listas} de ${total} ${total === 1 ? "sección" : "secciones"} con R-17 listo.`;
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
 * P7 Avance del registro (US-65 de la spec 007 y US-79 de la spec 008). La etapa de cada sección al alcance de la
 * coordinación, con un resumen y un filtro que viven solo en el estado de React, sin el almacenamiento del navegador
 * (FR-012 de la spec 007). No muestra los correos del campo profesores, que esperan a D-47 y a D-51.
 */
export function Avance({ usuario, periodo, alVerCarga, alVerResumen, alVerHistorico }: Props) {
  // Spec 019, US-192. La ruta 17 sale de la memoria de la pestaña. Si la actualización cambia el conteo, su región de estado lo
  // anuncia otra vez, y se acepta (AD de la spec 019).
  const { datos: avance, error } = useDatosRecordados<RespuestaAvance>(["avance"], periodo, ({ avance }) => avance!);
  const [soloFaltan, setSoloFaltan] = useState(false);
  /** Spec 012. El curso cuyo .zip se está armando, y el detalle del último error de cada curso. */
  const [armando, setArmando] = useState<string | null>(null);
  const [erroresDelZip, setErroresDelZip] = useState<Record<string, string>>({});
  const prefijo = useId();

  async function descargarZip(codigo: string, periodoAvance: string) {
    setArmando(codigo);
    setErroresDelZip(({ [codigo]: _anterior, ...resto }) => resto);
    try {
      const { blob, nombre } = await descargarZipDelCurso(periodoAvance, codigo);
      guardarArchivo(blob, nombre);
    } catch (e) {
      const detalle = e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE;
      setErroresDelZip((actuales) => ({ ...actuales, [codigo]: detalle }));
    } finally {
      setArmando(null);
    }
  }

  // Spec 013. Una sección publicada cuyo R-17 no está listo todavía falta (declaración pendiente o fuera de la plantilla).
  // Sin el campo r17, que es un Back anterior, falta solo la que no está publicada.
  const visibles = avance ? avance.secciones.filter((s) => !soloFaltan || s.etapa !== "PUBLICADA" || s.r17?.listo === false) : [];

  return (
    <>
      <Titulo>{rotuloDeAvance(usuario)}</Titulo>
      {error && <Mensaje tipo="error">{error}</Mensaje>}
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
          <label className="my-4 flex min-h-10 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="size-6 shrink-0 accent-institucional focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
              checked={soloFaltan}
              onChange={(e) => setSoloFaltan(e.target.checked)}
            />
            Mostrar solo las secciones que faltan
          </label>
          {visibles.length === 0 && <p className="text-sm text-tinta-suave">No falta ninguna sección.</p>}
          <div className="space-y-4">
            {porAsignatura(visibles).map((grupo) => {
              const { codigo, nombre } = grupo[0].asignatura;
              const idTitulo = `${prefijo}-asignatura-${codigo}`;
              const idInstrucciones = `${prefijo}-zip-${codigo}`;
              // El conteo es del curso entero de la respuesta, no de las filas que deja ver el filtro.
              const r17 = avance === null ? null : r17DelCurso(avance.secciones.filter((s) => s.asignatura.codigo === codigo));
              return (
                <section key={codigo} aria-labelledby={idTitulo} className={tarjeta}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <h2 id={idTitulo} className="font-titulo text-seccion font-semibold text-tinta">
                      {`${codigo} ${nombre}`}
                    </h2>
                    {(alVerResumen || alVerHistorico) && (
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
                      </div>
                    )}
                  </div>
                  {r17 !== null && (
                    <div className="mt-3">
                      {r17.listas === 0 ? (
                        <p className="text-sm text-tinta-suave">Ninguna sección del curso tiene R-17 listo.</p>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-tinta">{conteoR17(r17.listas, r17.total)}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                            <button
                              type="button"
                              className={botonSecundario}
                              aria-describedby={idInstrucciones}
                              disabled={armando !== null}
                              onClick={() => void descargarZip(codigo, avance!.periodo)}
                            >
                              {armando === codigo ? "Preparando el .zip…" : "Descargar los R-17 del curso (.zip)"}
                            </button>
                          </div>
                          {/* El botón deshabilitado pierde el foco, así que la región de estado dice el cambio a quien usa un lector de pantalla. */}
                          <p role="status" className="sr-only">
                            {armando === codigo ? "Preparando el .zip…" : ""}
                          </p>
                          {erroresDelZip[codigo] && <Mensaje tipo="error">{erroresDelZip[codigo]}</Mensaje>}
                          <p id={idInstrucciones} className="mt-2 text-sm text-tinta-suave">
                            {INSTRUCCIONES_DEL_ZIP}
                          </p>
                          {r17.hayProvisionales && <Mensaje tipo="aviso">{FRANJA_PROVISIONAL}</Mensaje>}
                        </>
                      )}
                    </div>
                  )}
                  <ul className="mt-2 divide-y divide-linea">
                    {grupo.map((s) => {
                      const idFila = `${prefijo}-seccion-${s.seccion_id}`;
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
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
