// Spec 011, T045. Las pruebas de humo de P9 y P10 corren primero contra la API local y, con URL_FRONT de https, contra la vista
// previa de la demostración, donde HUMO_011_CON_2026_2=1 suma las cifras de 2026-2 solo si la siembra no omitió esas asignaturas.
import { describe, expect, it } from "vitest";
import { modoDelHumo011 } from "../../e2e/humo_011_variables";

describe("modoDelHumo011", () => {
  it("sin variables corre contra la API local, con todas sus cifras", () => {
    expect(modoDelHumo011({})).toEqual({ vistaPrevia: false, con2026_2: true });
  });

  it("con URL_FRONT de http, o de otra forma que no sea https, sigue siendo local", () => {
    expect(modoDelHumo011({ URL_FRONT: "http://localhost:5173" }).vistaPrevia).toBe(false);
    expect(modoDelHumo011({ URL_FRONT: "" }).vistaPrevia).toBe(false);
    expect(modoDelHumo011({ URL_FRONT: "ftp://demo.example.invalid" }).vistaPrevia).toBe(false);
  });

  it("con URL_FRONT de https es la vista previa y no afirma 2026-2 sin la variable", () => {
    expect(modoDelHumo011({ URL_FRONT: "https://demo.example.invalid" })).toEqual({ vistaPrevia: true, con2026_2: false });
  });

  it("en la vista previa, solo el valor 1 de HUMO_011_CON_2026_2 afirma 2026-2", () => {
    const base = { URL_FRONT: "https://demo.example.invalid" };
    expect(modoDelHumo011({ ...base, HUMO_011_CON_2026_2: "1" }).con2026_2).toBe(true);
    for (const otro of ["", "0", "true", "si", " 1"]) expect(modoDelHumo011({ ...base, HUMO_011_CON_2026_2: otro }).con2026_2).toBe(false);
  });

  it("en local, HUMO_011_CON_2026_2 no cambia nada", () => {
    expect(modoDelHumo011({ HUMO_011_CON_2026_2: "0" })).toEqual({ vistaPrevia: false, con2026_2: true });
  });
});
