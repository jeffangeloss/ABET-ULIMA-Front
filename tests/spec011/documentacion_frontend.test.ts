// Spec 011, enmienda del 2026-12-09, hallazgo 34 de la revisión. Cada ruta entre comillas invertidas de docs/01-arquitectura/frontend.md
// existe en el repositorio o la declara borrada una nota fechada de su misma sección (o su propia línea). Así una prueba o un archivo
// que se borra no deja al documento mandando a quien lo lea a un archivo que ya no está.
import { describe, expect, it } from "vitest";
import documento from "../../docs/01-arquitectura/frontend.md?raw";

/** Vite devuelve cada clave relativa a esta carpeta (`../respuestas.ts`, `./otra.ts`): se resuelve a la raíz del repositorio. */
function desdeLaRaiz(clave: string): string {
  const partes = ["tests", "spec011"];
  for (const parte of clave.split("/")) {
    if (parte === "..") partes.pop();
    else if (parte !== ".") partes.push(parte);
  }
  return partes.join("/");
}

const archivos = Object.keys(
  import.meta.glob(
    ["../../src/**/*", "../../tests/**/*", "../../e2e/**/*", "../../docs/**/*", "../../design-system/**/*", "../../scripts/**/*", "../../public/**/*"],
    { query: "?url", import: "default" },
  ),
).map(desdeLaRaiz);

const existe = (ruta: string) => archivos.includes(ruta) || (ruta.endsWith("/") && archivos.some((a) => a.startsWith(ruta)));

/** Rutas que el documento nombra y que viven en el repositorio del Back, no en este. */
const DEL_BACK = ["scripts/api_local.sh", "docs/002-capstone"];

const RUTA = /`((?:src|tests|e2e|docs|design-system|scripts|public)\/[^\s`*<>]+)`/g;
const DECLARA_BORRADA = /ya no existen?|se borr|se elimin/;

const rutasDe = (linea: string) => [...linea.matchAll(RUTA)].map((m) => m[1]);

/** Las rutas del texto que no existen y que ninguna nota fechada de su sección ni su propia línea declara borradas. */
export function rutasSinRespaldo(texto: string, hay: (ruta: string) => boolean): { linea: number; ruta: string }[] {
  const lineas = texto.split("\n");
  const sinRespaldo: { linea: number; ruta: string }[] = [];
  let borradasEnLaSeccion = new Set<string>();
  lineas.forEach((linea, i) => {
    if (/^#{1,6} /.test(linea)) borradasEnLaSeccion = new Set();
    const esNota = /^> \*\*[^*]*\d{4}-\d{2}-\d{2}/.test(linea);
    if (esNota && DECLARA_BORRADA.test(linea)) rutasDe(linea).forEach((r) => borradasEnLaSeccion.add(r));
    for (const ruta of rutasDe(linea)) {
      if (hay(ruta) || DEL_BACK.some((b) => ruta.startsWith(b))) continue;
      if (DECLARA_BORRADA.test(linea) || borradasEnLaSeccion.has(ruta)) continue;
      sinRespaldo.push({ linea: i + 1, ruta });
    }
  });
  return sinRespaldo;
}

describe("frontend.md nombra solo archivos que existen o que una nota fechada declara borrados", () => {
  it("cada ruta del documento existe o está declarada borrada", () => {
    expect(archivos.length).toBeGreaterThan(100);
    expect(rutasSinRespaldo(documento, existe)).toEqual([]);
  });

  it("detecta una ruta borrada que ninguna nota declara", () => {
    const texto = "## 1. Pruebas\n\nLa cubre `tests/spec009/api_resumen.test.ts`.\n";
    expect(rutasSinRespaldo(texto, () => false)).toEqual([{ linea: 3, ruta: "tests/spec009/api_resumen.test.ts" }]);
  });

  it("acepta la ruta borrada que una nota fechada de la misma sección declara, y no la de otra sección", () => {
    const nota = "> **Nota del 2026-12-09.** `e2e/humo_resumen.spec.ts` ya no existe.\n";
    const misma = `### 13.3 Pruebas\n\n${nota}\nEl humo está en \`e2e/humo_resumen.spec.ts\`.\n`;
    expect(rutasSinRespaldo(misma, () => false)).toEqual([]);
    const otra = `### 13.3 Pruebas\n\n${nota}\n### 14.2 Pruebas\n\nEl humo está en \`e2e/humo_resumen.spec.ts\`.\n`;
    expect(rutasSinRespaldo(otra, () => false)).toEqual([{ linea: 7, ruta: "e2e/humo_resumen.spec.ts" }]);
  });

  it("una nota sin fecha o que no dice que la ruta se borró no la respalda", () => {
    const sinFecha = "### 1\n\n> **Nota.** `e2e/a.spec.ts` ya no existe.\n\nVer `e2e/a.spec.ts`.\n";
    expect(rutasSinRespaldo(sinFecha, () => false).map((r) => r.linea)).toEqual([5]);
    const sinBorrado = "### 1\n\n> **Nota del 2026-12-09.** Ver `e2e/a.spec.ts`.\n\nVer `e2e/a.spec.ts`.\n";
    expect(rutasSinRespaldo(sinBorrado, () => false).map((r) => r.linea)).toEqual([3, 5]);
  });
});
