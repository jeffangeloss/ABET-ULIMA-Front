import { describe, expect, it } from "vitest";
import contrato from "../../docs/03-api/contrato.md?raw";
import { citasDeLaGuia, cotejar, piezasDeFuentes } from "../spec008/cotejo_guia";
import { FRASES_RETIRADAS_DEL_FRONT } from "./frases_retiradas_del_front";

// Escenarios @delegado_a_vitest de US-231 y US-232 en specs/020-textos-sin-ia/aceptacion/documentos_y_guardas.feature del
// Back (T164 a T166). Cada «it» lleva el título exacto del escenario y, en un esquema, sus parámetros entre paréntesis.
// La lista cerrada de frases retiradas es la tabla «Fila del Front» de plan.md (AD-304), con frases completas.

const fuentes = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const piezas = piezasDeFuentes(fuentes);

const documentos = import.meta.glob<string>(
  [
    "../../docs/03-api/contrato.md",
    "../../docs/01-arquitectura/frontend.md",
    "../../docs/00-vision/adr/ADR-008-logros-por-pi-en-el-sistema.md",
    "../../docs/specs/feature-index.md",
    "../../docs/capacitacion/guia_ambiental.md",
    "../../docs/capacitacion/guia_quimica.md",
    "../../design-system/abet-ulima/MASTER.md",
  ],
  { query: "?raw", import: "default", eager: true },
);
const leer = (ruta: string): string => documentos[`../../${ruta}`] ?? "";

const GUIAS = ["docs/capacitacion/guia_ambiental.md", "docs/capacitacion/guia_quimica.md"] as const;
const DOCUMENTOS_DEL_FRONT = [
  "docs/03-api/contrato.md",
  "docs/01-arquitectura/frontend.md",
  "docs/specs/feature-index.md",
  ...GUIAS,
  "docs/00-vision/adr/ADR-008-logros-por-pi-en-el-sistema.md",
  "design-system/abet-ulima/MASTER.md",
] as const;


/** Una línea de un cambio o de un estado fechados, con o sin negrita, cita o viñeta, es la única que puede nombrar el texto anterior. */
const esLineaFechada = (linea: string) =>
  /^(?:Cambio del|Estado al) \d{4}-\d{2}-\d{2}/.test(linea.replace(/^[\s#>*-]+/, ""));

/** Cada frase retirada que trae una línea que no es fechada, con su línea. */
function retiradasFueraDeLoFechado(texto: string): string[] {
  return texto.split("\n").flatMap((linea, i) =>
    esLineaFechada(linea) ? [] : FRASES_RETIRADAS_DEL_FRONT.filter((f) => linea.includes(f)).map((f) => `«${f}» en la línea ${i + 1}`),
  );
}

/** El apartado cuyo título (de cualquier nivel) cumple la expresión, sin el título, hasta el siguiente título del mismo nivel o mayor. */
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

describe("US-231 · Las guías del profesor citan los textos nuevos", () => {
  it.each(GUIAS)("Cada cita de la guía existe en el código o en el contrato (%s)", (ruta) => {
    const guia = leer(ruta);
    expect(guia, `falta ${ruta}`).not.toBe("");
    expect(citasDeLaGuia(guia).length).toBeGreaterThanOrEqual(15);
    // Las citas que faltan en src/ son solo textos nuevos de textos.md, que F-codigo escribe en el código.
    expect(cotejar(guia, piezas, contrato)).toEqual([]);
    expect(retiradasFueraDeLoFechado(guia)).toEqual([]);
  });

  it.each(GUIAS)("Cada guía cita el aviso provisional sin la orden de no usar (%s)", (ruta) => {
    const guia = leer(ruta);
    expect(guia, `falta ${ruta}`).not.toBe("");
    expect(guia).toContain("«Resultados provisionales. Las reglas de la carrera aún no están aprobadas.»");
    expect(guia).not.toContain("No usar como evidencia oficial.");
    expect(guia).not.toMatch(/evidencia oficial/);
  });

  it("La guía de Química llama a P6 por su título y conserva la franja de P7", () => {
    const guia = leer("docs/capacitacion/guia_quimica.md");
    const p6 = apartado(guia, /^### 2\.6 Ver los logros en P6/);
    expect(p6, "falta el apartado 2.6").not.toBe("");
    expect(p6).toContain("«Ver mis logros por SO»");
    expect(p6).toContain("«Mis logros por Student Outcome (SO)»");
    expect(p6).not.toContain("«Mis logros por SO»");
    const provisionales = apartado(guia, /^#### R-17 provisionales y definitivos/);
    expect(provisionales, "falta el apartado de los R-17 provisionales").not.toBe("");
    expect(provisionales).toContain(
      "«Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.»",
    );
  });
});

describe("US-232 · El MASTER.md fija los términos y la lista de chequeo de los textos", () => {
  const master = leer("design-system/abet-ulima/MASTER.md");

  it("El MASTER.md fija cada decisión de los textos y la lista de chequeo", () => {
    expect(master, "falta el MASTER.md").not.toBe("");
    const textos = apartado(master, /^#{2,4} .*textos/i);
    expect(textos, "falta la sección de textos").not.toBe("");
    for (let n = 150; n <= 158; n++) {
      const fila = textos.split("\n").find((l) => l.startsWith(`| J-${n} |`)) ?? "";
      expect(fila, `falta la fila de J-${n}`).not.toBe("");
      expect(fila, `la fila de J-${n} no dice su maestro ni «sin maestro»`).toMatch(/sin maestro|Maestro \(/);
    }
    const chequeo = apartado(master, /^## 5\. Lista de chequeo/);
    expect(chequeo, "falta la sección 5").not.toBe("");
    for (let n = 1; n <= 16; n++) {
      const senal = `T${String(n).padStart(2, "0")}`;
      expect(chequeo, `la lista de chequeo no nombra ${senal}`).toMatch(new RegExp(`\\b${senal}\\b`));
    }
    expect(retiradasFueraDeLoFechado(master)).toEqual([]);
  });
});

describe("US-233 · Los documentos del Front no traen una frase retirada", () => {
  it(`Ningún documento del sistema trae una frase retirada fuera de sus líneas fechadas (Front, ${DOCUMENTOS_DEL_FRONT.join(", ")})`, () => {
    for (const ruta of DOCUMENTOS_DEL_FRONT) {
      expect(leer(ruta), `falta ${ruta}`).not.toBe("");
      expect(retiradasFueraDeLoFechado(leer(ruta)), ruta).toEqual([]);
    }
  });

  it("una línea fechada puede citar el texto anterior y una línea común no", () => {
    expect(retiradasFueraDeLoFechado("> **Cambio del 2026-12-10 (spec 020).** Antes decía «No usar como evidencia oficial.»")).toEqual([]);
    expect(retiradasFueraDeLoFechado("Estado al 2026-12-10. «Ver constancia» pasa a «Ver resultado».")).toEqual([]);
    expect(retiradasFueraDeLoFechado("Cambio del 2026-12-10 y también «Ver constancia».")).toEqual([]);
    expect(retiradasFueraDeLoFechado("El botón dice «Ver constancia».")).toEqual(["«Ver constancia» en la línea 1"]);
    expect(retiradasFueraDeLoFechado("Cambio del pasado: «Ver constancia».")).toEqual(["«Ver constancia» en la línea 1"]);
  });
});

// Spec 025, enmienda del 2026-12-18 (AD-476, J-215 y T950). El botón «Ver el R-18 del curso» bajo el error del .zip por SO se retira, y la
// salida es el botón fijo de la cabecera de la tarjeta de P7 (FR-347). La guía de Química no debe seguir mandando a buscarlo debajo del
// mensaje, y la fila «Camino al R-18» de MASTER.md queda con su nota de retiro.
describe("AD-476 · Los documentos no citan el botón retirado bajo el error del .zip", () => {
  const guia = leer("docs/capacitacion/guia_quimica.md");
  const master = leer("design-system/abet-ulima/MASTER.md");
  const pasoDelZip = apartado(guia, /^### 4\.6 /);

  it("La guía de Química manda al botón de la cabecera del bloque del curso y no a uno debajo del mensaje", () => {
    expect(pasoDelZip, "falta el apartado 4.6 de la guía").not.toBe("");
    expect(pasoDelZip).not.toMatch(/debajo del mensaje aparece el botón «Ver el R-18 del curso»/);
    expect(pasoDelZip).toContain("pulse «Ver el R-18 del curso» en la cabecera del bloque del curso");
  });

  it("La fila «Camino al R-18» de MASTER.md lleva su nota fechada de retiro y P7 tiene su fila nueva", () => {
    const camino = master.split("\n").find((l) => l.startsWith("| Camino al R-18 |")) ?? "";
    expect(camino, "falta la fila «Camino al R-18»").not.toBe("");
    expect(camino).toMatch(/Cambio del 2026-12-18 \(spec 025, AD-476 y J-215\)\. Esta pieza se retira\./);
    expect(master.split("\n").filter((l) => l.startsWith("| Entrada al R-18 desde P7 |"))).toHaveLength(1);
    expect(master.split("\n").filter((l) => l.startsWith("| Botón al R-18 (P13) |"))).toHaveLength(1);
  });

  it("una guía que vuelve a mandar debajo del mensaje no pasa", () => {
    const vieja = "### 4.6 Descargar\n\n4. Si falta declarar, debajo del mensaje aparece el botón «Ver el R-18 del curso».\n";
    expect(apartado(vieja, /^### 4\.6 /)).toMatch(/debajo del mensaje aparece el botón «Ver el R-18 del curso»/);
  });
});
