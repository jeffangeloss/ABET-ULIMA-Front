import { describe, expect, it } from "vitest";
import { alumnos, enumerar, estadoDelCurso, estadoDeLaSeccion } from "../../src/servicios/formato";
import { colorDeRango, ordenDescendente, posicionEnRango } from "../../src/servicios/evolucion";
import { periodo2026_1 } from "../respuestas_evolucion";

// US-101 de la spec 011 (FR-011 y AD-109). Las ayudas puras de P9 y P10, que no recalculan ninguna cifra (BR-RESULTADOS-11).

describe("US-101 · enumerar y las frases que P8, P9 y P10 comparten", () => {
  it("enumerar escribe «A», «A y B» y «A, B y C» y nada con la lista vacía", () => {
    expect(enumerar([])).toBe("");
    expect(enumerar(["A"])).toBe("A");
    expect(enumerar(["A", "B"])).toBe("A y B");
    expect(enumerar(["A", "B", "C"])).toBe("A, B y C");
    expect(enumerar(["A", "B", "C", "D"])).toBe("A, B, C y D");
  });

  it("alumnos usa el singular con uno y el plural con cero y con varios", () => {
    expect(alumnos(1)).toBe("1 alumno");
    expect(alumnos(0)).toBe("0 alumnos");
    expect(alumnos(12)).toBe("12 alumnos");
  });

  it("estadoDelCurso y estadoDeLaSeccion dicen la meta o que no está definida", () => {
    const curso = periodo2026_1.curso;
    expect(estadoDelCurso(curso, 80)).toBe("En la meta, meta 80 %");
    expect(estadoDelCurso({ ...curso, en_meta: false }, 80)).toBe("Debajo de la meta, meta 80 %");
    expect(estadoDelCurso({ ...curso, en_meta: null }, 80)).toBe("Sin meta definida");
    expect(estadoDelCurso(curso, null)).toBe("Sin meta definida");
    expect(estadoDeLaSeccion(true)).toBe("En la meta");
    expect(estadoDeLaSeccion(false)).toBe("Debajo de la meta");
    expect(estadoDeLaSeccion(null)).toBe("Sin meta definida");
  });
});

describe("US-101 · ordenDescendente (AD-109)", () => {
  const valor = (e: { v: number | null }) => e.v;
  const periodo = (e: { p: string }) => e.p;

  it("ordena por valor descendente y deja los nulos al final", () => {
    const e = [{ p: "2025-1", v: 2.7 }, { p: "2025-2", v: null }, { p: "2026-1", v: 3.07 }, { p: "2024-2", v: 2.75 }];
    expect(ordenDescendente(e, valor, periodo).map((x) => x.p)).toEqual(["2026-1", "2024-2", "2025-1", "2025-2"]);
  });

  it("desempata por año y ciclo ascendentes, también entre nulos", () => {
    const e = [{ p: "2026-1", v: 80 }, { p: "2025-0", v: 80 }, { p: "2025-2", v: 80 }, { p: "2026-2", v: null }, { p: "2025-1", v: null }];
    expect(ordenDescendente(e, valor, periodo).map((x) => x.p)).toEqual(["2025-0", "2025-2", "2026-1", "2025-1", "2026-2"]);
  });

  it("un cero es un valor y no un nulo, así que va antes de los nulos", () => {
    const e = [{ p: "2025-1", v: null }, { p: "2025-2", v: 0 }];
    expect(ordenDescendente(e, valor, periodo).map((x) => x.p)).toEqual(["2025-2", "2025-1"]);
  });

  it("no cambia la lista que recibe", () => {
    const e = [{ p: "2025-1", v: 1 }, { p: "2025-2", v: 2 }];
    ordenDescendente(e, valor, periodo);
    expect(e.map((x) => x.p)).toEqual(["2025-1", "2025-2"]);
  });
});

describe("US-101 · posicionEnRango y colorDeRango (FR-011)", () => {
  it("el mínimo da 0, el máximo 100 y el resto un entero redondeado entre los dos", () => {
    const visibles = [80, 75, 33.3];
    expect(posicionEnRango(80, visibles)).toBe(100);
    expect(posicionEnRango(33.3, visibles)).toBe(0);
    expect(posicionEnRango(75, visibles)).toBe(89);
    expect(posicionEnRango(80, [100, 80, 60])).toBe(50);
  });

  it("un nulo no tiene posición y no cuenta para el mínimo ni para el máximo", () => {
    expect(posicionEnRango(null, [80, 60])).toBeNull();
    expect(posicionEnRango(80, [80, null, 60, null])).toBe(100);
  });

  it("con un solo valor, o con todos iguales, la posición es neutra", () => {
    expect(posicionEnRango(80, [80])).toBe("neutro");
    expect(posicionEnRango(80, [80, 80, null])).toBe("neutro");
  });

  it("colorDeRango usa los extremos del token, la mezcla en medio y ningún color para un nulo o un neutro", () => {
    expect(colorDeRango(0)).toBe("var(--color-rango-bajo)");
    expect(colorDeRango(100)).toBe("var(--color-rango-alto)");
    // Escala divergente en tres paradas: coral, el neutro claro de @theme y verde azulado, mezcladas en oklab por tramos.
    expect(colorDeRango(50)).toBe("var(--color-pendiente-fondo)");
    expect(colorDeRango(25)).toBe("color-mix(in oklab, var(--color-rango-bajo), var(--color-pendiente-fondo) 50%)");
    expect(colorDeRango(75)).toBe("color-mix(in oklab, var(--color-pendiente-fondo), var(--color-rango-alto) 50%)");
    expect(colorDeRango("neutro")).toBe("var(--color-pendiente-fondo)");
    expect(colorDeRango(null)).toBeUndefined();
  });
});
