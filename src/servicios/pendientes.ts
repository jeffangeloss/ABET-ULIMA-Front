// Spec 025. Las rutas que lee P13 «Mi siguiente paso» y el conteo del menú, siempre con el periodo vigente (FR-277, AD-431). Las rutas
// 4, 8 y 17 pasan por la memoria de la pestaña (spec 019), y las 13, 14 y 29 salen directo. Lo que se decide con ellas es puro y vive en
// siguiente_paso.ts. Ningún dato de personas viaja ni vuelve.
import { ErrorApi, obtenerIndicadores, obtenerMejora } from "./api";
import { leer, obtener, precargar } from "./precarga";
import { obtenerR18, type R18DelCurso } from "./r18";
import { rechazadasDe } from "./secciones_del_profesor";
import {
  conteoDePendientes,
  cursosSinControl,
  estadoDeLaLlegada,
  necesitaAnalisis,
  numerosRepetidos,
  pasoDeLaSeccion,
  pasoDelCurso,
  subeEn,
  type AnalisisDeLaCarga,
  type Documento,
  type EstadoDeLaLlegada,
} from "./siguiente_paso";
import type { Avance, Seccion, Usuario } from "./tipos";

/** Un 409 o un 403 de la ruta 29 deja el curso fuera, sin mensaje (FR-279). */
const fueraDelCurso = (e: unknown) => e instanceof ErrorApi && (e.status === 409 || e.status === 403);

/** FR-279. La ruta 29 de cada curso de `coordina_en_periodo_vigente`, sin los que responden 409 o 403. Sin periodo no sale ninguna. */
async function cursosDe(usuario: Usuario, periodo: string | undefined, avisar: boolean): Promise<R18DelCurso[]> {
  if (periodo === undefined) return [];
  const cursos = await Promise.all(
    (usuario.coordina_en_periodo_vigente ?? []).map((c) =>
      obtenerR18(periodo, c, avisar).catch((e: unknown) => {
        if (fueraDelCurso(e)) return null;
        throw e;
      }),
    ),
  );
  return cursos.filter((c): c is R18DelCurso => c !== null);
}

/** Lo que P13 dibuja: su estado y lo que cada estado necesita para sus textos y sus descargas. */
export interface LaLlegada {
  periodo: string | undefined;
  estado: EstadoDeLaLlegada;
  /** AD-422. Los números de sección repetidos entre las secciones de la cuenta. */
  repetidos: ReadonlySet<string>;
  /** Los SO de cada carga declarada, para una descarga por SO cuando son dos o más (spec 024). */
  sos: ReadonlyMap<number, number[]>;
  /** FR-346 y AD-475. Los cursos con botón «Ver el R-18 del curso», calculados con el estado final, el de después de la ruta 17. */
  r18SinControl: string[];
}

const sosDe = (a: AnalisisDeLaCarga | { datos: { indicadores: { so: number }[] } }) =>
  [...new Set(a.datos.indicadores.map(({ so }) => so))].sort((x, y) => x - y);

/**
 * FR-277 a FR-292. Pide la ruta 4 y la 8 del periodo vigente, las rutas 13 y 14 de las cargas en paso 2 o 3, la 29 de cada curso que
 * la cuenta coordina, la 17 solo si un R-18 espera R-17, y la 13 de cada carga declarada para el fin. Cualquier error que no sea el
 * 409 o el 403 de la ruta 29 rechaza todo, porque una llegada a medias diría un siguiente paso falso (AD-432).
 */
export async function cargarLaLlegada(usuario: Usuario, periodo: string | undefined): Promise<LaLlegada> {
  const [secciones, cargas, cursos] = await Promise.all([obtener("secciones", periodo), obtener("cargas", periodo), cursosDe(usuario, periodo, true)]);
  const propias = secciones.filter((s) => subeEn(s, usuario));
  const rechazadas = rechazadasDe(propias, cargas);
  const analisis = new Map<number, AnalisisDeLaCarga>();
  await Promise.all(
    propias.filter(necesitaAnalisis).map(async (s) => {
      const [datos, mejora] = await Promise.all([obtenerIndicadores(s.carga_id!), obtenerMejora(s.carga_id!)]);
      analisis.set(s.carga_id!, { datos, mejora });
    }),
  );
  const documentos: Documento[] = [];
  for (const s of propias) {
    const doc = pasoDeLaSeccion(s, rechazadas.has(s.seccion_id), s.carga_id === null ? undefined : analisis.get(s.carga_id));
    if (doc !== null) documentos.push(doc);
  }
  documentos.push(...cursos.map(pasoDelCurso));
  const sinPlan = propias.filter((s) => !s.tiene_plan);
  const repetidos = numerosRepetidos(propias);
  let estado = estadoDeLaLlegada(documentos, sinPlan, { repetidos });
  if (estado.tipo === "espera" && documentos.some((d) => d.tipo === "R18" && d.paso === 1)) {
    // R25-028. La etapa de la ruta 17 separa la sección sin carga de la que no tiene profesor.
    const avance: Avance = await obtener("avance", periodo);
    estado = estadoDeLaLlegada(documentos, sinPlan, { avance, repetidos });
  }
  const sos = new Map<number, number[]>();
  if (estado.tipo === "fin") {
    await Promise.all(
      estado.declarados
        .filter((d) => !d.superaPlantilla && d.seccion.carga_id !== null)
        .map(async ({ seccion }) => {
          const id = seccion.carga_id!;
          sos.set(id, sosDe(analisis.get(id) ?? { datos: await obtenerIndicadores(id) }));
        }),
    );
  }
  return { periodo: periodo ?? secciones[0]?.periodo, estado, repetidos, sos, r18SinControl: cursosSinControl(documentos, estado) };
}

/**
 * FR-289 y FR-290. El conteo del menú con la ruta 4 de la memoria de la pestaña y la 29 de cada curso, sin las rutas 13 y 14. La ruta 4
 * sale con precargar, que no la consume, para que P13 la reciba sin pedirla otra vez. Sin `r17` en la ruta 4 no hay conteo (null). Con
 * `excluir`, no cuenta esa sección (por su seccion_id) o ese curso (por su código), para saber si a la cuenta le queda otro pendiente después de declarar (FR-296).
 */
export async function contarLoPendiente(usuario: Usuario, periodo: string | undefined, excluir?: number | string): Promise<number | null> {
  const [, cursos] = await Promise.all([precargar(["secciones"], periodo, { avisar: false }), cursosDe(usuario, periodo, false)]);
  const secciones: Seccion[] | undefined = leer("secciones", periodo);
  if (secciones === undefined) throw new ErrorApi(0, "");
  return conteoDePendientes(
    secciones.filter((s) => s.seccion_id !== excluir),
    usuario,
    cursos.filter((c) => c.asignatura !== excluir),
  );
}

/**
 * Spec 025, FR-297. Si alguna de las secciones que faltan del curso es de la cuenta (la ruta 4 la trae con `puede_subir`), el paso 1
 * del R-18 es suyo y lleva «Ahora». Sin la ruta 4, no lo es.
 */
export async function faltaUnaSeccionPropia(periodo: string, asignatura: string, numeros: readonly string[]): Promise<boolean> {
  await precargar(["secciones"], periodo, { avisar: false });
  const secciones: Seccion[] | undefined = leer("secciones", periodo);
  return (secciones ?? []).some((s) => s.asignatura.codigo === asignatura && numeros.includes(s.numero) && s.puede_subir && s.tiene_plan);
}
