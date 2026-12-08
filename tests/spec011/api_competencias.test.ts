// Spec 011, T042 y T043. Las rutas 24 y 25 de src/servicios/api.ts sigue las validaciones cerradas del resto (S7044 y S8476 de SonarCloud): el
// periodo es AAAA-C y el filtro de profesor viaja codificado o no sale, como la API da 422 antes de leer la base.
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorApi, obtenerCompetencias, obtenerEvolucionDeCompetencia } from "../../src/servicios/api";
import { json, simularApi } from "../ayudas";
import { competenciasAmb2026_2, evolucionG4 } from "../respuestas_competencias";

const BASE = "https://front.example";
const PERIODOS_MALOS = ["2026", "2026-12", "26-2", "2026-2&x=1", "2026-2#a", "../x", "//otro.host", "", "2026-2/../x"];

afterEach(() => {
  vi.unstubAllGlobals();
});

function fetchFalso() {
  const urls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL) => {
      urls.push(String(entrada));
      return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    }),
  );
  return urls;
}

describe("ruta 24 de api.ts", () => {
  it("pide las competencias del periodo sin filtro con «Todos» y sin el parámetro profesor, en el mismo origen", async () => {
    const urls = fetchFalso();
    await obtenerCompetencias("2026-2");
    await obtenerCompetencias("2026-2", "");
    await obtenerCompetencias("2026-2", undefined);
    expect(urls).toEqual(Array(3).fill("/api/resumen-carrera/competencias?periodo=2026-2"));
    for (const u of urls) expect(new URL(u, BASE).host).toBe("front.example");
  });

  it("manda el nombre del profesor codificado, también con caracteres que cambiarían la consulta", async () => {
    const urls = fetchFalso();
    await obtenerCompetencias("2026-2", "Profesor Inventado Uno");
    await obtenerCompetencias("2026-2", "Ñandú & Co=1#x");
    expect(urls[0]).toBe("/api/resumen-carrera/competencias?periodo=2026-2&profesor=Profesor+Inventado+Uno");
    const segunda = new URL(urls[1], BASE);
    expect(segunda.pathname).toBe("/api/resumen-carrera/competencias");
    expect([...segunda.searchParams.keys()]).toEqual(["periodo", "profesor"]);
    expect(segunda.searchParams.get("profesor")).toBe("Ñandú & Co=1#x");
    expect(segunda.hash).toBe("");
  });

  it("no manda carrera: la API toma la primera del alcance (contrato, sección 17.4)", async () => {
    const urls = fetchFalso();
    await obtenerCompetencias("2026-2", "Profesor Inventado Uno");
    expect(new URL(urls[0], BASE).searchParams.has("carrera")).toBe(false);
  });

  it.each(PERIODOS_MALOS)("un periodo %j no sale de la ruta 24", async (periodo) => {
    const urls = fetchFalso();
    await expect(obtenerCompetencias(periodo)).rejects.toMatchObject({ status: 422 });
    expect(urls).toEqual([]);
  });

  it("un nombre de más de 120 caracteres no sale y lleva el 422 de la API, sin repetir el valor", async () => {
    const urls = fetchFalso();
    const error = await obtenerCompetencias("2026-2", "P".repeat(121)).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ status: 422, detail: "El nombre del profesor no es válido." });
    expect(urls).toEqual([]);
    await obtenerCompetencias("2026-2", "P".repeat(120));
    expect(urls).toHaveLength(1);
  });

  it("devuelve el cuerpo tal cual y el 422 y el 403 de la API con su detail", async () => {
    simularApi({ "GET /api/resumen-carrera/competencias?periodo=2026-2": json(200, competenciasAmb2026_2) });
    expect(await obtenerCompetencias("2026-2")).toEqual(competenciasAmb2026_2);
    simularApi({
      "GET /api/resumen-carrera/competencias?periodo=2026-2&profesor=X": json(422, { detail: "El nombre del profesor no es válido." }),
      "GET /api/resumen-carrera/competencias?periodo=2026-1": json(403, { detail: "Esta página es de la Coordinación." }),
    });
    await expect(obtenerCompetencias("2026-2", "X")).rejects.toMatchObject({ status: 422, detail: "El nombre del profesor no es válido." });
    await expect(obtenerCompetencias("2026-1")).rejects.toMatchObject({ status: 403, detail: "Esta página es de la Coordinación." });
  });
});

const COMPETENCIAS_MALAS = ["g4", "G", "G100", "H4", "G04", "G4&x=1", "G4#a", "../x", "//otro.host", "", "G4/../x", "E0x", "G 4"];

describe("ruta 25 de api.ts", () => {
  it("pide la evolución de la competencia sin filtro con «Todos» y sin el parámetro profesor, en el mismo origen", async () => {
    const urls = fetchFalso();
    await obtenerEvolucionDeCompetencia("G4");
    await obtenerEvolucionDeCompetencia("E3", "");
    await obtenerEvolucionDeCompetencia("G8", undefined);
    expect(urls).toEqual([
      "/api/resumen-carrera/competencias/evolucion?competencia=G4",
      "/api/resumen-carrera/competencias/evolucion?competencia=E3",
      "/api/resumen-carrera/competencias/evolucion?competencia=G8",
    ]);
    for (const u of urls) expect(new URL(u, BASE).host).toBe("front.example");
  });

  it("manda el profesor con el mismo parámetro y la misma codificación que la ruta 24, y no manda carrera", async () => {
    const urls = fetchFalso();
    await obtenerEvolucionDeCompetencia("G4", "Profesor Inventado Uno");
    await obtenerEvolucionDeCompetencia("G4", "Ñandú & Co=1#x");
    expect(urls[0]).toBe("/api/resumen-carrera/competencias/evolucion?competencia=G4&profesor=Profesor+Inventado+Uno");
    const segunda = new URL(urls[1], BASE);
    expect(segunda.pathname).toBe("/api/resumen-carrera/competencias/evolucion");
    expect([...segunda.searchParams.keys()]).toEqual(["competencia", "profesor"]);
    expect(segunda.searchParams.get("profesor")).toBe("Ñandú & Co=1#x");
    expect(segunda.hash).toBe("");
  });

  it.each(COMPETENCIAS_MALAS)("una competencia %j no sale de la ruta 25", async (competencia) => {
    const urls = fetchFalso();
    await expect(obtenerEvolucionDeCompetencia(competencia)).rejects.toMatchObject({
      status: 422,
      detail: "La competencia no tiene la forma de una letra G o E seguida de su número.",
    });
    expect(urls).toEqual([]);
  });

  it("un nombre de más de 120 caracteres no sale y lleva el 422 de la API, sin repetir el valor", async () => {
    const urls = fetchFalso();
    const error = await obtenerEvolucionDeCompetencia("G4", "P".repeat(121)).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ status: 422, detail: "El nombre del profesor no es válido." });
    expect(urls).toEqual([]);
    await obtenerEvolucionDeCompetencia("G4", "P".repeat(120));
    expect(urls).toHaveLength(1);
  });

  it("devuelve el cuerpo tal cual y el 422 y el 403 de la API con su detail", async () => {
    simularApi({ "GET /api/resumen-carrera/competencias/evolucion?competencia=G4": json(200, evolucionG4) });
    expect(await obtenerEvolucionDeCompetencia("G4")).toEqual(evolucionG4);
    simularApi({
      "GET /api/resumen-carrera/competencias/evolucion?competencia=G4&profesor=X": json(422, { detail: "El nombre del profesor no es válido." }),
      "GET /api/resumen-carrera/competencias/evolucion?competencia=G5": json(403, { detail: "Esta página es de la Coordinación." }),
    });
    await expect(obtenerEvolucionDeCompetencia("G4", "X")).rejects.toMatchObject({ status: 422, detail: "El nombre del profesor no es válido." });
    await expect(obtenerEvolucionDeCompetencia("G5")).rejects.toMatchObject({ status: 403, detail: "Esta página es de la Coordinación." });
  });
});
