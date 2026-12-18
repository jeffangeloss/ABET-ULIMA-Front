// Escenarios @delegado_a_vitest de US-380 en specs/027-trabajos-de-los-alumnos/aceptacion/rubrica_de_medicion.feature del Back (T899).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados, con los libros .xlsx abiertos como .zip desde el paquete.
import { describe, expect, it } from "vitest";
import {
  abrirP14, asignar, CODIGOS, codigo, csvDe, datos410, datos412, datos801, descargar, evaluadosDe410, filasDelCsv, leerLibro, observarGuardado, pdf, pisDe410,
  type Libro,
} from "./comun";
import type { PiDeTrabajos } from "../../src/servicios/tipos";

observarGuardado();

const g = (n: number[]) => n.map(codigo);
const MEDICION = (n: string, token: string) => `${n}/${n}_${token}_Rubrica_de_medicion.xlsx`;

async function libroDe(entradas: Awaited<ReturnType<typeof descargar>>["entradas"], nombre: string) {
  const e = entradas.find((x) => x.nombre === nombre);
  if (!e) throw new Error(`El paquete no trae ${nombre}: ${entradas.map((x) => x.nombre).join(", ")}`);
  return leerLibro(e.bytes);
}

/** La celda de la tabla de alumnos de la rúbrica: la fila del código y la columna de su encabezado. */
function celda(libro: Libro, cod: string, columna: string): string {
  const tabla = libro.tabla("Código")!;
  return tabla.filas.find((f) => f[0] === cod)![tabla.encabezado.indexOf(columna)];
}

/** La 410 con los PI dados y 99000001 con los niveles dados, y un solo archivo ligado solo a 99000001. */
async function rubricaDe99000001(pi: PiDeTrabajos[], niveles: (number | null)[]) {
  const mundo = datos410({ pi, evaluados: evaluadosDe410().map((e) => (e.codigo === codigo(1) ? { ...e, niveles } : e)) });
  const a = await abrirP14(mundo);
  await asignar(a, [{ archivo: pdf("uno.pdf"), codigos: [codigo(1)] }]);
  const { entradas } = await descargar(a);
  return libroDe(entradas, MEDICION("410", codigo(1)));
}
const conBase = (pi: PiDeTrabajos, estadio: PiDeTrabajos["estadio"], niveles: number[]): PiDeTrabajos => ({
  ...pi,
  estadio,
  descriptores: niveles.map((nivel) => ({ nivel, descriptor: `Descriptor base ${nivel}` })),
});

const tresGrupos = [
  { archivo: pdf("g1.pdf"), codigos: g([1, 2, 3]) },
  { archivo: pdf("g2.pdf"), codigos: g([4, 5, 6]) },
  { archivo: pdf("g3.pdf"), codigos: g([7, 8, 9, 10]) },
];

describe("US-380 · La rúbrica de medición de cada trabajo la arma el sistema", () => {
  it("Cada trabajo de grupo trae su rúbrica con el nivel del export", async () => {
    const a = await abrirP14();
    await asignar(a, tresGrupos);
    const { entradas } = await descargar(a);
    const nombres = entradas.map((e) => e.nombre);
    for (const t of ["G1", "G2", "G3"]) expect(nombres).toContain(MEDICION("410", t));
    const libro = await libroDe(entradas, MEDICION("410", "G2"));
    expect(libro.tabla("Código")!.filas.map((f) => f[0])).toEqual(g([4, 5, 6]));
    expect(["Nivel PI 5.1", "Nivel PI 5.2", "Nivel PI 5.3"].map((c) => celda(libro, codigo(4), c))).toEqual(["2", "3", "4"]);
  });

  it("Un trabajo de un solo alumno lleva su código en el nombre de la rúbrica", async () => {
    const a = await abrirP14(datos801());
    await asignar(a, [{ archivo: pdf("informe.pdf"), codigos: [codigo(1)], pieza: "Informe" }]);
    const { entradas } = await descargar(a);
    expect(entradas.map((e) => e.nombre)).toContain(MEDICION("801", codigo(1)));
    const tabla = (await libroDe(entradas, MEDICION("801", codigo(1)))).tabla("Código")!;
    expect(tabla.filas.map((f) => f[0])).toEqual([codigo(1)]);
  });

  it("Un nivel sin CALIFICADO va vacío en la rúbrica", async () => {
    const a = await abrirP14(datos412());
    await asignar(a, [{ archivo: pdf("g2.pdf"), codigos: g([4, 5, 6]) }]);
    const { entradas } = await descargar(a);
    const libro = await libroDe(entradas, MEDICION("412", "G1"));
    const fila = libro.tabla("Código")!.filas.find((f) => f[0] === codigo(6))!;
    expect(fila).toEqual([codigo(6), "3", "Descriptor inventado del nivel 3", "2", "", "", ""]);
    expect(celda(libro, codigo(6), "Nivel PI 5.3")).toBe("");
    expect(celda(libro, codigo(6), "Descriptor PI 5.3")).toBe("");
    expect(libro.texto).not.toMatch(/null|undefined/);
  });

  it("La rúbrica de medición trae su cabecera y su tabla, sin nombres ni tipo", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("Alumno_Inventado_Uno_nota_18.pdf", "contenido neutro"), codigos: [codigo(1)] }]);
    const { entradas } = await descargar(a);
    const libro = await libroDe(entradas, MEDICION("410", codigo(1)));
    expect(libro.nombreDeHoja).toBe("Rúbrica de medición");
    expect(libro.filas.slice(0, 3).map((f) => f.slice(0, 2))).toEqual([["Asignatura", "450002 Asignatura Inventada"], ["Semestre", "2026-2"], ["Sección", "410"]]);
    const pis = libro.tabla("SO")!;
    expect(pis.encabezado).toEqual(["SO", "PI", "Descripción del PI", "Estadío", "Instrumento", "Descripción del instrumento"]);
    expect(pis.filas.map((f) => f[1])).toEqual(["5.1", "5.2", "5.3"]);
    expect(pis.filas.map((f) => f[3])).toEqual(["Refuerzo", "Refuerzo", "Refuerzo"]);
    expect(libro.tabla("Código")!.encabezado).toEqual(["Código", "Nivel PI 5.1", "Descriptor PI 5.1", "Nivel PI 5.2", "Descriptor PI 5.2", "Nivel PI 5.3", "Descriptor PI 5.3"]);
    expect(libro.texto).not.toContain("Tipo");
    expect(libro.texto).not.toContain("Alumno_Inventado_Uno");
    expect(libro.texto).not.toContain("nota_18");
  });

  // El esperado de cada fila se escribe a mano, sin la función de equivalencia del código.
  it.each([
    ["INICIAL", 1, "Descriptor base -1"],
    ["INICIAL", 2, "Descriptor base 1"],
    ["INICIAL", 4, "Descriptor base 3"],
    ["REFUERZO", 3, "Descriptor base 3"],
    ["LOGRADO", 1, "Descriptor base 2"],
    ["LOGRADO", 4, "Descriptor base 5"],
  ] as const)("Cada nivel va con el descriptor de su estadío (%s, nivel %i)", async (estadio, nivel, descriptor) => {
    const pi = pisDe410();
    pi[0] = conBase(pi[0], estadio, [-1, 1, 2, 3, 4, 5]);
    const libro = await rubricaDe99000001(pi, [nivel, 3, 3]);
    expect(celda(libro, codigo(1), "Nivel PI 5.1")).toBe(String(nivel));
    expect(celda(libro, codigo(1), "Descriptor PI 5.1")).toBe(descriptor);
    expect(libro.tabla("SO")!.filas[0][3]).toBe({ INICIAL: "Inicial", REFUERZO: "Refuerzo", LOGRADO: "Logrado" }[estadio]);
  });

  it("Un PI sin estadío o sin descriptor de ese nivel deja vacío el descriptor", async () => {
    const pi = pisDe410();
    pi[1] = conBase(pi[1], null, [1, 2, 3, 4, 5]);
    pi[2] = { ...pi[2], estadio: "REFUERZO", descriptores: [] };
    const libro = await rubricaDe99000001(pi, [4, 3, 3]);
    expect(celda(libro, codigo(1), "Nivel PI 5.2")).toBe("3");
    expect(celda(libro, codigo(1), "Nivel PI 5.3")).toBe("3");
    expect(celda(libro, codigo(1), "Descriptor PI 5.2")).toBe("");
    expect(celda(libro, codigo(1), "Descriptor PI 5.3")).toBe("");
    expect(libro.tabla("SO")!.filas[1][3]).toBe("");
    expect(libro.texto).not.toMatch(/null|undefined/);
  });

  it("Un nivel cuyo nivel base no tiene descriptor deja vacía la celda, sin «null» ni «undefined»", async () => {
    const pi = pisDe410();
    pi[0] = conBase(pi[0], "INICIAL", [1, 2, 3]); // INICIAL con nivel 1 pide el nivel base -1, que no existe aquí.
    const libro = await rubricaDe99000001(pi, [1, 3, 3]);
    expect(celda(libro, codigo(1), "Descriptor PI 5.1")).toBe("");
    expect(libro.texto).not.toMatch(/null|undefined/);
  });

  it("El paquete trae una sola rúbrica general con los descriptores aparte", async () => {
    const a = await abrirP14();
    await asignar(a, tresGrupos);
    const { entradas } = await descargar(a);
    expect(entradas.filter((e) => e.nombre.endsWith("_Rubrica_general.xlsx")).map((e) => e.nombre)).toEqual(["410/410_Rubrica_general.xlsx"]);
    const libro = await libroDe(entradas, "410/410_Rubrica_general.xlsx");
    expect(libro.nombreDeHoja).toBe("Rúbrica general");
    expect(libro.filas[0]).toEqual(["SO", "PI", "Descripción del PI", "Estadío", "Nivel", "Descriptor"]);
    const filas = libro.filas.slice(1);
    expect(filas.filter((f) => f[1] === "5.1").map((f) => [f[3], f[4], f[5]])).toEqual(
      [1, 2, 3, 4].map((n) => ["Refuerzo", String(n), `Descriptor inventado del nivel ${n}`]),
    );
    expect(filas.filter((f) => f[1] === "5.2")).toEqual([["5", "5.2", "Texto inventado del PI 5.2", "Refuerzo", "", "Sin rúbrica en el sistema"]]);
    expect(filas.filter((f) => f[1] === "5.3").map((f) => [f[4], f[5]])).toEqual([["", "Sin rúbrica en el sistema"]]);
  });

  // El esperado de cada fila se escribe a mano, sin la función de equivalencia del código.
  it.each([
    ["INICIAL", "Inicial", ["Descriptor base -1", "Descriptor base 1", "Descriptor base 2", "Descriptor base 3"]],
    ["REFUERZO", "Refuerzo", ["Descriptor base 1", "Descriptor base 2", "Descriptor base 3", "Descriptor base 4"]],
    ["LOGRADO", "Logrado", ["Descriptor base 2", "Descriptor base 3", "Descriptor base 4", "Descriptor base 5"]],
  ] as const)("La rúbrica general trae los cuatro niveles del estadío de cada PI (%s)", async (estadio, texto, descriptores) => {
    const pi = pisDe410();
    pi[0] = conBase(pi[0], estadio, [-1, 1, 2, 3, 4, 5]);
    const a = await abrirP14(datos410({ pi }));
    await asignar(a, tresGrupos);
    const { entradas } = await descargar(a);
    const filas = (await libroDe(entradas, "410/410_Rubrica_general.xlsx")).filas.slice(1).filter((f) => f[1] === "5.1");
    expect(filas.map((f) => [f[4], f[5]])).toEqual([["1", descriptores[0]], ["2", descriptores[1]], ["3", descriptores[2]], ["4", descriptores[3]]]);
    expect(filas.map((f) => f[3])).toEqual([texto, texto, texto, texto]);
  });

  it("Un PI sin estadío trae en la rúbrica general los niveles de la Base", async () => {
    const pi = pisDe410();
    pi[1] = conBase(pi[1], null, [-1, 1, 2, 3, 4, 5]);
    const a = await abrirP14(datos410({ pi }));
    await asignar(a, tresGrupos);
    const { entradas } = await descargar(a);
    const libro = await libroDe(entradas, "410/410_Rubrica_general.xlsx");
    const filas = libro.filas.slice(1).filter((f) => f[1] === "5.2");
    expect(filas.map((f) => [f[4], f[5]])).toEqual([
      ["-1", "Descriptor base -1"], ["1", "Descriptor base 1"], ["2", "Descriptor base 2"], ["3", "Descriptor base 3"], ["4", "Descriptor base 4"], ["5", "Descriptor base 5"],
    ]);
    expect(filas.map((f) => f[3])).toEqual(["", "", "", "", "", ""]);
    expect(libro.texto).not.toMatch(/null|undefined/);
  });

  it("Un PI sin estadío con descriptores solo en algunos niveles trae las seis filas de la Base", async () => {
    const pi = pisDe410();
    pi[1] = conBase(pi[1], null, [1, 3]);
    const a = await abrirP14(datos410({ pi }));
    await asignar(a, tresGrupos);
    const { entradas } = await descargar(a);
    const filas = (await libroDe(entradas, "410/410_Rubrica_general.xlsx")).filas.slice(1).filter((f) => f[1] === "5.2");
    expect(filas.map((f) => [f[4], f[5]])).toEqual([
      ["-1", ""], ["1", "Descriptor base 1"], ["2", ""], ["3", "Descriptor base 3"], ["4", ""], ["5", ""],
    ]);
  });

  it("Un curso sin rúbrica general lo dice en todos sus PI", async () => {
    const a = await abrirP14(datos801({ pi: pisDe410().map((p) => ({ ...p, descriptores: [] })) }));
    await asignar(a, [{ archivo: pdf("informe.pdf"), codigos: [codigo(1)], pieza: "Informe" }]);
    const { entradas } = await descargar(a);
    const filas = (await libroDe(entradas, "801/801_Rubrica_general.xlsx")).filas.slice(1);
    expect(filas.map((f) => [f[1], f[4], f[5]])).toEqual([["5.1", "", "Sin rúbrica en el sistema"], ["5.2", "", "Sin rúbrica en el sistema"], ["5.3", "", "Sin rúbrica en el sistema"]]);
  });

  it("Un dato del plan que falta deja su celda vacía", async () => {
    const a = await abrirP14(datos410());
    await asignar(a, [{ archivo: pdf("g1.pdf"), codigos: g([1, 2, 3]) }]);
    const { entradas } = await descargar(a);
    const libro = await libroDe(entradas, MEDICION("410", "G1"));
    const pi53 = libro.tabla("SO")!.filas.find((f) => f[1] === "5.3")!;
    expect(pi53[5]).toBe("");
    expect(pi53[4]).toBe("Proyecto");
    expect(libro.texto).not.toMatch(/null|undefined/);
    for (const parte of libro.partes.values()) expect(parte).not.toMatch(/null|undefined/);
  });

  it("Cada libro trae las partes y relaciones de un .xlsx y sus códigos como texto", async () => {
    const a = await abrirP14();
    await asignar(a, tresGrupos);
    const { entradas } = await descargar(a);
    const libros = entradas.filter((e) => e.nombre.endsWith(".xlsx"));
    expect(libros).toHaveLength(4);
    for (const e of libros) {
      const libro = await leerLibro(e.bytes);
      const nombres = Array.from(libro.partes.keys());
      for (const parte of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels"]) expect(nombres).toContain(parte);
      expect(nombres.some((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n))).toBe(true);
      // Cada relación apunta a una parte que existe.
      for (const [relacion, carpeta] of [["_rels/.rels", ""], ["xl/_rels/workbook.xml.rels", "xl/"]] as const) {
        for (const r of Array.from(libro.doc(relacion).getElementsByTagName("Relationship"))) {
          expect(nombres, `${e.nombre} ${relacion}`).toContain(`${carpeta}${r.getAttribute("Target")}`);
        }
      }
      // Cada parte tiene su tipo en [Content_Types].xml: por su extensión o por su nombre.
      const tipos = libro.doc("[Content_Types].xml");
      const porExtension = new Set(Array.from(tipos.getElementsByTagName("Default")).map((d) => d.getAttribute("Extension")));
      const porNombre = new Set(Array.from(tipos.getElementsByTagName("Override")).map((d) => d.getAttribute("PartName")));
      for (const n of nombres.filter((x) => x !== "[Content_Types].xml")) {
        expect(porNombre.has(`/${n}`) || porExtension.has(n.split(".").pop()!), `${e.nombre} ${n}`).toBe(true);
      }
      // Cada código es un texto, no un número.
      const codigos = libro.celdasPorFila.flat().filter((c) => /^99\d{6}$/.test(c.valor));
      if (!e.nombre.endsWith("_Rubrica_general.xlsx")) expect(codigos.length).toBeGreaterThan(0);
      expect(codigos.every((c) => c.tipo === "inlineStr")).toBe(true);
    }
  });

  it("Un evaluado sin trabajo no aparece en ninguna rúbrica de medición", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 10) }]);
    const { entradas } = await descargar(a);
    for (const e of entradas.filter((x) => x.nombre.endsWith("_Rubrica_de_medicion.xlsx"))) {
      expect((await leerLibro(e.bytes)).texto).not.toContain(codigo(11));
    }
    const { encabezado, filas } = filasDelCsv(csvDe(entradas).texto);
    expect(filas.find((f) => f[2] === codigo(11))![encabezado.indexOf("rubricas")]).toBe("");
  });
});
