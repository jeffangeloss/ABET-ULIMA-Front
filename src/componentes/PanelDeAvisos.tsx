import { useEffect, useState } from "react";
import { botonSecundarioLegible } from "./estilos";
import { FechaYRecordatorio, useLecturaAlDibujar } from "./FechaYRecordatorio";
import { Mensaje } from "./Mensaje";
import { LineasSinLeer, useSinLeer } from "./MensajesSinLeer";
import { useAvisos } from "./useAvisos";
import {
  FALLA_DE_LOS_AVISOS,
  primeroRecordado,
  recordatoriosDe,
  SIN_AVISOS,
  tonoDe,
  unirLosAvisos,
  VOLVER_A_CARGAR_LOS_AVISOS,
  type PasoConAviso,
  type Tono,
} from "../servicios/avisos";
import type { Pedida } from "../servicios/mensajes";
import { cargarLaLlegada, type LaLlegada } from "../servicios/pendientes";
import { lineaDelDocumento, tituloDelPaso, type Documento } from "../servicios/siguiente_paso";
import type { Usuario } from "../servicios/tipos";

const PILDORA = "rounded-full border px-2 py-0.5 text-base";
/** Las marcas de tono de `pages/avisos.md`, con el texto como señal y el color de apoyo. */
const MARCA: Record<Tono, string> = {
  Vencido: `${PILDORA} border-error-borde bg-error-fondo font-semibold text-error-texto`,
  "Por vencer": `${PILDORA} border-aviso-borde bg-aviso-fondo font-semibold text-aviso-texto`,
  "Recordatorio de la coordinación": `${PILDORA} border-borde-campo bg-superficie text-tinta`,
};
const BORDE: Record<Tono | "ninguno", string> = { Vencido: "border-error-borde", "Por vencer": "border-aviso-borde", "Recordatorio de la coordinación": "border-linea", ninguno: "border-linea" };

const claveDe = (d: Documento) => (d.tipo === "R17" ? `r17-${d.seccion.seccion_id}` : `r18-${d.curso.asignatura}`);

/** El documento con su curso, también cuando el número de la sección no se repite, porque el panel se abre desde cualquier pantalla. */
const lineaConCurso = (d: Documento) => lineaDelDocumento(d, d.tipo === "R17" ? new Set([d.seccion.numero]) : undefined);

type Vista = { tipo: "cargando" } | { tipo: "error" } | { tipo: "lista"; llegada: LaLlegada };

interface Props {
  usuario: Usuario;
  vigente: string | undefined;
  listo: boolean;
  alIr: (d: Documento) => void;
  /** El periodo del chat, o undefined si la cuenta no tiene «Mensajes». */
  chat?: string;
  alAbrirMensajes: (pedida?: Pedida) => void;
}

/**
 * Spec 028, FR-368 y FR-369. Lo que el panel de la campana lista: los documentos de `cargarLaLlegada` en su orden y sin tope, sin los R-18
 * que la carrera solo puede ver, cada uno con su marca de tono, su línea con el curso y la sección, un Secondary button a la pantalla donde
 * se resuelve, y su fecha y su recordatorio debajo. Si la lectura de los pasos falla, R28-031 con el botón para pedirlos otra vez.
 * Después van las conversaciones sin leer (US-396), también si los documentos fallan, y con ellas no se dice que no hay avisos.
 */
export function PanelDeAvisos({ chat, alAbrirMensajes, ...documentos }: Props) {
  const sinLeer = useSinLeer(chat);
  return (
    <>
      <Documentos {...documentos} conMensajes={sinLeer !== null} />
      {sinLeer !== null && <LineasSinLeer sinLeer={sinLeer} alAbrir={alAbrirMensajes} />}
    </>
  );
}

function Documentos({ usuario, vigente, listo, alIr, conMensajes }: Omit<Props, "chat" | "alAbrirMensajes"> & { conMensajes: boolean }) {
  const avisos = useAvisos();
  const [vista, setVista] = useState<Vista>({ tipo: "cargando" });
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    if (!listo) return;
    let vigenteAun = true;
    setVista({ tipo: "cargando" });
    cargarLaLlegada(usuario, vigente)
      .then((llegada) => vigenteAun && setVista({ tipo: "lista", llegada }))
      .catch(() => vigenteAun && setVista({ tipo: "error" }));
    return () => {
      vigenteAun = false;
    };
  }, [usuario, vigente, listo, vuelta]);

  const pendientes = vista.tipo === "lista" && vista.llegada.estado.tipo === "pasos" ? vista.llegada.estado.pendientes : [];
  const pasos = unirLosAvisos(
    pendientes.filter((d) => !(d.tipo === "R18" && d.carrera === true)),
    avisos,
  );
  useLecturaAlDibujar(recordatoriosDe(pasos));

  if (vista.tipo === "cargando") {
    return (
      <div role="status" aria-busy="true" className="mt-3 flex flex-col gap-3">
        <span className="sr-only">Cargando</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 rounded-sm bg-linea motion-safe:animate-pulse forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]" />
        ))}
      </div>
    );
  }
  if (vista.tipo === "error") {
    return (
      <Mensaje tipo="error">
        <p>{FALLA_DE_LOS_AVISOS}</p>
        <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => setVuelta((v) => v + 1)}>
          {VOLVER_A_CARGAR_LOS_AVISOS}
        </button>
      </Mensaje>
    );
  }
  if (pasos.length === 0) {
    return conMensajes ? null : (
      <p data-vacio className="mt-3 text-base text-tinta">
        {SIN_AVISOS}
      </p>
    );
  }
  const constancia = primeroRecordado(pasos);
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {pasos.map((p, i) => (
        <li key={claveDe(p.documento)}>
          <Aviso paso={p} constancia={i === constancia} alIr={alIr} />
        </li>
      ))}
    </ul>
  );
}

/** Inline notification de `pages/avisos.md`: caja de 1 px con borde completo, sin barra lateral. */
function Aviso({ paso, constancia, alIr }: { paso: PasoConAviso; constancia: boolean; alIr: (d: Documento) => void }) {
  const tono = tonoDe(paso);
  const { documento } = paso;
  return (
    <div data-aviso={claveDe(documento)} className={`rounded-sm border ${BORDE[tono ?? "ninguno"]} p-3`}>
      <div className="flex flex-wrap items-center gap-2">
        {tono !== null && <span className={MARCA[tono]}>{tono}</span>}
        <p className="text-base text-tinta">{lineaConCurso(documento)}</p>
      </div>
      <button type="button" className={`mt-2 ${botonSecundarioLegible}`} onClick={() => alIr(documento)}>
        {tituloDelPaso(documento)}
      </button>
      <FechaYRecordatorio paso={paso} constancia={constancia} />
    </div>
  );
}
