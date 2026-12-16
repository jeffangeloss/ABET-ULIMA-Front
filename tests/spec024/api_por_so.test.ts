// Spec 024, T540 y T570. Las rutas 7 y 19 de src/servicios/api.ts con el parámetro `so` (contrato, sección 23). Cada valor
// esperado está escrito a mano y no sale de la función que se prueba. Solo datos inventados.
import { afterEach, describe, expect, it, vi } from "vitest";
import { descargarR17, descargarZipDelCurso, ErrorApi, urlR17 } from "../../src/servicios/api";
import { fetchCon } from "../ayudas";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

afterEach(() => {
  vi.unstubAllGlobals();
});

function zip(disposicion: string | null, r18: string | null = "INCLUIDO"): Response {
  const cabeceras: Record<string, string> = { "content-type": "application/zip" };
  if (disposicion !== null) cabeceras["content-disposition"] = disposicion;
  if (r18 !== null) cabeceras["x-abet-r18"] = r18;
  return new Response("PK-inventado", { status: 200, headers: cabeceras });
}

function libro(disposicion: string | null): Response {
  const cabeceras: Record<string, string> = { "content-type": XLSX };
  if (disposicion !== null) cabeceras["content-disposition"] = disposicion;
  return new Response("PK-inventado", { status: 200, headers: cabeceras });
}

describe("descargarZipDelCurso con so, la ruta 19", () => {
  it("suma so a la consulta solo cuando viene y lo deja fuera cuando falta", async () => {
    const pedidos = fetchCon(() => zip('attachment; filename="R017_450010_2026-2_SO2.zip"'));
    await descargarZipDelCurso("2026-2", "450010", 2);
    await descargarZipDelCurso("2026-2", "450010");
    expect(pedidos.map((p) => p.url)).toEqual([
      "/api/resumen-curso/r17.zip?periodo=2026-2&asignatura=450010&so=2",
      "/api/resumen-curso/r17.zip?periodo=2026-2&asignatura=450010",
    ]);
    expect(pedidos[0].init?.credentials).toBe("same-origin");
  });

  it("con so y X-ABET-R18 en INCLUIDO devuelve el blob y el nombre", async () => {
    fetchCon(() => zip('attachment; filename="R017_450010_2026-2_SO2.zip"', "INCLUIDO"));
    const z = await descargarZipDelCurso("2026-2", "450010", 2);
    expect(z.nombre).toBe("R017_450010_2026-2_SO2.zip");
    expect(z.blob.size).toBe(12);
  });

  it.each([
    ["SIN_DECLARAR", "SIN_DECLARAR"],
    ["R17_PENDIENTES", "R17_PENDIENTES"],
    ["la cabecera ausente", null],
  ])("con so y un 200 sin INCLUIDO (%s) lanza ErrorApi con el texto de FR-270 y r18", async (_caso, cabecera) => {
    fetchCon(() => zip('attachment; filename="R017_450010_2026-2_SO2.zip"', cabecera));
    const error = (await descargarZipDelCurso("2026-2", "450010", 2).catch((e: unknown) => e)) as ErrorApi;
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.detail).toBe(
      "El .zip del SO 2 llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.",
    );
    expect(error.r18).toBe(cabecera);
  });

  it("con so, un 200 con SIN_DECLARAR y el cuerpo cortado lanza el error de FR-270 con r18, sin leer el cuerpo", async () => {
    // Revisión de Codex del 2026-12-15. El código se lee de la cabecera antes del cuerpo, así que un corte no lo pierde.
    const cortado = new ReadableStream({
      start(control) {
        control.error(new Error("conexión cortada"));
      },
    });
    fetchCon(
      () =>
        new Response(cortado, {
          status: 200,
          headers: { "content-type": "application/zip", "x-abet-r18": "SIN_DECLARAR" },
        }),
    );
    const error = (await descargarZipDelCurso("2026-2", "450010", 2).catch((e: unknown) => e)) as ErrorApi;
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.detail).toBe(
      "El .zip del SO 2 llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.",
    );
    expect(error.r18).toBe("SIN_DECLARAR");
  });

  it("sin so y un 200 sin X-ABET-R18 devuelve el blob", async () => {
    fetchCon(() => zip('attachment; filename="R017_450010_2026-2.zip"', null));
    const z = await descargarZipDelCurso("2026-2", "450010");
    expect(z.nombre).toBe("R017_450010_2026-2.zip");
    expect(z.blob.size).toBe(12);
  });

  it("un 409 trae el código de X-ABET-R18 en ErrorApi.r18 y sin la cabecera queda en null", async () => {
    const cuerpo = JSON.stringify({ detail: "Falta declarar." });
    fetchCon(() => new Response(cuerpo, { status: 409, headers: { "content-type": "application/json", "x-abet-r18": " SIN_DECLARAR " } }));
    const con = (await descargarZipDelCurso("2026-2", "450010", 2).catch((e: unknown) => e)) as ErrorApi;
    expect(con.r18).toBe("SIN_DECLARAR");
    fetchCon(() => new Response(cuerpo, { status: 409, headers: { "content-type": "application/json" } }));
    const sin = (await descargarZipDelCurso("2026-2", "450010", 2).catch((e: unknown) => e)) as ErrorApi;
    expect(sin.r18).toBeNull();
    expect(new ErrorApi(500, "x").r18).toBeNull();
  });

  it.each([
    ["el filename ASCII", 'attachment; filename="R017_450010_2026-2_SO2.zip"', "R017_450010_2026-2_SO2.zip"],
    [
      "un filename* que cumple la lista cerrada",
      `attachment; filename="R017_450010_2026-2_SO2.zip"; filename*=UTF-8''450010%20GESTI%C3%93N%20SOSTENIBLE%20DE%20RESIDUOS%20%28SO%202%29.zip`,
      "450010 GESTIÓN SOSTENIBLE DE RESIDUOS (SO 2).zip",
    ],
    [
      "un filename* con ..%2F",
      `attachment; filename="R017_450010_2026-2_SO2.zip"; filename*=UTF-8''..%2F..%2Fx.zip`,
      "R017_450010_2026-2_SO2.zip",
    ],
    ["un filename* que termina en .exe y sin filename", `attachment; filename*=UTF-8''450010%20GESTI%C3%93N.exe`, "R017_450010_2026-2_SO2.zip"],
    ["un filename* sin .zip", `attachment; filename*=UTF-8''450010%20GESTI%C3%93N%20%28SO%202%29`, "R017_450010_2026-2_SO2.zip"],
    ["un filename* con barra invertida", `attachment; filename*=UTF-8''450010%5CGESTI%C3%93N.zip`, "R017_450010_2026-2_SO2.zip"],
    ["un filename ASCII con ruta", 'attachment; filename="../R017.zip"', "R017_450010_2026-2_SO2.zip"],
    ["sin nombre", "attachment", "R017_450010_2026-2_SO2.zip"],
    ["sin cabecera", null, "R017_450010_2026-2_SO2.zip"],
  ])("con so=2 el nombre sale de %s", async (_caso, cabecera, esperado) => {
    fetchCon(() => zip(cabecera));
    expect((await descargarZipDelCurso("2026-2", "450010", 2)).nombre).toBe(esperado);
  });

  it("sin so el respaldo del nombre sigue siendo el de hoy, sin el SO", async () => {
    fetchCon(() => zip("attachment"));
    expect((await descargarZipDelCurso("2026-2", "450010")).nombre).toBe("R017_450010_2026-2.zip");
  });

  it.each([0, -1, 21, 1.5, Number.NaN, 100])("el so %s no sale a la red", async (so) => {
    const pedidos = fetchCon(() => zip("attachment"));
    await expect(descargarZipDelCurso("2026-2", "450010", so)).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });

  it.each([1, 9, 20])("el so %s en el borde del rango sí sale a la red", async (so) => {
    const pedidos = fetchCon(() => zip("attachment"));
    await descargarZipDelCurso("2026-2", "450010", so);
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].url).toBe(`/api/resumen-curso/r17.zip?periodo=2026-2&asignatura=450010&so=${so}`);
  });

  it("un 422 del SO no medido llega como ErrorApi con su detail y sin archivo", async () => {
    fetchCon(
      () => new Response(JSON.stringify({ detail: "El curso no mide el SO 2 en el periodo." }), { status: 422, headers: { "content-type": "application/json" } }),
    );
    const error = (await descargarZipDelCurso("2026-2", "450010", 2).catch((e: unknown) => e)) as ErrorApi;
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.status).toBe(422);
    expect(error.detail).toBe("El curso no mide el SO 2 en el periodo.");
  });
});

describe("urlR17 y descargarR17 con so, la ruta 7", () => {
  it("urlR17 suma ?so= solo cuando viene", () => {
    expect(urlR17(7001, 5)).toBe("/api/cargas/7001/r17.xlsx?so=5");
    expect(urlR17(7001)).toBe("/api/cargas/7001/r17.xlsx");
  });

  it.each([0, 21, -3, 2.5, Number.NaN])("urlR17 rechaza el so %s con ErrorApi", (so) => {
    expect(() => urlR17(7001, so)).toThrow(ErrorApi);
  });

  it("descargarR17 pide la ruta con so, con credenciales, y devuelve el nombre de la cabecera", async () => {
    const pedidos = fetchCon(() => libro('attachment; filename="R017_450010_410_2026-2_SO2_PROVISIONAL.xlsx"'));
    const r = await descargarR17(7001, 2);
    expect(pedidos.map((p) => p.url)).toEqual(["/api/cargas/7001/r17.xlsx?so=2"]);
    expect(pedidos[0].init?.credentials).toBe("same-origin");
    expect(r.nombre).toBe("R017_450010_410_2026-2_SO2_PROVISIONAL.xlsx");
  });

  it.each([
    [2, 'attachment; filename="../x.xlsx"', "R017_carga_7001_SO2.xlsx"],
    [5, "attachment", "R017_carga_7001_SO5.xlsx"],
    [5, null, "R017_carga_7001_SO5.xlsx"],
    [2, 'attachment; filename="R017.exe"', "R017_carga_7001_SO2.xlsx"],
  ])("con so=%s y la cabecera %s el respaldo del nombre lleva el SO", async (so, cabecera, esperado) => {
    fetchCon(() => libro(cabecera));
    expect((await descargarR17(7001, so)).nombre).toBe(esperado);
  });

  it("sin so el respaldo del nombre sigue siendo el de hoy", async () => {
    const pedidos = fetchCon(() => libro("attachment"));
    expect((await descargarR17(7001)).nombre).toBe("R017_carga_7001.xlsx");
    expect(pedidos.map((p) => p.url)).toEqual(["/api/cargas/7001/r17.xlsx"]);
  });

  it("un so fuera de rango no sale a la red", async () => {
    const pedidos = fetchCon(() => libro("attachment"));
    await expect(descargarR17(7001, 21)).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });
});
