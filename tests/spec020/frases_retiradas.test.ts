// Spec 020, US-233 (T188). Escenarios @delegado_a_vitest de documentos_y_guardas.feature del Back. Cada «it» lleva el título exacto
// del escenario y, en un esquema, sus parámetros entre paréntesis. La lista cerrada es la tabla «Fila del Front» de plan.md
// (AD-304), con frases completas. Las cadenas de src/ las lee piezasDeFuentes(), que ya quita los comentarios y une las cadenas
// sumadas, las plantillas y el texto de JSX, y la prueba nombra el archivo porque lo llama una vez por cada uno.
import { describe, expect, it } from "vitest";
import { piezasDeFuentes } from "../spec008/cotejo_guia";
import { FRASES_RETIRADAS_DEL_FRONT } from "./frases_retiradas_del_front";

const fuentes = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const documentos = import.meta.glob<string>(
  [
    "../../docs/03-api/contrato.md",
    "../../docs/01-arquitectura/frontend.md",
    "../../docs/specs/feature-index.md",
    "../../docs/capacitacion/guia_ambiental.md",
    "../../docs/capacitacion/guia_quimica.md",
    "../../docs/00-vision/adr/ADR-008-logros-por-pi-en-el-sistema.md",
    "../../design-system/abet-ulima/MASTER.md",
  ],
  { query: "?raw", import: "default", eager: true },
);


/** Cada frase retirada que trae una cadena de un archivo, como «archivo · frase». Un comentario no es una cadena. */
function frasesEnCadenas(codigoPorArchivo: Record<string, string>): string[] {
  const hallazgos: string[] = [];
  for (const [archivo, codigo] of Object.entries(codigoPorArchivo)) {
    for (const pieza of piezasDeFuentes({ [archivo]: codigo })) {
      for (const segmento of pieza) {
        if (typeof segmento !== "string") continue;
        for (const frase of FRASES_RETIRADAS_DEL_FRONT) {
          const hallazgo = `${archivo.replace("../../", "")} · «${frase}»`;
          if (segmento.includes(frase) && !hallazgos.includes(hallazgo)) hallazgos.push(hallazgo);
        }
      }
    }
  }
  return hallazgos;
}

/** Una línea de un cambio o de un estado fechados, con o sin negrita, cita o viñeta, es la única que puede nombrar el texto anterior. */
const esLineaFechada = (linea: string) => /^(?:Cambio del|Estado al) \d{4}-\d{2}-\d{2}/.test(linea.replace(/^[\s#>*-]+/, ""));

describe("US-233 · Una prueba impide que vuelva una frase retirada", () => {
  it("Ninguna cadena del código del Front trae una frase retirada", () => {
    expect(Object.keys(fuentes).length).toBeGreaterThan(30);
    expect(frasesEnCadenas(fuentes)).toEqual([]);
  });

  it.each([
    { ubicacion: "dentro de una cadena", resultado: "falla y nombra el archivo y la frase" },
    { ubicacion: "dentro de un comentario", resultado: "pasa" },
  ])("Una frase retirada hace fallar la prueba del Front en una cadena y no en un comentario ($ubicacion)", ({ ubicacion }) => {
    const ruta = "../../src/servicios/formato.ts";
    const original = fuentes[ruta];
    expect(original).toBeTruthy();
    // La copia vive en memoria: el repositorio no se toca.
    const copia =
      ubicacion === "dentro de una cadena"
        ? `${original}\nexport const AVISO_RETIRADO = "No usar como evidencia oficial.";\n`
        : `${original}\n// No usar como evidencia oficial.\n/* No usar como evidencia oficial. */\n`;
    const hallazgos = frasesEnCadenas({ ...fuentes, [ruta]: copia });
    if (ubicacion === "dentro de una cadena") {
      expect(hallazgos).toEqual(["src/servicios/formato.ts · «No usar como evidencia oficial.»"]);
    } else {
      expect(hallazgos).toEqual([]);
    }
    // El código real no cambió.
    expect(frasesEnCadenas(fuentes)).toEqual([]);
  });

  it("Una frase retirada se detecta también en una plantilla, en una suma de cadenas y en el texto de un elemento", () => {
    const codigo = [
      'export const A = `Falta ${"x"} la meta pedía 9`;',
      'export const B = "Pasó la meta " + "por 3";',
      "export const C = () => <p>Ver constancia</p>;",
    ].join("\n");
    expect(frasesEnCadenas({ "../../src/prueba.tsx": codigo })).toEqual([
      "src/prueba.tsx · «la meta pedía»",
      "src/prueba.tsx · «Pasó la meta por»",
      "src/prueba.tsx · «Ver constancia»",
    ]);
  });

  it("Ningún documento del sistema trae una frase retirada fuera de sus líneas fechadas (Front)", () => {
    expect(Object.keys(documentos)).toHaveLength(7);
    const hallazgos = Object.entries(documentos).flatMap(([ruta, texto]) =>
      texto
        .split("\n")
        .flatMap((linea, i) =>
          esLineaFechada(linea)
            ? []
            : FRASES_RETIRADAS_DEL_FRONT.filter((f) => linea.includes(f)).map((f) => `${ruta.replace("../../", "")}:${i + 1} · «${f}»`),
        ),
    );
    expect(hallazgos).toEqual([]);
  });

  it("Una línea fechada puede nombrar la frase retirada y otra línea no", () => {
    expect(esLineaFechada("**Cambio del 2026-12-10.** Antes decía «Ver constancia».")).toBe(true);
    expect(esLineaFechada("> Estado al 2026-12-10, «Ver la carga» ya no existe.")).toBe(true);
    expect(esLineaFechada("El botón dice «Ver constancia».")).toBe(false);
  });
});
