import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARCHIVO_CLAVES, ingresar, omitirProteccion } from "./comun";

// Humo de SC-155 (enmienda del 2026-12-15 de J-196 de la spec 024, T610), con el escenario @playwright «El humo con el análisis sin
// declarar muestra el rechazo y lleva a P12» de pantalla_zip_por_so_en_p7.feature. Corre contra la API local de
//   HUMO_024_SIN_DECLARAR=1 bash scripts/api_local.sh --sin-https --humo-024
// del Back, que siembra el curso 999001 de 2026-2 como el humo de e2e/humo_zip_por_so.spec.ts pero sin declarar el análisis del
// curso, y contra el Vite que levanta playwright.config.ts. Con la siembra declarada este humo falla, y el otro falla con esta, así
// que cada uno corre con su propia API. Variables: ABET_CLAVES_ARCHIVO y DIR_HUMO (capturas, por omisión notas_spec024/humo/ junto a
// los repositorios). No descarga ningún archivo. Solo datos inventados.

const ASIGNATURA = "999001";
const CUENTA = "coordinacion.curso@example.invalid";
const MOTIVO =
  "El .zip del SO 4 necesita el R-18 del curso. Falta declarar el análisis del curso. Declárelo en la página del R-18 antes de descargar.";
const CAPTURAS = process.env.DIR_HUMO ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../notas_spec024/humo");

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test.beforeAll(() => {
  expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
  mkdirSync(CAPTURAS, { recursive: true });
});

test("El humo con el análisis sin declarar muestra el rechazo y lleva a P12", async ({ page }) => {
  const descargas: string[] = [];
  page.on("download", (d) => descargas.push(d.suggestedFilename()));
  await ingresar(page, CUENTA, "Avance del registro del curso");
  const bloque = page.getByRole("region", { name: new RegExp(`^${ASIGNATURA} `) });
  await expect(bloque).toHaveCount(1);
  await expect(bloque).toContainText("3 de 3 secciones con R-17 listo.");

  const boton = bloque.getByRole("button", { name: "Descargar el .zip del SO 4" });
  const respuesta = page.waitForResponse((r) => r.url().includes("/api/resumen-curso/r17.zip"));
  await boton.click();
  const pedido = await respuesta;
  expect(new URL(pedido.url()).searchParams.get("so"), "so de la ruta 19").toBe("4");
  expect(pedido.status()).toBe(409);
  expect(pedido.headers()["x-abet-r18"], "X-ABET-R18").toBe("SIN_DECLARAR");
  expect(pedido.headers()["content-disposition"], "Content-Disposition").toBeUndefined();

  // P7 escribe el detail sin reescribirlo, el botón del SO vuelve a estar disponible y no se guarda ningún archivo. Cambio del
  // 2026-12-18 (spec 025, AD-476 y J-215): ya no sale un botón bajo el error. La salida es el «Ver el R-18 del curso» fijo de la
  // cabecera de la tarjeta (FR-347), y la tarjeta trae uno solo.
  await expect(bloque.getByRole("alert")).toHaveText(MOTIVO);
  await expect(boton).toBeEnabled();
  const ir = bloque.getByRole("button", { name: "Ver el R-18 del curso" });
  await expect(ir).toHaveCount(1);
  await expect(ir).toBeVisible();
  await expect(ir).toHaveAccessibleDescription(new RegExp(`^${ASIGNATURA} `));
  for (const ancho of [1100, 375]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await expect(ir).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `sin desplazamiento a lo ancho a ${ancho} px`).toBe(true);
    await page.screenshot({ path: path.join(CAPTURAS, `P7_zip_sin_declarar_${ancho}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1100, height: 900 });
  expect(descargas, "archivos guardados").toEqual([]);

  // «Ver el R-18 del curso» se abre con el teclado y lleva a P12 del mismo curso.
  await ir.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`#/r18\\?asignatura=${ASIGNATURA}$`));
  await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso" })).toBeVisible();
  await page.screenshot({ path: path.join(CAPTURAS, "P12_desde_P7_sin_declarar_1100.png"), fullPage: true });
  expect(descargas, "archivos guardados").toEqual([]);
});
