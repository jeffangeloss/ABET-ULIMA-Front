// T050 de la spec 018 del Back. `consultarEnlace` y `activarCuenta` de src/servicios/api.ts piden las rutas 26 y 27 del
// contrato (sección 21) con el token y la contraseña solo en el cuerpo de un POST. Solo datos inventados, y ningún token
// es real.
import { describe, expect, it } from "vitest";
import { activarCuenta, consultarEnlace, ErrorApi } from "../../src/servicios/api";
import { json, simularApi } from "../ayudas";

const T1 = "T1-token-inventado";
const MSG_410 = "ENLACE_NO_SIRVE";

describe("consultarEnlace (ruta 26)", () => {
  it("envía POST /api/activacion/consulta con el token solo en el cuerpo y devuelve el correo", async () => {
    const { llamadas } = simularApi({ "POST /api/activacion/consulta": json(200, { correo: "docente410@example.invalid" }) });
    await expect(consultarEnlace(T1)).resolves.toEqual({ correo: "docente410@example.invalid" });
    expect(llamadas).toHaveLength(1);
    const { clave, init } = llamadas[0];
    expect(clave).toBe("POST /api/activacion/consulta");
    expect(clave).not.toContain(T1);
    expect(JSON.parse(String(init!.body))).toEqual({ token: T1 });
    expect(init!.headers).toEqual({ "Content-Type": "application/json" });
    expect(init!.credentials).toBe("same-origin");
  });

  it("convierte el 410 en un ErrorApi con su código y el texto de la API", async () => {
    simularApi({ "POST /api/activacion/consulta": json(410, { detail: MSG_410 }) });
    const error = await consultarEnlace(T1).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).status).toBe(410);
    expect((error as ErrorApi).detail).toBe(MSG_410);
  });

  it("un fallo de red es un ErrorApi con código 0", async () => {
    simularApi({
      "POST /api/activacion/consulta": () => {
        throw new TypeError("sin red");
      },
    });
    const error = await consultarEnlace(T1).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).status).toBe(0);
  });

  it("una respuesta 200 sin correo no se da por buena", async () => {
    simularApi({ "POST /api/activacion/consulta": json(200, { rol: "PROFESOR" }) });
    await expect(consultarEnlace(T1)).rejects.toBeInstanceOf(ErrorApi);
  });

  it("un 401 de esta ruta pública no avisa de sesión vencida", async () => {
    simularApi({ "POST /api/activacion/consulta": json(401, { detail: "La sesión venció. Ingrese otra vez." }) });
    const avisos: string[] = [];
    const { alSesionVencida } = await import("../../src/servicios/api");
    const quitar = alSesionVencida((d) => avisos.push(d));
    await consultarEnlace(T1).catch(() => undefined);
    quitar();
    expect(avisos).toEqual([]);
  });
});

describe("activarCuenta (ruta 27)", () => {
  it("envía POST /api/activacion con el token y la contraseña solo en el cuerpo y devuelve el usuario", async () => {
    const { llamadas } = simularApi({ "POST /api/activacion": json(200, { correo: "docente410@example.invalid", rol: "PROFESOR" }) });
    await expect(activarCuenta(T1, "Frase-larga-de-ejemplo-2026")).resolves.toEqual({ correo: "docente410@example.invalid", rol: "PROFESOR" });
    const { clave, init } = llamadas[0];
    expect(clave).toBe("POST /api/activacion");
    expect(clave).not.toContain(T1);
    expect(clave).not.toContain("Frase");
    expect(JSON.parse(String(init!.body))).toEqual({ token: T1, contrasena: "Frase-larga-de-ejemplo-2026" });
    expect(init!.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("devuelve el rol COORDINADOR sin inventar un alcance", async () => {
    simularApi({ "POST /api/activacion": json(200, { correo: "coordinacion@example.invalid", rol: "COORDINADOR" }) });
    const u = await activarCuenta(T1, "Frase-larga-de-ejemplo-2026");
    expect(u).toEqual({ correo: "coordinacion@example.invalid", rol: "COORDINADOR" });
    expect(u.alcance).toBeUndefined();
  });

  it.each([
    { codigo: 410, detail: MSG_410 },
    { codigo: 422, detail: "La contraseña debe tener entre 15 y 128 caracteres." },
    { codigo: 500, detail: "Ocurrió un error interno. Intente de nuevo." },
  ])("convierte el $codigo en un ErrorApi con su código y su detail", async ({ codigo, detail }) => {
    simularApi({ "POST /api/activacion": json(codigo, { detail }) });
    const error = await activarCuenta(T1, "x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect((error as ErrorApi).status).toBe(codigo);
    expect((error as ErrorApi).detail).toBe(detail);
  });

  it("una respuesta 200 sin correo o sin rol conocido no se da por buena", async () => {
    simularApi({ "POST /api/activacion": json(200, { correo: "docente410@example.invalid" }) });
    await expect(activarCuenta(T1, "Frase-larga-de-ejemplo-2026")).rejects.toBeInstanceOf(ErrorApi);
  });

  it("ningún error de las dos rutas repite el token ni la contraseña", async () => {
    simularApi({ "POST /api/activacion": json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }) });
    const error = (await activarCuenta(T1, "Frase-larga-de-ejemplo-2026").catch((e: unknown) => e)) as ErrorApi;
    expect(error.message).not.toContain(T1);
    expect(error.message).not.toContain("Frase-larga");
  });
});
