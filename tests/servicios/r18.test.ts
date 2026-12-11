// Spec 022, T352. Las funciones de src/servicios/r18.ts, una por ruta (29, 30 y 31, contrato, sección 22): la consulta cerrada, el
// cuerpo cerrado, el detail de los errores y el borrador del 409 por versión. Solo datos inventados: el curso 999001 del 2026-2.
import { afterEach, describe, expect, it, vi } from "vitest";
import { alSesionVencida, ErrorApi } from "../../src/servicios/api";
import { borradorDelConflictoR18, declararR18, guardarBorradorR18, obtenerR18, type CuerpoBorradorR18, type R18DelCurso } from "../../src/servicios/r18";
import { json, simularApi } from "../ayudas";

const R18: R18DelCurso = {
  periodo: "2026-2",
  asignatura: "999001",
  listo: true,
  faltan: 0,
  total: 3,
  una_seccion: false,
  bloqueo: null,
  secciones: [
    { numero: "901", listo: true, motivo: null },
    { numero: "902", listo: true, motivo: null },
    { numero: "903", listo: true, motivo: null },
  ],
  indicadores: [
    {
      pi: "5.1",
      tipo: "OPORTUNIDAD_MEJORA",
      calificados: 100,
      logrados: 78,
      logro_pct: 78,
      meta_pct: 80,
      semaforo: "ROJO",
      secciones: [
        {
          numero: "903",
          logro_pct: 63,
          tipo: "OPORTUNIDAD_MEJORA",
          causa: "El tema se dictó con retraso.",
          accion: "Adelantar el tema.",
          categorias_causa: ["CONTENIDO"],
          categorias_accion: [],
        },
      ],
      conteos: {
        OPORTUNIDAD_MEJORA: { causa: { CONTENIDO: 1 }, accion: {} },
        BUENA_PRACTICA: { causa: {}, accion: {} },
      },
    },
  ],
  borrador: null,
  declaracion: null,
  desactualizada: false,
  puede_editar: true,
  tope_por_campo: 800,
};

const RUTA = "?periodo=2026-2&asignatura=999001";
const CUERPO = {
  version: 0,
  indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "Falta práctica guiada en clase.", accion: null }],
};
const OTRA_PESTANA = "Otra pestaña guardó un texto más reciente.";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("obtenerR18, la ruta 29", () => {
  it("pide GET /api/r18 con el periodo y la asignatura, en el mismo origen y con credenciales, y devuelve el cuerpo tal cual", async () => {
    const { llamadas } = simularApi({ [`GET /api/r18${RUTA}`]: json(200, R18) });
    expect(await obtenerR18("2026-2", "999001")).toEqual(R18);
    expect(llamadas.map((l) => l.clave)).toEqual([`GET /api/r18${RUTA}`]);
    expect(llamadas[0].init?.credentials).toBe("same-origin");
  });

  it.each([
    [403, "Esta página es de la Coordinación."],
    [409, "Ninguna sección del curso está a su cargo en el periodo."],
    [422, "El periodo no tiene la forma AAAA-C."],
  ])("el %i trae su detail y no devuelve cifras", async (estado, detail) => {
    simularApi({ [`GET /api/r18${RUTA}`]: json(estado, { detail }) });
    const error = (await obtenerR18("2026-2", "999001").catch((e: unknown) => e)) as ErrorApi;
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ status: estado, detail });
  });

  it("un 401 avisa a la sesión vencida, salvo que quien llama lo calle", async () => {
    simularApi({ [`GET /api/r18${RUTA}`]: json(401, { detail: "La sesión venció. Ingrese otra vez." }) });
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    await obtenerR18("2026-2", "999001").catch(() => undefined);
    expect(oyente).toHaveBeenCalledWith("La sesión venció. Ingrese otra vez.");
    oyente.mockClear();
    await obtenerR18("2026-2", "999001", false).catch(() => undefined);
    quitar();
    expect(oyente).not.toHaveBeenCalled();
  });

  it("un cuerpo que no es JSON no se muestra crudo", async () => {
    simularApi({ [`GET /api/r18${RUTA}`]: { status: 200, texto: "<html>protección</html>", tipo: "text/html" } });
    await expect(obtenerR18("2026-2", "999001")).rejects.toMatchObject({ detail: "El servicio no respondió. Intente de nuevo." });
  });
});

describe("guardarBorradorR18, la ruta 30", () => {
  const CLAVE = `PUT /api/r18/borrador${RUTA}`;

  it("envía PUT con el cuerpo del contrato y devuelve la versión nueva", async () => {
    const { llamadas } = simularApi({ [CLAVE]: json(200, { version: 1, actualizado_en: "2026-12-10T19:32:00Z" }) });
    expect(await guardarBorradorR18("2026-2", "999001", CUERPO)).toEqual({ version: 1, actualizado_en: "2026-12-10T19:32:00Z" });
    expect(llamadas[0].init?.method).toBe("PUT");
    expect(llamadas[0].init?.credentials).toBe("same-origin");
    expect(new Headers(llamadas[0].init?.headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(String(llamadas[0].init?.body))).toEqual(CUERPO);
    expect(llamadas[0].init).not.toHaveProperty("keepalive");
  });

  it("manda las dos listas de categorías cuando el cuerpo las trae y deja fuera cualquier otra clave", async () => {
    const { llamadas } = simularApi({ [CLAVE]: json(200, { version: 1, actualizado_en: null }) });
    const sucio = {
      version: 0,
      indicadores: [
        { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: "b", categorias_causa: ["CONTENIDO"], categorias_accion: [], responsable: "x" },
      ],
    };
    await guardarBorradorR18("2026-2", "999001", sucio as never);
    expect(JSON.parse(String(llamadas[0].init?.body))).toEqual({
      version: 0,
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: "b", categorias_causa: ["CONTENIDO"], categorias_accion: [] }],
    });
  });

  it("sin las listas en el cuerpo (un Back anterior) no manda ninguna de las dos claves", async () => {
    const { llamadas } = simularApi({ [CLAVE]: json(200, { version: 1, actualizado_en: null }) });
    await guardarBorradorR18("2026-2", "999001", { version: 0, indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: "b" }] });
    expect(JSON.parse(String(llamadas[0].init?.body))).toEqual({
      version: 0,
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: "b" }],
    });
  });

  it("el primer guardado lleva la versión 0 (FR-148) y cada indicador su tipo, y el tipo de cada PI no se pierde", async () => {
    const { llamadas } = simularApi({ [CLAVE]: json(200, { version: 1, actualizado_en: null }) });
    await guardarBorradorR18("2026-2", "999001", {
      version: 0,
      indicadores: [
        { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: null },
        { pi: "5.2", tipo: "BUENA_PRACTICA", causa: null, accion: "b" },
      ],
    });
    const cuerpo = JSON.parse(String(llamadas[0].init?.body)) as { version: unknown; indicadores: Array<Record<string, unknown>> };
    expect(cuerpo.version).toBe(0);
    expect(cuerpo.indicadores).toEqual([
      { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "a", accion: null },
      { pi: "5.2", tipo: "BUENA_PRACTICA", causa: null, accion: "b" },
    ]);
  });

  it("los tipos lo exigen: la versión nula y un indicador sin tipo no compilan", () => {
    // tsc recorre tests/, así que estas dos líneas fallan si CuerpoBorradorR18 vuelve a aceptar `null` o un tipo ausente.
    // @ts-expect-error la versión del primer guardado es 0, no nula (FR-148)
    const sinVersion: CuerpoBorradorR18 = { version: null, indicadores: [] };
    // @ts-expect-error cada indicador del cuerpo lleva su tipo (FR-148)
    const sinTipo: CuerpoBorradorR18 = { version: 0, indicadores: [{ pi: "5.1", causa: "a", accion: "b" }] };
    expect([sinVersion, sinTipo]).toHaveLength(2);
  });

  it("con keepalive deja salir el guardado de pagehide", async () => {
    const { llamadas } = simularApi({ [CLAVE]: json(200, { version: 1, actualizado_en: null }) });
    await guardarBorradorR18("2026-2", "999001", CUERPO, { keepalive: true });
    expect(llamadas[0].init?.keepalive).toBe(true);
  });

  it("el 409 por versión trae el borrador vigente con el tipo de cada PI y con sus listas de categorías si las trae", async () => {
    const listas = { categorias_causa: ["ALUMNOS" as const], categorias_accion: [] };
    const vigente = {
      version: 2,
      actualizado_en: "2026-12-10T19:40:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "otra", accion: null, ...listas }],
    };
    simularApi({ [CLAVE]: json(409, { detail: OTRA_PESTANA, borrador: vigente }) });
    const error = await guardarBorradorR18("2026-2", "999001", CUERPO).catch((e: unknown) => e);
    expect(borradorDelConflictoR18(error)).toEqual(vigente);
  });

  it("el 409 por versión de un Back anterior trae el borrador vigente sin las claves de categorías", async () => {
    const vigente = {
      version: 2,
      actualizado_en: "2026-12-10T19:40:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "otra", accion: null }],
    };
    simularApi({ [CLAVE]: json(409, { detail: OTRA_PESTANA, borrador: vigente }) });
    const error = await guardarBorradorR18("2026-2", "999001", CUERPO).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 409, detail: OTRA_PESTANA });
    expect(borradorDelConflictoR18(error)).toEqual(vigente);
  });

  it("un 409 de reglas distintas no trae borrador y no se confunde con el de versión", async () => {
    simularApi({ [CLAVE]: json(409, { detail: "El curso tiene una sola sección." }) });
    const error = await guardarBorradorR18("2026-2", "999001", CUERPO).catch((e: unknown) => e);
    expect(borradorDelConflictoR18(error)).toBeNull();
    expect(error).toMatchObject({ status: 409, detail: "El curso tiene una sola sección." });
  });

  it("borradorDelConflictoR18 ignora lo que no es un 409 de ErrorApi con borrador", () => {
    expect(borradorDelConflictoR18(new Error("x"))).toBeNull();
    expect(borradorDelConflictoR18(new ErrorApi(422, "x"))).toBeNull();
    expect(borradorDelConflictoR18(new ErrorApi(409, "x", false, null, { borrador: null }))).toBeNull();
    expect(borradorDelConflictoR18(undefined)).toBeNull();
  });

  it("un 422 trae su detail", async () => {
    const detail = "La declaración no puede llevar códigos ni correos. Describa las causas y las acciones sin datos de estudiantes.";
    simularApi({ [CLAVE]: json(422, { detail }) });
    await expect(guardarBorradorR18("2026-2", "999001", CUERPO)).rejects.toMatchObject({ status: 422, detail });
  });

  it("un borrador no invalida lo recordado y una declaración sí", async () => {
    const { epocaDeLosDatos } = await import("../../src/servicios/api");
    simularApi({
      [CLAVE]: json(200, { version: 1, actualizado_en: null }),
      [`POST /api/r18/declaracion${RUTA}`]: json(201, { declarada_en: "2026-12-10T20:30:00Z", indicadores: [] }),
    });
    const antes = epocaDeLosDatos();
    await guardarBorradorR18("2026-2", "999001", CUERPO);
    expect(epocaDeLosDatos()).toBe(antes);
    await declararR18("2026-2", "999001", 1);
    expect(epocaDeLosDatos()).toBeGreaterThan(antes);
  });
});

describe("declararR18, la ruta 31", () => {
  const CLAVE = `POST /api/r18/declaracion${RUTA}`;

  it("envía POST con solo la versión y devuelve la declaración", async () => {
    const declaracion = {
      declarada_en: "2026-12-10T20:30:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "Falta práctica.", accion: "Agregar talleres." }],
    };
    const { llamadas } = simularApi({ [CLAVE]: json(201, declaracion) });
    expect(await declararR18("2026-2", "999001", 2)).toEqual(declaracion);
    expect(llamadas[0].init?.method).toBe("POST");
    expect(JSON.parse(String(llamadas[0].init?.body))).toEqual({ version: 2 });
  });

  it.each([
    [422, "Complete la causa y la acción de cada indicador."],
    [409, "El borrador cambió después de este guardado. Guarde otra vez antes de declarar."],
  ])("el %i trae su detail y ninguna declaración", async (estado, detail) => {
    simularApi({ [CLAVE]: json(estado, { detail }) });
    await expect(declararR18("2026-2", "999001", 2)).rejects.toMatchObject({ status: estado, detail });
  });
});

describe("la consulta de las tres rutas es cerrada", () => {
  const MALOS_PERIODOS = ["../x", "2026-1?x=1", "//otro.host", "2026-13", "2026", ""];
  const MALAS_ASIGNATURAS = ["../x", "999001?x=1", "999001/../../x", "Q43", "45 002", "", "1234567890123"];
  const funciones: [string, (p: string, a: string) => Promise<unknown>][] = [
    ["obtenerR18", (p, a) => obtenerR18(p, a)],
    ["guardarBorradorR18", (p, a) => guardarBorradorR18(p, a, CUERPO)],
    ["declararR18", (p, a) => declararR18(p, a, 1)],
  ];

  it.each(funciones)("%s no sale a la red con un periodo o una asignatura mal formados", async (_nombre, llamar) => {
    const { falso } = simularApi({});
    for (const periodo of MALOS_PERIODOS) await expect(llamar(periodo, "999001")).rejects.toMatchObject({ status: 422 });
    for (const asignatura of MALAS_ASIGNATURAS) await expect(llamar("2026-2", asignatura)).rejects.toMatchObject({ status: 422 });
    expect(falso).not.toHaveBeenCalled();
  });
});
