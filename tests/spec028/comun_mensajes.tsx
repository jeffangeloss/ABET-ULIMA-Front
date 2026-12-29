// Ayudas de las pruebas de la entrega 2 de la spec 028, «Mensajes». Las rutas 39 a 42 simuladas copian la forma de la sección 27 del contrato:
// `profesor` y `docente` solo del lado de la coordinación, `null`, listas vacías, 50 mensajes por consulta y 204 sin cuerpo. Solo datos
// inventados: el curso 999001 de 2026-2 con las secciones 901 a 903 y las cuentas @example.invalid.
import { act, fireEvent, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Avisos } from "../../src/servicios/avisos";
import type { Usuario } from "../../src/servicios/tipos";
import { errorJson, type Llamada, type Manejador } from "../spec022/comun";
import { abrir, abrirP4, AVISOS_VACIOS, avanceConR17, constanciaDe, coordinacionCurso, idDe, profesor902, R17_SIN_CARGA, recordatorios36, respuestaJson, seccion36, sinExport, type Mundo } from "./comun";

export * from "./comun";
export { errorJson };

export const R39 = "/api/conversaciones";
export const R40 = "/api/conversaciones/mensajes";
export const R42 = "/api/conversaciones/lectura";
export const VENCIDA = "La sesión venció. Ingrese otra vez.";
export const AJENA = "La conversación no está a su cargo.";
export const AVISO_DE_PRIVACIDAD = "No escriba nombres, códigos ni notas de estudiantes.";
export const CABECERA = "La lee la coordinación del curso, también si cambia la persona.";

type Lado = "PROFESOR" | "COORDINACION";
export interface Conversacion39 {
  asignatura: string;
  lado: Lado;
  secciones: string[];
  sin_leer: number;
  ultimo_en: string | null;
  puede_escribir: boolean;
  profesor?: number;
  docente?: string | null;
}
export interface Mensaje40 {
  mensaje_id: number;
  lado: Lado;
  texto: string;
  enviado_en: string;
}

/** La conversación del docente con la coordinación, sin `profesor` ni `docente`. */
export const delDocente = (cambios: Partial<Conversacion39> = {}): Conversacion39 => ({ asignatura: "999001", lado: "PROFESOR", secciones: ["902"], sin_leer: 0, ultimo_en: null, puede_escribir: true, ...cambios });

/** La conversación de la coordinación con una cuenta docente. Por omisión el docente no tiene nombre. */
export const conDocente = (profesor: number, secciones: string[], cambios: Partial<Conversacion39> = {}): Conversacion39 => ({
  asignatura: "999001",
  lado: "COORDINACION",
  secciones,
  sin_leer: 0,
  ultimo_en: null,
  puede_escribir: true,
  profesor,
  docente: null,
  ...cambios,
});

export const mensaje = (mensaje_id: number, lado: Lado, texto = `Texto inventado ${mensaje_id}.`, enviado_en = "2026-12-24T09:30:00-05:00"): Mensaje40 => ({ mensaje_id, lado, texto, enviado_en });

/** La ruta 34 de un Back con chat. `sin_leer` suma las conversaciones y los recordatorios sin leer. */
export const avisosConChat = (conversaciones_sin_leer = 0, base: Avisos = AVISOS_VACIOS): Avisos => ({ ...base, sin_leer: base.sin_leer + conversaciones_sin_leer, conversaciones_sin_leer }) as Avisos;

/** Las rutas 34 y 39 a 42 con su estado en `hilos`, por `profesor` o por «mia» si la cuenta es docente. */
export function chat({ conversaciones, hilos = {}, avisos = avisosConChat() }: { conversaciones: Conversacion39[]; hilos?: Record<string, Mensaje40[]>; avisos?: Avisos }) {
  const hilo = (url: URL) => (hilos[url.searchParams.get("profesor") ?? "mia"] ??= []);
  const lado: Lado = conversaciones[0]?.lado ?? "PROFESOR";
  const rutas: Record<string, Manejador | Response> = {
    "GET /api/avisos": () => respuestaJson(200, avisos),
    [`GET ${R39}`]: () => respuestaJson(200, { conversaciones }),
    [`GET ${R40}`]: (url) => {
      const todos = hilo(url);
      const desde = url.searchParams.get("desde");
      const antes = url.searchParams.get("antes");
      const candidatos = todos.filter((m) => (desde === null || m.mensaje_id > Number(desde)) && (antes === null || m.mensaje_id < Number(antes)));
      const mensajes = desde === null ? candidatos.slice(-50) : candidatos.slice(0, 50);
      return respuestaJson(200, { mensajes, hay_mas: candidatos.length > 50, puede_escribir: true });
    },
    [`POST ${R40}`]: (url, init) => {
      const { texto } = JSON.parse(String(init?.body)) as { texto: string };
      const todos = hilo(url);
      const nuevo = mensaje(Math.max(200, ...Object.values(hilos).flat().map((m) => m.mensaje_id)) + 1, lado, texto);
      todos.push(nuevo);
      return respuestaJson(201, nuevo);
    },
    [`POST ${R42}`]: () => new Response(null, { status: 204 }),
  };
  return rutas;
}

export const DOS_MENSAJES = (): Mensaje40[] => [mensaje(201, "COORDINACION", "¿Puede revisar la sección 902?"), mensaje(202, "PROFESOR", "Sí, la reviso hoy.")];

export const entradaMensajes = () => within(screen.getByRole("navigation", { name: "Menú principal" })).queryByRole("button", { name: "Mensajes" });

/** Abre P15 desde su dirección. */
export const abrirP15 = (m: Omit<Mundo, "fragmento">) => abrir({ ...m, fragmento: "#/mensajes" });

/** P15 de profesor.902 con su única conversación abierta. */
export async function conversacionDelDocente(rutas: Record<string, Manejador | Response> = {}, hilos: Record<string, Mensaje40[]> = { mia: DOS_MENSAJES() }) {
  const api = abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [delDocente()], hilos }), ...rutas } });
  fireEvent.click(await filaDeLaLista("Coordinación del curso 999001"));
  await screen.findByRole("log");
  return api;
}

export const filaDeLaLista = async (nombre: string | RegExp) => within(await screen.findByRole("list", { name: "Mensajes" })).findByRole("button", { name: nombre });
export const conversacionAbierta = () => document.querySelector<HTMLElement>("[data-componente='conversacion']");
export const campoDelMensaje = () => screen.getByRole("textbox", { name: "Escriba su mensaje" }) as HTMLTextAreaElement;
export const escribir = (texto: string) => fireEvent.change(campoDelMensaje(), { target: { value: texto } });
export const pulsarEnviar = () => fireEvent.click(screen.getByRole("button", { name: "Enviar mensaje" }));

/** P7 de la coordinación del curso con las tres secciones y la ruta 36. */
export const abrirP7ConChat = (conversaciones: Conversacion39[], rutas: Record<string, Manejador | Response> = {}, hilos: Record<string, Mensaje40[]> = {}, usuario: Usuario = coordinacionCurso(["999001"], false)) =>
  abrir({
    usuario,
    fragmento: "#/avance",
    avance: avanceConR17({ "999001/901": ["SIN_CARGA", R17_SIN_CARGA], "999001/902": ["SIN_CARGA", R17_SIN_CARGA], "999001/903": ["SIN_CARGA", R17_SIN_CARGA] }),
    rutas: {
      ...chat({ conversaciones, hilos }),
      "GET /api/recordatorios": respuestaJson(200, recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902"), seccion36("999001/903", { pendiente: false })])),
      ...rutas,
    },
  });

/** P3 de una sección, entrando por «Mis secciones», porque su dirección sola no trae la sección. */
export async function abrirP3(m: Omit<Mundo, "fragmento" | "secciones">, seccion = "999001/902") {
  const api = abrir({ ...m, fragmento: "#/secciones", secciones: [sinExport(seccion)] });
  fireEvent.click(await within(screen.getByRole("main")).findByRole("button", { name: "Subir export" }));
  await screen.findByRole("heading", { level: 1, name: "Subir export" });
  return api;
}

/** P4 de la carga RECHAZADA de una sección, que no pide las rutas 13 ni 14. `periodo` la vuelve de otro periodo. */
export async function abrirP4Rechazada(m: Omit<Mundo, "fragmento">, seccion = "999001/902", periodo = "2026-2") {
  const c = constanciaDe(seccion, "RECHAZADA");
  const api = abrirP4({ ...m, seccion, estado: "RECHAZADA", rutas: { ...m.rutas, [`GET /api/cargas/${c.carga_id}`]: respuestaJson(200, { ...c, seccion: { ...c.seccion, periodo } }) } });
  await screen.findByText(/Estado de la carga/);
  return api;
}

export const profesorDe = (l: Llamada) => new URL(l.url, "http://localhost").searchParams.get("profesor");
export const parametro = (l: Llamada, p: string) => new URL(l.url, "http://localhost").searchParams.get(p);
export { idDe };

/** Deja correr lo pendiente de verdad, para comprobar que algo no sale. */
export const reposo = (ms = 60) => act(async () => new Promise((r) => setTimeout(r, ms)));

/** Con `vi.useFakeTimers()`, avanza el reloj simulado y deja resolver las respuestas que vencen en ese tramo. */
export async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}
