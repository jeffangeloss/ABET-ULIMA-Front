import { afterEach, describe, expect, it, vi } from "vitest";
import { alSesionVencida, cerrarSesion, iniciarSesion, listarSecciones, obtenerEvolucionCurso, sesionActual } from "../../src/servicios/api";
import { json, simularApi, type Respuesta } from "../ayudas";
import { usuarioProfesor } from "../respuestas";

afterEach(() => vi.unstubAllGlobals());

describe("revisión de la spec 011. Servicios", () => {
  it("hallazgo 2. un 401 tardío de una petición de la sesión anterior no avisa el vencimiento de la sesión nueva", async () => {
    let soltar: () => void = () => undefined;
    const espera = new Promise<void>((resolver) => {
      soltar = resolver;
    });
    simularApi({
      "GET /api/secciones": async () => {
        await espera;
        return json(401, { detail: "La sesión venció. Ingrese otra vez." });
      },
      "POST /api/sesion": json(200, usuarioProfesor),
    });
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    const tardia = listarSecciones().catch(() => undefined);
    await iniciarSesion("a@example.invalid", "x");
    soltar();
    await tardia;
    quitar();
    expect(oyente).not.toHaveBeenCalled();
  });

  it("hallazgo 2. un 401 de una petición iniciada con la sesión vigente sí avisa", async () => {
    simularApi({
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(401, { detail: "La sesión venció. Ingrese otra vez." }),
    });
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    await iniciarSesion("a@example.invalid", "x");
    await listarSecciones().catch(() => undefined);
    quitar();
    expect(oyente).toHaveBeenCalledTimes(1);
  });

  it("hallazgo 5. un nombre de 61 caracteres suplementarios cuenta 61 puntos de código y sale a la red", async () => {
    const nombre = "😀".repeat(61); // 122 unidades UTF-16, 61 puntos de código
    const { llamadas } = simularApi({
      [`GET /api/resumen-curso/evolucion?asignatura=5643&profesor=${encodeURIComponent(nombre)}`]: json(200, {}),
    });
    await obtenerEvolucionCurso("5643", nombre).catch(() => undefined);
    expect(llamadas).toHaveLength(1);
  });

  it("hallazgo 5. un nombre de 121 puntos de código no sale", async () => {
    const { llamadas } = simularApi({});
    await expect(obtenerEvolucionCurso("5643", "😀".repeat(121))).rejects.toMatchObject({ status: 422 });
    expect(llamadas).toHaveLength(0);
  });

  // El navegador aplica los Set-Cookie de una respuesta aunque el JavaScript la ignore, así que el orden de las peticiones decide
  // qué cookies quedan. Aquí la respuesta tardía «borra» la cookie compañera, como el Set-Cookie del Back, y el POST la «pone».
  const cookie = () => document.cookie.split("; ").find((c) => c.startsWith("abet_hay_sesion=")) ?? "";

  it.each([
    ["el GET de arranque descartado", "GET", () => sesionActual().catch(() => undefined), json(401, { detail: "La sesión venció. Ingrese otra vez." })],
    ["el DELETE de «Salir» tardío", "DELETE", () => cerrarSesion().catch(() => undefined), json(204)],
  ] as const)("hallazgos 2 y 3. el ingreso espera a %s y sus cookies quedan al final", async (_nombre, metodo, iniciar, respuestaTardia) => {
    document.cookie = "abet_hay_sesion=; max-age=0; path=/";
    let soltar: (r: Respuesta) => void = () => undefined;
    const { llamadas } = simularApi({
      [`${metodo} /api/sesion`]: async () => {
        const r = await new Promise<Respuesta>((ok) => (soltar = ok));
        document.cookie = "abet_hay_sesion=; max-age=0; path=/"; // el Set-Cookie que borra la cookie compañera
        return r;
      },
      "POST /api/sesion": () => {
        document.cookie = "abet_hay_sesion=1; path=/"; // el Set-Cookie del ingreso nuevo
        return json(200, usuarioProfesor);
      },
    });
    const pendiente = iniciar();
    const ingreso = iniciarSesion("a@example.invalid", "x");
    await new Promise((r) => setTimeout(r, 20));
    // Mientras la petición de sesión sigue en curso, el POST no sale.
    expect(llamadas.map((l) => l.clave)).toEqual([`${metodo} /api/sesion`]);
    soltar(respuestaTardia);
    await pendiente;
    await ingreso;
    expect(llamadas.map((l) => l.clave)).toEqual([`${metodo} /api/sesion`, "POST /api/sesion"]);
    expect(cookie()).toBe("abet_hay_sesion=1");
    document.cookie = "abet_hay_sesion=; max-age=0; path=/";
  });

  it("sin peticiones de sesión en curso el ingreso sale de inmediato", async () => {
    const { llamadas } = simularApi({ "POST /api/sesion": json(200, usuarioProfesor) });
    await iniciarSesion("a@example.invalid", "x");
    expect(llamadas.map((l) => l.clave)).toEqual(["POST /api/sesion"]);
  });

  it("una petición de sesión que nunca termina retiene el ingreso 8 s como máximo y el POST sale igual", async () => {
    vi.useFakeTimers();
    try {
      const { llamadas } = simularApi({
        "GET /api/sesion": () => new Promise<Respuesta>(() => undefined),
        "POST /api/sesion": json(200, usuarioProfesor),
      });
      void sesionActual().catch(() => undefined);
      const ingreso = iniciarSesion("a@example.invalid", "x");
      await vi.advanceTimersByTimeAsync(7_999);
      expect(llamadas.map((l) => l.clave)).toEqual(["GET /api/sesion"]);
      await vi.advanceTimersByTimeAsync(1);
      await ingreso;
      expect(llamadas.map((l) => l.clave)).toEqual(["GET /api/sesion", "POST /api/sesion"]);
      // La petición colgada ya no ordena nada: el ingreso siguiente sale de inmediato.
      await iniciarSesion("a@example.invalid", "x");
      expect(llamadas.map((l) => l.clave).filter((c) => c === "POST /api/sesion")).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
