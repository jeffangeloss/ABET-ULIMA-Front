import { expect, test } from "@playwright/test";
import { existsSync } from "node:fs";
import { ARCHIVO_CLAVES, capturar, ingresar, omitirProteccion } from "./comun";

// Humo de la spec 023, notas completas (T464, SC-135 y C-30), con US-289, US-291 y US-292 de los .feature del Back. Un
// profesor de prueba sube un export inventado con una sola celda de PI vacía cuando la regla 3 de su carrera
// (TRATO_SIN_EVIDENCIA) está en NO_SE_ADMITE. P3 muestra la línea nueva de «Antes de subir», y P4 publica la carga sin esa
// fila, con un solo rechazo de celda sin nivel y su consejo. Corre contra la API local de un clúster desechable con V1_20 y
// db/datos/regla_3_notas_completas.sql aplicados, o contra la vista previa de develop con datos inventados, nunca contra
// una URL real.
//
// Variables. URL_FRONT, ABET_CLAVES_ARCHIVO (líneas «correo clave», fuera de todo repositorio), CORREO_NOTAS (una cuenta
// inventada @example.invalid de un profesor), SECCION_NOTAS (el número de su sección), PERIODO_NOTAS (por omisión 2026-2)
// y EXPORT_NOTAS (la ruta del export inventado con una sola celda de PI vacía). Sin alguna de ellas, la prueba se salta.
// Solo datos inventados. La carga se publica una vez por sección, así que la prueba corre una vez por restablecimiento.

const CORREO = process.env.CORREO_NOTAS ?? "";
const SECCION = process.env.SECCION_NOTAS ?? "";
const PERIODO = process.env.PERIODO_NOTAS ?? "2026-2";
const EXPORT = process.env.EXPORT_NOTAS ?? "";
const ESPERA_API = 15_000;
const FALTAN = !(CORREO && SECCION && EXPORT && ARCHIVO_CLAVES && existsSync(EXPORT) && existsSync(ARCHIVO_CLAVES));

// Los textos esperados se escriben aquí, sin importarlos de src/servicios/ayudas.ts, para que el humo vea lo que lee el
// profesor y no lo que dice la constante (FR-195 y FR-196 de la spec 023).
const LINEA_NUEVA =
  "Cada estudiante lleva un nivel de 1 a 4 en cada PI. No escriba 0. Una celda vacía, un 0 o un nivel fuera de 1 a 4 puede dejar fuera la fila completa de ese estudiante.";
const CONSEJO = "Algunas filas traen una celda de PI sin nivel. Escriba el nivel de 1 a 4 de cada estudiante en cada PI.";
// La frase vieja se arma por partes para que este archivo no la copie.
const FRASE_VIEJA = ["deje su", "celda vacía"].join(" ");
// FR-194. La fila y el primer PI vacío, y «también de» los otros PI del plan cuando el plan tiene más de uno.
const MENSAJE = /^Fila \d+, PI \d+\.\d+, celda sin nivel\. La fila completa queda fuera(, también de \d+\.\d+((, | y )\d+\.\d+)*)?\.$/;

test.skip(FALTAN, "Faltan CORREO_NOTAS, SECCION_NOTAS, EXPORT_NOTAS o ABET_CLAVES_ARCHIVO.");

test.beforeEach(async ({ context }) => {
  await omitirProteccion(context);
});

test("Una celda de PI vacía deja fuera su fila, y P4 da el rechazo y su consejo", async ({ page }) => {
  // Solo cuentas inventadas, porque la prueba escribe una carga.
  expect(CORREO.toLowerCase().endsWith("@example.invalid"), "CORREO_NOTAS debe ser de example.invalid").toBe(true);

  await ingresar(page, CORREO);
  const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: `sección ${SECCION}, ${PERIODO}` });
  await expect(tarjeta).toHaveCount(1);
  await tarjeta.getByRole("button", { name: "Subir export" }).click();

  // US-292. P3 pide un nivel en cada PI y ya no aconseja dejar la celda vacía.
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  const antes = page.getByRole("region", { name: "Antes de subir" });
  await expect(antes.getByRole("listitem").filter({ hasText: LINEA_NUEVA })).toHaveCount(1);
  await expect(antes).not.toContainText(FRASE_VIEJA);
  await capturar(page, "P3_notas_completas.png");
  await page.locator("#archivo").setInputFiles(EXPORT);
  await page.getByRole("button", { name: "Subir", exact: true }).click();

  // US-289 y US-291. La carga se publica con el resto de la sección, y la fila de la celda vacía queda en la tabla de
  // rechazos con su mensaje y el consejo de la celda sin nivel.
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible({ timeout: ESPERA_API });
  await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
  const tabla = page.getByRole("table", { name: "Filas rechazadas" });
  await expect(tabla).toBeVisible();
  const conMensaje = tabla.getByRole("cell").filter({ hasText: MENSAJE });
  await expect(conMensaje).toHaveCount(1);
  await expect(tabla.getByRole("cell").filter({ hasText: /celda sin nivel/ })).toHaveCount(1);
  await expect(page.getByText(`Qué corregir. ${CONSEJO}`, { exact: true })).toBeVisible();
  await expect(page.getByText(/^Qué corregir\./)).toHaveCount(1);
  await capturar(page, "P4_notas_completas.png");
});
