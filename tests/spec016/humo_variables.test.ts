// Spec 016, T044 y US-141. El humo de Production lee la cuenta del Director de dos variables de entorno y termina antes de
// abrir el navegador si falta una, con un mensaje que nombra la variable y nunca el correo ni la clave. Solo datos inventados.
import { describe, expect, it } from "vitest";
import { variablesDelHumoR18 } from "../../e2e/humo_r18_variables";

const CORREO = "direccion.amb@example.invalid";
const VALOR_INVENTADO = "clave-inventada-para-la-prueba";

describe("variablesDelHumoR18", () => {
  it("con las dos variables devuelve el correo y la clave", () => {
    const r = variablesDelHumoR18({ HUMO_CORREO_DIRECTOR: CORREO, HUMO_CLAVE_DIRECTOR: VALOR_INVENTADO });
    expect(r).toEqual({ listo: true, correo: CORREO, clave: VALOR_INVENTADO });
  });

  it("sin HUMO_CLAVE_DIRECTOR no está listo y el mensaje nombra la variable, no el correo", () => {
    const r = variablesDelHumoR18({ HUMO_CORREO_DIRECTOR: CORREO });
    expect(r.listo).toBe(false);
    if (r.listo) return;
    expect(r.mensaje).toContain("HUMO_CLAVE_DIRECTOR");
    expect(r.mensaje).not.toContain(CORREO);
    expect(r.mensaje).not.toContain("HUMO_CORREO_DIRECTOR");
  });

  it("sin ninguna variable nombra las dos y no inventa valores", () => {
    const r = variablesDelHumoR18({});
    expect(r.listo).toBe(false);
    if (r.listo) return;
    expect(r.mensaje).toContain("HUMO_CORREO_DIRECTOR");
    expect(r.mensaje).toContain("HUMO_CLAVE_DIRECTOR");
  });

  it.each([
    ["vacía", ""],
    ["solo espacios", "   "],
  ])("una variable %s cuenta como faltante", (_caso, valor) => {
    const r = variablesDelHumoR18({ HUMO_CORREO_DIRECTOR: CORREO, HUMO_CLAVE_DIRECTOR: valor });
    expect(r.listo).toBe(false);
  });

  it("nunca repite la clave ni el correo en el mensaje", () => {
    const r = variablesDelHumoR18({ HUMO_CORREO_DIRECTOR: "   ", HUMO_CLAVE_DIRECTOR: VALOR_INVENTADO });
    expect(r.listo).toBe(false);
    if (r.listo) return;
    expect(r.mensaje).not.toContain(VALOR_INVENTADO);
    expect(r.mensaje).not.toContain(CORREO);
  });
});
