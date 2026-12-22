import { useEffect, useRef, useState, type FormEvent } from "react";
import { AvisoSesion } from "./AvisoSesion";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { boton, botonSecundario, campo } from "../componentes/estilos";
import { ErrorApi, iniciarSesion, iniciarSesionConCodigo, pedirCodigoDeAcceso, sesionActual } from "../servicios/api";
import type { Usuario } from "../servicios/tipos";

interface Props {
  alIngresar: (usuario: Usuario) => void;
  /** Texto de la API cuando la sesión venció, por ejemplo «La sesión venció. Ingrese otra vez.». */
  aviso?: string;
}

const AVISO_CODIGO = "Si el correo está autorizado, recibirá un código en unos minutos.";
const ERROR_DE_SERVICIO = "El servicio no respondió. Intente de nuevo.";

/**
 * P1. US-288 conserva la tarjeta centrada con el logo y la franja de marca. US-20 permite
 * pedir un código por correo y usarlo para ingresar. Las credenciales viven en el formulario.
 */
export function Ingreso({ alIngresar, aviso }: Props) {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [verContrasena, setVerContrasena] = useState(false);
  const [conCodigo, setConCodigo] = useState(false);
  const [pedidoAceptado, setPedidoAceptado] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<"pedido" | "ingreso" | null>(null);
  const campoCorreo = useRef<HTMLInputElement>(null);
  const botonConFoco = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (enviando) return;
    if (document.activeElement === document.body) botonConFoco.current?.focus();
    botonConFoco.current = null;
  }, [enviando]);

  function recordarFocoDelEnvio(e: FormEvent<HTMLFormElement>) {
    const activo = document.activeElement;
    if (activo instanceof HTMLButtonElement && activo.form === e.currentTarget) botonConFoco.current = activo;
  }

  function cambiarModo() {
    setConCodigo(!conCodigo);
    setContrasena("");
    setVerContrasena(false);
    setPedidoAceptado(false);
    setCodigo("");
    setError(null);
    setErrorCodigo(null);
    campoCorreo.current?.focus();
  }

  async function pedirCodigo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    recordarFocoDelEnvio(e);
    setEnviando("pedido");
    setError(null);
    setErrorCodigo(null);
    try {
      await pedirCodigoDeAcceso(correo);
      setCodigo("");
      setPedidoAceptado(true);
    } catch {
      setError(ERROR_DE_SERVICIO);
    } finally {
      setEnviando(null);
    }
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    recordarFocoDelEnvio(e);
    // US-288. Cada envío vuelve a esconder la contraseña.
    setVerContrasena(false);
    setEnviando("ingreso");
    setError(null);
    setErrorCodigo(null);
    try {
      const usuario = conCodigo ? await iniciarSesionConCodigo(correo, codigo) : await iniciarSesion(correo, contrasena);
      // Spec 008, T053. El alcance de coordinación llega en la ruta 2 (contrato, sección 15.3).
      // Si la ruta 2 falla, la sesión sigue con los datos de la ruta 1.
      alIngresar(await sesionActual().catch(() => usuario));
    } catch (falla) {
      const mensaje = falla instanceof ErrorApi ? falla.detail : ERROR_DE_SERVICIO;
      if (conCodigo) {
        setErrorCodigo(mensaje);
        setCodigo("");
      } else {
        // Spec 008, US-81. El correo se conserva y la contraseña se vacía.
        setError(mensaje);
        setContrasena("");
      }
    } finally {
      setEnviando(null);
    }
  }

  const mostrandoConfirmacion = pedidoAceptado && enviando !== "pedido";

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
        <form onSubmit={conCodigo ? pedirCodigo : enviar} className="space-y-4">
          <div>
            <label htmlFor="correo" className="text-sm font-semibold text-tinta">
              Correo institucional
            </label>
            {/* BR-ACCESO-09. La solicitud también acepta texto con formato de correo inválido. */}
            <input id="correo" ref={campoCorreo} type={conCodigo ? "text" : "email"} inputMode="email"
              autoComplete="username" required value={correo} readOnly={conCodigo && enviando !== null}
              onChange={(e) => {
                setCorreo(e.target.value);
                if (conCodigo) {
                  setPedidoAceptado(false);
                  setCodigo("");
                  setError(null);
                  setErrorCodigo(null);
                }
              }} className={`${campo} min-h-11`} />
          </div>
          {!conCodigo && (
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
          )}
          {error && <Mensaje tipo="error">{error}</Mensaje>}
          {conCodigo ? (
            <button type="submit" disabled={enviando !== null} className={`min-h-11 w-full ${pedidoAceptado ? botonSecundario : boton}`}>
              {enviando === "pedido" ? "Pidiendo código" : pedidoAceptado ? "Pedir otro código" : "Pedir código"}
            </button>
          ) : (
            <button type="submit" disabled={enviando !== null} className={`min-h-11 w-full ${boton}`}>
              {enviando === "ingreso" ? "Ingresando" : "Ingresar"}
            </button>
          )}
        </form>
        {conCodigo && (
          <>
            <div className={mostrandoConfirmacion ? undefined : "sr-only"}>
              <Mensaje tipo="confirmacion">{mostrandoConfirmacion ? AVISO_CODIGO : null}</Mensaje>
            </div>
            {pedidoAceptado && (
              <form onSubmit={enviar} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="codigo" className="text-sm font-semibold text-tinta">Código de acceso</label>
                  <input id="codigo" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
                    aria-describedby="ayuda-codigo" required value={codigo} readOnly={enviando !== null}
                    onChange={(e) => setCodigo(e.target.value)} className={`${campo} min-h-11`} />
                  <p id="ayuda-codigo" className="mt-1 text-sm text-tinta-suave">Ingrese los seis dígitos del código.</p>
                </div>
                {errorCodigo && <Mensaje tipo="error">{errorCodigo}</Mensaje>}
                <button type="submit" disabled={enviando !== null} className={`min-h-11 w-full ${boton}`}>
                  {enviando === "ingreso" ? "Ingresando" : "Ingresar"}
                </button>
              </form>
            )}
          </>
        )}
        <button type="button" onClick={cambiarModo} disabled={enviando !== null} className={`mt-3 min-h-11 w-full ${botonSecundario}`}>
          {conCodigo ? "Usar contraseña" : "Usar código por correo"}
        </button>
        {/* Specs 013 y 018 (D-85). Sin correos ni nombres: quien recibió un enlace lo abre desde su correo y la coordinación de cada carrera pide uno nuevo. */}
        <p className="mt-5 text-sm text-tinta-suave">
          Si recibió un enlace para activar su cuenta, ábralo desde ese correo. Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.
        </p>
      </div>
    </div>
  );
}
