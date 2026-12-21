// Escenarios @delegado_a_vitest de US-372 en specs/027-trabajos-de-los-alumnos/aceptacion/numero_de_grupo.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados.
import { cleanup } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP14, archivo, asignar, CODIGOS, codigo, csvDe, datos801, descargar, filasDelCsv, observarGuardado, pdf, pdfDe } from "./comun";

observarGuardado();

const grupo = (n: number[]) => n.map(codigo);

describe("US-372 · El número de grupo", () => {
  it("Los grupos se numeran por su menor código", async () => {
    const a = await abrirP14();
    await asignar(a, [
      { archivo: pdf("grupo_b.pdf"), codigos: grupo([4, 5, 6]) },
      { archivo: pdf("grupo_a.pdf"), codigos: grupo([1, 2, 3]) },
    ]);
    const { entradas } = await descargar(a);
    const nombres = entradas.map((e) => e.nombre);
    expect(nombres).toContain("410/410_G1_Trabajo.pdf");
    expect(nombres).toContain("410/410_G2_Trabajo.pdf");
    const g1 = entradas.find((e) => e.nombre === "410/410_G1_Trabajo.pdf")!;
    expect(new TextDecoder().decode(g1.bytes)).toContain("grupo_a.pdf");
    const { filas, encabezado } = filasDelCsv(csvDe(entradas).texto);
    const columna = encabezado.indexOf("grupo");
    const de = (c: string) => filas.find((f) => f[encabezado.indexOf("codigo")] === c)![columna];
    expect(de(codigo(1))).toBe("G1");
    expect(de(codigo(4))).toBe("G2");
  });

  it("El informe y la bitácora del mismo grupo comparten número", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [
      { archivo: pdf("informe.pdf"), codigos: grupo([1, 2, 3]), pieza: "Informe" },
      { archivo: pdf("bitacora.pdf"), codigos: grupo([1, 2, 3]), pieza: "Bitácora" },
    ]);
    const nombres = (await descargar(a)).entradas.map((e) => e.nombre);
    expect(nombres).toContain("801/801_G1_Informe.pdf");
    expect(nombres).toContain("801/801_G1_Bitacora.pdf");
  });

  it("Un archivo de un solo alumno se nombra por su código y su grupo queda vacío", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("solo.pdf"), codigos: [codigo(9)] }]);
    const { entradas } = await descargar(a);
    expect(entradas.map((e) => e.nombre)).toContain("410/410_99000009_Trabajo.pdf");
    const { filas, encabezado } = filasDelCsv(csvDe(entradas).texto);
    expect(filas.find((f) => f[encabezado.indexOf("codigo")] === codigo(9))![encabezado.indexOf("grupo")]).toBe("");
  });

  it("Dos archivos de la misma pieza y el mismo grupo llevan el sufijo _2", async () => {
    const huella = async (bytes: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>)), (b) => b.toString(16).padStart(2, "0")).join("");
    const esperadas = [await huella(pdfDe("primero")), await huella(pdfDe("segundo"))].sort();
    const resultados: string[][] = [];
    // Los dos órdenes de asignación dan el mismo resultado: el archivo sin sufijo es el de la huella menor.
    for (const orden of [["uno", "dos"], ["dos", "uno"]]) {
      const a = await abrirP14();
      const por = { uno: pdf("uno.pdf", "primero"), dos: pdf("dos.pdf", "segundo") };
      await asignar(a, orden.map((o) => ({ archivo: por[o as "uno" | "dos"], codigos: grupo([1, 2]) })));
      const { entradas } = await descargar(a);
      const nombres = entradas.map((e) => e.nombre);
      expect(nombres).toContain("410/410_G1_Trabajo.pdf");
      expect(nombres).toContain("410/410_G1_Trabajo_2.pdf");
      const primero = await huella(entradas.find((e) => e.nombre === "410/410_G1_Trabajo.pdf")!.bytes);
      const segundo = await huella(entradas.find((e) => e.nombre === "410/410_G1_Trabajo_2.pdf")!.bytes);
      expect(primero < segundo).toBe(true);
      expect([primero, segundo].sort()).toEqual(esperadas);
      resultados.push([primero, segundo]);
      cleanup();
    }
    expect(resultados[1]).toEqual(resultados[0]);
  });

  it("La extensión va en minúsculas", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: archivo("Trabajo.PDF", pdfDe("mayusculas")), codigos: [CODIGOS[0]] }]);
    expect((await descargar(a)).entradas.map((e) => e.nombre)).toContain("410/410_99000001_Trabajo.pdf");
  });
});
