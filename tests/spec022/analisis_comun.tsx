// Ayudas de las pruebas del análisis por PI de P12 (T354, p12_ayuda_y_analisis.feature). Solo datos inventados: las secciones 901, 902 y
// 903 de 999001 del 2026-2 con lo que declaró cada una, como en los .feature. La ruta 29 sale de `r18Curso999001` de la API simulada.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import { AnalisisDelCurso } from "../../src/pantallas/AnalisisDelCurso";
import type { BorradorR18, IndicadorDelCursoR18, R18DelCurso } from "../../src/servicios/r18";
import type { Clasificacion } from "../../src/servicios/tipos";
import { catalogo } from "../respuestas_mejora";
import { cursoCon, errorJson, listaLa, respuestaJson, simularRutas, type Manejador } from "./comun";

export const DECLARAR = "Guardar declaración";
export const DESCARGA = "Descargar el R-18";
export const SIN_CAMBIOS = "Tiene cambios sin declarar. El R-18 sale con la declaración anterior hasta que pulse Guardar declaración.";
export const DESACTUALIZADA = "El análisis del curso quedó desactualizado. Revise los textos y declárelo de nuevo.";
export const OTRA_PESTANA = "Otra pestaña guardó un texto más reciente.";
export const CAUSA_303 = "El tema se dictó con dos semanas de retraso y varios alumnos llegaron sin la base previa.";
export const RUTA_30 = "/api/r18/borrador";
export const RUTA_31 = "/api/r18/declaracion";

/** 999001 con las tres secciones listas, el PI 5.1 con 78 de 100 y las declaraciones de los datos compartidos. */
export const TRES_LISTAS = cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]);

/** El PI 5.1 de 999001 con los cambios que la prueba pida. */
export const pi51 = TRES_LISTAS.indicadores[0];

/** Un curso con los PI dados en lugar del 5.1, listo y con permiso de escritura. */
export function cursoConPi(indicadores: IndicadorDelCursoR18[], cambios: Partial<R18DelCurso> = {}): R18DelCurso {
  return { ...TRES_LISTAS, indicadores, ...cambios };
}

/** El borrador de la ruta 29, con la causa y la acción del PI 5.1 que se den y, si se dan, sus listas de categorías (K4). */
export function borradorDe(
  version: number,
  causa: string | null,
  accion: string | null,
  pi = "5.1",
  tipo = pi51.tipo,
  listas: Clasificacion = {},
): BorradorR18 {
  return { version, actualizado_en: "2026-12-10T19:00:00Z", indicadores: [{ pi, tipo, causa, accion, ...listas }] };
}

/** Las dos listas de categorías de un PI listo para declarar (K6): una en la causa y una en la acción, en códigos del catálogo. */
export const LISTAS: Required<Clasificacion> = { categorias_causa: ["ALUMNOS"], categorias_accion: ["CONTENIDO"] };

/** El borrador del PI 5.1 con texto y con `LISTAS`, el que deja el botón de declarar habilitado. */
export const borradorClasificado = (version: number, causa: string | null, accion: string | null, pi = "5.1"): BorradorR18 =>
  borradorDe(version, causa, accion, pi, pi51.tipo, LISTAS);

/** Sin la lista de categorías ni la clave del catálogo, como un Back anterior. */
export function sinCatalogo(curso: R18DelCurso): R18DelCurso {
  const { categorias: _quitada, ...resto } = curso;
  void _quitada;
  return resto;
}

export { catalogo };

export type Rutas = { put?: Manejador | Response; post?: Manejador | Response; r22?: Manejador | Response };

/**
 * Monta P12 de 999001 del 2026-2 con la ruta 29 y, si la prueba las da, las rutas 30 y 31 y la 22. Una ruta que no se da no existe: su
 * llamada lanza «Ruta no simulada», y la prueba comprueba su ausencia en la lista de llamadas.
 */
export function abrirAnalisis(curso: R18DelCurso | Response | Manejador, rutas: Rutas = {}, opciones: { asignatura?: string; periodo?: string } = {}) {
  const api = simularRutas({
    "GET /api/r18": curso instanceof Response || typeof curso === "function" ? curso : respuestaJson(200, curso),
    ...(rutas.put === undefined ? {} : { "PUT /api/r18/borrador": rutas.put }),
    ...(rutas.post === undefined ? {} : { "POST /api/r18/declaracion": rutas.post }),
    ...(rutas.r22 === undefined ? {} : { "GET /api/resumen-curso/r18.xlsx": rutas.r22 }),
  });
  const vista = render(<AnalisisDelCurso periodo={opciones.periodo ?? "2026-2"} asignatura={opciones.asignatura ?? "999001"} />);
  return { ...api, ...vista, puts: () => api.de("PUT", RUTA_30), posts: () => api.de("POST", RUTA_31) };
}

/** El 200 de la ruta 30, que da la versión siguiente a la del cuerpo. */
export const guardaVersion = (actualizado = "2026-12-10T19:32:00Z"): Manejador => (_url, init) => {
  const { version } = JSON.parse(String(init?.body)) as { version: number };
  return respuestaJson(200, { version: version + 1, actualizado_en: actualizado });
};

export const declaraEl = (declarada_en: string, curso: R18DelCurso = TRES_LISTAS): Manejador => (_url, init) => {
  const { version } = JSON.parse(String(init?.body)) as { version: number };
  void version;
  return respuestaJson(201, {
    declarada_en,
    indicadores: curso.indicadores.map((i) => ({ pi: i.pi, tipo: i.tipo, causa: "c", accion: "a" })),
  });
};

export const error409 = (detail: string, borrador: BorradorR18): Response => respuestaJson(409, { detail, borrador });
export { errorJson, respuestaJson };

/** El cuerpo JSON de una llamada. */
export const cuerpoDe = (llamada: { init: RequestInit | undefined }) => JSON.parse(String(llamada.init?.body)) as Record<string, unknown>;

// --- El DOM de P12 -----------------------------------------------------------------------------------------------------------------

/** El bloque de un PI, con o sin pestañas. */
export const panel = (pi: string): HTMLElement => {
  const nodo = document.querySelector<HTMLElement>(`[data-pi='${pi}']`);
  if (nodo === null) throw new Error(`No hay bloque del PI ${pi}`);
  return nodo;
};
export const hayPanel = (pi: string) => document.querySelector(`[data-pi='${pi}']`) !== null;

const CAUSA = /^Causa (probable|del logro)$/;
const ACCION = /^(Acción de mejora|Buena práctica que conviene mantener o compartir)$/;
export const causa = (pi = "5.1") => within(panel(pi)).getByRole("textbox", { name: CAUSA, hidden: true }) as HTMLTextAreaElement;
export const accion = (pi = "5.1") => within(panel(pi)).getByRole("textbox", { name: ACCION, hidden: true }) as HTMLTextAreaElement;
export const escribir = (campo: HTMLElement, valor: string) => fireEvent.change(campo, { target: { value: valor } });
export const botonDeclarar = () => screen.getByRole("button", { name: DECLARAR });

/** Marca una categoría en la causa («Alumnos») y otra en la acción («Contenido») de un PI, como `LISTAS`, con un clic en cada casilla. */
export function clasificar(pi = "5.1") {
  for (const [campo, nombre] of [["causa", "Alumnos"], ["acción", "Contenido"]] as const) {
    const grupo = within(panel(pi)).getByRole("group", { name: `Categorías de la ${campo} de ${pi}`, hidden: true });
    fireEvent.click(within(grupo).getByRole("checkbox", { name: nombre, hidden: true }));
  }
}

/** Espera a que P12 dibuje el formulario del análisis. */
export const esperarFormulario = async () => (await screen.findAllByRole("textbox")).length;

/** Las entradas de la ayuda de un PI, en el orden de la pantalla: [sección, texto de la entrada]. */
export function entradasDeLaAyuda(pi = "5.1"): HTMLElement[] {
  const lista = within(panel(pi)).getByRole("list", { name: `Lo declarado por cada sección del PI ${pi}` });
  return [...lista.children] as HTMLElement[];
}

/** Los nombres de las insignias de una lista con nombre dentro de una entrada de la ayuda. */
export function insignias(entrada: HTMLElement, campo: "causa" | "acción"): string[] {
  const lista = within(entrada).getByRole("list", { name: new RegExp(`^Categorías de la ${campo}`) });
  return within(lista).getAllByRole("listitem").map((i) => i.textContent ?? "");
}

/** Las tres cifras de una fila de un conteo: [Buena práctica, Oportunidad de mejora, Total]. */
export function filaDelConteo(campo: "causas" | "acciones", categoria: string, pi = "5.1"): number[] {
  const region = within(panel(pi)).getByRole("region", { name: `Conteo de ${campo} del PI ${pi}` });
  const fila = within(region)
    .getAllByRole("row")
    .find((f) => within(f).queryByRole("rowheader")?.textContent === categoria);
  if (fila === undefined) throw new Error(`No hay fila «${categoria}» en el conteo de ${campo}`);
  return within(fila)
    .getAllByRole("cell")
    .map((c) => Number(c.textContent));
}

/** El texto que dice la región de guardado. */
export const regionDeGuardado = () => {
  const regiones = document.querySelectorAll("[aria-live='polite']");
  if (regiones.length !== 1) throw new Error(`Se esperaba una región de guardado y hay ${regiones.length}`);
  return regiones[0] as HTMLElement;
};

export const avanzar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/**
 * Sale de un campo y deja pasar solo las tareas pendientes, sin mover el reloj. Lo que se guarde después se guardó por salir del campo
 * y no por la pausa de 2,5 s, que el reloj de la prueba (`shouldAdvanceTime`) podría cumplir mientras `waitFor` espera.
 */
export async function salirDe(campo: HTMLElement) {
  fireEvent.blur(campo);
  await act(async () => {});
}

/** Lo mismo al elegir una pestaña, que guarda lo pendiente sin esperar la pausa. */
export async function tras(accion: () => void) {
  accion();
  await act(async () => {});
}
