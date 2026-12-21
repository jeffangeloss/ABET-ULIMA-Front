import { describe, expect, it } from "vitest";
import contrato from "../../docs/03-api/contrato.md?raw";
import { cotejar, piezasDeFuentes, seccion } from "../spec008/cotejo_guia";

// Escenarios @delegado_a_vitest de US-150 en specs/017-clasificacion-y-sintesis/aceptacion/guias_docentes.feature del Back
// (T055). Cada «it» lleva el título exacto del escenario. El cotejo de cada texto entre comillas latinas es el de
// tests/spec008/cotejo_guia.ts, que aquí no cambia.

const fuentes = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const guias = import.meta.glob<string>("../../docs/capacitacion/guia_*.md", { query: "?raw", import: "default", eager: true });
const piezas = piezasDeFuentes(fuentes);
const ambiental = guias["../../docs/capacitacion/guia_ambiental.md"] ?? "";
const quimica = guias["../../docs/capacitacion/guia_quimica.md"] ?? "";
const ambas = [
  ["guia_ambiental.md", ambiental],
  ["guia_quimica.md", quimica],
] as const;

const MSG_422 = "Clasifique la causa y la acción de cada indicador con al menos una categoría.";

describe("US-150 · Las guías de Ambiental y Química explican la clasificación y la reclasificación", () => {
  it("Las dos guías nombran las cuatro categorías y la regla de declarar", () => {
    for (const [nombre, guia] of ambas) {
      expect(guia, `falta ${nombre}`).not.toBe("");
      for (const categoria of ["Contenido", "Metodología", "Alumnos", "Articulación curricular"]) {
        expect(guia, `${nombre} no nombra ${categoria}`).toContain(categoria);
      }
      expect(guia, nombre).toMatch(/al menos una categoría en la causa y al menos una en la acción de cada (?:PI|indicador)/);
      // La ayuda de cada categoría vive en el disclosure de cada grupo, y la leyenda es la que pinta P4.
      expect(guia, nombre).toContain("«Ver qué cubre cada categoría»");
      expect(guia, nombre).not.toContain("trae debajo su ayuda");
      expect(guia, nombre).toMatch(/«Categorías de la causa de \d\.\d»/);
    }
  });

  it("Las guías explican la reclasificación y piden no escribir personas", () => {
    for (const [nombre, guia] of ambas) {
      expect(guia, nombre).toContain("«Sin clasificar»");
      expect(guia, nombre).toContain("«Su declaración no tiene clasificación. Clasifique y declare de nuevo.»");
      expect(guia, nombre).toMatch(/declarando otra vez|declara de nuevo|declarar de nuevo/);
      expect(guia, nombre).toMatch(/nombres, códigos ni correos de estudiantes/);
    }
  });

  it("La guía de Química trae el paso nuevo y el 422 en su tabla de errores", () => {
    const delProfesor = seccion(quimica, /profesor/i);
    const clasificar = delProfesor.search(/\d\. Clasifique cada texto/);
    const declarar = delProfesor.search(/\d\. Pulse «Guardar declaración»/);
    expect(clasificar, "falta el paso de clasificar").toBeGreaterThanOrEqual(0);
    expect(declarar, "falta el paso de declarar").toBeGreaterThanOrEqual(0);
    expect(clasificar, "clasificar va antes de declarar").toBeLessThan(declarar);
    const fila = delProfesor.split("\n").find((l) => l.startsWith("| ") && l.includes(`«${MSG_422}»`));
    expect(fila, "falta la fila del 422 en la tabla de errores").toBeDefined();
    expect(delProfesor).toContain("| Mensaje en la pantalla | Qué significa |");
    // En Ambiental el mensaje del contrato se escribe como código en línea.
    expect(ambiental).toContain(`\`${MSG_422}\``);
  });

  it("Cada texto de pantalla que citan las guías existe en el Front o en el contrato", () => {
    for (const [nombre, guia] of ambas) {
      expect(cotejar(guia, piezas, contrato), nombre).toEqual([]);
    }
  });
});
