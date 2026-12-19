// Spec 027, AD-461 a AD-464. El «paquete ordenado» de P14, portado de la prueba técnica `prueba_paquete_027/paquete.js`: lee los archivos
// sueltos y los .zip de Blackboard en el navegador, calcula la huella SHA-256 de cada uno, arma los nombres fijos, el índice y el .zip
// que se descarga, y recupera la asignación con un índice anterior. Todo ocurre en la memoria de la pestaña: nada de este módulo llama
// a fetch ni guarda en el navegador, y los bytes de un archivo nunca salen de la computadora.
//
// `@zip.js/zip.js` se carga con import() solo cuando hace falta (AD-461), así que el paquete de entrada de la aplicación no la trae.
import type { FileEntry } from "@zip.js/zip.js";
import { claveDeCodigos, numerarGrupos, type Asignacion } from "./cuentas_trabajos";
import { armarLibro, esRubricaDelSistema, filasDeMedicion, filasGenerales, HOJA_GENERAL, HOJA_MEDICION, SUFIJO_GENERAL, SUFIJO_MEDICION } from "./rubricas_trabajos";
import type { EvaluadoDeTrabajos, PiDeTrabajos, PiezaDePlantilla } from "./tipos";

type ZipJs = typeof import("@zip.js/zip.js");

let zipJs: Promise<ZipJs> | null = null;

/** La biblioteca de .zip, cargada la primera vez que se pide. Es el único import de @zip.js/zip.js de src/. */
export function cargarZip(): Promise<ZipJs> {
  zipJs ??= import("@zip.js/zip.js");
  return zipJs;
}

export const SEPARADOR_LISTA = " | ";
export const METODO_STORE = 0;
export const METODO_DEFLATE = 8;
export const ESTADO_LIGADO = "LIGADO";
export const ESTADO_SIN_TRABAJO = "SIN_TRABAJO";
/** J-212. El tope por archivo cuando la pieza no trae el suyo: la huella sin streaming sube la memoria unas tres veces el tamaño. */
export const TOPE_POR_OMISION_BYTES = 100 * 1024 * 1024;
/** Una fecha fija en todas las entradas, para que el mismo trabajo dé siempre el mismo paquete. */
const FECHA_FIJA = new Date(2026, 0, 1, 0, 0, 0);

/** Los motivos de un rechazo, con los textos de R27-008 y R27-009 tal como los escribe la pantalla. */
export const MOTIVOS = {
  TOPE: "Pasa de 100 MB.",
  REPETIDO: "Ya está en la lista.",
  CIFRADO: "Está cifrado.",
  METODO: "Usa una compresión que el sistema no lee.",
  RUTA: "Su ruta sale de la carpeta.",
  /** AD-471. Las rúbricas que arma P14 no se leen de vuelta. */
  RUBRICA: "La arma el sistema al descargar.",
  ILEGIBLE: "No se pudo leer. Puede estar dañado.",
} as const;
export const SIN_HUELLAS = "Este navegador no calcula la huella de los archivos. Use Chrome, Edge, Firefox o Safari actualizados.";

export class ErrorPaquete extends Error {
  readonly codigo: string;
  constructor(mensaje: string, codigo: string) {
    super(mensaje);
    this.name = "ErrorPaquete";
    this.codigo = codigo;
  }
}

// --- Nombres ---------------------------------------------------------------------------------------------------------------------

/** La tabla cp437 de los 128 caracteres altos, que es lo que dice el formato .zip cuando el bit 11 de la bandera está apagado. */
const CP437_ALTO =
  "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";

export function decodificarCp437(bytes: Uint8Array): string {
  let texto = "";
  for (const b of bytes) texto += b < 0x80 ? String.fromCharCode(b) : CP437_ALTO[b - 0x80];
  return texto;
}

/** Bit 11 de la bandera encendido: UTF-8. Apagado: cp437. */
export function decodificarNombre(bytes: Uint8Array, utf8: boolean): string {
  return utf8 ? new TextDecoder("utf-8").decode(bytes) : decodificarCp437(bytes);
}

/** Por qué una ruta de un .zip sale de la carpeta, o null si está bien. No distingue el motivo ante la persona: todos dicen lo mismo. */
export function rutaInvalida(ruta: string): boolean {
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f]/.test(ruta)) return true;
  // Una barra o una barra invertida separan carpetas, y una ruta absoluta empieza con una de ellas o con una letra de unidad.
  return /^[\\/]/.test(ruta) || /^[A-Za-z]:/.test(ruta) || ruta.split(/[\\/]/).includes("..");
}

/** La extensión en minúsculas y sin punto, o «bin» si el nombre no trae una que sirva para un nombre de archivo. */
export function extensionDe(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? "";
  const punto = base.lastIndexOf(".");
  const ext = punto > 0 ? base.slice(punto + 1).toLowerCase() : "";
  return /^[a-z0-9]{1,8}$/.test(ext) ? ext : "bin";
}

/** Para la pantalla: nunca el nombre entero, solo las primeras 6 letras y la extensión («Diseño….pdf»). */
export function etiquetaAbreviada(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? "";
  const punto = base.lastIndexOf(".");
  const sinExt = punto > 0 ? base.slice(0, punto) : base;
  return `${Array.from(sinExt).slice(0, 6).join("")}….${extensionDe(nombre)}`;
}

// --- Lectura ---------------------------------------------------------------------------------------------------------------------

/** Un archivo ya leído. No guarda su nombre original ni sus bytes: solo la etiqueta abreviada, la huella y de dónde sacar los bytes. */
export interface EntradaArchivo {
  id: string;
  origen: "suelto" | "zip";
  etiqueta: string;
  extension: string;
  tamano: number;
  crc32: number | null;
  metodo: number;
  /** SHA-256 en hexadecimal, de 64 caracteres. */
  huella: string;
  blob: Blob | null;
  entradaZip: FileEntry | null;
}

export interface Rechazo {
  etiqueta: string;
  motivo: string;
}

export interface ResultadoDeLectura {
  entradas: EntradaArchivo[];
  rechazos: Rechazo[];
  /** Verdadero cuando el navegador no trae crypto.subtle: no se leyó nada. */
  sinHuellas: boolean;
}

export interface OpcionesDeLectura {
  /** Las huellas que ya están en la lista, para no repetir un contenido (AD-464 y los casos límite de la spec). */
  huellasConocidas?: Iterable<string>;
  /** Da el id de cada entrada nueva. */
  siguienteId: () => string;
  tope?: number;
}

const aHex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");

export function hayHuellas(): boolean {
  return typeof globalThis.crypto?.subtle?.digest === "function";
}

/** SHA-256 con Web Crypto. No hay streaming, así que el archivo entero debe caber en memoria (AD-464). */
export async function huellaSha256(bytes: Uint8Array<ArrayBuffer> | ArrayBuffer): Promise<string> {
  return aHex(await globalThis.crypto.subtle.digest("SHA-256", bytes));
}

/**
 * Lee los archivos elegidos o soltados. Cada uno va en su propio try/catch, así que uno dañado no corta a los demás, y el tope de J-212
 * se aplica antes de leer los bytes. Un .zip se abre a un solo nivel: sus entradas se listan una por una y un .zip dentro de otro se
 * lista como un archivo más.
 */
export async function leerArchivos(items: readonly { nombre: string; blob: Blob }[], opciones: OpcionesDeLectura): Promise<ResultadoDeLectura> {
  const entradas: EntradaArchivo[] = [];
  const rechazos: Rechazo[] = [];
  if (!hayHuellas()) return { entradas, rechazos, sinHuellas: true };
  const tope = opciones.tope ?? TOPE_POR_OMISION_BYTES;
  const vistas = new Set(opciones.huellasConocidas);

  /** Agrega la entrada con su huella, o la rechaza si ese contenido ya está. */
  function recibir(entrada: Omit<EntradaArchivo, "id">) {
    if (vistas.has(entrada.huella)) {
      rechazos.push({ etiqueta: entrada.etiqueta, motivo: MOTIVOS.REPETIDO });
      return;
    }
    vistas.add(entrada.huella);
    entradas.push({ id: opciones.siguienteId(), ...entrada });
  }

  for (const { nombre, blob } of items) {
    const etiqueta = etiquetaAbreviada(nombre);
    if (esRubricaDelSistema(nombre)) {
      rechazos.push({ etiqueta, motivo: MOTIVOS.RUBRICA });
      continue;
    }
    if (extensionDe(nombre) !== "zip") {
      try {
        if (blob.size > tope) {
          rechazos.push({ etiqueta, motivo: MOTIVOS.TOPE });
          continue;
        }
        const huella = await huellaSha256(await blob.arrayBuffer());
        recibir({ origen: "suelto", etiqueta, extension: extensionDe(nombre), tamano: blob.size, crc32: null, metodo: METODO_STORE, huella, blob, entradaZip: null });
      } catch {
        rechazos.push({ etiqueta, motivo: MOTIVOS.ILEGIBLE });
      }
      continue;
    }
    let lista;
    try {
      const { BlobReader, ZipReader } = await cargarZip();
      lista = await new ZipReader(new BlobReader(blob)).getEntries({ filenameValidation: "tolerant" });
    } catch {
      rechazos.push({ etiqueta, motivo: MOTIVOS.ILEGIBLE });
      continue;
    }
    for (const e of lista) {
      if (e.directory) continue;
      let deLaEntrada = etiqueta;
      try {
        const ruta = decodificarNombre(e.rawFilename, Boolean(e.bitFlag?.languageEncodingFlag));
        deLaEntrada = etiquetaAbreviada(ruta);
        const rechazar = (motivo: string) => rechazos.push({ etiqueta: deLaEntrada, motivo });
        if (rutaInvalida(ruta)) rechazar(MOTIVOS.RUTA);
        else if (esRubricaDelSistema(ruta)) rechazar(MOTIVOS.RUBRICA);
        else if (e.encrypted) rechazar(MOTIVOS.CIFRADO);
        else if (e.compressionMethod !== METODO_STORE && e.compressionMethod !== METODO_DEFLATE) rechazar(MOTIVOS.METODO);
        else if (e.uncompressedSize > tope) rechazar(MOTIVOS.TOPE);
        else {
          const { Uint8ArrayWriter } = await cargarZip();
          // getData infla y, con checkSignature, verifica el CRC: un byte dañado falla aquí y no llega al paquete.
          const huella = await huellaSha256(await e.getData(new Uint8ArrayWriter(), { checkSignature: true }));
          recibir({
            origen: "zip",
            etiqueta: deLaEntrada,
            extension: extensionDe(ruta),
            tamano: e.uncompressedSize,
            crc32: e.signature ?? null,
            metodo: e.compressionMethod,
            huella,
            blob: null,
            entradaZip: e,
          });
        }
      } catch {
        rechazos.push({ etiqueta: deLaEntrada, motivo: MOTIVOS.ILEGIBLE });
      }
    }
  }
  return { entradas, rechazos, sinHuellas: false };
}

// --- El paquete ------------------------------------------------------------------------------------------------------------------

/** Un archivo con su asignación: la pieza (su `orden` en la plantilla) y los códigos de los evaluados a los que respalda. */
export interface ArchivoAsignado {
  entrada: EntradaArchivo;
  orden: number;
  codigos: string[];
}

export const comoAsignacion = (a: ArchivoAsignado): Asignacion => ({
  id: a.entrada.id,
  extension: a.entrada.extension,
  huella: a.entrada.huella,
  orden: a.orden,
  codigos: a.codigos,
});

const soloSeguro = (texto: string) => texto.replace(/[^A-Za-z0-9._-]/g, "_");

/**
 * Los nombres fijos del paquete (AD-462): `<sección>/<sección>_G<n>_<Pieza>.<ext>` para un archivo de grupo y
 * `<sección>/<sección>_<código>_<Pieza>.<ext>` para el de un solo alumno. Dos archivos de la misma pieza y el mismo grupo o alumno
 * llevan `_2`, `_3` y así, en el orden de su huella. Un archivo sin códigos de evaluados no entra al paquete, y ningún nombre sale del
 * nombre original del archivo.
 */
export function nombresDelPaquete(
  seccion: string,
  evaluados: readonly EvaluadoDeTrabajos[],
  piezas: readonly PiezaDePlantilla[],
  archivos: readonly ArchivoAsignado[],
): Map<string, string> {
  const carpeta = soloSeguro(seccion);
  const grupos = numerarGrupos(archivos.map(comoAsignacion), evaluados);
  const esEvaluado = new Set(evaluados.map((e) => e.codigo));
  const porPieza = new Map(piezas.map((p) => [p.orden, p.pieza.replace(/[^A-Za-z0-9]/g, "")]));
  const casillas = new Map<string, ArchivoAsignado[]>();
  for (const a of archivos) {
    const codigos = [...new Set(a.codigos)].filter((c) => esEvaluado.has(c));
    const pieza = porPieza.get(a.orden);
    if (codigos.length === 0 || !pieza) continue;
    const clave = codigos.length >= 2 ? `G${grupos.get(claveDeCodigos(codigos))}` : codigos[0];
    const casilla = `${clave}_${pieza}`;
    casillas.set(casilla, [...(casillas.get(casilla) ?? []), a]);
  }
  const nombres = new Map<string, string>();
  for (const [casilla, lista] of casillas) {
    const ordenados = [...lista].sort((x, y) => (x.entrada.huella < y.entrada.huella ? -1 : x.entrada.huella > y.entrada.huella ? 1 : 0));
    for (const [i, a] of ordenados.entries()) {
      nombres.set(a.entrada.id, `${carpeta}/${carpeta}_${casilla}${i === 0 ? "" : `_${i + 1}`}.${a.entrada.extension}`);
    }
  }
  return nombres;
}

// --- El índice (AD-463) ----------------------------------------------------------------------------------------------------------

export interface FilaDelIndice {
  seccion: string;
  carga: number;
  codigo: string;
  /** «G2», o vacío si el evaluado no está en un archivo de grupo. */
  grupo: string;
  archivos: string[];
  niveles: (number | null)[];
  estado: typeof ESTADO_LIGADO | typeof ESTADO_SIN_TRABAJO;
  huellas: string[];
  /** Las rúbricas de medición de los trabajos del evaluado, sin huella (AD-471). */
  rubricas: string[];
}

export function encabezadoDelIndice(pi: readonly string[]): string[] {
  return ["seccion", "carga", "codigo", "grupo", "archivos", ...pi.map((p) => `nivel_PI_${p}`), "estado", "huellas", "rubricas"];
}

/** Una celda entre comillas solo si trae el separador, una comilla, un salto de línea o espacios en las puntas. */
export function celdaCsv(valor: unknown, separador: string): string {
  const texto = String(valor ?? "");
  return texto.includes(separador) || /["\r\n]|^\s|\s$/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export function construirCsv(pi: readonly string[], filas: readonly FilaDelIndice[], separador = ";"): string {
  const lineas = [
    encabezadoDelIndice(pi),
    ...filas.map((f) => [
      f.seccion,
      f.carga,
      f.codigo,
      f.grupo,
      f.archivos.join(SEPARADOR_LISTA),
      ...f.niveles.map((n) => validarNivel(n)),
      f.estado,
      f.huellas.join(SEPARADOR_LISTA),
      f.rubricas.join(SEPARADOR_LISTA),
    ]),
  ];
  return `${lineas.map((l) => l.map((v) => celdaCsv(v, separador)).join(separador)).join("\r\n")}\r\n`;
}

function validarNivel(n: number | null): number | string {
  if (n === null || n === undefined) return "";
  if (!Number.isInteger(n)) throw new ErrorPaquete("Un nivel no es un entero.", "NIVEL_INVALIDO");
  return n;
}

/** UTF-8 con BOM (EF BB BF), sin la línea `sep=` que haría que Excel ignorara el BOM. */
export function csvABytes(texto: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(`﻿${texto}`) as Uint8Array<ArrayBuffer>;
}

/** Quita las comillas, el separador y las mayúsculas de lo que Excel pudo cambiar en el encabezado. */
const limpiarEncabezado = (c: string) => c.replace(/^﻿/, "").trim().toLowerCase();

/** Una fila del índice como se lee: texto crudo de cada columna por su nombre de encabezado. */
export type RegistroDelIndice = Record<string, string>;

/**
 * Lee un índice, el que bajó el sistema o el que Excel volvió a guardar: el separador sale de su encabezado (coma o punto y coma), las
 * comillas se quitan, el BOM no estorba y las columnas se buscan por su nombre.
 */
export function leerIndice(entrada: string | Uint8Array): RegistroDelIndice[] {
  const texto = (typeof entrada === "string" ? entrada : new TextDecoder("utf-8").decode(entrada)).replace(/^﻿/, "");
  const separador = /^"?seccion"?([,;])/i.exec(texto)?.[1];
  if (!separador) throw new ErrorPaquete("El índice no tiene el encabezado esperado.", "INDICE_INVALIDO");
  const registros: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === separador) {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo);
      campo = "";
      if (fila.some((x) => x !== "")) registros.push(fila);
      fila = [];
    } else campo += c;
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    if (fila.some((x) => x !== "")) registros.push(fila);
  }
  const [encabezado, ...cuerpo] = registros;
  const nombres = encabezado.map(limpiarEncabezado);
  for (const necesaria of ["seccion", "carga", "codigo", "grupo", "archivos", "estado", "huellas"]) {
    if (!nombres.includes(necesaria)) throw new ErrorPaquete("El índice no tiene las columnas esperadas.", "INDICE_INVALIDO");
  }
  return cuerpo.map((r) => Object.fromEntries(nombres.map((n, i) => [n, (r[i] ?? "").trim()])));
}

// --- El .zip ---------------------------------------------------------------------------------------------------------------------

export interface DatosDelPaquete {
  /** El `numero` de la sección. */
  seccion: string;
  carga: number;
  /** Los PI de la ruta 32, en su orden, con sus textos y descriptores (AD-469). */
  pi: PiDeTrabajos[];
  asignatura: { codigo: string; nombre: string };
  periodo: string;
  evaluados: EvaluadoDeTrabajos[];
  piezas: PiezaDePlantilla[];
  archivos: ArchivoAsignado[];
  /** J-213. Punto y coma desde la prueba del 2026-12-18 en Excel para Mac con la región es_PE, donde la coma deja cada línea en la columna A. Jefferson lo confirma en T940. */
  separador?: "," | ";";
}

export interface Paquete {
  blob: Blob;
  /** Las entradas del .zip: los archivos, las rúbricas y al final `indice.csv`. */
  nombres: string[];
  filas: FilaDelIndice[];
  csv: string;
}

/** Los trabajos del paquete por su nombre corto (`G<n>` o el código) con los evaluados de cada uno, en el orden de la ruta 32. */
export function trabajosDelPaquete(evaluados: readonly EvaluadoDeTrabajos[], archivos: readonly ArchivoAsignado[]): Map<string, string[]> {
  const grupos = numerarGrupos(archivos.map(comoAsignacion), evaluados);
  const orden = new Map(evaluados.map((e, i) => [e.codigo, i]));
  const trabajos = new Map<string, string[]>();
  for (const a of archivos) {
    const codigos = [...new Set(a.codigos)].filter((c) => orden.has(c)).sort((x, y) => orden.get(x)! - orden.get(y)!);
    if (codigos.length === 0) continue;
    trabajos.set(codigos.length >= 2 ? `G${grupos.get(claveDeCodigos(codigos))}` : codigos[0], codigos);
  }
  return trabajos;
}

/**
 * Arma el .zip en la memoria de la pestaña. Un archivo que vino de un .zip se copia con `passThrough`, con su método y su CRC, sin volver
 * a comprimirlo, y uno suelto va sin comprimir (STORE). Un evaluado sin archivo no impide armarlo: su fila del índice dice SIN_TRABAJO.
 */
export async function armarPaquete(d: DatosDelPaquete): Promise<Paquete> {
  const { BlobReader, BlobWriter, Uint8ArrayReader, Uint8ArrayWriter, ZipWriter } = await cargarZip();
  const nombres = nombresDelPaquete(d.seccion, d.evaluados, d.piezas, d.archivos);
  const grupos = numerarGrupos(d.archivos.map(comoAsignacion), d.evaluados);
  const escritor = new ZipWriter(new BlobWriter("application/zip"), { lastModDate: FECHA_FIJA, extendedTimestamp: false });
  const entradas: { ruta: string; archivo: ArchivoAsignado }[] = d.archivos.flatMap((archivo) => {
    const ruta = nombres.get(archivo.entrada.id);
    return ruta === undefined ? [] : [{ ruta, archivo }];
  });
  entradas.sort((x, y) => (x.ruta < y.ruta ? -1 : x.ruta > y.ruta ? 1 : 0));
  for (const { ruta, archivo } of entradas) {
    const e = archivo.entrada;
    if (e.origen === "suelto" && e.blob) {
      await escritor.add(ruta, new BlobReader(e.blob), { level: 0 });
    } else if (e.entradaZip) {
      const crudo = await e.entradaZip.getData(new Uint8ArrayWriter(), { passThrough: true });
      await escritor.add(ruta, new Uint8ArrayReader(crudo), {
        passThrough: true,
        uncompressedSize: e.entradaZip.uncompressedSize,
        crc32: e.entradaZip.signature,
        compressionMethod: e.entradaZip.compressionMethod,
      });
    } else {
      throw new ErrorPaquete("Un archivo ya no tiene de dónde leer sus bytes.", "SIN_BYTES");
    }
  }

  // US-380. Una rúbrica de medición por trabajo y una sola rúbrica general, armadas con los datos de la ruta 32 y sin huella.
  const carpeta = soloSeguro(d.seccion);
  const trabajos = trabajosDelPaquete(d.evaluados, d.archivos);
  const rubricaDe = new Map<string, string>();
  const datosDeRubrica = { asignatura: d.asignatura, periodo: d.periodo, numero: d.seccion, pi: d.pi };
  for (const [token, codigos] of [...trabajos].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))) {
    const ruta = `${carpeta}/${carpeta}_${token}${SUFIJO_MEDICION}`;
    rubricaDe.set(token, ruta);
    const suyos = d.evaluados.filter((e) => codigos.includes(e.codigo));
    await escritor.add(ruta, new Uint8ArrayReader(await armarLibro(HOJA_MEDICION, filasDeMedicion(datosDeRubrica, suyos))));
  }
  const rutaGeneral = `${carpeta}/${carpeta}${SUFIJO_GENERAL}`;
  await escritor.add(rutaGeneral, new Uint8ArrayReader(await armarLibro(HOJA_GENERAL, filasGenerales(d.pi))));

  const rutaDe = new Map(entradas.map(({ ruta, archivo }) => [archivo.entrada.id, ruta]));
  const filas: FilaDelIndice[] = d.evaluados.map((ev) => {
    const suyos = d.archivos
      .filter((a) => rutaDe.has(a.entrada.id) && a.codigos.includes(ev.codigo))
      .sort((x, y) => x.orden - y.orden || (rutaDe.get(x.entrada.id)! < rutaDe.get(y.entrada.id)! ? -1 : 1));
    const delGrupo = suyos.find((a) => new Set(a.codigos.filter((c) => d.evaluados.some((x) => x.codigo === c))).size >= 2);
    const numero = delGrupo ? grupos.get(claveDeCodigos(delGrupo.codigos.filter((c) => d.evaluados.some((x) => x.codigo === c)))) : undefined;
    return {
      seccion: d.seccion,
      carga: d.carga,
      codigo: ev.codigo,
      grupo: numero === undefined ? "" : `G${numero}`,
      archivos: suyos.map((a) => rutaDe.get(a.entrada.id)!),
      niveles: ev.niveles,
      estado: suyos.length > 0 ? ESTADO_LIGADO : ESTADO_SIN_TRABAJO,
      huellas: suyos.map((a) => a.entrada.huella),
      rubricas: [...rubricaDe].filter(([token]) => trabajos.get(token)!.includes(ev.codigo)).map(([, ruta]) => ruta),
    };
  });
  const csv = construirCsv(d.pi.map((p) => p.pi), filas, d.separador ?? ";");
  await escritor.add("indice.csv", new Uint8ArrayReader(csvABytes(csv)), { level: 0 });
  const blob = await escritor.close();
  return { blob, nombres: [...entradas.map((x) => x.ruta), ...rubricaDe.values(), rutaGeneral, "indice.csv"], filas, csv };
}

/** El nombre del .zip que se descarga, en ASCII. */
export const nombreDelPaquete = (asignatura: string, seccion: string, periodo: string) => `Trabajos_${soloSeguro(asignatura)}_${soloSeguro(seccion)}_${soloSeguro(periodo)}.zip`;

// --- Recuperar la asignación con un índice anterior (US-377) ---------------------------------------------------------------------

export interface ContextoDeRecuperacion {
  seccion: string;
  carga: number;
  evaluados: readonly string[];
  piezas: readonly PiezaDePlantilla[];
}

export type Recuperacion =
  | { tipo: "OTRA_SECCION" }
  | { tipo: "OTRA_CARGA" }
  | {
      tipo: "RECUPERADA";
      /** Los archivos que coinciden por su huella, con la pieza y los códigos que traía el índice. */
      archivos: { id: string; orden: number; codigos: string[] }[];
      /** Los archivos de la lista que ninguna fila del índice nombra con su huella. */
      sinCoincidencia: string[];
    };

/** Excel quita los ceros a la izquierda de un código, así que se completa con ceros hasta ocho cifras (AD-463). */
export const completarCodigo = (codigo: string) => (/^\d{1,8}$/.test(codigo) ? codigo.padStart(8, "0") : codigo);

const escaparRegExp = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** La pieza de un archivo del paquete por su nombre fijo: `410/410_G1_Trabajo_2.pdf` es la pieza «Trabajo». La primera si no se reconoce. */
function piezaDelNombre(ruta: string, seccion: string, piezas: readonly PiezaDePlantilla[]): number {
  const base = (ruta.split(/[\\/]/).pop() ?? "").replace(/\.[^.]*$/, "");
  const resto = new RegExp(`^${escaparRegExp(soloSeguro(seccion))}_(?:G\\d+|\\d+)_(.+)$`).exec(base)?.[1] ?? "";
  const pieza = piezas.find((p) => {
    const nombre = p.pieza.replace(/[^A-Za-z0-9]/g, "");
    return resto === nombre || new RegExp(`^${escaparRegExp(nombre)}_\\d+$`).test(resto);
  });
  return (pieza ?? piezas[0])?.orden ?? 1;
}

/**
 * Une cada archivo de la lista con su fila del índice solo por la huella SHA-256: ni el nombre ni el contenido interpretado cuentan.
 * Rechaza el índice de otra sección y avisa del de otra carga sin recuperar nada, y deja fuera a quien ya no es evaluado.
 */
export function recuperarAsignacion(entradas: readonly EntradaArchivo[], indice: string | Uint8Array | RegistroDelIndice[], contexto: ContextoDeRecuperacion): Recuperacion {
  const filas = Array.isArray(indice) ? indice : leerIndice(indice);
  if (filas.some((f) => f.seccion !== contexto.seccion)) return { tipo: "OTRA_SECCION" };
  if (filas.some((f) => f.carga !== String(contexto.carga))) return { tipo: "OTRA_CARGA" };
  const evaluados = new Set(contexto.evaluados);
  const huecos: { ruta: string; huella: string; codigos: string[]; usado: boolean }[] = [];
  for (const f of filas) {
    const rutas = f.archivos ? f.archivos.split(SEPARADOR_LISTA) : [];
    const huellas = f.huellas ? f.huellas.split(SEPARADOR_LISTA) : [];
    for (const [i, ruta] of rutas.entries()) {
      const huella = huellas[i]?.trim().toLowerCase();
      if (!huella) continue;
      const hueco = huecos.find((h) => h.ruta === ruta && h.huella === huella) ?? huecos[huecos.push({ ruta, huella, codigos: [], usado: false }) - 1];
      hueco.codigos.push(completarCodigo(f.codigo));
    }
  }
  const archivos: { id: string; orden: number; codigos: string[] }[] = [];
  const sinCoincidencia: string[] = [];
  for (const e of entradas) {
    const hueco = huecos.find((h) => !h.usado && h.huella === e.huella);
    if (!hueco) {
      sinCoincidencia.push(e.id);
      continue;
    }
    hueco.usado = true;
    archivos.push({
      id: e.id,
      orden: piezaDelNombre(hueco.ruta, contexto.seccion, contexto.piezas),
      codigos: [...new Set(hueco.codigos)].filter((c) => evaluados.has(c)),
    });
  }
  return { tipo: "RECUPERADA", archivos, sinCoincidencia };
}
