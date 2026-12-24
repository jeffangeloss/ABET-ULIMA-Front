// Spec 019, US-190 a US-194. La memoria de la pestaña y la precarga de las pantallas de lista. Recuerda solo las respuestas GET de
// cuatro rutas, la 4 (secciones), la 8 sin seccion_id (cargas), la 12 (resultados) y la 17 (avance), en dos mapas de este módulo:
// nada va al almacenamiento del navegador, y todo se pierde al recargar. Ninguna ruta, clave de respuesta ni contrato cambia; solo
// cambia el orden en que el Front pide esas rutas.
//
// Cada entrada lleva la época de los datos con que salió (api.ts, epocaDeLosDatos). Una lectura que vuelve con otra época no se
// guarda, y al subir la época los dos mapas se vacían, así que después de una escritura, de un 401 o de otro ingreso nada viejo se
// dibuja. leer() además exige la cookie compañera, por si otra pestaña cerró la sesión.
//
// Enmienda del 2026-12-10 (revisión de la spec 019, AD-272 y AD-273). Cada respuesta guardada lleva su hora de llegada. Una que
// ninguna pantalla consumió se entrega sin volver a pedir solo si llegó hace 30 s o menos, y leer() no devuelve nada que haya
// llegado hace más de 10 minutos. La memoria se vacía además cuando la pestaña vuelve a verse después de estar oculta, porque la
// cookie compañera no distingue cuentas y otra pestaña pudo cambiar la sesión mientras tanto.
import {
  alInvalidar,
  avisarVencimiento,
  epocaDeLosDatos,
  ErrorApi,
  generacionDeLaSesion,
  listarCargas,
  listarSecciones,
  obtenerAvance,
  obtenerResultados,
} from "./api";
import { haySesionMarcada } from "./cookie_companera";
import type { Avance, CargaResumida, Resultados, Seccion, Usuario } from "./tipos";

/** Los recursos recordados, uno por ruta: 4, 8 sin seccion_id, 12 y 17. */
export type Recurso = "secciones" | "cargas" | "resultados" | "avance";

export interface ValorDe {
  secciones: Seccion[];
  cargas: CargaResumida[];
  resultados: Resultados;
  avance: Avance;
}

interface EnCurso {
  epoca: number;
  vaciado: number;
  generacion: number;
  /** Salió sin aviso de vencimiento (la precarga del arranque). */
  silenciosa: boolean;
  /** Alguna pantalla la recibe. Una respuesta que solo pidió una precarga queda sin consumir. */
  consumida: boolean;
  promesa: Promise<unknown>;
}

interface Guardada {
  epoca: number;
  valor: unknown;
  consumida: boolean;
  /** La hora de llegada (Date.now()), para los dos límites de antigüedad. */
  llegada: number;
}

/** Una respuesta sin consumir se entrega sin volver a pedir solo hasta esta edad; más vieja, cuenta como consumida. */
export const FRESCURA_SIN_PEDIR_MS = 30_000;
/** leer() no devuelve una respuesta que llegó hace más que esto: la pantalla muestra su esqueleto y pide. */
export const VIGENCIA_DEL_DIBUJO_MS = 600_000;

const enCurso = new Map<string, EnCurso>();
const guardadas = new Map<string, Guardada>();
// El 401 del arranque se entrega al primer consumidor aunque la época ya haya vaciado los datos.
const vencidasDelArranque = new Map<Recurso, EnCurso>();
/** El vigente de la ruta 18: pedir sin periodo es pedir el vigente. */
let vigente: string | undefined;
/** Sube con cada olvidarPrecarga(), para que una lectura que salió antes de vaciar tampoco se guarde. */
let vaciados = 0;

function vaciar(): void {
  enCurso.clear();
  guardadas.clear();
}

alInvalidar(vaciar);

/**
 * Spec 025, FR-290. Sube con cada olvidarLoPendiente(), para que una ruta 4 que salió antes del primer guardado con cambios tampoco
 * se guarde.
 */
let olvidosDeLaRuta4 = 0;
const oyentesDeLoPendiente = new Set<() => void>();

/** Registra quien vuelve a contar lo pendiente cuando la ruta 4 se olvida sin subir la época. Devuelve la función que lo quita. */
export function alOlvidarLoPendiente(oyente: () => void): () => void {
  oyentesDeLoPendiente.add(oyente);
  return () => {
    oyentesDeLoPendiente.delete(oyente);
  };
}

/**
 * Spec 025, FR-290. El primer guardado del borrador que deja una carga o un curso con cambios sin declarar cambia lo que dice la ruta
 * 4 (`cambios_sin_declarar`) y la 29, pero no sube la época, que vaciaría también lo demás. Olvida solo la ruta 4 recordada y avisa,
 * para que el conteo del menú las pida de nuevo.
 */
export function olvidarLoPendiente(): void {
  olvidosDeLaRuta4 += 1;
  for (const mapa of [enCurso, guardadas]) {
    for (const k of [...mapa.keys()]) if (k.startsWith("secciones|")) mapa.delete(k);
  }
  oyentesDeLoPendiente.forEach((o) => o());
}

/** Vacía los dos mapas y descarta también las lecturas que salieron antes. */
function olvidarLoRecordado(): void {
  vaciados += 1;
  vencidasDelArranque.clear();
  vaciar();
}

/** Vacía la memoria de la pestaña. App la llama al salir y con el 401, y las pruebas después de cada caso. */
export function olvidarPrecarga(): void {
  vigente = undefined;
  olvidarLoRecordado();
}

// AD-273. Al volver a verse después de estar oculta, la pestaña olvida lo recordado: otra pestaña pudo salir e ingresar con otra
// cuenta, y la cookie compañera vale «1» para cualquiera. El vigente de la ruta 18 se conserva, porque la sesión de esta pestaña
// lo vuelve a confirmar con su siguiente pedido.
// Una pestaña abierta en segundo plano arranca oculta: cuenta como tal desde el primer momento.
let estuvoOculta = typeof document !== "undefined" && document.visibilityState === "hidden";
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      estuvoOculta = true;
    } else if (document.visibilityState === "visible" && estuvoOculta) {
      estuvoOculta = false;
      olvidarLoRecordado();
    }
  });
}

/** Registra el vigente de la ruta 18, antes de que App monte la pantalla con el periodo elegido. */
export function fijarVigente(v: string | undefined): void {
  vigente = v;
}

const clave = (r: Recurso, periodo: string | undefined) => `${r}|${periodo ?? ""}`;

/** La clave pedida y, si el periodo es el vigente, también la que salió sin periodo. */
function candidatas(r: Recurso, periodo: string | undefined): string[] {
  return periodo !== undefined && periodo === vigente ? [clave(r, periodo), clave(r, undefined)] : [clave(r, periodo)];
}

/** La 12 y la 17 traen su periodo en el cuerpo: una respuesta de otro periodo no sirve para este. */
function cuadra(r: Recurso, esperado: string | undefined, valor: unknown): boolean {
  if (r !== "resultados" && r !== "avance") return true;
  if (esperado === undefined) return true;
  return (valor as { periodo?: unknown } | null)?.periodo === esperado;
}

function pedirRecurso(r: Recurso, periodo: string | undefined, avisar: boolean): Promise<unknown> {
  switch (r) {
    case "secciones":
      return listarSecciones(periodo, avisar);
    case "cargas":
      return listarCargas(undefined, periodo, avisar);
    case "resultados":
      return obtenerResultados(periodo, avisar);
    case "avance":
      return obtenerAvance(periodo, avisar);
  }
}

function lanzar(r: Recurso, periodo: string | undefined, silenciosa: boolean, consumida: boolean, recordar401 = false): EnCurso {
  const k = clave(r, periodo);
  const epoca = epocaDeLosDatos();
  const vaciado = vaciados;
  const olvido = olvidosDeLaRuta4;
  // Sin periodo se pide el vigente: si ya se conoce, la 12 y la 17 deben traerlo.
  const esperado = periodo ?? vigente;
  const quitar = () => {
    if (enCurso.get(k) === entrada) enCurso.delete(k);
  };
  const promesa = pedirRecurso(r, periodo, !silenciosa).then(
    (valor) => {
      quitar();
      // El sello: una respuesta que salió antes de una escritura, de un 401, de otro ingreso o de un vaciado no se recuerda.
      const olvidada = r === "secciones" && olvidosDeLaRuta4 !== olvido;
      if (epocaDeLosDatos() === epoca && vaciados === vaciado && !olvidada && cuadra(r, esperado, valor)) {
        guardadas.set(k, { epoca, valor, consumida: entrada.consumida, llegada: Date.now() });
      }
      return valor;
    },
    (e: unknown) => {
      quitar();
      if (recordar401 && !entrada.consumida && mismaSesion(entrada) && e instanceof ErrorApi && e.status === 401) {
        vencidasDelArranque.set(r, entrada);
      }
      throw e;
    },
  );
  const entrada: EnCurso = { epoca, vaciado, generacion: generacionDeLaSesion(), silenciosa, consumida, promesa };
  // Nadie más espera una precarga, así que su rechazo se atiende aquí y no queda sin manejar.
  promesa.catch(() => undefined);
  enCurso.set(k, entrada);
  return entrada;
}

function mismaSesion(c: EnCurso): boolean {
  return c.generacion === generacionDeLaSesion() && c.vaciado === vaciados;
}

function vencidaDelArranque(r: Recurso): EnCurso | undefined {
  const c = vencidasDelArranque.get(r);
  return c && mismaSesion(c) ? c : undefined;
}

function enCursoVigente(r: Recurso, periodo: string | undefined, conAlias = true): EnCurso | undefined {
  const epoca = epocaDeLosDatos();
  const claves = conAlias ? candidatas(r, periodo) : [clave(r, periodo)];
  for (const k of claves) {
    const c = enCurso.get(k);
    if (c && c.epoca === epoca && c.vaciado === vaciados) return c;
  }
  return undefined;
}

function guardadaVigente(r: Recurso, periodo: string | undefined): Guardada | undefined {
  if (!haySesionMarcada()) return undefined;
  const epoca = epocaDeLosDatos();
  const ahora = Date.now();
  for (const k of candidatas(r, periodo)) {
    const g = guardadas.get(k);
    if (g && g.epoca === epoca && ahora - g.llegada <= VIGENCIA_DEL_DIBUJO_MS && cuadra(r, periodo, g.valor)) return g;
  }
  return undefined;
}

/** Lo recordado para el recurso y el periodo, o undefined. Sin la cookie compañera, con otra época o de hace más de 10 minutos, nada. */
export function leer<R extends Recurso>(r: R, periodo: string | undefined): ValorDe[R] | undefined {
  return guardadaVigente(r, periodo)?.valor as ValorDe[R] | undefined;
}

/**
 * Lo que pide una pantalla. Se une a la lectura en curso de la misma época. Una respuesta que dejó una precarga, que ninguna
 * pantalla consumió y que llegó hace 30 s o menos se entrega sin volver a pedir; una ya consumida o más vieja se vuelve a pedir, y
 * la pantalla la dibuja mientras tanto con leer() (regla de frescura). Si la lectura a la que se une salió callada y vuelve con
 * 401, el vencimiento se avisa aquí.
 */
export async function obtener<R extends Recurso>(r: R, periodo: string | undefined, { avisar = true }: { avisar?: boolean } = {}): Promise<ValorDe[R]> {
  const vencida = avisar ? vencidaDelArranque(r) : undefined;
  const unida = vencida ?? enCursoVigente(r, periodo);
  const g = unida ? undefined : guardadaVigente(r, periodo);
  if (g && !g.consumida && Date.now() - g.llegada <= FRESCURA_SIN_PEDIR_MS) {
    // Se marca consumida después del turno, para que el segundo efecto de StrictMode también la reciba sin pedir otra vez.
    await Promise.resolve();
    g.consumida = true;
    return g.valor as ValorDe[R];
  }

  const consumir = async (c: EnCurso) => {
    c.consumida = true;
    try {
      return await c.promesa;
    } catch (e) {
      if (avisar && c.silenciosa && mismaSesion(c) && e instanceof ErrorApi && e.status === 401) {
        if (c === vencidaDelArranque(r)) vencidasDelArranque.delete(r);
        avisarVencimiento(e.detail, c.generacion);
      }
      throw e;
    }
  };

  const c = unida ?? lanzar(r, periodo, !avisar, true);
  let valor = await consumir(c);
  if (cuadra(r, periodo, valor)) return valor as ValorDe[R];

  // Una lectura unida al alias puede traer otro periodo. Reintenta la clave exacta una vez y comparte la petición.
  if (mismaSesion(c) && c.epoca === epocaDeLosDatos()) {
    const reintento = enCursoVigente(r, periodo, false) ?? lanzar(r, periodo, !avisar, true);
    valor = await consumir(reintento);
    if (cuadra(r, periodo, valor)) return valor as ValorDe[R];
  }
  throw new Error("La respuesta no corresponde al periodo pedido");
}

/**
 * Pide en segundo plano lo que todavía no está recordado ni en curso, sin consumirlo. Nunca rechaza. Termina cuando todas sus
 * lecturas volvieron, para que App sepa cuándo resolvió la llegada.
 */
export async function precargar(
  recursos: readonly Recurso[],
  periodo: string | undefined,
  { avisar, recordar401 = false }: { avisar: boolean; recordar401?: boolean },
): Promise<void> {
  await Promise.allSettled(
    recursos.map((r) => {
      const c = vencidaDelArranque(r) ?? enCursoVigente(r, periodo);
      if (c) return c.promesa;
      if (guardadaVigente(r, periodo)) return undefined;
      return lanzar(r, periodo, !avisar, false, recordar401).promesa;
    }),
  );
}

/** La pantalla del fragmento con que se abre la aplicación, en un mapa cerrado. Otro fragmento, la raíz incluida, no precarga nada. */
export function recursosDelFragmento(hash: string): Recurso[] {
  switch (hash) {
    case "#/siguiente":
    case "#/secciones":
    case "#/cargas":
      return ["secciones", "cargas"];
    case "#/logros":
      return ["resultados"];
    case "#/avance":
      return ["avance"];
    default:
      return [];
  }
}

/** Spec 025, FR-353. La cuenta con una carrera en su alcance, que ve «La carrera» y la tarjeta de la carrera en P13 y pide la ruta 17. */
export function conCarrera(u: Usuario): boolean {
  return u.rol === "COORDINADOR" && (u.alcance?.carreras.length ?? 0) > 0;
}

/**
 * J-46 de la spec 007, enmendada por J-201 de la spec 025 (FR-291 y, desde la entrega 2, FR-353 y AD-491). Destino compartido por la
 * navegación y la precarga: P13 «Mi siguiente paso» para toda cuenta con sesión, PROFESOR o COORDINADOR. P7 sigue en el menú de la
 * coordinación.
 */
export function pantallaInicial(_u: Usuario): "siguiente" {
  return "siguiente";
}

/** FR-291 y FR-353. P13 lee la ruta 4 y la 8, las mismas que P2 (AD-435), y la ruta 17 si la cuenta tiene la carrera (AD-489). */
export function recursosDeLlegada(u: Usuario): Recurso[] {
  return conCarrera(u) ? ["secciones", "cargas", "avance"] : ["secciones", "cargas"];
}

/** Las otras pantallas de lista del menú. Nunca P8 a P10, que leen la ruta 28. La ruta 17 es P7, y la carrera ya la pidió la llegada. */
export function recursosDelMenu(u: Usuario): Recurso[] {
  if (u.rol !== "COORDINADOR" || conCarrera(u)) return ["resultados"];
  return ["avance", "resultados"];
}
