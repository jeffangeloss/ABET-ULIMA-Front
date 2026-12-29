// Spec 011, AD-240. La envoltura de P8, P9 y P10: pide la ruta 28, muestra la espera y los errores con su texto de la API, el selector
// de carrera cuando el alcance trae más de una y el mensaje de un tablero sin filas. El título queda fuera del lienzo. La carrera
// y lo elegido en cada pantalla se guardan en la memoria de App (AD-242) y se reponen al volver.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { VistaDelTablero } from "../../servicios/rotulos";
import { ErrorApi } from "../../servicios/api";
import { memoriaVacia, type Guardado, type MemoriaDelTablero, type PantallaDelTablero as Pantalla } from "../../servicios/memoria_tablero";
import type { Estado } from "../../servicios/segmentadores";
import { CursoSinCargas, obtenerTablero, obtenerTableroDelCurso, tieneElCurso, type RespuestaTablero } from "../../servicios/tablero";
import { botonSecundario } from "../estilos";
import { Espera } from "../Espera";
import { Mensaje } from "../Mensaje";
import { Titulo } from "../Titulo";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

type Carga = { tipo: "cargando" } | { tipo: "error"; mensaje: string } | { tipo: "listo"; datos: RespuestaTablero; contexto: ContextoDelTablero };

/**
 * ABET-15. La carrera de una respuesta. Con alcance CURSO o SECCIONES la ruta 28 responde `carrera` en null aunque filtre por la pedida, así que
 * vale la que se pidió si está en `carreras`. Si no está, no hay carrera elegida.
 */
function carreraDe(datos: RespuestaTablero, pedida: string | undefined): string | null {
  return datos.carrera.codigo ?? datos.carreras.find((c) => c.codigo === pedida)?.codigo ?? null;
}

/** Lo que el tablero de una carrera recibe de la envoltura para empezar y para recordar. */
export interface ContextoDelTablero {
  /** El curso de P7, solo en la primera carga: tras un cambio de carrera a mano, los segmentadores empiezan de nuevo. */
  asignaturaInicial?: string;
  /** Lo que la pantalla tenía elegido con esta carrera antes de irse, si se repone. */
  repuesto?: Guardado;
  /** Anota lo elegido en la memoria de App. */
  guardar: (estado: Estado, periodoDeCabecera?: string) => void;
  /** Spec 026, AD-453. El tablero dice el título de la pantalla con las filas que dejan sus filtros, y la envoltura lo escribe. */
  titular: (titulo: string) => void;
}

export function PantallaDelTablero({
  titulo,
  tituloConCurso,
  espera,
  pantalla,
  vista = "CARRERA",
  memoria,
  asignaturaInicial,
  children,
}: {
  /** El título mientras carga o falla. Con la respuesta en pantalla, el del tablero (AD-453). */
  titulo: string;
  /** El título mientras carga o falla cuando la pantalla ya sabe al montarse que viene un curso elegido (el de P2 o el que se recuerda). Sin él, vale `titulo`. */
  tituloConCurso?: string;
  espera: string;
  pantalla: Pantalla;
  /** Spec 026. El profesor no tiene carreras que probar: un curso que no es suyo en la dirección se lee como una cuenta sin resultados. */
  vista?: VistaDelTablero;
  /** La memoria de App. Sin ella (una pantalla suelta en una prueba), la pantalla recuerda solo mientras está montada. */
  memoria?: MemoriaDelTablero;
  asignaturaInicial?: string;
  /** El tablero con los datos de la carrera. Se monta de nuevo si cambia la carrera, porque los segmentadores vuelven a empezar. */
  children: (datos: RespuestaTablero, contexto: ContextoDelTablero) => ReactNode;
}) {
  const propia = useRef<MemoriaDelTablero>(memoriaVacia());
  const recuerdo = memoria ?? propia.current;
  const [carrera, setCarrera] = useState<string | undefined>(() => recuerdo.carrera);
  const [manual, setManual] = useState(false);
  const [intento, setIntento] = useState(0);
  const [carga, setCarga] = useState<Carga>({ tipo: "cargando" });
  const [tituloVivo, setTituloVivo] = useState<string | undefined>(undefined);
  /** Las carreras de la última respuesta, que el selector conserva mientras carga y tras un error. */
  const [ultima, setUltima] = useState<{ carreras: RespuestaTablero["carreras"]; codigo: string | null } | null>(null);
  // La pantalla sabe al montarse si el tablero nace con un curso elegido: lo que repone la memoria manda sobre el curso de P2, como al armar el estado.
  const guardado = recuerdo.pantallas[pantalla];
  const repone = !manual && guardado !== undefined && guardado.carrera === (carrera ?? null);
  const conCursoElegido = !manual && (repone ? guardado.estado.elegidos.curso.length > 0 : asignaturaInicial !== undefined);
  const tituloDeCarga = conCursoElegido && tituloConCurso !== undefined ? tituloConCurso : titulo;
  const idCarrera = useId();
  const selector = useRef<HTMLSelectElement>(null);
  /** Si el selector tenía el foco al cambiar de carrera: mientras carga queda deshabilitado y el navegador puede soltarlo, así que se repone. */
  const teniaFoco = useRef(false);

  useEffect(() => {
    let vigente = true;
    setCarga({ tipo: "cargando" });
    setTituloVivo(undefined);
    const delCurso = vista !== "PROFESOR" && asignaturaInicial !== undefined && !manual && carrera === undefined;
    (delCurso ? obtenerTableroDelCurso(asignaturaInicial) : obtenerTablero(carrera))
      .then((datos) => {
        if (!vigente) return;
        const elegida = carreraDe(datos, carrera);
        const guardado = recuerdo.pantallas[pantalla];
        const repuesto = !manual && guardado !== undefined && guardado.carrera === elegida ? guardado : undefined;
        // US-399. En la vista del curso, un curso de la dirección que la carrera ya elegida no trae dejaría la pantalla vacía y sin mosaico para quitarlo.
        const sinElCurso = vista === "CURSO" && asignaturaInicial !== undefined && !tieneElCurso(datos, asignaturaInicial);
        recuerdo.carrera = elegida ?? undefined;
        // El código va tal como llega: en null, el selector sigue ofreciendo «Todas» con una carrera elegida.
        setUltima({ carreras: datos.carreras, codigo: datos.carrera.codigo });
        setCarga({
          tipo: "listo",
          datos,
          contexto: {
            asignaturaInicial: manual || sinElCurso ? undefined : asignaturaInicial,
            repuesto,
            guardar: (estado, periodoDeCabecera) => {
              recuerdo.pantallas[pantalla] = { carrera: elegida, estado, periodoDeCabecera };
            },
            titular: setTituloVivo,
          },
        });
      })
      .catch((e) => {
        if (!vigente) return;
        if (e instanceof CursoSinCargas) setUltima({ carreras: e.primera.carreras, codigo: e.primera.carrera.codigo });
        setCarga({ tipo: "error", mensaje: e instanceof ErrorApi || e instanceof CursoSinCargas ? (e instanceof ErrorApi ? e.detail : e.message) : MSG_NO_RESPONDE });
      });
    return () => {
      vigente = false;
    };
    // `manual`, `asignaturaInicial`, `pantalla` y `recuerdo` no cambian una carga ya pedida: solo la carrera y el reintento la repiten.
  }, [carrera, intento]);

  const termino = carga.tipo !== "cargando";
  useEffect(() => {
    if (termino && teniaFoco.current) {
      teniaFoco.current = false;
      selector.current?.focus();
    }
  }, [termino]);

  const datos = carga.tipo === "listo" ? carga.datos : null;
  const carreras = ultima?.carreras ?? [];
  const cargando = carga.tipo === "cargando";
  return (
    <>
      <Titulo>{carga.tipo === "listo" && tituloVivo !== undefined ? tituloVivo : tituloDeCarga}</Titulo>
      {carga.tipo === "error" && <Mensaje tipo="error">{carga.mensaje}</Mensaje>}
      {carga.tipo === "error" && (
        <button type="button" className={`${botonSecundario} mb-4`} onClick={() => setIntento((n) => n + 1)}>
          Intentar de nuevo
        </button>
      )}
      {cargando && <Espera>{espera}</Espera>}
      {carreras.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm font-medium">
          <label htmlFor={idCarrera}>Carrera</label>
          <select
            id={idCarrera}
            ref={selector}
            disabled={cargando}
            aria-busy={cargando || undefined}
            className="min-h-10 rounded-sm border border-borde-campo bg-superficie px-2 py-1 text-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco"
            value={carrera ?? ultima?.codigo ?? ""}
            onChange={(e) => {
              // Una carrera nueva es un comienzo nuevo: ni el curso de P7 ni lo elegido antes valen, y lo que otras pantallas recordaban
              // era de la carrera anterior.
              recuerdo.pantallas = {};
              teniaFoco.current = document.activeElement === e.target;
              setManual(true);
              // «Todas» borra la carrera recordada sin esperar la respuesta, por si se cambia de pantalla antes de que llegue.
              if (e.target.value === "") recuerdo.carrera = undefined;
              setCarrera(e.target.value === "" ? undefined : e.target.value);
            }}
          >
            {ultima?.codigo === null && <option value="">Todas</option>}
            {carreras.map((c) => (
              <option key={c.codigo} value={c.codigo}>
                {`${c.codigo} ${c.nombre}`.trim()}
              </option>
            ))}
          </select>
        </div>
      )}
      {carga.tipo === "listo" && <div key={datos!.carrera.codigo ?? "todas"}>{children(datos!, carga.contexto)}</div>}
    </>
  );
}
