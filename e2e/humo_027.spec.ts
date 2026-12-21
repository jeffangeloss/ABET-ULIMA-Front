import { expect, test, type Page, type Request } from "@playwright/test";
import { BlobWriter, TextReader, ZipWriter } from "@zip.js/zip.js";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ARCHIVO_CLAVES,
  controlEnfocado,
  dentroDeUnRepositorio,
  entradasDelZip,
  ingresar,
  irAMisSecciones,
  omitirProteccion,
  tabularHasta,
} from "./comun";

// Humo de P14 «Trabajos de los alumnos» (spec 027, T915, US-368 a US-380 y SC-170). Corre contra la API local de
//   bash scripts/api_local.sh --sin-https --humo-024
// del Back, que siembra el curso 999001 de 2026-2 con sus secciones 901 a 903 con la carga PUBLICADA, y contra el Vite que levanta
// playwright.config.ts. Variables. ABET_CLAVES_ARCHIVO (el archivo temporal que imprime api_local.sh), DIR_HUMO (las capturas, por
// omisión notas_spec027/humo/ junto a los repositorios) y DIR_PAQUETE (el paquete descargado con sus rúbricas, por omisión
// DIR_HUMO/paquete, que es la carpeta de T916). Las descargas intermedias van a una carpeta temporal fuera de todo repositorio.
// Solo datos inventados. Los archivos que se sueltan se arman en memoria.

const ASIGNATURA = "999001";
const PERIODO = "2026-2";
const SECCION = "901";
const PROFESOR = "profesor.901@example.invalid";
const COORDINACION = "coordinacion.curso@example.invalid";
const RAIZ_NOTAS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../notas_spec027/humo");
const CAPTURAS = process.env.DIR_HUMO ?? RAIZ_NOTAS;
const PAQUETE = process.env.DIR_PAQUETE ?? path.join(CAPTURAS, "paquete");
const DESCARGAS = process.env.DIR_DESCARGAS ?? mkdtempSync(path.join(tmpdir(), "abet_humo_027_"));

const NOMBRE_ZIP = `Trabajos_${ASIGNATURA}_${SECCION}_${PERIODO}.zip`;
const MEDICION = "_Rubrica_de_medicion.xlsx";
const GENERAL = `${SECCION}/${SECCION}_Rubrica_general.xlsx`;
const CABECERA_GENERAL = ["SO", "PI", "Descripción del PI", "Estadío", "Nivel", "Descriptor"];
const CABECERA_MEDICION = ["SO", "PI", "Descripción del PI", "Estadío", "Instrumento", "Descripción del instrumento"];
const CLAVES_DEL_CUERPO = ["carga_id", "ligados", "piezas", "plantilla_id", "trabajos"];

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
  // Las descargas nunca caen dentro de un repositorio, que es público (D-10). El paquete va a la carpeta de notas, fuera de git.
  expect(dentroDeUnRepositorio(DESCARGAS), `la carpeta de descargas ${DESCARGAS} está dentro de un repositorio`).toBe(false);
  expect(dentroDeUnRepositorio(CAPTURAS), `la carpeta de capturas ${CAPTURAS} está dentro de un repositorio`).toBe(false);
  mkdirSync(CAPTURAS, { recursive: true });
  mkdirSync(PAQUETE, { recursive: true });
});

test.afterAll(() => {
  if (!process.env.DIR_DESCARGAS) rmSync(DESCARGAS, { recursive: true, force: true });
});

/** Un .zip inventado con las entradas dadas, armado en memoria con zip.js. */
async function zipInventado(entradas: Record<string, string>): Promise<Buffer> {
  const escritor = new ZipWriter(new BlobWriter("application/zip"));
  for (const [nombre, texto] of Object.entries(entradas)) await escritor.add(nombre, new TextReader(texto));
  return Buffer.from(await (await escritor.close()).arrayBuffer());
}

/** Abre un .xlsx como .zip y devuelve las filas de su primera hoja, el nombre de la hoja y todo su texto. */
async function leerLibro(bytes: Buffer) {
  const partes = new Map(entradasDelZip(bytes).map((e) => [e.nombre, e.datos.toString("utf8")]));
  const hoja = [...partes.keys()].find((n) => n.startsWith("xl/worksheets/"));
  expect(hoja, "el libro trae una hoja").toBeDefined();
  const indice = (ref: string) => ref.replace(/\d+/g, "").split("").reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  const sinXml = (t: string) => t.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  const filas = [...partes.get(hoja!)!.matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map((fila) => {
    const celdas: string[] = [];
    for (const c of fila[1].matchAll(/<c r="([A-Z]+)\d+"[^>]*>(.*?)<\/c>/gs)) {
      celdas[indice(c[1] + "1")] = sinXml((/<t[^>]*>(.*?)<\/t>/s.exec(c[2]) ?? /<v>(.*?)<\/v>/s.exec(c[2]))?.[1] ?? "");
    }
    return Array.from(celdas, (v) => v ?? "");
  });
  return { partes: [...partes.keys()], hoja: /<sheet [^>]*name="([^"]*)"/.exec(partes.get("xl/workbook.xml") ?? "")?.[1], filas, texto: filas.flat().join("\n") };
}

async function capturar(page: Page, nombre: string) {
  await page.screenshot({ path: path.join(CAPTURAS, nombre), fullPage: true });
}

test("El humo recorre P14 de la sección 901 de 999001 y la línea de trabajos en P7", async ({ page }) => {
  // SC-170. Todas las peticiones del recorrido, con su cuerpo y el origen al que salen.
  const peticiones: { metodo: string; url: string; cuerpo: string | null; bytes: number }[] = [];
  const alPedir = (r: Request) => {
    const cuerpo = r.postDataBuffer();
    peticiones.push({ metodo: r.method(), url: r.url(), cuerpo: cuerpo === null ? null : cuerpo.toString("utf8"), bytes: cuerpo?.length ?? 0 });
  };
  page.on("request", alPedir);

  // 1. Entrada a P14 desde la tarjeta de la sección en P2.
  await ingresar(page, PROFESOR);
  await irAMisSecciones(page);
  const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: `${ASIGNATURA} ` }).filter({ hasText: `sección ${SECCION}, ${PERIODO}` });
  await expect(tarjeta).toHaveCount(1);
  await tarjeta.getByRole("button", { name: "Trabajos de los alumnos" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Trabajos de los alumnos" })).toBeVisible();
  await expect(page).toHaveURL(/#\/secciones\/(\d+)\/trabajos$/);
  const seccionId = Number(/#\/secciones\/(\d+)\/trabajos$/.exec(page.url())![1]);
  await expect(page.getByText(`${ASIGNATURA} Curso de prueba R-18, sección ${SECCION}, ${PERIODO}.`)).toBeVisible();
  await expect(page.getByText("Los archivos no salen de su computadora. El sistema guarda solo cuántos evaluados tienen su trabajo.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Qué pide su curso" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Archivos" })).toBeVisible();
  const cuenta = page.locator('[data-componente="como-va"]');
  await expect(cuenta).toContainText(/^0 de \d+ evaluados con su trabajo/);
  const evaluados = Number(/de (\d+) evaluados/.exec((await cuenta.textContent())!)![1]);
  expect(evaluados, "la sección 901 tiene evaluados en la siembra").toBeGreaterThanOrEqual(2);
  for (const ancho of [1100, 375]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await expect(page.getByRole("button", { name: "Descargar los trabajos ordenados" })).toBeVisible();
    await capturar(page, `P14_vacia_${ancho}.png`);
  }
  await page.setViewportSize({ width: 1100, height: 900 });

  // 2. Tres archivos sueltos y un .zip con dos entradas, todos inventados y armados en memoria.
  const zipDeDos = await zipInventado({
    "informe_a.txt": "Informe inventado A de la prueba de humo.\n",
    "carpeta/informe_b.txt": "Informe inventado B de la prueba de humo.\n",
  });
  await page.getByLabel("Elegir archivos").setInputFiles([
    { name: "trabajo_uno.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% inventado uno\n%%EOF\n") },
    { name: "trabajo_dos.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from("PK inventado dos") },
    { name: "notas_tres.txt", mimeType: "text/plain", buffer: Buffer.from("Texto inventado tres.\n") },
    { name: "lote_inventado.zip", mimeType: "application/zip", buffer: zipDeDos },
  ]);
  const tarjetas = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3 }) });
  await expect(tarjetas).toHaveCount(5);
  await expect(page.getByRole("status").filter({ hasText: "Leyendo los archivos…" })).toHaveCount(0);
  const motivos = await page.getByRole("main").getByRole("alert").allTextContents();
  console.log(`RECHAZOS AL LEER (${motivos.length}): ${motivos.join(" | ")}`);
  const etiquetas = await tarjetas.getByRole("heading", { level: 3 }).allTextContents();
  console.log(`ETIQUETAS DE LOS ARCHIVOS: ${etiquetas.join(" | ")}`);
  // La etiqueta abrevia el nombre («trabaj….pdf»), así que se cotejan el comienzo y la extensión de cada archivo.
  for (const [inicio, ext] of [["trabaj", ".pdf"], ["trabaj", ".docx"], ["notas_", ".txt"], ["inform", ".txt"], ["inform", ".txt"]]) {
    expect(etiquetas.some((t) => t.startsWith(inicio) && t.endsWith(ext)), `etiqueta ${inicio}…${ext}`).toBe(true);
  }
  expect(etiquetas.filter((t) => t.endsWith(".txt")).length, "tres .txt, uno suelto y dos del .zip").toBe(3);
  await capturar(page, "P14_con_archivos_1100.png");

  // 3. Asignar con el teclado, con Tab hasta la casilla y Espacio, y ver cambiar «Cómo va».
  const casillasDe = (i: number) => tarjetas.nth(i).getByRole("checkbox");
  const codigos = (await casillasDe(0).evaluateAll((l) => l.map((c) => (c as HTMLInputElement).getAttribute("aria-label")!.split(",")[0])));
  expect(codigos.length, "una casilla por evaluado").toBe(evaluados);
  const marcarConTeclado = async (archivo: number, casilla: number) => {
    const c = casillasDe(archivo).nth(casilla);
    await tabularHasta(page, c, 120);
    const foco = await controlEnfocado(page);
    expect(foco?.focoVisible, "el foco llega por el teclado").toBe(true);
    await page.keyboard.press("Space");
    await expect(c).toBeChecked();
  };
  await marcarConTeclado(0, 0);
  await expect(cuenta).toContainText(`1 de ${evaluados} evaluados con su trabajo`);
  await expect(tarjetas.nth(0)).toContainText("1 marcado");
  await marcarConTeclado(1, 1);
  await expect(cuenta).toContainText(`2 de ${evaluados} evaluados con su trabajo`);
  // Un archivo de grupo con los demás evaluados y un archivo repartido en dos casillas del tercero.
  for (let k = 2; k < evaluados; k++) await casillasDe(2).nth(k).check();
  await expect(cuenta).toContainText(`${evaluados} de ${evaluados} evaluados con su trabajo`);
  await expect(cuenta.getByText("Completo", { exact: true })).toBeVisible();
  await capturar(page, "P14_asignada_1100.png");
  await page.setViewportSize({ width: 375, height: 900 });
  await capturar(page, "P14_asignada_375.png");
  await page.setViewportSize({ width: 1100, height: 900 });

  // 4. Guardar el avance. El cuerpo trae solo las cinco claves del contrato (sección 25.3), enteros y ningún código.
  const guardado = page.waitForRequest((r) => r.method() === "POST" && r.url().includes(`/api/secciones/${seccionId}/trabajos/revision`));
  const respuesta = page.waitForResponse((r) => r.url().includes(`/api/secciones/${seccionId}/trabajos/revision`));
  await page.getByRole("button", { name: "Guardar el avance" }).click();
  const cuerpo = (await guardado).postDataJSON() as Record<string, unknown>;
  expect(Object.keys(cuerpo).sort(), "claves del cuerpo de la ruta 33").toEqual(CLAVES_DEL_CUERPO);
  for (const k of ["carga_id", "plantilla_id", "ligados", "trabajos"]) expect(Number.isInteger(cuerpo[k]), `${k} es entero`).toBe(true);
  expect(cuerpo.ligados).toBe(evaluados);
  expect(cuerpo.trabajos, "tres archivos con evaluados").toBe(3);
  const piezas = cuerpo.piezas as Record<string, unknown>[];
  expect(piezas.length).toBeGreaterThan(0);
  for (const p of piezas) {
    expect(Object.keys(p).sort()).toEqual(["cuenta", "orden"]);
    expect(Number.isInteger(p.orden) && Number.isInteger(p.cuenta)).toBe(true);
  }
  const textoDelCuerpo = JSON.stringify(cuerpo);
  expect(textoDelCuerpo, "sin códigos de estudiante, nombres ni huellas").not.toMatch(/\d{6,}|\.pdf|\.docx|\.txt|[0-9a-f]{16}/i);
  expect((await respuesta).status()).toBe(201);
  await expect(page.getByText(`Avance guardado. La coordinación ve ${evaluados} de ${evaluados} evaluados con su trabajo.`)).toBeVisible();
  await capturar(page, "P14_avance_guardado_1100.png");

  // 5. Descargar los trabajos ordenados y abrir el .zip.
  const descarga = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar los trabajos ordenados" }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe(NOMBRE_ZIP);
  const ruta = path.join(DESCARGAS, archivo.suggestedFilename());
  await archivo.saveAs(ruta);
  await expect(page.getByRole("button", { name: "Descargar los trabajos ordenados" })).toBeEnabled();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(motivos.length);
  const entradas = entradasDelZip(readFileSync(ruta));
  const nombres = entradas.map((e) => e.nombre);
  console.log(`ENTRADAS DEL PAQUETE (${nombres.length}):\n${nombres.join("\n")}`);
  expect(nombres.at(-1), "indice.csv va al final").toBe("indice.csv");
  expect(new Set(nombres).size, "sin nombres repetidos").toBe(nombres.length);
  const rubricas = nombres.filter((n) => n.endsWith(MEDICION));
  const sueltas = nombres.filter((n) => n !== "indice.csv" && !n.endsWith(MEDICION) && n !== GENERAL);
  expect(sueltas.length, "los tres archivos de los evaluados").toBe(3);
  expect(rubricas.length, "una rúbrica de medición por trabajo").toBe(3);
  expect(nombres).toContain(GENERAL);
  expect(nombres.length).toBe(sueltas.length + rubricas.length + 2);
  for (const n of nombres) {
    expect(n, "nombre fijo sin el nombre original").toMatch(new RegExp(`^(${SECCION}/${SECCION}_(G\\d+|\\d{8})_(Trabajo|Rubrica_de_medicion)(_\\d+)?\\.[a-z]+|${SECCION}/${SECCION}_Rubrica_general\\.xlsx|indice\\.csv)$`));
    expect(n).not.toMatch(/trabajo_uno|trabajo_dos|notas_tres|lote_inventado|informe_/);
  }
  expect(rubricas.some((n) => /_G\d+_Rubrica_de_medicion/.test(n)), "el archivo de grupo lleva su G").toBe(true);
  expect(rubricas.filter((n) => /_\d{8}_Rubrica_de_medicion/.test(n)).length, "dos rúbricas de un solo alumno").toBe(2);

  // indice.csv, en UTF-8 con BOM, con «;» y la columna rubricas.
  const csvBytes = entradas.find((e) => e.nombre === "indice.csv")!.datos;
  expect([...csvBytes.subarray(0, 3)], "BOM de indice.csv").toEqual([0xef, 0xbb, 0xbf]);
  const csv = csvBytes.subarray(3).toString("utf8");
  const lineas = csv.split("\r\n").filter((l) => l !== "");
  const cabecera = lineas[0].split(";");
  console.log(`CABECERA DE indice.csv: ${lineas[0]}`);
  expect(cabecera.slice(0, 5)).toEqual(["seccion", "carga", "codigo", "grupo", "archivos"]);
  expect(cabecera.slice(-3)).toEqual(["estado", "huellas", "rubricas"]);
  expect(lineas.length - 1, "una fila por evaluado").toBe(evaluados);
  const iRubricas = cabecera.indexOf("rubricas");
  const iEstado = cabecera.indexOf("estado");
  const iHuellas = cabecera.indexOf("huellas");
  for (const l of lineas.slice(1)) {
    const celdas = l.split(";");
    expect(celdas[iEstado]).toBe("LIGADO");
    expect(celdas[iRubricas], "cada evaluado lista su rúbrica").toMatch(new RegExp(`${SECCION}/${SECCION}_.*${MEDICION.replace(".", "\\.")}`));
    expect(celdas[iRubricas], "sin huella en rubricas").not.toMatch(/[0-9a-f]{64}/);
    expect(celdas[iHuellas]).toMatch(/[0-9a-f]{64}/);
  }

  // Las dos rúbricas: hoja, cabecera y contenido. 999001 no tiene estadío, así que «Estadío» va vacío (AD-474).
  const medicion = await leerLibro(entradas.find((e) => e.nombre === rubricas.find((n) => /_G\d+_/.test(n)))!.datos);
  expect(medicion.hoja).toBe("Rúbrica de medición");
  expect(medicion.filas[0].slice(0, 2)).toEqual(["Asignatura", `${ASIGNATURA} Curso de prueba R-18`]);
  const iCab = medicion.filas.findIndex((f) => f[0] === "SO");
  expect(medicion.filas[iCab]).toEqual(CABECERA_MEDICION);
  const iCodigo = medicion.filas.findIndex((f) => f[0] === "Código");
  const filasPi = medicion.filas.slice(iCab + 1, iCodigo).filter((f) => f.some((v) => v !== ""));
  expect(medicion.filas[iCodigo].slice(1, 3), "la tabla de alumnos trae nivel y descriptor del primer PI").toEqual(["Nivel PI 4.1", "Descriptor PI 4.1"]);
  expect(filasPi.length, "una fila por PI").toBe(4);
  for (const f of filasPi) expect(f[3] ?? "", "Estadío vacío para 999001").toBe("");
  expect(medicion.texto).not.toMatch(/null|undefined/);
  const general = await leerLibro(entradas.find((e) => e.nombre === GENERAL)!.datos);
  expect(general.hoja).toBe("Rúbrica general");
  expect(general.filas[0]).toEqual(CABECERA_GENERAL);
  expect(general.filas.length, "al menos una fila por PI").toBeGreaterThan(4);
  const filasGenerales = general.filas.slice(1);
  for (const f of filasGenerales) expect(f[3] ?? "", "Estadío vacío en la rúbrica general").toBe("");
  const sinRubrica = filasGenerales.filter((f) => f[5] === "Sin rúbrica en el sistema");
  console.log(`RÚBRICA GENERAL: ${filasGenerales.length} filas, ${sinRubrica.length} de ellas «Sin rúbrica en el sistema»`);
  expect(general.texto).not.toMatch(/null|undefined/);
  const pisGenerales = new Set(filasGenerales.map((f) => f[1]));
  expect([...pisGenerales].sort()).toEqual(["4.1", "4.2", "5.1", "5.2"]);

  // Copia del paquete a notas_spec027/humo/paquete/ (T916).
  copyFileSync(ruta, path.join(PAQUETE, archivo.suggestedFilename()));
  for (const e of entradas.filter((x) => x.nombre.endsWith(".xlsx") || x.nombre === "indice.csv")) {
    mkdirSync(path.join(PAQUETE, "descomprimido", path.dirname(e.nombre)), { recursive: true });
    const destino = path.join(PAQUETE, "descomprimido", e.nombre);
    await import("node:fs").then((fs) => fs.writeFileSync(destino, e.datos));
  }

  // 6. SC-170. Ninguna petición a /api lleva cuerpo salvo el ingreso y la ruta 33, que pesa menos de 1 KB, y ninguna sale a otro origen.
  page.off("request", alPedir);
  const origen = new URL(page.url()).origin;
  const hojasDe = peticiones.filter((p) => !p.url.startsWith("data:") && !p.url.startsWith("blob:"));
  for (const p of hojasDe) expect(new URL(p.url).origin, `la petición ${p.metodo} ${p.url} sale a otro origen`).toBe(origen);
  const conCuerpo = hojasDe.filter((p) => p.url.includes("/api/") && p.cuerpo !== null && p.bytes > 0);
  const resumen = conCuerpo.map((p) => `${p.metodo} ${new URL(p.url).pathname} ${p.bytes} B`);
  console.log(`PETICIONES A /api CON CUERPO (${conCuerpo.length}): ${resumen.join(" | ")}`);
  const noPermitidas = conCuerpo.filter((p) => !(p.metodo === "POST" && new URL(p.url).pathname === "/api/sesion") && !(p.metodo === "POST" && new URL(p.url).pathname === `/api/secciones/${seccionId}/trabajos/revision`));
  expect(noPermitidas.map((p) => `${p.metodo} ${p.url}`), "peticiones con cuerpo fuera del ingreso y la ruta 33").toEqual([]);
  const rev = conCuerpo.filter((p) => new URL(p.url).pathname.endsWith("/trabajos/revision"));
  expect(rev.length).toBe(1);
  expect(rev[0].bytes, "el cuerpo de la ruta 33 pesa menos de 1 KB").toBeLessThan(1024);
  // Nada del navegador guardó lo asignado.
  const almacenamiento = await page.evaluate(() => ({ local: Object.keys(localStorage), sesion: Object.keys(sessionStorage) }));
  expect(almacenamiento.local.concat(almacenamiento.sesion).filter((k) => /trabajo|archivo|huella|codigo/i.test(k))).toEqual([]);

  // 7. La coordinación del curso ve en P7 la línea de trabajos de la sección 901 (R27-018 a R27-021).
  await page.getByRole("button", { name: /Salir|Cerrar sesión/ }).first().click().catch(() => undefined);
  await page.context().clearCookies();
  await ingresar(page, COORDINACION, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  await expect(bloque).toHaveCount(1);
  const fila901 = bloque.getByRole("listitem").filter({ hasText: new RegExp(`^${SECCION} ·`) });
  await expect(fila901).toHaveCount(1);
  await expect(fila901.locator('[data-componente="trabajos"]')).toHaveText(`Trabajos de los alumnos, ${evaluados} de ${evaluados} evaluados, completo.`);
  // Las otras secciones no tienen revisión: dicen «sin revisar».
  for (const otra of ["902", "903"]) {
    await expect(bloque.getByRole("listitem").filter({ hasText: new RegExp(`^${otra} ·`) }).locator('[data-componente="trabajos"]')).toHaveText("Trabajos de los alumnos sin revisar.");
  }
  await capturar(page, "P7_trabajos_1100.png");
});
