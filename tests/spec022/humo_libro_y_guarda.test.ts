// Spec 022, T356 y US-287. Lo que el humo del R-18 oficial (e2e/humo_r18.spec.ts) usa para leer el libro (e2e/lectura_del_libro.ts) y para negarse a
// correr contra una dirección que no es de esta máquina (e2e/guarda_de_localhost.ts, la de HUMO_017 y HUMO_022). La lectura se prueba con
// un libro inventado y armado a mano, como las partes de su zip. Solo datos inventados.
import { describe, expect, it } from "vitest";
import { exportsFaltantes, guardaDeLocalhost } from "../../e2e/guarda_de_localhost";
import { horaEnLima, horaEntre } from "../../e2e/hora_de_lima";
import { celdaEnLaFilaDe, celdaExpone, celdasDeLaHoja, fechaDeCelda, filasDonde, nombresDeHojas, type CeldaTipada, type PartesDelLibro } from "../../e2e/lectura_del_libro";

// --- Un libro inventado, como las partes de su zip ya leídas --------------------------------------------------------------------------

// Cadenas compartidas del libro inventado, por su posición.
const CADENAS = [
  "Cuadro A",
  "PI 5.1 · Oportunidad de mejora",
  "Porcentaje de cumplimiento del indicador de desempeño (PI)",
  "902",
  "Luis Prueba Dos",
  "10/12/2026",
  "Resumen &amp; más",
];

const HOJAS = [
  // I_y_II: la sección 901 como número en B26 con F, G, H e I; la 902 como texto en B27; el total en F70; D13 y D14 de la cabecera.
  `<worksheet><sheetData>
    <row r="13"><c r="D13" t="s"><v>4</v></c></row>
    <row r="14"><c r="D14" s="1"><v>46366.25</v></c><c r="E14" s="2"><v>46366</v></c></row>
    <row r="26"><c r="B26"><v>901</v></c><c r="F26"><v>2</v></c><c r="G26"><v>8</v></c><c r="H26"><v>10</v></c><c r="I26" s="2"><v>0.8</v></c></row>
    <row r="27"><c r="B27" t="s"><v>3</v></c><c r="F27"><v>4</v></c><c r="G27"><v>6</v></c><c r="H27"><v>10</v></c><c r="I27" s="2"><v>0.6</v></c></row>
    <row r="28"><c r="B28" t="inlineStr"><is><t>903</t></is></c><c r="F28" s="3"/></row>
    <row r="70"><c r="B70" t="s"><v>2</v></c><c r="F70" s="2"><v>0.7000000000000001</v></c></row>
  </sheetData></worksheet>`,
  // III_y_IV: el rótulo del tipo en B13, que el libro escribe dos veces, una en el cuadro A y otra en el B.
  `<worksheet><sheetData>
    <row r="7"><c r="B7"><v>5.1</v></c><c r="F7" s="2"><v>0.7</v></c></row>
    <row r="13"><c r="B13" t="s"><v>1</v></c></row>
    <row r="17"><c r="B17" t="s"><v>1</v></c></row>
  </sheetData></worksheet>`,
  `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>6</v></c></row></sheetData></worksheet>`,
  `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row></sheetData></worksheet>`,
];

const NOMBRES = ["I_y_II", "III_y_IV", "Resumen por categorías", "Constancia"];

function libroInventado(): PartesDelLibro {
  return new Map(Object.entries({
    // El orden de las hojas es el del libro y no el de los archivos: la primera hoja, rId1, es sheet4.xml.
    "xl/_rels/workbook.xml.rels": `<Relationships>${NOMBRES.map((_, i) => `<Relationship Id="rId${i + 1}" Type="x" Target="worksheets/sheet${4 - i}.xml"/>`).join("")}</Relationships>`,
    "xl/workbook.xml": `<workbook><sheets>${NOMBRES.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/sharedStrings.xml": `<sst>${CADENAS.map((c) => `<si><t>${c}</t></si>`).join("")}</sst>`,
    "xl/styles.xml": `<styleSheet>
      <numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt formatCode="0.0%" numFmtId="165"/></numFmts>
      <cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165"><alignment/></xf><xf numFmtId="10"/></cellXfs>
    </styleSheet>`,
    "xl/worksheets/sheet4.xml": HOJAS[0],
    "xl/worksheets/sheet3.xml": HOJAS[1],
    "xl/worksheets/sheet2.xml": HOJAS[2],
    "xl/worksheets/sheet1.xml": HOJAS[3],
  }));
}

describe("nombresDeHojas", () => {
  it("devuelve los nombres de las hojas en el orden del libro", () => {
    expect(nombresDeHojas(libroInventado())).toEqual(NOMBRES);
  });

  it("decodifica las entidades del nombre de una hoja", () => {
    expect(nombresDeHojas(new Map([["xl/workbook.xml", '<workbook><sheets><sheet name="A &amp; B" sheetId="1" r:id="rId1"/></sheets></workbook>']]))).toEqual(["A & B"]);
  });

  it("un libro sin hojas da una lista vacía y no inventa nombres", () => {
    expect(nombresDeHojas(new Map([["xl/workbook.xml", "<workbook><sheets/></workbook>"]]))).toEqual([]);
  });
});

describe("celdasDeLaHoja", () => {
  const celdas = celdasDeLaHoja(libroInventado(), "I_y_II");

  it("separa el texto del número: la sección 901 de B26 es un número y la 902 de B27 es un texto", () => {
    expect(celdas.B26).toEqual({ tipo: "numero", valor: "901", formato: null });
    expect(celdas.B27).toEqual({ tipo: "texto", valor: "902", formato: null });
    expect(celdas.B28).toMatchObject({ tipo: "texto", valor: "903" });
    expect(celdas.D13).toMatchObject({ tipo: "texto", valor: "Luis Prueba Dos" });
  });

  it("dice el formato de cada celda con valor, el propio del libro o nulo si no trae estilo", () => {
    expect(celdas.D14.formato).toBe("dd/mm/yyyy");
    expect(celdas.I26.formato).toBe("0.0%");
    expect(celdas.F26.formato).toBeNull();
  });

  it("no incluye las celdas sin valor", () => {
    expect(celdas.F28).toBeUndefined();
    expect(Object.keys(celdas).sort()).toEqual(["B26", "B27", "B28", "B70", "D13", "D14", "E14", "F26", "F27", "F70", "G26", "G27", "H26", "H27", "I26", "I27"]);
  });

  it("lee la hoja pedida y no otra, y falla con una hoja que el libro no tiene", () => {
    expect(celdasDeLaHoja(libroInventado(), "Constancia").A1).toMatchObject({ tipo: "texto", valor: "Cuadro A" });
    expect(() => celdasDeLaHoja(libroInventado(), "Otra")).toThrow(/Otra/);
  });

  it("decodifica las entidades de un texto compartido", () => {
    expect(celdasDeLaHoja(libroInventado(), "Resumen por categorías").A1.valor).toBe("Resumen & más");
  });
});

describe("celdaEnLaFilaDe", () => {
  const celdas = celdasDeLaHoja(libroInventado(), "I_y_II");

  it("lee F, G, H e I de la fila cuya columna B es la sección, sea número o texto", () => {
    const fila = (seccion: string) => ["F", "G", "H", "I"].map((c) => celdaEnLaFilaDe(celdas, "B", seccion, c)?.valor);
    expect(fila("901")).toEqual(["2", "8", "10", "0.8"]);
    expect(fila("902")).toEqual(["4", "6", "10", "0.6"]);
  });

  it("lee el valor por el rótulo de la fila y no por su dirección", () => {
    expect(celdaEnLaFilaDe(celdas, "B", "Porcentaje de cumplimiento del indicador de desempeño (PI)", "F")?.valor).toBe("0.7000000000000001");
  });

  it("con el rótulo en dos filas toma la de arriba, como los cuadros A y B que repiten el rótulo del PI", () => {
    const hoja = celdasDeLaHoja(libroInventado(), "III_y_IV");
    const arriba = { ...hoja, G17: { tipo: "numero", valor: "17", formato: null }, G13: { tipo: "numero", valor: "13", formato: null } } as const;
    expect(celdaEnLaFilaDe(arriba, "B", "PI 5.1 · Oportunidad de mejora", "G")?.valor).toBe("13");
  });

  it("devuelve undefined si la fila existe y la columna no tiene valor, y falla si ninguna fila trae el rótulo", () => {
    expect(celdaEnLaFilaDe(celdas, "B", "903", "F")).toBeUndefined();
    expect(() => celdaEnLaFilaDe(celdas, "B", "999", "F")).toThrow(/999/);
  });
});

describe("filasDonde", () => {
  const hoja = celdasDeLaHoja(libroInventado(), "III_y_IV");

  it("da las filas de las celdas que cumplen la condición, de arriba abajo y sin repetir", () => {
    expect(filasDonde(hoja, (c) => c.tipo === "texto" && c.valor.includes("PI 5.1"))).toEqual([13, 17]);
    expect(filasDonde(hoja, () => true)).toEqual([7, 13, 17]);
  });

  it("no da ninguna fila si nada cumple, y distingue el texto del número", () => {
    expect(filasDonde(hoja, (c) => c.valor === "PI 6.1")).toEqual([]);
    expect(filasDonde(hoja, (c) => c.tipo === "numero")).toEqual([7]);
  });
});

describe("fechaDeCelda", () => {
  const celda = (c: Partial<CeldaTipada>): CeldaTipada => ({ tipo: "numero", valor: "0", formato: null, ...c });

  it("un número con el formato dd/mm/yyyy es la fecha del día de Excel, sin su fracción de hora", () => {
    expect(fechaDeCelda(celda({ valor: "46366", formato: "dd/mm/yyyy" }))).toBe("10/12/2026");
    expect(fechaDeCelda(celda({ valor: "46366.9", formato: "dd/mm/yyyy" }))).toBe("10/12/2026");
    expect(fechaDeCelda(celda({ valor: "46367", formato: "dd/mm/yyyy" }))).toBe("11/12/2026");
  });

  it("un texto dd/mm/yyyy se devuelve igual", () => {
    expect(fechaDeCelda(celda({ tipo: "texto", valor: "10/12/2026" }))).toBe("10/12/2026");
  });

  it("un número sin ese formato, el mm-dd-yy de la plantilla o un texto que no es una fecha no son una fecha", () => {
    expect(fechaDeCelda(celda({ valor: "46366", formato: null }))).toBeNull();
    expect(fechaDeCelda(celda({ valor: "46366", formato: "mm-dd-yy" }))).toBeNull();
    expect(fechaDeCelda(celda({ tipo: "texto", valor: "2026-12-10" }))).toBeNull();
    expect(fechaDeCelda(celda({ tipo: "texto", valor: "Luis Prueba Dos" }))).toBeNull();
  });
});

describe("celdaExpone, la celda con un correo o un número de 8 dígitos de un estudiante", () => {
  const celda = (c: Partial<CeldaTipada>): CeldaTipada => ({ tipo: "texto", valor: "", formato: null, ...c });

  it("un texto con un correo o con un número de 8 dígitos expone, esté solo o dentro de una frase", () => {
    expect(celdaExpone(celda({ valor: "ana@example.invalid" }))).toBe(true);
    expect(celdaExpone(celda({ valor: "99000001" }))).toBe(true);
    expect(celdaExpone(celda({ valor: "Estudiante 99000001 aprobó" }))).toBe(true);
  });

  it("un código de estudiante guardado como número también expone, con o sin decimales vacíos", () => {
    expect(celdaExpone(celda({ tipo: "numero", valor: "99000001" }))).toBe(true);
    expect(celdaExpone(celda({ tipo: "numero", valor: "99000099.0" }))).toBe(true);
  });

  it("las cifras del R-18 no exponen: un texto sin correo ni 8 dígitos, una sección, un porcentaje y un día de Excel", () => {
    expect(celdaExpone(celda({ valor: "Luis Prueba Dos" }))).toBe(false);
    expect(celdaExpone(celda({ valor: "999001" }))).toBe(false);
    for (const valor of ["901", "0.8", "0.7000000000000001", "46366", "12", "999001", "123456789", "1234567"]) {
      expect(celdaExpone(celda({ tipo: "numero", valor })), valor).toBe(false);
    }
  });
});

describe("guardaDeLocalhost, la guarda de los humos que declaran (HUMO_017 y HUMO_022)", () => {
  const MALAS = ["https://abet-ulima-front.vercel.app", "http://localhost.example.com:5173", "http://192.168.1.5:5173", "no es una url"];

  it("acepta solo localhost, 127.0.0.1 y ::1, y sin variables usa las direcciones locales", () => {
    expect(guardaDeLocalhost({}).ok).toBe(true);
    expect(guardaDeLocalhost({ URL_FRONT: "http://localhost:5173", URL_API: "http://127.0.0.1:8000" }).ok).toBe(true);
    expect(guardaDeLocalhost({ URL_FRONT: "http://[::1]:5173" }).ok).toBe(true);
    for (const mala of MALAS) expect(guardaDeLocalhost({ URL_FRONT: mala }).ok, mala).toBe(false);
  });

  it("el mensaje nombra la variable, no repite su valor y no habla solo de la clasificación", () => {
    for (const [variable, valor] of [["URL_FRONT", MALAS[0]], ["URL_FRONT", MALAS[3]], ["URL_API", MALAS[2]]] as const) {
      const r = guardaDeLocalhost({ URL_FRONT: "http://localhost:5173", URL_API: "http://127.0.0.1:8000", [variable]: valor });
      expect(r.ok, `${variable}=${valor}`).toBe(false);
      if (r.ok) continue;
      expect(r.mensaje).toContain(variable);
      expect(r.mensaje).not.toContain(valor);
      expect(r.mensaje).not.toMatch(/clasificaci/i);
      expect(r.mensaje).toMatch(/no declara|no corre/);
    }
  });

  it("con las dos variables malas nombra la primera, URL_FRONT, y solo esa", () => {
    const r = guardaDeLocalhost({ URL_FRONT: MALAS[0], URL_API: MALAS[1] });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.mensaje).toContain("URL_FRONT");
    expect(r.mensaje).not.toContain("URL_API");
  });
});

describe("exportsFaltantes, el aviso de un export inventado que no está en disco", () => {
  const PARES: [string, string][] = [
    ["EXPORT_022_999001_901", "/carpeta-inventada/humo_022_999001_901.xlsx"],
    ["EXPORT_022_999001_902", "/carpeta-inventada/humo_022_999001_902.xlsx"],
    ["EXPORT_022_999002_901", "/carpeta-inventada/humo_022_999002_901.xlsx"],
  ];

  it("sin faltantes no da mensaje", () => {
    expect(exportsFaltantes(PARES, () => true)).toBeNull();
  });

  it("nombra solo las variables de los archivos que faltan, sin repetir la ruta", () => {
    const mensaje = exportsFaltantes(PARES, (ruta) => !ruta.endsWith("_902.xlsx"));
    expect(mensaje).toContain("EXPORT_022_999001_902");
    expect(mensaje).not.toContain("EXPORT_022_999001_901");
    expect(mensaje).not.toContain("EXPORT_022_999002_901");
    expect(mensaje).not.toContain("carpeta-inventada");
  });

  it("con los tres faltantes nombra las tres variables", () => {
    const mensaje = exportsFaltantes(PARES, () => false) ?? "";
    for (const [variable] of PARES) expect(mensaje).toContain(variable);
  });
});

describe("horaEnLima y horaEntre, la hora de «Declarado el» contra la hora de Lima", () => {
  it("horaEnLima da «HH:MM» de Lima, 5 horas antes que UTC y sin pasar a 24:00 a medianoche", () => {
    expect(horaEnLima(new Date("2026-12-10T15:07:30Z"))).toBe("10:07");
    expect(horaEnLima(new Date("2026-12-11T05:00:00Z"))).toBe("00:00");
    expect(horaEnLima(new Date("2026-12-11T04:59:00Z"))).toBe("23:59");
  });

  it("acepta una hora entre el comienzo y el fin, con 1 minuto de tolerancia a cada lado", () => {
    expect(horaEntre("10:07", "10:07", "10:07")).toBe(true);
    expect(horaEntre("10:08", "10:07", "10:09")).toBe(true);
    expect(horaEntre("10:06", "10:07", "10:09")).toBe(true);
    expect(horaEntre("10:10", "10:07", "10:09")).toBe(true);
  });

  it("rechaza una hora fuera del rango, la de UTC (5 horas más) y la que no es una hora", () => {
    expect(horaEntre("10:05", "10:07", "10:09")).toBe(false);
    expect(horaEntre("10:11", "10:07", "10:09")).toBe(false);
    expect(horaEntre("15:07", "10:07", "10:09")).toBe(false);
    expect(horaEntre("05:07", "10:07", "10:09")).toBe(false);
    expect(horaEntre("", "10:07", "10:09")).toBe(false);
    expect(horaEntre("25:00", "10:07", "10:09")).toBe(false);
  });

  it("vale al cruzar la medianoche de Lima", () => {
    expect(horaEntre("23:59", "23:59", "00:00")).toBe(true);
    expect(horaEntre("00:00", "23:59", "00:00")).toBe(true);
    expect(horaEntre("00:01", "23:59", "00:00")).toBe(true);
    expect(horaEntre("12:00", "23:59", "00:00")).toBe(false);
  });
});
