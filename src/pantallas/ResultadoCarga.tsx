import { useCallback, useEffect, useState } from "react";
import { AnalisisPorIndicador, type Textos } from "../componentes/AnalisisPorIndicador";
import { AvisosCarga } from "../componentes/AvisosCarga";
import { CaminoDePasos, LineaDelPaso } from "../componentes/CaminoDePasos";
import { ComoVaSuSeccion } from "../componentes/ComoVaSuSeccion";
import { EnlaceR17 } from "../componentes/EnlaceR17";
import { Espera } from "../componentes/Espera";
import { JuntoALaConversacion } from "../componentes/JuntoALaConversacion";
import { Mensaje } from "../componentes/Mensaje";
import { TablaRechazos } from "../componentes/TablaRechazos";
import { Titulo } from "../componentes/Titulo";
import { boton, botonSecundario, botonSecundarioLegible, tarjeta, tarjetaConBorde } from "../componentes/estilos";
import { ErrorApi, obtenerCarga, obtenerIndicadores, obtenerMejora } from "../servicios/api";
import { consejosDeAvisos, queCorregir, REMISION_AL_REEMPLAZO } from "../servicios/ayudas";
import { horaDeLima, resumenFilas } from "../servicios/formato";
import { loQueFaltaDeLaCarga } from "../servicios/lo_completo";
import { R17_COORDINADOR, R17_PROFESOR, topeDe } from "../servicios/mejora";
import {
  avisoTrasDeclararR17,
  IR_A_MI_SIGUIENTE_PASO,
  lineaDelPaso,
  marcasDelCamino,
  VOLVER_A_DESCARGAR,
} from "../servicios/siguiente_paso";
import type { Constancia, EstadoCarga, IndicadoresCarga, Mejora, Rol } from "../servicios/tipos";

interface Props {
  cargaId: number;
  /** Rol de la sesión, para el consejo de SECCION_NO_COINCIDE de la coordinación (spec 007, US-61, y spec 016). */
  rol: Rol;
  /** Constancia que P3 ya recibió con el 201, para no pedirla de nuevo. */
  constanciaInicial?: Constancia;
  alVolver: () => void;
  /** Spec 004. Abre P6 desde una carga PUBLICADA. */
  alVerLogros?: () => void;
  /** Texto del enlace a P6, el mismo de la cabecera. */
  rotuloLogros?: string;
  /** Spec 005, US-54. Abre P4 de otra carga, con el texto de esta en memoria («Llevar el texto a la carga N»). */
  alVerCarga?: (cargaId: number, textos?: Textos) => void;
  /** Spec 005, US-54. El texto que trae P4 de la carga reemplazada, que esta carga guarda como su borrador. */
  textosTraidos?: Textos;
  /** Spec 005, AD-22. Sube cuando App vuelve a tener sesión, para reintentar el guardado que recibió un 401. */
  sesion?: number;
  /** Spec 005, AD-22. Avisa si hay texto sin guardar en «Análisis por indicador». */
  alCambiarPendiente?: (pendiente: boolean) => void;
  /** Spec 005, AD-22. Responde si dejar P4 descarta el texto sin guardar, como «Salir» o el ingreso de otro usuario. */
  descartaAlSalir?: () => boolean;
  /** Spec 005, US-52. Tras una subida RECHAZADA, vuelve a P3 de la misma sección, porque P4 reemplazó su entrada. */
  alSubirOtro?: () => void;
  /**
   * Spec 025, FR-283 y AD-490. El paso que pidió el botón de P13 con `?paso=2`, `?paso=3` o `?paso=4`, para dejar el foco donde se
   * trabaja. El 4 deja a la vista y con el foco la descarga del R-17, la primera por SO con dos SO o más.
   */
  pasoPedido?: 2 | 3 | 4;
  /** Spec 025, FR-296. Responde si la cuenta tiene otro pendiente además de esta sección, para el aviso tras declarar. */
  hayOtroPendiente?: (seccionId: number) => Promise<boolean>;
  /** Spec 025, FR-296. Vuelve a P13 desde el aviso tras declarar. */
  alIrAMiSiguientePaso?: () => void;
  /** Spec 028, FR-386. El periodo vigente si la cuenta tiene «Mensajes», para ofrecer la conversación del curso. */
  chat?: string;
}

/** Spec 025, FR-294. El paso de una carga PUBLICADA según la ruta 14 al llegar, antes de que el análisis lo cambie. */
function pasoAlLlegar(datos: IndicadoresCarga, mejora: Mejora): 2 | 3 | 4 {
  if (mejora.declaracion !== null && !mejora.borrador_pendiente) return 4;
  return loQueFaltaDeLaCarga(datos, mejora, topeDe(mejora)).faltan === 0 ? 3 : 2;
}

/** Spec 025, FR-296. El enlace del R-17, o uno por SO con dos SO o más (spec 024, FR-257). */
function DescargasDelR17({ cargaId, sos, rol, clase, enfocar = false }: { cargaId: number; sos: number[]; rol: Rol; clase: string; enfocar?: boolean }) {
  if (sos.length < 2)
    return (
      <EnlaceR17 className={clase} cargaId={cargaId} rol={rol} enfocar={enfocar}>
        Descargar R-17
      </EnlaceR17>
    );
  return (
    <div className="flex flex-wrap items-start gap-2">
      {sos.map((so, i) => (
        <div key={so}>
          <EnlaceR17 className={clase} cargaId={cargaId} so={so} rol={rol} enfocar={enfocar && i === 0}>
            {`Descargar el R-17 del SO ${so}`}
          </EnlaceR17>
        </div>
      ))}
    </div>
  );
}

const MSG_SIN_RESPUESTA = "El servicio no respondió. Intente de nuevo.";

/** Spec 005 y spec 015, J-97. Lo que P4 sabe de la ruta 13 de una carga PUBLICADA, que mueve «Cómo va su sección». */
type Indicadores =
  | { tipo: "cargando" }
  | { tipo: "anterior" }
  | { tipo: "error"; detalle: string }
  | { tipo: "lista"; datos: IndicadoresCarga };

/** Spec 005 y spec 015, J-97. Lo que P4 sabe de la ruta 14, que mueve «Análisis por indicador» y no las tarjetas. */
type Analisis = { tipo: "cargando" } | { tipo: "error"; detalle: string } | { tipo: "lista"; mejora: Mejora };

const ETIQUETA_ESTADO: Record<EstadoCarga, string> = {
  PUBLICADA: "Publicada",
  RECHAZADA: "Rechazada",
  EN_CURSO: "En curso",
  REEMPLAZADA: "Reemplazada",
};

/** Spec 008, US-81. Filete del estado, que acompaña a la palabra escrita y nunca la reemplaza. */
const BORDE_DEL_ESTADO: Record<EstadoCarga, string> = {
  PUBLICADA: "border-hecho-texto",
  RECHAZADA: "border-error-borde",
  EN_CURSO: "border-institucional",
  REEMPLAZADA: "border-borde-campo",
};

/** Spec 021, J-181. Tarjetas del logro que reserva el esqueleto, tres como en la carga típica (la 0.11.0 reservaba tres). */
const CAJAS_DEL_LOGRO = 3;

/**
 * Spec 021, J-181 (US-242). Lo que ocupa el lugar de «Cómo va su sección» mientras la ruta 13 responde: tres cajas con la
 * forma de la tarjeta del logro y después la de la tabla, para que al llegar los datos la página no se corra. El alto de la
 * caja del logro es el medido en Playwright de una tarjeta que lleva la frase de los alumnos que faltaron (274 px a 375 px,
 * 226 px a 414 px y 210 px desde 560 px), que cambia con el ancho porque el texto parte sus líneas. La separación entre cajas
 * es la de la lista real (space-y-3 y el my-3 del ul). Sin role="status", que P4 ya usa para sus avisos y que las pruebas de la
 * spec 008 cuentan: aria-live lo anuncia igual. Solo late con motion-safe, así que con prefers-reduced-motion queda quieto.
 */
function EsqueletoDeComoVa() {
  return (
    <div aria-live="polite" aria-busy="true" data-componente="esqueleto-meta" className="my-5">
      <span className="sr-only">Cargando cómo va su sección</span>
      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: CAJAS_DEL_LOGRO }, (_, k) => (
          <div
            key={k}
            data-caja="logro"
            className="h-[17.125rem] min-[400px]:h-[14.125rem] min-[540px]:h-[13.125rem] rounded-tarjeta border border-linea bg-superficie p-tarjeta"
          >
            <div className="h-full rounded-sm bg-papel motion-safe:animate-pulse" />
          </div>
        ))}
        <div data-caja="tabla" className="overflow-hidden rounded-tarjeta border border-linea bg-superficie">
          <div className="h-16 border-b border-linea bg-papel motion-safe:animate-pulse" />
          {[1, 2, 3].map((fila) => (
            <div key={fila} className="h-10 border-b border-linea px-3 py-3 last:border-b-0">
              <div className="h-3 rounded-sm bg-papel motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * P4. Estado y conteos, rechazos, avisos aparte, constancia, y desde la spec 005 «Cómo va su sección», «Análisis por
 * indicador» y el R-17 solo con la declaración. Nunca un valor leído ni un nombre.
 */
export function ResultadoCarga({
  cargaId,
  rol,
  constanciaInicial,
  alVolver,
  alVerLogros,
  rotuloLogros = "Ver mis logros por SO",
  alVerCarga,
  textosTraidos,
  sesion,
  alCambiarPendiente,
  descartaAlSalir,
  alSubirOtro,
  pasoPedido,
  hayOtroPendiente,
  alIrAMiSiguientePaso,
  chat,
}: Props) {
  const [constancia, setConstancia] = useState<Constancia | null>(constanciaInicial ?? null);
  const [error, setError] = useState<string | null>(null);
  const [indicadores, setIndicadores] = useState<Indicadores>({ tipo: "cargando" });
  const [analisis, setAnalisis] = useState<Analisis>({ tipo: "cargando" });
  const [declarada, setDeclarada] = useState(false);
  // Spec 025, FR-294. El paso del R-17 que dice la línea bajo el título, y FR-296, si se declaró en esta visita y hay otro pendiente.
  const [paso, setPaso] = useState<2 | 3 | 4 | null>(null);
  const [declaroAqui, setDeclaroAqui] = useState(false);
  const [otroPendiente, setOtroPendiente] = useState<boolean | null>(null);
  const alCambiarPaso = useCallback((p: 2 | 3 | 4) => setPaso(p), []);
  const idPublicada = constancia?.estado === "PUBLICADA" ? constancia.carga_id : null;
  // Spec 024. Los SO de los indicadores de la ruta 13, sin repetir y de menor a mayor. Sin la ruta 13, la lista queda vacía.
  const sosDeLaCarga =
    indicadores.tipo === "lista" ? [...new Set(indicadores.datos.indicadores.map(({ so }) => so))].sort((a, b) => a - b) : [];

  // Spec 005, US-46. Solo una carga PUBLICADA pide la ruta 13, y la 14 después. Un 404 de la 13 es un Back anterior a la
  // spec 005, y P4 sigue como antes, con el enlace del R-17 (AD-28). Spec 015, J-97. Cada ruta tiene su estado, así que las
  // tarjetas salen apenas responde la 13 y un error de la 14 solo toca el análisis por indicador.
  useEffect(() => {
    if (idPublicada === null) return;
    let vigente = true;
    const detalle = (e: unknown) => (e instanceof ErrorApi ? e.detail : MSG_SIN_RESPUESTA);
    obtenerIndicadores(idPublicada)
      .then((datos) => {
        if (!vigente) return;
        setIndicadores({ tipo: "lista", datos });
        obtenerMejora(idPublicada)
          .then((mejora) => {
            if (!vigente) return;
            setDeclarada(mejora.declaracion !== null);
            setPaso(pasoAlLlegar(datos, mejora));
            setAnalisis({ tipo: "lista", mejora });
          })
          .catch((e) => vigente && setAnalisis({ tipo: "error", detalle: detalle(e) }));
      })
      .catch((e) => {
        if (!vigente) return;
        setIndicadores(e instanceof ErrorApi && e.status === 404 ? { tipo: "anterior" } : { tipo: "error", detalle: detalle(e) });
      });
    return () => {
      vigente = false;
    };
  }, [idPublicada]);

  useEffect(() => {
    if (constanciaInicial) return;
    let vigente = true;
    obtenerCarga(cargaId)
      .then((c) => vigente && setConstancia(c))
      .catch((e) => vigente && setError(e instanceof ErrorApi ? e.detail : "El servicio no respondió. Intente de nuevo."));
    return () => {
      vigente = false;
    };
  }, [cargaId, constanciaInicial]);

  // Spec 007, US-61, y spec 008, US-77. Una carga RECHAZADA o PUBLICADA con un motivo de la tabla de J-43 trae
  // consejo, y el de cada aviso va arriba, antes del estado y de la constancia.
  const consejo = constancia ? queCorregir(constancia, rol) : null;
  const consejosArriba = constancia ? consejosDeAvisos(constancia) : [];
  // J-53. Una carga PUBLICADA con algo que corregir remite al reemplazo de P5, sin botón en P4.
  const remitirAlReemplazo = constancia?.estado === "PUBLICADA" && (consejo !== null || consejosArriba.length > 0);
  // Spec 025, FR-294. Solo la carga PUBLICADA, que es la vigente de su sección, dice su paso. Las demás no tienen R-17.
  const conPaso = constancia?.estado === "PUBLICADA" && analisis.tipo === "lista" && paso !== null;
  // Spec 025, FR-296. El aviso tras declarar va junto a «Guardar declaración» mientras lo declarado sigue vigente.
  const conAviso = constancia !== null && declaroAqui && paso === 4;

  function alDeclarar(seccionId: number) {
    setDeclarada(true);
    setDeclaroAqui(true);
    setOtroPendiente(null);
    if (!hayOtroPendiente) return setOtroPendiente(false);
    hayOtroPendiente(seccionId).then(setOtroPendiente, () => setOtroPendiente(false));
  }

  return (
    <JuntoALaConversacion periodo={chat} seccion={constancia?.seccion ?? null}>
      {(escribir) => (
    <>
      <Titulo>Resultado de la carga</Titulo>
      {conPaso && constancia && analisis.tipo === "lista" && paso !== null && (
        <>
          <LineaDelPaso texto={lineaDelPaso("R17", constancia.seccion.numero, paso)} />
          <CaminoDePasos tipo="R17" marcas={marcasDelCamino(paso, analisis.mejora.puede_editar)} />
        </>
      )}
      {escribir !== null && <div className="my-3">{escribir}</div>}
      {error && <Mensaje tipo="error">{error}</Mensaje>}
      {!error && !constancia && <Espera>Cargando la constancia</Espera>}
      {constancia && (
        <>
          {consejosArriba.map((texto) => (
            <Mensaje key={texto} tipo="aviso">
              {texto}
            </Mensaje>
          ))}
          <div className={`my-3 ${tarjetaConBorde(BORDE_DEL_ESTADO[constancia.estado])}`}>
            <p className="font-titulo text-seccion text-tinta">
              Estado de la carga: <strong>{ETIQUETA_ESTADO[constancia.estado]}</strong>
            </p>
            <p className="mt-1 text-sm text-tinta-suave">{resumenFilas(constancia)}</p>
          </div>
          {constancia.mensaje && <Mensaje tipo={constancia.estado === "PUBLICADA" ? "aviso" : "error"}>{constancia.mensaje}</Mensaje>}
          {consejo !== null && <p className="my-3 max-w-prose text-sm font-semibold text-tinta">{`Qué corregir. ${consejo}`}</p>}
          {remitirAlReemplazo && <p className="my-3 max-w-prose text-sm text-tinta-suave">{REMISION_AL_REEMPLAZO}</p>}
          {/* Spec 015, US-125. «Cómo va su sección» va antes de «Rechazos» y de la constancia, con su propio estado. */}
          {constancia.estado === "PUBLICADA" && indicadores.tipo === "cargando" && <EsqueletoDeComoVa />}
          {indicadores.tipo === "error" && constancia.estado === "PUBLICADA" && <Mensaje tipo="error">{indicadores.detalle}</Mensaje>}
          {indicadores.tipo === "lista" && <ComoVaSuSeccion datos={indicadores.datos} />}
          <TablaRechazos rechazos={constancia.rechazos} />
          <AvisosCarga avisos={constancia.avisos} />
          <section aria-labelledby="titulo-constancia" className={`my-5 ${tarjeta}`}>
            <h2 id="titulo-constancia" className="mb-3 font-titulo text-seccion font-semibold text-tinta">Constancia</h2>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm text-tinta sm:grid-cols-[max-content_1fr] [&>dd]:mb-2 sm:[&>dd]:mb-0 [&>dt]:font-medium [&>dt]:text-tinta-suave">
              <dt>Archivo</dt>
              <dd>{constancia.nombre_archivo}</dd>
              <dt>Hoja</dt>
              <dd>{constancia.hoja ?? "Sin hoja (export de texto)"}</dd>
              <dt>Huella del archivo (SHA-256)</dt>
              <dd className="break-all">{constancia.sha256}</dd>
              <dt>Conjunto de reglas</dt>
              <dd>{constancia.provisional ? `${constancia.conjunto_reglas} (provisional)` : constancia.conjunto_reglas}</dd>
              <dt>Subida por</dt>
              <dd>{constancia.subida_por}</dd>
              <dt>Inicio</dt>
              <dd>{horaDeLima(constancia.iniciada_en)}</dd>
              <dt>Fin</dt>
              <dd>{horaDeLima(constancia.terminada_en)}</dd>
              {constancia.reemplaza_carga_id !== null && (
                <>
                  <dt>Reemplaza a la carga</dt>
                  <dd>{constancia.reemplaza_carga_id}</dd>
                </>
              )}
              {constancia.reemplazada_por !== null && (
                <>
                  <dt>Reemplazada por la carga</dt>
                  <dd>{constancia.reemplazada_por}</dd>
                </>
              )}
            </dl>
          </section>
          {analisis.tipo === "error" && indicadores.tipo === "lista" && <Mensaje tipo="error">{analisis.detalle}</Mensaje>}
          {indicadores.tipo === "lista" && analisis.tipo === "lista" && (
            <AnalisisPorIndicador
              key={constancia.carga_id}
              cargaId={constancia.carga_id}
              datos={indicadores.datos}
              mejora={analisis.mejora}
              sesion={sesion}
              textosTraidos={textosTraidos}
              alCambiarPendiente={alCambiarPendiente}
              descartaAlSalir={descartaAlSalir}
              alDeclarar={() => alDeclarar(constancia.seccion.seccion_id)}
              alVerCarga={alVerCarga}
              pasoPedido={pasoPedido === 4 ? undefined : pasoPedido}
              alCambiarPaso={alCambiarPaso}
              aviso={
                conAviso && (
                  <Mensaje tipo="confirmacion">
                    <p className="text-base">{avisoTrasDeclararR17(constancia.seccion.numero)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <DescargasDelR17 cargaId={constancia.carga_id} sos={sosDeLaCarga} rol={rol} clase={botonSecundarioLegible} />
                      {otroPendiente === true && alIrAMiSiguientePaso && (
                        <button type="button" className={botonSecundarioLegible} onClick={alIrAMiSiguientePaso}>
                          {IR_A_MI_SIGUIENTE_PASO}
                        </button>
                      )}
                    </div>
                    {otroPendiente === false && <p className="mt-2 text-base">{VOLVER_A_DESCARGAR}</p>}
                  </Mensaje>
                )
              }
            />
          )}
          {constancia.estado === "PUBLICADA" ? (
            // J-32. P4 es el único lugar del R-17, y lo ofrece solo con la declaración vigente o ante un Back anterior.
            // Spec 024, FR-257. Dos SO o más en la ruta 13, un enlace por SO. Con uno o sin indicadores queda el de hoy. Spec 025,
            // FR-296. Mientras el aviso tras declarar trae la descarga, el pie no la repite.
            conAviso ? null : indicadores.tipo === "anterior" || (indicadores.tipo === "lista" && analisis.tipo === "lista" && declarada) ? (
              <DescargasDelR17 cargaId={constancia.carga_id} sos={sosDeLaCarga} rol={rol} clase={boton} enfocar={pasoPedido === 4} />
            ) : indicadores.tipo === "cargando" || (indicadores.tipo === "lista" && analisis.tipo === "cargando") ? null : (
              <div>
                <button type="button" className={boton} disabled>
                  Descargar R-17
                </button>
                {/* Si la ruta 13 o la 14 falló, la alerta explica y el texto de «falta declarar» sería falso. */}
                {indicadores.tipo === "lista" && analisis.tipo === "lista" && (
                  <p className="mt-1 max-w-prose text-sm text-tinta-suave">
                    {/* Spec 016, T045. Una cuenta COORDINADOR que dicta la sección declara ella misma, y la ruta 14 lo dice con puede_editar. */}
                    {rol === "COORDINADOR" && !analisis.mejora.puede_editar ? R17_COORDINADOR : R17_PROFESOR}
                  </p>
                )}
              </div>
            )
          ) : constancia.estado === "REEMPLAZADA" && constancia.reemplazada_por !== null ? (
            <p className="text-tinta-suave">La carga {constancia.reemplazada_por} la reemplaza, así que esta carga no tiene R-17.</p>
          ) : (
            // Spec 007, US-62. Tras un reemplazo rechazado la sección conserva su carga publicada, así que el texto
            // habla solo de esta carga.
            <p className="text-tinta-suave">Esta carga no tiene R-17.</p>
          )}
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-2 border-t border-linea pt-4">
        {alSubirOtro && constancia?.estado === "RECHAZADA" && (
          <button type="button" className={boton} onClick={alSubirOtro}>
            Subir otro export
          </button>
        )}
        <button type="button" className={botonSecundario} onClick={alVolver}>
          Volver a mis secciones
        </button>
        {alVerLogros && constancia?.estado === "PUBLICADA" && (
          <button type="button" className={botonSecundario} onClick={alVerLogros}>
            {rotuloLogros}
          </button>
        )}
      </div>
    </>
      )}
    </JuntoALaConversacion>
  );
}
