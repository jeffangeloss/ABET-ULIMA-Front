import { useEffect, useId, useRef, useState } from "react";
import { botonLegible, botonSecundarioLegible, tarjeta } from "./estilos";
import { Mensaje } from "./Mensaje";
import { ErrorApi } from "../servicios/api";
import { fechaEscrita } from "../servicios/avisos";
import {
  CAMBIAR_FECHA,
  CANCELAR,
  FECHA_FUERA_DE_RANGO,
  FECHA_VENCIDA_PARA_LA_COORDINACION,
  FIJAR_FECHA,
  fijarFechaDeLaCarrera,
  GUARDAR_FECHA,
  LA_FECHA_SOLO_RECUERDA,
  obtenerFechaDeLaCarrera,
  QUITAR_FECHA,
  tituloDeLaFecha,
  type FechaDelRegistro,
} from "../servicios/recordatorios";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";
const PILDORA = "font-semibold rounded-full border px-2 py-0.5 text-base";
/** El selector de la fecha: el campo del sistema con letra de 16 px y 44 px de alto, escrito completo para que un cambio de `campo` no lo rompa en silencio. */
const CAMPO =
  "mt-1 block min-h-11 w-full rounded-sm border border-borde-campo bg-superficie px-3 py-2 text-base text-tinta " +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco";
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/**
 * Spec 028, FR-361 y FR-371. La fecha límite del registro con su estado, sin negrita ni color como única señal. «Vencido» y «Por vencer»
 * son las marcas de tono de `pages/avisos.md`, y una fecha vencida lleva R28-025 al lado. Es la tarjeta de solo lectura que ve la
 * coordinación del curso y la base de la que edita la coordinación de la carrera.
 */
export function TarjetaDeLaFecha({
  titulo,
  fecha,
  anidada = false,
  refTitulo,
  children,
}: {
  titulo: string;
  fecha: FechaDelRegistro | null;
  anidada?: boolean;
  refTitulo?: React.Ref<HTMLHeadingElement>;
  children?: React.ReactNode;
}) {
  const idTitulo = useId();
  return (
    <section aria-labelledby={idTitulo} data-componente="fecha-limite" className={anidada ? "mt-3 rounded-sm border border-linea bg-papel p-3" : tarjeta}>
      <h3 id={idTitulo} ref={refTitulo} tabIndex={-1} className="font-titulo text-base font-semibold text-tinta">
        {titulo}
      </h3>
      {fecha && <FechaConEstado fecha={fecha} />}
      {children}
    </section>
  );
}

/** La fecha escrita 30/12/2026 y, según su estado, su marca y R28-025. */
export function FechaConEstado({ fecha }: { fecha: FechaDelRegistro }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-tinta">
      <span data-fecha="">{fechaEscrita(fecha.fecha)}</span>
      {fecha.estado === "VENCIDA" && <span className={`${PILDORA} border-error-borde bg-error-fondo text-error-texto`}>Vencido</span>}
      {fecha.estado === "CERCA" && <span className={`${PILDORA} border-aviso-borde bg-aviso-fondo text-aviso-texto`}>Por vencer</span>}
      {fecha.estado === "VENCIDA" && <span>{FECHA_VENCIDA_PARA_LA_COORDINACION}</span>}
    </p>
  );
}

type Vista = { tipo: "cargando" } | { tipo: "ausente" } | { tipo: "error"; detalle: string } | { tipo: "lista"; fecha: FechaDelRegistro | null };

const detalleDe = (e: unknown) => (e instanceof ErrorApi && e.detail !== "" ? e.detail : MSG_NO_RESPONDE);

/**
 * Spec 028, US-389 y FR-371. La tarjeta de la fecha de una carrera de `alcance.carreras`, con su formulario de tres campos. Pide la ruta 38
 * por GET, la fija o la quita por PUT y dice el `detail` de un rechazo sin reescribirlo y sin perder lo elegido. Con un 404 la ruta no
 * existe en ese Back y la tarjeta no se dibuja.
 */
export function FechaDeLaCarrera({ periodo, carrera, conCodigo, soloLectura = false, cerrada = false, alAbrir }: {
  periodo: string;
  carrera: string;
  conCodigo: boolean;
  soloLectura?: boolean;
  /** Spec 028, FR-386. P7 abre una sola cosa a la vez: con una conversación abierta el formulario se cierra, y al abrirse avisa. */
  cerrada?: boolean;
  alAbrir?: () => void;
}) {
  const [vista, setVista] = useState<Vista>({ tipo: "cargando" });
  const [abierto, setAbierto] = useState(false);
  const [dia, setDia] = useState("");
  const [mes, setMes] = useState("");
  const [anio, setAnio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const idDia = useId();
  const idMes = useId();
  const idAnio = useId();
  const idError = useId();
  const enCurso = useRef(0);
  const primerCampo = useRef<HTMLSelectElement>(null);
  const botonDeAbrir = useRef<HTMLButtonElement>(null);
  /** Qué hacer con el foco cuando el formulario se abre o se cierra por la persona. Guardar lo manda al título. */
  const moverFoco = useRef<"al formulario" | "al botón" | null>(null);

  useEffect(() => {
    if (moverFoco.current === "al formulario") primerCampo.current?.focus();
    if (moverFoco.current === "al botón") botonDeAbrir.current?.focus();
    moverFoco.current = null;
  }, [abierto]);

  useEffect(() => {
    if (cerrada) setAbierto(false);
  }, [cerrada]);

  useEffect(() => {
    let vigente = true;
    setVista({ tipo: "cargando" });
    obtenerFechaDeLaCarrera(periodo, carrera)
      .then((fecha) => vigente && setVista({ tipo: "lista", fecha }))
      .catch((e: unknown) => vigente && setVista(e instanceof ErrorApi && e.status === 404 ? { tipo: "ausente" } : { tipo: "error", detalle: detalleDe(e) }));
    return () => {
      vigente = false;
    };
  }, [periodo, carrera]);

  const nombre = tituloDeLaFecha(conCodigo ? carrera : undefined);
  if (vista.tipo === "ausente") return null;
  if (vista.tipo === "cargando") {
    return (
      <div role="status" aria-busy="true" className={`${tarjeta} mb-4`}>
        <span className="sr-only">Cargando</span>
        <div className="h-6 w-48 rounded-sm bg-papel motion-safe:animate-pulse forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]" />
        <div className="mt-2 h-11 w-56 rounded-sm bg-papel motion-safe:animate-pulse forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]" />
      </div>
    );
  }
  if (vista.tipo === "error") {
    return (
      <div className="mb-4">
        <TarjetaDeLaFecha titulo={nombre} fecha={null}>
          <Mensaje tipo="error">{vista.detalle}</Mensaje>
        </TarjetaDeLaFecha>
      </div>
    );
  }

  const fecha = vista.fecha;
  // Las opciones del año salen del año del día de hoy y del siguiente, porque la fecha cabe en 180 días, y del año de la fecha guardada.
  // El estado y los días los da siempre el Back.
  const hoy = new Date().getFullYear();
  const anios = [...new Set([hoy, hoy + 1, ...(fecha ? [Number(fecha.fecha.slice(0, 4))] : [])])].sort((a, b) => a - b);

  function abrir() {
    const [a = "", m = "", d = ""] = fecha ? fecha.fecha.split("-") : [];
    setAnio(a === "" ? "" : String(Number(a)));
    setMes(m === "" ? "" : String(Number(m)));
    setDia(d === "" ? "" : String(Number(d)));
    setError(null);
    moverFoco.current = "al formulario";
    setAbierto(true);
    alAbrir?.();
  }

  async function aplicar(valor: string | null) {
    const llamada = ++enCurso.current;
    setGuardando(true);
    setError(null);
    try {
      const nueva = await fijarFechaDeLaCarrera(periodo, carrera, valor);
      if (llamada !== enCurso.current) return;
      setVista({ tipo: "lista", fecha: nueva });
      setAbierto(false);
      setGuardando(false);
      // Tras guardar el foco va al título de la tarjeta (pages/avisos.md, sección 4).
      setTimeout(() => titulo.current?.focus(), 0);
    } catch (e) {
      if (llamada !== enCurso.current) return;
      setError(detalleDe(e));
      setGuardando(false);
      setTimeout(() => (abierto ? primerCampo : botonDeAbrir).current?.focus(), 0);
    }
  }

  function guardar() {
    if (dia === "" || mes === "" || anio === "") {
      setError(FECHA_FUERA_DE_RANGO);
      return;
    }
    void aplicar(`${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`);
  }

  const cuerpo = (
    <>
      <p className="mt-2 max-w-prose text-base text-tinta-suave">{LA_FECHA_SOLO_RECUERDA}</p>
      {!abierto && !soloLectura && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" ref={botonDeAbrir} className={botonSecundarioLegible} onClick={abrir} disabled={guardando}>
            {fecha ? CAMBIAR_FECHA : FIJAR_FECHA}
          </button>
          {fecha && (
            <button type="button" className={botonSecundarioLegible} onClick={() => void aplicar(null)} disabled={guardando}>
              {QUITAR_FECHA}
            </button>
          )}
        </div>
      )}
      {abierto && !soloLectura && (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            guardar();
          }}
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-24">
              <label htmlFor={idDia} className="text-sm font-medium text-tinta">
                Día
              </label>
              <select id={idDia} ref={primerCampo} className={CAMPO} aria-invalid={error !== null} aria-describedby={error !== null ? idError : undefined} value={dia} onChange={(e) => setDia(e.target.value)}>
                <option value="">—</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i + 1} value={String(i + 1)}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-40">
              <label htmlFor={idMes} className="text-sm font-medium text-tinta">
                Mes
              </label>
              <select id={idMes} className={CAMPO} aria-invalid={error !== null} aria-describedby={error !== null ? idError : undefined} value={mes} onChange={(e) => setMes(e.target.value)}>
                <option value="">—</option>
                {MESES.map((m, i) => (
                  <option key={m} value={String(i + 1)}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-28">
              <label htmlFor={idAnio} className="text-sm font-medium text-tinta">
                Año
              </label>
              <select id={idAnio} className={CAMPO} aria-invalid={error !== null} aria-describedby={error !== null ? idError : undefined} value={anio} onChange={(e) => setAnio(e.target.value)}>
                <option value="">—</option>
                {anios.map((a) => (
                  <option key={a} value={String(a)}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="submit" className={botonLegible} disabled={guardando}>
              {GUARDAR_FECHA}
            </button>
            <button type="button" className={botonSecundarioLegible} disabled={guardando}
              onClick={() => {
                moverFoco.current = "al botón";
                setError(null);
                setAbierto(false);
              }}
            >
              {CANCELAR}
            </button>
          </div>
        </form>
      )}
      <div id={idError}>{error !== null && <Mensaje tipo="error">{error}</Mensaje>}</div>
    </>
  );

  return (
    <div className="mb-4">
      <TarjetaDeLaFecha titulo={nombre} fecha={fecha} refTitulo={titulo}>
        {cuerpo}
      </TarjetaDeLaFecha>
    </div>
  );
}
