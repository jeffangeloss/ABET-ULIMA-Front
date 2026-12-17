import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { ARCHIVO_CLAVES, capturar, clasificarTodo, comprobarPestañasCompletas, elegirPi, ingresar, irAMisSecciones, omitirProteccion } from "./comun";

// Humo de la guía del profesor de Ambiental (spec 013, T041, US-118 y SC-004). Con un export inventado de un curso de
// Ambiental, el profesor sube en P2, declara el análisis en P4 y descarga un R-17 PROVISIONAL, que es lo que la guía
// (docs/capacitacion/guia_ambiental.md) le pide. Corre solo contra la API local de un clúster desechable y el Vite que
// levanta playwright.config.ts, o contra la vista previa de develop con datos inventados, nunca contra una URL real.
//
// Variables. URL_FRONT, ABET_CLAVES_ARCHIVO (líneas «correo clave», fuera de todo repositorio), CORREO_AMBIENTAL (una
// cuenta inventada @example.invalid de un profesor de Ambiental), SECCION_AMBIENTAL (el número de su sección en
// 2026-2) y EXPORT_AMBIENTAL (la ruta del export inventado de esa sección). Sin alguna de ellas, la prueba se salta.
// Solo datos inventados. La carga se publica una vez por sección, así que la prueba corre una vez por restablecimiento.

const CORREO = process.env.CORREO_AMBIENTAL ?? "";
const SECCION = process.env.SECCION_AMBIENTAL ?? "";
const EXPORT = process.env.EXPORT_AMBIENTAL ?? "";
const PERIODO = "2026-2";
const ESPERA_API = 15_000;
const FALTAN = !(CORREO && SECCION && EXPORT && ARCHIVO_CLAVES && existsSync(EXPORT) && existsSync(ARCHIVO_CLAVES));

test.skip(FALTAN, "Faltan CORREO_AMBIENTAL, SECCION_AMBIENTAL, EXPORT_AMBIENTAL o ABET_CLAVES_ARCHIVO.");

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test("El profesor de Ambiental sube su export, declara y descarga un R-17 PROVISIONAL", async ({ page }) => {
  // Solo cuentas inventadas, porque la prueba escribe una carga.
  expect(CORREO.toLowerCase().endsWith("@example.invalid"), "CORREO_AMBIENTAL debe ser de example.invalid").toBe(true);

  await ingresar(page, CORREO);
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada es P13 «Mi siguiente paso»; se abre P2 «Mis secciones» antes de buscar la tarjeta.
  await irAMisSecciones(page);
  const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: `sección ${SECCION}, ${PERIODO}` });
  await expect(tarjeta).toHaveCount(1);
  await tarjeta.getByRole("button", { name: "Subir export" }).click();

  // P3 pide una columna por PI con el nombre que la guía enseña.
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Antes de subir" })).toContainText(/En Blackboard, una columna por Indicador de Desempeño \(PI\), con (el nombre|los nombres) ABET SO\d+\.\d+/);
  await page.locator("#archivo").setInputFiles(EXPORT);
  await page.getByRole("button", { name: "Subir", exact: true }).click();

  // P4 con la carga publicada y la franja provisional.
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
  const comoVa = page.getByRole("region", { name: "Cómo va su sección" });
  // P4 pide los indicadores y el análisis en dos peticiones consecutivas.
  await expect(comoVa).toBeVisible({ timeout: ESPERA_API });
  await expect(comoVa).toContainText("Resultados provisionales.");
  await expect(comoVa).toContainText("Las reglas de la carrera");
  await expect(comoVa).not.toContainText("No usar como evidencia oficial");

  // Declarar va antes de descargar.
  await expect(page.getByRole("button", { name: "Descargar R-17" })).toBeDisabled();
  await expect(page.getByText("El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.")).toBeVisible();
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  const bloques = analisis.locator("[data-pi]");
  const total = await bloques.count();
  expect(total, "al menos un PI en el análisis").toBeGreaterThan(0);
  // Spec 017, T054. Una categoría en la causa y otra en la acción de cada PI, antes de los textos.
  await clasificarTodo(analisis);
  for (let i = 0; i < total; i++) {
    const bloque = await elegirPi(analisis, (await bloques.nth(i).getAttribute("data-pi"))!);
    const campos = bloque.getByRole("textbox");
    if (await campos.count() === 0) continue;
    await campos.nth(0).fill("Causa inventada de la prueba de Ambiental.");
    await campos.nth(1).fill("Acción inventada de la prueba de Ambiental.");
  }
  await analisis.getByRole("textbox").last().blur();
  await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
  await capturar(page, "P4_ambiental_provisional.png");
  await comprobarPestañasCompletas(analisis);
  await analisis.getByRole("button", { name: "Guardar declaración" }).click();
  await expect(analisis.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible({ timeout: ESPERA_API });

  const descarga = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar R-17" }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toMatch(/^R017_\d+_\d+_2026-2.*_PROVISIONAL\.xlsx$/);
  expect(readFileSync(await archivo.path()).subarray(0, 2).toString()).toBe("PK");
});
