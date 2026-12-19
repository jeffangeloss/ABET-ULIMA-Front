// Spec 027, US-380 y AD-469 a AD-472. Las rúbricas que arma P14 en el navegador y suma al paquete: una rúbrica de medición por trabajo y
// una sola rúbrica general. Cada libro es un .xlsx mínimo escrito con zip.js (sin otra dependencia), con celdas de texto en línea y los
// códigos como texto. No lleva nombres de personas ni el «Tipo» del instrumento (D-129), y la de medición trae junto a cada nivel el
// descriptor de la hoja del estadío del PI (AD-473). Nada de este módulo llama a fetch ni guarda en el navegador.
import { CONTENT_TYPES, HOJA_ANTES, HOJA_DESPUES, LIBRO_ANTES, LIBRO_DESPUES, RELS_DEL_LIBRO, RELS_RAIZ } from "./ooxml";
import type { EvaluadoDeTrabajos, PiDeTrabajos } from "./tipos";

export type Celda = string | number | null;

export const HOJA_MEDICION = "Rúbrica de medición";
export const HOJA_GENERAL = "Rúbrica general";
export const SIN_RUBRICA = "Sin rúbrica en el sistema";
export const SUFIJO_MEDICION = "_Rubrica_de_medicion.xlsx";
export const SUFIJO_GENERAL = "_Rubrica_general.xlsx";
/** El texto de cada estadío en la tabla de PI de la rúbrica de medición. */
const TEXTO_DE_ESTADIO: Record<NonNullable<PiDeTrabajos["estadio"]>, string> = { INICIAL: "Inicial", REFUERZO: "Refuerzo", LOGRADO: "Logrado" };

/**
 * AD-473. La equivalencia entre el nivel del alumno (1 a 4) y el nivel base de la hoja del estadío del PI: INICIAL 1→-1, 2→1, 3→2 y 4→3,
 * REFUERZO n→n y LOGRADO n→n+1. Es la única función que la hace. Sin nivel o sin estadío no hay nivel base.
 */
export function nivelBase(estadio: PiDeTrabajos["estadio"], nivel: number | null | undefined): number | null {
  if (nivel === null || nivel === undefined || !estadio) return null;
  if (estadio === "INICIAL") return nivel === 1 ? -1 : nivel - 1;
  return estadio === "REFUERZO" ? nivel : nivel + 1;
}

/** El descriptor del nivel del alumno en su estadío, o null (celda vacía) si falta el nivel, el estadío o el descriptor de ese nivel base. */
export function descriptorDelNivel(pi: PiDeTrabajos, nivel: number | null | undefined): string | null {
  const base = nivelBase(pi.estadio, nivel);
  return base === null ? null : ((pi.descriptores ?? []).find((d) => d.nivel === base)?.descriptor ?? null);
}

export const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Si un nombre es el de una rúbrica que arma el sistema: al leerlo se rechaza, porque se vuelve a armar en cada descarga. */
export const esRubricaDelSistema = (nombre: string): boolean => {
  const base = nombre.split(/[\\/]/).pop() ?? "";
  return base.endsWith(SUFIJO_MEDICION) || base.endsWith(SUFIJO_GENERAL);
};

const escapar = (t: string) =>
  t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** «A», «B», …, «Z», «AA». */
function columna(i: number): string {
  let n = i + 1;
  let letras = "";
  while (n > 0) {
    letras = String.fromCharCode(65 + ((n - 1) % 26)) + letras;
    n = Math.floor((n - 1) / 26);
  }
  return letras;
}

const bytes = (t: string) => new TextEncoder().encode(t);

/** El XML de la hoja: un texto en línea por cada celda de texto, un número por cada número y nada en una celda vacía. */
export function xmlDeHoja(filas: readonly (readonly Celda[])[]): string {
  const cuerpo = filas
    .map((fila, r) => {
      const celdas = fila
        .map((v, c) => {
          const ref = `${columna(c)}${r + 1}`;
          if (v === null || v === undefined || v === "") return "";
          if (typeof v === "number") return `<c r="${ref}"><v>${v}</v></c>`;
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapar(v)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${celdas}</row>`;
    })
    .join("");
  return `${HOJA_ANTES}${cuerpo}${HOJA_DESPUES}`;
}

/** Un libro de una hoja, con las cinco partes que Excel exige. */
export async function armarLibro(nombreDeHoja: string, filas: readonly (readonly Celda[])[]): Promise<Uint8Array<ArrayBuffer>> {
  const { BlobWriter, Uint8ArrayReader, ZipWriter } = await import("@zip.js/zip.js");
  const partes: [string, string][] = [
    ["[Content_Types].xml", CONTENT_TYPES],
    ["_rels/.rels", RELS_RAIZ],
    ["xl/workbook.xml", `${LIBRO_ANTES}${escapar(nombreDeHoja)}${LIBRO_DESPUES}`],
    ["xl/_rels/workbook.xml.rels", RELS_DEL_LIBRO],
    ["xl/worksheets/sheet1.xml", xmlDeHoja(filas)],
  ];
  // Fecha fija: el mismo trabajo da siempre el mismo libro.
  const escritor = new ZipWriter(new BlobWriter(XLSX), { lastModDate: new Date(2026, 0, 1), extendedTimestamp: false });
  for (const [nombre, texto] of partes) await escritor.add(nombre, new Uint8ArrayReader(bytes(texto)));
  return new Uint8Array(await (await escritor.close()).arrayBuffer());
}

export interface DatosDeRubrica {
  asignatura: { codigo: string; nombre: string };
  periodo: string;
  numero: string;
  pi: readonly PiDeTrabajos[];
}

/** Las filas de la hoja «Rúbrica de medición» de un trabajo: solo los evaluados de ese trabajo, con el nivel del export publicado. */
export function filasDeMedicion(d: DatosDeRubrica, evaluados: readonly EvaluadoDeTrabajos[]): Celda[][] {
  return [
    ["Asignatura", `${d.asignatura.codigo} ${d.asignatura.nombre}`],
    ["Semestre", d.periodo],
    ["Sección", d.numero],
    [],
    ["SO", "PI", "Descripción del PI", "Estadío", "Instrumento", "Descripción del instrumento"],
    ...d.pi.map((p): Celda[] => [p.so, p.pi, p.descripcion ?? null, p.estadio ? TEXTO_DE_ESTADIO[p.estadio] : null, p.instrumento ?? null, p.descripcion_instrumento ?? null]),
    [],
    ["Código", ...d.pi.flatMap((p) => [`Nivel PI ${p.pi}`, `Descriptor PI ${p.pi}`])],
    ...evaluados.map((e): Celda[] => [e.codigo, ...d.pi.flatMap((p, i): Celda[] => [e.niveles[i] ?? null, descriptorDelNivel(p, e.niveles[i])])]),
  ];
}

/**
 * Las filas de «Rúbrica general» (AD-474): un PI con estadío y descriptores trae sus cuatro niveles del 1 al 4 con el descriptor de la hoja
 * de su estadío; uno sin estadío trae siempre los seis niveles de la Base (-1, 1 a 5) en orden, con el descriptor vacío donde falte, y el estadío vacío; uno sin descriptores, una fila con el nivel vacío.
 */
export function filasGenerales(pi: readonly PiDeTrabajos[]): Celda[][] {
  return [
    ["SO", "PI", "Descripción del PI", "Estadío", "Nivel", "Descriptor"],
    ...pi.flatMap((p): Celda[][] => {
      const cabeza: Celda[] = [p.so, p.pi, p.descripcion ?? null];
      const estadio: Celda = p.estadio ? TEXTO_DE_ESTADIO[p.estadio] : null;
      const descriptores = [...(p.descriptores ?? [])].sort((a, b) => a.nivel - b.nivel);
      if (descriptores.length === 0) return [[...cabeza, estadio, null, SIN_RUBRICA]];
      if (p.estadio) return [1, 2, 3, 4].map((n): Celda[] => [...cabeza, estadio, n, descriptorDelNivel(p, n)]);
      return [-1, 1, 2, 3, 4, 5].map((n): Celda[] => [...cabeza, estadio, n, descriptores.find((d) => d.nivel === n)?.descriptor ?? null]);
    }),
  ];
}
