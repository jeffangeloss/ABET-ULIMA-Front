// Spec 028, entrega 2. Las rutas 39 a 42 de «Mensajes» (contrato, sección 27) y sus textos (R28-015 a R28-044). Los mensajes viven solo en
// la memoria de la pantalla que los pide: este servicio no guarda ninguno. El docente nunca lee otro dato de la coordinación que el curso.
import { asignaturaCerrada, conConsulta, ErrorApi, leer, pedir, periodoCerrado } from "./api";

type LadoDocente = "PROFESOR" | "COORDINACION";
export type Lado = LadoDocente | "CARRERA";

/** Contrato, sección 27.3. `profesor` y `docente` existen solo con `lado` en COORDINACION. */
export interface ResumenDeConversacion {
  asignatura: string;
  lado: LadoDocente;
  secciones: string[];
  sin_leer: number;
  ultimo_en: string | null;
  puede_escribir: boolean;
  profesor?: number;
  docente?: string | null;
}

/** Contrato, sección 27.9. El hilo con la carrera no trae datos de personas. */
export interface ResumenDeHilo {
  asignatura: string;
  carrera: string;
  carrera_nombre: string;
  lado: "COORDINACION" | "CARRERA";
  sin_leer: number;
  ultimo_en: string | null;
  puede_escribir: boolean;
}

export type Resumen = ResumenDeConversacion | ResumenDeHilo;

export interface ConversacionesDelPeriodo {
  conversaciones: ResumenDeConversacion[];
  con_la_carrera?: ResumenDeHilo[];
}

/** Contrato, sección 27.4. */
export interface MensajeDeTexto {
  mensaje_id: number;
  lado: Lado;
  texto: string;
  enviado_en: string;
}

export interface PaginaDeMensajes {
  mensajes: MensajeDeTexto[];
  hay_mas: boolean;
  puede_escribir: boolean;
}

/** La conversación con la que se abre P15 desde el panel o P13. */
export type Pedida = { asignatura: string } & (
  | { profesor?: number; carrera?: never }
  | { carrera: string; profesor?: never }
);

/** La conversación que piden las rutas 40 a 42. */
export type Destino = Pedida & { periodo: string };

const entero = (x: unknown): x is number => Number.isSafeInteger(x);
const esLadoDocente = (x: unknown): x is LadoDocente => x === "PROFESOR" || x === "COORDINACION";
const objeto = (x: unknown) => (typeof x === "object" && x !== null ? (x as Record<string, unknown>) : {});
/** Una respuesta de otra forma se trata como una falla y no inventa una lista vacía. */
const deOtraForma = () => new ErrorApi(0, "");

function resumenDe(valor: unknown): ResumenDeConversacion {
  const c = objeto(valor);
  const bien =
    typeof c.asignatura === "string" &&
    esLadoDocente(c.lado) &&
    Array.isArray(c.secciones) &&
    c.secciones.every((s) => typeof s === "string") &&
    entero(c.sin_leer) &&
    c.sin_leer >= 0 &&
    (c.ultimo_en === null || typeof c.ultimo_en === "string") &&
    typeof c.puede_escribir === "boolean" &&
    (c.lado === "PROFESOR" || (entero(c.profesor) && (c.docente === null || typeof c.docente === "string")));
  if (!bien) throw deOtraForma();
  const { asignatura, lado, secciones, sin_leer, ultimo_en, puede_escribir } = c as unknown as ResumenDeConversacion;
  const comun = { asignatura, lado, secciones, sin_leer, ultimo_en, puede_escribir };
  // J-224. Del lado del docente no se lee otro dato, aunque la respuesta lo traiga por error.
  return lado === "PROFESOR" ? comun : { ...comun, profesor: c.profesor as number, docente: c.docente as string | null };
}

function hiloDe(valor: unknown): ResumenDeHilo {
  const { asignatura, carrera, carrera_nombre, lado, sin_leer, ultimo_en, puede_escribir } = objeto(valor);
  if (
    typeof asignatura !== "string" ||
    typeof carrera !== "string" ||
    !/^[A-Z]{2,10}$/.test(carrera) ||
    typeof carrera_nombre !== "string" ||
    (lado !== "COORDINACION" && lado !== "CARRERA") ||
    !entero(sin_leer) ||
    sin_leer < 0 ||
    (ultimo_en !== null && typeof ultimo_en !== "string") ||
    typeof puede_escribir !== "boolean"
  ) throw deOtraForma();
  return { asignatura, carrera, carrera_nombre, lado, sin_leer, ultimo_en, puede_escribir };
}

function mensajeDe(valor: unknown, destino: Destino): MensajeDeTexto {
  const m = objeto(valor);
  const lado = m.lado;
  const otroLado = destino.carrera === undefined ? "PROFESOR" : "CARRERA";
  if (!entero(m.mensaje_id) || (lado !== "COORDINACION" && lado !== otroLado) || typeof m.texto !== "string" || typeof m.enviado_en !== "string") throw deOtraForma();
  return { mensaje_id: m.mensaje_id, lado: lado === "COORDINACION" ? lado : otroLado, texto: m.texto, enviado_en: m.enviado_en };
}

const consultaDe = ({ periodo, asignatura, profesor, carrera }: Destino): Record<string, string> => ({
  periodo: periodoCerrado(periodo),
  asignatura: asignaturaCerrada(asignatura),
  ...(carrera !== undefined ? { carrera } : profesor !== undefined ? { profesor: String(profesor) } : {}),
});

const cuerpoJson = (cuerpo: object): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });

/** Ruta 39. Las conversaciones de la cuenta en el periodo, en el orden del Back. */
export async function listarConversaciones(periodo: string): Promise<ConversacionesDelPeriodo> {
  const cuerpo = objeto(await leer<unknown>(await pedir(conConsulta("/api/conversaciones", { periodo: periodoCerrado(periodo) }))));
  const { conversaciones, con_la_carrera } = cuerpo;
  if (!Array.isArray(conversaciones) || (con_la_carrera !== undefined && !Array.isArray(con_la_carrera))) throw deOtraForma();
  return { conversaciones: conversaciones.map(resumenDe), con_la_carrera: con_la_carrera?.map(hiloDe) };
}

/** Ruta 40. Los últimos 50, los posteriores a `desde` o los anteriores a `antes`. */
export async function leerMensajes(destino: Destino, tramo: { desde?: number; antes?: number }, signal: AbortSignal): Promise<PaginaDeMensajes> {
  const consulta = {
    ...consultaDe(destino),
    ...(tramo.desde === undefined ? {} : { desde: String(tramo.desde) }),
    ...(tramo.antes === undefined ? {} : { antes: String(tramo.antes) }),
  };
  const cuerpo = objeto(await leer<unknown>(await pedir(conConsulta("/api/conversaciones/mensajes", consulta), { signal })));
  if (!Array.isArray(cuerpo.mensajes) || typeof cuerpo.hay_mas !== "boolean" || typeof cuerpo.puede_escribir !== "boolean") throw deOtraForma();
  return { mensajes: cuerpo.mensajes.map((m) => mensajeDe(m, destino)), hay_mas: cuerpo.hay_mas, puede_escribir: cuerpo.puede_escribir };
}

/** Ruta 41. No cambia lo que otras pantallas recuerdan, así que no vacía su memoria. */
export async function enviarMensaje(destino: Destino, texto: string, clave_envio: string): Promise<MensajeDeTexto> {
  const ruta = conConsulta("/api/conversaciones/mensajes", consultaDe(destino));
  return mensajeDe(await leer<unknown>(await pedir(ruta, cuerpoJson({ texto, clave_envio }), { invalida: false })), destino);
}

/** Ruta 42. Anota la lectura sin vaciar la memoria del Front (AD-503). */
export async function marcarLeida(destino: Destino, hasta: number): Promise<void> {
  await pedir(conConsulta("/api/conversaciones/lectura", consultaDe(destino)), cuerpoJson({ hasta }), { invalida: false });
}

// --- Textos ----------------------------------------------------------------------------------------------------------------------

export const MENSAJES = "Mensajes";
export const VER_ANTERIORES = "Ver mensajes anteriores";
export const SIN_CONVERSACIONES = "No tiene conversaciones en este periodo.";
export const AYUDA_SIN_CONVERSACIONES_COORDINACION = "Aquí aparece cada docente que dicta una sección de sus cursos y tiene su cuenta activa. Las secciones que dicta usted no abren una conversación.";
export const AYUDA_SIN_CONVERSACIONES_CURSO_Y_CARRERA = "Aquí aparecen los docentes con cuenta activa que dictan una sección de sus cursos y la coordinación de la carrera, si es otra cuenta. Las secciones que dicta usted no abren una conversación.";
export const AYUDA_SIN_CONVERSACIONES_CARRERA = "Aquí aparece la coordinación de cada curso del plan de su carrera, cuando es una cuenta activa distinta de la suya.";
export const AYUDA_SIN_CONVERSACIONES_DOCENTE = "Cuando su curso tenga coordinación, podrá escribirle desde aquí.";
export const AVISO_FIJO = "No escriba nombres, códigos ni notas de estudiantes.";
export const QUIEN_LA_LEE = "La lee la coordinación del curso, también si cambia la persona.";
export const LARGO_DEL_MENSAJE = "Escriba un mensaje de 1 a 1000 caracteres.";
export const SIN_DOCENTE_EN_EL_CURSO = "El docente ya no dicta este curso en el periodo.";
export const SIN_COORDINACION = "El curso no tiene coordinación en este periodo.";
export const SIN_OTRA_COORDINACION_DE_CARRERA = "La carrera no tiene otra coordinación activa.";
export const CLAVE_YA_USADA = "Ese envío ya se usó con otro mensaje. Escriba el mensaje otra vez.";
export const ESCRIBIR_A_LA_COORDINACION = "Escribir a la coordinación del curso";
export const CERRAR_LA_CONVERSACION = "Cerrar la conversación";
export const ENVIAR_MENSAJE = "Enviar mensaje";
export const ENVIANDO = "Enviando";
export const ESCRIBA_SU_MENSAJE = "Escriba su mensaje";
export const TOPE_DEL_MENSAJE = 1000;
export const contadorDe = (n: number) => `${n} de ${TOPE_DEL_MENSAJE}`;
/** R28-022. La línea de una conversación al día, con la hora de Lima de su última revisión. */
export const ultimaRevision = (hora: string) => `Última revisión: ${hora}. Pulse «Actualizar» para ver si hay mensajes nuevos.`;
export const ACTUALIZAR = "Actualizar";
export const TODAVIA_NO_HAY = "Todavía no hay mensajes.";
/** R28-040 en el divisor y R28-029 en la tarjeta de P13. */
export const MENSAJES_NUEVOS = "Mensajes nuevos";
export const ABRIR_MENSAJES = "Abrir Mensajes";
/** R28-023. */
export const conversacionesSinLeer = (n: number) => `Tiene ${n === 1 ? "1 conversación" : `${n} conversaciones`} con mensajes sin leer.`;
export const MENSAJE_NUEVO = "Mensaje nuevo";
export const USTED = "Usted";
export const FALLA_DE_LOS_MENSAJES = "No pudimos cargar los mensajes.";
export const VOLVER_A_CARGAR_LOS_MENSAJES = "Volver a cargar los mensajes";
export const FALLA_DE_LAS_CONVERSACIONES = "No pudimos cargar sus conversaciones.";
export const VOLVER_A_CARGAR_LAS_CONVERSACIONES = "Volver a cargar las conversaciones";

/** El largo como lo cuenta el Back: NFC, saltos de línea `\n` y puntos de código (contrato, sección 27.5). */
export const largoDe = (texto: string) => [...texto.replace(/\r\n?/g, "\n").normalize("NFC")].length;

export const claveDe = (c: Pedida) => `${c.asignatura}#${c.carrera ?? c.profesor ?? ""}`;

export function parejaDe(c: Resumen): Pedida {
  return "carrera" in c ? { asignatura: c.asignatura, carrera: c.carrera } : { asignatura: c.asignatura, profesor: c.profesor };
}

/** R28-045 y R28-049. El nombre de cada lado es el mismo para quien lee y quien escribe. */
export const nombreDelLado = (c: ResumenDeHilo, lado: Lado) =>
  lado === "CARRERA" ? `Coordinación de la carrera ${c.carrera_nombre}` : `Coordinación del curso ${c.asignatura}`;

export const contraparteDelHilo = (c: ResumenDeHilo) => nombreDelLado(c, c.lado === "CARRERA" ? "COORDINACION" : "CARRERA");

export const quienesLeenElHilo = (c: ResumenDeHilo) =>
  `Leen y escriben aquí todas las cuentas que coordinan el curso ${c.asignatura} o la carrera ${c.carrera_nombre}, también si cambian las personas.`;

export const detalleDelHilo = (c: ResumenDeHilo) => c.lado === "CARRERA" ? `Carrera ${c.carrera_nombre}` : `Curso ${c.asignatura}`;

export const lineaSinLeerDelHilo = (c: ResumenDeHilo) => {
  const detalle = c.lado === "CARRERA" ? `carrera ${c.carrera_nombre}` : `curso ${c.asignatura}`;
  return `${contraparteDelHilo(c)}, ${detalle}, ${c.sin_leer === 1 ? "1 mensaje" : `${c.sin_leer} mensajes`} sin leer`;
};

const nombreDe = (c: ResumenDeConversacion) => c.docente?.trim() ?? "";

/** «docente de la sección 903», o «docente 2 de la sección 903» si dos sin nombre la dictan, en el orden de la ruta 39 (R28-016). */
function docenteSinNombre(c: ResumenDeConversacion, seccion: string, todas: readonly ResumenDeConversacion[]): string {
  const sinNombre = todas.filter((x) => x.lado === "COORDINACION" && x.asignatura === c.asignatura && nombreDe(x) === "" && x.secciones.includes(seccion));
  const k = sinNombre.length > 1 ? ` ${sinNombre.findIndex((x) => x.profesor === c.profesor) + 1}` : "";
  return `ocente${k} de la sección ${seccion}`;
}

/** R28-016. Con quién es la conversación, sin correos ni identificadores de cuenta. */
export function contraparteDe(c: ResumenDeConversacion, todas: readonly ResumenDeConversacion[], seccion = c.secciones[0]): string {
  if (c.lado === "PROFESOR") return `Coordinación del curso ${c.asignatura}`;
  return nombreDe(c) || (c.secciones.length === 0 ? "Docente que ya no dicta el curso" : `D${docenteSinNombre(c, seccion, todas)}`);
}

/** R28-030. El botón de la fila de una sección de P7. */
export const escribirAlDocente = (c: ResumenDeConversacion, seccion: string, todas: readonly ResumenDeConversacion[]) =>
  nombreDe(c) ? `Escribir a ${nombreDe(c)}` : `Escribir al d${docenteSinNombre(c, seccion, todas)}`;

/** R28-028. La contraparte y sus mensajes sin leer, con el curso solo para la coordinación. */
export function lineaSinLeer(c: ResumenDeConversacion, todas: readonly ResumenDeConversacion[]): string {
  const curso = c.lado === "COORDINACION" ? `, curso ${c.asignatura}` : "";
  return `${contraparteDe(c, todas)}${curso}, ${c.sin_leer === 1 ? "1 mensaje" : `${c.sin_leer} mensajes`} sin leer`;
}

/** Las secciones de la fila de P15: «Curso 999001, secciones 901 y 903». El docente ya lee el curso en la contraparte. */
export function seccionesDe(c: ResumenDeConversacion): string {
  const lista = c.secciones.length > 1 ? `secciones ${c.secciones.slice(0, -1).join(", ")} y ${c.secciones.at(-1)}` : c.secciones.length === 1 ? `sección ${c.secciones[0]}` : "";
  if (c.lado === "PROFESOR") return lista.charAt(0).toUpperCase() + lista.slice(1);
  return lista === "" ? `Curso ${c.asignatura}` : `Curso ${c.asignatura}, ${lista}`;
}
