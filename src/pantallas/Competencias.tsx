import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Espera } from "../componentes/Espera";
import { Mensaje } from "../componentes/Mensaje";
import { SelectorDeProfesor } from "../componentes/SelectorDeProfesor";
import { LeyendaDelRango, TablaPorRango } from "../componentes/TablaPorRango";
import { Titulo } from "../componentes/Titulo";
import { botonSecundario } from "../componentes/estilos";
import { ErrorApi, obtenerCompetencias, obtenerEvolucionDeCompetencia } from "../servicios/api";
import { seccionesDeLaCelda } from "../servicios/evolucion";
import { enumerar, estadoDelCurso, estadoDeLaSeccion, medicionesEnElNivel, mediciones, porcentaje, promedio, seccionesEnLaMeta, seccionesSinCarga } from "../servicios/formato";
import { ROTULO_COMPETENCIAS } from "../servicios/rotulos";
import type { CifrasDelEstadio, CompetenciaDeLaMatriz, CompetenciasDeLaCarrera, EstadioDeLaCompetencia, EvolucionDeCompetencia, PiDelEstadio } from "../servicios/tipos";
import { EvolucionDeLaCompetencia, evolucionProvisional } from "./EvolucionDeCompetencia";
import { COLORES } from "./MisLogros";
import { Franja, LineaDeMeta } from "./ResumenCurso";

// P10 Competencias por estadío (spec 011, US-103, FR-011 y AD-109). Escribe lo que trae GET /api/resumen-carrera/competencias
// (ruta 24) sin recalcular ninguna cifra (BR-RESULTADOS-11): una matriz de competencia por estadío con la cifra en cada celda y
// el detalle de la celda elegida, con una tabla única de sus secciones y profesores. La unidad es la medición de un estudiante
// en un PI, y la pantalla nunca escribe «alumnos». El diseño está en design-system/abet-ulima/pages/p10-competencias.md.

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";
const SIN_MEDICION = "Sin medición en el periodo";
const SIN_NIVEL = "Sin nivel esperado definido";
/** Los estadíos tal como llegan, para una matriz cuyas competencias no traen ninguno. */
const ESTADIOS = ["INICIAL", "REFUERZO", "LOGRADO"];

const vacio = "rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium";
const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco";

function mensajeDe(e: unknown): string {
  return e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE;
}

/** La celda que el usuario eligió: la competencia y su estadío. */
interface CeldaElegida {
  codigo: string;
  estadio: string;
}

type TipoDeCelda = "con-mediciones" | "sin-nivel" | "sin-mediciones" | "sin-secciones";

/**
 * Qué dice una celda. Con mediciones y porcentaje, la cifra y su barra. Con mediciones y sin porcentaje, que falta el nivel
 * esperado. Sin mediciones pero con secciones, que no hay medición. Sin secciones, nada más que eso: una celda sin dato nunca
 * dibuja una barra de 0 % (SC-004 de la spec 004).
 */
function tipoDeCelda(e: CifrasDelEstadio): TipoDeCelda {
  if (e.calificados > 0) return e.pct_sobre_calificados !== null && e.logrados !== null ? "con-mediciones" : "sin-nivel";
  return e.conteo_secciones.total > 0 ? "sin-mediciones" : "sin-secciones";
}

/** «G4 · SO 5 · PI 5.1, 5.2 y 5.3». Sin SO o sin PI en el periodo, esa parte no se escribe. */
function rotuloDeFila(c: CompetenciaDeLaMatriz): string {
  const partes = [c.codigo];
  if (c.so !== null) partes.push(`SO ${c.so}`);
  if (c.pis.length > 0) partes.push(`PI ${enumerar(c.pis)}`);
  return partes.join(" · ");
}

/** La barra de una celda con su línea de la meta, como la de una sección en P8. La cifra que dibuja está escrita en la celda. */
function BarraDeLaCelda({ e }: { e: CifrasDelEstadio }) {
  return (
    <span data-barra="celda" aria-hidden="true" className="relative mt-2 block h-3 w-full rounded" style={{ backgroundColor: COLORES.fondo }}>
      <span
        data-lleno
        className="block h-3 rounded"
        style={{ width: `${e.pct_sobre_calificados}%`, backgroundColor: e.en_meta ? COLORES.enMeta : COLORES.debajo }}
      />
      <LineaDeMeta metaPct={e.meta_pct} />
    </span>
  );
}

/** Lo que una celda escribe, con spans de bloque porque va dentro de un botón. */
function ContenidoDeLaCelda({ e }: { e: CifrasDelEstadio }) {
  const tipo = tipoDeCelda(e);
  if (tipo === "con-mediciones") {
    return (
      <>
        <span className="block text-sm font-medium text-tinta">{medicionesEnElNivel(e.logrados!, e.calificados, e.pct_sobre_calificados!)}</span>
        <BarraDeLaCelda e={e} />
        <span className="mt-1 block text-sm font-semibold text-tinta">{estadoDeLaSeccion(e.en_meta)}</span>
      </>
    );
  }
  if (tipo === "sin-nivel") return <span className="block text-sm font-medium text-tinta">{SIN_NIVEL}</span>;
  const faltantes = e.conteo_secciones.total - e.conteo_secciones.publicadas;
  return (
    <>
      <span className="block text-sm text-tinta-suave">{SIN_MEDICION}</span>
      {tipo === "sin-mediciones" && faltantes > 0 && <span className="block text-sm text-tinta-suave">{seccionesSinCarga(faltantes)}</span>}
    </>
  );
}

function CeldaDeLaMatriz({
  competencia,
  e,
  abierta,
  idDetalle,
  alElegir,
}: {
  competencia: string;
  e: EstadioDeLaCompetencia | undefined;
  abierta: boolean;
  idDetalle: string;
  alElegir: () => void;
}) {
  if (e === undefined) return <td className="min-w-44 p-3 align-top text-sm text-tinta-suave">{SIN_MEDICION}</td>;
  if (tipoDeCelda(e) === "sin-secciones") {
    return (
      <td className="min-w-44 p-3 align-top">
        <ContenidoDeLaCelda e={e} />
      </td>
    );
  }
  return (
    <td className="min-w-44 p-0 align-top">
      <button
        type="button"
        data-celda={`${competencia}-${e.estadio}`}
        aria-expanded={abierta}
        aria-controls={abierta ? idDetalle : undefined}
        onClick={alElegir}
        className={`block w-full p-3 text-left hover:bg-papel ${foco} focus-visible:outline-offset-[-2px] aria-expanded:ring-2 aria-expanded:ring-inset aria-expanded:ring-tinta forced-colors:aria-expanded:outline-2 forced-colors:aria-expanded:outline-[CanvasText]`}
      >
        <span className="sr-only">{`Ver el detalle de ${competencia} en ${e.estadio}: `}</span>
        <ContenidoDeLaCelda e={e} />
      </button>
    </td>
  );
}

function FilaDeLaMatriz({
  c,
  estadios,
  elegida,
  idDetalle,
  alElegir,
}: {
  c: CompetenciaDeLaMatriz;
  estadios: string[];
  elegida: CeldaElegida | null;
  idDetalle: string;
  alElegir: (celda: CeldaElegida) => void;
}) {
  return (
    <tr className="border-b border-linea last:border-b-0">
      <th scope="row" className="w-44 min-w-44 p-3 text-left align-top text-tinta">
        <span className="block font-semibold">{rotuloDeFila(c)}</span>
        {c.nombre !== null && <span className="block text-sm font-normal text-tinta-suave">{c.nombre}</span>}
      </th>
      {c.estadios.length === 0 ? (
        <td colSpan={estadios.length} className="p-3 align-top text-sm text-tinta-suave">
          Sin SO asociado
        </td>
      ) : (
        estadios.map((nombre) => (
          <CeldaDeLaMatriz
            key={nombre}
            competencia={c.codigo}
            e={c.estadios.find((e) => e.estadio === nombre)}
            abierta={elegida?.codigo === c.codigo && elegida.estadio === nombre}
            idDetalle={idDetalle}
            alElegir={() => alElegir({ codigo: c.codigo, estadio: nombre })}
          />
        ))
      )}
    </tr>
  );
}

/** «PI 5.1, 4 de 5 (80,0 %)». Con calificados y sin logrados falta el nivel esperado, y sin calificados falta la medición. */
function textoDelPi(p: PiDelEstadio): string {
  if (p.calificados === 0) return `PI ${p.pi}, sin medición`;
  if (p.logrados === null || p.pct_sobre_calificados === null) return `PI ${p.pi}, ${SIN_NIVEL.toLowerCase()}`;
  return `PI ${p.pi}, ${p.logrados} de ${p.calificados} (${porcentaje(p.pct_sobre_calificados)})`;
}

/** Las frases del detalle, en las unidades de P8 y con «mediciones». Lo que no se mide se dice con texto. */
function FrasesDeLaCelda({ e }: { e: CifrasDelEstadio }) {
  const tipo = tipoDeCelda(e);
  const { conteo_secciones: conteo } = e;
  const faltantes = conteo.total - conteo.publicadas;
  return (
    <ul className="space-y-1">
      <li className="font-semibold text-tinta">
        {tipo === "con-mediciones" ? medicionesEnElNivel(e.logrados!, e.calificados, e.pct_sobre_calificados!) : tipo === "sin-nivel" ? SIN_NIVEL : SIN_MEDICION}
      </li>
      {e.promedio_nivel !== null && <li className="text-tinta">{`Promedio de calificación ${promedio(e.promedio_nivel)} de 4`}</li>}
      {conteo.publicadas > 0 && <li className="text-tinta">{seccionesEnLaMeta(conteo.en_meta, conteo.publicadas)}</li>}
      {faltantes > 0 && <li className="text-tinta">{seccionesSinCarga(faltantes)}</li>}
      {e.sin_evidencia > 0 && (
        <li className="text-sm text-tinta-suave">
          {e.sin_evidencia === 1
            ? "1 medición sin evidencia, que no entra en el porcentaje ni en el promedio"
            : `${mediciones(e.sin_evidencia)} sin evidencia, que no entran en el porcentaje ni en el promedio`}
        </li>
      )}
    </ul>
  );
}

/**
 * El detalle de la celda elegida, debajo de la matriz y no en un panel lateral ni en un modal. Al abrirse por una acción del
 * usuario el foco pasa a su título y la página lo trae a la vista. La tabla junta las secciones de todas las asignaturas y las
 * ordena en el Front (FR-011), con el color del porcentaje relativo a esa tabla.
 */
function DetalleDeLaCelda({
  id,
  competencia,
  e,
  periodo,
  alCerrar,
  pendienteDeFoco,
}: {
  id: string;
  competencia: string;
  e: EstadioDeLaCompetencia;
  periodo: string;
  alCerrar: () => void;
  pendienteDeFoco: { current: boolean };
}) {
  const idTitulo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!pendienteDeFoco.current) return;
    pendienteDeFoco.current = false;
    titulo.current?.focus();
    titulo.current?.scrollIntoView?.({ block: "nearest" });
  }, [pendienteDeFoco]);
  const nombre = `${competencia} en ${e.estadio}, ${periodo}`;
  const filas = seccionesDeLaCelda(e.asignaturas);
  return (
    <section id={id} aria-labelledby={idTitulo} className="mt-5 border-t border-linea pt-5">
      <h3 id={idTitulo} ref={titulo} tabIndex={-1} className="mb-3 font-titulo text-seccion font-semibold text-tinta outline-none">
        {nombre}
      </h3>
      <FrasesDeLaCelda e={e} />
      {e.pct_sobre_calificados !== null && <p className="mt-2 text-sm font-medium text-tinta">{estadoDelCurso(e, e.meta_pct)}</p>}
      {e.nivel_esperado !== null && <p className="mt-1 text-sm text-tinta-suave">{`Nivel esperado ${e.nivel_esperado} de 4`}</p>}
      {e.pis.length > 0 && (
        <>
          <h4 className="mt-4 text-sm font-semibold text-tinta-suave">Indicadores de la celda</h4>
          <ul className="mt-1 space-y-1 text-tinta">
            {e.pis.map((p) => (
              <li key={p.pi}>{textoDelPi(p)}</li>
            ))}
          </ul>
        </>
      )}
      {filas.length === 0 ? (
        <p className="mt-4 text-sm text-tinta-suave">Ninguna sección aporta a esta celda con el filtro elegido.</p>
      ) : (
        <>
          <LeyendaDelRango />
          <TablaPorRango variante="carrera" etiqueta={`Secciones de ${competencia} en ${e.estadio}`} secciones={filas} nivelEsperado={e.nivel_esperado} metaPct={e.meta_pct} />
        </>
      )}
      <button type="button" className={`${botonSecundario} mt-4`} onClick={alCerrar}>
        Cerrar el detalle
      </button>
    </section>
  );
}

/** Los nombres de las columnas: los estadíos de la primera competencia que los trae, o los tres de siempre. */
function estadiosDe(competencias: CompetenciaDeLaMatriz[]): string[] {
  return competencias.find((c) => c.estadios.length > 0)?.estadios.map((e) => e.estadio) ?? ESTADIOS;
}

/** Lo que P10 dibuja de una respuesta de la ruta 24 con competencias: la franja una sola vez por pantalla y la matriz. */
function Matriz({
  respuesta,
  elegida,
  idDetalle,
  regionRef,
  alElegir,
}: {
  respuesta: CompetenciasDeLaCarrera;
  elegida: CeldaElegida | null;
  idDetalle: string;
  regionRef: { current: HTMLDivElement | null };
  alElegir: (celda: CeldaElegida) => void;
}) {
  const estadios = estadiosDe(respuesta.competencias);
  return (
    <div
      ref={regionRef}
      role="region"
      aria-label="Matriz de competencias"
      tabIndex={0} // NOSONAR: región desplazable con role y nombre, como TablaDeSecciones de P8.
      className="relative overflow-x-auto rounded-tarjeta border border-linea bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
    >
      <table aria-label={`Competencias por estadío de ${respuesta.periodo}`} className="w-full border-collapse text-left">
        <thead className="bg-pendiente-fondo text-tinta">
          <tr className="border-b border-borde-campo">
            <th scope="col" className="px-3 py-2 text-sm font-semibold">Competencia</th>
            {estadios.map((nombre) => (
              <th key={nombre} scope="col" className="px-3 py-2 text-sm font-semibold">
                {nombre}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {respuesta.competencias.map((c) => (
            <FilaDeLaMatriz key={c.codigo} c={c} estadios={estadios} elegida={elegida} idDetalle={idDetalle} alElegir={alElegir} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Una opción del selector «Competencia»: «G4 · SO 5 · Nombre», sin las partes que la competencia no tiene. */
interface OpcionDeCompetencia {
  codigo: string;
  rotulo: string;
}

/** Las competencias de la matriz que tienen estadíos: las que sin SO no tienen nada que evolucionar. */
function opcionesDeCompetencia(competencias: CompetenciaDeLaMatriz[]): OpcionDeCompetencia[] {
  return competencias
    .filter((c) => c.estadios.length > 0)
    .map((c) => ({ codigo: c.codigo, rotulo: [c.codigo, c.so === null ? null : `SO ${c.so}`, c.nombre].filter((x) => x !== null).join(" · ") }));
}

/** La unión sin repetidos de los profesores de las rutas 24 y 25, en orden alfabético. */
function unirProfesores(a: readonly string[], b: readonly string[]): string[] {
  return Array.from(new Set([...a, ...b])).sort((x, y) => x.localeCompare(y, "es"));
}

function SelectorDeCompetencia({ opciones, valor, alCambiar }: { opciones: OpcionDeCompetencia[]; valor: string; alCambiar: (codigo: string) => void }) {
  return (
    <label className="flex w-full flex-col gap-1 text-sm font-medium sm:w-auto sm:flex-row sm:items-center sm:gap-2">
      Competencia
      <select
        className="min-h-10 w-full rounded-sm border border-borde-campo bg-superficie px-2 py-1 text-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco sm:w-auto sm:max-w-md"
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
      >
        <option value="">Elija una competencia</option>
        {opciones.map((o) => (
          <option key={o.codigo} value={o.codigo}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}

interface Props {
  /** El periodo elegido en la cabecera. Sin él, la ruta 24 no se pide y la pantalla lo dice. */
  periodo?: string;
  /** La cuenta tiene alcance CURSO: las competencias son de la carrera, así que no se pide ninguna ruta. */
  deCurso?: boolean;
}

/**
 * P10. La matriz de competencia por estadío del periodo de la cabecera con el filtro «Profesor». Cada cambio de filtro
 * reemplaza la matriz por la espera sin tocar la barra de filtros, así que el foco no se pierde, y las opciones de profesor se
 * guardan aparte para que el selector no se desmonte. La celda elegida sobrevive al filtro y se vuelve a dibujar con las
 * secciones que quedan. No guarda nada en el navegador.
 */
export function Competencias({ periodo, deCurso = false }: Props) {
  const [elegido, setProfesor] = useState("");
  const [opciones, setOpciones] = useState<string[]>([]);
  const [opcionesEvolucion, setOpcionesEvolucion] = useState<string[]>([]);
  /** Las competencias del selector, de la última respuesta buena de la ruta 24: no se vacían mientras la matriz recarga. */
  const [selector, setSelector] = useState<OpcionDeCompetencia[]>([]);
  const [competencia, setCompetencia] = useState("");
  // Cada resultado lleva la clave de la petición que lo produjo (periodo o competencia, y filtro efectivo). Solo se ve el que
  // corresponde a la clave actual: al cambiar la competencia o el filtro el anterior se retira en el mismo dibujo, sin esperar a
  // un efecto, y se ve la espera. Un error es otro resultado con su clave, así que deja solo el mensaje y nunca cifras viejas.
  const [matrizDe, setMatrizDe] = useState<{ clave: string; r: CompetenciasDeLaCarrera } | null>(null);
  const [errorDe, setErrorDe] = useState<{ clave: string; texto: string } | null>(null);
  const [evolucionDe, setEvolucionDe] = useState<{ clave: string; r: EvolucionDeCompetencia } | null>(null);
  const [errorEvolucionDe, setErrorEvolucionDe] = useState<{ clave: string; texto: string } | null>(null);
  const [aviso, setAviso] = useState("");
  const [elegida, setElegida] = useState<CeldaElegida | null>(null);
  /** Verdadero tras elegir un filtro, para anunciar la respuesta nueva y no la primera carga. */
  const anunciar = useRef(false);
  /** Verdadero solo cuando el usuario abre una celda: el detalle que vuelve a dibujarse tras un filtro no roba el foco. */
  const pendienteDeFoco = useRef(false);
  /** La celda que debe recibir el foco cuando el detalle se cierre. */
  const volverA = useRef<string | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const idDetalle = useId();
  const idEvolucion = useId();

  // Sin competencia elegida, la evolución no cuenta: sus opciones (de la competencia anterior) ya no se ofrecen.
  const profesores = useMemo(
    () => (competencia === "" ? [...opciones].sort((x, y) => x.localeCompare(y, "es")) : unirProfesores(opciones, opcionesEvolucion)),
    [competencia, opciones, opcionesEvolucion],
  );
  // Hallazgo 1 de la revisión. El filtro efectivo es el profesor elegido solo si sigue entre las opciones; si no, «Todos». Las dos
  // rutas salen de este valor y no del estado, así que cada cambio del filtro pide de nuevo, la respuesta o el error de una
  // petición vieja no pinta ni bloquea la nueva (su efecto la invalida) y no hace falta esperar a ninguna respuesta.
  const profesor = elegido !== "" && profesores.includes(elegido) ? elegido : "";
  // El estado se normaliza para que un nombre ya fuera de las opciones no reaparezca si vuelve a figurar en otra competencia.
  useEffect(() => {
    if (elegido !== "" && profesor === "") setProfesor("");
  }, [elegido, profesor]);
  const clave24 = JSON.stringify([periodo, profesor]);
  const clave25 = JSON.stringify([competencia, profesor]);
  const matriz = matrizDe?.clave === clave24 ? matrizDe.r : null;
  const error = errorDe?.clave === clave24 ? errorDe.texto : null;
  const evolucion = evolucionDe?.clave === clave25 && competencia !== "" ? evolucionDe.r : null;
  const errorEvolucion = errorEvolucionDe?.clave === clave25 && competencia !== "" ? errorEvolucionDe.texto : null;
  // El aviso anuncia las cifras de cada cambio del filtro efectivo, también el que sale de que el nombre deje las opciones.
  const filtroAnterior = useRef(profesor);
  useEffect(() => {
    if (filtroAnterior.current !== profesor) anunciar.current = true;
    filtroAnterior.current = profesor;
  }, [profesor]);

  useEffect(() => {
    if (periodo === undefined || deCurso) return;
    let vigente = true;
    const clave = JSON.stringify([periodo, profesor]);
    obtenerCompetencias(periodo, profesor)
      .then((r) => {
        if (!vigente) return;
        setMatrizDe({ clave, r });
        setOpciones(r.profesores);
        setSelector(opcionesDeCompetencia(r.competencias));
      })
      .catch((e) => {
        if (!vigente) return;
        setErrorDe({ clave, texto: mensajeDe(e) });
        setSelector([]);
      });
    return () => {
      vigente = false;
    };
  }, [periodo, profesor, deCurso]);

  // La ruta 25 con la competencia elegida y el mismo «Profesor». Sin competencia no se pide nada.
  useEffect(() => {
    if (competencia === "") return;
    let vigente = true;
    const clave = JSON.stringify([competencia, profesor]);
    obtenerEvolucionDeCompetencia(competencia, profesor)
      .then((r) => {
        if (!vigente) return;
        setEvolucionDe({ clave, r });
        setOpcionesEvolucion(r.profesores);
      })
      .catch((e) => vigente && setErrorEvolucionDe({ clave, texto: mensajeDe(e) }));
    return () => {
      vigente = false;
    };
  }, [competencia, profesor]);

  // El aviso espera a las dos rutas: la 24 y, con competencia elegida, la 25 (con su respuesta o su error).
  useEffect(() => {
    if (!anunciar.current || matriz === null) return;
    if (competencia !== "" && evolucion === null && errorEvolucion === null) return;
    anunciar.current = false;
    setAviso(`Cifras actualizadas para ${profesor === "" ? "Todos" : profesor}.`);
  }, [matriz, evolucion, errorEvolucion, competencia, profesor]);

  // Al cerrar el detalle, el foco vuelve a la celda que lo abrió o, si ya no es un botón, a la región de la matriz.
  useEffect(() => {
    if (elegida !== null || volverA.current === null) return;
    const clave = volverA.current;
    volverA.current = null;
    const boton = Array.from(document.querySelectorAll<HTMLElement>("[data-celda]")).find((b) => b.dataset.celda === clave);
    (boton ?? regionRef.current)?.focus();
  }, [elegida]);

  function elegirProfesor(nombre: string) {
    anunciar.current = true;
    setProfesor(nombre);
  }

  function elegirCompetencia(codigo: string) {
    setCompetencia(codigo);
  }

  function elegirCelda(celda: CeldaElegida) {
    if (elegida?.codigo === celda.codigo && elegida.estadio === celda.estadio) {
      cerrar();
      return;
    }
    pendienteDeFoco.current = true;
    setElegida(celda);
  }

  function cerrar() {
    if (elegida !== null) volverA.current = `${elegida.codigo}-${elegida.estadio}`;
    setElegida(null);
  }

  const cargando = periodo !== undefined && !deCurso && !error && matriz === null;
  const sinMapeo = matriz !== null && matriz.competencias.length === 0;
  const delElegido = elegida === null || matriz === null ? undefined : matriz.competencias.find((c) => c.codigo === elegida.codigo);
  const estadioElegido = delElegido?.estadios.find((e) => e.estadio === elegida?.estadio);
  const provisional = (matriz?.competencias.some((c) => c.estadios.some((e) => e.provisional)) ?? false) || evolucionProvisional(evolucion);
  const cargandoEvolucion = competencia !== "" && evolucion === null && errorEvolucion === null;

  const carrera = matriz?.carrera.codigo ? `${matriz.carrera.codigo} ${matriz.carrera.nombre ?? ""}`.trim() : null;

  return (
    <>
      <Titulo>{ROTULO_COMPETENCIAS}</Titulo>
      {deCurso && <p className={vacio}>Las competencias son de la coordinación de la carrera.</p>}
      {!deCurso && periodo === undefined && <p className={vacio}>Elija un periodo para ver las competencias por estadío.</p>}
      {matriz !== null && !sinMapeo && carrera !== null && (
        <p className="mb-1 max-w-prose text-sm text-tinta-suave">{`${carrera}, periodo ${matriz.periodo}`}</p>
      )}
      {matriz !== null && !sinMapeo && <p className="mb-4 max-w-prose text-sm text-tinta-suave">Cada medición es el nivel de un estudiante en un PI.</p>}
      {!deCurso && (
        <div className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-3">
          <SelectorDeProfesor opciones={profesores} valor={profesor} alCambiar={elegirProfesor} />
        </div>
      )}
      <p role="status" data-componente="cifras-actualizadas" className="sr-only">
        {aviso}
      </p>
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      {cargando && <Espera>Cargando las competencias por estadío…</Espera>}
      {sinMapeo && (
        <p className={vacio}>
          {matriz.carrera.codigo === null ? "Las competencias son de la coordinación de la carrera." : "La carrera aún no tiene el mapeo de competencias por estadío."}
        </p>
      )}
      {matriz !== null && !sinMapeo && (
        <>
          {provisional && <Franja />}
          <h2 className="mb-3 font-titulo text-seccion font-semibold text-tinta">Matriz de competencias</h2>
          <Matriz respuesta={matriz} elegida={elegida} idDetalle={idDetalle} regionRef={regionRef} alElegir={elegirCelda} />
          {elegida !== null && estadioElegido !== undefined && (
            <DetalleDeLaCelda
              key={`${elegida.codigo}-${elegida.estadio}`}
              id={idDetalle}
              competencia={elegida.codigo}
              e={estadioElegido}
              periodo={matriz.periodo}
              alCerrar={cerrar}
              pendienteDeFoco={pendienteDeFoco}
            />
          )}
        </>
      )}
      {selector.length > 0 && (
        <section aria-labelledby={idEvolucion} className="mt-8 border-t border-linea pt-6">
          <h2 id={idEvolucion} className="mb-3 font-titulo text-seccion font-semibold text-tinta">
            Evolución de una competencia
          </h2>
          <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-3">
            <SelectorDeCompetencia opciones={selector} valor={competencia} alCambiar={elegirCompetencia} />
          </div>
          {competencia === "" && <p className={vacio}>Elija una competencia para ver su evolución por periodo.</p>}
          {errorEvolucion && <Mensaje tipo="error">{errorEvolucion}</Mensaje>}
          {cargandoEvolucion && <Espera>Cargando la evolución de la competencia…</Espera>}
          {evolucion !== null && competencia !== "" && <EvolucionDeLaCompetencia respuesta={evolucion} competencia={competencia} />}
        </section>
      )}
    </>
  );
}
