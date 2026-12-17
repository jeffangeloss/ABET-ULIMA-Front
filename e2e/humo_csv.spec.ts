import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { ARCHIVO_CLAVES, capturar, declararSiHaceFalta, exportInventado, hayClave, ingresar, irAMisSecciones, omitirProteccion } from "./comun";

// Prueba de humo de los exports de texto de Blackboard (spec 003, T042 y T076, US-27, US-28, US-33 y US-34) con la
// API real sobre un clúster desechable o contra la vista previa de develop. docente410 sube el .csv de la 410 y
// docente411 el .xls de texto de la 411. Las contraseñas se leen de ABET_CLAVES_ARCHIVO (e2e/comun.ts). Datos
// inventados. Comparte la sección 410 con humo.spec.ts, que corre antes por el orden alfabético de los archivos: si la 410
// ya tiene una carga publicada, la subida recibe la pregunta de reemplazo y este archivo la acepta («Sí, reemplazarla»),
// así que las dos pruebas corren en la misma pasada. Antes de descargar el R-17 declara el análisis por indicador, porque
// el enlace está deshabilitado hasta declarar. El caso de docente411 se salta si el archivo de contraseñas no la trae
// (api_local.sh solo asigna docente410, docente.varias y coordinacion).
const EXPORT_CSV = exportInventado("EXPORT_CSV_410", "gc_SINTETICO_20262_450002_410_fullgc_2026-11-04-14-35-59.csv");
const EXPORT_XLS = exportInventado("EXPORT_XLS_411", "gc_SINTETICO_20262_450002_411_fullgc_2026-11-04-14-40-10.xls");

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
});

async function subirExportDeTexto(page: Page, correo: string, archivo: string, nombre: string) {
  await ingresar(page, correo);
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13 «Mi siguiente paso»; se abre P2 «Mis secciones» antes de buscar la tarjeta.
  await irAMisSecciones(page);

  const tarjeta = page.getByRole("listitem").filter({ hasText: "450002" });
  await expect(tarjeta).toHaveCount(1);
  await tarjeta.getByRole("button", { name: "Subir export" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();

  // P3. El selector admite el .csv y el .xls (US-33).
  await expect(page.locator("#archivo")).toHaveAttribute("accept", ".xlsx,.csv,.xls");
  await page.locator("#archivo").setInputFiles(archivo);
  await capturar(page, `P3_subir_${nombre}.png`);
  await page.getByRole("button", { name: "Subir", exact: true }).click();

  // Con la sección ya publicada por otra prueba, P3 pregunta si reemplaza la carga (409). Se acepta.
  const reemplazar = page.getByRole("button", { name: "Sí, reemplazarla" });
  await expect(reemplazar.or(page.getByRole("heading", { level: 1, name: "Resultado de la carga" }))).toBeVisible();
  if (await reemplazar.isVisible()) await reemplazar.click();
}

test("docente410 sube el .csv inventado de la 410 y ve P4 sin hoja y el R-17", async ({ page }) => {
  await subirExportDeTexto(page, "docente410@example.invalid", EXPORT_CSV, "csv_410");

  // P4. Publicada, 11 de 11 filas aceptadas y una constancia sin hoja (US-34).
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("Publicada", { exact: true })).toBeVisible();
  await expect(page.getByText("11 filas leídas, 11 aceptadas y 0 rechazadas")).toBeVisible();
  await expect(page.getByRole("region", { name: "Constancia" })).toContainText("Sin hoja (export de texto)");
  await capturar(page, "P4_resultado_csv_410.png");

  // Descarga del R-17, después de declarar el análisis por indicador.
  await declararSiHaceFalta(page);
  const descarga = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar R-17" }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toMatch(/^R017_450002_410_2026-2.*\.xlsx$/);
  expect(readFileSync(await archivo.path()).subarray(0, 2).toString()).toBe("PK");
});

test("docente411 sube el .xls de texto inventado de la 411 y ve P4 sin hoja y el R-17", async ({ page }) => {
  test.skip(!hayClave("docente411@example.invalid"), "El archivo de contraseñas no trae la de docente411 (api_local.sh no se la asigna).");
  await subirExportDeTexto(page, "docente411@example.invalid", EXPORT_XLS, "xls_411");

  // P4. Publicada, 11 de 11 filas aceptadas y una constancia sin hoja (US-28 y US-34).
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("Publicada", { exact: true })).toBeVisible();
  await expect(page.getByText("11 filas leídas, 11 aceptadas y 0 rechazadas")).toBeVisible();
  await expect(page.getByRole("region", { name: "Constancia" })).toContainText("Sin hoja (export de texto)");
  await capturar(page, "P4_resultado_xls_411.png");

  await declararSiHaceFalta(page);
  const descarga = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar R-17" }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toMatch(/^R017_450002_411_2026-2.*\.xlsx$/);
  expect(readFileSync(await archivo.path()).subarray(0, 2).toString()).toBe("PK");
});
