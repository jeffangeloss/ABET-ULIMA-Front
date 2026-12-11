import { describe, expect, it } from "vitest";
import {
  alumnosSinEvidencia,
  avisosDeRechazos,
  fraseDeAlumnos,
} from "../../src/servicios/meta";
import { indicadores412 } from "../respuestas_mejora";
import { cifras } from "../respuestas_meta";

// Funciones puras de src/servicios/meta.ts (T031 de la spec 015, J-98 y J-100). Reciben las cifras del Back y no las
// comparan ni las redondean, así que cada prueba da las tres cifras ya decididas.

const pi51 = indicadores412.indicadores[0];

describe("fraseDeAlumnos", () => {
  it.each([
    { c: cifras(9, 1, 0), frase: "Le faltó 1 alumno para llegar a la meta." },
    { c: cifras(9, 3, 0), frase: "Le faltaron 3 alumnos para llegar a la meta." },
    // Spec 020, J-154. La sección que llega a la meta, con alumnos de más o justo, no lleva frase.
    { c: cifras(9, 0, 1), frase: null },
    { c: cifras(8, 0, 2), frase: null },
    { c: cifras(9, 0, 0), frase: null },
  ])("escribe la frase de $c.alumnos_para_la_meta, $c.faltan_para_la_meta y $c.pasa_la_meta_por", ({ c, frase }) => {
    expect(fraseDeAlumnos(c)).toBe(frase);
  });

  it("la frase no dice la cifra que pedía la meta, ni el excedente, ni lleva dos puntos", () => {
    for (const c of [cifras(9, 1, 0), cifras(9, 3, 0), cifras(9, 0, 1), cifras(9, 0, 0)]) {
      const frase = fraseDeAlumnos(c);
      expect(frase ?? "").not.toMatch(/la meta pedía|Pasó la meta|Llegó justo|:/);
    }
  });

  it.each([
    { quitada: "alumnos_para_la_meta" },
    { quitada: "faltan_para_la_meta" },
    { quitada: "pasa_la_meta_por" },
  ])("devuelve null si falta $quitada, sea undefined o null", ({ quitada }) => {
    const completa = { ...cifras(9, 3, 0), logrados: 6 };
    expect(fraseDeAlumnos({ ...completa, [quitada]: undefined })).toBeNull();
    expect(fraseDeAlumnos({ ...completa, [quitada]: null })).toBeNull();
    const sinLaClave: Record<string, number | null | undefined> = { ...completa };
    delete sinLaClave[quitada];
    expect(fraseDeAlumnos(sinLaClave)).toBeNull();
  });

  it("devuelve null con un Back anterior, que no trae ninguna de las tres", () => {
    expect(fraseDeAlumnos(pi51)).toBeNull();
    expect(fraseDeAlumnos({})).toBeNull();
  });
});

describe("alumnosSinEvidencia", () => {
  it("escribe el plural, el singular y nada con cero o sin dato", () => {
    expect(alumnosSinEvidencia(2)).toBe("2 alumnos sin evidencia en este PI no han sido considerados en este porcentaje.");
    expect(alumnosSinEvidencia(1)).toBe("1 alumno sin evidencia en este PI no ha sido considerado en este porcentaje.");
    expect(alumnosSinEvidencia(0)).toBeNull();
    expect(alumnosSinEvidencia(null)).toBeNull();
    expect(alumnosSinEvidencia(undefined)).toBeNull();
  });
});

describe("avisosDeRechazos", () => {
  it.each([
    { nota: 12, codigo: 0, avisos: ["Faltan 12 alumnos en este resultado, porque sus filas se rechazaron por el nivel. Están en «Rechazos»."] },
    { nota: 1, codigo: 0, avisos: ["Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos»."] },
    { nota: 0, codigo: 1, avisos: ["1 fila se rechazó por el código del alumno y no entra en este resultado. Está en «Rechazos»."] },
    { nota: 0, codigo: 3, avisos: ["3 filas se rechazaron por el código del alumno y no entran en este resultado. Están en «Rechazos»."] },
    {
      nota: 1,
      codigo: 1,
      avisos: [
        "Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos».",
        "1 fila se rechazó por el código del alumno y no entra en este resultado. Está en «Rechazos».",
      ],
    },
    { nota: 0, codigo: 0, avisos: [] },
    { nota: null, codigo: undefined, avisos: [] },
  ])("con $nota alumnos por la nota y $codigo filas por el código escribe $avisos.length aviso(s)", ({ nota, codigo, avisos }) => {
    expect(avisosDeRechazos(nota, codigo)).toEqual(avisos);
  });

  it("no manda ninguna orden al profesor", () => {
    for (const texto of avisosDeRechazos(2, 2)) expect(texto).not.toMatch(/corrija|Para sumarlo|Reemplazar carga/);
  });
});
