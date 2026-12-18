// Spec 027, AD-470 y AD-472. Los textos fijos de un libro .xlsx mínimo: los espacios de nombres de OOXML, `[Content_Types].xml`, las
// relaciones y el esqueleto del libro y de su hoja. Son identificadores y partes que van dentro del archivo, no destinos de red (ADR-016),
// y por eso scripts/preflight.sh excluye solo este archivo de las dos reglas de URL y de ruta literal. Trae solo constantes y no importa nada.

export const CABECERA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
export const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
export const NS_PAQUETE = "http://schemas.openxmlformats.org/package/2006/relationships";
export const NS_TIPOS = "http://schemas.openxmlformats.org/package/2006/content-types";

export const CONTENT_TYPES =
  `${CABECERA}<Types xmlns="${NS_TIPOS}">` +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
  '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
  "</Types>";

export const RELS_RAIZ =
  `${CABECERA}<Relationships xmlns="${NS_PAQUETE}">` + `<Relationship Id="rId1" Type="${NS_REL}/officeDocument" Target="xl/workbook.xml"/>` + "</Relationships>";

export const RELS_DEL_LIBRO =
  `${CABECERA}<Relationships xmlns="${NS_PAQUETE}">` + `<Relationship Id="rId1" Type="${NS_REL}/worksheet" Target="worksheets/sheet1.xml"/>` + "</Relationships>";

/** El libro lleva entre estas dos partes el nombre de su hoja, ya escapado. */
export const LIBRO_ANTES = `${CABECERA}<workbook xmlns="${NS}" xmlns:r="${NS_REL}"><sheets><sheet name="`;
export const LIBRO_DESPUES = '" sheetId="1" r:id="rId1"/></sheets></workbook>';

/** La hoja lleva entre estas dos partes sus filas. */
export const HOJA_ANTES = `${CABECERA}<worksheet xmlns="${NS}"><sheetData>`;
export const HOJA_DESPUES = "</sheetData></worksheet>";
