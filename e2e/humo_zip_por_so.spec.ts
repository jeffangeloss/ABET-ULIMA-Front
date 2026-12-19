import { expect, test } from "@playwright/test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARCHIVO_CLAVES, dentroDeUnRepositorio, entradasDelZip, ingresar, omitirProteccion, todasLasCeldas } from "./comun";

// Humo de P7 con un .zip por SO (spec 024, T560, US-318), con el escenario @playwright «El humo descarga desde P7 los dos .zip de
// un curso de dos SO» de pantalla_zip_por_so_en_p7.feature. Corre contra la API local de
//   bash scripts/api_local.sh --sin-https --humo-024
// del Back, que siembra en su clúster desechable el curso 999001 de 2026-2 con los PI 4.1, 4.2, 5.1 y 5.2, sus secciones 901 a 903
// con el R-17 listo y el análisis declarado, y las cuentas de example.invalid, y contra el Vite que levanta playwright.config.ts.
// Variables. ABET_CLAVES_ARCHIVO (el archivo temporal que imprime api_local.sh) y DIR_HUMO (la carpeta de las capturas, por omisión
// notas_spec024/humo/ junto a los repositorios). Las descargas van a una carpeta temporal fuera de todo repositorio (DIR_DESCARGAS
// o una de mkdtemp), y la prueba se detiene si cae dentro de un clon de git. Solo datos inventados.
// La prueba anota la duración de cada descarga, medida desde el clic hasta que el navegador recibe el archivo y hasta que el botón
// vuelve a quedar disponible, sin fijar un límite.

const PERIODO = "2026-2";
const ASIGNATURA = "999001";
const CUENTA = "coordinacion.curso@example.invalid";
const SECCIONES = ["901", "902", "903"];
const HOJA_R17 = "Cursos de Carrera";
const CARPETA_R18 = "Reporte de Nivel de Cumplimiento del SO (R18)";
const CARPETA_RUBRICAS = "Rúbricas";
const CARPETA_ENCUESTA = "Encuesta de Percepción del SO de la Asignatura";
const CARPETA_PLAN = "Plan de Mejora (si se requiere)";
const CAPTURAS = process.env.DIR_HUMO ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../notas_spec024/humo");
const DESCARGAS = process.env.DIR_DESCARGAS ?? mkdtempSync(path.join(tmpdir(), "abet_humo_zip_por_so_"));

const SOS = [
  { so: 4, pi: ["4.1", "4.2"], otros: ["5.1", "5.2"] },
  { so: 5, pi: ["5.1", "5.2"], otros: ["4.1", "4.2"] },
];

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
  // La descarga nunca cae dentro de un repositorio, que es público (D-10).
  expect(dentroDeUnRepositorio(DESCARGAS), `la carpeta de descargas ${DESCARGAS} está dentro de un repositorio`).toBe(false);
  mkdirSync(CAPTURAS, { recursive: true });
});

test.afterAll(() => {
  if (!process.env.DIR_DESCARGAS) rmSync(DESCARGAS, { recursive: true, force: true });
});

test("El humo descarga desde P7 los dos .zip de un curso de dos SO", async ({ page }, info) => {
  await ingresar(page, CUENTA, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  await expect(bloque).toHaveCount(1);
  await expect(bloque).toContainText("3 de 3 secciones con R-17 listo.");
  for (const { so } of SOS) await expect(bloque.getByRole("button", { name: `Descargar el .zip del SO ${so}` })).toBeEnabled();
  await expect(bloque.getByRole("button", { name: "Descargar los R-17 del curso (.zip)" })).toHaveCount(0);

  // La captura de P7 con los dos botones, a 1100 px y a 375 px de ancho.
  for (const ancho of [1100, 375]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    for (const { so } of SOS) await expect(bloque.getByRole("button", { name: `Descargar el .zip del SO ${so}` })).toBeVisible();
    await page.screenshot({ path: path.join(CAPTURAS, `P7_zip_por_so_${ancho}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1100, height: 900 });

  for (const { so, pi, otros } of SOS) {
    const nombreEsperado = `${ASIGNATURA} CURSO DE PRUEBA R-18 (SO ${so}).zip`;
    const boton = bloque.getByRole("button", { name: `Descargar el .zip del SO ${so}` });
    const descarga = page.waitForEvent("download");
    const respuesta = page.waitForResponse((r) => r.url().includes("/api/resumen-curso/r17.zip"));
    const inicio = Date.now();
    await boton.click();
    const archivo = await descarga;
    const hastaElArchivo = Date.now() - inicio;
    await archivo.saveAs(path.join(DESCARGAS, archivo.suggestedFilename()));
    await expect(boton).toBeEnabled();
    const hastaElBoton = Date.now() - inicio;
    const duracion = `SO ${so}: ${hastaElArchivo} ms hasta recibir el archivo y ${hastaElBoton} ms hasta que el botón vuelve a estar disponible`;
    console.log(`DURACION ${duracion}`);
    info.annotations.push({ type: `duración de la descarga del SO ${so}`, description: duracion });

    const pedido = await respuesta;
    expect(new URL(pedido.url()).searchParams.get("so"), "so de la ruta 19").toBe(String(so));
    expect(pedido.status()).toBe(200);
    expect(pedido.headers()["x-abet-r18"], "X-ABET-R18").toBe("INCLUIDO");
    expect(archivo.suggestedFilename()).toBe(nombreEsperado);
    // Con el R-18 incluido no sale ningún error junto al botón (enmienda del 2026-12-15 de J-196). Cambio del 2026-12-18 (spec 025,
    // AD-476 y FR-347): el único «Ver el R-18 del curso» de la tarjeta es el fijo de su cabecera, y la descarga no suma otro.
    await expect(bloque.getByRole("alert")).toHaveCount(0);
    await expect(bloque.getByRole("button", { name: "Ver el R-18 del curso" })).toHaveCount(1);

    const entradas = entradasDelZip(readFileSync(path.join(DESCARGAS, archivo.suggestedFilename())));
    const nombres = entradas.map((e) => e.nombre);
    console.log(`ENTRADAS DEL ZIP DEL SO ${so} (${nombres.length}):\n${nombres.join("\n")}`);
    const r17 = SECCIONES.map((s) => `${s}/R017_${ASIGNATURA}_${s}_${PERIODO}_SO${so}.xlsx`);
    expect(nombres).toEqual([
      ...r17,
      `${CARPETA_R18}/R018_${ASIGNATURA}_${PERIODO}_SO${so}.xlsx`,
      `${CARPETA_RUBRICAS}/RUBRICA_${ASIGNATURA}_${PERIODO}_SO${so}.xlsx`,
      `${CARPETA_ENCUESTA}/LEAME.txt`,
      `${CARPETA_PLAN}/LEAME.txt`,
    ]);
    // Cada R-17 trae solo los PI de su SO.
    for (const e of entradas.slice(0, SECCIONES.length)) {
      const texto = Object.values(todasLasCeldas(e.datos, HOJA_R17)).join("\n");
      for (const p of pi) expect(texto, `${e.nombre} trae el PI ${p}`).toMatch(new RegExp(`(^|[^0-9.])${p.replace(".", "\\.")}([^0-9]|$)`));
      for (const p of otros) expect(texto, `${e.nombre} no trae el PI ${p}`).not.toMatch(new RegExp(`(^|[^0-9.])${p.replace(".", "\\.")}([^0-9]|$)`));
    }
    for (const e of entradas.filter((x) => x.nombre.endsWith(".xlsx"))) {
      expect(e.datos.subarray(0, 2).toString(), `${e.nombre} es un libro`).toBe("PK");
    }
    // Los dos LEAME.txt van en UTF-8 con BOM y dicen para qué es su carpeta.
    for (const carpeta of [CARPETA_ENCUESTA, CARPETA_PLAN]) {
      const datos = entradas.find((e) => e.nombre === `${carpeta}/LEAME.txt`)!.datos;
      expect([...datos.subarray(0, 3)], `BOM de ${carpeta}`).toEqual([0xef, 0xbb, 0xbf]);
      expect(datos.subarray(3).toString("utf8"), `LEAME de ${carpeta}`).toContain("Blackboard no crea carpetas vacías");
    }
    expect(nombres.join("\n")).not.toMatch(/@|\d{8}/);
  }
});
