import { useId, useState } from "react";
import { Mensaje } from "./Mensaje";
import { boton, botonSecundario, tarjeta } from "./estilos";
import { Campo } from "./analisis/Campo";
import { Insignia } from "./analisis/Insignia";
import { idDePanel, Pestanas } from "./analisis/Pestanas";
import { useGuardadoConVersion } from "./analisis/useGuardadoConVersion";
import { declarar, ErrorApi, guardarBorrador } from "../servicios/api";
import { alumnosSinEvidencia, fraseDeAlumnos } from "../servicios/meta";
import { horaDeLima } from "../servicios/formato";
import {
  ayudaDelTope,
  cifrasDeLaFila,
  contarCaracteres,
  enOrdenDelCatalogo,
  estadoDelPi,
  MSG_GUARDANDO,
  MSG_NO_GUARDO,
  MSG_SIN_CLASIFICACION,
  MSG_SIN_DECLARAR,
  NOTA_DATOS,
  NOTA_RECUADROS,
  ROTULOS,
  ROTULOS_DE_CIFRAS,
  SIN_CLASIFICAR,
  SIN_DECLARAR_COORDINADOR,
  textoDeLoQueFalta,
  TOPE_DE_CARACTERES,
  topeDe,
} from "../servicios/mejora";
import type {
  Borrador,
  Categoria,
  Clasificacion,
  CodigoCategoria,
  CuerpoBorrador,
  Declaracion,
  IndicadorDeCarga,
  IndicadoresCarga,
  Mejora,
  RegistroDeclarado,
} from "../servicios/tipos";

/**
 * La causa y la acción que el profesor escribe en cada PI que lleva registro, por código de PI, y con la ruta 14 de la
 * spec 017 también sus categorías. Las listas son opcionales porque un Back anterior no las manda (contrato, sección 20).
 */
export type Textos = Record<string, { causa: string; accion: string } & Clasificacion>;

type CampoDeCategorias = "categorias_causa" | "categorias_accion";

const MSG_SIN_RESPUESTA = "El servicio no respondió. Intente de nuevo.";

interface Props {
  cargaId: number;
  datos: IndicadoresCarga;
  mejora: Mejora;
  /** Sube cada vez que App vuelve a tener sesión, para reintentar el guardado que recibió un 401 (AD-22). */
  sesion?: number;
  /** US-54. Texto que P4 de la carga reemplazada trae con «Llevar el texto a la carga N», solo en memoria. */
  textosTraidos?: Textos;
  /** Avisa a App si hay texto sin guardar, para que un 401 deje P4 oculta bajo el ingreso en vez de desmontarla. */
  alCambiarPendiente?: (pendiente: boolean) => void;
  /** Al desmontarse con texto sin guardar, P4 lo envía salvo que esto responda que la salida lo descarta («Salir», otro usuario). */
  descartaAlSalir?: () => boolean;
  alDeclarar: (declaracion: Declaracion) => void;
  alVerCarga?: (cargaId: number, textos: Textos) => void;
}

const conRegistro = (datos: IndicadoresCarga) => datos.indicadores.filter((i) => i.tipo_registro !== null);

/** Los textos de partida, del texto traído, del borrador o de la declaración, en ese orden, y vacíos si no hay ninguno. */
function textosIniciales(datos: IndicadoresCarga, mejora: Mejora, traidos?: Textos): Textos {
  const textos: Textos = {};
  for (const i of conRegistro(datos)) {
    const deBorrador = mejora.borrador?.indicadores.find((r) => r.pi === i.pi);
    const deDeclaracion = mejora.declaracion?.indicadores.find((r) => r.pi === i.pi);
    const fuente = traidos?.[i.pi] ?? (mejora.borrador ? deBorrador : deDeclaracion);
    textos[i.pi] = { causa: fuente?.causa ?? "", accion: fuente?.accion ?? "" };
    // Spec 017. Con el catálogo, cada PI lleva sus dos listas, vacías si la fuente no las trae. Sin él, el texto queda como antes.
    if (hayCatalogo(mejora)) {
      textos[i.pi].categorias_causa = enOrdenDelCatalogo(fuente?.categorias_causa ?? [], mejora.categorias!);
      textos[i.pi].categorias_accion = enOrdenDelCatalogo(fuente?.categorias_accion ?? [], mejora.categorias!);
    }
  }
  return textos;
}

/** Spec 017, FR-045. La clave `categorias` de la ruta 14 decide si P4 clasifica, y sin ella queda como en la spec 016. */
const hayCatalogo = (mejora: Mejora) => (mejora.categorias?.length ?? 0) > 0;

function textosDelBorrador(datos: IndicadoresCarga, borrador: Borrador, categorias?: Categoria[]): Textos {
  return textosIniciales(datos, { declaracion: null, borrador, borrador_pendiente: false, heredado_de: null, puede_editar: true, categorias });
}

const excede = (textos: Textos, tope: number) =>
  Object.values(textos).some((t) => contarCaracteres(t.causa) > tope || contarCaracteres(t.accion) > tope);

function InicioDelPi({ indicador, tipo, propuesta, provisional }: {
  indicador: IndicadorDeCarga;
  tipo: string | null;
  propuesta: boolean;
  provisional: boolean;
}) {
  const cifras = cifrasDeLaFila(indicador);
  const valores = [...cifras.niveles, cifras.alumnos, cifras.estado];
  const descripcion = indicador.descripcion_pi?.trim();
  const medido = indicador.semaforo !== "SIN_DATO";
  const faltaron = medido ? fraseDeAlumnos(indicador) : null;
  const sinEvidencia = medido ? alumnosSinEvidencia(indicador.sin_evidencia) : null;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-titulo text-base font-semibold text-tinta">{tipo ? `${indicador.pi} · ${tipo}` : indicador.pi}</h3>
        {propuesta && (
          <span className="rounded-sm border border-borde-campo bg-pendiente-fondo px-2 py-0.5 text-xs font-medium text-tinta">Propuesta</span>
        )}
      </div>
      {descripcion && <p className="mt-1 wrap-anywhere text-sm text-tinta">{descripcion}</p>}
      <p className="mt-1 text-sm text-tinta-suave">{indicador.hallazgo}</p>
      <div className="my-3 border-y border-linea py-2 text-sm text-tinta">
        {provisional && <p className="mb-2 text-tinta-suave">Resultados provisionales.</p>}
        <dl className="grid grid-cols-4 gap-2">
          {[...ROTULOS_DE_CIFRAS, "Estado"].map((rotulo, k) => (
            <div key={rotulo} className={k >= 4 ? "col-span-4" : undefined}>
              <dt className="text-tinta-suave">{rotulo}</dt>
              <dd className="font-medium">{valores[k]}</dd>
            </div>
          ))}
        </dl>
        {faltaron && <p className="mt-2 font-medium">{faltaron}</p>}
        {sinEvidencia && <p className="mt-1 text-tinta-suave">{sinEvidencia}</p>}
      </div>
    </>
  );
}

/** Spec 017, US-149. Una declaración sin ninguna categoría, que es la de antes de V1_17 o la hecha con la exigencia apagada. */
const estaSinClasificar = (r: RegistroDeclarado) =>
  r.categorias_causa !== undefined && r.categorias_causa.length === 0 && (r.categorias_accion ?? []).length === 0;

function FilaDeInsignias({ rotulo, codigos, catalogo }: { rotulo: string; codigos: CodigoCategoria[]; catalogo: Categoria[] }) {
  return (
    <>
      <dt className="font-medium text-tinta-suave">{rotulo}</dt>
      <dd>
        <ul className="flex flex-wrap gap-2">
          {codigos.length === 0 ? (
            <li>
              <Insignia sinClasificar>{SIN_CLASIFICAR}</Insignia>
            </li>
          ) : (
            codigos.map((c) => (
              <li key={c}>
                <Insignia>{catalogo.find((k) => k.codigo === c)?.nombre ?? c}</Insignia>
              </li>
            ))
          )}
        </ul>
      </dd>
    </>
  );
}

/**
 * Spec 017, US-149. Las categorías de lo declarado, para el profesor y para la coordinación. Sin la clave de las listas en
 * la declaración (un Back anterior) no existe, y con las dos listas vacías dice «Sin clasificar» una vez por PI.
 */
function CategoriasDeclaradas({ registro, catalogo }: { registro: RegistroDeclarado | undefined; catalogo: Categoria[] | undefined }) {
  if (!registro || !catalogo || registro.categorias_causa === undefined) return null;
  return (
    <div role="group" aria-label={`Categorías declaradas de ${registro.pi}`} className="mt-2 text-sm text-tinta">
      {estaSinClasificar(registro) ? (
        <Insignia sinClasificar>{SIN_CLASIFICAR}</Insignia>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1">
          <FilaDeInsignias rotulo="Causa" codigos={registro.categorias_causa} catalogo={catalogo} />
          <FilaDeInsignias rotulo="Acción" codigos={registro.categorias_accion ?? []} catalogo={catalogo} />
        </dl>
      )}
    </div>
  );
}

/**
 * Spec 017, US-148. Las cuatro categorías de un campo como un fieldset con su legend y una casilla por categoría, que deja
 * visible solo su nombre. Debajo de la leyenda va un disclosure nativo cerrado, con la ayuda de la ruta 14 en una description
 * list en el orden del catálogo, y cada casilla la enlaza con aria-describedby hacia su dd, que la descripción accesible
 * incluye aunque el disclosure esté cerrado. El orden del foco es leyenda, resumen y cuatro casillas. El guardado sale al
 * sacar el foco del grupo y no entre una casilla y otra.
 */
function GrupoDeCategorias({
  id,
  leyenda,
  catalogo,
  marcadas,
  alCambiar,
  alSalir,
}: {
  id: string;
  leyenda: string;
  catalogo: Categoria[];
  marcadas: CodigoCategoria[];
  alCambiar: (codigo: CodigoCategoria, marcada: boolean) => void;
  alSalir: () => void;
}) {
  return (
    <fieldset
      className="mt-3 min-w-0"
      onBlur={(e) => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) alSalir();
      }}
    >
      <legend className="text-sm font-medium text-tinta">{leyenda}</legend>
      <details className="group">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-medium text-institucional underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco">
          <span aria-hidden="true" className="w-3 text-center group-open:hidden">
            +
          </span>
          <span aria-hidden="true" className="hidden w-3 text-center group-open:inline">
            −
          </span>
          Ver qué cubre cada categoría
        </summary>
        <dl className="grid gap-y-3 pb-2 pt-1 text-sm sm:grid-cols-2 sm:gap-x-6">
          {catalogo.map((c) => (
            <div key={c.codigo}>
              <dt className="font-medium text-tinta">{c.nombre}</dt>
              <dd id={`${id}-${c.codigo}-ayuda`} className="text-tinta-suave">
                {c.ayuda}
              </dd>
            </div>
          ))}
        </dl>
      </details>
      <div className="grid gap-x-6 sm:grid-cols-2">
        {catalogo.map((c) => (
          <label key={c.codigo} className="flex min-h-11 items-center gap-2 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-institucional focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco"
              checked={marcadas.includes(c.codigo)}
              aria-describedby={`${id}-${c.codigo}-ayuda`}
              onChange={(e) => alCambiar(c.codigo, e.target.checked)}
            />
            {c.nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** El bloque de un PI sin campos, con lo declarado si lo hay, para el coordinador (US-47, escenario del coordinador). */
function BloqueDeLectura({
  indicador,
  declaracion,
  catalogo,
  provisional,
}: {
  indicador: IndicadorDeCarga;
  declaracion: Declaracion;
  provisional: boolean;
  catalogo: Categoria[] | undefined;
}) {
  const registro = declaracion.indicadores.find((r) => r.pi === indicador.pi);
  const rotulos = registro ? ROTULOS[registro.tipo] : null;
  return (
    <div data-pi={indicador.pi} className={`my-3 ${tarjeta}`}>
      <InicioDelPi indicador={indicador} tipo={rotulos?.tipo ?? null} propuesta={registro !== undefined} provisional={provisional} />
      <CategoriasDeclaradas registro={registro} catalogo={catalogo} />
      {registro && rotulos && (
        <dl className="mt-3 space-y-2 text-sm text-tinta [&>dt]:font-medium [&>dt]:text-tinta-suave">
          <dt>{rotulos.causa}</dt>
          <dd className="whitespace-pre-line">{registro.causa}</dd>
          <dt>{rotulos.accion}</dt>
          <dd className="whitespace-pre-line">{registro.accion}</dd>
        </dl>
      )}
    </div>
  );
}

/**
 * Spec 005, US-47, US-48, US-53 y US-54. «Análisis por indicador» de P4, con un bloque por PI en el orden de la ruta 13.
 * El borrador se guarda solo en la base, con un PUT a la vez y una sola versión por carga, y nunca en el almacenamiento del
 * navegador. El tipo de cada registro es el tipo_registro de la ruta 13, que P4 copia sin calcularlo.
 */
export function AnalisisPorIndicador(props: Props) {
  const { datos, mejora } = props;
  if (!mejora.puede_editar) {
    return (
      <section aria-labelledby="titulo-analisis" className="my-5">
        <h2 id="titulo-analisis" className="mb-2 font-titulo text-seccion font-semibold text-tinta">
          Análisis por indicador
        </h2>
        {mejora.declaracion === null ? (
          <p className="text-sm text-tinta-suave">{SIN_DECLARAR_COORDINADOR}</p>
        ) : (
          <>
            <p className="text-sm text-tinta-suave">Declarado el {horaDeLima(mejora.declaracion.declarada_en)}</p>
            {datos.indicadores.map((i) => (
              <BloqueDeLectura key={i.pi} indicador={i} declaracion={mejora.declaracion!} catalogo={mejora.categorias} provisional={datos.provisional} />
            ))}
          </>
        )}
      </section>
    );
  }
  return <Edicion {...props} />;
}

function Edicion({ cargaId, datos, mejora, sesion, textosTraidos, alCambiarPendiente, descartaAlSalir, alDeclarar, alVerCarga }: Props) {
  const base = useId();
  const [piElegido, setPiElegido] = useState(datos.indicadores[0]?.pi);
  const pestañas = datos.indicadores.length > 1;
  const [declaracion, setDeclaracion] = useState<Declaracion | null>(mejora.declaracion);
  const [declarando, setDeclarando] = useState(false);
  // El borrador corregido después de declarar: el Back lo marca con borrador_pendiente y un guardado de esta sesión lo enciende.
  const [sinDeclarar, setSinDeclarar] = useState(mejora.declaracion !== null && mejora.borrador_pendiente);
  const [errorDeclaracion, setErrorDeclaracion] = useState<string | null>(null);

  const registros = conRegistro(datos);
  const tope = topeDe(mejora);
  const clasifica = hayCatalogo(mejora);
  const catalogo = mejora.categorias ?? [];

  // Spec 022, T351. El guardado con versión vive en analisis/useGuardadoConVersion.ts, que P12 comparte.
  const { textos, textosActuales, versionGuardada, guardado, fallo, cambiar, salir, guardarPendiente, conservarPantalla, usarGuardado, asegurarGuardado, marcarConflicto } =
    useGuardadoConVersion<Textos, CuerpoBorrador, Borrador>({
      textosIniciales: () => textosIniciales(datos, mejora, textosTraidos),
      versionInicial: mejora.borrador?.version ?? 0,
      armar: (t, version) => ({
        version,
        indicadores: registros.map((i) => ({
          pi: i.pi,
          tipo: i.tipo_registro!,
          causa: t[i.pi].causa === "" ? null : t[i.pi].causa,
          accion: t[i.pi].accion === "" ? null : t[i.pi].accion,
          // Spec 017, FR-046. Con un Back anterior ni siquiera viajan vacías, porque su ruta 15 rechaza las claves que no conoce.
          ...(clasifica
            ? { categorias_causa: t[i.pi].categorias_causa ?? [], categorias_accion: t[i.pi].categorias_accion ?? [] }
            : {}),
        })),
      }),
      claveDe: (cuerpo) => JSON.stringify(cuerpo.indicadores),
      enviar: (cuerpo, opciones) => guardarBorrador(cargaId, cuerpo, opciones),
      excede: (t) => excede(t, tope),
      tope,
      avisarTope: false,
      borradorDelConflicto: (e) => e.borrador,
      guardarAlMontar: textosTraidos !== undefined,
      sesion,
      alCambiarPendiente,
      descartaAlSalir,
      alGuardar: () => setSinDeclarar(true),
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
      // P4 envía siempre el guardado pendiente antes de declarar, y el arreglo vacío si ningún PI lleva registro.
      const version = await asegurarGuardado();
      if (version === null) return;
      const d = await declarar(cargaId, version);
      setDeclaracion(d);
      // Un cambio guardado mientras respondía la ruta de declarar ya quedó en una versión posterior a la declarada: el aviso sigue.
      setSinDeclarar(versionGuardada() !== version);
      alDeclarar(d);
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 409 && e.borrador !== null) {
        marcarConflicto(e.detail, e.borrador);
      } else {
        setErrorDeclaracion(e instanceof ErrorApi ? e.detail : MSG_SIN_RESPUESTA);
      }
    } finally {
      setDeclarando(false);
    }
  }

  const estados = new Map(datos.indicadores.map((i) => [i.pi, estadoDelPi(i.tipo_registro, textos[i.pi], tope, clasifica)]));
  const completo = registros.every((i) => estados.get(i.pi) === "Completo");
  // Spec 017, FR-046. Con el catálogo, declarar exige al menos una categoría en la causa y en la acción de cada PI con registro.
  const porClasificar = clasifica
    ? registros.flatMap((i) => [
        ...((textos[i.pi].categorias_causa ?? []).length === 0 ? [`la causa de ${i.pi}`] : []),
        ...((textos[i.pi].categorias_accion ?? []).length === 0 ? [`la acción de ${i.pi}`] : []),
      ])
    : [];
  const declarados = new Set(declaracion?.indicadores.map((r) => r.pi) ?? []);
  const declaracionSinClasificar = clasifica && (declaracion?.indicadores.some(estaSinClasificar) ?? false);

  return (
    <section aria-labelledby="titulo-analisis" className="my-5">
      <h2 id="titulo-analisis" className="mb-2 font-titulo text-seccion font-semibold text-tinta">
        Análisis por indicador
      </h2>
      <p className="max-w-prose text-sm text-tinta">{NOTA_RECUADROS}</p>
      <p className="my-2 max-w-prose text-sm font-semibold text-tinta">{NOTA_DATOS}</p>
      {tope < TOPE_DE_CARACTERES && (
        <p className="my-2 max-w-prose text-sm text-tinta-suave">{ayudaDelTope(datos.indicadores.length, tope)}</p>
      )}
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
            <button type="button" className={botonSecundario} onClick={() => usarGuardado(guardado.borrador.version, textosDelBorrador(datos, guardado.borrador, mejora.categorias))}>
              Usar el texto guardado
            </button>
          </div>
        </Mensaje>
      )}
      {guardado.tipo === "reemplazada" && (
        <Mensaje tipo="error">
          <p>{guardado.detalle}</p>
          {alVerCarga && (
            <button
              type="button"
              className={`mt-2 ${botonSecundario}`}
              onClick={() => alVerCarga(guardado.cargaNueva, textosActuales())}
            >
              Llevar el texto a la carga {guardado.cargaNueva}
            </button>
          )}
        </Mensaje>
      )}
      {declaracion && <p className="my-2 text-sm font-medium text-tinta">Declarado el {horaDeLima(declaracion.declarada_en)}</p>}
      {declaracionSinClasificar && <Mensaje tipo="aviso">{MSG_SIN_CLASIFICACION}</Mensaje>}
      {declaracion && sinDeclarar && !declarando && <Mensaje tipo="aviso">{MSG_SIN_DECLARAR}</Mensaje>}
      {pestañas && (
        <Pestanas
          base={base}
          pestanas={datos.indicadores.map(({ pi }) => ({ pi, estado: estados.get(pi) }))}
          elegida={piElegido}
          alElegir={elegirPi}
        />
      )}
      {datos.indicadores.map((i) => {
        const rotulos = i.tipo_registro ? ROTULOS[i.tipo_registro] : null;
        return (
          <div
            key={i.pi}
            data-pi={i.pi}
            id={pestañas ? idDePanel(base, i.pi) : undefined}
            role={pestañas ? "tabpanel" : undefined}
            aria-labelledby={pestañas ? `${base}-pi-${i.pi}` : undefined}
            hidden={pestañas && i.pi !== piElegido}
            tabIndex={pestañas ? 0 : undefined}
            className={`my-3 ${tarjeta} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco`}
          >
            <InicioDelPi indicador={i} tipo={rotulos?.tipo ?? null} propuesta={declarados.has(i.pi)} provisional={datos.provisional} />
            <CategoriasDeclaradas registro={declaracion?.indicadores.find((r) => r.pi === i.pi)} catalogo={clasifica ? catalogo : undefined} />
            {rotulos && (
              <>
                <Campo
                  id={`${base}-${i.pi}-causa`}
                  rotulo={rotulos.causa}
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
                  rotulo={rotulos.accion}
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
              </>
            )}
          </div>
        );
      })}
      {errorDeclaracion && <Mensaje tipo="error">{errorDeclaracion}</Mensaje>}
      {/* Región de estado desde el primer dibujo, vacía cuando nada falta, para que el lector de pantalla anuncie cada cambio. */}
      <div id={`${base}-falta`} role="status" className="my-2 max-w-prose text-sm text-tinta">
        {porClasificar.length > 0 && textoDeLoQueFalta(porClasificar)}
      </div>
      <button
        type="button"
        className={boton}
        disabled={!completo || declarando}
        aria-describedby={porClasificar.length > 0 ? `${base}-falta` : undefined}
        onClick={() => void guardarDeclaracion()}
      >
        Guardar declaración
      </button>
    </section>
  );
}
