import { afterEach, describe, expect, it, vi } from "vitest";
import { alSesionVencida, iniciarSesion, listarSecciones, obtenerEvolucionCurso } from "../../src/servicios/api";
import { json, simularApi } from "../ayudas";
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
});
