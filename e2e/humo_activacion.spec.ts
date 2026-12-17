import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { activarEnPantalla, capturar, generarEnlaces, ingresarConClave } from "./comun";
import { exigirDireccionLocal } from "./humo_activacion_local";

// Escenarios @playwright de specs/018-activacion-por-enlace/aceptacion/humo_activacion.feature del Back (US-174). Cada prueba
// lleva el título de su escenario. El humo recorre el enlace de punta a punta en local: la API de scripts/api_local.sh
// --sin-https del Back en el puerto 8000 con su base desechable y Vite en el 5173 (npx vite --port 5173), nunca el 8765 ni el
// 5183. Cada prueba genera su enlace con generar_enlaces.py --local (BACK_DIR apunta al Back, si no es la carpeta hermana),
// que anula los pendientes de la cuenta. Solo datos inventados: las cuentas son @example.invalid y las contraseñas, valores
// de prueba que solo viven en la base desechable. Se corre con `npx playwright test --project=activacion`, y la traza, la
// captura y el video quedan apagados porque la página trae el enlace y los campos de contraseña.

const PROFESOR = "docente410@example.invalid";
const COORDINACION = "coordinacion@example.invalid";
// Las dos contraseñas nacen en cada corrida, con 19 caracteres, y no quedan escritas en el repositorio.
const CONTRASENA = `Prueba-${randomBytes(9).toString("base64url")}`;
const ANTERIOR = `Prueba-${randomBytes(9).toString("base64url")}`;
const ESPERA = 20_000;
const MSG_NO_SIRVE =
  "Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.";

test.use({ trace: "off", screenshot: "off", video: "off" });

test.beforeAll(({}, info) => {
  // El humo se detiene antes de abrir el navegador si la dirección base no es local.
  exigirDireccionLocal(String(info.project.use.baseURL ?? ""));
});

const titulo = (page: Page, nombre: string | RegExp) => page.getByRole("heading", { level: 1, name: nombre });

/** Abre la dirección del archivo, que cambia solo el fragmento si la página ya estaba en «/». */
async function abrir(page: Page, fragmento: string) {
  await page.goto(`/${fragmento}`);
  await expect(titulo(page, "Activar cuenta")).toBeVisible();
}

/** Fija una contraseña por la ruta 27 con el enlace dado. La sesión que abre queda en el navegador de la prueba. */
async function activarPorApi(page: Page, fragmento: string, contrasena: string) {
  const respuesta = await page.request.post("/api/activacion", { data: { token: fragmento.replace("#/activar/", ""), contrasena } });
  expect(respuesta.status(), "activación por la API para dejar una contraseña conocida").toBe(200);
}

test.describe("US-174 · Un humo recorre el enlace de punta a punta en local", () => {
  test("El profesor abre su enlace, activa, entra y vuelve a ingresar", async ({ page }) => {
    const { [PROFESOR]: fragmento } = generarEnlaces([PROFESOR]);
    await abrir(page, fragmento);
    await expect.poll(() => new URL(page.url()).hash).toBe("#/activar");
    await expect(page.getByText(PROFESOR)).toBeVisible();
    await capturar(page, "P11_vigente.png");
    await activarEnPantalla(page, CONTRASENA);
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(titulo(page, "Ingreso")).toBeVisible();
    await ingresarConClave(page, PROFESOR, CONTRASENA);
  });

  test("El mismo enlace no sirve una segunda vez", async ({ page }) => {
    const { [PROFESOR]: fragmento } = generarEnlaces([PROFESOR]);
    await abrir(page, fragmento);
    await activarEnPantalla(page, CONTRASENA);
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
    await page.goto(`/${fragmento}`);
    await expect(page.getByRole("alert")).toHaveText(MSG_NO_SIRVE);
    await expect(page.getByLabel("Contraseña nueva", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel("Repita la contraseña", { exact: true })).toHaveCount(0);
    await capturar(page, "P11_no_sirve.png");
  });

  test("La cuenta COORDINADOR llega a su pantalla", async ({ page }) => {
    const { [COORDINACION]: fragmento } = generarEnlaces([COORDINACION]);
    await abrir(page, fragmento);
    await activarEnPantalla(page, CONTRASENA);
    await expect(titulo(page, /^Avance/)).toBeVisible({ timeout: ESPERA });
    await expect(titulo(page, "Mi siguiente paso")).toHaveCount(0);
  });

  test("Quien ya tenía contraseña la reemplaza y la vieja deja de servir", async ({ page, browser, baseURL }) => {
    // La contraseña vieja y su sesión abierta en el navegador salen de un primer enlace, activado por la API.
    await activarPorApi(page, generarEnlaces([PROFESOR])[PROFESOR], ANTERIOR);
    const cookiesViejas = await page.context().cookies();
    await page.goto("/");
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
    const { [PROFESOR]: fragmento } = generarEnlaces([PROFESOR]);
    await abrir(page, fragmento);
    await activarEnPantalla(page, CONTRASENA);
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
    await expect(page.getByText(PROFESOR)).toBeVisible();
    // La sesión anterior ya no sirve.
    const anterior = await browser.newContext({ baseURL });
    await anterior.addCookies(cookiesViejas);
    expect((await anterior.request.get("/api/sesion")).status()).toBe(401);
    await anterior.close();
    // La contraseña vieja deja de servir y la nueva entra.
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(titulo(page, "Ingreso")).toBeVisible();
    await page.getByLabel("Correo").fill(PROFESOR);
    await page.getByLabel("Contraseña", { exact: true }).fill(ANTERIOR);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByRole("alert")).toHaveText("Correo o contraseña incorrectos.");
    await page.getByLabel("Contraseña", { exact: true }).fill(CONTRASENA);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
  });

  test("Con la sesión de otra cuenta abierta el enlace activa la cuenta que corresponde", async ({ page, browser, baseURL }) => {
    await activarPorApi(page, generarEnlaces([COORDINACION])[COORDINACION], ANTERIOR);
    const cookiesDeCoordinacion = await page.context().cookies();
    await page.goto("/");
    await expect(titulo(page, /^Avance/)).toBeVisible({ timeout: ESPERA });
    const { [PROFESOR]: fragmento } = generarEnlaces([PROFESOR]);
    await abrir(page, fragmento);
    // P11 no muestra nada de la sesión abierta: ni su correo, ni el menú, ni «Salir».
    await expect(page.getByText(COORDINACION)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Salir" })).toHaveCount(0);
    await activarEnPantalla(page, CONTRASENA);
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
    await expect(page.getByText(PROFESOR)).toBeVisible();
    const anterior = await browser.newContext({ baseURL });
    await anterior.addCookies(cookiesDeCoordinacion);
    expect((await anterior.request.get("/api/sesion")).status()).toBe(401);
    await anterior.close();
  });

  test("Ninguna petición lleva el token en su dirección y la barra lo pierde", async ({ page }) => {
    const { [PROFESOR]: fragmento } = generarEnlaces([PROFESOR]);
    const token = fragmento.replace("#/activar/", "");
    const peticiones: { url: string; metodo: string; referer: string | undefined; cuerpo: string | null }[] = [];
    page.on("request", (r) => peticiones.push({ url: r.url(), metodo: r.method(), referer: r.headers()["referer"], cuerpo: r.postData() }));
    await abrir(page, fragmento);
    await expect(page.getByText(PROFESOR)).toBeVisible();
    // Al recargar sobre «#/activar» no queda token y la pantalla lo dice.
    await page.reload();
    await expect(page.getByRole("alert")).toHaveText("Para activar su cuenta, abra otra vez el enlace desde su correo.");
    // Con el enlace otra vez, la activación lleva el token solo en el cuerpo.
    await page.goto(`/${fragmento}`);
    await expect(page.getByText(PROFESOR)).toBeVisible();
    await activarEnPantalla(page, CONTRASENA);
    await expect(titulo(page, "Mi siguiente paso")).toBeVisible({ timeout: ESPERA });
    for (const p of peticiones) {
      expect(p.url.includes(token), `la dirección de ${p.metodo} ${new URL(p.url).pathname} no lleva el token`).toBe(false);
      expect((p.referer ?? "").includes(token), `el Referer de ${p.metodo} ${new URL(p.url).pathname} no lleva el token`).toBe(false);
    }
    for (const ruta of ["/api/activacion/consulta", "/api/activacion"]) {
      const de = peticiones.filter((p) => new URL(p.url).pathname === ruta && p.metodo === "POST");
      expect(de.length, `peticiones a ${ruta}`).toBeGreaterThan(0);
      for (const p of de) expect(JSON.parse(p.cuerpo ?? "{}").token, `el cuerpo de ${ruta} lleva el token`).toBe(token);
    }
  });

  test("Con un Back sin la ruta 26 el humo ve el error de red y no rompe el ingreso", async ({ page }) => {
    await page.route("**/api/activacion/consulta", (ruta) =>
      ruta.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ detail: "Not Found" }) }),
    );
    await page.goto("/#/activar/token-cualquiera");
    await expect(page.getByRole("alert")).toHaveText("No se pudo comprobar el enlace. Intente de nuevo.");
    await expect(page.getByRole("button", { name: "Intentar de nuevo" })).toBeVisible();
    await capturar(page, "P11_sin_ruta_26.png");
    // La pantalla de ingreso sigue funcionando.
    await page.goto("/#/ingreso");
    await expect(titulo(page, "Ingreso")).toBeVisible();
    await expect(page.getByLabel("Correo")).toBeVisible();
  });

  test("El humo se niega a correr contra una dirección que no es local", () => {
    expect(() => exigirDireccionLocal("https://abet-ulima-front.vercel.app")).toThrow(/solo corre en local/);
    expect(() => exigirDireccionLocal("http://localhost:8765")).toThrow(/8765/);
    expect(() => exigirDireccionLocal("http://localhost:5183")).toThrow(/5183/);
  });
});
