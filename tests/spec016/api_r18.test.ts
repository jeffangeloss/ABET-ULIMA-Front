// Spec 016, T041. La ruta 22 de src/servicios/api.ts pide el R-18 con fetch y credenciales, lee el nombre del archivo en
// Content-Disposition solo si cumple su patrón y deja pasar el detail de un 409 o de un 403 (contrato, sección 19.2).
// Solo datos inventados.
import { afterEach, describe, expect, it, vi } from "vitest";
import { alSesionVencida, descargarR18DelCurso, ErrorApi } from "../../src/servicios/api";
import { errorJson, libro, NOMBRE_R18, RUTA_R18, XLSX } from "./comun";

/** Spec 022, T352. El nombre por omisión del R-18 oficial ya no lleva _PROPUESTA (FR-181). */
const NOMBRE_POR_OMISION = "R018_450002_2026-2.xlsx";
const PERIODOS_MALOS = ["../x", "2026-1?x=1", "2026-1#a", "//otro.host", "%2F..%2Fx", "2026-13", "2026", ""];
const ASIGNATURAS_MALAS = ["../x", "450002?x=1", "450002#a", "//otro.host", "450002/../../x", "Q43", "45 002", "", "1234567890123"];

afterEach(() => {
  vi.unstubAllGlobals();
});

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

describe("descargarR18DelCurso, la ruta 22", () => {
  it("pide el libro en el mismo origen, con credenciales y sin método de escritura, y devuelve el nombre de la cabecera y el blob", async () => {
    const pedidos = fetchCon(() => libro());
    const r = await descargarR18DelCurso("2026-2", "450002");
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].url).toBe(RUTA_R18);
    expect(pedidos[0].url.startsWith("/api/")).toBe(true);
    expect(pedidos[0].init?.credentials).toBe("same-origin");
    expect((pedidos[0].init?.method ?? "GET").toUpperCase()).toBe("GET");
    expect(r.nombre).toBe(NOMBRE_R18);
    expect(r.blob).toBeInstanceOf(Blob);
    expect(await r.blob.text()).toBe("PK-libro-inventado");
  });

  it.each([
    ['attachment; filename="R018_450002_2026-2.xlsx"', "R018_450002_2026-2.xlsx"],
    ["attachment; filename=R018_450002_2026-2.xlsx", "R018_450002_2026-2.xlsx"],
    ['attachment; filename="R018_450002_2026-2_PROVISIONAL.xlsx"', "R018_450002_2026-2_PROVISIONAL.xlsx"],
  ])("lee el nombre de %s", async (cabecera, esperado) => {
    fetchCon(() => new Response("x", { status: 200, headers: { "content-type": XLSX, "content-disposition": cabecera } }));
    expect((await descargarR18DelCurso("2026-2", "450002")).nombre).toBe(esperado);
  });

  it.each([
    ["sin cabecera", null],
    ["con un nombre sin .xlsx", 'attachment; filename="R018.exe"'],
    ["con un .zip", 'attachment; filename="R018_450002_2026-2.zip"'],
    ["con una ruta en el nombre", 'attachment; filename="../R018 raro.xlsx"'],
    ["con una barra invertida", 'attachment; filename="..\\R018.xlsx"'],
    ["con espacios y tildes", 'attachment; filename="R018 Química.xlsx"'],
    ["sin nombre", "attachment"],
  ])("un nombre %s no se usa y el archivo queda con el nombre por defecto", async (_caso, cabecera) => {
    fetchCon(() =>
      new Response("x", {
        status: 200,
        headers: cabecera === null ? { "content-type": XLSX } : { "content-type": XLSX, "content-disposition": cabecera },
      }),
    );
    expect((await descargarR18DelCurso("2026-2", "450002")).nombre).toBe(NOMBRE_POR_OMISION);
  });

  it("el nombre por defecto sale del periodo y la asignatura pedidos", async () => {
    fetchCon(() => libro(null));
    expect((await descargarR18DelCurso("2026-1", "5643")).nombre).toBe("R018_5643_2026-1.xlsx");
  });

  it.each([
    [409, "Ninguna sección del curso tiene una carga publicada para el R-18."],
    [409, "El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18 propuesto."],
    [403, "Esta página es de la Coordinación."],
    [422, "La asignatura no tiene la forma de un código de 4 o 6 cifras."],
  ])("el %i trae su detail y no devuelve ningún archivo", async (estado, detail) => {
    fetchCon(() => errorJson(estado, detail));
    const error = await descargarR18DelCurso("2026-2", "450002").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).status).toBe(estado);
    expect((error as ErrorApi).detail).toBe(detail);
  });

  it("un fallo de red no muestra nada crudo", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("sin red"); }));
    const caido = (await descargarR18DelCurso("2026-2", "450002").catch((e: unknown) => e)) as ErrorApi;
    expect(caido.status).toBe(0);
    expect(caido.detail).toBe("El servicio no respondió. Intente de nuevo.");
  });

  it("un 401 avisa a la sesión vencida, como las demás rutas", async () => {
    fetchCon(() => errorJson(401, "La sesión venció. Ingrese otra vez."));
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    await descargarR18DelCurso("2026-2", "450002").catch(() => undefined);
    quitar();
    expect(oyente).toHaveBeenCalledWith("La sesión venció. Ingrese otra vez.");
  });

  it.each([
    ["una página de protección", "text/html"],
    ["un .zip", "application/zip"],
    ["un JSON", "application/json"],
  ])("un 200 que es %s no se entrega como archivo", async (_caso, tipo) => {
    fetchCon(() => new Response("<html>protección</html>", { status: 200, headers: { "content-type": tipo } }));
    const error = await descargarR18DelCurso("2026-2", "450002").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).detail).toBe("El servicio no respondió. Intente de nuevo.");
  });

  it.each(PERIODOS_MALOS)("un periodo %j no sale a la red", async (periodo) => {
    const pedidos = fetchCon(() => libro());
    await expect(descargarR18DelCurso(periodo, "450002")).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });

  it.each(ASIGNATURAS_MALAS)("una asignatura %j no sale a la red", async (asignatura) => {
    const pedidos = fetchCon(() => libro());
    await expect(descargarR18DelCurso("2026-2", asignatura)).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });
});
