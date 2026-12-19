// Escenarios @delegado_a_vitest de US-375 y de la enmienda de US-380 en specs/027-trabajos-de-los-alumnos/aceptacion/indice_csv.feature
// del Back (T898). Cada «it» lleva el título exacto del escenario. Solo datos inventados.
import { cleanup } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrirP14, asignar, CODIGOS, codigo, csvDe, datos410, datos412, descargar, filasDelCsv, observarGuardado, pdf, plantilla450002,
} from "./comun";

observarGuardado();

const g = (n: number[]) => n.map(codigo);
const HUELLA = /^[0-9a-f]{64}$/;

/** Asigna los 11 evaluados en tres grupos (1 a 3, 4 a 6 y 7 a 11), baja el paquete y devuelve su índice por columna. */
async function indiceDeTresGrupos(datos = datos410()) {
  const a = await abrirP14(datos);
  await asignar(a, [
    { archivo: pdf("g1.pdf"), codigos: CODIGOS.slice(0, 3) },
    { archivo: pdf("g2.pdf"), codigos: CODIGOS.slice(3, 6) },
    { archivo: pdf("g3.pdf"), codigos: CODIGOS.slice(6) },
  ]);
  const { entradas } = await descargar(a);
  const { encabezado, filas } = filasDelCsv(csvDe(entradas).texto);
  const fila = (c: string) => Object.fromEntries(encabezado.map((n, i) => [n, filas.find((f) => f[encabezado.indexOf("codigo")] === c)![i]]));
  return { entradas, encabezado, filas, fila };
}

describe("US-375 · El índice con el nivel del export publicado", () => {
  it("El índice empieza con el BOM de UTF-8", async () => {
    const { entradas } = await indiceDeTresGrupos();
    const { bytes, texto } = csvDe(entradas);
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(texto.split("\r\n").some((l) => l.startsWith("sep="))).toBe(false);
    expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes).startsWith("\uFEFFseccion;carga;codigo;grupo;archivos;")).toBe(true);
  });

  it("Trae una fila por evaluado con sus columnas en orden", async () => {
    const { encabezado, filas } = await indiceDeTresGrupos();
    expect(encabezado).toEqual(["seccion", "carga", "codigo", "grupo", "archivos", "nivel_PI_5.1", "nivel_PI_5.2", "nivel_PI_5.3", "estado", "huellas", "rubricas"]);
    expect(filas).toHaveLength(11);
    expect(filas.map((f) => f[2])).toEqual(CODIGOS);
  });

  it("El nivel de cada alumno es el de la ruta 32 y un nivel sin CALIFICADO va vacío", async () => {
    const mundo = datos410();
    const una = await indiceDeTresGrupos(mundo);
    for (const [i, e] of mundo.evaluados.entries()) {
      expect(una.filas[i].slice(5, 8)).toEqual(e.niveles.map((n) => String(n)));
    }
    expect(una.filas[0].slice(5, 8)).toEqual(["4", "3", "3"]);
    expect(una.fila(codigo(4)).grupo).toBe("G2");
    expect([una.fila(codigo(4))["nivel_PI_5.1"], una.fila(codigo(4))["nivel_PI_5.2"], una.fila(codigo(4))["nivel_PI_5.3"]]).toEqual(["2", "3", "4"]);
    cleanup();
    const otra = await indiceDeTresGrupos(datos412());
    expect(otra.fila(codigo(6))["nivel_PI_5.1"]).toBe("3");
    expect(otra.fila(codigo(6))["nivel_PI_5.2"]).toBe("2");
    expect(otra.fila(codigo(6))["nivel_PI_5.3"]).toBe("");
    expect(otra.fila(codigo(6))["nivel_PI_5.3"]).not.toBe("null");
  });

  it("El evaluado sin archivo va como SIN_TRABAJO", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 10) }]);
    const { entradas } = await descargar(a);
    const { encabezado, filas } = filasDelCsv(csvDe(entradas).texto);
    const de = (f: string[]) => Object.fromEntries(encabezado.map((n, i) => [n, f[i]]));
    const sin = de(filas[10]);
    expect(sin.codigo).toBe(codigo(11));
    expect(sin.estado).toBe("SIN_TRABAJO");
    expect([sin.archivos, sin.huellas, sin.rubricas]).toEqual(["", "", ""]);
    expect(filas.slice(0, 10).map((f) => de(f).estado)).toEqual(Array(10).fill("LIGADO"));
  });

  it("Cada fila lleva la sección y la carga", async () => {
    const { filas } = await indiceDeTresGrupos();
    expect(filas.map((f) => f[0])).toEqual(Array(11).fill("410"));
    expect(filas.map((f) => f[1])).toEqual(Array(11).fill("4101"));
  });

  it("Del código se llega al archivo y al nivel", async () => {
    const { fila } = await indiceDeTresGrupos();
    const f = fila(codigo(4));
    expect(f.grupo).toBe("G2");
    expect(f.archivos).toBe("410/410_G2_Trabajo.pdf");
    expect([f["nivel_PI_5.1"], f["nivel_PI_5.2"], f["nivel_PI_5.3"]]).toEqual(["2", "3", "4"]);
    expect(f.huellas).toMatch(HUELLA);
  });

  it("Después del BOM el índice trae solo caracteres ASCII", async () => {
    const a = await abrirP14(datos410({ plantilla: plantilla450002() }));
    await asignar(a, [{ archivo: pdf("Evaluación_grupal.pdf", "contenido neutro"), codigos: g([1, 2]), pieza: "Bitácora" }]);
    const { entradas } = await descargar(a);
    const { bytes, texto } = csvDe(entradas);
    expect(Array.from(bytes.slice(3)).every((b) => b < 0x80)).toBe(true);
    const fila = filasDelCsv(texto).filas[0];
    expect(fila[4]).toBe("410/410_G1_Bitacora.pdf");
    expect(texto).not.toContain("Evaluación_grupal");
    expect(texto).not.toContain("Bitácora");
  });

  it("Cada fila nombra la rúbrica de medición de su trabajo, sin huella", async () => {
    const a = await abrirP14();
    await asignar(a, [
      { archivo: pdf("g1.pdf"), codigos: g([1, 2, 3]) },
      { archivo: pdf("g2.pdf"), codigos: g([4, 5, 6]) },
      { archivo: pdf("g3.pdf"), codigos: g([7, 8, 9, 10]) },
    ]);
    const { entradas } = await descargar(a);
    const { encabezado, filas } = filasDelCsv(csvDe(entradas).texto);
    const de = (c: string) => Object.fromEntries(encabezado.map((n, i) => [n, filas.find((f) => f[2] === c)![i]]));
    expect(de(codigo(4)).rubricas).toBe("410/410_G2_Rubrica_de_medicion.xlsx");
    expect(de(codigo(11)).rubricas).toBe("");
    // Una sola huella por fila, la del trabajo: ninguna rúbrica entra en «huellas».
    expect(de(codigo(4)).huellas.split(" | ")).toHaveLength(1);
    expect(de(codigo(4)).huellas).toMatch(HUELLA);
    expect(encabezado.at(-1)).toBe("rubricas");
    expect(encabezado.at(-2)).toBe("huellas");
  });
});
