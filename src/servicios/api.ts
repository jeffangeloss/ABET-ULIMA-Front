// Única puerta HTTP del Front (docs/01-arquitectura/frontend.md, sección 2). Ningún componente
// llama a fetch. La sesión viaja en la cookie abet_sesion, que el navegador manda solo porque el Front
// y la API comparten origen (ADR-004), así que este archivo no lee ni guarda ningún token.
import type {
  Avance,
  Borrador,
  BorradorGuardado,
  CargaResumida,
  Constancia,
  CuerpoBorrador,
  CuerpoDeRevision,
  Declaracion,
  IndicadoresCarga,
  Mejora,
  Periodos,
  ResultadoSubida,
  Resultados,
  RevisionDeTrabajos,
  Seccion,
  TrabajosDeSeccion,
  Usuario,
} from "./tipos";
import type { RespuestaTablero } from "./tablero";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";
// Spec 013. Production no habla de entorno de pruebas: el mismo texto sirve en la vista previa y en la página oficial.
const MSG_NO_DISPONIBLE = "El servicio no está disponible. Intente de nuevo.";
const MSG_TAMANO = "El archivo supera el máximo de 1 MB.";
const MSG_FORMA = "La petición no tiene la forma esperada.";
const MSG_PERIODO = "El periodo no tiene la forma AAAA-C.";
/** AAAA-C con C de 0 a 2, el patrón cerrado de la API (contrato, secciones 15.2 y 15.5, y ck_periodo_ciclo). */
const PERIODO = /^\d{4}-[0-2]$/;

/** El código de una asignatura de la ruta 20, solo dígitos y a lo más doce, como 5643 o 450002 (contrato, sección 16.2). */
const ASIGNATURA = /^[0-9]{1,12}$/;

/** Toda ruta empieza en /api/ del mismo origen (ADR-004). Ninguna lleva host. */
type RutaApi = `/api/${string}`;

/**
 * Error de la API con el código HTTP y el texto que la pantalla muestra sin reescribirlo. Desde el corte 2
 * trae también los dos campos con que P3 ofrece el paso siguiente sin leer el texto (contrato, sección 3.1).
 */
export class ErrorApi extends Error {
  readonly status: number;
  readonly detail: string;
  /** Verdadero solo si el cuerpo trae requiere_confirmacion igual a true (422 de la sección sin declarar). */
  readonly requiereConfirmacion: boolean;
  /** El carga_id del 409 de una sección con carga publicada, o null. */
  readonly cargaPublicada: number | null;
  /** Spec 005. El borrador guardado del 409 por versión de las rutas 15 y 16, o null (contrato, sección 13.4). */
  readonly borrador: Borrador | null;
  /** Spec 005, AD-27. La carga que reemplaza a la del 409 de las rutas 15 y 16, o null. */
  readonly reemplazadaPor: number | null;
  /** Spec 024, AD-412. Lo que trae la cabecera X-ABET-R18 de la respuesta de error, recortado, o null si no la trae. */
  readonly r18: string | null;
  constructor(
    status: number,
    detail: string,
    requiereConfirmacion = false,
    cargaPublicada: number | null = null,
    extra: { borrador?: Borrador | null; reemplazadaPor?: number | null; r18?: string | null } = {},
  ) {
    super(detail);
    this.name = "ErrorApi";
    this.status = status;
    this.detail = detail;
    this.requiereConfirmacion = requiereConfirmacion;
    this.cargaPublicada = cargaPublicada;
    this.borrador = extra.borrador ?? null;
    this.reemplazadaPor = extra.reemplazadaPor ?? null;
    this.r18 = extra.r18 ?? null;
  }
}

type Oyente = (detail: string) => void;
const oyentes = new Set<Oyente>();

/**
 * Hallazgo 2 de la revisión de la spec 011. Cuenta las sesiones del navegador: solo sube cuando un ingreso nuevo se confirma, nunca
 * con un GET de arranque (StrictMode lanza dos y descarta el primero) ni con un cierre. Cada pedido anota la que vio al salir, y
 * su 401 solo avisa el vencimiento si sigue siendo la misma, así que un 401 tardío de la sesión anterior no cierra la nueva.
 */
let generacionDeSesion = 0;

/**
 * Hallazgos 2 y 3 de la tercera verificación. El navegador aplica los Set-Cookie de una respuesta aunque el JavaScript la ignore:
 * el 401 de un GET /api/sesion de arranque descartado borra la cookie compañera y un DELETE /api/sesion tardío borra las dos
 * cookies del ingreso. Descartar la respuesta no basta, así que se ordenan las peticiones: las de sesión en curso se registran
 * aquí y `iniciarSesion` espera a que terminen antes de enviar su POST, para que el ingreso nuevo ponga sus cookies al final.
 */
interface DeSesion {
  promesa: Promise<unknown>;
  /** Aborta la petición. Una que no recibió encabezados no aplica sus Set-Cookie. */
  abortar: () => void;
}
const sesionesEnCurso = new Set<DeSesion>();

/** Lo más que el ingreso espera a esas peticiones. Una que se queda colgada no lo retiene más: el POST sale igual a los 8 s. */
const ESPERA_MAXIMA_SESION_MS = 8_000;

/**
 * Espera a las peticiones de sesión que estaban en curso al empezar, hasta el tope. Al vencer, aborta solo esas (un GET o un DELETE
 * colgado aún podría borrar con su Set-Cookie las cookies del ingreso nuevo), las saca del conjunto y deja que el POST salga. Lo
 * registrado después de la instantánea sigue en el conjunto y lo espera el ingreso siguiente.
 */
async function esperarSesionesEnCurso(): Promise<void> {
  if (sesionesEnCurso.size === 0) return;
  const instantanea = [...sesionesEnCurso];
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const tope = new Promise<"tope">((ok) => {
    temporizador = setTimeout(() => ok("tope"), ESPERA_MAXIMA_SESION_MS);
  });
  try {
    const listas = Promise.allSettled(instantanea.map((r) => r.promesa)).then(() => "listas" as const);
    if ((await Promise.race([listas, tope])) === "tope") {
      for (const registro of instantanea) {
        registro.abortar();
        sesionesEnCurso.delete(registro);
      }
    }
  } finally {
    clearTimeout(temporizador);
  }
}

/**
 * Registra una petición de sesión con su AbortController. Con `callarAborto`, el aborto del tope no rechaza: el cierre de una
 * sesión vieja que ya no importa no debe mostrar error.
 */
function registrarDeSesion<T>(hacer: (senal: AbortSignal) => Promise<T>, callarAborto = false): Promise<T> {
  const control = new AbortController();
  const promesa = hacer(control.signal).catch((e: unknown) => {
    if (control.signal.aborted && callarAborto) return undefined as T;
    throw e;
  });
  const registro: DeSesion = { promesa, abortar: () => control.abort() };
  sesionesEnCurso.add(registro);
  const quitar = () => sesionesEnCurso.delete(registro);
  promesa.then(quitar, quitar);
  return promesa;
}

/** La generación de sesión actual, para que quien inicia un cierre pueda saber si un ingreso nuevo llegó antes de que termine. */
export function generacionDeLaSesion(): number {
  return generacionDeSesion;
}

/** Registra quien se entera de un 401 en una ruta con sesión. Devuelve la función que lo quita. */
export function alSesionVencida(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/**
 * Spec 019, US-193. La época de los datos que el Front recuerda en la pestaña (src/servicios/precarga.ts). Sube al terminar toda
 * petición que no es GET, salga como salga (éxito, error HTTP, red o aborto), salvo las que piden `invalida: false`, con todo 401
 * de cualquier ruta, aunque esté callado, y al confirmar un ingreso o una activación. Cada lectura recordada guarda la época con
 * que salió y se descarta si al volver la época ya cambió, así que una lectura vieja nunca vuelve a la memoria después de una
 * escritura. La generación de sesión sigue sirviendo solo para el aviso del 401.
 */
let epocaDeDatos = 0;
const oyentesDeInvalidacion = new Set<() => void>();

/** La época actual de los datos recordados. */
export function epocaDeLosDatos(): number {
  return epocaDeDatos;
}

/** Registra quien vacía lo recordado cuando la época sube. Devuelve la función que lo quita. */
export function alInvalidar(oyente: () => void): () => void {
  oyentesDeInvalidacion.add(oyente);
  return () => {
    oyentesDeInvalidacion.delete(oyente);
  };
}

function invalidar(): void {
  epocaDeDatos += 1;
  oyentesDeInvalidacion.forEach((o) => o());
}

/**
 * Spec 019, US-192. Avisa el vencimiento del 401 de una lectura silenciosa que se entrega después a una pantalla que sí avisa, con
 * la misma condición de `pedir`: solo si la sesión con que salió sigue siendo la actual. Las lecturas recordadas nunca son de la
 * ruta 2, cuyo 401 lo resuelve el arranque o la pantalla de ingreso.
 */
export function avisarVencimiento(detail: string, generacion: number): void {
  if (generacion === generacionDeSesion) oyentes.forEach((o) => o(detail));
}

/**
 * Aviso S8476 de SonarCloud. Un periodo o un identificador fuera de su patrón cerrado no sale a la red, porque podría
 * cambiar la ruta o la consulta del pedido. El periodo mal formado lleva el mismo 422 que la API daría.
 */
export function periodoCerrado(periodo: string): string {
  if (typeof periodo !== "string" || !PERIODO.test(periodo)) throw new ErrorApi(422, MSG_PERIODO);
  return periodo;
}

/** Spec 009. Un código de asignatura fuera de su patrón cerrado no sale a la red, con el 422 que la API daría. */
export function asignaturaCerrada(codigo: string): string {
  if (typeof codigo !== "string" || !ASIGNATURA.test(codigo)) throw new ErrorApi(422, MSG_FORMA);
  return codigo;
}

/**
 * Spec 024. El SO de la consulta es un entero de 1 a 20, el rango de ck_so_numero (contrato, sección 23.2). Otro valor no sale a la
 * red, con el mismo 422 de forma que la API daría.
 */
function soCerrado(so: number): string {
  if (!Number.isSafeInteger(so) || so < 1 || so > 20) throw new ErrorApi(422, MSG_FORMA);
  return so.toString(10);
}

/**
 * Un identificador de la API es un entero positivo. Cualquier otro valor no arma una ruta. El segmento sale del
 * número que devuelve Number.parseInt, no del valor recibido, y SonarCloud reconoce esa conversión como limpieza
 * (S7044 y S8476 del PR #41, con el carga_id que llega de la respuesta de la API).
 */
function idCerrado(id: number): string {
  const n = Number.parseInt(String(id), 10);
  if (!Number.isSafeInteger(id) || n !== id || n <= 0) throw new ErrorApi(422, MSG_FORMA);
  return n.toString(10);
}

/**
 * La ruta fija y su consulta codificada por URLSearchParams. Sin parámetros, la ruta va sola. Se exporta para que
 * tests/servicios/api_rutas_cerradas.test.ts pruebe la codificación aparte de los validadores.
 */
export function conConsulta(ruta: RutaApi, parametros: Record<string, string> = {}): RutaApi {
  const consulta = new URLSearchParams(parametros).toString();
  return consulta ? `${ruta}?${consulta}` : ruta;
}

/** Un borrador del 409 con la forma de la ruta 14, o null, para que P4 no muestre un texto que no sabe leer. */
function borradorDelError(valor: unknown): Borrador | null {
  if (typeof valor !== "object" || valor === null) return null;
  const b = valor as Partial<Borrador>;
  const texto = (x: unknown) => x === null || typeof x === "string";
  const bien =
    Number.isSafeInteger(b.version) &&
    Array.isArray(b.indicadores) &&
    b.indicadores.every(
      (i) => typeof i?.pi === "string" && (i?.tipo === undefined || typeof i?.tipo === "string") && texto(i?.causa) && texto(i?.accion),
    );
  return bien ? { version: b.version!, actualizado_en: typeof b.actualizado_en === "string" ? b.actualizado_en : null, indicadores: b.indicadores! } : null;
}

async function aErrorApi(r: Response): Promise<ErrorApi> {
  const tipo = r.headers.get("content-type") ?? "";
  const r18 = r.headers.get("x-abet-r18")?.trim() || null;
  if (tipo.includes("json")) {
    try {
      const cuerpo = (await r.json()) as {
        detail?: unknown;
        requiere_confirmacion?: unknown;
        carga_publicada?: unknown;
        borrador?: unknown;
        reemplazada_por?: unknown;
      } | null;
      const detail = cuerpo?.detail;
      const cargaPublicada = cuerpo?.carga_publicada;
      const reemplazadaPor = cuerpo?.reemplazada_por;
      return new ErrorApi(
        r.status,
        typeof detail === "string" ? detail : MSG_FORMA,
        cuerpo?.requiere_confirmacion === true,
        typeof cargaPublicada === "number" ? cargaPublicada : null,
        {
          borrador: borradorDelError(cuerpo?.borrador),
          reemplazadaPor: Number.isSafeInteger(reemplazadaPor) && (reemplazadaPor as number) > 0 ? (reemplazadaPor as number) : null,
          r18,
        },
      );
    } catch {
      return new ErrorApi(r.status, MSG_NO_RESPONDE);
    }
  }
  // Una respuesta que no es JSON nunca se muestra cruda (Vercel y su protección de despliegues).
  if (r.status === 413) return new ErrorApi(r.status, MSG_TAMANO);
  if (tipo.includes("html") && (r.status === 401 || r.status === 403)) return new ErrorApi(r.status, MSG_NO_DISPONIBLE);
  return new ErrorApi(r.status, MSG_NO_RESPONDE);
}

interface OpcionesDePedir {
  /** En false calla el aviso de vencimiento, para un pedido cuyo 401 ya resuelve quien lo hizo. */
  avisar?: boolean;
  /** Spec 019. En false, una petición que no es GET no sube la época de los datos recordados (el borrador y la ruta 26). */
  invalida?: boolean;
}

export async function pedir(ruta: RutaApi, init: RequestInit = {}, { avisar = true, invalida = true }: OpcionesDePedir = {}): Promise<Response> {
  const generacion = generacionDeSesion;
  const escribe = (init.method ?? "GET").toUpperCase() !== "GET";
  try {
    let r: Response;
    try {
      r = await fetch(ruta, { ...init, credentials: "same-origin" });
    } catch {
      throw new ErrorApi(0, MSG_NO_RESPONDE);
    }
    if (r.ok) return r;
    const error = await aErrorApi(r);
    // Spec 019. Todo 401 vuelve viejo lo recordado, aunque su aviso esté callado.
    if (error.status === 401) invalidar();
    // El 401 de /api/sesion lo resuelve la pantalla de ingreso o el arranque, no el aviso de vencimiento.
    if (avisar && generacion === generacionDeSesion && error.status === 401 && !ruta.startsWith("/api/sesion")) oyentes.forEach((o) => o(error.detail));
    throw error;
  } finally {
    // Spec 019. Una escritura pudo confirmarse aunque su respuesta se pierda, así que invalida con cualquier resultado.
    if (escribe && invalida) invalidar();
  }
}

export async function leer<T>(r: Response): Promise<T> {
  try {
    return (await r.json()) as T;
  } catch {
    throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  }
}

type CredencialDeIngreso =
  | { contrasena: string; codigo?: never }
  | { codigo: string; contrasena?: never };

async function abrirSesion(correo: string, credencial: CredencialDeIngreso): Promise<Usuario> {
  await esperarSesionesEnCurso();
  const r = await pedir("/api/sesion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, ...credencial }),
  });
  const usuario = await leer<Usuario>(r);
  generacionDeSesion += 1;
  invalidar();
  return usuario;
}

export function iniciarSesion(correo: string, contrasena: string): Promise<Usuario> {
  return abrirSesion(correo, { contrasena });
}

export function iniciarSesionConCodigo(correo: string, codigo: string): Promise<Usuario> {
  return abrirSesion(correo, { codigo });
}

/** US-20. El 202 es uniforme y no confirma la entrega ni quién está autorizado. */
export async function pedirCodigoDeAcceso(correo: string): Promise<void> {
  const r = await pedir(
    "/api/sesion/codigo",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo }) },
    { avisar: false, invalida: false },
  );
  if (r.status !== 202) throw new ErrorApi(r.status, MSG_NO_RESPONDE);
}

/**
 * Spec 018. Pide la ruta 26. El token viaja solo en el cuerpo y un 401 no avisa de sesión vencida, porque la ruta es pública. Spec
 * 019. Es de solo lectura, así que no invalida lo recordado.
 */
export async function consultarEnlace(token: string): Promise<{ correo: string }> {
  const r = await pedir(
    "/api/activacion/consulta",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) },
    { avisar: false, invalida: false },
  );
  const cuerpo = await leer<{ correo?: unknown }>(r);
  if (typeof cuerpo?.correo !== "string") throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  return { correo: cuerpo.correo };
}

/** Spec 018. Pide la ruta 27, que fija la contraseña, gasta el enlace y abre la sesión. Nada de esto sale en la dirección. */
export async function activarCuenta(token: string, contrasena: string): Promise<Usuario> {
  const r = await pedir(
    "/api/activacion",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, contrasena }) },
    { avisar: false },
  );
  const cuerpo = await leer<{ correo?: unknown; rol?: unknown; dicta_en_periodo_vigente?: unknown; coordina_en_periodo_vigente?: unknown }>(r);
  if (typeof cuerpo?.correo !== "string" || (cuerpo.rol !== "PROFESOR" && cuerpo.rol !== "COORDINADOR")) {
    throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  }
  // Spec 019. La sesión nueva no lee nada de lo que recordaba la anterior.
  invalidar();
  const { correo, rol, dicta_en_periodo_vigente, coordina_en_periodo_vigente } = cuerpo;
  // Spec 025, FR-276. La lista de cursos viaja solo si es una lista de códigos, como la manda la ruta 27.
  const cursos = Array.isArray(coordina_en_periodo_vigente) && coordina_en_periodo_vigente.every((c) => typeof c === "string");
  return {
    correo,
    rol,
    ...(typeof dicta_en_periodo_vigente === "boolean" && { dicta_en_periodo_vigente }),
    ...(cursos && { coordina_en_periodo_vigente: coordina_en_periodo_vigente as string[] }),
  };
}

export async function sesionActual(): Promise<Usuario> {
  return registrarDeSesion((signal) => pedir("/api/sesion", { signal }).then((r) => leer<Usuario>(r)));
}

export async function cerrarSesion(): Promise<void> {
  await registrarDeSesion((signal) => pedir("/api/sesion", { method: "DELETE", signal }), true);
}

/** Spec 019. avisar en false: la precarga del arranque, cuyo 401 llega con el de la ruta 2. */
export async function listarSecciones(periodo?: string, avisar = true): Promise<Seccion[]> {
  const ruta = conConsulta("/api/secciones", periodo ? { periodo: periodoCerrado(periodo) } : {});
  return leer<Seccion[]>(await pedir(ruta, {}, { avisar }));
}

export interface OpcionesSubida {
  /** Corte 2. La carga PUBLICADA que esta subida reemplaza (contrato, sección 7). */
  reemplaza?: number;
  /** Corte 2. Confirma la sección elegida cuando el archivo no la declara (US-21). */
  confirmarSeccion?: boolean;
}

export async function subirExport(
  seccionId: number,
  archivo: File,
  opciones: OpcionesSubida = {},
): Promise<ResultadoSubida> {
  const cuerpo = new FormData();
  cuerpo.append("archivo", archivo);
  if (opciones.confirmarSeccion) cuerpo.append("confirmar_seccion", "true");
  const consulta: Record<string, string> = opciones.reemplaza === undefined ? {} : { reemplaza: idCerrado(opciones.reemplaza) };
  // Sin cabecera Content-Type, porque el navegador la arma con el límite del multipart.
  const r = await pedir(conConsulta(`/api/secciones/${idCerrado(seccionId)}/cargas`, consulta), { method: "POST", body: cuerpo });
  const { aviso, ...constancia } = await leer<Constancia & { aviso?: unknown }>(r);
  return {
    yaCargada: r.status === 200,
    constancia: constancia as Constancia,
    aviso: typeof aviso === "string" ? aviso : null,
  };
}

/**
 * Corte 2. Cargas al alcance del usuario, de la más reciente a la más antigua (contrato, sección 7). Desde la spec 008,
 * el periodo viaja solo sin seccion_id, porque la sección ya fija el suyo (contrato, sección 15.4).
 */
export async function listarCargas(seccionId?: number, periodo?: string, avisar = true): Promise<CargaResumida[]> {
  let parametros: Record<string, string> = {};
  if (seccionId !== undefined) parametros = { seccion_id: idCerrado(seccionId) };
  else if (periodo) parametros = { periodo: periodoCerrado(periodo) };
  return leer<CargaResumida[]>(await pedir(conConsulta("/api/cargas", parametros), {}, { avisar }));
}

/**
 * Spec 008. Periodo vigente y periodos con secciones al alcance del usuario (ruta 18, contrato, sección 15.2). Una
 * respuesta sin las dos claves es un error, para que App.tsx siga como hoy, sin periodo.
 */
/** avisar en false: la ruta 18 del arranque, cuyo 401 no debe cerrar un ingreso que llegue después. */
export async function listarPeriodos(avisar = true): Promise<Periodos> {
  const r = await pedir("/api/periodos", {}, { avisar });
  const cuerpo = await leer<Partial<Periodos> | null>(r);
  const vigente = cuerpo?.vigente;
  const periodos = cuerpo?.periodos;
  const enForma = (p: unknown): p is string => typeof p === "string" && PERIODO.test(p);
  if (!enForma(vigente) || !Array.isArray(periodos) || !periodos.every(enForma)) {
    throw new ErrorApi(r.status, MSG_FORMA);
  }
  return { vigente, periodos };
}

export async function obtenerCarga(cargaId: number): Promise<Constancia> {
  return leer<Constancia>(await pedir(`/api/cargas/${idCerrado(cargaId)}`));
}

/** Spec 004. Logros por SO de las secciones al alcance del usuario, sin identificadores (contrato, sección 12). */
export async function obtenerResultados(periodo?: string, avisar = true): Promise<Resultados> {
  const ruta = conConsulta("/api/resultados", periodo ? { periodo: periodoCerrado(periodo) } : {});
  return leer<Resultados>(await pedir(ruta, {}, { avisar }));
}

/**
 * Spec 007, US-64, y spec 008, US-79. Etapa de cada sección al alcance de la coordinación (ruta 17, contrato, secciones
 * 14.2 y 15.5). Sin periodo, la API usa PERIODO_VIGENTE.
 */
export async function obtenerAvance(periodo?: string, avisar = true): Promise<Avance> {
  const ruta = conConsulta("/api/avance", periodo ? { periodo: periodoCerrado(periodo) } : {});
  return leer<Avance>(await pedir(ruta, {}, { avisar }));
}

/**
 * Enlace normal de descarga, para que el navegador use el nombre de archivo que fija la API. El carga_id llega de una
 * respuesta de la API, así que pasa por idCerrado como en obtenerCarga: fuera de entero positivo, lanza ErrorApi y la
 * pantalla no muestra el enlace (componentes/EnlaceR17.tsx). Spec 024. Con so, la consulta pide solo los PI de ese SO (contrato,
 * sección 23.3).
 */
export function urlR17(cargaId: number, so?: number): RutaApi {
  const ruta: RutaApi = `/api/cargas/${idCerrado(cargaId)}/r17.xlsx`;
  return so === undefined ? ruta : conConsulta(ruta, { so: soCerrado(so) });
}

/** El nombre del .xlsx de la ruta 7 en la cabecera, solo ASCII y sin ruta. Otro nombre no se usa. */
const NOMBRE_DEL_XLSX = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.xlsx$/;

/** Spec 013. El libro de la ruta 7 ya leído, con el nombre que la API le fija. */
export interface LibroDescargado {
  nombre: string;
  blob: Blob;
}

/**
 * Spec 013. Pide el R-17 de una carga con fetch y credenciales, para que el 422 de una sección que no cabe en la plantilla
 * (más de seis PI) y los demás errores lleguen como ErrorApi y P4 los diga sin dejar la aplicación, que es lo que
 * hace un enlace directo con la respuesta JSON. Un 200 que no es un libro de Excel no se entrega como archivo.
 */
export async function descargarR17(cargaId: number, so?: number): Promise<LibroDescargado> {
  const r = await pedir(urlR17(cargaId, so));
  if (!(r.headers.get("content-type") ?? "").includes("spreadsheetml")) throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  let blob: Blob;
  try {
    blob = await r.blob();
  } catch {
    throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  }
  const nombre = /filename="?([^";]*)"?/i.exec(r.headers.get("content-disposition") ?? "")?.[1];
  const respaldo = `R017_carga_${idCerrado(cargaId)}${so === undefined ? "" : `_SO${soCerrado(so)}`}.xlsx`;
  return { nombre: nombre !== undefined && NOMBRE_DEL_XLSX.test(nombre) ? nombre : respaldo, blob };
}

/** Spec 005, US-45. Cifras, semáforo, hallazgo y tipo de registro de cada PI de una carga publicada (ruta 13). */
export async function obtenerIndicadores(cargaId: number): Promise<IndicadoresCarga> {
  return leer<IndicadoresCarga>(await pedir(`/api/cargas/${idCerrado(cargaId)}/indicadores`));
}

/** Spec 005, US-47. Declaración vigente y borrador por PI, y si la sesión puede editar (ruta 14). */
export async function obtenerMejora(cargaId: number): Promise<Mejora> {
  return leer<Mejora>(await pedir(`/api/cargas/${idCerrado(cargaId)}/mejora`));
}

/**
 * Spec 005, US-48. Guarda el borrador entero con la versión leída (ruta 15). El cuerpo se arma de nuevo con las claves del
 * contrato, porque la ruta rechaza cualquier otra con 422, y keepalive deja salir el guardado de pagehide. Spec 019. El borrador
 * no cambia lo que leen las rutas 4, 8, 12 ni 17, así que no invalida lo recordado; declarar sí.
 */
export async function guardarBorrador(
  cargaId: number,
  cuerpo: CuerpoBorrador,
  opciones: { keepalive?: boolean } = {},
): Promise<BorradorGuardado> {
  const cerrado: CuerpoBorrador = {
    version: cuerpo.version,
    // Spec 017. Las dos listas viajan solo si vienen, porque un Back anterior rechaza con 422 las claves que no conoce.
    indicadores: cuerpo.indicadores.map(({ pi, tipo, causa, accion, categorias_causa, categorias_accion }) => ({
      pi,
      tipo,
      causa,
      accion,
      ...(categorias_causa !== undefined ? { categorias_causa } : {}),
      ...(categorias_accion !== undefined ? { categorias_accion } : {}),
    })),
  };
  const r = await pedir(`/api/cargas/${idCerrado(cargaId)}/mejora/borrador`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cerrado),
    ...(opciones.keepalive ? { keepalive: true } : {}),
  }, { invalida: false });
  return leer<BorradorGuardado>(r);
}

/** Spec 005, US-47 y US-49. Declara la versión exacta del borrador guardado (ruta 16), con el 201 de la declaración. */
export async function declarar(cargaId: number, version: number): Promise<Declaracion> {
  const r = await pedir(`/api/cargas/${idCerrado(cargaId)}/mejora/declaracion`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version }),
  });
  return leer<Declaracion>(r);
}

/** El filename ASCII de la ruta 19, sin ruta (contrato, sección 18.2). */
const NOMBRE_DEL_ZIP = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.zip$/;

/**
 * La lista cerrada del filename* (contrato, sección 18.5, J-193) pide el código de asignatura, un espacio y el nombre del
 * curso en mayúsculas de la A a la Z, con Á, É, Í, Ó, Ú, Ü, Ñ, cifras, espacios y los signos ( ) . , ' -, sin empezar con un
 * espacio ni terminar con un espacio o un punto antes de «.zip», sin barras ni «..» y de 100 caracteres como máximo antes de
 * «.zip», el tope de FR-005.
 */
const NOMBRE_DEL_ZIP_UTF8 =
  /^[0-9]{4}(?:[0-9]{2})? [0-9A-ZÁÉÍÓÚÜÑ().,'-](?:[0-9A-ZÁÉÍÓÚÜÑ ().,'-]*[0-9A-ZÁÉÍÓÚÜÑ(),'-])?\.zip$/u;
const LARGO_MAXIMO_DEL_ZIP = 100 + ".zip".length;

/**
 * Los parámetros de Content-Disposition, con el nombre en minúsculas y el valor sin las comillas, y gana la primera
 * aparición. Un «;» dentro de comillas no separa parámetros, así que un filename* escrito dentro del valor de otro parámetro
 * no cuenta.
 */
function parametrosDeLaCabecera(cabecera: string): Map<string, string> {
  const parametros = new Map<string, string>();
  for (const m of cabecera.matchAll(/;\s*([A-Za-z0-9!#$%&'*+.^_`|~-]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]*))/g)) {
    const clave = m[1].toLowerCase();
    if (!parametros.has(clave)) parametros.set(clave, m[2] ?? m[3].trim());
  }
  return parametros;
}

/** El nombre de filename* decodificado, o undefined si no viene, está mal formado o no cumple la lista cerrada. */
function nombreUtf8(valor: string | undefined): string | undefined {
  const crudo = valor === undefined ? undefined : /^UTF-8''(\S+)$/i.exec(valor)?.[1];
  if (crudo === undefined) return undefined;
  let nombre: string;
  try {
    nombre = decodeURIComponent(crudo).normalize("NFC");
  } catch {
    return undefined;
  }
  const cumple = NOMBRE_DEL_ZIP_UTF8.test(nombre) && nombre.length <= LARGO_MAXIMO_DEL_ZIP && !nombre.includes("..");
  return cumple ? nombre : undefined;
}

/**
 * El nombre de Content-Disposition (contrato, secciones 18.2 y 18.5, J-193). Primero filename* si cumple la lista cerrada,
 * luego filename ASCII si cumple su patrón y, si ninguno, el de siempre, R017_CODIGO_AAAA-C.zip (FR-004 de la spec 012,
 * enmendado el 2026-12-15), o con so, R017_CODIGO_AAAA-C_SOn.zip (FR-254 de la spec 024).
 */
function nombreDelZip(cabecera: string | null, periodo: string, asignatura: string, so?: number): string {
  const parametros = parametrosDeLaCabecera(cabecera ?? "");
  const utf8 = nombreUtf8(parametros.get("filename*"));
  if (utf8 !== undefined) return utf8;
  const ascii = parametros.get("filename");
  const respaldo = `R017_${asignatura}_${periodo}${so === undefined ? "" : `_SO${so}`}.zip`;
  return ascii !== undefined && NOMBRE_DEL_ZIP.test(ascii) ? ascii : respaldo;
}

/** Spec 012. El .zip de la ruta 19 ya leído, con el nombre que la API le fija. */
export interface ZipDescargado {
  nombre: string;
  blob: Blob;
}

/**
 * Spec 012, US-112 y AD-130. Pide con fetch y credenciales los R-17 listos de un curso en un .zip (ruta 19, contrato, sección
 * 18.2), porque un enlace directo no muestra el detail de un 409 o de un 413, que llegan como ErrorApi. Lee el cuerpo como
 * blob y el nombre de Content-Disposition. Un 200 que no es application/zip no se entrega como archivo.
 */
export async function descargarZipDelCurso(periodo: string, asignatura: string, so?: number): Promise<ZipDescargado> {
  const cerrado = { periodo: periodoCerrado(periodo), asignatura: asignaturaCerrada(asignatura) };
  // Spec 024. so viaja solo si viene, porque un Back anterior ignora la clave y entrega el .zip completo (AD-403).
  const r = await pedir(conConsulta("/api/resumen-curso/r17.zip", so === undefined ? cerrado : { ...cerrado, so: soCerrado(so) }));
  if (!(r.headers.get("content-type") ?? "").includes("zip")) throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  // Spec 024, FR-270 (cambio del 2026-12-15). Con so, un 200 sin X-ABET-R18 en INCLUIDO no se entrega: el .zip llegó sin el R-18.
  // La cabecera se lee antes que el cuerpo, así que un cuerpo cortado no pierde el código ni el botón de FR-269.
  const r18 = r.headers.get("x-abet-r18")?.trim() || null;
  if (so !== undefined && r18 !== "INCLUIDO") {
    throw new ErrorApi(r.status, `El .zip del SO ${so} llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.`, false, null, { r18 });
  }
  let blob: Blob;
  try {
    blob = await r.blob();
  } catch {
    throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  }
  return { nombre: nombreDelZip(r.headers.get("content-disposition"), cerrado.periodo, cerrado.asignatura, so), blob };
}

/**
 * Spec 016, US-132. Pide con fetch y credenciales el R-18 de un curso (ruta 22, contrato, secciones 19.2 y 22.5), porque un
 * enlace directo no muestra el detail de un 409 o de un 403, que llegan como ErrorApi. Lee el cuerpo como blob y el nombre de
 * Content-Disposition solo si cumple el patrón del .xlsx de la ruta 7. Sin él, el archivo se llama
 * R018_{asignatura}_{periodo}.xlsx (spec 022, FR-181 y BR-R18-36, el R-18 oficial). Un 200 que no es un libro de Excel no se
 * entrega como archivo.
 */
export async function descargarR18DelCurso(periodo: string, asignatura: string): Promise<LibroDescargado> {
  const cerrado = { periodo: periodoCerrado(periodo), asignatura: asignaturaCerrada(asignatura) };
  const r = await pedir(conConsulta("/api/resumen-curso/r18.xlsx", cerrado));
  if (!(r.headers.get("content-type") ?? "").includes("spreadsheetml")) throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  let blob: Blob;
  try {
    blob = await r.blob();
  } catch {
    throw new ErrorApi(r.status, MSG_NO_RESPONDE);
  }
  const nombre = /filename="?([^";]*)"?/i.exec(r.headers.get("content-disposition") ?? "")?.[1];
  return {
    nombre: nombre !== undefined && NOMBRE_DEL_XLSX.test(nombre) ? nombre : `R018_${cerrado.asignatura}_${cerrado.periodo}.xlsx`,
    blob,
  };
}

/** Spec 011, ruta 28 (contrato, sección 17.2). Una carrera es un código de 2 a 10 letras mayúsculas, como lo valida la API con 422. */
const CARRERA = /^[A-Z]{2,10}$/;
const MSG_CARRERA = "La carrera no tiene la forma de un código de 2 a 10 letras mayúsculas.";

/**
 * Spec 011, AD-240. Las filas del tablero de P8, P9 y P10 en una sola petición (ruta 28). Sin `carrera`, la API toma la primera de su
 * alcance. Una carrera mal formada no sale, con el mismo 422 que daría la API y sin repetir el valor.
 */
export async function obtenerTablero(carrera?: string): Promise<RespuestaTablero> {
  if (carrera !== undefined && !CARRERA.test(carrera)) throw new ErrorApi(422, MSG_CARRERA);
  return leer<RespuestaTablero>(await pedir(conConsulta("/api/tablero", carrera === undefined ? {} : { carrera })));
}

/**
 * Spec 027, FR-331. Los evaluados de la carga PUBLICADA de una sección con su nivel por PI y la plantilla del curso (ruta 32, contrato,
 * sección 25.2). Es la primera ruta JSON con códigos de alumno, y solo para el profesor de la sección y la coordinación que la dicta.
 */
export async function obtenerTrabajos(seccionId: number): Promise<TrabajosDeSeccion> {
  return leer<TrabajosDeSeccion>(await pedir(`/api/secciones/${idCerrado(seccionId)}/trabajos`));
}

/** La ruta 33 recibe enteros de 0 a 5000 (AD-459), así que en su cuerpo no cabe un código de ocho cifras. */
const TOPE_DE_CUENTA = 5000;

function cuentaCerrada(n: number): number {
  if (!Number.isSafeInteger(n) || n < 0 || n > TOPE_DE_CUENTA) throw new ErrorApi(422, MSG_FORMA);
  return n;
}

/**
 * Spec 027, FR-340. Guarda el avance de los trabajos como cuentas (ruta 33, contrato, sección 25.3). El cuerpo se arma aquí con las
 * cinco claves y solo enteros: nunca un código, un nombre ni una huella, aunque quien llama pase más campos.
 */
export async function guardarRevisionDeTrabajos(seccionId: number, cuerpo: CuerpoDeRevision): Promise<RevisionDeTrabajos> {
  const cerrado: CuerpoDeRevision = {
    carga_id: Number(idCerrado(cuerpo.carga_id)),
    plantilla_id: Number(idCerrado(cuerpo.plantilla_id)),
    ligados: cuentaCerrada(cuerpo.ligados),
    trabajos: cuentaCerrada(cuerpo.trabajos),
    piezas: cuerpo.piezas.map((p) => ({ orden: cuentaCerrada(p.orden), cuenta: cuentaCerrada(p.cuenta) })),
  };
  const r = await pedir(`/api/secciones/${idCerrado(seccionId)}/trabajos/revision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cerrado),
  });
  return leer<RevisionDeTrabajos>(r);
}
