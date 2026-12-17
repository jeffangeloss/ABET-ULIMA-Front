import { mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { simularApi } from "./api_simulada";

// Ronda 2, h0. P3 con el archivo corregido y guardado con el mismo nombre después de un error. Solo el navegador real
// reproduce ERR_UPLOAD_FILE_CHANGED, que jsdom no emite, así que la prueba de Vitest cubre el campo y esta cubre el envío.
// Datos inventados. La API es la simulada de e2e/api_simulada.ts, y el POST de la subida se redirige a un servidor local
// de esta prueba, porque con la respuesta simulada por el navegador el archivo nunca se lee y el fallo no aparece.

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

const DETAIL = "El archivo está protegido con contraseña. Guárdelo sin contraseña y súbalo.";

test("Elegir otra vez el archivo guardado con el mismo nombre lo sube sin decir que el servicio no respondió", async ({ page }) => {
  const carpeta = mkdtempSync(join(tmpdir(), "abet-p3-"));
  const archivo = join(carpeta, "sintetico_20261_5643_701.xlsx");
  writeFileSync(archivo, "contenido inventado con contraseña");
  const api = await simularApi(page, "docente701");
  const tamanos: number[] = [];
  const servidor = createServer((peticion, respuesta) => {
    let bytes = 0;
    peticion.on("data", (trozo: Buffer) => (bytes += trozo.length));
    peticion.on("end", () => {
      tamanos.push(bytes);
      respuesta.writeHead(422, { "content-type": "application/json" }).end(JSON.stringify({ detail: DETAIL }));
    });
  });
  await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  const puerto = (servidor.address() as AddressInfo).port;
  await page.route(/\/api\/secciones\/\d+\/cargas$/, (ruta) => ruta.continue({ url: `http://127.0.0.1:${puerto}/cargas` }));
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): el profesor llega a P13; estas pruebas parten de P2 y la abren por su fragmento.
  await page.goto("/#/secciones");
  await page.getByRole("listitem").filter({ hasText: "sección 701" }).getByRole("button", { name: "Subir export" }).click();

  async function elegir() {
    const [selector] = await Promise.all([page.waitForEvent("filechooser"), page.getByText("Elegir archivo", { exact: true }).click()]);
    await selector.setFiles(archivo);
  }
  await elegir();
  await page.getByRole("button", { name: "Subir", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(DETAIL);

  // El profesor corrige el archivo en Excel y lo guarda con el mismo nombre, con otra hora de modificación.
  writeFileSync(archivo, "contenido inventado ya corregido y sin contraseña");
  const luego = new Date(Date.now() + 5_000);
  utimesSync(archivo, luego, luego);

  await elegir();
  await page.getByRole("button", { name: "Subir", exact: true }).click();
  await expect.poll(() => tamanos.length).toBe(2);
  await expect(page.getByRole("alert")).toHaveText(DETAIL);
  await expect(page.getByText("El servicio no respondió")).toHaveCount(0);
  expect(tamanos[1]).toBeGreaterThan(tamanos[0]);
  expect(api.sinRespuesta).toEqual([]);
  servidor.close();
});
