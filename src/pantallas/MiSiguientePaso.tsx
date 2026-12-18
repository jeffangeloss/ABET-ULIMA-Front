import { useEffect, useId, useReducer } from "react";
import { EnlaceR17 } from "../componentes/EnlaceR17";
import { Espera } from "../componentes/Espera";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { botonLegible, botonSecundarioLegible, tarjetaConBorde } from "../componentes/estilos";
import { ErrorApi } from "../servicios/api";
import { R17_SUPERA_PLANTILLA, R17_SUPERA_PLANTILLA_PROFESOR } from "../servicios/ayudas";
import { cargarLaLlegada, type LaLlegada } from "../servicios/pendientes";
import { sinSecciones } from "../servicios/rotulos";
import {
  A_LA_VISTA,
  AHORA,
  botonesDe,
  descargaConTambien,
  DESPUES_LE_TOCA,
  lineaDelDocumento,
  MI_SIGUIENTE_PASO,
  NADA_POR_AHORA,
  nombreDeLaSeccion,
  razonDelPaso,
  sinSeccionesEnElPeriodo,
  sombreroDe,
  textosDelFin,
  tituloDelPaso,
  VER_TODAS,
  verElR18,
  verTambienElR18,
  verQueFalta,
  type Documento,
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
}

/** Lo que P13 sabe de sus rutas. Cada pedido lleva su ficha, y una respuesta de un pedido anterior no cambia nada (como P10). */
type Vista = { tipo: "cargando" } | { tipo: "error"; detalle: string } | { tipo: "lista"; llegada: LaLlegada };
type Estado = { ficha: number; vista: Vista };
type Accion = { tipo: "pedir" } | { tipo: "llego"; ficha: number; vista: Vista };

function reducir(e: Estado, a: Accion): Estado {
  if (a.tipo === "pedir") return { ficha: e.ficha + 1, vista: { tipo: "cargando" } };
  return a.ficha === e.ficha ? { ...e, vista: a.vista } : e;
}

const SOMBRERO = "rounded-sm border border-tinta-suave px-2 py-0.5 text-base font-semibold text-tinta";
const MARCA_AHORA = "rounded-full bg-ahora-fondo px-2 py-0.5 text-base font-semibold text-ahora-texto";

/**
 * P13 «Mi siguiente paso» (spec 025, US-322 a US-326). Una sola tarea a la vista con un solo botón principal, hasta dos pendientes
 * más en «Después le toca», la espera, el fin con la descarga de cada R-17 o el vacío, y al pie el enlace a P2. Sin saludo, sin el
 * nombre ni el correo de la persona y sin fechas.
 */
export function MiSiguientePaso({ usuario, vigente, alIrAlPaso, alVerR18 }: Props) {
  const [{ ficha, vista }, despachar] = useReducer(reducir, { ficha: 0, vista: { tipo: "cargando" } });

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
      {vista.tipo === "lista" && <Llegada usuario={usuario} llegada={vista.llegada} alIrAlPaso={alIrAlPaso} alVerR18={alVerR18} />}
      {vista.tipo === "lista" && vista.llegada.r18SinControl.length > 0 && <R18SinControl cursos={vista.llegada.r18SinControl} alVerR18={alVerR18} />}
      <p className="mt-8">
        <a href="#/secciones" className="text-base text-institucional underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco">
          {VER_TODAS}
        </a>
      </p>
    </>
  );
}

function Llegada({ usuario, llegada, alIrAlPaso, alVerR18 }: { usuario: Usuario; llegada: LaLlegada } & Pick<Props, "alIrAlPaso" | "alVerR18">) {
  const { estado, repetidos } = llegada;
  switch (estado.tipo) {
    case "pasos": {
      const pendientes = estado.pendientes.slice(0, A_LA_VISTA);
      const botones = botonesDe(pendientes, repetidos);
      const coordina = usuario.coordina_en_periodo_vigente ?? [];
      return (
        <>
          <TarjetaAhora documento={pendientes[0]} boton={botones[0]} razon={razonDelPaso(pendientes[0], coordina)} repetidos={repetidos} alIr={alIrAlPaso} />
          {pendientes.length > 1 && <DespuesLeToca documentos={pendientes.slice(1)} botones={botones.slice(1)} repetidos={repetidos} alIr={alIrAlPaso} />}
        </>
      );
    }
    case "espera":
      return <EstadoDeEspera frases={estado.frases} alVerR18={alVerR18} />;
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
 * más, el segundo y el tercero empiezan con las mismas cuatro palabras, como en `botonesDe` y `descargaConTambien`, porque J-214 aprueba
 * solo dos textos.
 */
function R18SinControl({ cursos, alVerR18 }: { cursos: string[]; alVerR18: (asignatura: string) => void }) {
  return (
    <div className="mt-8 flex flex-wrap gap-2">
      {cursos.map((c, i) => (
        <button key={c} type="button" className={botonSecundarioLegible} onClick={() => alVerR18(c)}>
          {i > 0 ? verTambienElR18(c) : verElR18(c)}
        </button>
      ))}
    </div>
  );
}

/** FR-281. El sombrero y la marca, la línea del documento, el título, la razón y el único Primary button de P13. */
function TarjetaAhora({ documento, boton, razon, repetidos, alIr }: { documento: Documento; boton: string; razon: string; repetidos: ReadonlySet<string>; alIr: (d: Documento) => void }) {
  const id = useId();
  return (
    <article aria-labelledby={id} className={tarjetaConBorde("border-ocre")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={SOMBRERO}>{sombreroDe(documento)}</span>
        <span data-marca className={MARCA_AHORA}>
          {AHORA}
        </span>
      </div>
      <p className="mt-3 text-base text-tinta-suave">{lineaDelDocumento(documento, repetidos)}</p>
      <h2 id={id} className="mt-1 font-titulo text-seccion font-semibold text-tinta">
        {tituloDelPaso(documento, repetidos)}
      </h2>
      <p className="mt-2 max-w-prose text-base text-tinta">{razon}</p>
      <div className="mt-4">
        <button type="button" className={botonLegible} onClick={() => alIr(documento)}>
          {boton}
        </button>
      </div>
    </article>
  );
}

/** FR-284. Hasta dos pendientes más, con su sombrero, su línea y un Secondary button, sin la marca «Ahora». */
function DespuesLeToca({ documentos, botones, repetidos, alIr }: { documentos: Documento[]; botones: string[]; repetidos: ReadonlySet<string>; alIr: (d: Documento) => void }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-base font-semibold text-tinta">
        {DESPUES_LE_TOCA}
      </h2>
      <ul className="mt-2 divide-y divide-linea">
        {documentos.map((d, i) => (
          <li key={d.tipo === "R17" ? `r17-${d.seccion.seccion_id}` : `r18-${d.curso.asignatura}`} className="py-3">
            <span className={SOMBRERO}>{sombreroDe(d)}</span>
            <p className="mt-2 text-base text-tinta-suave">{lineaDelDocumento(d, repetidos)}</p>
            <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => alIr(d)}>
              {botones[i]}
            </button>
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
      <h2 id={id} className="font-titulo text-seccion font-semibold text-tinta">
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
      <h2 id={id} className="font-titulo text-seccion font-semibold text-tinta">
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
              const textoDelSo = descargaConTambien(`Descargar el R-17 del SO ${so}`, descargas++ > 0);
              return (
                <div key={`${seccion.seccion_id}-${so}`}>
                  <EnlaceR17 className={botonSecundarioLegible} cargaId={seccion.carga_id} so={so} rol={usuario.rol}>
                    {textoDelSo}
                  </EnlaceR17>
                </div>
              );
            });
          }
          const texto = descargaConTambien(`Descargar el R-17 de la sección ${nombreDeLaSeccion(seccion, llegada.repetidos)}`, descargas++ > 0);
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
