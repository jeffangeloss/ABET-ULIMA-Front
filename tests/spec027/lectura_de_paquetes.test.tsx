// T896 de la spec 027. La lectura de archivos sueltos y de .zip de Blackboard (src/servicios/paquete_trabajos.ts): el CRC, el tamaño y el
// método de cada entrada del .zip de origen llegan intactos, y lo que no se puede leer se rechaza sin cortar a los demás. Solo datos
// inventados y archivos armados en memoria.
import { describe, expect, it, vi } from "vitest";
import {
  completarCodigo, decodificarCp437, etiquetaAbreviada, extensionDe, leerArchivos, leerIndice, MOTIVOS, rutaInvalida, TOPE_POR_OMISION_BYTES,
} from "../../src/servicios/paquete_trabajos";
import { archivo, crc32De, pdf, pdfDe, zipDe, zipManual } from "./comun";

let n = 0;
const leer = (items: { nombre: string; blob: Blob }[], extra: { huellasConocidas?: string[]; tope?: number } = {}) =>
  leerArchivos(items, { siguienteId: () => `t${++n}`, ...extra });
const bytes = (t: string) => new TextEncoder().encode(t);
const sha256 = async (b: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b as Uint8Array<ArrayBuffer>)), (x) => x.toString(16).padStart(2, "0")).join("");

describe("T896 · Lectura de .zip: CRC, tamaño y método de cada entrada", () => {
  const largo = bytes(`%PDF-1.4\n${"texto de relleno inventado\n".repeat(300)}%%EOF\n`);
  const corto = pdfDe("corto");

  it.each([
    ["con DEFLATE", { sinCompresion: false, zip64: false }, 8],
    ["sin compresión", { sinCompresion: true, zip64: false }, 0],
    ["en ZIP64", { sinCompresion: false, zip64: true }, 8],
  ])("cada entrada conserva su CRC, su tamaño y su método (%s)", async (_, opciones, metodo) => {
    const zip = await zipDe([{ nombre: "Entrega/a.pdf", datos: largo }, { nombre: "Entrega/b.pdf", datos: corto }], opciones);
    const { entradas, rechazos } = await leer([{ nombre: "origen.zip", blob: new Blob([zip as Uint8Array<ArrayBuffer>]) }]);
    expect(rechazos).toEqual([]);
    expect(entradas).toHaveLength(2);
    const [a, b] = entradas;
    expect([a.crc32, a.tamano, a.huella]).toEqual([crc32De(largo), largo.length, await sha256(largo)]);
    expect([b.crc32, b.tamano, b.huella]).toEqual([crc32De(corto), corto.length, await sha256(corto)]);
    if (!opciones.sinCompresion) expect(a.metodo).toBe(metodo);
    else expect([a.metodo, b.metodo]).toEqual([0, 0]);
    expect(a.origen).toBe("zip");
    expect(a.entradaZip).not.toBeNull();
  });

  it("un archivo suelto trae su tamaño, su huella y ningún CRC del origen", async () => {
    const { entradas } = await leer([{ nombre: "Suelto.PDF", blob: new Blob([corto as Uint8Array<ArrayBuffer>]) }]);
    expect(entradas).toHaveLength(1);
    expect([entradas[0].origen, entradas[0].extension, entradas[0].tamano, entradas[0].crc32, entradas[0].metodo]).toEqual(["suelto", "pdf", corto.length, null, 0]);
    expect(entradas[0].huella).toBe(await sha256(corto));
  });

  it("una entrada mala no corta a las demás del mismo .zip", async () => {
    const zip = zipManual([
      { nombre: bytes("buena.pdf"), datos: corto },
      { nombre: bytes("cifrada.pdf"), datos: corto, bandera: 1 },
      { nombre: bytes("rara.pdf"), datos: corto, metodo: 12 },
      { nombre: bytes("../fuera.pdf"), datos: corto },
      { nombre: bytes("otra.pdf"), datos: pdfDe("otra") },
    ]);
    const { entradas, rechazos } = await leer([{ nombre: "mezcla.zip", blob: new Blob([zip as Uint8Array<ArrayBuffer>]) }]);
    expect(entradas.map((e) => e.etiqueta)).toEqual(["buena.pdf", "otra.pdf"].map(etiquetaAbreviada));
    expect(rechazos.map((r) => r.motivo)).toEqual([MOTIVOS.CIFRADO, MOTIVOS.METODO, MOTIVOS.RUTA]);
  });

  it("un byte dañado dentro de una entrada falla su CRC y esa entrada se rechaza", async () => {
    const zip = await zipDe([{ nombre: "uno.pdf", datos: corto }, { nombre: "dos.pdf", datos: pdfDe("dos") }], { sinCompresion: true });
    const dañado = new Uint8Array(zip);
    // Sin compresión, los bytes del primer archivo están tal cual en el .zip: se cambia uno de ellos.
    const posicion = Array.from(dañado).findIndex((_, i) => String.fromCharCode(...dañado.slice(i, i + 9)) === "% inventa");
    expect(posicion).toBeGreaterThan(0);
    dañado[posicion + 3] ^= 0xff;
    const { entradas, rechazos } = await leer([{ nombre: "danado.zip", blob: new Blob([dañado]) }]);
    expect(entradas.map((e) => e.etiqueta)).toEqual([etiquetaAbreviada("dos.pdf")]);
    expect(rechazos).toEqual([{ etiqueta: etiquetaAbreviada("uno.pdf"), motivo: MOTIVOS.ILEGIBLE }]);
  });
});

describe("T896 · Lo que no se puede leer y lo que no se repite", () => {
  it("un archivo suelto que falla se rechaza con su motivo y el siguiente se lee", async () => {
    const mala = pdf("mala.pdf");
    Object.defineProperty(mala, "arrayBuffer", { value: () => Promise.reject(new Error("lectura inventada")) });
    const { entradas, rechazos } = await leer([{ nombre: "mala.pdf", blob: mala }, { nombre: "buena.pdf", blob: pdf("buena.pdf") }]);
    expect(rechazos).toEqual([{ etiqueta: etiquetaAbreviada("mala.pdf"), motivo: MOTIVOS.ILEGIBLE }]);
    expect(entradas).toHaveLength(1);
  });

  it("sin crypto.subtle no lee nada y lo dice", async () => {
    vi.stubGlobal("crypto", {});
    const r = await leer([{ nombre: "a.pdf", blob: pdf("a.pdf") }]);
    expect(r).toEqual({ entradas: [], rechazos: [], sinHuellas: true });
  });

  it("el tope se aplica antes de leer los bytes, también dentro de un .zip", async () => {
    const digest = vi.spyOn(crypto.subtle, "digest");
    const grande = pdf("grande.pdf");
    const leida = vi.fn(() => Promise.resolve(new ArrayBuffer(1)));
    Object.defineProperty(grande, "size", { value: TOPE_POR_OMISION_BYTES + 1 });
    Object.defineProperty(grande, "arrayBuffer", { value: leida });
    const justo = pdf("justo.pdf", "justo");
    Object.defineProperty(justo, "size", { value: TOPE_POR_OMISION_BYTES });
    const zip = await zipDe([{ nombre: "uno.pdf", datos: pdfDe("uno") }]);
    const r = await leer([{ nombre: "grande.pdf", blob: grande }, { nombre: "x.zip", blob: new Blob([zip as Uint8Array<ArrayBuffer>]) }], { tope: 10 });
    expect(r.rechazos.map((x) => x.motivo)).toEqual([MOTIVOS.TOPE, MOTIVOS.TOPE]);
    expect(leida).not.toHaveBeenCalled();
    expect(digest).not.toHaveBeenCalled();
    expect(r.entradas).toEqual([]);
  });

  it("el mismo contenido en dos nombres se lista una vez, y el tope de 100 MB es el de la pieza sin tope propio", async () => {
    const r = await leer([{ nombre: "uno.pdf", blob: pdf("uno.pdf", "igual") }, { nombre: "otro_nombre.pdf", blob: pdf("otro_nombre.pdf", "igual") }]);
    expect(r.entradas).toHaveLength(1);
    expect(r.rechazos).toEqual([{ etiqueta: etiquetaAbreviada("otro_nombre.pdf"), motivo: MOTIVOS.REPETIDO }]);
    expect(TOPE_POR_OMISION_BYTES).toBe(100 * 1024 * 1024);
  });

  it("una rúbrica que arma el sistema no se lee, suelta ni dentro de un .zip", async () => {
    const zip = await zipDe([{ nombre: "410/410_G1_Rubrica_de_medicion.xlsx" }, { nombre: "410/410_Rubrica_general.xlsx" }, { nombre: "410/410_G1_Trabajo.pdf", datos: pdfDe("t") }]);
    const r = await leer([{ nombre: "410_G2_Rubrica_de_medicion.xlsx", blob: archivo("x.xlsx", "x") }, { nombre: "p.zip", blob: new Blob([zip as Uint8Array<ArrayBuffer>]) }]);
    expect(r.rechazos.map((x) => x.motivo)).toEqual([MOTIVOS.RUBRICA, MOTIVOS.RUBRICA, MOTIVOS.RUBRICA]);
    expect(r.entradas).toHaveLength(1);
  });
});

describe("Nombres, rutas e índice", () => {
  it("la etiqueta abreviada nunca trae el nombre entero y la extensión sale en minúsculas", () => {
    expect(etiquetaAbreviada("Diseño_final.PDF")).toBe("Diseño….pdf");
    expect(etiquetaAbreviada("a/b/informe_final_largo.docx")).toBe("inform….docx");
    expect(extensionDe("sin_extension")).toBe("bin");
    expect(extensionDe("raro.ex tension")).toBe("bin");
  });

  it("cp437 y rutas", () => {
    expect(decodificarCp437(Uint8Array.from([0x44, 0xa4, 0x81]))).toBe("Dñü");
    for (const mala of ["../a.pdf", "a/../b.pdf", "/raiz/a.pdf", "C:/a.pdf", "a\u0000.pdf", "..\\a.pdf"]) expect(rutaInvalida(mala), mala).toBe(true);
    for (const buena of ["a.pdf", "carpeta/a.pdf", "carpeta/..a.pdf"]) expect(rutaInvalida(buena), buena).toBe(false);
  });

  it("el índice se lee con coma o con punto y coma, con comillas, con BOM y con saltos de Windows o de Unix", () => {
    const filas = ["seccion,carga,codigo,grupo,archivos,estado,huellas", "410,4101,99000001,G1,\"410/a b.pdf | 410/c.pdf\",LIGADO,aa | bb"];
    for (const [separador, salto] of [[",", "\r\n"], [";", "\n"]] as const) {
      const texto = `\uFEFF${filas.map((f) => (separador === ";" ? f.replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g, ";") : f)).join(salto)}${salto}`;
      const [fila] = leerIndice(texto);
      expect(fila.codigo).toBe("99000001");
      expect(fila.archivos).toBe("410/a b.pdf | 410/c.pdf");
      expect(fila.huellas).toBe("aa | bb");
    }
    expect(() => leerIndice("esto,no,es,un,indice\n1,2,3,4,5")).toThrow();
  });

  it("un código de siete cifras se completa con ceros y uno de ocho o de otra forma queda igual", () => {
    // Siete cifras, como las deja Excel: se completa con un cero a la izquierda hasta las ocho.
    expect(completarCodigo("9900012")).toBe(`0${"9900012"}`);
    expect(completarCodigo("99000012")).toBe("99000012");
    expect(completarCodigo("abc")).toBe("abc");
  });
});
