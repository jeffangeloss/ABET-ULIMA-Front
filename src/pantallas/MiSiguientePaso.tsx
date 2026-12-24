import { useEffect, useId, useReducer, useRef } from "react";
import { DescargaDelR18 } from "../componentes/DescargaDelR18";
import { EnlaceR17 } from "../componentes/EnlaceR17";
import { FechaYRecordatorio, useLecturaAlDibujar } from "../componentes/FechaYRecordatorio";
import { Espera } from "../componentes/Espera";
import { Mensaje } from "../componentes/Mensaje";
import { LineasSinLeer, useSinLeer } from "../componentes/MensajesSinLeer";
import { Titulo } from "../componentes/Titulo";
import { botonLegible, botonSecundarioLegible, tarjeta, tarjetaConBorde } from "../componentes/estilos";
import { useAvisos } from "../componentes/useAvisos";
import { ErrorApi } from "../servicios/api";
import { R17_SUPERA_PLANTILLA, R17_SUPERA_PLANTILLA_PROFESOR } from "../servicios/ayudas";
import { primeroRecordado, recordatoriosDe, unirLosAvisos, type PasoConAviso } from "../servicios/avisos";
import { MENSAJES_NUEVOS, type Pedida } from "../servicios/mensajes";
import { cargarLaLlegada, type LaLlegada } from "../servicios/pendientes";
import { sinSecciones } from "../servicios/rotulos";
import {
  A_LA_VISTA,
  AHORA,
  botonesDe,
  conAdverbio,
  finConDescarga,
  finDelR18,
  DESPUES_LE_TOCA,
  lineaDelDocumento,
  MI_SIGUIENTE_PASO,
  NADA_POR_AHORA,
  nombreDeLaSeccion,
  razonDelPaso,
  sinSeccionesEnElPeriodo,
  sombreroDe,
  textosDelFin,
  VER_Y_DESCARGAR,
  tituloDelPaso,
  VER_TODAS,
  verElR18,
  verQueFalta,
  type Documento,
  type CursoDeLaCarrera,
  type DocumentoR17,
  type FraseDeEspera,
} from "../servicios/siguiente_paso";
import type { Usuario } from "../servicios/tipos";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

interface Props {
  usuario: Usuario;
  /** FR-277. El periodo vigente de la ruta 18, aunque la cabecera muestre otro, o ninguno si la ruta 18 falló. */
  vigente: string | undefined;
  /** FR-283. P3 en el paso 1, P4 con `?paso=2|3` en los pasos 2 y 3, y P12 en los pasos del R-18. */
  alIrAlPaso: (documento: Documento) => void;
  alVerR18: (asignatura: string) => void;
  /** Spec 028. El periodo del chat, o undefined si la cuenta no tiene «Mensajes». */
  chat?: string;
  alAbrirMensajes: (pedida?: Pedida) => void;
}

/** Lo que P13 sabe de sus rutas. Cada pedido lleva su ficha, y una respuesta de un pedido anterior no cambia nada (como P10). */
type Vista = { tipo: "cargando" } | { tipo: "error"; detalle: string } | { tipo: "lista"; llegada: LaLlegada };
type Estado = { ficha: number; vista: Vista };
type Accion = { tipo: "pedir" } | { tipo: "refrescar" } | { tipo: "llego"; ficha: number; vista: Vista };

function reducir(e: Estado, a: Accion): Estado {
  if (a.tipo === "pedir") return { ficha: e.ficha + 1, vista: { tipo: "cargando" } };
  // Entrega 2 (FR-290). Tras una descarga se pide la llegada otra vez sin vaciar la pantalla, para que el foco no se pierda en un «Cargando».
  if (a.tipo === "refrescar") return { ficha: e.ficha + 1, vista: e.vista };
  return a.ficha === e.ficha ? { ...e, vista: a.vista } : e;
}

const SOMBRERO = "rounded-sm border border-tinta-suave px-2 py-0.5 text-base font-semibold text-tinta";
/** Entrega 2 (US-340). El chip «Ver y descargar» de la carrera: sin el color de énfasis de «Ahora». */
const CHIP_CARRERA = "rounded-full border border-borde-campo bg-superficie px-2 py-0.5 text-base text-tinta whitespace-nowrap";
const MARCA_AHORA = "rounded-full bg-ahora-fondo px-2 py-0.5 text-base font-semibold text-ahora-texto";

/**
 * P13 «Mi siguiente paso» (spec 025, US-322 a US-326). Una sola tarea a la vista con un solo botón principal, hasta dos pendientes
 * más en «Después le toca», la espera, el fin con la descarga de cada R-17 o el vacío, y al pie el enlace a P2. Sin saludo y sin el
 * nombre ni el correo de la persona. Desde la spec 028 (SC-158 enmendado), la fecha límite y el recordatorio de la ruta 34 son los únicos
 * textos con fecha, debajo del botón de su documento.
 */
export function MiSiguientePaso({ usuario, vigente, alIrAlPaso, alVerR18, chat, alAbrirMensajes }: Props) {
  const [{ ficha, vista }, despachar] = useReducer(reducir, { ficha: 0, vista: { tipo: "cargando" } });
  const pideFoco = useRef(false);
  /** FR-290. Una descarga con 200 olvida lo recordado, vuelve a pedir la llegada y deja el foco en el título del estado nuevo. */
  const tras = () => {
    pideFoco.current = true;
    despachar({ tipo: "refrescar" });
  };
  // AD-490. El botón que se descargó ya no existe en el estado nuevo: si el foco quedó en el `body`, pasa al título del estado.
  useEffect(() => {
    if (!pideFoco.current || vista.tipo !== "lista") return;
    const activo = document.activeElement;
    if (activo === null || activo === document.body || !activo.isConnected) document.querySelector<HTMLElement>("[data-estado]")?.focus();
    pideFoco.current = false;
  }, [vista]);

  useEffect(() => {
    let montada = true;
    cargarLaLlegada(usuario, vigente)
      .then((llegada) => montada && despachar({ tipo: "llego", ficha, vista: { tipo: "lista", llegada } }))
      .catch((e: unknown) => montada && despachar({ tipo: "llego", ficha, vista: { tipo: "error", detalle: e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE } }));
    return () => {
      montada = false;
    };
  }, [ficha, usuario, vigente]);

  return (
    <>
      <Titulo>{MI_SIGUIENTE_PASO}</Titulo>
      {vista.tipo === "cargando" && <Espera>Cargando su siguiente paso</Espera>}
      {vista.tipo === "error" && (
        <Mensaje tipo="error">
          <p>{vista.detalle}</p>
          <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => despachar({ tipo: "pedir" })}>
            Reintentar
          </button>
        </Mensaje>
      )}
      {vista.tipo === "lista" && <Llegada usuario={usuario} llegada={vista.llegada} alIrAlPaso={alIrAlPaso} alVerR18={alVerR18} tras={tras} />}
      {vista.tipo === "lista" && vista.llegada.r18SinControl.length > 0 && <R18SinControl cursos={vista.llegada.r18SinControl} alVerR18={alVerR18} />}
      {vista.tipo === "lista" && vista.llegada.laCarrera.length > 0 && <LaCarrera cursos={vista.llegada.laCarrera} alVerR18={alVerR18} />}
      {vista.tipo === "lista" && <TarjetaDeMensajes chat={chat} alAbrir={alAbrirMensajes} />}
      <p className="mt-8">
        <a href="#/secciones" className="text-base text-institucional underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco">
          {VER_TODAS}
        </a>
      </p>
    </>
  );
}

/** Spec 028, R28-029. Card plana después de los pasos, sin fechas, sin botón y sin la marca «Ahora». */
function TarjetaDeMensajes({ chat, alAbrir }: { chat: string | undefined; alAbrir: (pedida?: Pedida) => void }) {
  const sinLeer = useSinLeer(chat);
  const id = useId();
  if (sinLeer === null) return null;
  return (
    <section aria-labelledby={id} className={`mt-8 ${tarjeta}`}>
      <h2 id={id} className="text-base font-semibold text-tinta">
        {MENSAJES_NUEVOS}
      </h2>
      <LineasSinLeer sinLeer={sinLeer} alAbrir={alAbrir} />
    </section>
  );
}

function Llegada({ usuario, llegada, alIrAlPaso, alVerR18, tras }: { usuario: Usuario; llegada: LaLlegada; tras: () => void } & Pick<Props, "alIrAlPaso" | "alVerR18">) {
  const { estado, repetidos } = llegada;
  // Spec 028, FR-369 y FR-370. La misma unión que el panel, solo con los documentos a la vista, y la lectura de sus recordatorios.
  const avisos = useAvisos();
  const pasos = estado.tipo === "pasos" ? unirLosAvisos(estado.pendientes.slice(0, A_LA_VISTA), avisos) : [];
  useLecturaAlDibujar(recordatoriosDe(pasos));
  switch (estado.tipo) {
    case "pasos": {
      const pendientes = estado.pendientes.slice(0, A_LA_VISTA);
      const botones = botonesDe(pendientes, repetidos);
      const coordina = usuario.coordina_en_periodo_vigente ?? [];
      const constancia = primeroRecordado(pasos);
      return (
        <>
          <TarjetaAhora
            key={pendientes[0].tipo === "R17" ? `r17-${pendientes[0].seccion.seccion_id}` : `r18-${pendientes[0].curso.asignatura}`}
            documento={pendientes[0]}
            boton={botones[0]}
            razon={razonDelPaso(pendientes[0], coordina)}
            repetidos={repetidos}
            alIr={alIrAlPaso}
            usuario={usuario}
            llegada={llegada}
            tras={tras}
            paso={pasos[0]}
            constancia={constancia === 0}
          />
          {pendientes.length > 1 && (
            <DespuesLeToca documentos={pendientes.slice(1)} botones={botones.slice(1)} repetidos={repetidos} alIr={alIrAlPaso} pasos={pasos.slice(1)} constancia={constancia - 1} />
          )}
        </>
      );
    }
    case "espera":
      return <EstadoDeEspera frases={estado.frases} alVerR18={alVerR18} />;
    case "hecho":
      return <EstadoHecho usuario={usuario} estado={estado} />;
    case "fin":
      return <EstadoDeFin usuario={usuario} declarados={estado.declarados} llegada={llegada} />;
    default:
      return (
        <p className="text-base text-tinta">{llegada.periodo === undefined ? sinSecciones(usuario) : sinSeccionesEnElPeriodo(llegada.periodo)}</p>
      );
  }
}

/**
 * FR-346, AD-475 y AD-480. Un Secondary button por cada curso cuyo R-18 no tiene otro control en pantalla, debajo del estado y encima
 * de «Ver todas mis secciones». Sin título, región, sombrero, marca «Ahora» ni texto de estado: el botón nombra el documento y el curso,
 * y P12 dice el paso. Desde el segundo suma «también» (FR-284). Límite escrito en MASTER.md («Botón al R-18 (P13)»): con tres cursos o
 * más, el segundo y el tercero empiezan con las mismas cuatro palabras, como en `botonesDe`, porque J-214 aprueba
 * solo dos textos.
 */
function R18SinControl({ cursos, alVerR18 }: { cursos: string[]; alVerR18: (asignatura: string) => void }) {
  return (
    <div className="mt-8 flex flex-wrap gap-2">
      {cursos.map((c, i) => (
        <button key={c} type="button" className={botonSecundarioLegible} onClick={() => alVerR18(c)}>
          {conAdverbio(verElR18(c), i)}
        </button>
      ))}
    </div>
  );
}

/**
 * FR-281, FR-305 y US-340. El sombrero y la marca, la línea del documento, el título, la razón y el único Primary button de P13. El paso
 * 4 descarga en ese clic: el R-17 con `EnlaceR17` (un enlace por SO con dos SO o más, sin Primary button) y el R-18 con `DescargaDelR18`.
 * El R-18 de la carrera lleva el chip «Ver y descargar» en vez de «Ahora», porque no es una orden.
 */
function TarjetaAhora({
  documento,
  boton,
  razon,
  repetidos,
  alIr,
  usuario,
  llegada,
  tras,
  paso,
  constancia,
}: {
  documento: Documento;
  boton: string;
  razon: string;
  repetidos: ReadonlySet<string>;
  alIr: (d: Documento) => void;
  usuario: Usuario;
  llegada: LaLlegada;
  tras: () => void;
  paso: PasoConAviso;
  constancia: boolean;
}) {
  const id = useId();
  const deLaCarrera = documento.tipo === "R18" && documento.carrera === true;
  return (
    <article aria-labelledby={id} data-documento={claveDe(documento)} className={tarjetaConBorde("border-ocre")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={SOMBRERO}>{sombreroDe(documento)}</span>
        {deLaCarrera ? (
          <span data-chip className={CHIP_CARRERA}>
            {VER_Y_DESCARGAR}
          </span>
        ) : (
          <span data-marca className={MARCA_AHORA}>
            {AHORA}
          </span>
        )}
      </div>
      <p className="mt-3 text-base text-tinta-suave">{lineaDelDocumento(documento, repetidos)}</p>
      <h2 id={id} data-estado tabIndex={-1} className="mt-1 font-titulo text-seccion font-semibold text-tinta">
        {tituloDelPaso(documento, repetidos)}
      </h2>
      <p className="mt-2 max-w-prose text-base text-tinta">{razon}</p>
      <div className="mt-4 flex flex-wrap items-start gap-2">
        <BotonDeLaTarjeta documento={documento} boton={boton} alIr={alIr} usuario={usuario} llegada={llegada} tras={tras} />
      </div>
      <FechaYRecordatorio paso={paso} constancia={constancia} />
    </article>
  );
}

function BotonDeLaTarjeta({
  documento,
  boton,
  alIr,
  usuario,
  llegada,
  tras,
}: {
  documento: Documento;
  boton: string;
  alIr: (d: Documento) => void;
  usuario: Usuario;
  llegada: LaLlegada;
  tras: () => void;
}) {
  if (documento.paso === 4 && documento.tipo === "R18") {
    return (
      <DescargaDelR18
        periodo={documento.curso.periodo}
        asignatura={documento.curso.asignatura}
        disponible
        texto={boton}
        clase={botonLegible}
        alDescargar={tras}
      />
    );
  }
  if (documento.tipo === "R17" && documento.paso === 4) {
    const { seccion } = documento;
    const sos = llegada.sos.get(seccion.carga_id!) ?? [];
    if (sos.length >= 2) {
      // FR-350. Con dos SO o más la tarjeta no tiene Primary button: un enlace por SO, el segundo con «también» y el tercero con «además».
      return (
        <>
          {sos.map((so, i) => (
            <div key={so}>
              <EnlaceR17 className={botonSecundarioLegible} cargaId={seccion.carga_id} so={so} rol={usuario.rol} alDescargar={tras}>
                {conAdverbio(`Descargar el R-17 del SO ${so}`, i)}
              </EnlaceR17>
            </div>
          ))}
        </>
      );
    }
    return (
      <EnlaceR17 className={botonLegible} cargaId={seccion.carga_id} rol={usuario.rol} alDescargar={tras}>
        {boton}
      </EnlaceR17>
    );
  }
  return (
    <button type="button" className={botonLegible} onClick={() => alIr(documento)}>
      {boton}
    </button>
  );
}

/** El documento de un pendiente, el mismo que usa el panel de avisos (spec 028, SC-180). */
const claveDe = (d: Documento) => (d.tipo === "R17" ? `r17-${d.seccion.seccion_id}` : `r18-${d.curso.asignatura}`);

/**
 * FR-284. Hasta dos pendientes más, con su sombrero, su línea y un Secondary button, sin la marca «Ahora». Spec 028: la fecha y el
 * recordatorio van debajo del botón, y `constancia` es la posición del único con R28-004, o ninguna.
 */
function DespuesLeToca({
  documentos,
  botones,
  repetidos,
  alIr,
  pasos,
  constancia,
}: {
  documentos: Documento[];
  botones: string[];
  repetidos: ReadonlySet<string>;
  alIr: (d: Documento) => void;
  pasos: PasoConAviso[];
  constancia: number;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-base font-semibold text-tinta">
        {DESPUES_LE_TOCA}
      </h2>
      <ul className="mt-2 divide-y divide-linea">
        {documentos.map((d, i) => (
          <li key={claveDe(d)} data-documento={claveDe(d)} className="py-3">
            <span className={SOMBRERO}>{sombreroDe(d)}</span>
            <p className="mt-2 text-base text-tinta-suave">{lineaDelDocumento(d, repetidos)}</p>
            <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => alIr(d)}>
              {botones[i]}
            </button>
            <FechaYRecordatorio paso={pasos[i]} constancia={i === constancia} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** FR-285. Qué falta y a quién le toca, sin nombres de personas, sin marca «Ahora» ni Primary button. */
function EstadoDeEspera({ frases, alVerR18 }: { frases: FraseDeEspera[]; alVerR18: (asignatura: string) => void }) {
  const id = useId();
  const cursos = [...new Set(frases.flatMap((f) => (f.curso === null ? [] : [f.curso])))];
  return (
    <section aria-labelledby={id} className={tarjetaConBorde("border-linea")}>
      <h2 id={id} data-estado tabIndex={-1} className="font-titulo text-seccion font-semibold text-tinta">
        {NADA_POR_AHORA}
      </h2>
      {frases.map((f) => (
        <p key={f.texto} className="mt-2 max-w-prose text-base text-tinta">
          {f.texto}
        </p>
      ))}
      {cursos.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {cursos.map((c) => (
            <button key={c} type="button" className={botonSecundarioLegible} onClick={() => alVerR18(c)}>
              {verQueFalta(c)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** FR-286. Lo declarado y la descarga de cada R-17, una por SO cuando la carga mide dos o más, y nunca «No le falta nada» (AD-418). */
function EstadoDeFin({ usuario, declarados, llegada }: { usuario: Usuario; declarados: DocumentoR17[]; llegada: LaLlegada }) {
  const id = useId();
  const { titulo, parrafo } = textosDelFin(declarados.length);
  let descargas = 0;
  return (
    <section aria-labelledby={id} className={tarjetaConBorde("border-linea")}>
      <h2 id={id} data-estado tabIndex={-1} className="font-titulo text-seccion font-semibold text-tinta">
        {titulo}
      </h2>
      <p className="mt-2 text-base text-tinta">{parrafo}</p>
      <div className="mt-4 flex flex-wrap items-start gap-2">
        {declarados.map(({ seccion, superaPlantilla }) => {
          if (superaPlantilla) {
            return (
              <p key={seccion.seccion_id} className="max-w-prose text-base text-tinta">
                {usuario.rol === "COORDINADOR" ? R17_SUPERA_PLANTILLA : R17_SUPERA_PLANTILLA_PROFESOR}
              </p>
            );
          }
          const sos = llegada.sos.get(seccion.carga_id!) ?? [];
          if (sos.length >= 2) {
            // FR-284. La descarga por SO también suma «también» después de la primera, para que dos botones no empiecen igual.
            return sos.map((so) => {
              const textoDelSo = conAdverbio(`Descargar el R-17 del SO ${so}`, descargas++);
              return (
                <div key={`${seccion.seccion_id}-${so}`}>
                  <EnlaceR17 className={botonSecundarioLegible} cargaId={seccion.carga_id} so={so} rol={usuario.rol}>
                    {textoDelSo}
                  </EnlaceR17>
                </div>
              );
            });
          }
          const texto = conAdverbio(`Descargar el R-17 de la sección ${nombreDeLaSeccion(seccion, llegada.repetidos)}`, descargas++);
          return (
            <div key={seccion.seccion_id}>
              <EnlaceR17 className={botonSecundarioLegible} cargaId={seccion.carga_id} rol={usuario.rol}>
                {texto}
              </EnlaceR17>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * FR-352 y R25-056 a R25-057. El fin de la entrega 2: lo declarado y descargado, sin controles. El título cuenta los R-17 descargables y,
 * sin ellos, el de la carga que supera la plantilla o el de los R-18 propios. Las cargas con más PI que la plantilla suman su aviso.
 */
function EstadoHecho({ usuario, estado }: { usuario: Usuario; estado: Extract<LaLlegada["estado"], { tipo: "hecho" }> }) {
  const id = useId();
  const titulo = estado.r17 > 0 ? finConDescarga(estado.r17) : estado.supera.length > 0 ? textosDelFin(estado.supera.length).titulo : finDelR18(estado.r18);
  return (
    <section aria-labelledby={id} className={tarjetaConBorde("border-linea")}>
      <h2 id={id} data-estado tabIndex={-1} className="font-titulo text-seccion font-semibold text-tinta">
        {titulo}
      </h2>
      {estado.supera.map((d) => (
        <p key={d.seccion.seccion_id} className="mt-2 max-w-prose text-base text-tinta">
          {usuario.rol === "COORDINADOR" ? R17_SUPERA_PLANTILLA : R17_SUPERA_PLANTILLA_PROFESOR}
        </p>
      ))}
    </section>
  );
}

/**
 * FR-353 y AD-489. La región «La carrera»: un curso por ítem con lo que le falta para cerrar su R-18 y un Secondary button que lleva a P12.
 * Va debajo del estado y de los botones de los R-18 propios, y encima de «Ver todas mis secciones». Sin marca «Ahora» ni Primary button.
 */
function LaCarrera({ cursos, alVerR18 }: { cursos: CursoDeLaCarrera[]; alVerR18: (asignatura: string) => void }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-base font-semibold text-tinta">
        La carrera
      </h2>
      <ul className="mt-2 divide-y divide-linea">
        {cursos.map((c) => (
          <li key={c.curso} className="py-3">
            <p className="max-w-prose text-base text-tinta">{c.texto}</p>
            <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => alVerR18(c.curso)}>
              {verQueFalta(c.curso)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
