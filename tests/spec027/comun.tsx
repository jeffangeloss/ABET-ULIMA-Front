// Ayudas de las pruebas de la spec 027 (P14 «Trabajos de los alumnos»). Solo datos inventados: los códigos de 99000001 a 99000013, el
// periodo 2026-2, la sección 410 del curso 450002 de Ambiental y la 801 del curso inventado 999201 de Industrial, como en los .feature.
// Los archivos se arman en memoria, y ninguno sale de la prueba.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BlobReader, BlobWriter, Uint8ArrayReader, ZipReader, ZipWriter } from "@zip.js/zip.js";
import { afterEach, beforeEach, vi } from "vitest";
import { TrabajosDeLosAlumnos } from "../../src/pantallas/TrabajosDeLosAlumnos";
import type { EvaluadoDeTrabajos, PiDeTrabajos, PiezaDePlantilla, TrabajosDeSeccion } from "../../src/servicios/tipos";
import { quitarGuardado, simularGuardado, type Guardado } from "../ayudas";
import { respuestaJson, simularRutas, tardia, type Manejador } from "../spec022/comun";

export { respuestaJson, simularRutas, tardia };
export type { Manejador };

export const TITULO = "Trabajos de los alumnos";
export const DESCARGAR = "Descargar los trabajos ordenados";
export const GUARDAR = "Guardar el avance";
export const RECUPERAR = "Recuperar con el índice";
export const MSG_AVISO_SALIDA = "Lo asignado vive solo en esta pestaña. Si sale sin descargar los trabajos ordenados, se pierde.";

// --- El mundo de la ruta 32 ------------------------------------------------------------------------------------------------------

export const codigo = (n: number) => String(99000000 + n);
export const CODIGOS = Array.from({ length: 11 }, (_, i) => codigo(i + 1));

const NIVELES_POR_CODIGO: Record<string, (number | null)[]> = {
  [codigo(1)]: [4, 3, 3],
  [codigo(4)]: [2, 3, 4],
  [codigo(6)]: [3, 2, 3],
};

/** Los 11 evaluados de la 410, de 99000001 a 99000011, con los niveles de sus tres PI. */
export const evaluadosDe410 = (): EvaluadoDeTrabajos[] => CODIGOS.map((c) => ({ codigo: c, niveles: NIVELES_POR_CODIGO[c] ?? [3, 3, 3] }));

const pieza = (orden: number, nombre: string, rotulo: string, extra: Partial<PiezaDePlantilla> = {}): PiezaDePlantilla => ({
  orden,
  pieza: nombre,
  rotulo,
  tipos: ["pdf", "doc", "docx"],
  obligatoria: true,
  modo: "LIBRE",
  tope_bytes: null,
  ...extra,
});

/** La plantilla general: una sola pieza obligatoria, «Trabajo». */
export const plantillaGeneral = () => ({ plantilla_id: 1, version: 1, piezas: [pieza(1, "Trabajo", "Trabajo")] });
/** La plantilla de prueba de 450002: «Trabajo» obligatoria y «Bitácora» no obligatoria. */
export const plantilla450002 = () => ({
  plantilla_id: 2,
  version: 1,
  piezas: [pieza(1, "Trabajo", "Trabajo"), pieza(2, "Bitacora", "Bitácora", { obligatoria: false })],
});
/** La plantilla del curso inventado 999201: «Informe» por ALUMNO (pdf y docx) y «Bitácora» por GRUPO. */
export const plantilla999201 = () => ({
  plantilla_id: 3,
  version: 1,
  piezas: [
    pieza(1, "Informe", "Informe", { tipos: ["pdf", "docx"], modo: "ALUMNO" }),
    pieza(2, "Bitacora", "Bitácora", { tipos: ["pdf", "docx"], modo: "GRUPO", obligatoria: false }),
  ],
});

/** Los tres PI del SO 5 de la 410: el 5.1 con descriptores de los niveles 1 a 4 y el 5.3 sin descripción del instrumento. */
export const pisDe410 = (): PiDeTrabajos[] => [
  {
    so: 5,
    pi: "5.1",
    descripcion: "Texto inventado del PI 5.1",
    instrumento: "Proyecto",
    descripcion_instrumento: "Texto inventado del instrumento",
    estadio: "REFUERZO",
    descriptores: [1, 2, 3, 4].map((nivel) => ({ nivel, descriptor: `Descriptor inventado del nivel ${nivel}` })),
  },
  { so: 5, pi: "5.2", descripcion: "Texto inventado del PI 5.2", instrumento: "Proyecto", descripcion_instrumento: "Texto inventado del instrumento", estadio: "REFUERZO", descriptores: [] },
  { so: 5, pi: "5.3", descripcion: "Texto inventado del PI 5.3", instrumento: "Proyecto", descripcion_instrumento: null, estadio: "REFUERZO", descriptores: [] },
];

export function datos410(cambios: Partial<TrabajosDeSeccion> = {}): TrabajosDeSeccion {
  return {
    seccion_id: 410,
    periodo: "2026-2",
    asignatura: { codigo: "450002", nombre: "Asignatura Inventada" },
    numero: "410",
    carga_id: 4101,
    pi: pisDe410(),
    evaluados: evaluadosDe410(),
    plantilla: plantillaGeneral(),
    revision: null,
    ...cambios,
  };
}

/** La 412, anterior a la regla 3: 99000006 trae el nivel del PI 5.3 en null. */
export const datos412 = () =>
  datos410({
    seccion_id: 412,
    numero: "412",
    carga_id: 4121,
    evaluados: evaluadosDe410().map((e) => (e.codigo === codigo(6) ? { ...e, niveles: [3, 2, null] } : e)),
  });

/** La 801 del curso inventado 999201 de Industrial, con los códigos 99000001 a 99000004 evaluados. */
export const datos801 = (cambios: Partial<TrabajosDeSeccion> = {}) =>
  datos410({
    seccion_id: 801,
    numero: "801",
    carga_id: 8011,
    asignatura: { codigo: "999201", nombre: "Curso Inventado de Industrial" },
    evaluados: [1, 2, 3, 4].map((n) => ({ codigo: codigo(n), niveles: [3, 3, 3] })),
    plantilla: plantilla999201(),
    ...cambios,
  });

// --- Archivos armados en memoria --------------------------------------------------------------------------------------------------

const codificar = (t: string) => new TextEncoder().encode(t);

/** Bytes de un PDF inventado: lo que cambia entre dos archivos es su texto, así que su huella es distinta. */
export const pdfDe = (texto: string): Uint8Array => codificar(`%PDF-1.4\n% inventado ${texto}\n%%EOF\n`);

export function archivo(nombre: string, contenido: Uint8Array | string, tipo = "application/octet-stream"): File {
  return new File([typeof contenido === "string" ? codificar(contenido) : (contenido as Uint8Array<ArrayBuffer>)], nombre, { type: tipo });
}
export const pdf = (nombre: string, texto = nombre) => archivo(nombre, pdfDe(texto), "application/pdf");
export const docx = (nombre: string, texto = nombre) => archivo(nombre, codificar(`PK inventado docx ${texto}`));

export interface EntradaDeZip {
  nombre: string;
  datos?: Uint8Array;
  /** Una carpeta no lleva datos. */
  carpeta?: boolean;
}

/** Un .zip armado con zip.js, con DEFLATE salvo que se diga otra cosa. */
export async function zipDe(entradas: EntradaDeZip[], opciones: { zip64?: boolean; sinCompresion?: boolean } = {}): Promise<Uint8Array> {
  const escritor = new ZipWriter(new BlobWriter("application/zip"), { zip64: opciones.zip64, level: opciones.sinCompresion ? 0 : 6 });
  for (const e of entradas) {
    await escritor.add(e.carpeta ? `${e.nombre}/` : e.nombre, e.carpeta ? undefined : new Uint8ArrayReader(e.datos ?? codificar(e.nombre)));
  }
  return new Uint8Array(await (await escritor.close()).arrayBuffer());
}

export const crc32De = (bytes: Uint8Array): number => {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
};

/** Un .zip escrito a mano, sin compresión, para lo que zip.js no escribe: un nombre en cp437, un método desconocido o una entrada cifrada. */
export function zipManual(entradas: { nombre: Uint8Array; datos: Uint8Array; bandera?: number; metodo?: number }[]): Uint8Array {
  const partes: number[][] = [];
  const central: number[][] = [];
  let posicion = 0;
  const u16 = (n: number) => [n & 255, (n >> 8) & 255];
  const u32 = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  for (const e of entradas) {
    const bandera = e.bandera ?? 0;
    const metodo = e.metodo ?? 0;
    const crc = crc32De(e.datos);
    const comun = [...u16(20), ...u16(bandera), ...u16(metodo), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(e.datos.length), ...u32(e.datos.length), ...u16(e.nombre.length), ...u16(0)];
    const local = [0x50, 0x4b, 3, 4, ...comun, ...e.nombre, ...e.datos];
    central.push([0x50, 0x4b, 1, 2, ...u16(20), ...comun, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(posicion), ...e.nombre]);
    partes.push(local);
    posicion += local.length;
  }
  const tamanoCentral = central.reduce((s, c) => s + c.length, 0);
  const fin = [0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(entradas.length), ...u16(entradas.length), ...u32(tamanoCentral), ...u32(posicion), ...u16(0)];
  return Uint8Array.from([...partes.flat(), ...central.flat(), ...fin]);
}

export const zipArchivo = (nombre: string, bytes: Uint8Array) => archivo(nombre, bytes, "application/zip");

/** Lo que trae un .zip de verdad: el nombre, el método, el CRC y el tamaño de cada entrada, leídos con zip.js. */
export async function leerPaquete(blob: Blob) {
  const lector = new ZipReader(new BlobReader(blob));
  const entradas = await lector.getEntries();
  return Promise.all(
    entradas.map(async (e) => ({
      nombre: e.filename,
      metodo: e.compressionMethod,
      crc: e.signature,
      tamano: e.uncompressedSize,
      bytes: e.directory ? new Uint8Array() : await e.getData!(new (await import("@zip.js/zip.js")).Uint8ArrayWriter()),
    })),
  );
}

export const textoDe = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

// --- La pantalla -----------------------------------------------------------------------------------------------------------------

export const guardados: Guardado[] = [];
/** Los Blob que el navegador simulado recibió de URL.createObjectURL, en orden. */
export const blobs: Blob[] = [];

/** Se instala en cada prueba del archivo: el guardado simulado y el registro de los Blob. */
export function observarGuardado() {
  beforeEach(() => {
    guardados.length = 0;
    blobs.length = 0;
    simularGuardado(guardados);
    URL.createObjectURL = vi.fn((b: Blob | MediaSource) => {
      blobs.push(b as Blob);
      return "blob:inventado";
    });
  });
  afterEach(() => {
    quitarGuardado();
  });
}

export interface Abierta {
  llamadas: ReturnType<typeof simularRutas>["llamadas"];
  de: ReturnType<typeof simularRutas>["de"];
  alIrASecciones: ReturnType<typeof vi.fn>;
  usuario: ReturnType<typeof userEvent.setup>;
}

/** Monta P14 de la sección dada con la ruta 32 simulada y las demás rutas de la prueba. Espera a que traiga sus evaluados. */
export async function abrirP14(
  datos: TrabajosDeSeccion | Response | Manejador = datos410(),
  rutas: Record<string, Manejador | Response> = {},
  opciones: { esperar?: boolean } = {},
): Promise<Abierta> {
  const id = datos instanceof Response || typeof datos === "function" ? 410 : datos.seccion_id;
  const r32: Manejador | Response = datos instanceof Response || typeof datos === "function" ? datos : respuestaJson(200, datos);
  const api = simularRutas({ [`GET /api/secciones/${id}/trabajos`]: r32, ...rutas });
  const alIrASecciones = vi.fn();
  render(<TrabajosDeLosAlumnos seccionId={id} alIrASecciones={alIrASecciones} />);
  if (opciones.esperar !== false && !(datos instanceof Response)) {
    await screen.findByText(/sección .*, 2026-2\./);
  }
  return { llamadas: api.llamadas, de: api.de, alIrASecciones, usuario: userEvent.setup() };
}

export const entradaDeArchivos = () => screen.getByLabelText("Elegir archivos") as HTMLInputElement;
export const entradaDelIndice = () => screen.getByLabelText("Recuperar con el índice") as HTMLInputElement;

/** Elige archivos en la zona, como el diálogo del navegador. La lectura termina cuando la región de estado vuelve a estar vacía. */
export async function elegir(a: Abierta, archivos: File[]) {
  await a.usuario.upload(entradaDeArchivos(), archivos);
  await waitFor(() => expect(document.querySelector("[role='status']:not([data-componente]):not(.sr-only)")?.textContent ?? "").toBe(""));
}

/** Las tarjetas de archivo de la lista, en su orden. */
export const tarjetas = () => Array.from(document.querySelectorAll<HTMLElement>("li")).filter((li) => li.querySelector("h3"));

/** Espera a que haya `n` archivos en la lista. */
export const esperarArchivos = (n: number) => waitFor(() => expect(tarjetas()).toHaveLength(n));

export const tarjetaDe = (indice: number) => within(tarjetas()[indice]);

/** La casilla de un código en la tarjeta `indice`. */
export const casilla = (indice: number, c: string) => tarjetaDe(indice).getByRole("checkbox", { name: new RegExp(`^${c}, archivo`) }) as HTMLInputElement;

/** Marca los códigos en la tarjeta `indice`. */
export async function marcar(a: Abierta, indice: number, codigos: string[]) {
  for (const c of codigos) await a.usuario.click(casilla(indice, c));
}

export const cuenta = () => document.querySelector<HTMLElement>("[data-componente='como-va']")!;
export const textoDeCuenta = () => cuenta().textContent ?? "";

/** Elige una pieza por su rótulo en la tarjeta `indice`. */
export async function elegirPieza(a: Abierta, indice: number, rotulo: string) {
  await a.usuario.selectOptions(tarjetaDe(indice).getByRole("combobox"), rotulo);
}

/** Pulsa «Descargar los trabajos ordenados» y devuelve las entradas del .zip que recibió el navegador. */
export async function descargar(a: Abierta) {
  const antes = blobs.length;
  await a.usuario.click(screen.getByRole("button", { name: DESCARGAR }));
  await waitFor(() => expect(blobs.length).toBe(antes + 1));
  return { blob: blobs[blobs.length - 1], entradas: await leerPaquete(blobs[blobs.length - 1]) };
}

export const csvDe = (entradas: Awaited<ReturnType<typeof leerPaquete>>) => {
  const e = entradas.find((x) => x.nombre === "indice.csv")!;
  return { bytes: e.bytes, texto: textoDe(e.bytes).replace(/^﻿/, "") };
};

/** Las filas del índice como arreglo de columnas, con su encabezado aparte. */
export function filasDelCsv(texto: string): { encabezado: string[]; filas: string[][] } {
  const lineas = texto.split("\r\n").filter((l) => l !== "");
  const [encabezado, ...resto] = lineas.map((l) => l.split(";"));
  return { encabezado, filas: resto };
}

/** Elige archivos y los marca: cada elemento es el archivo y los códigos que lleva. Devuelve la abierta. */
export async function asignar(a: Abierta, items: { archivo: File; codigos: string[]; pieza?: string }[]) {
  await a.usuario.upload(entradaDeArchivos(), items.map((i) => i.archivo));
  await esperarArchivos(items.length);
  for (const [i, item] of items.entries()) {
    if (item.pieza) await elegirPieza(a, i, item.pieza);
    await marcar(a, i, item.codigos);
  }
}

/** El método, el CRC y los bytes comprimidos tal como están en el .zip, sin inflar, de la entrada `nombre`. */
export async function entradaCruda(origen: Blob | Uint8Array, nombre: string) {
  const { Uint8ArrayWriter } = await import("@zip.js/zip.js");
  const blob = origen instanceof Blob ? origen : new Blob([origen as Uint8Array<ArrayBuffer>]);
  const entradas = await new ZipReader(new BlobReader(blob)).getEntries();
  const e = entradas.find((x) => x.filename === nombre);
  if (!e || e.directory) throw new Error(`Sin la entrada ${nombre}`);
  return { metodo: e.compressionMethod, crc: e.signature, comprimido: await e.getData!(new Uint8ArrayWriter(), { passThrough: true }) };
}

// --- Los libros .xlsx del paquete ------------------------------------------------------------------------------------------------

export interface CeldaLeida {
  ref: string;
  /** «inlineStr» para un texto en línea y «n» para un número. */
  tipo: string;
  valor: string;
}

const indiceDeColumna = (ref: string) => ref.replace(/\d+/g, "").split("").reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/** Abre un .xlsx como .zip: sus partes con su texto, el nombre de su hoja y las filas de su primera hoja, con la celda vacía como «». */
export async function leerLibro(bytes: Uint8Array) {
  const { TextWriter } = await import("@zip.js/zip.js");
  const lector = new ZipReader(new BlobReader(new Blob([bytes as Uint8Array<ArrayBuffer>])));
  const partes = new Map<string, string>();
  for (const e of await lector.getEntries()) if (!e.directory) partes.set(e.filename, await e.getData!(new TextWriter()));
  const doc = (nombre: string) => new DOMParser().parseFromString(partes.get(nombre) ?? "<vacio/>", "application/xml");
  const hoja = Array.from(partes.keys()).find((n) => n.startsWith("xl/worksheets/"));
  const celdasPorFila: CeldaLeida[][] = hoja
    ? Array.from(doc(hoja).getElementsByTagName("row")).map((fila) =>
        Array.from(fila.getElementsByTagName("c")).map((c) => ({
          ref: c.getAttribute("r")!,
          tipo: c.getAttribute("t") === "inlineStr" ? "inlineStr" : "n",
          valor: (c.getElementsByTagName("t")[0] ?? c.getElementsByTagName("v")[0])?.textContent ?? "",
        })),
      )
    : [];
  const ancho = Math.max(0, ...celdasPorFila.flat().map((c) => indiceDeColumna(c.ref) + 1));
  const filas = celdasPorFila.map((celdas) => {
    const fila: string[] = Array(ancho).fill("");
    for (const c of celdas) fila[indiceDeColumna(c.ref)] = c.valor;
    return fila;
  });
  return {
    partes,
    nombreDeHoja: doc("xl/workbook.xml").getElementsByTagName("sheet")[0]?.getAttribute("name") ?? null,
    celdasPorFila,
    filas,
    /** Todo el texto de las celdas, para buscar lo que no debe estar. */
    texto: filas.flat().join("\n"),
    /** Las filas que siguen al encabezado cuya primera celda es `primera`, hasta la primera fila vacía. */
    tabla: (primera: string) => {
      const i = filas.findIndex((f) => f[0] === primera);
      if (i < 0) return null;
      const fin = filas.findIndex((f, j) => j > i && f.every((v) => v === ""));
      const encabezado = filas[i].filter((_: string, k: number) => k <= filas[i].map((v) => v !== "").lastIndexOf(true));
      return { encabezado, filas: filas.slice(i + 1, fin < 0 ? undefined : fin).map((f) => f.slice(0, encabezado.length)) };
    },
    doc,
  };
}

export type Libro = Awaited<ReturnType<typeof leerLibro>>;

export const errorJsonDe = (status: number, detail: string) => respuestaJson(status, { detail });
