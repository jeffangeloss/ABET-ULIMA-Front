import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { omitirProteccion } from "./comun";
import { variablesDelHumoR18 } from "./humo_r18_variables";

// Humo de solo lectura del R-18 con la cuenta del Director (spec 016, T044, US-141 y FR-024). Entra con la cuenta
// del Director de la carrera, abre P7, P8 y P12 de 450002 del 2026-2 y descarga el R-18, sin subir, declarar ni reemplazar nada.
// La corrida es manual, desde la Mac o el Windows, contra Production (URL_FRONT) o contra una vista previa, y la suite
// automática solo corre el escenario sin variables.
//
// Variables de entorno de la corrida, que nunca entran a git, a un informe ni a una traza. HUMO_CORREO_DIRECTOR y
// HUMO_CLAVE_DIRECTOR se pasan por la entrada estándar de SSH con en_windows.py o con `read -s` en la Mac, nunca en la
// línea de comandos. Sin alguna de las dos, los dos escenarios que entran se saltan antes de abrir el navegador y el
// mensaje nombra la variable, no su valor. La traza, la captura y el video quedan apagados en todo el archivo, y el paso de
// ingreso borra el campo de la clave si algo falla, porque el error-context.md de un fallo copia lo que muestra la página.
// Después de la corrida, la búsqueda de la clave en playwright-report/ y en test-results/ debe dar 0 coincidencias.

const PERIODO = "2026-2";
const ASIGNATURA = "450002";
// Spec 022, T355. El nombre del R-18 oficial no lleva _PROPUESTA y, mientras el conjunto de reglas esté en borrador, lleva
// _PROVISIONAL. P8 ofrece «Ver el R-18 del curso», que lleva a P12, y la descarga es «Descargar el R-18» de P12. T356 reescribe este
// humo con el recorrido completo de humo_r18_oficial.feature.
const NOMBRE = new RegExp(`^R018_${ASIGNATURA}_${PERIODO}(_PROVISIONAL)?\\.xlsx$`);
const ENTRADA_R18 = "Ver el R-18 del curso";
const BOTON_R18 = "Descargar el R-18";
const ESPERA = 20_000;
const variables = variablesDelHumoR18(process.env);

test.use({ trace: "off", screenshot: "off", video: "off" });

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

/** P1. Entra con la cuenta del Director. Un fallo no copia el valor de la clave en el mensaje ni deja el campo lleno. */
async function ingresarComoDirector(page: Page, correo: string, clave: string) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Ingreso" })).toBeVisible();
  try {
    await page.getByLabel("Correo").fill(correo);
    await page.getByLabel("Contraseña").fill(clave);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible({ timeout: ESPERA });
  } catch {
    await page.getByLabel("Contraseña").fill("").catch(() => undefined);
    throw new Error("El ingreso con la cuenta del Director no llegó a P7. Revise las variables de la corrida.");
  }
}

/** Todos los archivos de las carpetas dadas que contienen el texto, por su ruta. Nunca devuelve ni imprime el texto. */
function archivosConTexto(carpetas: string[], texto: string): string[] {
  const hallados: string[] = [];
  const recorrer = (ruta: string) => {
    let estado;
    try {
      estado = statSync(ruta);
    } catch {
      return;
    }
    if (estado.isDirectory()) {
      for (const hijo of readdirSync(ruta)) recorrer(path.join(ruta, hijo));
    } else if (readFileSync(ruta).includes(texto)) {
      hallados.push(ruta);
    }
  };
  carpetas.forEach(recorrer);
  return hallados;
}

test.describe("US-141 · Con la cuenta del Director", () => {
  test.skip(!variables.listo, variables.listo ? "" : variables.mensaje);
  test.describe.configure({ mode: "serial" });

  // Se guarda lo que pidió el navegador en el primer escenario, para que el segundo lo revise sin repetir la corrida.
  let peticiones: string[] = [];

  test("El humo descarga el R-18 y no deja la clave en el informe ni en las trazas", async ({ page }, testInfo) => {
    if (!variables.listo) return;
    page.on("request", (r) => peticiones.push(`${r.method()} ${new URL(r.url()).pathname}`));
    await ingresarComoDirector(page, variables.correo, variables.clave);

    // P7 y P8 de 450002 del 2026-2.
    const periodo = page.getByLabel("Periodo");
    if (await periodo.count()) await periodo.selectOption(PERIODO);
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Resumen del curso", exact: true })).toBeVisible();
    // P8 nuevo: el periodo es el de la cabecera y el curso se elige en el segmentador «CURSO», con su clave (data-clave es el código de
    // la asignatura; el rótulo es su nombre). Escribir el hash tras abrir P8 desde el menú no vale: la memoria del tablero repone lo
    // que P8 tenía y no el curso del enlace. Con un solo curso y un solo periodo a la vista, P8 ofrece la entrada al R-18.
    await page.locator('[data-segmentador="CURSO"]').locator(`[data-clave="${ASIGNATURA}"]`).click();
    await expect(page.getByRole("button", { name: ENTRADA_R18 })).toBeVisible({ timeout: ESPERA });
    await page.getByRole("button", { name: ENTRADA_R18 }).click();
    await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: BOTON_R18 })).toBeVisible({ timeout: ESPERA });

    const descarga = page.waitForEvent("download", { timeout: ESPERA });
    await page.getByRole("button", { name: BOTON_R18 }).click();
    const archivo = await descarga;
    expect(archivo.suggestedFilename()).toMatch(NOMBRE);
    expect(archivo.suggestedFilename()).not.toMatch(/_PROPUESTA/);
    expect(readFileSync(await archivo.path()).subarray(0, 2).toString()).toBe("PK");

    // La clave no está en el informe ni en los resultados de esta corrida ni de las anteriores.
    const carpetas = [path.resolve("playwright-report"), path.resolve(testInfo.project.outputDir)];
    expect(archivosConTexto(carpetas, variables.clave).length, "archivos de informe o de resultados con la clave").toBe(0);
  });

  test("El humo con la cuenta real no sube ni declara", async () => {
    // Toda petición del primer escenario es de lectura, salvo el ingreso. Ninguna es la ruta 5, la 9, la 15 ni la 16.
    expect(peticiones.length, "el primer escenario pidió algo").toBeGreaterThan(0);
    const deEscritura = peticiones.filter((p) => !p.startsWith("GET ") && p !== "POST /api/sesion");
    expect(deEscritura).toEqual([]);
    expect(peticiones.filter((p) => p.startsWith("POST ") || p.startsWith("PUT "))).toEqual(["POST /api/sesion"]);
  });
});

test.describe("US-141 · Sin las variables", () => {
  test("Sin las variables el humo no abre el navegador", async () => {
    // Sin el campo `page`, Playwright no abre ningún navegador para este escenario. El mensaje nombra la variable y no el correo.
    const sinClave = variablesDelHumoR18({ HUMO_CORREO_DIRECTOR: "correo-inventado@example.invalid" });
    expect(sinClave.listo).toBe(false);
    if (sinClave.listo) return;
    expect(sinClave.mensaje).toContain("HUMO_CLAVE_DIRECTOR");
    expect(sinClave.mensaje).not.toContain("correo-inventado");
    const sinNada = variablesDelHumoR18({});
    expect(sinNada.listo).toBe(false);
  });
});
