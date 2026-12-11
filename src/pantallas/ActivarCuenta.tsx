import { useEffect, useRef, useState, type FormEvent } from "react";
import { Espera } from "../componentes/Espera";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { boton, campo, tarjeta } from "../componentes/estilos";
import { activarCuenta, consultarEnlace, ErrorApi, sesionActual } from "../servicios/api";
import type { Usuario } from "../servicios/tipos";

/** Contrato, sección 21.2. El 410 es único: la pantalla no dice por qué el enlace no sirve. */
const MSG_NO_SIRVE =
  "Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.";
const MSG_NO_COMPROBO = "No se pudo comprobar el enlace. Intente de nuevo.";
const MSG_NO_ACTIVO = "No se pudo activar la cuenta. Intente de nuevo.";
const MSG_SIN_TOKEN = "Para activar su cuenta, abra otra vez el enlace desde su correo.";
const MSG_NO_COINCIDEN = "Las dos contraseñas no coinciden.";

type Estado =
  | { tipo: "sin-token" }
  | { tipo: "comprobando" }
  | { tipo: "vigente"; correo: string }
  | { tipo: "no-sirve" }
  | { tipo: "red" };

interface Props {
  /** El token que App leyó del fragmento y guarda solo en memoria, o null si la dirección no lo traía. */
  token: string | null;
  /** El usuario que la sesión nueva devuelve, ya completado con la ruta 2 como en P1. */
  alActivar: (usuario: Usuario) => void;
  alIrAIngresar: () => void;
}

/** Misma anchura que la tarjeta de P1. */
const ancho = "mx-auto max-w-sm";

/**
 * P11 (spec 018, US-162 a US-165). Vive fuera de la sesión: comprueba el enlace con la ruta 26 y, con las dos contraseñas
 * iguales, activa con la ruta 27. El token y las contraseñas viven solo en memoria y en el estado del formulario, nunca en
 * la dirección ni en el almacenamiento del navegador.
 */
export function ActivarCuenta({ token, alActivar, alIrAIngresar }: Props) {
  const [estado, setEstado] = useState<Estado>(token === null ? { tipo: "sin-token" } : { tipo: "comprobando" });
  const [intento, setIntento] = useState(0);
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false);
  const raiz = useRef<HTMLDivElement>(null);
  const campoNueva = useRef<HTMLInputElement>(null);
  const focoAlTitulo = useRef(false);
  /** Un enlace nuevo monta otra P11 y desmonta esta: la respuesta tardía de esta ya no decide la pantalla. */
  const montada = useRef(true);

  useEffect(() => {
    montada.current = true;
    return () => {
      montada.current = false;
    };
  }, []);

  useEffect(() => {
    if (token === null) return;
    let vigente = true;
    setEstado({ tipo: "comprobando" });
    consultarEnlace(token)
      .then((r) => vigente && setEstado({ tipo: "vigente", correo: r.correo }))
      .catch((falla: unknown) => {
        if (vigente) setEstado({ tipo: falla instanceof ErrorApi && falla.status === 410 ? "no-sirve" : "red" });
      });
    return () => {
      vigente = false;
    };
  }, [token, intento]);

  useEffect(() => {
    if (!focoAlTitulo.current) return;
    focoAlTitulo.current = false;
    raiz.current?.querySelector("h1")?.focus();
  }, [estado.tipo]);

  function reintentar() {
    focoAlTitulo.current = true;
    setIntento((n) => n + 1);
  }

  /** Los dos campos quedan vacíos y el foco va a «Contraseña nueva», como tras un 422. */
  function volverAEscribir(texto: string) {
    setNueva("");
    setRepetida("");
    setError(texto);
    campoNueva.current?.focus();
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviandoRef.current || token === null) return;
    setError(null);
    if (nueva !== repetida) {
      volverAEscribir(MSG_NO_COINCIDEN);
      return;
    }
    enviandoRef.current = true;
    setEnviando(true);
    try {
      const usuario = await activarCuenta(token, nueva);
      if (!montada.current) return;
      // Como P1 tras ingresar: la ruta 2 trae el alcance de la coordinación, y si falla sigue el usuario de la ruta 27.
      const actual = await sesionActual().catch(() => usuario);
      if (montada.current) alActivar(actual);
    } catch (falla) {
      if (falla instanceof ErrorApi && falla.status === 410) {
        focoAlTitulo.current = true;
        setEstado({ tipo: "no-sirve" });
      } else if (falla instanceof ErrorApi && falla.status === 422) {
        volverAEscribir(falla.detail);
      } else {
        setError(MSG_NO_ACTIVO);
      }
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  const clases = `${ancho} ${tarjeta}`;
  return (
    <div ref={raiz}>
      <Titulo>Activar cuenta</Titulo>
      {estado.tipo === "comprobando" && (
        <div className={clases}>
          <Espera>Comprobando el enlace</Espera>
        </div>
      )}
      {estado.tipo === "vigente" && (
        <form onSubmit={enviar} className={`${clases} space-y-4`}>
          <div>
            <p className="text-sm font-semibold text-tinta">Cuenta</p>
            <p className="break-all text-sm text-tinta">{estado.correo}</p>
          </div>
          <div>
            <label htmlFor="contrasena-nueva" className="text-sm font-semibold text-tinta">Contraseña nueva</label>
            <input id="contrasena-nueva" ref={campoNueva} type="password" autoComplete="new-password" required value={nueva}
              aria-invalid={error ? true : undefined} aria-describedby={error ? "error-activar" : undefined}
              onChange={(e) => setNueva(e.target.value)} className={campo} />
          </div>
          <div>
            <label htmlFor="contrasena-repetida" className="text-sm font-semibold text-tinta">Repita la contraseña</label>
            <input id="contrasena-repetida" type="password" autoComplete="new-password" required value={repetida}
              aria-invalid={error ? true : undefined}
              onChange={(e) => setRepetida(e.target.value)} className={campo} />
          </div>
          <div id="error-activar">{error && <Mensaje tipo="error">{error}</Mensaje>}</div>
          <button type="submit" disabled={enviando} className={`w-full ${boton}`}>
            {enviando ? "Activando" : "Activar cuenta"}
          </button>
        </form>
      )}
      {estado.tipo === "no-sirve" && (
        <div className={clases}>
          <Mensaje tipo="error">{MSG_NO_SIRVE}</Mensaje>
          <button type="button" onClick={alIrAIngresar} className={boton}>
            Ir a ingresar
          </button>
        </div>
      )}
      {estado.tipo === "red" && (
        <div className={clases}>
          <Mensaje tipo="error">{MSG_NO_COMPROBO}</Mensaje>
          <button type="button" onClick={reintentar} className={boton}>
            Intentar de nuevo
          </button>
        </div>
      )}
      {estado.tipo === "sin-token" && (
        <div className={clases}>
          <Mensaje tipo="error">{MSG_SIN_TOKEN}</Mensaje>
          <a href="#/ingreso" className={boton}>
            Ir a ingresar
          </a>
        </div>
      )}
    </div>
  );
}
