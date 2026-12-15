import { describe, expect, it } from "vitest";
import contrato from "../../docs/03-api/contrato.md?raw";
import contratosVivos from "../../docs/specs/api-contracts.md?raw";
import frontend from "../../docs/01-arquitectura/frontend.md?raw";
import adr from "../../docs/00-vision/adr/ADR-012-zip-de-los-r17-se-arma-en-el-back.md?raw";
import { citasDeLaGuia, cotejar, piezasDeFuentes, seccion } from "../spec008/cotejo_guia";

it.each([
  ["contrato", contrato, /^\| 17 \|.*Suma a cada sección.*$/m],
  ["contratos vivos", contratosVivos, /^\| GET \| `\/api\/avance\?[^\n]+$/m],
  ["arquitectura", frontend, /^- `servicios\/tipos\.ts` suma el objeto `r17`.*$/m],
  ["ADR-012", adr, /^La ruta 17 suma a cada sección el objeto `r17`.*$/m],
] as const)("%s documenta los tres campos de r17 en la ruta 17", (_nombre, documento, linea) => {
  expect(documento.match(linea)?.[0]).toMatch(/`listo`.*`motivo`.*`provisional`/);
});

// T040 de la spec 012 del Back (FR-013). La guía de la coordinación explica la descarga del .zip de los R-17 desde P7,
// la subida en el Portafolio de Medición y el borrado del provisional, sin enlaces de Blackboard (D-63 sigue abierta).

const fuentes = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const archivos = import.meta.glob<string>("../../docs/capacitacion/guia_quimica.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
const guia = Object.values(archivos)[0] ?? "";
const delCurso = seccion(guia, /coordinación del curso/i);

describe("T040, guía de la coordinación con el .zip de los R-17", () => {
  it("La sección explica la descarga desde P7 con los rótulos de la pantalla", () => {
    const citas = citasDeLaGuia(delCurso).map((c) => c.rotulo);
    expect(citas).toContain("Descargar los R-17 del curso (.zip)");
    expect(citas).toContain("Preparando el .zip…");
    expect(citas).toContain("Ninguna sección del curso tiene R-17 listo.");
    expect(citas.some((r) => /^\d+ de \d+ secciones con R-17 listo\.$/.test(r))).toBe(true);
  });

  it("La sección explica la subida con Cargar paquete ZIP, la carpeta correcta y la casilla de sobrescribir", () => {
    expect(delCurso).toContain("«Cargar paquete ZIP»");
    // Cambio del 2026-12-15 tras T080: en Learn 4001.9 la opción es «Cargar» y luego «Cargar y descomprimir».
    expect(delCurso).toContain("«Cargar» y luego «Cargar y descomprimir»");
    expect(delCurso).toMatch(/Portafolio de Medición/);
    expect(delCurso).toMatch(/entre primero a (?:esa|la) carpeta/i);
    expect(delCurso).toMatch(/sobrescribir el archivo existente con el mismo nombre/);
    expect(delCurso).toMatch(/otra vez/);
    expect(delCurso).toMatch(/sin duplicar/);
  });

  it("La sección explica el sufijo provisional y no da por comprobado el borrado que T005 todavía no verifica", () => {
    expect(delCurso).toMatch(/_PROVISIONAL/);
    expect(delCurso).toMatch(/Estos R-17 son provisionales/);
    // FR-013 pide los pasos del borrado «cuando T005 lo verifique». Mientras no esté marcada, la guía lo dice y no los inventa.
    expect(delCurso).toMatch(/todavía no está comprobado en Staging/);
    expect(delCurso).toMatch(/T005/);
    expect(delCurso).not.toMatch(/borre? (?:en Blackboard )?(?:la rama|el archivo cuyo nombre)/i);
    expect(delCurso).not.toMatch(/la coordinación borra la rama/i);
  });

  it("La guía de P7 no dice que «Publicada» trae el R-17 y explica las tres líneas de motivo", () => {
    expect(guia).not.toMatch(/La sección tiene su carga publicada y su R-17/);
    const rotulos = citasDeLaGuia(delCurso).map((c) => c.rotulo);
    for (const motivo of [
      "Declaración pendiente.",
      "Sin carga publicada.",
      "La sección supera las filas de la plantilla del R-17.",
    ]) {
      expect(rotulos).toContain(motivo);
    }
  });

  it("La sección no trae enlaces ni datos que no debe, y cada rótulo existe en el Front", () => {
    expect(delCurso).not.toMatch(/https?:\/\//i);
    expect(delCurso).not.toMatch(/\]\(/);
    expect(delCurso).not.toMatch(/copi/i);
    expect(cotejar(guia, piezasDeFuentes(fuentes), contrato)).toEqual([]);
  });
});
