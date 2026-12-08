import { describe, expect, it } from "vitest";
import { paresDeTexto } from "../../src/componentes/estilos";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import indexCss from "../../src/index.css?raw";

// US-101 y FR-011 de la spec 011. La escala de coral a verde azulado de la tabla por rango sale de dos tokens de @theme, una
// excepción del MASTER.md fechada en design-system/abet-ulima/pages/p9-evolucion.md (sección 3.1).

const tokens = leerTokensDeColor(indexCss);

describe("US-101 · Tokens de la escala de rango", () => {
  it("rango-bajo es coral y rango-alto verde azulado, con los valores de la página de diseño", () => {
    expect(tokens["rango-bajo"]).toBe("#f4a68c");
    expect(tokens["rango-alto"]).toBe("#8fcfc6");
  });

  it("el texto en tinta llega a 4,5 a 1 sobre cada extremo y sobre la mezcla al 50 %", () => {
    expect(razonDeContraste(tokens.tinta, tokens["rango-bajo"])).toBeCloseTo(8.59, 1);
    expect(razonDeContraste(tokens.tinta, tokens["rango-alto"])).toBeCloseTo(9.57, 1);
    const mezcla = "#c9bdaa";
    expect(razonDeContraste(tokens.tinta, mezcla)).toBeCloseTo(9.12, 1);
    for (const extremo of ["rango-bajo", "rango-alto"]) {
      expect(razonDeContraste(tokens.tinta, tokens[extremo])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("paresDeTexto lista los dos pares para que la prueba de contraste los recorra", () => {
    expect(paresDeTexto).toContainEqual(["tinta", "rango-bajo"]);
    expect(paresDeTexto).toContainEqual(["tinta", "rango-alto"]);
  });

  it("tinta-suave no se lee sobre el coral, donde da menos de 4,5 a 1", () => {
    expect(razonDeContraste(tokens["tinta-suave"], tokens["rango-bajo"])).toBeLessThan(4.5);
    expect(paresDeTexto).not.toContainEqual(["tinta-suave", "rango-bajo"]);
  });
});
