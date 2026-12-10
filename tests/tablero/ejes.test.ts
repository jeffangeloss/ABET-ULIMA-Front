import { describe, expect, it } from "vitest";
import { ejeAjustado, ejeDesdeCero, textoDeMarca } from "../../src/componentes/tablero/ejes";

// Ejes de los gráficos del tablero (spec 011, AD-243). Los esperados están escritos a mano, sin llamar a las funciones del código.

const rotulos = (eje: { marcas: number[]; paso: number }) => eje.marcas.map((m) => textoDeMarca(m, eje.paso));
const separaciones = (marcas: number[]) => marcas.slice(1).map((m, i) => Number((m - marcas[i]).toFixed(6)));

describe("Ejes del tablero · marcas parejas y rotuladas con su paso", () => {
  it("Las marcas de las líneas de alumnos de P9 salen a pasos parejos, sin redondear a enteros (7, 0, 6 y 1)", () => {
    const eje = ejeAjustado([7, 0, 6, 1], { conteo: true });
    expect(eje.paso).toBe(2);
    // Rango 7, margen 1,05: el tope 8,05 sube a la marca siguiente, 10.
    expect(eje.marcas).toEqual([0, 2, 4, 6, 8, 10]);
    expect(new Set(separaciones(eje.marcas))).toEqual(new Set([2]));
    expect(rotulos(eje)).toEqual(["0", "2", "4", "6", "8", "10"]);
  });

  it("Sin la opción de conteo, un paso de 2,5 ya no existe: con datos 7, 0, 6 y 1 el eje sube de 2 en 2", () => {
    // Antes salía paso 2,5 y marcas -3, 0, 3, 5, 8 y 10. Ahora el paso es la base 2, sin redondear.
    const eje = ejeAjustado([7, 0, 6, 1]);
    expect(eje.paso).toBe(2);
    expect(eje.marcas).toEqual([-2, 0, 2, 4, 6, 8, 10]);
    expect(rotulos(eje)).toEqual(["-2", "0", "2", "4", "6", "8", "10"]);
  });

  it("El eje de conteo de 12 secciones tiene marcas enteras y parejas, y ninguna rotula un decimal", () => {
    const eje = ejeDesdeCero(12);
    expect(eje.paso).toBe(2);
    expect(eje.marcas).toEqual([0, 2, 4, 6, 8, 10, 12]);
    expect(rotulos(eje)).toEqual(["0", "2", "4", "6", "8", "10", "12"]);
  });

  it("El eje de conteo con un máximo de 25 usa el paso 5 y no 2,5", () => {
    const eje = ejeDesdeCero(25);
    expect(eje.paso).toBe(5);
    expect(eje.marcas).toEqual([0, 5, 10, 15, 20, 25]);
  });

  it("Cada marca es mínimo más i por el paso, sin acumular el error de 0,2 más 0,2", () => {
    const eje = ejeAjustado([3.11]);
    expect(eje.paso).toBe(0.2);
    // 0,6 + 0,2 + 0,2 acumulado daría 0,9999999999999999; la marca se calcula del mínimo.
    expect(eje.marcas).toEqual([2.6, 2.8, 3, 3.2, 3.4, 3.6]);
    expect(rotulos(eje)).toEqual(["2,6", "2,8", "3,0", "3,2", "3,4", "3,6"]);
  });

  it("Un eje que no cabe en el paso (todo en 0) conserva un tramo y no se queda sin alto", () => {
    const eje = ejeAjustado([0, 0], { conteo: true });
    expect(eje.minimo).toBe(0);
    expect(eje.maximo).toBeGreaterThan(eje.minimo);
    expect(eje.marcas).toEqual([0, 1]);
  });
});

describe("Ejes del tablero · eje de conteo de alumnos", () => {
  it("Con 5 y 0 alumnos el eje parte de 0 y no baja a negativos", () => {
    const eje = ejeAjustado([5, 0], { conteo: true });
    expect(eje.minimo).toBe(0);
    expect(eje.marcas.every((m) => m >= 0)).toBe(true);
    expect(eje.marcas).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("Con 3 aprobados y 2 desaprobados no rotula medios alumnos", () => {
    const eje = ejeAjustado([3, 2], { conteo: true });
    expect(eje.paso).toBeGreaterThanOrEqual(1);
    expect(Number.isInteger(eje.paso)).toBe(true);
    expect(eje.marcas.every(Number.isInteger)).toBe(true);
    expect(eje.marcas).toEqual([0, 1, 2, 3]);
    expect(rotulos(eje)).toEqual(["0", "1", "2", "3"]);
  });

  it("El área del promedio, que no es conteo, sigue con paso decimal y puede partir de un mínimo mayor que 0", () => {
    const eje = ejeAjustado([2.9, 3.3]);
    expect(eje.minimo).toBeGreaterThan(0);
    expect(eje.paso).toBeLessThan(1);
  });
});

describe("Ejes del tablero · paso solo de las bases 1, 2 y 5", () => {
  it("Con promedios de 3,11 el eje sube de 0,2 en 0,2 con un decimal, como el de Power BI, y no de 0,25 con dos", () => {
    for (const promedio of [3.11, 3.07]) {
      const eje = ejeAjustado([promedio]);
      expect(eje.paso).toBe(0.2);
      expect(rotulos(eje).every((r) => /^\d,\d$/.test(r))).toBe(true);
      expect(rotulos(eje)).not.toContain("2,75");
      expect(rotulos(eje)).not.toContain("3,25");
    }
  });

  it("El paso crudo 0,233 da 0,2 y no sube a 0,25 ni a 0,5", () => {
    // (rango 0 + 2 * margen) / 4 con un solo dato 3,11 es 0,2332.
    expect(ejeAjustado([3.11]).paso).toBe(0.2);
  });

  it("Con 30 y 5 alumnos el eje termina en 30, que ya es una marca, y no sube a 40", () => {
    const eje = ejeAjustado([30, 5], { conteo: true });
    expect(Math.max(...eje.marcas)).toBe(30);
    expect(eje.maximo).toBe(30);
    expect(eje.marcas).not.toContain(40);
  });

  it("Si el dato no cae en una marca, el eje sube hasta la marca siguiente", () => {
    const eje = ejeAjustado([3.11]);
    expect(eje.maximo).toBe(3.6);
    expect(3.11).toBeLessThanOrEqual(eje.maximo);
  });

  it("Con datos de conteo muy juntos y lejos de 0 (30 y 28) el eje no dibuja decenas de marcas: salen pocas, enteras y desde 0", () => {
    // El paso sale del tramo que de verdad se dibuja, de 0 a 30, y no del rango de los datos (2): antes daba paso 1 y 31 marcas.
    for (const valores of [[30, 28], [40, 35, 38], [100, 98]]) {
      const eje = ejeAjustado(valores, { conteo: true });
      expect(eje.minimo).toBe(0);
      expect(eje.marcas.length, `marcas de ${valores.join(",")}`).toBeLessThanOrEqual(8);
      expect(eje.marcas.every(Number.isInteger)).toBe(true);
      expect(eje.marcas.every((m) => m >= 0)).toBe(true);
      expect(Math.max(...eje.marcas)).toBeGreaterThanOrEqual(Math.max(...valores));
    }
    expect(ejeAjustado([30, 28], { conteo: true }).marcas).toEqual([0, 5, 10, 15, 20, 25, 30]);
  });

  it("Ninguna combinación de datos produce un paso fuera de 1, 2 o 5 por una potencia de diez", () => {
    for (const valores of [[2.4, 3.8], [7, 0, 6, 1], [0.05, 0.12], [123, 4567], [3.07], [30, 5], [0, 0]]) {
      for (const conteo of [false, true]) {
        const eje = ejeAjustado(valores, { conteo });
        const base = Number((eje.paso / 10 ** Math.floor(Math.log10(eje.paso))).toFixed(6));
        expect([1, 2, 5], `paso ${eje.paso} de ${valores.join(",")}`).toContain(base);
      }
    }
  });
});
