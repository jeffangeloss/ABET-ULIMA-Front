import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Mensaje } from "./Mensaje";
import { boton, botonSecundario, tarjeta } from "./estilos";
import { Campo } from "./analisis/Campo";
import { CategoriasDeclaradas, estaSinClasificar } from "./analisis/CategoriasDeclaradas";
import { GrupoDeCategorias } from "./analisis/GrupoDeCategorias";
import { idDePanel, Pestanas } from "./analisis/Pestanas";
import { useGuardadoConVersion } from "./analisis/useGuardadoConVersion";
import { declarar, ErrorApi, guardarBorrador } from "../servicios/api";
import { alumnosSinEvidencia, fraseDeAlumnos } from "../servicios/meta";
import { franjaProvisional, horaDeLima } from "../servicios/formato";
import { conRegistro, estadoDelPi, hayCatalogo, textosDelBorrador, textosIniciales, type Textos } from "../servicios/lo_completo";
import { olvidarLoPendiente } from "../servicios/precarga";
import { ANTES_DE_DECLARAR_R17 } from "../servicios/siguiente_paso";
import {
  cifrasDeLaFila,
  contarCaracteres,
  enOrdenDelCatalogo,
  MSG_GUARDANDO,
  MSG_NO_GUARDO,
  MSG_SIN_CLASIFICACION,
  MSG_SIN_DECLARAR,
  NOTA_DATOS,
  NOTA_RECUADROS,
  ROTULOS,
  ROTULOS_DE_CIFRAS,
  SIN_DECLARAR_COORDINADOR,
  textoDeLoQueFalta,
  textoDeLoQueFaltaEscribir,
  topeDe,
} from "../servicios/mejora";
import type {
  Borrador,
  Categoria,
  CodigoCategoria,
  CuerpoBorrador,
  Declaracion,
  IndicadorDeCarga,
  IndicadoresCarga,
  Mejora,
} from "../servicios/tipos";

export type { Textos };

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
  /** Spec 025, FR-283. El paso que pidió el botón de P13: el 2 enfoca el panel del primer PI que falta y el 3 «Guardar declaración». */
  pasoPedido?: 2 | 3;
  /** Spec 025, FR-294. Avisa el paso del R-17 de la carga cada vez que cambia, para la línea del paso de P4. */
  alCambiarPaso?: (paso: 2 | 3 | 4) => void;
  /** Spec 025, FR-296. El aviso tras declarar, que va junto a «Guardar declaración». */
  aviso?: ReactNode;
}

/** Spec 025, FR-283. Con el paso 2 pedido, el primer PI con registro que no está completo, para abrir su pestaña. */
function primerPiQueFalta(datos: IndicadoresCarga, mejora: Mejora, pasoPedido?: 2 | 3): string | undefined {
  if (pasoPedido !== 2) return undefined;
  const textos = textosIniciales(datos, mejora);
  return conRegistro(datos).find((i) => estadoDelPi(i.tipo_registro, textos[i.pi], topeDe(mejora), hayCatalogo(mejora)) !== "Completo")?.pi;
}

const excede = (textos: Textos, tope: number) =>
  Object.values(textos).some((t) => contarCaracteres(t.causa) > tope || contarCaracteres(t.accion) > tope);

function InicioDelPi({ indicador, tipo, propuesta, textoProvisional }: {
  indicador: IndicadorDeCarga;
  tipo: string | null;
  propuesta: boolean;
  textoProvisional: string | null;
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
      {descripcion && (
        <div className="my-2">
          <p className="text-sm font-medium text-tinta-suave">Qué mide el PI {indicador.pi}</p>
          <p className="wrap-anywhere text-base text-tinta">{descripcion}</p>
        </div>
      )}
      <p className="mt-1 text-sm text-tinta-suave">{indicador.hallazgo}</p>
      <div className="my-3 border-y border-linea py-2 text-sm text-tinta">
        {textoProvisional && <p className="mb-2 text-tinta-suave">{textoProvisional}</p>}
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

/** El bloque de un PI sin campos, con lo declarado si lo hay, para el coordinador (US-47, escenario del coordinador). */
function BloqueDeLectura({
  indicador,
  declaracion,
  catalogo,
  textoProvisional,
}: {
  indicador: IndicadorDeCarga;
  declaracion: Declaracion;
  textoProvisional: string | null;
  catalogo: Categoria[] | undefined;
}) {
  const registro = declaracion.indicadores.find((r) => r.pi === indicador.pi);
  const rotulos = registro ? ROTULOS[registro.tipo] : null;
  return (
    <div data-pi={indicador.pi} className={`my-3 ${tarjeta}`}>
      <InicioDelPi indicador={indicador} tipo={rotulos?.tipo ?? null} propuesta={registro !== undefined} textoProvisional={textoProvisional} />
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
              <BloqueDeLectura key={i.pi} indicador={i} declaracion={mejora.declaracion!} catalogo={mejora.categorias} textoProvisional={franjaProvisional(datos)} />
            ))}
          </>
        )}
      </section>
    );
  }
  return <Edicion {...props} />;
}

function Edicion({ cargaId, datos, mejora, sesion, textosTraidos, alCambiarPendiente, descartaAlSalir, alDeclarar, alVerCarga, pasoPedido, alCambiarPaso, aviso }: Props) {
  const base = useId();
  const [piElegido, setPiElegido] = useState(() => primerPiQueFalta(datos, mejora, pasoPedido) ?? datos.indicadores[0]?.pi);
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
      alGuardar: () => {
        // Spec 025, FR-290. El primer guardado que deja una declaración con cambios cambia el conteo del menú sin subir la época.
        if (declaracionRef.current !== null && !sinDeclararRef.current) olvidarLoPendiente();
        sinDeclararRef.current = true;
        setSinDeclarar(true);
      },
    });
  const declaracionRef = useRef(declaracion);
  declaracionRef.current = declaracion;
  const sinDeclararRef = useRef(sinDeclarar);
  sinDeclararRef.current = sinDeclarar;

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
  // Pedido de Jefferson del 2026-12-11: el profesor ve qué texto le falta, con la misma frase de P12 y antes de las categorías.
  const faltan = registros.flatMap((i) => [
    ...(textos[i.pi].causa.trim() === "" ? [`la causa de ${i.pi}`] : []),
    ...(textos[i.pi].accion.trim() === "" ? [`la acción de ${i.pi}`] : []),
  ]);
  // Spec 017, FR-046. Con el catálogo, declarar exige al menos una categoría en la causa y en la acción de cada PI con registro.
  const porClasificar = clasifica
    ? registros.flatMap((i) => [
        ...((textos[i.pi].categorias_causa ?? []).length === 0 ? [`la causa de ${i.pi}`] : []),
        ...((textos[i.pi].categorias_accion ?? []).length === 0 ? [`la acción de ${i.pi}`] : []),
      ])
    : [];
  const declarados = new Set(declaracion?.indicadores.map((r) => r.pi) ?? []);
  const paso = declaracion !== null && !sinDeclarar ? 4 : completo ? 3 : 2;
  useEffect(() => {
    alCambiarPaso?.(paso);
  }, [paso, alCambiarPaso]);

  // Spec 025, FR-283. Desde el botón de P13, el panel del primer PI que falta o «Guardar declaración» quedan con el foco, después del
  // título que P4 enfoca al montarse.
  const botonDeDeclarar = useRef<HTMLButtonElement>(null);
  const panelPedido = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pasoPedido === 3) botonDeDeclarar.current?.focus();
    else if (pasoPedido === 2) {
      const panel = panelPedido.current;
      (panel?.tabIndex === 0 ? panel : panel?.querySelector("textarea"))?.focus();
    }
    // Solo al montarse: escribir después no mueve el foco.
  }, []);

  // Spec 025, FR-296. El botón deshabilitado pierde el foco en el navegador; al terminar la ruta 16 vuelve a él si nadie lo llevó a
  // otro lugar, como en P12, y el aviso tras declarar no lo mueve.
  const estabaDeclarando = useRef(false);
  useEffect(() => {
    const termino = estabaDeclarando.current && !declarando;
    estabaDeclarando.current = declarando;
    if (termino && (document.activeElement === document.body || document.activeElement === null)) botonDeDeclarar.current?.focus();
  }, [declarando]);
  const declaracionSinClasificar = clasifica && (declaracion?.indicadores.some(estaSinClasificar) ?? false);

  return (
    <section aria-labelledby="titulo-analisis" className="my-5">
      <h2 id="titulo-analisis" className="mb-2 font-titulo text-seccion font-semibold text-tinta">
        Análisis por indicador
      </h2>
      <p className="max-w-prose text-sm text-tinta">{NOTA_RECUADROS}</p>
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
            ref={i.pi === piElegido ? panelPedido : undefined}
            id={pestañas ? idDePanel(base, i.pi) : undefined}
            role={pestañas ? "tabpanel" : undefined}
            aria-labelledby={pestañas ? `${base}-pi-${i.pi}` : undefined}
            hidden={pestañas && i.pi !== piElegido}
            tabIndex={pestañas ? 0 : undefined}
            className={`my-3 ${tarjeta} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco`}
          >
            <InicioDelPi indicador={i} tipo={rotulos?.tipo ?? null} propuesta={declarados.has(i.pi)} textoProvisional={franjaProvisional(datos)} />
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
        {faltan.length > 0 && textoDeLoQueFaltaEscribir(faltan)}
        {faltan.length > 0 && porClasificar.length > 0 && " "}
        {porClasificar.length > 0 && textoDeLoQueFalta(porClasificar)}
      </div>
      {/* Spec 025, FR-295. Lo que pasa al declarar, antes del botón. El botón lo nombra cuando se puede declarar, y mientras falta algo
          nombra lo que falta. */}
      <p id={`${base}-antes`} className="my-2 max-w-prose text-base text-tinta-suave">
        {ANTES_DE_DECLARAR_R17}
      </p>
      <button
        ref={botonDeDeclarar}
        type="button"
        className={boton}
        disabled={!completo || declarando}
        aria-describedby={faltan.length > 0 || porClasificar.length > 0 ? `${base}-falta` : `${base}-antes`}
        onClick={() => void guardarDeclaracion()}
      >
        Guardar declaración
      </button>
      {aviso}
    </section>
  );
}
