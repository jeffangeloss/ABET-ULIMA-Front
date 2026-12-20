import { useEffect, useId, useState } from "react";
import { Esqueleto } from "../componentes/Esqueleto";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { CaminoDePasos } from "../componentes/CaminoDePasos";
import { boton, botonSecundario, tarjeta } from "../componentes/estilos";
import { useDatosRecordados } from "../componentes/useDatosRecordados";
import { etiquetaSeccion } from "../servicios/formato";
import { rotuloDeSecciones, sinSecciones } from "../servicios/rotulos";
import { obtenerIndicadores, obtenerMejora } from "../servicios/api";
import { R17_SUPERA_PLANTILLA, R17_SUPERA_PLANTILLA_PROFESOR } from "../servicios/ayudas";
import { rechazadasDe } from "../servicios/secciones_del_profesor";
import {
  marcasDelCamino,
  necesitaAnalisis,
  ordenar,
  pasoDeLaSeccion,
  subeEn,
  type AnalisisDeLaCarga,
  type DocumentoR17,
  type Marca,
} from "../servicios/siguiente_paso";
import type { Seccion, Usuario } from "../servicios/tipos";

interface Props {
  usuario: Usuario;
  /** Spec 008, US-73. El periodo elegido en la cabecera, o ninguno para el vigente de la API. */
  periodo?: string;
  /** Spec 008, US-73. Verdadero cuando la cabecera ofrece el selector «Periodo». */
  conSelector?: boolean;
  alSubir: (seccion: Seccion) => void;
  alVerResultado: (cargaId: number) => void;
  /** Spec 027, FR-330. Abre P14 «Trabajos de los alumnos» de la sección. */
  alVerTrabajos?: (seccionId: number) => void;
}

const SIN_PLAN = "La carrera aún no registra el plan de medición de esta sección";

/** Spec 007, US-59 y D-46. Lo que dice P2 al profesor sin secciones, bajo el texto de hoy. */
const A_QUIEN_ACUDIR = "Si dicta una sección con medición ABET en este periodo, escriba a la Coordinación de la carrera.";

/** Spec 008, US-73. Lo que dice P2 al profesor sin secciones cuando la cabecera ofrece otro periodo (propuesta). */
const OTRO_PERIODO = "Si dictó una sección con medición ABET en otro periodo, elíjalo en la cabecera.";

function estadoDeCarga(s: Seccion): string {
  return s.estado === "PUBLICADA"
    ? `Publicada, ${s.filas_aceptadas} de ${s.filas_leidas} filas aceptadas`
    : "Sin carga";
}

/** Spec 007, US-59. La línea de lo que falta en la sección del profesor, según la ruta 4 y su carga rechazada. */
function loQueFalta(s: Seccion, conRechazo: boolean): string {
  if (!s.tiene_plan) return "Por ahora no hay nada que hacer. La Coordinación de la carrera registra el plan de medición.";
  if (s.estado === "PUBLICADA") return "Revise el resultado de la carga para completar lo que falte y descargar el R-17.";
  if (conRechazo) return "La última carga se rechazó y no se publicó. Falta subir un export corregido.";
  return "Falta subir el export de Blackboard de esta sección.";
}

/**
 * Spec 025, FR-293. Las marcas del Camino de 4 pasos de cada sección con plan donde sube la cuenta, o null mientras sus rutas 13 y 14
 * no llegan (o fallaron). «Ahora» va solo en la sección del primer pendiente de la cuenta, en el orden de la llegada (FR-280), y los
 * demás pasos por hacer quedan «Pendiente». El R-18 va siempre después de las secciones en ese orden, así que P2 no lo necesita.
 */
function caminosDe(documentos: ReadonlyMap<number, DocumentoR17>, listos: boolean): Map<number, (Marca | null)[]> {
  const primero = listos ? ordenar([...documentos.values()])[0] : undefined;
  const caminos = new Map<number, (Marca | null)[]>();
  for (const [id, d] of documentos) {
    const ahora = primero?.tipo === "R17" && primero.seccion.seccion_id === id;
    caminos.set(id, marcasDelCamino(d.paso, ahora, d.corregir, d.paso === 4 ? d.descargado : undefined));
  }
  return caminos;
}

interface Datos {
  secciones: Seccion[];
  rechazadas: ReadonlyMap<number, number>;
}

/**
 * P2. Una tarjeta por sección que la API entrega al usuario, con el estado de su carga y, al profesor, el camino de la
 * sección, lo que falta y el botón principal del paso actual (spec 008, US-81).
 */
export function MisSecciones({ usuario, periodo, conSelector = false, alSubir, alVerResultado, alVerTrabajos }: Props) {
  const prefijo = useId();
  const esProfesor = usuario.rol === "PROFESOR";
  // Spec 019, US-191. El profesor pide la ruta 4 y la 8 a la vez; la 8 que falla deja P2 sin la marca del rechazo (FR-002 de la
  // spec 007). La coordinación no recibe las líneas del profesor, así que no pide ni lee de la memoria la ruta 8.
  const { datos, error } = useDatosRecordados<Datos>(
    esProfesor ? ["secciones", "cargas"] : ["secciones"],
    periodo,
    ({ secciones = [], cargas }) => ({ secciones, rechazadas: esProfesor ? rechazadasDe(secciones, cargas ?? []) : new Map() }),
    ["cargas"],
  );

  const secciones = datos?.secciones ?? null;

  // Spec 025, FR-293. Las rutas 13 y 14 de las secciones publicadas cuyo paso la ruta 4 no dice. Cada una que falla deja su sección sin
  // camino, y las demás siguen.
  const [analisis, setAnalisis] = useState<{ de: Seccion[]; mapa: ReadonlyMap<number, AnalisisDeLaCarga | null> } | null>(null);
  useEffect(() => {
    if (secciones === null) return;
    let vigente = true;
    const pedir = secciones.filter((s) => subeEn(s, usuario) && necesitaAnalisis(s)).map((s) => s.carga_id!);
    void Promise.all(
      pedir.map((id) =>
        Promise.all([obtenerIndicadores(id), obtenerMejora(id)]).then(
          ([datos, mejora]) => [id, { datos, mejora }] as const,
          () => [id, null] as const,
        ),
      ),
    ).then((pares) => vigente && setAnalisis({ de: secciones, mapa: new Map(pares) }));
    return () => {
      vigente = false;
    };
  }, [secciones, usuario]);
  const listos = analisis !== null && analisis.de === secciones;
  const documentos = new Map<number, DocumentoR17>();
  for (const s of secciones ?? []) {
    if (!subeEn(s, usuario)) continue;
    const a = s.carga_id === null || !listos ? undefined : (analisis.mapa.get(s.carga_id) ?? undefined);
    const d = pasoDeLaSeccion(s, datos?.rechazadas.has(s.seccion_id) ?? false, a);
    if (d !== null) documentos.set(s.seccion_id, d);
  }
  const caminos = caminosDe(documentos, listos);

  return (
    <>
      <Titulo>{rotuloDeSecciones(usuario)}</Titulo>
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      {!error && secciones === null && (
        <Esqueleto forma={esProfesor ? "p2-profesor" : "p2-coordinacion"} texto="Cargando secciones" />
      )}
      {secciones !== null && secciones.length === 0 && (
        <div className="rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta">
          <p className="font-medium">{sinSecciones(usuario)}</p>
          {esProfesor && conSelector && <p className="mt-2 text-sm text-tinta-suave">{OTRO_PERIODO}</p>}
          {esProfesor && <p className="mt-2 text-sm text-tinta-suave">{A_QUIEN_ACUDIR}</p>}
        </div>
      )}
      {datos !== null && datos.secciones.length > 0 && (
        <ul className="space-y-4">
          {datos.secciones.map((s) => {
            const idSinPlan = `${prefijo}-sin-plan-${s.seccion_id}`;
            const idFalta = `${prefijo}-falta-${s.seccion_id}`;
            const rechazada = s.tiene_plan && s.estado === "SIN_CARGA" ? datos.rechazadas.get(s.seccion_id) : undefined;
            const camino = caminos.get(s.seccion_id) ?? null;
            // Spec 025, FR-351. Una carga que supera la plantilla, declarada y en el paso 4, no tiene R-17 que descargar.
            const doc = documentos.get(s.seccion_id);
            const sinDescarga = camino !== null && doc?.paso === 4 && doc.superaPlantilla;
            // Spec 016, US-135. La ruta 4 dice dónde puede subir la cuenta, y sin el campo (un Back anterior) decide el rol.
            const puedeSubir = s.puede_subir ?? esProfesor;
            // El botón principal es el del paso actual. Con la carga publicada lo es «Ver resultado» y «Subir export» queda al lado.
            // La coordinación que dicta la sección, con su carga publicada, también tiene «Ver resultado» como principal.
            const verPrimero = s.carga_id !== null && (esProfesor && s.tiene_plan ? s.estado === "PUBLICADA" : puedeSubir);
            const subir = puedeSubir && (
              <button
                key="subir"
                type="button"
                className={verPrimero ? botonSecundario : boton}
                disabled={!s.tiene_plan}
                // «Lo que falta» solo existe para el profesor, y una descripción que no existe no se enlaza.
                aria-describedby={s.tiene_plan ? (esProfesor ? idFalta : undefined) : idSinPlan}
                onClick={() => alSubir(s)}
              >
                Subir export
              </button>
            );
            const ver = s.carga_id !== null && (
              <button
                key="ver"
                type="button"
                className={verPrimero ? boton : botonSecundario}
                onClick={() => alVerResultado(s.carga_id!)}
              >
                Ver resultado
              </button>
            );
            // Spec 027, FR-330 y AD-466. El botón secundario de los trabajos, después de los de hoy y sin ser un quinto paso del Camino.
            const trabajos = alVerTrabajos && s.carga_id !== null && puedeSubir && (
              <button key="trabajos" type="button" className={botonSecundario} onClick={() => alVerTrabajos(s.seccion_id)}>
                Trabajos de los alumnos
              </button>
            );
            return (
              <li key={s.seccion_id} className={tarjeta}>
                <h2 className="font-titulo text-seccion font-semibold text-tinta">{etiquetaSeccion(s)}</h2>
                {s.tiene_plan ? (
                  <p className="mt-1 text-sm text-tinta-suave">PI del plan: {s.pi.join(", ")}</p>
                ) : (
                  <p id={idSinPlan} className="mt-1 text-sm text-tinta-suave">{SIN_PLAN}</p>
                )}
                <p className="text-sm text-tinta-suave">{estadoDeCarga(s)}</p>
                {camino && <CaminoDePasos tipo="R17" marcas={camino} sinDescarga={sinDescarga} />}
                {esProfesor && (
                  <p id={idFalta} className="mt-4 text-sm font-medium text-tinta">
                    {sinDescarga ? R17_SUPERA_PLANTILLA_PROFESOR : loQueFalta(s, rechazada !== undefined)}
                  </p>
                )}
                {!esProfesor && sinDescarga && <p className="mt-4 text-sm font-medium text-tinta">{R17_SUPERA_PLANTILLA}</p>}
                {/* J-32 de la spec 005. «Ver resultado» abre P4, el único lugar que ofrece el R-17. */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {verPrimero ? [ver, subir] : [subir, ver]}
                  {trabajos}
                  {esProfesor && rechazada !== undefined && (
                    <button type="button" className={botonSecundario} onClick={() => alVerResultado(rechazada)}>
                      Ver por qué se rechazó
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
