// Spec 022, T356. Lectura tipada del R-18 oficial para el humo de humo_r18_oficial.feature. Trabaja sobre las partes del zip del libro ya
// leídas como texto (ruta -> contenido), sin Node ni Playwright, para que una prueba de Vitest la compruebe con un libro inventado.
// e2e/comun.ts abre el zip y le pasa las partes. Es una lectura mínima y sin una dependencia nueva, como celdasDelLibro.

export type PartesDelLibro = ReadonlyMap<string, string>;

/** Una celda con valor: su tipo (texto o número), su valor tal como lo guarda el libro y el formato de número de su estilo, o null. */
export interface CeldaTipada {
  tipo: "texto" | "numero";
  valor: string;
  formato: string | null;
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

const sinEntidades = (texto: string) => texto.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTIDADES[e]);

function atributo(etiqueta: string, nombre: string): string | undefined {
  return new RegExp(`\\s${nombre}="([^"]*)"`).exec(etiqueta)?.[1];
}

/** El texto de una cadena compartida o en línea: los `<t>` unidos, con sus entidades. */
function textoXml(xml: string): string {
  return sinEntidades([...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join(""));
}

/** Los nombres de las hojas del libro, en el orden en que el libro las lista. */
export function nombresDeHojas(partes: PartesDelLibro): string[] {
  return [...(partes.get("xl/workbook.xml") ?? "").matchAll(/<sheet\b[^>]*>/g)].map((m) => sinEntidades(atributo(m[0], "name") ?? ""));
}

/** El código de formato de cada estilo de celda (`s`) de xl/styles.xml. Un formato incorporado al libro no trae código y da null. */
function formatosDeLosEstilos(partes: PartesDelLibro): (string | null)[] {
  const xml = partes.get("xl/styles.xml") ?? "";
  const propios = new Map<string, string>();
  for (const m of xml.matchAll(/<numFmt\b[^>]*>/g)) {
    const id = atributo(m[0], "numFmtId");
    if (id !== undefined) propios.set(id, sinEntidades(atributo(m[0], "formatCode") ?? ""));
  }
  const bloque = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml)?.[1] ?? "";
  return [...bloque.matchAll(/<xf\b[^>]*>/g)].map((m) => propios.get(atributo(m[0], "numFmtId") ?? "") ?? null);
}

/**
 * Cada celda con valor de una hoja, con su tipo y su formato. El texto es una cadena compartida, una en línea o un resultado de texto, y lo
 * demás es un número. Sirve para no confundir el 901 de una sección con el texto «901» y para leer una fecha, que el libro guarda como el
 * número de días de Excel con un formato. Falla si el libro no tiene la hoja.
 */
export function celdasDeLaHoja(partes: PartesDelLibro, hoja: string): Record<string, CeldaTipada> {
  const etiqueta = [...(partes.get("xl/workbook.xml") ?? "").matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((e) => sinEntidades(atributo(e, "name") ?? "") === hoja);
  if (!etiqueta) throw new Error(`El libro no tiene la hoja ${hoja}`);
  const id = atributo(etiqueta, "r:id");
  const relacion = [...(partes.get("xl/_rels/workbook.xml.rels") ?? "").matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((e) => atributo(e, "Id") === id);
  const xml = partes.get(`xl/${(atributo(relacion ?? "", "Target") ?? "").replace(/^\/?(xl\/)?/, "")}`) ?? "";
  const compartidas = [...(partes.get("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textoXml(m[1]));
  const formatos = formatosDeLosEstilos(partes);
  const resultado: Record<string, CeldaTipada> = {};
  for (const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const referencia = atributo(m[1], "r");
    const tipoXml = atributo(m[1], "t") ?? "";
    const v = /<v>([^<]*)<\/v>/.exec(m[2] ?? "")?.[1];
    if (referencia === undefined || (v === undefined && tipoXml !== "inlineStr")) continue;
    const texto = tipoXml === "s" ? compartidas[Number(v)] : tipoXml === "inlineStr" ? textoXml(m[2] ?? "") : sinEntidades(v ?? "");
    if (texto === undefined) continue;
    const estilo = atributo(m[1], "s");
    resultado[referencia] = {
      tipo: ["s", "inlineStr", "str"].includes(tipoXml) ? "texto" : "numero",
      valor: texto,
      formato: estilo === undefined ? null : (formatos[Number(estilo)] ?? null),
    };
  }
  return resultado;
}

export function leerReferencia(referencia: string): { referencia: string; columna: string; fila: number } {
  // El prefijo admite cualquier carácter. Sin dígitos finales se conserva la referencia y la fila vale NaN.
  const [, columna = referencia, fila] = /^((?:.*\D)?)(\d+)$/s.exec(referencia) ?? [];
  return { referencia, columna, fila: Number(fila) };
}

/**
 * La celda de `columna` en la fila donde `columnaDelRotulo` vale `rotulo` (texto o número), la primera de arriba abajo. Busca por el rótulo
 * y no por una dirección fija, porque el libro inserta filas con más de un PI. Falla si ninguna fila trae el rótulo, y devuelve
 * undefined si la fila existe y esa columna no tiene valor.
 */
export function celdaEnLaFilaDe(celdas: Record<string, CeldaTipada>, columnaDelRotulo: string, rotulo: string, columna: string): CeldaTipada | undefined {
  const marca = Object.keys(celdas)
    .map(leerReferencia)
    .filter(({ referencia, columna }) => columna === columnaDelRotulo && celdas[referencia].valor === rotulo)
    .sort((a, b) => a.fila - b.fila)[0];
  if (marca === undefined) throw new Error(`El libro no tiene una fila con «${rotulo}» en la columna ${columnaDelRotulo}`);
  return celdas[`${columna}${marca.fila}`];
}

/** Los números de fila, de arriba abajo y sin repetir, de las celdas que cumplen la condición. Sirve para ubicar un cuadro por su rótulo. */
export function filasDonde(celdas: Record<string, CeldaTipada>, condicion: (celda: CeldaTipada) => boolean): number[] {
  const filas = Object.keys(celdas).filter((r) => condicion(celdas[r])).map((r) => leerReferencia(r).fila);
  return [...new Set(filas)].sort((a, b) => a - b);
}

/**
 * «dd/mm/yyyy» de una celda de fecha: un número con ese formato (el día de Excel, sin su fracción de hora) o un texto con esa forma.
 * Un número sin ese formato, como el «mm-dd-yy» de la plantilla, no es una fecha para el humo y da null.
 */
export function fechaDeCelda(celda: CeldaTipada): string | null {
  if (celda.tipo === "texto") return /^\d{2}\/\d{2}\/\d{4}$/.test(celda.valor) ? celda.valor : null;
  if (celda.formato?.toLowerCase() !== "dd/mm/yyyy") return null;
  const dia = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(celda.valor)) * 86_400_000);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${dos(dia.getUTCDate())}/${dos(dia.getUTCMonth() + 1)}/${dia.getUTCFullYear()}`;
}

/**
 * Si una celda trae un correo o un número de 8 dígitos de un estudiante. En una celda de texto basta que el correo o los 8 dígitos aparezcan
 * en cualquier parte; en una celda numérica, el número entero es de 8 dígitos (el libro puede guardarlo como «99000001» o «99000001.0»).
 */
export function celdaExpone(celda: CeldaTipada): boolean {
  if (celda.tipo === "numero") return /^\d{8}(\.0+)?$/.test(celda.valor);
  return celda.valor.includes("@") || /(?<!\d)\d{8}(?!\d)/.test(celda.valor);
}
