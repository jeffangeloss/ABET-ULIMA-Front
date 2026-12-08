import { describe, expect, it } from "vitest";
import { paresDeTexto } from "../../src/componentes/estilos";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import { colorDeRango } from "../../src/servicios/evolucion";
import indexCss from "../../src/index.css?raw";

// US-101 y FR-011 de la spec 011. La escala de coral a verde azulado de la tabla por rango sale de dos tokens de @theme, una
// excepción del MASTER.md fechada en design-system/abet-ulima/pages/p9-evolucion.md (sección 3.1).

const tokens = leerTokensDeColor(indexCss);

// Un resolvedor mínimo de lo que escribe colorDeRango: var(--color-x) o color-mix(in oklab, A, B N%), con la mezcla de oklab
// de CSS Color 4 (interpolación lineal en OKLab, sin transparencia) y de vuelta a sRGB.
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const cod = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
function aOklab(hex: string): number[] {
  const [r, g, b] = [1, 3, 5].map((i) => lin(Number.parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function deOklab([L, a, b]: number[]): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const canales = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return `#${canales.map((c) => cod(c).toString(16).padStart(2, "0")).join("")}`;
}
function resolver(css: string): string {
  const variable = /^var\(--color-([a-z-]+)\)$/.exec(css);
  if (variable) return tokens[variable[1]];
  const mezcla = /^color-mix\(in oklab, var\(--color-([a-z-]+)\), var\(--color-([a-z-]+)\) (\d+)%\)$/.exec(css)!;
  const [a, b] = [aOklab(tokens[mezcla[1]]), aOklab(tokens[mezcla[2]])];
  const t = Number(mezcla[3]) / 100;
  return deOklab(a.map((x, i) => x * (1 - t) + b[i] * t));
}
const luminanciaRelativa = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(Number.parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("US-101 · Tokens de la escala de rango", () => {
  it("rango-bajo es coral y rango-alto verde azulado, con los valores de la página de diseño", () => {
    expect(tokens["rango-bajo"]).toBe("#f4a68c");
    expect(tokens["rango-alto"]).toBe("#8fcfc6");
  });

  it("el texto en tinta llega a 7 a 1 en cada una de las tres paradas", () => {
    expect(razonDeContraste(tokens.tinta, tokens["rango-bajo"])).toBeCloseTo(8.59, 1);
    expect(razonDeContraste(tokens.tinta, tokens["rango-alto"])).toBeCloseTo(9.57, 1);
    expect(razonDeContraste(tokens.tinta, tokens["pendiente-fondo"])).toBeCloseTo(14.42, 1);
    for (const parada of ["rango-bajo", "rango-alto", "pendiente-fondo"]) {
      expect(razonDeContraste(tokens.tinta, tokens[parada])).toBeGreaterThanOrEqual(7);
    }
  });

  it("la escala sube en luminosidad hacia el centro en cada brazo, sin el bajón pardo, y el peor caso conserva 7 a 1", () => {
    const hexDe = (posicion: number) => resolver(colorDeRango(posicion)!);
    const l = (posicion: number) => luminanciaRelativa(hexDe(posicion));
    for (let p = 1; p <= 50; p++) expect(l(p), `brazo bajo, posición ${p}`).toBeGreaterThanOrEqual(l(p - 1) - 1e-9);
    for (let p = 51; p <= 100; p++) expect(l(p), `brazo alto, posición ${p}`).toBeLessThanOrEqual(l(p - 1) + 1e-9);
    expect(hexDe(50)).toBe(tokens["pendiente-fondo"]);
    let peor = Infinity;
    for (let p = 0; p <= 100; p++) peor = Math.min(peor, razonDeContraste(tokens.tinta, hexDe(p)));
    expect(peor).toBeGreaterThanOrEqual(7);
    // La mezcla directa anterior (coral con verde azulado al 50 %) caía en #c9bdaa, más oscuro que el neutro y que el verde azulado.
    expect(l(50)).toBeGreaterThan(luminanciaRelativa("#c9bdaa"));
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
