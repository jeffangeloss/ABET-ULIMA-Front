// Escenarios @delegado_a_vitest de US-376 en specs/027-trabajos-de-los-alumnos/aceptacion/paquete_ordenado.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados, con archivos armados en memoria.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrirP14, archivo, asignar, blobs, CODIGOS, codigo, crc32De, csvDe, DESCARGAR, descargar, docx, entradaCruda, filasDelCsv, guardados,
  observarGuardado, pdfDe, zipArchivo, zipDe, elegir, esperarArchivos, marcar, pdf,
} from "./comun";

observarGuardado();

const g = (n: number[]) => n.map(codigo);

describe("US-376 · El paquete ordenado", () => {
  it("El paquete trae un archivo por pieza y trabajo con su nombre fijo y el índice", async () => {
    const a = await abrirP14();
    await asignar(a, [
      { archivo: pdf("g1.pdf"), codigos: g([1, 2, 3]) },
      { archivo: pdf("g2.pdf"), codigos: g([4, 5, 6]) },
      { archivo: docx("g3.docx"), codigos: g([7, 8, 9]) },
    ]);
    const { entradas } = await descargar(a);
    expect(entradas.map((e) => e.nombre).sort()).toEqual(
      [
        "410/410_G1_Trabajo.pdf",
        "410/410_G2_Trabajo.pdf",
        "410/410_G3_Trabajo.docx",
        "410/410_G1_Rubrica_de_medicion.xlsx",
        "410/410_G2_Rubrica_de_medicion.xlsx",
        "410/410_G3_Rubrica_de_medicion.xlsx",
        "410/410_Rubrica_general.xlsx",
        "indice.csv",
      ].sort(),
    );
  });

  it("Un archivo que vino de un zip conserva su método y su CRC", async () => {
    // Un texto repetido se comprime de verdad, así que el método del origen es DEFLATE.
    const contenido = new TextEncoder().encode(`%PDF-1.4\n${"linea inventada de un trabajo\n".repeat(200)}%%EOF\n`);
    const origen = await zipDe([{ nombre: "Entregas/trabajo.pdf", datos: contenido }]);
    const antes = await entradaCruda(origen, "Entregas/trabajo.pdf");
    expect(antes.metodo).toBe(8);
    const a = await abrirP14();
    await elegir(a, [zipArchivo("blackboard.zip", origen)]);
    await esperarArchivos(1);
    await marcar(a, 0, CODIGOS);
    const { blob } = await descargar(a);
    const despues = await entradaCruda(blob, "410/410_G1_Trabajo.pdf");
    expect(despues.metodo).toBe(8);
    expect(despues.crc).toBe(antes.crc);
    expect(despues.crc).toBe(crc32De(contenido));
    expect(Array.from(despues.comprimido)).toEqual(Array.from(antes.comprimido));
  });

  it("Un archivo suelto va sin comprimir", async () => {
    const bytes = pdfDe("suelto");
    const a = await abrirP14();
    await asignar(a, [{ archivo: archivo("suelto.pdf", bytes), codigos: [CODIGOS[0]] }]);
    const { blob } = await descargar(a);
    const e = await entradaCruda(blob, "410/410_99000001_Trabajo.pdf");
    expect(e.metodo).toBe(0);
    expect(e.crc).toBe(crc32De(bytes));
  });

  it("Ningún nombre lleva el nombre original, una persona ni una nota", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("Alumno_Inventado_Uno_nota_18.pdf", "contenido neutro"), codigos: [CODIGOS[0]] }]);
    const { entradas } = await descargar(a);
    for (const e of entradas) {
      expect(e.nombre).not.toContain("Alumno_Inventado_Uno");
      expect(e.nombre).not.toContain("nota_18");
    }
    const csv = csvDe(entradas).texto;
    expect(csv).not.toContain("Alumno_Inventado_Uno");
    expect(csv).not.toContain("nota_18");
  });

  it("El paquete se arma sin ninguna petición", async () => {
    const a = await abrirP14();
    await asignar(a, [
      { archivo: pdf("g1.pdf"), codigos: g([1, 2, 3]) },
      { archivo: pdf("g2.pdf"), codigos: g([4, 5, 6]) },
      { archivo: pdf("g3.pdf"), codigos: g([7, 8, 9]) },
    ]);
    const antes = a.llamadas.length;
    await descargar(a);
    expect(a.llamadas.length).toBe(antes);
    expect(a.llamadas.map((l) => l.ruta)).toEqual(["/api/secciones/410/trabajos"]);
    expect(blobs).toHaveLength(1);
    expect(blobs[0]).toBeInstanceOf(Blob);
    expect(guardados[0].href).toBe("blob:inventado");
    expect(guardados[0].nombre).toBe("Trabajos_450002_410_2026-2.zip");
  });

  it("El evaluado sin trabajo no impide descargar", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 10) }]);
    expect(screen.getByRole("button", { name: DESCARGAR })).toBeEnabled();
    const { entradas } = await descargar(a);
    const { filas, encabezado } = filasDelCsv(csvDe(entradas).texto);
    expect(filas).toHaveLength(11);
    const estado = encabezado.indexOf("estado");
    expect(filas.filter((f) => f[estado] === "SIN_TRABAJO")).toHaveLength(1);
    expect(filas.find((f) => f[estado] === "SIN_TRABAJO")![encabezado.indexOf("codigo")]).toBe(codigo(11));
  });
});
