import { describe, expect, it } from "vitest";
import contrato from "../../docs/03-api/contrato.md?raw";
import { cotejar, piezasDeFuentes } from "../spec008/cotejo_guia";

// Escenarios @delegado_a_vitest de US-245 en specs/021-p4-tabla-y-pestanas/aceptacion/documentos.feature del Back (T233).
// Cada «it» lleva el título exacto del escenario. El cotejo busca cada texto entre «» de la guía en src/ o, si es un
// mensaje, en el contrato (tests/spec008/cotejo_guia.ts).

const fuentes = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const piezas = piezasDeFuentes(fuentes);

const documentos = import.meta.glob<string>(
  [
    "../../docs/capacitacion/guia_ambiental.md",
    "../../docs/capacitacion/guia_quimica.md",
    "../../docs/01-arquitectura/frontend.md",
    "../../design-system/abet-ulima/MASTER.md",
    "../../design-system/abet-ulima/pages/tableros.md",
  ],
  { query: "?raw", import: "default", eager: true },
);
const leer = (ruta: string): string => documentos[`../../${ruta}`] ?? "";

/** El apartado cuyo título (de cualquier nivel) cumple la expresión, sin el título, hasta el siguiente del mismo nivel o mayor. */
function apartado(texto: string, titulo: RegExp): string {
  const lineas = texto.split("\n");
  const inicio = lineas.findIndex((l) => /^#{1,6} /.test(l) && titulo.test(l));
  if (inicio < 0) return "";
  const nivel = lineas[inicio].match(/^#+/)![0].length;
  const resto = lineas.slice(inicio + 1);
  const fin = resto.findIndex((l) => {
    const m = l.match(/^(#{1,6}) /);
    return m !== null && m[1].length <= nivel;
  });
  return (fin < 0 ? resto : resto.slice(0, fin)).join("\n");
}

/** Una línea de un cambio o de un estado fechados, con o sin negrita, cita, viñeta o título, la misma regla de tests/spec020/documentos.test.ts. */
const esLineaFechada = (linea: string) => /^(?:Cambio del|Estado al) \d{4}-\d{2}-\d{2}/.test(linea.replace(/^[\s#>*-]+/, ""));

// Lo que describe las piezas que la spec 021 retira de P4 y la columna que la 0.10.1 pegó al borde izquierdo.
const DESCRIPCIONES_RETIRADAS: readonly RegExp[] = [
  /tarjetas? de la meta/i,
  /TarjetaDeLaMeta/,
  /rejilla de alumnos/i,
  /leyenda de la rejilla/i,
  /cuadrito/i,
  /columna de (?:lectura|`max-w-3xl`)[^.|]*(?:alinead|pegad)[oa]s? (?:a la izquierda|al borde izquierdo)/i,
  /pegad[oa] al borde izquierdo/i,
  /sin `mx-auto`/,
  /centrar la columna de lectura/i,
];

/** Cada línea no fechada que describe una pieza retirada, con su número y la expresión que la delata. */
function retiradasFueraDeLoFechado(texto: string): string[] {
  return texto.split("\n").flatMap((linea, i) =>
    esLineaFechada(linea) ? [] : DESCRIPCIONES_RETIRADAS.filter((r) => r.test(linea)).map((r) => `línea ${i + 1}: ${r}`),
  );
}

describe("US-245 · Las guías y los documentos describen P4 como queda", () => {
  it("La guía de Ambiental describe P4 con la tabla sola, la descripción, las cifras y las pestañas", () => {
    const guia = leer("docs/capacitacion/guia_ambiental.md");
    expect(guia, "falta la guía de Ambiental").not.toBe("");
    expect(cotejar(guia, piezas, contrato)).toEqual([]);

    const resultado = apartado(guia, /^### 3\.3 Leer el resultado/);
    const seccion = resultado.split("\n").find((l) => l.startsWith("La sección «Cómo va su sección»")) ?? "";
    expect(seccion, "falta el párrafo de «Cómo va su sección»").not.toBe("");
    expect(seccion).toContain("muestra la tabla «Niveles y semáforo por PI»");
    expect(resultado).not.toMatch(/tarjeta|cuadrito/i);

    const analisis = apartado(guia, /^### 3\.4 Declarar el análisis/);
    const paso = analisis.split("\n").find((l) => l.startsWith("1. «Análisis por indicador»")) ?? "";
    expect(paso, "falta el paso 1 de 3.4").not.toBe("");
    expect(paso).toContain("tiene una pestaña por PI");
    expect(paso).toMatch(/su estado, que es «Pendiente», «Completo» o «Muy largo»/);
    expect(paso).toContain("con qué mide el PI bajo su título");
    // Las cifras van antes de los campos, en el orden de lectura del panel.
    const cifras = paso.indexOf("las cifras del PI");
    const campos = paso.indexOf("los dos campos debajo");
    expect(cifras).toBeGreaterThan(0);
    expect(campos).toBeGreaterThan(cifras);
  });

  it("La guía de Química sigue cierta con un solo PI", () => {
    const guia = leer("docs/capacitacion/guia_quimica.md");
    expect(guia, "falta la guía de Química").not.toBe("");
    expect(cotejar(guia, piezas, contrato)).toEqual([]);

    const p4 = apartado(guia, /^### 2\.4 Leer el resultado en P4/) + apartado(guia, /^### 2\.5 Declarar el análisis/);
    expect(p4, "faltan los apartados 2.4 y 2.5").not.toBe("");
    expect(p4).toContain("qué mide ese PI");
    expect(p4).not.toMatch(/pestaña/i);
    expect(p4).not.toMatch(/tarjeta|cuadrito/i);
  });

  it("Los documentos del Front ya no describen las tarjetas de la meta ni la columna a la izquierda", () => {
    const master = leer("design-system/abet-ulima/MASTER.md");
    const frontend = leer("docs/01-arquitectura/frontend.md");
    expect(master, "falta el MASTER.md").not.toBe("");
    expect(frontend, "falta frontend.md").not.toBe("");

    const pestanas = master.split("\n").find((l) => l.startsWith("| Pestañas |")) ?? "";
    expect(pestanas, "el MASTER.md no trae la pieza «Pestañas»").not.toBe("");
    expect(pestanas).toContain("WAI-ARIA APG");
    expect(pestanas).toMatch(/«Pendiente», «Completo», «Muy largo» o «Sin dato»/);
    const columna = master.split("\n").find((l) => l.startsWith("| Columna de lectura |")) ?? "";
    expect(columna).toContain("Single column centrada");
    expect(columna).toContain("`mx-auto max-w-3xl`");

    expect(retiradasFueraDeLoFechado(master)).toEqual([]);
    expect(retiradasFueraDeLoFechado(frontend)).toEqual([]);

    // tableros.md nombra «cuadrito» en los segmentadores de Power BI, así que de él solo se vigila la columna.
    const tableros = leer("design-system/abet-ulima/pages/tableros.md");
    expect(tableros, "falta tableros.md").not.toBe("");
    expect(retiradasFueraDeLoFechado(tableros).filter((r) => /columna|borde|mx-auto/.test(r))).toEqual([]);
  });

  it("una línea fechada puede nombrar lo retirado y una línea común no", () => {
    expect(retiradasFueraDeLoFechado("> **Cambio del 2026-12-10 (spec 021).** Sale la tarjeta de la meta.")).toEqual([]);
    expect(retiradasFueraDeLoFechado("### Cambio del 2026-12-10, P4 con la tabla sola")).toEqual([]);
    expect(retiradasFueraDeLoFechado("| Tarjeta de la meta | Stat card |")).toEqual(["línea 1: /tarjetas? de la meta/i"]);
    expect(retiradasFueraDeLoFechado("| Columna de lectura | Single column alineada a la izquierda | `max-w-3xl` sin `mx-auto` |")).toEqual([
      "línea 1: /sin `mx-auto`/",
    ]);
    expect(retiradasFueraDeLoFechado("A 1100 px quedan en la columna de `max-w-3xl`, alineada a la izquierda del marco.")).toHaveLength(1);
    expect(retiradasFueraDeLoFechado("A 1100 px quedan en la misma columna que la línea del curso, alineados a la izquierda.")).toEqual([]);
  });
});
