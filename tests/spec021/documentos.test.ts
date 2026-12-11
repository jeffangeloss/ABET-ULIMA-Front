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
  it("La guía de Ambiental describe P4 con la barra del logro, la tabla, la descripción, las cifras y las pestañas", () => {
    const guia = leer("docs/capacitacion/guia_ambiental.md");
    expect(guia, "falta la guía de Ambiental").not.toBe("");
    expect(cotejar(guia, piezas, contrato)).toEqual([]);

    const resultado = apartado(guia, /^### 3\.3 Leer el resultado/);
    const seccion = resultado.split("\n").find((l) => l.startsWith("La sección «Cómo va su sección»")) ?? "";
    expect(seccion, "falta el párrafo de «Cómo va su sección»").not.toBe("");
    // Cambio del 2026-12-11 (J-181). La barra del logro de cada PI va antes de la tabla, y la rejilla de cuadritos no vuelve.
    expect(seccion).toContain("muestra la barra del logro de cada PI del plan y, debajo, la tabla «Niveles y semáforo por PI»");
    expect(seccion).toMatch(/si quedó «En la meta» o «Debajo de la meta»/);
    expect(resultado).toContain("cuántos alumnos le faltaron para llegar a ella");
    expect(resultado).not.toMatch(/tarjeta|cuadrito|rejilla/i);

    const analisis = apartado(guia, /^### 3\.4 Declarar el análisis/);
    const paso = analisis.split("\n").find((l) => l.startsWith("1. «Análisis por indicador»")) ?? "";
    expect(paso, "falta el paso 1 de 3.4").not.toBe("");
    expect(paso).toContain("tiene una pestaña por PI");
    expect(paso).toMatch(/su estado, que es «Pendiente», «Completo» o «Muy largo»/);
    // Cambio del 2026-12-11 (J-182). Lo que mide el PI va como subtítulo, con su rótulo.
    expect(paso).toContain("con el subtítulo «Qué mide el PI 4.1» y la descripción del PI bajo su título");
    expect(paso).not.toContain("con qué mide el PI bajo su título");
    // Las cifras van antes de los campos, en el orden de lectura del panel.
    const cifras = paso.indexOf("las cifras del PI");
    const campos = paso.indexOf("los dos campos debajo");
    expect(cifras).toBeGreaterThan(0);
    expect(campos).toBeGreaterThan(cifras);
    // Cambio del 2026-12-11 (AD-327). Las cifras de cada pestaña dicen el mismo texto provisional que la tabla.
    const provisional = apartado(guia, /^### 3\.5 Resultado provisional/);
    expect(provisional).toContain("las cifras de cada pestaña empiezan con el mismo texto");
    expect(provisional).not.toContain("empiezan con «Resultados provisionales.»");
  });

  it("La guía de Química sigue cierta con un solo PI", () => {
    const guia = leer("docs/capacitacion/guia_quimica.md");
    expect(guia, "falta la guía de Química").not.toBe("");
    expect(cotejar(guia, piezas, contrato)).toEqual([]);

    const p4 = apartado(guia, /^### 2\.4 Leer el resultado en P4/) + apartado(guia, /^### 2\.5 Declarar el análisis/);
    expect(p4, "faltan los apartados 2.4 y 2.5").not.toBe("");
    expect(p4).toContain("qué mide ese PI");
    expect(p4).toContain("el subtítulo «Qué mide el PI 6.1»"); // J-182, 2026-12-11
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

  it("Los documentos del Front describen la tarjeta del logro de cada PI en P4", () => {
    // Cambio del 2026-12-11 (spec 021, J-181). La tarjeta de P6 vuelve a P4 antes de la tabla, y el esqueleto la reserva.
    const master = leer("design-system/abet-ulima/MASTER.md");
    const frontend = leer("docs/01-arquitectura/frontend.md");
    const fila = (pieza: string) => master.split("\n").find((l) => l.startsWith(`| ${pieza} |`)) ?? "";

    const tarjeta = fila("Tarjeta del logro");
    expect(tarjeta, "el MASTER.md no trae la pieza «Tarjeta del logro»").not.toBe("");
    expect(tarjeta).toContain("`TarjetaDelLogro`");
    expect(tarjeta).toContain("sin la sección");
    expect(tarjeta).toContain("no dibuja una barra de 0 %");
    // Revisión del 2026-12-11. En P4 el estado de la tarjeta es el de su fila, así que un PI en ámbar no dice «Debajo de la meta».
    expect(tarjeta).toContain("las palabras del semáforo de su fila («En la meta», «Cerca de la meta», «Debajo de la meta» o «Sin meta definida»)");
    expect(tarjeta).not.toContain("el estado escrito («En la meta», «Debajo de la meta» o «Sin meta definida»)");
    expect(fila("Barra")).toContain("forced-colors:forced-color-adjust-none");
    expect(fila("Esqueleto")).toContain("Skeleton loader de tres tarjetas y una caja");
    expect(fila("Esqueleto")).toContain("`EsqueletoDeComoVa`");

    const p4 = apartado(frontend, /^### 20\.2 /);
    expect(p4, "falta la sección 20.2 de frontend.md").not.toBe("");
    expect(p4).toContain("con la tarjeta del logro de cada PI (J-181), la tabla «Niveles y semáforo por PI»");
    expect(p4).toContain("`EsqueletoDeComoVa` reserva tres tarjetas del logro");
    expect(p4).toContain("así que un PI en ámbar dice «Cerca de la meta», como la tabla y la leyenda del semáforo");
    expect(p4).toContain("escribe «Sin dato» solo cuando el PI no tiene calificaciones o no tiene nivel esperado");
    expect(p4).not.toContain("escribe «Sin dato» solo cuando el PI no tiene calificaciones, así que");
    // Lo que describía el esqueleto de una sola caja no queda en ninguna línea sin fecha.
    for (const texto of [master, frontend]) {
      const sinFecha = texto.split("\n").filter((l) => !esLineaFechada(l));
      expect(sinFecha.filter((l) => /esqueleto de una caja|Skeleton loader de una caja/i.test(l))).toEqual([]);
    }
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
