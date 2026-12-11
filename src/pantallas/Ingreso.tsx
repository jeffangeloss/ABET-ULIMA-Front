import { useState, type FormEvent } from "react";
import { AvisoSesion } from "./AvisoSesion";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { boton, botonSecundario, campo } from "../componentes/estilos";
import { ErrorApi, iniciarSesion, sesionActual } from "../servicios/api";
import type { Usuario } from "../servicios/tipos";

interface Props {
  alIngresar: (usuario: Usuario) => void;
  /** Texto de la API cuando la sesión venció, por ejemplo «La sesión venció. Ingrese otra vez.». */
  aviso?: string;
}

/**
 * P1. Spec 014, US-288 y FR-014 (enmienda del 2026-12-10): una tarjeta centrada como el ingreso de IQBF, con el logo, la sigla
 * y la frase del nombre del sistema, la franja `marca` y el formulario. El correo y la contraseña viven solo en el estado del
 * formulario, nunca en el navegador. Sin «¿Olvidó su contraseña?», porque la recuperación por correo (US-20) sigue pendiente.
 */
export function Ingreso({ alIngresar, aviso }: Props) {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [verContrasena, setVerContrasena] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    // US-288. Cada envío vuelve a esconder la contraseña.
    setVerContrasena(false);
    setEnviando(true);
    setError(null);
    try {
      const usuario = await iniciarSesion(correo, contrasena);
      // Spec 008, T053. La ruta 1 responde solo el correo y el rol, y el alcance que decide los rótulos de la
      // coordinación llega en la ruta 2 (contrato, sección 15.3). Si la ruta 2 falla, la sesión sigue con la ruta 1.
      alIngresar(await sesionActual().catch(() => usuario));
    } catch (falla) {
      setError(falla instanceof ErrorApi ? falla.detail : "El servicio no respondió. Intente de nuevo.");
      // Spec 008, US-81. El correo se conserva y la contraseña se vacía para escribirla otra vez (propuesta).
      setContrasena("");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div data-componente="tarjeta-de-ingreso" className="overflow-hidden rounded-tarjeta border border-linea bg-superficie">
      <div className="px-tarjeta pb-5 pt-6 sm:px-8 sm:pt-8">
        <div className="flex items-center gap-3 sm:gap-4">
          <img
            src={`${import.meta.env.BASE_URL}logo-ulima.svg`}
            alt="Universidad de Lima"
            width={162}
            height={40}
            className="h-9 w-auto min-[360px]:h-10 sm:h-12"
          />
          <span aria-hidden="true" className="h-9 w-px shrink-0 bg-linea min-[360px]:h-10 sm:h-12" />
          <span className="font-titulo text-2xl font-bold leading-none text-tinta sm:text-[1.75rem]">ABET</span>
        </div>
        <p className="mt-5 text-base font-bold leading-snug text-tinta">Carga del R-17</p>
      </div>
      {/* La franja decora y no se lee, como el borde de las pantallas con sesión (FR-003). */}
      <div aria-hidden="true" data-componente="franja-de-ingreso" className="h-1 bg-marca" />
      <div className="px-tarjeta pb-6 pt-5 sm:px-8 sm:pb-8">
        <Titulo oculto>Ingreso</Titulo>
        <AvisoSesion texto={aviso} />
        <form onSubmit={enviar} className="space-y-4">
          <div>
            <label htmlFor="correo" className="text-sm font-semibold text-tinta">
              Correo institucional
            </label>
            <input id="correo" type="email" autoComplete="username" required value={correo}
              onChange={(e) => setCorreo(e.target.value)} className={`${campo} min-h-11`} />
          </div>
          <div>
            <label htmlFor="contrasena" className="text-sm font-semibold text-tinta">
              Contraseña
            </label>
            <div className="flex gap-2">
              <input id="contrasena" type={verContrasena ? "text" : "password"} autoComplete="current-password" required
                value={contrasena} onChange={(e) => setContrasena(e.target.value)} className={`${campo} min-h-11 min-w-0 flex-1`} />
              {/* El texto visible empieza el nombre accesible (WCAG 2.5.3) y el botón no envía el formulario. */}
              <button type="button" aria-controls="contrasena" aria-label={verContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
                onClick={() => setVerContrasena((v) => !v)} className={`mt-1 min-h-11 shrink-0 ${botonSecundario}`}>
                {verContrasena ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>
          {error && <Mensaje tipo="error">{error}</Mensaje>}
          <button type="submit" disabled={enviando} className={`min-h-11 w-full ${boton}`}>
            {enviando ? "Ingresando" : "Ingresar"}
          </button>
        </form>
        {/* Specs 013 y 018 (D-85). Sin correos ni nombres: quien recibió un enlace lo abre desde su correo y la coordinación de cada carrera pide uno nuevo. */}
        <p className="mt-5 text-sm text-tinta-suave">
          Si recibió un enlace para activar su cuenta, ábralo desde ese correo. Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.
        </p>
      </div>
    </div>
  );
}
