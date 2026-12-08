// Spec 011, T041. La ruta 23 de src/servicios/api.ts sigue las validaciones cerradas del resto (S7044 y S8476 de SonarCloud): la
// asignatura son solo dígitos y el filtro de profesor viaja codificado o no sale, como la API da 422 antes de leer la base.
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorApi, obtenerEvolucionCurso } from "../../src/servicios/api";
import { json, simularApi } from "../ayudas";
import { evolucion5643 } from "../respuestas_evolucion";

const BASE = "https://front.example";
const ASIGNATURAS_MALAS = ["../x", "5643?x=1", "5643#a", "//otro.host", "5643/../../x", "Q43", "56 43", "", "1234567890123"];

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

describe("ruta 23 de api.ts", () => {
  it("pide la evolución de la asignatura sin filtro con «Todos» y sin el parámetro profesor, en el mismo origen", async () => {
    const urls = fetchFalso();
    await obtenerEvolucionCurso("5643");
    await obtenerEvolucionCurso("450002", "");
    await obtenerEvolucionCurso("5643", undefined);
    expect(urls).toEqual([
      "/api/resumen-curso/evolucion?asignatura=5643",
      "/api/resumen-curso/evolucion?asignatura=450002",
      "/api/resumen-curso/evolucion?asignatura=5643",
    ]);
    for (const u of urls) expect(new URL(u, BASE).host).toBe("front.example");
  });

  it("manda el nombre del profesor codificado, también con caracteres que cambiarían la consulta", async () => {
    const urls = fetchFalso();
    await obtenerEvolucionCurso("5643", "Profesor Inventado Setecientos Uno");
    await obtenerEvolucionCurso("5643", "Ñandú & Co=1#x");
    expect(urls[0]).toBe("/api/resumen-curso/evolucion?asignatura=5643&profesor=Profesor+Inventado+Setecientos+Uno");
    const segunda = new URL(urls[1], BASE);
    expect(segunda.pathname).toBe("/api/resumen-curso/evolucion");
    expect([...segunda.searchParams.keys()]).toEqual(["asignatura", "profesor"]);
    expect(segunda.searchParams.get("profesor")).toBe("Ñandú & Co=1#x");
    expect(segunda.hash).toBe("");
  });

  it.each(ASIGNATURAS_MALAS)("una asignatura %j no sale de la ruta 23", async (asignatura) => {
    const urls = fetchFalso();
    await expect(obtenerEvolucionCurso(asignatura)).rejects.toMatchObject({ status: 422 });
    expect(urls).toEqual([]);
  });

  it("un nombre de más de 120 caracteres no sale y lleva el 422 de la API, sin repetir el valor", async () => {
    const urls = fetchFalso();
    const error = await obtenerEvolucionCurso("5643", "P".repeat(121)).catch((e) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ status: 422, detail: "El nombre del profesor no es válido." });
    expect(urls).toEqual([]);
    // Con 120 caracteres sí sale.
    await obtenerEvolucionCurso("5643", "P".repeat(120));
    expect(urls).toHaveLength(1);
  });

  it("devuelve el cuerpo de la respuesta tal cual y el 422 y el 403 de la API con su detail", async () => {
    simularApi({ "GET /api/resumen-curso/evolucion?asignatura=5643": json(200, evolucion5643) });
    expect(await obtenerEvolucionCurso("5643")).toEqual(evolucion5643);
    simularApi({
      "GET /api/resumen-curso/evolucion?asignatura=5643&profesor=X": json(422, { detail: "El nombre del profesor no es válido." }),
      "GET /api/resumen-curso/evolucion?asignatura=5644": json(403, { detail: "Esta página es de la Coordinación." }),
    });
    await expect(obtenerEvolucionCurso("5643", "X")).rejects.toMatchObject({ status: 422, detail: "El nombre del profesor no es válido." });
    await expect(obtenerEvolucionCurso("5644")).rejects.toMatchObject({ status: 403, detail: "Esta página es de la Coordinación." });
  });
});
