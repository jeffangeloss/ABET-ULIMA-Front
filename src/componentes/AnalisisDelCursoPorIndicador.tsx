import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Mensaje } from "./Mensaje";
import { boton, botonSecundario, tarjeta } from "./estilos";
import { Campo } from "./analisis/Campo";
import { CategoriasDeclaradas } from "./analisis/CategoriasDeclaradas";
import { GrupoDeCategorias } from "./analisis/GrupoDeCategorias";
import { Insignia } from "./analisis/Insignia";
import { idDeCodigo, idDePanel, Pestanas } from "./analisis/Pestanas";
import { useGuardadoConVersion } from "./analisis/useGuardadoConVersion";
import { ErrorApi } from "../servicios/api";
import { porcentaje } from "../servicios/formato";
import {
  contarCaracteres,
  enOrdenDelCatalogo,
  estadoDelPi,
  MSG_GUARDANDO,
  MSG_NO_GUARDO,
  MSG_SIN_DECLARAR_R18,
  NOTA_DATOS,
  ROTULOS,
  SIN_CLASIFICAR,
  textoDeLoQueFalta,
  textoDeLoQueFaltaEscribir,
  TOPE_DE_CARACTERES,
} from "../servicios/mejora";
import {
  borradorDelConflictoR18,
  declararR18,
  guardarBorradorR18,
  type BorradorR18,
  type CuerpoBorradorR18,
  type DeclaracionR18,
  type DeclaradoPorSeccionR18,
  type IndicadorDelCursoR18,
  type R18DelCurso,
} from "../servicios/r18";
import type { Categoria, Clasificacion, CodigoCategoria, TipoRegistro } from "../servicios/tipos";

/**
 * Spec 022, T354, US-282 a US-285. El análisis por PI de P12 «R-18 del curso»: las pestañas por PI de la spec 021, la ayuda con lo que
 * declaró cada sección y sus conteos por categoría, los campos de la causa y la acción del curso con las mismas casillas de categoría
 * que P4 (enmienda de J-173 del 2026-12-11, K6), el borrador que se guarda solo, «Guardar declaración» y el aviso de análisis desactualizado.
 *
 * P12 conserva el estado del curso (conteo, línea «Declarado el …» y descarga) y reemplaza su `declaracion` cuando este componente
 * avisa con `alDeclarar`. P12 lo monta con una `key` por periodo y curso, así que los textos de partida se leen una sola vez, y al
 * cambiar de periodo el guardado pendiente sale con el periodo y el curso con que se dibujó la pantalla.
 *
 * Tres modos, por la respuesta de la ruta 29. Con `puede_editar` verdadero, el formulario. Un curso de una sección se lee, porque su
 * análisis es la declaración del R-17 del profesor y las rutas 30 y 31 lo rechazan (J-172). Una cuenta sin permiso ve la ayuda y el
 * aviso de que no escribe, sin campos ni botones (J-170). Sin nombres ni correos de personas (J-174) y sin el plan de acción (AD-352).
 */
export interface PropsAnalisisDelCursoPorIndicador {
  periodo: string;
  asignatura: string;
  /** La respuesta de la ruta 29 con la que P12 dibujó el estado. Solo se monta con `listo` verdadero y `bloqueo` nulo. */
  curso: R18DelCurso;
  /** Avisa la declaración nueva (el 201 de la ruta 31) para que P12 cambie su línea de lo declarado y muestre la descarga. */
  alDeclarar: (declaracion: DeclaracionR18) => void;
  /** AD-22, como en P4. Sube cada vez que App vuelve a tener sesión, para reintentar el guardado que recibió un 401. */
  sesion?: number;
  /** AD-22. Avisa a App si hay texto sin guardar, para que un 401 deje P12 oculta bajo el ingreso en vez de desmontarla. */
  alCambiarPendiente?: (pendiente: boolean) => void;
  /** AD-22. Al desmontarse con texto sin guardar se envía, salvo que esto responda que la salida lo descarta («Salir», otro usuario). */
  descartaAlSalir?: () => boolean;
}

// Textos nuevos de P12 sin maestro, que pasan por specs/020-textos-sin-ia/textos.md del Back (R22-032, R22-034 y R22-036). Los demás
// se reutilizan de P4 en src/servicios/mejora.ts.
const TITULO = "Análisis por indicador";
const MSG_DESACTUALIZADO = "El análisis del curso quedó desactualizado. Revise los textos y declárelo de nuevo.";
const MSG_SIN_PERMISO = "Solo la coordinación de la asignatura o la de la carrera del curso escribe este análisis.";
const MSG_SIN_RESPUESTA = "El servicio no respondió. Intente de nuevo.";
const TITULO_AYUDA = "Lo declarado por cada sección";
const ROTULO_LOGRO = "Logro del curso";
const ROTULO_META = "Meta";

const TIPOS: readonly TipoRegistro[] = ["BUENA_PRACTICA", "OPORTUNIDAD_MEJORA"];

const nombreDe = (codigo: CodigoCategoria, catalogo: readonly Categoria[]) => catalogo.find((c) => c.codigo === codigo)?.nombre ?? codigo;

/** Solo los PI con calificados en el curso llevan bloque (BR-MEJORA-04). */
const conCalificados = (curso: R18DelCurso) => curso.indicadores.filter((i) => i.calificados > 0);

// --- Piezas de lectura ---------------------------------------------------------------------------------------------------------------

/** El panel de un PI en una `tarjeta`. Con pestañas va como tabpanel, montado con `hidden` cuando no es el elegido. */
function PanelDelPi({ base, pi, conPestañas, elegido, children }: { base: string; pi: string; conPestañas: boolean; elegido: string | undefined; children: ReactNode }) {
  return (
    <div
      data-pi={pi}
      id={conPestañas ? idDePanel(base, pi) : undefined}
      role={conPestañas ? "tabpanel" : undefined}
      aria-labelledby={conPestañas ? idDeCodigo(base, pi) : undefined}
      hidden={conPestañas && pi !== elegido}
      tabIndex={conPestañas ? 0 : undefined}
      className={`my-3 ${tarjeta} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco`}
    >
      {children}
    </div>
  );
}

/** El título del PI con su tipo y las cifras del curso: el logro y la meta, tal como llegan de la ruta 29. */
function InicioDelPi({ indicador }: { indicador: IndicadorDelCursoR18 }) {
  return (
    <>
      <h3 className="font-titulo text-base font-semibold text-tinta">{`${indicador.pi} · ${ROTULOS[indicador.tipo].tipo}`}</h3>
      <dl className="my-3 grid grid-cols-2 gap-2 border-y border-linea py-2 text-sm text-tinta">
        <div>
          <dt className="text-tinta-suave">{ROTULO_LOGRO}</dt>
          <dd className="font-medium">{porcentaje(indicador.logro_pct)}</dd>
        </div>
        <div>
          <dt className="text-tinta-suave">{ROTULO_META}</dt>
          <dd className="font-medium">{porcentaje(indicador.meta_pct)}</dd>
        </div>
      </dl>
    </>
  );
}

/** Las categorías de un campo como una lista de insignias con el nombre escrito. Una lista vacía dice «Sin clasificar». */
function InsigniasDeUnCampo({ rotulo, codigos, catalogo }: { rotulo: string; codigos: readonly CodigoCategoria[]; catalogo: readonly Categoria[] }) {
  return (
    <ul aria-label={rotulo} className="mt-1 flex flex-wrap gap-2">
      {codigos.length === 0 ? (
        <li>
          <Insignia sinClasificar>{SIN_CLASIFICAR}</Insignia>
        </li>
      ) : (
        codigos.map((c) => (
          <li key={c}>
            <Insignia>{nombreDe(c, catalogo)}</Insignia>
          </li>
        ))
      )}
    </ul>
  );
}

/** Una declaración con las dos listas vacías: la de antes de V1_17 o la hecha con la exigencia apagada (BR-R18-12). */
const sinClasificar = (s: DeclaradoPorSeccionR18) => s.categorias_causa.length === 0 && s.categorias_accion.length === 0;

/**
 * Lo que declaró una sección en un PI: la causa y la acción con sus insignias de categoría debajo, o una sola «Sin clasificar» si las
 * dos listas vienen vacías. Sin el catálogo (un Back anterior) los textos se leen solos, sin insignias.
 */
function Declarado({ s, rotulos, catalogo }: { s: DeclaradoPorSeccionR18; rotulos: { causa: string; accion: string }; catalogo: readonly Categoria[] }) {
  const clasifica = catalogo.length > 0;
  const unaSola = clasifica && sinClasificar(s);
  return (
    <>
      <dl className="mt-2 space-y-2 text-sm text-tinta">
        <div>
          <dt className="font-medium text-tinta-suave">{rotulos.causa}</dt>
          <dd>
            <p className="whitespace-pre-line">{s.causa}</p>
            {clasifica && !unaSola && (
              <InsigniasDeUnCampo rotulo={`Categorías de la causa de la sección ${s.numero}`} codigos={s.categorias_causa} catalogo={catalogo} />
            )}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-tinta-suave">{rotulos.accion}</dt>
          <dd>
            <p className="whitespace-pre-line">{s.accion}</p>
            {clasifica && !unaSola && (
              <InsigniasDeUnCampo rotulo={`Categorías de la acción de la sección ${s.numero}`} codigos={s.categorias_accion} catalogo={catalogo} />
            )}
          </dd>
        </div>
      </dl>
      {unaSola && (
        <div role="group" aria-label={`Categorías declaradas de la sección ${s.numero}`} className="mt-2">
          <Insignia sinClasificar>{SIN_CLASIFICAR}</Insignia>
        </div>
      )}
    </>
  );
}

/** La ayuda: una entrada por sección con calificados en el PI, en el orden de la ruta 29, a la vista y no en un disclosure. */
function Ayuda({ indicador, catalogo }: { indicador: IndicadorDelCursoR18; catalogo: readonly Categoria[] }) {
  if (indicador.secciones.length === 0) return null;
  return (
    <div className="mt-3">
      <h4 className="text-sm font-semibold text-tinta">{TITULO_AYUDA}</h4>
      <ul aria-label={`${TITULO_AYUDA} del PI ${indicador.pi}`} className="mt-1 divide-y divide-linea">
        {indicador.secciones.map((s) => (
          <li key={s.numero} data-seccion={s.numero} className="py-3">
            <p className="text-sm font-medium text-tinta">
              <span className="font-semibold">Sección {s.numero}</span>
              {` · ${porcentaje(s.logro_pct)} · ${ROTULOS[s.tipo].tipo}`}
            </p>
            <Declarado s={s} rotulos={{ causa: "Causa", accion: "Acción" }} catalogo={catalogo} />
          </li>
        ))}
      </ul>
    </div>
  );
}

type CampoContado = "causa" | "accion";
interface FilaDelConteo {
  clave: string;
  nombre: string;
  cifras: Record<TipoRegistro, number>;
}

/**
 * BR-R18-12. Cuántas declaraciones cuentan en cada categoría de un campo, por el tipo que declaró cada sección. Un texto cuenta una
 * vez en cada categoría que marca, y una declaración con las dos listas vacías cuenta en «Sin clasificar» de su tipo y campo. Se
 * cuenta de lo que declaró cada sección, que es lo que la ayuda muestra a su lado, porque el contrato no fija la clave de las sin
 * clasificar en `conteos`.
 */
function contarPorCategoria(secciones: readonly DeclaradoPorSeccionR18[], campo: CampoContado, catalogo: readonly Categoria[]): FilaDelConteo[] {
  const filas: FilaDelConteo[] = [
    ...catalogo.map((c) => ({ clave: c.codigo, nombre: c.nombre, cifras: { BUENA_PRACTICA: 0, OPORTUNIDAD_MEJORA: 0 } })),
    { clave: "", nombre: SIN_CLASIFICAR, cifras: { BUENA_PRACTICA: 0, OPORTUNIDAD_MEJORA: 0 } },
  ];
  for (const s of secciones) {
    const marcadas = campo === "causa" ? s.categorias_causa : s.categorias_accion;
    const claves = sinClasificar(s) ? [""] : marcadas;
    for (const clave of claves) {
      const fila = filas.find((f) => f.clave === clave);
      if (fila) fila.cifras[s.tipo] += 1;
    }
  }
  return filas;
}

/** El conteo de las causas o de las acciones: una fila por categoría y una «Sin clasificar», en una región desplazable con nombre. */
function Conteo({ indicador, campo, catalogo }: { indicador: IndicadorDelCursoR18; campo: CampoContado; catalogo: readonly Categoria[] }) {
  const nombre = `Conteo de ${campo === "causa" ? "causas" : "acciones"}`;
  const filas = contarPorCategoria(indicador.secciones, campo, catalogo);
  return (
    <div
      role="region"
      aria-label={`${nombre} del PI ${indicador.pi}`}
      tabIndex={0} // NOSONAR: región desplazable con role y nombre; WebKit no enfoca un desplazable sin tabIndex (US-82).
      className="mt-3 overflow-x-auto rounded-tarjeta border border-linea bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
    >
      <table className="w-full border-collapse text-left text-sm">
        <caption className="px-3 py-2 text-left font-semibold text-tinta">{nombre}</caption>
        <thead className="bg-pendiente-fondo text-tinta">
          <tr className="border-b border-borde-campo">
            <th scope="col" className="px-3 py-2 font-semibold">
              Categoría
            </th>
            {TIPOS.map((t) => (
              <th key={t} scope="col" className="px-3 py-2 text-right font-semibold">
                {ROTULOS[t].tipo}
              </th>
            ))}
            <th scope="col" className="px-3 py-2 text-right font-semibold">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.clave} className="border-b border-linea last:border-b-0">
              <th scope="row" className="px-3 py-2 font-medium">
                {f.nombre}
              </th>
              {TIPOS.map((t) => (
                <td key={t} className="px-3 py-2 text-right">
                  {f.cifras[t]}
                </td>
              ))}
              <td className="px-3 py-2 text-right font-medium">{f.cifras.BUENA_PRACTICA + f.cifras.OPORTUNIDAD_MEJORA}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Los conteos existen solo con el catálogo de categorías, que el Front tolera ausente. */
function Conteos({ indicador, catalogo }: { indicador: IndicadorDelCursoR18; catalogo: readonly Categoria[] }) {
  if (catalogo.length === 0 || indicador.secciones.length === 0) return null;
  return (
    <>
      <Conteo indicador={indicador} campo="causa" catalogo={catalogo} />
      <Conteo indicador={indicador} campo="accion" catalogo={catalogo} />
    </>
  );
}

/** El PI de un curso de una sección: lo que declaró el profesor, en lectura, sin la ayuda por sección ni los conteos que lo repetirían. */
function LecturaDelPi({ indicador, catalogo }: { indicador: IndicadorDelCursoR18; catalogo: readonly Categoria[] }) {
  const declarado = indicador.secciones[0];
  return (
    <>
      <InicioDelPi indicador={indicador} />
      {declarado && <Declarado s={declarado} rotulos={ROTULOS[declarado.tipo]} catalogo={catalogo} />}
    </>
  );
}

// --- El análisis ---------------------------------------------------------------------------------------------------------------------

export function AnalisisDelCursoPorIndicador(props: PropsAnalisisDelCursoPorIndicador) {
  const { curso } = props;
  if (conCalificados(curso).length === 0) return null;
  return curso.puede_editar && !curso.una_seccion ? <Edicion {...props} /> : <Lectura curso={curso} />;
}

/** Un curso de una sección, o una cuenta sin permiso de escritura: pestañas por PI y lectura, sin campos ni botones. */
function Lectura({ curso }: { curso: R18DelCurso }) {
  const base = useId();
  const indicadores = conCalificados(curso);
  const [piElegido, setPiElegido] = useState(indicadores[0]?.pi);
  const catalogo = curso.categorias ?? [];
  const pestañas = indicadores.length > 1;
  return (
    <section aria-labelledby={`${base}-titulo`} className="my-5">
      <h2 id={`${base}-titulo`} className="mb-2 font-titulo text-seccion font-semibold text-tinta">
        {TITULO}
      </h2>
      {!curso.una_seccion && !curso.puede_editar && <Mensaje tipo="aviso">{MSG_SIN_PERMISO}</Mensaje>}
      {pestañas && <Pestanas base={base} pestanas={indicadores.map(({ pi }) => ({ pi }))} elegida={piElegido} alElegir={setPiElegido} />}
      {indicadores.map((i) => (
        <PanelDelPi key={i.pi} base={base} pi={i.pi} conPestañas={pestañas} elegido={piElegido}>
          {curso.una_seccion ? (
            <LecturaDelPi indicador={i} catalogo={catalogo} />
          ) : (
            <>
              <InicioDelPi indicador={i} />
              <Ayuda indicador={i} catalogo={catalogo} />
              <Conteos indicador={i} catalogo={catalogo} />
            </>
          )}
        </PanelDelPi>
      ))}
    </section>
  );
}

/** La causa y la acción de cada PI del curso, con sus dos listas de categorías si el Back las clasifica (K2 y K4). */
type Textos = Record<string, { causa: string; accion: string } & Clasificacion>;
type CampoDeCategorias = "categorias_causa" | "categorias_accion";

/** Con el catálogo de la ruta 29 cada PI lleva sus dos listas, en el orden del catálogo y vacías si el borrador no las trae. */
function textosDelBorrador(indicadores: readonly IndicadorDelCursoR18[], borrador: BorradorR18 | null, catalogo: readonly Categoria[]): Textos {
  const textos: Textos = {};
  for (const i of indicadores) {
    const r = borrador?.indicadores.find((x) => x.pi === i.pi);
    textos[i.pi] = { causa: r?.causa ?? "", accion: r?.accion ?? "" };
    if (catalogo.length > 0) {
      textos[i.pi].categorias_causa = enOrdenDelCatalogo(r?.categorias_causa ?? [], catalogo);
      textos[i.pi].categorias_accion = enOrdenDelCatalogo(r?.categorias_accion ?? [], catalogo);
    }
  }
  return textos;
}

const normalizado = (t: string | null) => (t ?? "").normalize("NFC").replace(/\r\n/g, "\n");

const mismasCategorias = (a: readonly CodigoCategoria[] | undefined, b: readonly CodigoCategoria[] | undefined) =>
  (a ?? []).join(",") === (b ?? []).join(",");

/**
 * Verdadero si el borrador que trae la ruta 29 ya difiere de la declaración vigente: el curso tiene cambios sin declarar. Las listas
 * de categorías cuentan solo si la declaración las trae, porque un Back anterior no las manda.
 */
function conCambiosSinDeclarar(borrador: BorradorR18 | null, declaracion: DeclaracionR18 | null): boolean {
  if (borrador === null || declaracion === null) return false;
  return borrador.indicadores.some((r) => {
    const d = declaracion.indicadores.find((x) => x.pi === r.pi);
    if (d === undefined) {
      return normalizado(r.causa) !== "" || normalizado(r.accion) !== "" || (r.categorias_causa ?? []).length > 0 || (r.categorias_accion ?? []).length > 0;
    }
    const categorias =
      d.categorias_causa !== undefined &&
      (!mismasCategorias(r.categorias_causa, d.categorias_causa) || !mismasCategorias(r.categorias_accion, d.categorias_accion));
    return normalizado(r.causa) !== normalizado(d.causa) || normalizado(r.accion) !== normalizado(d.accion) || categorias;
  });
}

function Edicion({ periodo, asignatura, curso, alDeclarar, sesion, alCambiarPendiente, descartaAlSalir }: PropsAnalisisDelCursoPorIndicador) {
  const base = useId();
  const indicadores = conCalificados(curso);
  const catalogo = curso.categorias ?? [];
  // Como P4 (spec 017, FR-045), la clave `categorias` de la ruta 29 decide si P12 clasifica, y sin ella queda como antes de la enmienda.
  const clasifica = catalogo.length > 0;
  const tope = curso.tope_por_campo ?? TOPE_DE_CARACTERES;
  const [piElegido, setPiElegido] = useState(indicadores[0]?.pi);
  const pestañas = indicadores.length > 1;
  const [declarando, setDeclarando] = useState(false);
  const [sinDeclarar, setSinDeclarar] = useState(() => conCambiosSinDeclarar(curso.borrador, curso.declaracion));
  const [errorDeclaracion, setErrorDeclaracion] = useState<string | null>(null);
  const botonDeDeclarar = useRef<HTMLButtonElement>(null);
  // Lo que declarando valía en el efecto anterior: el foco vuelve solo cuando pasa de true a false, sin importar qué otro efecto corra antes.
  const estabaDeclarando = useRef(false);

  // El guardado con versión vive en analisis/useGuardadoConVersion.ts, que P4 comparte. El primer guardado lleva la versión 0.
  const { textos, versionGuardada, guardado, fallo, cambiar, salir, guardarPendiente, conservarPantalla, usarGuardado, asegurarGuardado, marcarConflicto } =
    useGuardadoConVersion<Textos, CuerpoBorradorR18, BorradorR18>({
      textosIniciales: () => textosDelBorrador(indicadores, curso.borrador, catalogo),
      versionInicial: curso.borrador?.version ?? 0,
      armar: (t, version) => ({
        version,
        indicadores: indicadores.map((i) => ({
          pi: i.pi,
          tipo: i.tipo,
          causa: t[i.pi].causa === "" ? null : t[i.pi].causa,
          accion: t[i.pi].accion === "" ? null : t[i.pi].accion,
          // Con un Back anterior ni siquiera viajan vacías, porque su ruta 30 rechaza las claves que no conoce.
          ...(clasifica ? { categorias_causa: t[i.pi].categorias_causa ?? [], categorias_accion: t[i.pi].categorias_accion ?? [] } : {}),
        })),
      }),
      claveDe: (cuerpo) => JSON.stringify(cuerpo.indicadores),
      enviar: (cuerpo, opciones) => guardarBorradorR18(periodo, asignatura, cuerpo, opciones),
      excede: (t) => Object.values(t).some((x) => contarCaracteres(x.causa) > tope || contarCaracteres(x.accion) > tope),
      tope,
      // Cada campo dice su tope bajo su contador, como en P4 desde la spec 021.
      avisarTope: false,
      borradorDelConflicto: borradorDelConflictoR18,
      alGuardar: () => setSinDeclarar(true),
      sesion,
      alCambiarPendiente,
      descartaAlSalir,
    });

  function escribir(pi: string, que: "causa" | "accion", valor: string) {
    cambiar((actuales) => ({ ...actuales, [pi]: { ...actuales[pi], [que]: valor } }));
  }

  function marcar(pi: string, campo: CampoDeCategorias, codigo: CodigoCategoria, marcada: boolean) {
    cambiar((actuales) => {
      const previas = actuales[pi][campo] ?? [];
      const nuevas = enOrdenDelCatalogo(marcada ? [...previas, codigo] : previas.filter((c) => c !== codigo), catalogo);
      return { ...actuales, [pi]: { ...actuales[pi], [campo]: nuevas } };
    });
  }

  function elegirPi(pi: string) {
    if (pi === piElegido) return;
    setPiElegido(pi);
    guardarPendiente();
  }

  async function guardarDeclaracion() {
    setErrorDeclaracion(null);
    setDeclarando(true);
    try {
      // Antes de declarar sale el guardado pendiente, y la declaración lleva la versión que quedó guardada.
      const version = await asegurarGuardado();
      if (version === null) return;
      const declaracion = await declararR18(periodo, asignatura, version);
      // Un cambio guardado mientras respondía la ruta 31 ya quedó en una versión posterior a la declarada: el aviso sigue.
      setSinDeclarar(versionGuardada() !== version);
      alDeclarar(declaracion);
    } catch (e) {
      const vigente = borradorDelConflictoR18(e);
      if (e instanceof ErrorApi && e.status === 409 && vigente !== null) marcarConflicto(e.detail, vigente);
      else setErrorDeclaracion(e instanceof ErrorApi ? e.detail : MSG_SIN_RESPUESTA);
    } finally {
      setDeclarando(false);
    }
  }

  // El botón deshabilitado pierde el foco en el navegador. Al terminar la petición vuelve a él si nadie lo llevó a otro lugar.
  useEffect(() => {
    const terminoDeDeclarar = estabaDeclarando.current && !declarando;
    estabaDeclarando.current = declarando;
    if (!terminoDeDeclarar) return;
    if (document.activeElement === document.body || document.activeElement === null) botonDeDeclarar.current?.focus();
  }, [declarando]);

  const estados = new Map(indicadores.map((i) => [i.pi, estadoDelPi(i.tipo, textos[i.pi], tope, clasifica)]));
  const completo = indicadores.every((i) => estados.get(i.pi) === "Completo");
  const faltan = indicadores.flatMap((i) => [
    ...(textos[i.pi].causa.trim() === "" ? [`la causa de ${i.pi}`] : []),
    ...(textos[i.pi].accion.trim() === "" ? [`la acción de ${i.pi}`] : []),
  ]);
  // Spec 017, FR-046, con la misma regla de P4: declarar exige al menos una categoría en la causa y en la acción de cada PI.
  const porClasificar = clasifica
    ? indicadores.flatMap((i) => [
        ...((textos[i.pi].categorias_causa ?? []).length === 0 ? [`la causa de ${i.pi}`] : []),
        ...((textos[i.pi].categorias_accion ?? []).length === 0 ? [`la acción de ${i.pi}`] : []),
      ])
    : [];
  const hayQueDecir = faltan.length > 0 || porClasificar.length > 0;
  const idFalta = `${base}-falta`;

  return (
    <section aria-labelledby={`${base}-titulo`} className="my-5">
      <h2 id={`${base}-titulo`} className="mb-2 font-titulo text-seccion font-semibold text-tinta">
        {TITULO}
      </h2>
      {curso.desactualizada && <Mensaje tipo="aviso">{MSG_DESACTUALIZADO}</Mensaje>}
      <p className="my-2 max-w-prose text-sm font-semibold text-tinta">{NOTA_DATOS}</p>
      {/* Con el alto de una línea reservado, «Guardando…» no empuja los controles de abajo entre el mousedown y el mouseup del clic que sacó el foco del campo. */}
      <div aria-live="polite" className="min-h-5 text-sm text-tinta-suave">
        {guardado.tipo === "guardando" && <p>{MSG_GUARDANDO}</p>}
        {guardado.tipo === "guardado" && <p>Borrador guardado a las {guardado.hora}</p>}
      </div>
      {fallo?.tipo === "error" && <Mensaje tipo="error">{MSG_NO_GUARDO}</Mensaje>}
      {fallo?.tipo === "rechazo" && <Mensaje tipo="error">{fallo.detalle}</Mensaje>}
      {guardado.tipo === "conflicto" && (
        <Mensaje tipo="aviso">
          <p>{guardado.detalle}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={botonSecundario} onClick={() => conservarPantalla(guardado.borrador.version)}>
              Conservar el texto de esta pantalla
            </button>
            <button
              type="button"
              className={botonSecundario}
              onClick={() => usarGuardado(guardado.borrador.version, textosDelBorrador(indicadores, guardado.borrador, catalogo))}
            >
              Usar el texto guardado
            </button>
          </div>
        </Mensaje>
      )}
      {curso.declaracion !== null && sinDeclarar && !declarando && <Mensaje tipo="aviso">{MSG_SIN_DECLARAR_R18}</Mensaje>}
      {pestañas && (
        <Pestanas
          base={base}
          pestanas={indicadores.map(({ pi }) => ({ pi, estado: estados.get(pi) }))}
          elegida={piElegido}
          alElegir={elegirPi}
        />
      )}
      {indicadores.map((i) => (
        <PanelDelPi key={i.pi} base={base} pi={i.pi} conPestañas={pestañas} elegido={piElegido}>
          <InicioDelPi indicador={i} />
          <CategoriasDeclaradas registro={curso.declaracion?.indicadores.find((r) => r.pi === i.pi)} catalogo={clasifica ? catalogo : undefined} />
          <Ayuda indicador={i} catalogo={catalogo} />
          <Conteos indicador={i} catalogo={catalogo} />
          <Campo
            id={`${base}-${i.pi}-causa`}
            rotulo={ROTULOS[i.tipo].causa}
            valor={textos[i.pi].causa}
            alCambiar={(v) => escribir(i.pi, "causa", v)}
            alSalir={salir}
            tope={tope}
          />
          {clasifica && (
            <GrupoDeCategorias
              id={`${base}-${i.pi}-categorias-causa`}
              leyenda={`Categorías de la causa de ${i.pi}`}
              catalogo={catalogo}
              marcadas={textos[i.pi].categorias_causa ?? []}
              alCambiar={(c, m) => marcar(i.pi, "categorias_causa", c, m)}
              alSalir={salir}
            />
          )}
          <Campo
            id={`${base}-${i.pi}-accion`}
            rotulo={ROTULOS[i.tipo].accion}
            valor={textos[i.pi].accion}
            alCambiar={(v) => escribir(i.pi, "accion", v)}
            alSalir={salir}
            tope={tope}
          />
          {clasifica && (
            <GrupoDeCategorias
              id={`${base}-${i.pi}-categorias-accion`}
              leyenda={`Categorías de la acción de ${i.pi}`}
              catalogo={catalogo}
              marcadas={textos[i.pi].categorias_accion ?? []}
              alCambiar={(c, m) => marcar(i.pi, "categorias_accion", c, m)}
              alSalir={salir}
            />
          )}
        </PanelDelPi>
      ))}
      {errorDeclaracion && <Mensaje tipo="error">{errorDeclaracion}</Mensaje>}
      {/* Región de estado desde el primer dibujo, vacía cuando nada falta, sin el color del error: nadie se equivocó todavía. */}
      <div id={idFalta} role="status" data-componente="lo-que-falta" className="my-2 max-w-prose text-sm text-tinta">
        {faltan.length > 0 && textoDeLoQueFaltaEscribir(faltan)}
        {faltan.length > 0 && porClasificar.length > 0 && " "}
        {porClasificar.length > 0 && textoDeLoQueFalta(porClasificar)}
      </div>
      <button
        ref={botonDeDeclarar}
        type="button"
        className={boton}
        disabled={!completo || declarando}
        aria-describedby={hayQueDecir ? idFalta : undefined}
        onClick={() => void guardarDeclaracion()}
      >
        Guardar declaración
      </button>
    </section>
  );
}
