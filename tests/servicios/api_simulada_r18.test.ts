// Spec 022, T352. Las rutas 29 a 31 de la API simulada de e2e/api_simulada.ts, con datos inventados de 999001 (tres secciones) y de
// 999002 (una sección). Un `page` falso recibe el manejador de page.route y las peticiones se le entregan una por una.
import type { Page, Route } from "@playwright/test";
import { describe, expect, it } from "vitest";
import { MSG_409_BORRADOR_CAMBIO, MSG_409_CURSO_AJENO, MSG_409_OTRA_PESTANA, MSG_422_CLASIFICACION, MSG_422_INCOMPLETO, simularApi, type Cuenta } from "../../e2e/api_simulada";
import type { R18DelCurso } from "../../src/servicios/r18";

async function instalar(cuenta: Cuenta = "coordinacion_curso") {
  let manejador: ((ruta: Route) => Promise<void>) | undefined;
  const page = {
    context: () => ({ addCookies: async () => undefined }),
    route: async (_patron: RegExp, m: (ruta: Route) => Promise<void>) => {
      manejador = m;
    },
  } as unknown as Page;
  const api = await simularApi(page, cuenta);
  async function pedir(metodo: string, url: string, cuerpo?: unknown) {
    let respuesta: { status: number; body: unknown } | undefined;
    const ruta = {
      request: () => ({ url: () => `http://localhost${url}`, method: () => metodo, postDataJSON: () => cuerpo }),
      fulfill: async (r: { status: number; body: string }) => {
        respuesta = { status: r.status, body: JSON.parse(r.body) };
      },
    } as unknown as Route;
    await manejador!(ruta);
    return respuesta!;
  }
  return { api, pedir };
}

const Q = (a: string, p = "2026-2") => `?periodo=${p}&asignatura=${a}`;
const CUERPO = (version: number, causa: string | null, accion: string | null, listas: Record<string, string[]> = {}) => ({
  version,
  indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa, accion, ...listas }],
});
const LISTAS = { categorias_causa: ["ALUMNOS", "CONTENIDO"], categorias_accion: ["METODOLOGIA"] };
const EN_ORDEN = { categorias_causa: ["CONTENIDO", "ALUMNOS"], categorias_accion: ["METODOLOGIA"] };

describe("la ruta 29 simulada", () => {
  it("999001 trae tres secciones con el R-17 listo, el PI 5.1 con 78 de 100 y puede_editar", async () => {
    const { pedir } = await instalar();
    const r = await pedir("GET", `/api/r18${Q("999001")}`);
    const curso = r.body as R18DelCurso;
    expect(r.status).toBe(200);
    expect(curso.secciones.map((s) => [s.numero, s.listo])).toEqual([["901", true], ["902", true], ["903", true]]);
    expect(curso.indicadores[0]).toMatchObject({ pi: "5.1", logrados: 78, calificados: 100, logro_pct: 78, tipo: "OPORTUNIDAD_MEJORA" });
    expect(curso.puede_editar).toBe(true);
    expect(curso.borrador).toBeNull();
  });

  it("999002 tiene una sección lista y puede iniciar el análisis del curso", async () => {
    const { pedir } = await instalar();
    const curso = (await pedir("GET", `/api/r18${Q("999002")}`)).body as R18DelCurso;
    expect(curso).toMatchObject({ total: 1, puede_editar: true, borrador: null, declaracion: null });
  });

  it("un curso ajeno o un periodo distinto responden el 409 del curso ajeno", async () => {
    const { pedir } = await instalar();
    expect(await pedir("GET", `/api/r18${Q("999099")}`)).toEqual({ status: 409, body: { detail: MSG_409_CURSO_AJENO } });
    expect((await pedir("GET", `/api/r18${Q("999001", "2026-1")}`)).status).toBe(409);
  });

  it("nada de lo que trae lleva nombres ni correos", async () => {
    const { pedir } = await instalar();
    const texto = JSON.stringify((await pedir("GET", `/api/r18${Q("999001")}`)).body) + JSON.stringify((await pedir("GET", `/api/r18${Q("999002")}`)).body);
    expect(texto).not.toMatch(/@|"profesor|"coordinador|"declarada_por/i);
  });

  it("sin sesión no responde datos y queda anotada como ruta sin respuesta", async () => {
    const { api, pedir } = await instalar("ninguna");
    expect((await pedir("GET", `/api/r18${Q("999001")}`)).status).toBe(500);
    expect(api.sinRespuesta).toEqual(["GET /api/r18"]);
  });
});

describe("las rutas 30 y 31 simuladas", () => {
  it("el primer guardado con la versión 0 da la versión 1 y la ruta 29 siguiente trae el borrador con el tipo de cada PI", async () => {
    const { pedir } = await instalar();
    const r = await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "Falta práctica guiada en clase.", null));
    expect(r).toEqual({ status: 200, body: { version: 1, actualizado_en: "2026-12-10T19:32:00Z" } });
    const curso = (await pedir("GET", `/api/r18${Q("999001")}`)).body as R18DelCurso;
    expect(curso.borrador).toEqual({
      version: 1,
      actualizado_en: "2026-12-10T19:32:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "Falta práctica guiada en clase.", accion: null, categorias_causa: [], categorias_accion: [] }],
    });
  });

  it("el borrador guarda las dos listas de categorías en el orden del catálogo (K2 y K4)", async () => {
    const { pedir } = await instalar();
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "a", "b", LISTAS));
    const curso = (await pedir("GET", `/api/r18${Q("999001")}`)).body as R18DelCurso;
    expect(curso.borrador?.indicadores).toEqual([{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: "b", ...EN_ORDEN }]);
  });

  it("un guardado con una versión vieja responde 409 con el borrador vigente y no cambia nada", async () => {
    const { pedir } = await instalar();
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "uno", null));
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(1, "dos", null));
    const r = await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(1, "tres", null));
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ detail: MSG_409_OTRA_PESTANA, borrador: { version: 2, indicadores: [{ causa: "dos" }] } });
  });

  it("declarar con causa y acción responde 201 con la hora y copia el borrador, y la ruta 29 lo devuelve", async () => {
    const { pedir } = await instalar();
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "Falta práctica.", "Agregar talleres.", LISTAS));
    const r = await pedir("POST", `/api/r18/declaracion${Q("999001")}`, { version: 1 });
    expect(r).toEqual({
      status: 201,
      body: {
        declarada_en: "2026-12-10T20:30:00Z",
        indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "Falta práctica.", accion: "Agregar talleres.", ...EN_ORDEN }],
      },
    });
    expect(((await pedir("GET", `/api/r18${Q("999001")}`)).body as R18DelCurso).declaracion?.declarada_en).toBe("2026-12-10T20:30:00Z");
  });

  it("declarar sin una categoría en la causa o en la acción responde el 422 de clasificación y no deja declaración (K3)", async () => {
    const { pedir } = await instalar();
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "Falta práctica.", "Agregar talleres.", { categorias_causa: ["ALUMNOS"], categorias_accion: [] }));
    expect(await pedir("POST", `/api/r18/declaracion${Q("999001")}`, { version: 1 })).toEqual({ status: 422, body: { detail: MSG_422_CLASIFICACION } });
    expect(((await pedir("GET", `/api/r18${Q("999001")}`)).body as R18DelCurso).declaracion).toBeNull();
  });

  it("declarar sin la acción responde 422 y no deja declaración", async () => {
    const { pedir } = await instalar();
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "Falta práctica.", "   "));
    expect(await pedir("POST", `/api/r18/declaracion${Q("999001")}`, { version: 1 })).toEqual({ status: 422, body: { detail: MSG_422_INCOMPLETO } });
    expect(((await pedir("GET", `/api/r18${Q("999001")}`)).body as R18DelCurso).declaracion).toBeNull();
  });

  it("declarar una versión que no es la guardada responde 409 y no declara", async () => {
    const { pedir } = await instalar();
    await pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "a", "b"));
    const r = await pedir("POST", `/api/r18/declaracion${Q("999001")}`, { version: 0 });
    expect(r.status).toBe(409);
    expect((r.body as { detail: string }).detail).toBe(MSG_409_BORRADOR_CAMBIO);
    // El texto literal del Back (app/rutas/mejora.py, BORRADOR_CAMBIO) y del escenario de la 022, no una frase propia de la simulada.
    expect(MSG_409_BORRADOR_CAMBIO).toBe("El borrador cambió después de este guardado. Guarde otra vez antes de declarar.");
  });

  it("un curso de una sección guarda y declara sus propios textos", async () => {
    const { pedir } = await instalar();
    const cuerpo = CUERPO(0, "La práctica cubre el instrumento.", "Mantener la práctica.", LISTAS);
    cuerpo.indicadores[0].tipo = "BUENA_PRACTICA";
    expect((await pedir("PUT", `/api/r18/borrador${Q("999002")}`, cuerpo)).status).toBe(200);
    expect((await pedir("POST", `/api/r18/declaracion${Q("999002")}`, { version: 1 })).status).toBe(201);
    const curso = (await pedir("GET", `/api/r18${Q("999002")}`)).body as R18DelCurso;
    expect(curso.declaracion?.indicadores).toEqual([{ ...cuerpo.indicadores[0], ...EN_ORDEN }]);
    expect(curso.indicadores[0].secciones[0].causa).toBe("Las prácticas guiadas se hicieron cada semana.");
  });

  it("el estado de un curso no pasa al otro ni a la instalación siguiente", async () => {
    const primera = await instalar();
    await primera.pedir("PUT", `/api/r18/borrador${Q("999001")}`, CUERPO(0, "a", "b"));
    const segunda = await instalar();
    expect(((await segunda.pedir("GET", `/api/r18${Q("999001")}`)).body as R18DelCurso).borrador).toBeNull();
  });
});
