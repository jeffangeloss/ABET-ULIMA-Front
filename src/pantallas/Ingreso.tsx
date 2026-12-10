import { useState, type FormEvent } from "react";
import { AvisoSesion } from "./AvisoSesion";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { boton, campo, tarjeta } from "../componentes/estilos";
import { ErrorApi, iniciarSesion, sesionActual } from "../servicios/api";
import type { Usuario } from "../servicios/tipos";

interface Props {
  alIngresar: (usuario: Usuario) => void;
  /** Texto de la API cuando la sesión venció, por ejemplo «La sesión venció. Ingrese otra vez.». */
  aviso?: string;
}

/** P1. El correo y la contraseña viven solo en el estado del formulario, nunca en el navegador. */
export function Ingreso({ alIngresar, aviso }: Props) {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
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
    <>
      <Titulo>Ingreso</Titulo>
      <AvisoSesion texto={aviso} />
      <form onSubmit={enviar} className={`mx-auto max-w-sm space-y-4 ${tarjeta}`}>
        <div>
          <label htmlFor="correo" className="text-sm font-semibold text-tinta">Correo</label>
          <input id="correo" type="email" autoComplete="username" required value={correo}
            onChange={(e) => setCorreo(e.target.value)} className={campo} />
        </div>
        <div>
          <label htmlFor="contrasena" className="text-sm font-semibold text-tinta">Contraseña</label>
          <input id="contrasena" type="password" autoComplete="current-password" required value={contrasena}
            onChange={(e) => setContrasena(e.target.value)} className={campo} />
        </div>
        {error && <Mensaje tipo="error">{error}</Mensaje>}
        <button type="submit" disabled={enviando} className={`w-full ${boton}`}>
          {enviando ? "Ingresando" : "Ingresar"}
        </button>
      </form>
      {/* Specs 013 y 018 (D-85). Sin correos ni nombres: quien recibió un enlace lo abre desde su correo y la coordinación de cada carrera pide uno nuevo. */}
      <p className="mx-auto mt-3 max-w-sm text-sm text-tinta-suave">
        Si recibió un enlace para activar su cuenta, ábralo desde ese correo. Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.
      </p>
    </>
  );
}
