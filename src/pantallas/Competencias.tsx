import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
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

function SelectorDeCompetencia({
  opciones,
  valor,
  alCambiar,
  selectRef,
}: {
  opciones: OpcionDeCompetencia[];
  valor: string;
  alCambiar: (codigo: string) => void;
  selectRef: { current: HTMLSelectElement | null };
}) {
  return (
    <label className="flex w-full flex-col gap-1 text-sm font-medium sm:w-auto sm:flex-row sm:items-center sm:gap-2">
      Competencia
      <select
        ref={selectRef}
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

/** La clave de la ruta 24: null si la ruta no aplica (sin periodo o de alcance CURSO). */
interface Clave24 {
  periodo: string;
  profesor: string;
}

/** La clave de la ruta 25: null si la ruta no aplica (sin competencia, sin periodo o de alcance CURSO). */
interface Clave25 {
  competencia: string;
  profesor: string;
}

/**
 * El estado de P10. Las elecciones (`profesor`, `competencia`) solo las cambian el usuario o una normalización dentro de una
 * transición. Cada ruta tiene un token y una clave de petición que se calculan de las elecciones y de las props, nunca de las
 * listas que traen las respuestas. Las listas confirmadas (`opciones24`, `selector`, `opciones25`) solo las cambia un 200 vigente.
 * El profesor se normaliza solo cuando están confirmadas todas las listas del contexto vigente.
 */
interface Estado {
  periodo: string | undefined;
  deCurso: boolean;
  profesor: string;
  competencia: string;
  t24: number;
  clave24: Clave24 | null;
  matriz: CompetenciasDeLaCarrera | null;
  errMatriz: string | null;
  /** Los profesores de la última ruta 24 buena, con el periodo de esa respuesta. */
  opciones24: { periodo: string; lista: string[] };
  selector: OpcionDeCompetencia[];
  t25: number;
  clave25: Clave25 | null;
  evolucion: EvolucionDeCompetencia | null;
  errEvolucion: string | null;
  opciones25: { competencia: string; lista: string[] };
  armado: boolean;
  aviso: string;
}

type Accion =
  | { tipo: "props"; periodo: string | undefined; deCurso: boolean }
  | { tipo: "profesor"; profesor: string }
  | { tipo: "competencia"; competencia: string }
  | { tipo: "ok24"; token: number; respuesta: CompetenciasDeLaCarrera }
  | { tipo: "error24"; token: number; mensaje: string }
  | { tipo: "ok25"; token: number; respuesta: EvolucionDeCompetencia }
  | { tipo: "error25"; token: number; mensaje: string };

const mismaClave = <T extends object>(a: T | null, b: T | null) => (a === null || b === null ? a === b : JSON.stringify(a) === JSON.stringify(b));

/**
 * Recalcula las dos claves desde las elecciones y las props. En cada ruta cuya clave cambió (por valor) sube el token, retira su
 * resultado y su error y vacía el aviso.
 */
function claves(e: Estado): Estado {
  const aplica = e.periodo !== undefined && !e.deCurso;
  const clave24 = aplica ? { periodo: e.periodo!, profesor: e.profesor } : null;
  const clave25 = aplica && e.competencia !== "" ? { competencia: e.competencia, profesor: e.profesor } : null;
  let n = e;
  if (!mismaClave(e.clave24, clave24)) n = { ...n, t24: n.t24 + 1, clave24, matriz: null, errMatriz: null, aviso: "" };
  if (!mismaClave(e.clave25, clave25)) n = { ...n, t25: n.t25 + 1, clave25, evolucion: null, errEvolucion: null, aviso: "" };
  return n;
}

/**
 * Anuncia las cifras cuando, con el aviso armado, terminaron todas las rutas que tienen clave y ninguna falló. Con algún error
 * desarma sin anunciar, y sin ninguna clave no hay resultado visible que anunciar.
 */
function cerrarAviso(e: Estado): Estado {
  if (!e.armado) return e;
  if (e.clave24 === null && e.clave25 === null) return { ...e, armado: false };
  const listo24 = e.clave24 === null || e.matriz !== null || e.errMatriz !== null;
  const listo25 = e.clave25 === null || e.evolucion !== null || e.errEvolucion !== null;
  if (!listo24 || !listo25) return e;
  if (e.errMatriz !== null || e.errEvolucion !== null) return { ...e, armado: false };
  return { ...e, armado: false, aviso: `Cifras actualizadas para ${e.profesor === "" ? "Todos" : e.profesor}.` };
}

/** Los profesores que muestran las listas confirmadas, aunque sean de un contexto anterior mientras recargan: solo sirven para dibujar. */
function profesoresConfirmados(e: Estado): string[] {
  const de25 = e.competencia !== "" && e.opciones25.competencia === e.competencia ? e.opciones25.lista : [];
  return unirProfesores(e.opciones24.lista, de25);
}

/**
 * El profesor se normaliza solo si están confirmadas todas las listas del contexto vigente: la de la ruta 24 del periodo vigente
 * y, con competencia, la de la ruta 25 de esa competencia. Si falta alguna, decide el 200 de la ruta que falta, y si esa ruta
 * termina en error el profesor se queda.
 */
function normalizarProfesor(e: Estado): Estado {
  if (e.profesor === "") return e;
  if (e.opciones24.periodo !== e.periodo) return e;
  if (e.competencia !== "" && e.opciones25.competencia !== e.competencia) return e;
  if (profesoresConfirmados(e).includes(e.profesor)) return e;
  return { ...e, profesor: "", armado: true };
}

/** Las transiciones de P10. Pura: cada una termina en `claves` y después en `cerrarAviso`. */
function transicion(e: Estado, a: Accion): Estado {
  let n = e;
  switch (a.tipo) {
    case "props":
      n = { ...e, periodo: a.periodo, deCurso: a.deCurso };
      break;
    case "profesor":
      if (a.profesor === e.profesor) return e;
      n = { ...e, profesor: a.profesor, armado: true };
      break;
    case "competencia":
      n = { ...e, competencia: a.competencia };
      if (a.competencia === "") n = normalizarProfesor(n);
      break;
    case "ok24":
      if (a.token !== e.t24) return e;
      n = { ...e, matriz: a.respuesta, errMatriz: null, opciones24: { periodo: e.clave24!.periodo, lista: a.respuesta.profesores }, selector: opcionesDeCompetencia(a.respuesta.competencias) };
      // Primero la competencia, que se pierde si el selector ya no la ofrece, y después el profesor contra lo que queda.
      if (n.competencia !== "" && !n.selector.some((o) => o.codigo === n.competencia)) n = { ...n, competencia: "" };
      n = normalizarProfesor(n);
      break;
    case "error24":
      if (a.token !== e.t24) return e;
      n = { ...e, matriz: null, errMatriz: a.mensaje };
      break;
    case "ok25":
      if (a.token !== e.t25 || e.clave25 === null) return e;
      n = { ...e, evolucion: a.respuesta, errEvolucion: null, opciones25: { competencia: e.clave25.competencia, lista: a.respuesta.profesores } };
      n = normalizarProfesor(n);
      break;
    case "error25":
      if (a.token !== e.t25) return e;
      n = { ...e, evolucion: null, errEvolucion: a.mensaje };
      break;
  }
  return cerrarAviso(claves(n));
}

function estadoInicial(periodo: string | undefined, deCurso: boolean): Estado {
  return claves({
    periodo, deCurso, profesor: "", competencia: "",
    t24: 0, clave24: null, matriz: null, errMatriz: null, opciones24: { periodo: "", lista: [] }, selector: [],
    t25: 0, clave25: null, evolucion: null, errEvolucion: null, opciones25: { competencia: "", lista: [] },
    armado: false, aviso: "",
  });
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
  const [estado, setEstado] = useState<Estado>(() => estadoInicial(periodo, deCurso));
  const [elegida, setElegida] = useState<CeldaElegida | null>(null);
  /** Verdadero solo cuando el usuario abre una celda: el detalle que vuelve a dibujarse tras un filtro no roba el foco. */
  const pendienteDeFoco = useRef(false);
  /** La celda que debe recibir el foco cuando el detalle se cierre. */
  const volverA = useRef<string | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const filtroRef = useRef<HTMLDivElement | null>(null);
  const competenciaRef = useRef<HTMLSelectElement | null>(null);
  /** El último elemento que recibió el foco y si estaba dentro de «Profesor»: `SelectorDeProfesor` no dibuja nada sin opciones. */
  const ultimoFoco = useRef<{ el: Element | null; enProfesor: boolean }>({ el: null, enProfesor: false });
  const idDetalle = useId();
  const idEvolucion = useId();

  // Las props se aplican en el mismo dibujo (antes de pintar), así que el resultado de la clave anterior no llega a verse.
  let actual = estado;
  if (estado.periodo !== periodo || estado.deCurso !== deCurso) {
    actual = transicion(estado, { tipo: "props", periodo, deCurso });
    setEstado(actual);
  }
  const { profesor, competencia, matriz, errMatriz: error, evolucion, errEvolucion: errorEvolucion, selector, aviso } = actual;
  const despachar = (a: Accion) => setEstado((previo) => transicion(previo, a));

  // Las opciones de «Profesor» son las de las listas confirmadas y, si el elegido no figura, también el elegido: nunca queda en blanco.
  const profesores = useMemo(() => {
    const confirmados = profesoresConfirmados(actual);
    return profesor !== "" && !confirmados.includes(profesor) ? unirProfesores(confirmados, [profesor]) : confirmados;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo dependen de estas listas y de las elecciones.
  }, [actual.opciones24, actual.opciones25, competencia, profesor]);

  // Si «Profesor» deja de dibujarse mientras tiene el foco (la lista queda vacía), el foco pasa al select «Competencia» en lugar de
  // caer al body. No se usa onBlur, porque los navegadores no lo disparan igual al quitar un elemento enfocado.
  useEffect(() => {
    const alEnfocar = (e: FocusEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      ultimoFoco.current = { el, enProfesor: el !== null && filtroRef.current?.contains(el) === true };
    };
    // Si el foco sale de «Profesor» hacia una zona no enfocable no hay `focusin`: la salida se comprueba diferida, porque algunos
    // navegadores disparan `focusout` también al quitar un elemento enfocado, y entonces el `useLayoutEffect` del commit corre
    // antes y la comprobación, ya con el elemento desconectado, no hace nada.
    const temporizadores = new Set<ReturnType<typeof setTimeout>>();
    const alPerder = (e: FocusEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el === null || filtroRef.current?.contains(el) !== true) return;
      const t = setTimeout(() => {
        temporizadores.delete(t);
        if (el.isConnected && filtroRef.current?.contains(document.activeElement) !== true && ultimoFoco.current.el === el) {
          ultimoFoco.current = { el: null, enProfesor: false };
        }
      }, 0);
      temporizadores.add(t);
    };
    document.addEventListener("focusin", alEnfocar);
    document.addEventListener("focusout", alPerder);
    return () => {
      document.removeEventListener("focusin", alEnfocar);
      document.removeEventListener("focusout", alPerder);
      temporizadores.forEach(clearTimeout);
    };
  }, []);
  useLayoutEffect(() => {
    const { el, enProfesor } = ultimoFoco.current;
    if (profesores.length > 0 || !enProfesor || el === null || el.isConnected) return;
    ultimoFoco.current = { el: null, enProfesor: false };
    competenciaRef.current?.focus();
  }, [profesores.length]);

  // Un efecto por ruta, que depende solo de su token, pide con la clave de ese token y devuelve su limpieza: en StrictMode la
  // primera ejecución se invalida y solo cuenta la segunda. Con la clave null no pide nada.
  useEffect(() => {
    const clave = actual.clave24;
    if (clave === null) return;
    let vigente = true;
    const token = actual.t24;
    obtenerCompetencias(clave.periodo, clave.profesor)
      .then((respuesta) => vigente && despachar({ tipo: "ok24", token, respuesta }))
      .catch((e) => vigente && despachar({ tipo: "error24", token, mensaje: mensajeDe(e) }));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el token es la única entrada: la clave sale del estado de ese token.
  }, [actual.t24]);

  useEffect(() => {
    const clave = actual.clave25;
    if (clave === null) return;
    let vigente = true;
    const token = actual.t25;
    obtenerEvolucionDeCompetencia(clave.competencia, clave.profesor)
      .then((respuesta) => vigente && despachar({ tipo: "ok25", token, respuesta }))
      .catch((e) => vigente && despachar({ tipo: "error25", token, mensaje: mensajeDe(e) }));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el token es la única entrada: la clave sale del estado de ese token.
  }, [actual.t25]);

  // Al cerrar el detalle, el foco vuelve a la celda que lo abrió o, si ya no es un botón, a la región de la matriz.
  useEffect(() => {
    if (elegida !== null || volverA.current === null) return;
    const clave = volverA.current;
    volverA.current = null;
    const boton = Array.from(document.querySelectorAll<HTMLElement>("[data-celda]")).find((b) => b.dataset.celda === clave);
    (boton ?? regionRef.current)?.focus();
  }, [elegida]);

  function elegirProfesor(nombre: string) {
    despachar({ tipo: "profesor", profesor: nombre });
  }

  function elegirCompetencia(codigo: string) {
    despachar({ tipo: "competencia", competencia: codigo });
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

  const cargando = actual.clave24 !== null && !error && matriz === null;
  const sinMapeo = matriz !== null && matriz.competencias.length === 0;
  const delElegido = elegida === null || matriz === null ? undefined : matriz.competencias.find((c) => c.codigo === elegida.codigo);
  const estadioElegido = delElegido?.estadios.find((e) => e.estadio === elegida?.estadio);
  const provisional = (matriz?.competencias.some((c) => c.estadios.some((e) => e.provisional)) ?? false) || evolucionProvisional(evolucion);
  const cargandoEvolucion = actual.clave25 !== null && evolucion === null && errorEvolucion === null;
  // La sección se ve con una ruta 24 que aplica y no falló, y mientras recarga la mantiene el selector confirmado.
  const seccionDeEvolucion = actual.clave24 !== null && error === null && selector.length > 0;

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
        <div ref={filtroRef} className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-3">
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
          {/* El detalle solo se dibuja si la celda elegida sigue siendo interactiva: la elección se conserva y vuelve con datos vigentes. */}
          {elegida !== null && estadioElegido !== undefined && tipoDeCelda(estadioElegido) !== "sin-secciones" && (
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
      {seccionDeEvolucion && (
        <section aria-labelledby={idEvolucion} className="mt-8 border-t border-linea pt-6">
          <h2 id={idEvolucion} className="mb-3 font-titulo text-seccion font-semibold text-tinta">
            Evolución de una competencia
          </h2>
          <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-3">
            <SelectorDeCompetencia opciones={selector} valor={competencia} alCambiar={elegirCompetencia} selectRef={competenciaRef} />
          </div>
          {competencia === "" && <p className={vacio}>Elija una competencia para ver su evolución por periodo.</p>}
          {errorEvolucion && <Mensaje tipo="error">{errorEvolucion}</Mensaje>}
          {cargandoEvolucion && <Espera>Cargando la evolución de la competencia…</Espera>}
          {evolucion !== null && <EvolucionDeLaCompetencia respuesta={evolucion} competencia={competencia} />}
        </section>
      )}
    </>
  );
}
