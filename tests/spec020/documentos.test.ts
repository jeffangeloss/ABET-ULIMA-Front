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

const enOrden = (texto: string, frases: string[]) => {
  const posiciones = frases.map((f) => texto.indexOf(f));
  return posiciones.every((p) => p >= 0) && posiciones.every((p, i) => i === 0 || p > posiciones[i - 1]);
};

const LEYENDA = [
  "Alumno que llegó al nivel esperado",
  "Alumno que a la sección le faltó para llegar a la meta",
  "Otro alumno que no llegó al nivel esperado",
  "Alumno con el que la sección llega a la meta",
];

describe("US-231 · Las guías del profesor citan los textos nuevos", () => {
  it.each(GUIAS)("Cada cita de la guía existe en el código o en el contrato (%s)", (ruta) => {
    const guia = leer(ruta);
    expect(guia, `falta ${ruta}`).not.toBe("");
    expect(citasDeLaGuia(guia).length).toBeGreaterThanOrEqual(15);
    // Las citas que faltan en src/ son solo textos nuevos de textos.md, que F-codigo escribe en el código.
    expect(cotejar(guia, piezas, contrato)).toEqual([]);
    expect(retiradasFueraDeLoFechado(guia)).toEqual([]);
  });

  it("La guía de Ambiental describe la tarjeta de la meta con la leyenda nueva y sin el excedente", () => {
    const guia = leer("docs/capacitacion/guia_ambiental.md");
    const parrafo = guia.split("\n").find((l) => l.startsWith("La sección «Cómo va su sección»")) ?? "";
    expect(parrafo, "falta el párrafo de «Cómo va su sección»").not.toBe("");
    expect(enOrden(parrafo, LEYENDA.map((f) => `«${f}»`))).toBe(true);
    expect(parrafo).toMatch(/cuántos alumnos le faltaron/);
    expect(parrafo).not.toMatch(/sobr/);
    for (const vieja of ["Lleno, llegó al nivel esperado", "Con borde doble, le faltó para la meta", "Vacío, no llegó", "Borde grueso, ahí se cumple la meta"]) {
      expect(parrafo).not.toContain(`«${vieja}»`);
    }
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
    // Las filas de la rejilla y de la leyenda dicen los cuatro textos nuevos, en este orden.
    for (const nombre of ["Rejilla de alumnos", "Leyenda de la rejilla"]) {
      const fila = master.split("\n").find((l) => l.startsWith(`| ${nombre} |`)) ?? "";
      expect(fila, `falta la fila «${nombre}»`).not.toBe("");
      expect(enOrden(fila, LEYENDA.map((f) => `«${f}»`)), `la fila «${nombre}» no dice los cuatro textos en orden`).toBe(true);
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
