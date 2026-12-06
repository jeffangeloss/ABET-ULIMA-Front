// Spec 012, T031. La ruta 19 de src/servicios/api.ts pide el .zip con fetch y credenciales, lee el nombre del archivo en
// Content-Disposition y deja pasar el detail de un 409 o de un 413 (contrato, sección 18.2). Solo datos inventados.
import { afterEach, describe, expect, it, vi } from "vitest";
import { alSesionVencida, descargarZipDelCurso, ErrorApi } from "../../src/servicios/api";

const BASE = "https://front.example";
const PERIODOS_MALOS = ["../x", "2026-1?x=1", "2026-1#a", "//otro.host", "%2F..%2Fx", "2026-13", "2026", ""];
const ASIGNATURAS_MALAS = ["../x", "5643?x=1", "5643#a", "//otro.host", "5643/../../x", "Q43", "56 43", "", "1234567890123"];

afterEach(() => {
  vi.unstubAllGlobals();
});

function zip(disposicion: string | null = 'attachment; filename="R017_5643_2026-1.zip"', status = 200): Response {
  const cabeceras: Record<string, string> = { "content-type": "application/zip" };
  if (disposicion !== null) cabeceras["content-disposition"] = disposicion;
  return new Response("PK-inventado", { status, headers: cabeceras });
}

function json(status: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
}

/** fetch falso que responde lo dado y deja el registro de lo que recibió. */
function fetchCon(respuesta: () => Response) {
  const pedidos: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      pedidos.push({ url: String(entrada), init });
      return respuesta();
    }),
  );
  return pedidos;
}

describe("descargarZipDelCurso, la ruta 19", () => {
  it("pide el .zip en el mismo origen, con credenciales, y devuelve el nombre de la cabecera y el blob", async () => {
    const pedidos = fetchCon(() => zip());
    const r = await descargarZipDelCurso("2026-1", "5643");
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].url).toBe("/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643");
    expect(new URL(pedidos[0].url, BASE).host).toBe("front.example");
    expect(pedidos[0].init?.credentials).toBe("same-origin");
    expect((pedidos[0].init?.method ?? "GET").toUpperCase()).toBe("GET");
    expect(r.nombre).toBe("R017_5643_2026-1.zip");
    expect(r.blob).toBeInstanceOf(Blob);
    expect(await r.blob.text()).toBe("PK-inventado");
  });

  it.each([
    ['attachment; filename="R017_450002_2026-2.zip"', "R017_450002_2026-2.zip"],
    ["attachment; filename=R017_5643_2026-1.zip", "R017_5643_2026-1.zip"],
  ])("lee el nombre de %s", async (cabecera, esperado) => {
    fetchCon(() => zip(cabecera));
    expect((await descargarZipDelCurso("2026-1", "5643")).nombre).toBe(esperado);
  });

  it.each([
    ["sin cabecera", null],
    ["con un nombre sin .zip", 'attachment; filename="R017.exe"'],
    ["con una ruta en el nombre", 'attachment; filename="../../R017_5643_2026-1.zip"'],
    ["con una barra invertida", 'attachment; filename="..\\R017.zip"'],
    ["con espacios y tildes", 'attachment; filename="R017 Química.zip"'],
    ["sin nombre", "attachment"],
  ])("un nombre %s no se usa y el archivo queda con el nombre de siempre", async (_caso, cabecera) => {
    fetchCon(() => zip(cabecera));
    expect((await descargarZipDelCurso("2026-1", "5643")).nombre).toBe("R017_5643_2026-1.zip");
  });

  it("el 409 trae su detail y no devuelve ningún archivo", async () => {
    fetchCon(() => json(409, { detail: "Ninguna sección del curso tiene R-17 listo en el periodo." }));
    const error = await descargarZipDelCurso("2026-1", "5643").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).status).toBe(409);
    expect((error as ErrorApi).detail).toBe("Ninguna sección del curso tiene R-17 listo en el periodo.");
  });

  it("el 413 de la API trae su detail, no el del tamaño del export", async () => {
    const detail = "El .zip del curso supera el tamaño que el servidor puede entregar. Descargue los R-17 de cada sección en Cargas.";
    fetchCon(() => json(413, { detail }));
    const error = (await descargarZipDelCurso("2026-1", "5643").catch((e: unknown) => e)) as ErrorApi;
    expect(error.status).toBe(413);
    expect(error.detail).toBe(detail);
  });

  it("un 403 de la coordinación y un fallo de red no muestran nada crudo", async () => {
    fetchCon(() => json(403, { detail: "Esta página es de la Coordinación." }));
    expect(((await descargarZipDelCurso("2026-1", "5643").catch((e: unknown) => e)) as ErrorApi).detail).toBe(
      "Esta página es de la Coordinación.",
    );
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("sin red"); }));
    const caido = (await descargarZipDelCurso("2026-1", "5643").catch((e: unknown) => e)) as ErrorApi;
    expect(caido.status).toBe(0);
    expect(caido.detail).toBe("El servicio no respondió. Intente de nuevo.");
  });

  it("un 401 avisa a la sesión vencida, como las demás rutas", async () => {
    fetchCon(() => json(401, { detail: "La sesión venció. Ingrese otra vez." }));
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    await descargarZipDelCurso("2026-1", "5643").catch(() => undefined);
    quitar();
    expect(oyente).toHaveBeenCalledWith("La sesión venció. Ingrese otra vez.");
  });

  it("un 200 que no es un .zip no se entrega como archivo", async () => {
    fetchCon(() => new Response("<html>protección</html>", { status: 200, headers: { "content-type": "text/html" } }));
    const error = await descargarZipDelCurso("2026-1", "5643").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).detail).toBe("El servicio no respondió. Intente de nuevo.");
  });

  it.each(PERIODOS_MALOS)("un periodo %j no sale a la red", async (periodo) => {
    const pedidos = fetchCon(() => zip());
    await expect(descargarZipDelCurso(periodo, "5643")).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });

  it.each(ASIGNATURAS_MALAS)("una asignatura %j no sale a la red", async (asignatura) => {
    const pedidos = fetchCon(() => zip());
    await expect(descargarZipDelCurso("2026-1", asignatura)).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });
});
