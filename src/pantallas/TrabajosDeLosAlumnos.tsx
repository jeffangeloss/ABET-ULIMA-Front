import { useEffect, useId, useMemo, useRef, useState, type DragEvent } from "react";
import { Espera } from "../componentes/Espera";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { boton, botonSecundario, campo, tarjeta } from "../componentes/estilos";
import { ErrorApi, guardarRevisionDeTrabajos, obtenerTrabajos } from "../servicios/api";
import { guardarArchivo } from "../servicios/archivo";
import {
  avisosDeCoherencia,
  calcularCuentas,
  cuerpoDeLaRevision,
  frasesDelEstado,
  textoDeLaCuenta,
  textoDeNivelParcial,
  textoDeQuienFalta,
  TEXTO_COMPLETO,
  TEXTO_INCOMPLETO,
} from "../servicios/cuentas_trabajos";
import {
  armarPaquete,
  comoAsignacion,
  leerArchivos,
  MOTIVOS,
  nombreDelPaquete,
  recuperarAsignacion,
  SIN_HUELLAS,
  type ArchivoAsignado,
  type EntradaArchivo,
  type Rechazo,
} from "../servicios/paquete_trabajos";
import type { ModoDePieza, PiezaDePlantilla, TrabajosDeSeccion } from "../servicios/tipos";

// Spec 027, P14 «Trabajos de los alumnos» (US-368 a US-379). Los textos salen de R27-001 a R27-030 de la spec 020, y las piezas, de
// design-system/abet-ulima/pages/trabajos.md. Lo asignado vive solo en la memoria de esta pestaña: nada de este archivo usa el
// almacenamiento del navegador ni manda un archivo, una huella, un nombre o un código en una petición (FR-333).

const TITULO = "Trabajos de los alumnos";
const ESPERA = "Cargando los evaluados de la sección…";
const SIN_EXPORT = "La sección todavía no tiene un export publicado. Publíquelo antes de juntar los trabajos.";
const AVISO_PRIVACIDAD = "Los archivos no salen de su computadora. El sistema guarda solo cuántos evaluados tienen su trabajo.";
const AVISO_DE_SALIDA = "Lo asignado vive solo en esta pestaña. Si sale sin descargar los trabajos ordenados, se pierde.";
const SIN_EVALUADOS = "La sección no tiene alumnos evaluados, así que no hay trabajos que juntar.";
const LEYENDO = "Leyendo los archivos…";
const PREPARANDO = "Preparando los trabajos ordenados…";
const GUARDANDO = "Guardando el avance…";
const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";
const MODO: Record<ModoDePieza, string> = { ALUMNO: "Un archivo por alumno", GRUPO: "Un archivo por grupo", LIBRE: "Libre" };

/** Un archivo de la lista con su asignación, que es lo único que P14 guarda de él. */
interface ArchivoEnLista {
  entrada: EntradaArchivo;
  /** El `orden` de su pieza. */
  orden: number;
  codigos: string[];
}

type Carga = { fase: "espera" } | { fase: "listo"; datos: TrabajosDeSeccion } | { fase: "sin-export" } | { fase: "error"; detail: string };

type Aviso = { tipo: "error" | "aviso" | "confirmacion"; texto: string; reabrir?: boolean };

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco";
const enlaceDeTexto = `inline-flex min-h-11 items-center text-sm font-semibold text-institucional underline ${foco}`;

/** «.pdf, .doc o .docx», los tipos de una pieza como los lee la persona. */
function tiposEscritos(tipos: readonly string[]): string {
  const con = tipos.map((t) => `.${t}`);
  return con.length <= 1 ? con.join("") : `${con.slice(0, -1).join(", ")} o ${con[con.length - 1]}`;
}

function textoDeError(e: unknown): string {
  return e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE;
}

export function TrabajosDeLosAlumnos({ seccionId, alIrASecciones }: { seccionId: number; alIrASecciones: () => void }) {
  const prefijo = useId();
  const [carga, setCarga] = useState<Carga>({ fase: "espera" });
  const [archivos, setArchivos] = useState<ArchivoEnLista[]>([]);
  const [leyendo, setLeyendo] = useState(false);
  const [rechazos, setRechazos] = useState<Rechazo[]>([]);
  const [sinHuellas, setSinHuellas] = useState(false);
  const [sobreLaZona, setSobreLaZona] = useState(false);
  const [recuperacion, setRecuperacion] = useState<Aviso[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [resultadoDelGuardado, setResultadoDelGuardado] = useState<Aviso | null>(null);
  const [armando, setArmando] = useState(false);
  const [errorDelPaquete, setErrorDelPaquete] = useState<string | null>(null);
  /** Sube con cada cambio de la asignación, y `descargada` guarda la versión que ya salió en un paquete. */
  const [version, setVersion] = useState(0);
  const [descargada, setDescargada] = useState(-1);

  const idsDeArchivo = useRef(0);
  const huellas = useRef(new Set<string>());
  const botonDeDescarga = useRef<HTMLButtonElement>(null);
  const encabezadoDeArchivos = useRef<HTMLHeadingElement>(null);
  const estabaArmando = useRef(false);
  const ultimoPedido = useRef(0);

  /** Pide la ruta 32. Un pedido que ya no es el último, o que llega con la pantalla desmontada, no cambia nada. */
  function pedir() {
    const mio = ++ultimoPedido.current;
    setCarga({ fase: "espera" });
    obtenerTrabajos(seccionId).then(
      (datos) => {
        if (mio !== ultimoPedido.current) return;
        setCarga({ fase: "listo", datos });
        // Tras «Volver a abrir la pantalla», lo asignado sigue, y se queda solo con lo que el export y la plantilla de hoy admiten.
        const codigos = new Set(datos.evaluados.map((e) => e.codigo));
        const primera = datos.plantilla.piezas[0]?.orden ?? 1;
        const ordenes = new Set(datos.plantilla.piezas.map((p) => p.orden));
        setArchivos((previos) => previos.map((a) => ({ ...a, orden: ordenes.has(a.orden) ? a.orden : primera, codigos: a.codigos.filter((c) => codigos.has(c)) })));
      },
      (e: unknown) => {
        if (mio !== ultimoPedido.current) return;
        if (e instanceof ErrorApi && e.status === 409) setCarga({ fase: "sin-export" });
        else setCarga({ fase: "error", detail: textoDeError(e) });
      },
    );
  }

  useEffect(() => {
    pedir();
    return () => {
      ultimoPedido.current += 1;
    };
  }, [seccionId]);

  const datos = carga.fase === "listo" ? carga.datos : null;
  const evaluados = useMemo(() => datos?.evaluados ?? [], [datos]);
  const piezas = useMemo(() => datos?.plantilla.piezas ?? [], [datos]);
  const asignaciones = useMemo(() => archivos.map(comoAsignacion), [archivos]);
  const cuentas = useMemo(() => calcularCuentas(evaluados, piezas, asignaciones), [evaluados, piezas, asignaciones]);
  const avisos = useMemo(() => avisosDeCoherencia(evaluados, piezas, asignaciones), [evaluados, piezas, asignaciones]);

  // US-379. Mientras haya algo asignado que no salió en un paquete, el navegador pide confirmar antes de cerrar la pestaña.
  const hayAsignado = archivos.some((a) => a.codigos.length > 0);
  const sinDescargar = hayAsignado && version !== descargada;
  useEffect(() => {
    if (!sinDescargar) return;
    const alSalir = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", alSalir);
    return () => window.removeEventListener("beforeunload", alSalir);
  }, [sinDescargar]);

  // El botón deshabilitado pierde el foco. Al terminar de armar el paquete vuelve a él si nadie lo llevó a otro lugar.
  useEffect(() => {
    const terminoDeArmar = estabaArmando.current && !armando;
    estabaArmando.current = armando;
    if (terminoDeArmar && (document.activeElement === document.body || document.activeElement === null)) botonDeDescarga.current?.focus();
  }, [armando]);

  /** Aplica un cambio a la asignación y marca que el paquete descargado, si lo hay, ya no es el de ahora. */
  function cambiar(fn: (previos: ArchivoEnLista[]) => ArchivoEnLista[]) {
    setArchivos(fn);
    setVersion((v) => v + 1);
  }

  async function leer(elegidos: File[]) {
    if (elegidos.length === 0 || datos === null) return;
    setLeyendo(true);
    setRecuperacion([]);
    try {
      const resultado = await leerArchivos(
        elegidos.map((f) => ({ nombre: f.name, blob: f })),
        { huellasConocidas: huellas.current, siguienteId: () => `a${++idsDeArchivo.current}` },
      );
      setSinHuellas(resultado.sinHuellas);
      setRechazos(resultado.rechazos);
      if (resultado.entradas.length > 0) {
        for (const e of resultado.entradas) huellas.current.add(e.huella);
        const primera = piezas[0]?.orden ?? 1;
        setArchivos((previos) => [...previos, ...resultado.entradas.map((entrada) => ({ entrada, orden: primera, codigos: [] }))]);
      }
    } finally {
      setLeyendo(false);
    }
  }

  function alSoltar(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setSobreLaZona(false);
    void leer(Array.from(e.dataTransfer.files));
  }

  function quitar(id: string) {
    const quitado = archivos.find((a) => a.entrada.id === id);
    if (quitado) huellas.current.delete(quitado.entrada.huella);
    cambiar((previos) => previos.filter((a) => a.entrada.id !== id));
    encabezadoDeArchivos.current?.focus();
  }

  function marcar(id: string, codigo: string, marcado: boolean) {
    cambiar((previos) =>
      previos.map((a) => {
        if (a.entrada.id !== id) return a;
        const con = new Set(a.codigos);
        if (marcado) con.add(codigo);
        else con.delete(codigo);
        // Siempre en el orden de la ruta 32, así que el mismo conjunto marcado en otro orden es el mismo trabajo.
        return { ...a, codigos: evaluados.filter((e) => con.has(e.codigo)).map((e) => e.codigo) };
      }),
    );
  }

  async function recuperar(indice: File | undefined) {
    if (!indice || datos === null) return;
    try {
      const r = recuperarAsignacion(
        archivos.map((a) => a.entrada),
        new Uint8Array(await indice.arrayBuffer()),
        { seccion: datos.numero, carga: datos.carga_id, evaluados: evaluados.map((e) => e.codigo), piezas },
      );
      if (r.tipo === "OTRA_SECCION") {
        setRecuperacion([{ tipo: "error", texto: "El índice es de otra sección." }]);
      } else if (r.tipo === "OTRA_CARGA") {
        setRecuperacion([{ tipo: "aviso", texto: "El índice es de un export anterior. Asigne los archivos de nuevo." }]);
      } else {
        const porId = new Map(r.archivos.map((a) => [a.id, a]));
        cambiar((previos) => previos.map((a) => (porId.has(a.entrada.id) ? { ...a, orden: porId.get(a.entrada.id)!.orden, codigos: porId.get(a.entrada.id)!.codigos } : a)));
        setRecuperacion([
          { tipo: "confirmacion", texto: r.archivos.length === 1 ? "Se recuperó 1 archivo." : `Se recuperaron ${r.archivos.length} archivos.` },
          ...(r.sinCoincidencia.length > 0 ? [{ tipo: "aviso" as const, texto: r.sinCoincidencia.length === 1 ? "1 archivo no coincide con el índice y queda sin asignar." : `${r.sinCoincidencia.length} archivos no coinciden con el índice y quedan sin asignar.` }] : []),
        ]);
      }
    } catch {
      setRecuperacion([{ tipo: "error", texto: MOTIVOS.ILEGIBLE }]);
    }
  }

  async function guardar() {
    if (guardando || datos === null) return;
    setGuardando(true);
    setResultadoDelGuardado(null);
    try {
      const r = await guardarRevisionDeTrabajos(seccionId, cuerpoDeLaRevision(datos.carga_id, datos.plantilla.plantilla_id, cuentas));
      setResultadoDelGuardado({ tipo: "confirmacion", texto: `Avance guardado. La coordinación ve ${r.ligados} de ${r.evaluados} evaluados con su trabajo.` });
    } catch (e) {
      setResultadoDelGuardado({ tipo: "error", texto: textoDeError(e), reabrir: e instanceof ErrorApi && e.status === 409 });
    } finally {
      setGuardando(false);
    }
  }

  async function descargar() {
    if (armando || datos === null) return;
    setArmando(true);
    setErrorDelPaquete(null);
    const delPaquete = version;
    try {
      const asignados: ArchivoAsignado[] = archivos.map((a) => ({ entrada: a.entrada, orden: a.orden, codigos: a.codigos }));
      const { blob } = await armarPaquete({
        seccion: datos.numero,
        carga: datos.carga_id,
        pi: datos.pi,
        asignatura: datos.asignatura,
        periodo: datos.periodo,
        evaluados,
        piezas,
        archivos: asignados,
      });
      guardarArchivo(blob, nombreDelPaquete(datos.asignatura.codigo, datos.numero, datos.periodo));
      setDescargada(delPaquete);
    } catch {
      setErrorDelPaquete(MOTIVOS.ILEGIBLE);
    } finally {
      setArmando(false);
    }
  }

  return (
    <>
      <Titulo>{TITULO}</Titulo>
      {carga.fase === "espera" && <Espera>{ESPERA}</Espera>}
      {carga.fase === "sin-export" && (
        <>
          <Mensaje tipo="aviso">{SIN_EXPORT}</Mensaje>
          <button type="button" className={botonSecundario} onClick={alIrASecciones}>
            Ir a Mis secciones
          </button>
        </>
      )}
      {carga.fase === "error" && <Mensaje tipo="error">{carga.detail}</Mensaje>}
      {datos !== null && (
        <div className="space-y-6">
          <div>
            <p className="text-base text-tinta-suave">{`${datos.asignatura.codigo} ${datos.asignatura.nombre}, sección ${datos.numero}, ${datos.periodo}.`}</p>
            <p className="mt-2 text-sm text-tinta-suave">{AVISO_PRIVACIDAD}</p>
            <p className="mt-1 text-sm text-tinta-suave">{AVISO_DE_SALIDA}</p>
          </div>

          <PiezasDelCurso piezas={piezas} />

          {evaluados.length === 0 ? (
            <Mensaje tipo="aviso">{SIN_EVALUADOS}</Mensaje>
          ) : (
            <>
              <section aria-labelledby={`${prefijo}-archivos`} className={tarjeta}>
                <h2 id={`${prefijo}-archivos`} ref={encabezadoDeArchivos} tabIndex={-1} className="mb-2 font-titulo text-seccion font-semibold text-tinta outline-none">
                  Archivos
                </h2>
                <ZonaDeArchivos
                  sinArchivos={archivos.length === 0}
                  sobre={sobreLaZona}
                  alCambiarSobre={setSobreLaZona}
                  alSoltar={alSoltar}
                  alElegir={(f) => void leer(f)}
                  alRecuperar={(f) => void recuperar(f)}
                />
                <p role="status" className="mt-2 text-sm text-tinta-suave">
                  {leyendo ? LEYENDO : ""}
                </p>
                {sinHuellas && <Mensaje tipo="error">{SIN_HUELLAS}</Mensaje>}
                {rechazos.length > 0 && (
                  <Mensaje tipo="error">
                    <ul className="space-y-1">
                      {rechazos.map((r, i) => (
                        <li key={`${r.etiqueta}-${r.motivo}-${i}`}>
                          <span className="font-semibold tabular-nums">{r.etiqueta}</span> <span>{r.motivo}</span>
                        </li>
                      ))}
                    </ul>
                  </Mensaje>
                )}
                {recuperacion.map((a) => (
                  <Mensaje key={a.texto} tipo={a.tipo}>
                    {a.texto}
                  </Mensaje>
                ))}
                {archivos.length > 0 && (
                  <ul className="mt-4 space-y-3">
                    {archivos.map((a) => (
                      <TarjetaDeArchivo
                        key={a.entrada.id}
                        archivo={a}
                        piezas={piezas}
                        evaluados={evaluados.map((e) => e.codigo)}
                        avisos={avisos.filter((x) => x.archivoId === a.entrada.id).map((x) => x.texto)}
                        alElegirPieza={(orden) => cambiar((previos) => previos.map((p) => (p.entrada.id === a.entrada.id ? { ...p, orden } : p)))}
                        alMarcar={(codigo, marcado) => marcar(a.entrada.id, codigo, marcado)}
                        alQuitar={() => quitar(a.entrada.id)}
                      />
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby={`${prefijo}-como-va`} className={tarjeta}>
                <h2 id={`${prefijo}-como-va`} className="mb-2 font-titulo text-seccion font-semibold text-tinta">
                  Cómo va
                </h2>
                <div role="status" aria-atomic="true" data-componente="como-va" className="space-y-1">
                  <p className="text-base font-semibold text-tinta">{textoDeLaCuenta(cuentas)}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cuentas.completa ? "bg-hecho-fondo text-hecho-texto" : "bg-ahora-fondo text-ahora-texto"}`}
                    >
                      {cuentas.completa ? TEXTO_COMPLETO : TEXTO_INCOMPLETO}
                    </span>
                    {frasesDelEstado(cuentas).map((f) => (
                      <span key={f} className="text-sm text-tinta">
                        {f}
                      </span>
                    ))}
                  </div>
                  {textoDeQuienFalta(cuentas.sinTrabajo) && <p className="text-sm text-tinta">{textoDeQuienFalta(cuentas.sinTrabajo)}</p>}
                  {textoDeNivelParcial(cuentas.conNivelParcial) && <p className="text-sm text-tinta-suave">{textoDeNivelParcial(cuentas.conNivelParcial)}</p>}
                </div>
              </section>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <button ref={botonDeDescarga} type="button" className={boton} disabled={armando} onClick={() => void descargar()}>
                    {armando ? PREPARANDO : "Descargar los trabajos ordenados"}
                  </button>
                  <button type="button" className={botonSecundario} disabled={guardando} onClick={() => void guardar()}>
                    {guardando ? GUARDANDO : "Guardar el avance"}
                  </button>
                </div>
                {/* Un botón deshabilitado pierde el foco, así que una región de estado dice el cambio a quien usa un lector de pantalla. */}
                <p role="status" className="sr-only">
                  {armando ? PREPARANDO : guardando ? GUARDANDO : ""}
                </p>
                {errorDelPaquete !== null && <Mensaje tipo="error">{errorDelPaquete}</Mensaje>}
                {resultadoDelGuardado !== null && (
                  <div>
                    <Mensaje tipo={resultadoDelGuardado.tipo}>{resultadoDelGuardado.texto}</Mensaje>
                    {resultadoDelGuardado.reabrir && (
                      <button type="button" className={botonSecundario} onClick={pedir}>
                        Volver a abrir la pantalla
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

/** «Qué pide su curso»: una lista de descripción con una pieza por término. */
function PiezasDelCurso({ piezas }: { piezas: readonly PiezaDePlantilla[] }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={tarjeta}>
      <h2 id={id} className="mb-2 font-titulo text-seccion font-semibold text-tinta">
        Qué pide su curso
      </h2>
      <dl className="space-y-2">
        {piezas.map((p) => (
          <div key={p.orden}>
            <dt className="font-semibold text-tinta">{p.rotulo}</dt>
            <dd className="text-sm text-tinta-suave">{`${tiposEscritos(p.tipos)}. ${p.obligatoria ? "Obligatoria" : "Opcional"}. ${MODO[p.modo]}.`}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** La zona punteada de SubirExport: botón visible, soltar archivos y los dos controles nativos ocultos a la vista pero con su foco. */
function ZonaDeArchivos({
  sinArchivos,
  sobre,
  alCambiarSobre,
  alSoltar,
  alElegir,
  alRecuperar,
}: {
  sinArchivos: boolean;
  sobre: boolean;
  alCambiarSobre: (sobre: boolean) => void;
  alSoltar: (e: DragEvent<HTMLDivElement>) => void;
  alElegir: (archivos: File[]) => void;
  alRecuperar: (indice: File | undefined) => void;
}) {
  const elegir = useRef<HTMLInputElement>(null);
  const recuperar = useRef<HTMLInputElement>(null);
  const alAbrir = (e: { currentTarget: HTMLInputElement }) => {
    // Vacía el campo al abrir el diálogo, para que elegir otra vez el mismo archivo dispare «change».
    e.currentTarget.value = "";
  };
  return (
    <div>
      <input
        ref={elegir}
        type="file"
        multiple
        aria-label="Elegir archivos"
        className="peer sr-only"
        onClick={alAbrir}
        onChange={(e) => alElegir(Array.from(e.target.files ?? []))}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          alCambiarSobre(true);
        }}
        onDragLeave={() => alCambiarSobre(false)}
        onDrop={alSoltar}
        className={`flex flex-wrap items-center gap-3 rounded-tarjeta border border-dashed ${sobre ? "border-foco" : "border-borde-campo"} bg-superficie p-3 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foco`}
      >
        <button type="button" tabIndex={-1} aria-hidden="true" className={botonSecundario} onClick={() => elegir.current?.click()}>
          Elegir archivos
        </button>
        {sinArchivos && <span className="min-w-0 text-sm text-tinta">Ningún archivo elegido</span>}
        <span className="min-w-0 text-sm text-tinta-suave">También puede soltarlos aquí, sueltos o en un .zip.</span>
      </div>
      <input
        ref={recuperar}
        type="file"
        accept=".csv"
        aria-label="Recuperar con el índice"
        className="peer sr-only"
        onClick={alAbrir}
        onChange={(e) => alRecuperar(e.target.files?.[0])}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foco">
        <button type="button" tabIndex={-1} aria-hidden="true" className={botonSecundario} onClick={() => recuperar.current?.click()}>
          Recuperar con el índice
        </button>
      </div>
    </div>
  );
}

function TarjetaDeArchivo({
  archivo,
  piezas,
  evaluados,
  avisos,
  alElegirPieza,
  alMarcar,
  alQuitar,
}: {
  archivo: ArchivoEnLista;
  piezas: readonly PiezaDePlantilla[];
  evaluados: readonly string[];
  avisos: readonly string[];
  alElegirPieza: (orden: number) => void;
  alMarcar: (codigo: string, marcado: boolean) => void;
  alQuitar: () => void;
}) {
  const id = useId();
  const { etiqueta, huella } = archivo.entrada;
  const marcados = new Set(archivo.codigos);
  return (
    <li className={tarjeta}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-tinta">{etiqueta}</h3>
        <span className="text-sm text-tinta-suave tabular-nums">
          <span className="sr-only">Huella </span>
          <span>{huella.slice(0, 8)}</span>
        </span>
      </div>
      <div className="mt-3">
        <label htmlFor={`${id}-pieza`} className="text-sm font-semibold text-tinta">
          Pieza
        </label>
        <select
          id={`${id}-pieza`}
          className={`${campo} max-w-xs`}
          aria-label={`Pieza del archivo ${etiqueta}`}
          value={archivo.orden}
          onChange={(e) => alElegirPieza(Number(e.target.value))}
        >
          {piezas.map((p) => (
            <option key={p.orden} value={p.orden}>
              {p.rotulo}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="mt-3">
        <legend className="text-sm font-semibold text-tinta">Evaluados de este archivo</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {evaluados.map((codigo) => (
            <label key={codigo} className="flex min-h-11 items-center gap-2 rounded-sm border border-linea px-3 text-sm font-medium tabular-nums text-tinta">
              <input
                type="checkbox"
                className={`size-6 shrink-0 accent-institucional ${foco}`}
                aria-label={`${codigo}, archivo ${etiqueta}`}
                checked={marcados.has(codigo)}
                onChange={(e) => alMarcar(codigo, e.target.checked)}
              />
              {codigo}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-1 text-sm text-tinta-suave">{archivo.codigos.length === 1 ? "1 marcado" : `${archivo.codigos.length} marcados`}</p>
      {avisos.map((texto) => (
        <Mensaje key={texto} tipo="aviso">
          {texto}
        </Mensaje>
      ))}
      <button type="button" className={enlaceDeTexto} aria-label={`Quitar archivo ${etiqueta}`} onClick={alQuitar}>
        Quitar archivo
      </button>
    </li>
  );
}
