import { expect, test, type Browser, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { anchoDeLaPagina, capturar, clave, exportInventado, exportsFaltantes, guardaDeLocalhost, ingresar, irAMisSecciones } from "./comun";
import { comoUsuario, declararR17, LLEGADA_COORDINACION, subirCarga } from "./humo_r18_oficial";

// Spec 028, T974 (ABET-17). Humo de la entrega 1 de los avisos y los recordatorios con la API real del Back y el build del Front, a 375x812 y a
// 1100 px. Corre solo con HUMO_028=1 sobre `bash scripts/api_local.sh --sin-https --humo-025` recién arrancada del Back (develop 5ecd190 o
// posterior) y después de `bash e2e/humo_028_preparar.sh`, que suma e2e/humo_028_siembra.sql: 999001 con tres secciones de tres docentes, 999001
// también en IND-2026 con direccion.ind@, y 2026-1 con una sección de 999004 para direccion.doble@. El Front es `vite build` + `vite preview` en el
// 5173. Nunca contra Preview, Production ni localhost:5432. Las contraseñas salen de ABET_CLAVES_ARCHIVO. SOCKET_028 es la carpeta del socket del
// clúster desechable (la que imprime api_local.sh en «Dueño de la base»): el humo cambia ahí lo que la pantalla no puede cambiar, como el día
// de una fecha vencida, y nada más. Todo es inventado.
//
// Los escenarios van en orden y comparten lo que dejan en la base, así que corren juntos y una sola vez por base recién arrancada.
const HUMO = process.env.HUMO_028 === "1";
if (HUMO) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
}
const SOCKET = process.env.SOCKET_028 ?? "";
const CELULAR = { width: 375, height: 812 };
const ESCRITORIO = { width: 1100, height: 900 };

const DIRECCION_AMB = "direccion.amb@example.invalid";
const DIRECCION_IND = "direccion.ind@example.invalid";
const DIRECCION_DOBLE = "direccion.doble@example.invalid";
const COORDINACION_CURSO = "coordinacion.curso@example.invalid";
const COORDINACION_OTRA = "coordinacion.otra@example.invalid";
const PROFESOR_901 = "profesor.901@example.invalid";
const PROFESOR_902 = "profesor.902@example.invalid";
const PROFESOR_999002 = "profesor.999002@example.invalid";
const EXPORT_999001_901 = exportInventado("EXPORT_022_999001_901", "humo_022_999001_901.xlsx");
const EXPORT_999002_901 = exportInventado("EXPORT_022_999002_901", "humo_022_999002_901.xlsx");
const TEXTOS = { causa: "Las prácticas guiadas se hicieron cada semana.", accion: "Mantener las prácticas guiadas." };

// --- La base desechable y el día de Lima ---------------------------------------------------------------------------------------------

/** Una consulta con el dueño de la base desechable, por su socket Unix. Se niega si SOCKET_028 no es la carpeta de un clúster desechable. */
function sql(consulta: string): string {
  if (!/^\/.*\/abet_pg_[A-Za-z0-9]+$/.test(SOCKET)) throw new Error("SOCKET_028 no es la carpeta del socket de un clúster desechable.");
  return execFileSync(process.env.PSQL_028 ?? "psql", ["-X", "-q", "-At", "-h", SOCKET, "-p", "54329", "-U", "postgres", "-d", "abet_local", "-c", consulta], { encoding: "utf8" }).trim();
}

interface Dia { iso: string; dia: number; mes: number; anio: number; escrita: string }
/** El día de Lima de hoy más `dias`, con la forma 30/12/2026 que escribe el Front. */
function diaDeLima(dias = 0): Dia {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [a, m, d] = hoy.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + dias));
  const [anio, mes, dia] = [f.getUTCFullYear(), f.getUTCMonth() + 1, f.getUTCDate()];
  const dd = String(dia).padStart(2, "0");
  const mm = String(mes).padStart(2, "0");
  return { iso: `${anio}-${mm}-${dd}`, dia, mes, anio, escrita: `${dd}/${mm}/${anio}` };
}

// --- Lo que se mira en cada pantalla -----------------------------------------------------------------------------------------------------

const campana = (page: Page) => page.getByRole("button", { name: /^Avisos(, \d+ sin leer)?$/ });
const principal = (page: Page) => page.getByRole("main");
const menu = (page: Page) => page.getByRole("navigation", { name: "Menú principal" });
const panel = (page: Page) => page.getByRole("region", { name: "Avisos" });

async function irAlAvance(page: Page) {
  await menu(page).getByRole("button", { name: /^Avance del registro/ }).click();
  await expect(principal(page).getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
}

const HOY = () => diaDeLima(0).escrita;
const CUENTA_DE_P13 = (page: Page) => menu(page).getByRole("button", { name: /^Mi siguiente paso/ }).locator("[data-conteo]");

/** Espera a que P13 termine de cargar y devuelve su huella: los títulos y botones en orden, las marcas «Ahora», los botones principales y el conteo del menú. */
async function huellaDeP13(page: Page) {
  await expect(principal(page).getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
  await expect(principal(page).getByText("Cargando su siguiente paso")).toHaveCount(0);
  await expect(principal(page).locator("article, section").first()).toBeVisible();
  return page.evaluate(() => {
    const m = document.querySelector("main")!;
    const nombres = [...m.querySelectorAll("h2, h3, button, a")].map((e) => (e.textContent ?? "").trim());
    const ahora = [...m.querySelectorAll("[data-marca]")].filter((e) => /^Ahora$/.test((e.textContent ?? "").trim())).length;
    const principales = [...m.querySelectorAll('[class~="bg-institucional"]')].filter((e) => !(e as HTMLButtonElement).disabled).length;
    const conteo = document.querySelector("nav [data-conteo]")?.textContent ?? "";
    return { nombres, ahora, principales, conteo };
  });
}

/** Lo que dice la campana: su nombre accesible y si lleva número a la vista. */
async function nombreDeLaCampana(page: Page): Promise<string> {
  return (await campana(page).getAttribute("aria-label")) ?? "";
}

/** Borra recordatorios y fechas de la base desechable, para repetir los escenarios de antes de declarar durante el desarrollo del humo. */

/** Anota cada valor que toma el nombre accesible de la campana, desde que se carga la página. Se instala antes de ingresar. */
async function observarLaCampana(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __campana: string[] };
    w.__campana = [];
    const anotar = () => {
      const c = [...document.querySelectorAll("header button, banner button, button")].find((b) => /^Avisos(, \d+ sin leer)?$/.test(b.getAttribute("aria-label") ?? ""));
      const v = c?.getAttribute("aria-label") ?? null;
      if (v !== null && w.__campana[w.__campana.length - 1] !== v) w.__campana.push(v);
    };
    new MutationObserver(anotar).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-label"] });
    anotar();
  });
}
const valoresDeLaCampana = (page: Page) => page.evaluate(() => (window as unknown as { __campana: string[] }).__campana);

/** Ningún texto de la pantalla trae un correo ni el nombre de otra cuenta (FR-364 y «Lo que no se hace» de avisos.md). */
async function sinDatosDeOtraCuenta(page: Page, propio: string, donde: string) {
  const texto = await page.locator("body").innerText();
  const ajenos = (texto.match(/[\w.+-]+@[\w.-]+/g) ?? []).filter((c) => c !== propio);
  expect.soft(ajenos, `${donde}: ningún correo de otra cuenta`).toEqual([]);
  expect.soft(texto, `${donde}: ningún nombre de persona`).not.toMatch(/Luis Prueba|Claudia/);
}

const ARCHIVO_BASE = path.join(os.tmpdir(), "humo_028_linea_base.json");
type Huella = Awaited<ReturnType<typeof huellaDeP13>>;
/** La línea base vive en un archivo temporal: Playwright reinicia el trabajador tras un fallo y la memoria del módulo se perdería. */
const LINEA_BASE = new Proxy({} as Record<string, Huella>, {
  get: (_o, clave: string) => (existsSync(ARCHIVO_BASE) ? (JSON.parse(readFileSync(ARCHIVO_BASE, "utf8")) as Record<string, Huella>)[clave] : undefined),
  set: (_o, clave: string, valor: Huella) => {
    const actual = existsSync(ARCHIVO_BASE) ? (JSON.parse(readFileSync(ARCHIVO_BASE, "utf8")) as Record<string, Huella>) : {};
    actual[clave] = valor;
    writeFileSync(ARCHIVO_BASE, JSON.stringify(actual));
    return true;
  },
});

/** Ninguna página se desplaza a lo ancho. */
async function sinDesplazamientoLateral(page: Page, donde: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect.soft(scrollWidth, `${donde}: sin desplazamiento lateral`).toBeLessThanOrEqual(clientWidth);
}

/** Pone la fecha de la carrera con el formulario de P7 (tres select) y espera el texto de la fecha en la tarjeta. */
async function fijarFecha(page: Page, tarjeta: ReturnType<Page["locator"]>, d: Dia, cambiar = false) {
  await tarjeta.getByRole("button", { name: cambiar ? "Cambiar fecha límite" : "Fijar fecha límite", exact: true }).click();
  await tarjeta.getByLabel("Día").selectOption(String(d.dia));
  await tarjeta.getByLabel("Mes").selectOption(String(d.mes));
  await tarjeta.getByLabel("Año").selectOption(String(d.anio));
  await tarjeta.getByRole("button", { name: "Guardar fecha", exact: true }).click();
}

test.describe("T974 · Humo de los avisos y los recordatorios (entrega 1)", () => {
  test.skip(!HUMO, "Corre solo con HUMO_028=1 sobre la API local recién arrancada con --humo-025 y preparada con e2e/humo_028_preparar.sh.");
  test.describe.configure({ timeout: 240_000 });
  test.use({ actionTimeout: 15_000 });

  test.beforeAll(() => {
    expect(process.env.ABET_CLAVES_ARCHIVO ?? "", "falta ABET_CLAVES_ARCHIVO").not.toBe("");
    const faltan = exportsFaltantes([["EXPORT_022_999001_901", EXPORT_999001_901], ["EXPORT_022_999002_901", EXPORT_999002_901]], existsSync);
    expect(faltan, "faltan exports inventados").toBeNull();
  });

  // La base debe estar recién arrancada (una carga o una declaración no se borran). Es un escenario y no un beforeAll, porque Playwright repite
  // el beforeAll al reiniciar el trabajador tras un fallo y el resto de la corrida fallaría por un motivo ajeno.
  test("0 · La base desechable está recién arrancada y sembrada", async () => {
    rmSync(ARCHIVO_BASE, { force: true });
    expect(sql("select count(*) from abet.recordatorio"), "sin recordatorios").toBe("0");
    expect(sql("select count(*) from abet.carga"), "sin cargas").toBe("0");
    expect(sql("select count(*) from abet.fecha_limite_carrera"), "sin fechas").toBe("0");
    expect(sql("select count(*) from acceso.usuario_autorizado where correo in ('direccion.ind@example.invalid','profesor.903@example.invalid')"), "sembrada con e2e/humo_028_preparar.sh").toBe("2");
  });

  // --- 0. Línea base: P13 sin fecha ni recordatorio ------------------------------------------------------------------------------------
  // La huella de P13 de tres cuentas antes de que exista una fecha o un recordatorio. Los escenarios del final comparan con ella (SC-158 y FR-282).
  for (const [clave, correo, vista] of [["901", PROFESOR_901, ESCRITORIO], ["902", PROFESOR_902, ESCRITORIO], ["999002", PROFESOR_999002, CELULAR]] as const) {
    test(`0 · P13 de ${correo.split("@")[0]} sin fecha ni recordatorio, línea base a ${vista.width} px`, async ({ browser, baseURL }) => {
      await comoUsuario(browser, baseURL, correo, "Mi siguiente paso", async (page) => {
        LINEA_BASE[clave] = await huellaDeP13(page);
        expect(LINEA_BASE[clave].ahora, "una marca «Ahora»").toBe(1);
        expect(LINEA_BASE[clave].principales, "un botón principal").toBe(1);
        expect(await nombreDeLaCampana(page), "la campana sin avisos no lleva número").toBe("Avisos");
        await expect(principal(page)).not.toContainText(/fecha límite|recordó/i);
        await capturar(page, `0_p13_${clave}_sin_avisos_${vista.width}.png`);
      }, vista);
    });
  }

  // --- 1. La carrera fija la fecha ------------------------------------------------------------------------------------------------------
  test("1a · La coordinación de la carrera fija la fecha límite del registro a 1100 px", async ({ browser, baseURL }) => {
    const en10 = diaDeLima(10);
    await comoUsuario(browser, baseURL, DIRECCION_AMB, LLEGADA_COORDINACION, async (page) => {
      await irAlAvance(page);
      const tarjeta = page.locator('[data-componente="fecha-limite"]');
      await expect(tarjeta).toHaveCount(1);
      await expect(tarjeta.getByRole("heading", { level: 3, name: "Fecha límite del registro" })).toBeVisible();
      await expect(tarjeta.getByText("La fecha límite solo recuerda. No bloquea ninguna carga ni declaración.")).toBeVisible();
      await expect(tarjeta.getByRole("button", { name: "Quitar fecha" })).toHaveCount(0);
      await capturar(page, "1a_carrera_sin_fecha_1100.png");
      await fijarFecha(page, tarjeta, en10);
      await expect(tarjeta.locator("[data-fecha]")).toHaveText(en10.escrita);
      await expect(tarjeta.getByRole("button", { name: "Cambiar fecha límite" })).toBeVisible();
      await expect(tarjeta.getByRole("button", { name: "Quitar fecha" })).toBeVisible();
      await expect(tarjeta.getByRole("heading", { level: 3 })).toBeFocused();
      await capturar(page, "1a_carrera_con_fecha_1100.png");
      expect(sql(`select to_char(fecha,'YYYY-MM-DD') from abet.fecha_limite_carrera f join abet.carrera c using (carrera_id) where c.codigo='AMB'`)).toBe(en10.iso);
    }, ESCRITORIO);
  });

  test("1b · La tarjeta de la fecha de la carrera a 375 px", async ({ browser, baseURL }) => {
    const en10 = diaDeLima(10);
    await comoUsuario(browser, baseURL, DIRECCION_AMB, LLEGADA_COORDINACION, async (page) => {
      await irAlAvance(page);
      const tarjeta = page.locator('[data-componente="fecha-limite"]');
      await expect(tarjeta.locator("[data-fecha]")).toHaveText(en10.escrita);
      for (const nombre of ["Cambiar fecha límite", "Quitar fecha"]) {
        const caja = await tarjeta.getByRole("button", { name: nombre }).boundingBox();
        expect(caja!.height, `«${nombre}» mide 44 px o más`).toBeGreaterThanOrEqual(44);
        expect(caja!.x + caja!.width, `«${nombre}» cabe a 375 px`).toBeLessThanOrEqual(376);
      }
      await tarjeta.getByRole("button", { name: "Cambiar fecha límite" }).click();
      await expect(tarjeta.getByLabel("Día")).toBeFocused();
      await capturar(page, "1b_carrera_formulario_375.png");
      await tarjeta.getByRole("button", { name: "Cancelar" }).click();
      await expect(tarjeta.getByRole("button", { name: "Cambiar fecha límite" })).toBeFocused();
      await sinDesplazamientoLateral(page, "P7 de la carrera");
      await capturar(page, "1b_carrera_con_fecha_375.png");
    }, CELULAR);
  });

  // --- 1c. La coordinación del curso lee la fecha y envía a una sección, a varias y a un curso de una --------------------------------------
  let pestanaB: Page | null = null;
  let pestanaC: Page | null = null;
  test("1c · La coordinación del curso lee la fecha y envía el recordatorio a una sección y a varias, a 1100 px", async ({ browser, baseURL }) => {
    const en10 = diaDeLima(10);
    // Dos pestañas más de la misma cuenta, abiertas antes de cualquier envío, para los 409 del escenario 3: la B envía a una sección y la C a varias.
    for (const [nombre, boton] of [["B", "Enviar recordatorio a la sección 903"], ["C", "Enviar recordatorio a 3 secciones"]] as const) {
      const contexto = await browser.newContext({ baseURL, viewport: ESCRITORIO });
      const pestana = await contexto.newPage();
      await ingresar(pestana, COORDINACION_CURSO);
      await irAlAvance(pestana);
      await expect(pestana.getByRole("button", { name: boton, exact: true })).toBeVisible();
      if (nombre === "B") pestanaB = pestana;
      else pestanaC = pestana;
    }

    await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
      const huella = await huellaDeP13(page);
      expect(huella.nombres.join("|"), "la coordinación que dicta no se recuerda a sí misma").not.toMatch(/recordó/);
      await irAlAvance(page);
      const c1 = page.getByRole("region", { name: /^999001 / });
      const c2 = page.getByRole("region", { name: /^999002 / });
      // La fecha, en lectura: sin «Fijar», «Cambiar» ni «Quitar».
      const fecha = c1.locator('[data-componente="fecha-limite"]');
      await expect(fecha.locator("[data-fecha]")).toHaveText(en10.escrita);
      for (const n of ["Fijar fecha límite", "Cambiar fecha límite", "Quitar fecha", "Guardar fecha"]) await expect(fecha.getByRole("button", { name: n })).toHaveCount(0);
      await expect(c1.getByRole("button", { name: "Enviar recordatorio a 3 secciones", exact: true })).toBeVisible();
      await expect(c1.getByRole("button", { name: "Todas (3)" })).toHaveAttribute("aria-pressed", "true");
      await expect(c1.getByRole("button", { name: "Sin leer (0)" })).toBeDisabled();
      await capturar(page, "1c_curso_antes_de_enviar_1100.png");
      // A una sección: sin confirmación, con el resultado junto a la fila.
      await c1.getByRole("button", { name: "Enviar recordatorio a la sección 902", exact: true }).click();
      const fila902 = c1.locator('li[data-seccion="902"]');
      await expect(c1.locator('[data-componente="resultado-del-envio"]')).toHaveText(/^Se envió un recordatorio (al docente|a los docentes) de la sección 902\.$/);
      await expect(fila902.locator("[data-lectura]")).toContainText(`Recordatorio enviado el ${HOY()}.`);
      await expect(fila902.locator("[data-lectura]")).toContainText("Sin leer");
      await expect(fila902.getByRole("button", { name: "Enviar recordatorio a la sección 902", exact: true })).toBeDisabled();
      await expect(fila902.getByText("Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.")).toBeVisible();
      await expect(c1.getByRole("button", { name: "Sin leer (1)" })).toBeEnabled();
      await expect(c1.getByRole("button", { name: "Enviar recordatorio a 2 secciones", exact: true })).toBeVisible();
      // A varias secciones: confirmación en línea, Cancelar no envía y Enviar sí.
      await c1.getByRole("button", { name: "Enviar recordatorio a 2 secciones", exact: true }).click();
      await expect(c1.getByText("Se envía un recordatorio a los docentes de 2 secciones.")).toBeVisible();
      await c1.getByRole("button", { name: "Cancelar" }).click();
      await expect(c1.getByText("Se envía un recordatorio a los docentes de 2 secciones.")).toHaveCount(0);
      expect(sql("select count(*) from abet.recordatorio"), "cancelar no envía").toBe("1");
      await c1.getByRole("button", { name: "Enviar recordatorio a 2 secciones", exact: true }).click();
      await capturar(page, "1c_curso_confirmacion_1100.png");
      await c1.getByRole("button", { name: "Enviar el recordatorio a los docentes de 2 secciones", exact: true }).click();
      await expect(c1.locator('[data-componente="resultado-del-envio"]')).toHaveText("Se envió un recordatorio a los docentes de 2 secciones.");
      await expect(c1.getByRole("button", { name: /^Enviar recordatorio a \d/ })).toHaveCount(0);
      await expect(c1.getByRole("button", { name: "Sin leer (3)" })).toBeEnabled();
      // Al curso de una sola sección.
      await c2.getByRole("button", { name: "Enviar recordatorio a 1 sección", exact: true }).click();
      await expect(c2.locator('[data-componente="resultado-del-envio"]')).toHaveText(/^Se envió un recordatorio (al docente|a los docentes) de la sección 901\.$/);
      await capturar(page, "1c_curso_despues_de_enviar_1100.png");
      expect(sql("select count(*) from abet.recordatorio"), "cuatro recordatorios, uno por sección").toBe("4");
      expect(sql("select count(*) from abet.recordatorio r join acceso.usuario_autorizado u on u.usuario_id=r.enviado_por where u.correo='coordinacion.curso@example.invalid'"), "los envía la coordinación").toBe("4");
    }, ESCRITORIO);
  });

  test("1d · La coordinación de otro curso envía a una sección de su curso a 375 px", async ({ browser, baseURL }) => {
    await comoUsuario(browser, baseURL, COORDINACION_OTRA, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      const c3 = page.getByRole("region", { name: /^999003 / });
      await expect(c3.getByRole("button", { name: "Enviar recordatorio a 3 secciones", exact: true })).toBeVisible();
      const envio = c3.getByRole("button", { name: "Enviar recordatorio a la sección 901", exact: true });
      await expect(envio).toBeVisible();
      const caja = await envio.boundingBox();
      expect(caja!.height, "el botón mide 44 px o más").toBeGreaterThanOrEqual(44);
      expect(caja!.x + caja!.width, "el botón cabe a 375 px").toBeLessThanOrEqual(376);
      await capturar(page, "1d_otro_curso_antes_375.png");
      await envio.click();
      await expect(c3.locator('[data-componente="resultado-del-envio"]')).toHaveText(/^Se envió un recordatorio (al docente|a los docentes) de la sección 901\.$/);
      await expect(c3.getByRole("button", { name: "Enviar recordatorio a 2 secciones", exact: true }), "la 902 y la 903 quedan sin recordar").toBeVisible();
      await sinDesplazamientoLateral(page, "P7 de la coordinación del curso");
      await capturar(page, "1d_otro_curso_despues_375.png");
    }, CELULAR);
  });

  test("1d2 · El resultado del envío sale en la fila de la sección aunque se cambie el filtro mientras se envía", async ({ browser, baseURL }) => {
    await comoUsuario(browser, baseURL, COORDINACION_OTRA, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      const c3 = page.getByRole("region", { name: /^999003 / });
      await expect(c3.getByRole("button", { name: "Sin leer (1)" })).toBeEnabled();
      await page.route("**/api/recordatorios?*", async (r) => {
        if (r.request().method() === "POST") await new Promise((x) => setTimeout(x, 1500));
        await r.continue();
      });
      await c3.getByRole("button", { name: "Enviar recordatorio a la sección 903", exact: true }).click();
      await c3.getByRole("button", { name: "Sin leer (1)" }).click();
      // Con el filtro «Sin leer» la fila 903 no se ve hasta que el envío la deja sin leer; entonces vuelve y el resultado se dice en ella.
      const fila = c3.locator('li[data-seccion="903"]');
      const dicho = fila.locator('[data-componente="resultado-del-envio"]');
      await expect(dicho).toHaveText(/^Se envió un recordatorio (al docente|a los docentes) de la sección 903\.$/);
      await expect(dicho, "el aviso recibe el foco, en su fila").toBeFocused();
      await expect(c3.getByRole("button", { name: "Sin leer (2)" })).toHaveAttribute("aria-pressed", "true");
      await capturar(page, "1d2_resultado_en_la_fila_1100.png");
    }, ESCRITORIO);
  });

  // --- 1e y 1f. El profesor ve el número en la campana, el panel y «Mi siguiente paso» ---------------------------------------------------
  async function recorridoDelProfesor(browser: Browser, baseURL: string | undefined, correo: string, clave: string, vista: { width: number; height: number }, esperados: { sinLeer: number; avisos: string[] }) {
    const contexto = await browser.newContext({ baseURL, viewport: vista });
    try {
      const page = await contexto.newPage();
      await observarLaCampana(page);
      await ingresar(page, correo);
      const huella = await huellaDeP13(page);
      const en10 = diaDeLima(10);
      // El número: la ruta 34 lo trae a la llegada y P13 lo baja al dibujar los recordatorios (avisos.md, sección 3).
      await expect.poll(async () => (await valoresDeLaCampana(page)).join(" > "), { message: "la campana sube a «sin leer» y baja al leerse" }).toContain(`Avisos, ${esperados.sinLeer} sin leer`);
      await expect.poll(() => nombreDeLaCampana(page), { message: "la campana vuelve a «Avisos» cuando P13 anota la lectura" }).toBe("Avisos");
      expect(huella, "P13 conserva su orden, su «Ahora», sus botones y su conteo con fecha y recordatorio").toEqual(LINEA_BASE[clave]);
      const cuerpo = principal(page);
      await expect(cuerpo.getByText(`La fecha límite del registro es el ${en10.escrita}.`).first()).toBeVisible();
      await expect(cuerpo.getByText(`La coordinación del curso le recordó este paso el ${HOY()}.`).first()).toBeVisible();
      await expect(cuerpo.getByText("La coordinación del curso ve si abrió este recordatorio.")).toHaveCount(1);
      await capturar(page, `1ef_p13_${clave}_${vista.width}.png`);
      await sinDesplazamientoLateral(page, `P13 de ${clave}`);
      await sinDatosDeOtraCuenta(page, correo, `P13 de ${clave}`);
      // El panel.
      await campana(page).click();
      await expect(panel(page)).toBeVisible();
      await expect(panel(page).getByRole("heading", { level: 2, name: "Avisos" })).toBeFocused();
      await expect(campana(page)).toHaveAttribute("aria-expanded", "true");
      const items = panel(page).getByRole("listitem");
      await expect(items).toHaveCount(esperados.avisos.length);
      for (const boton of esperados.avisos) {
        const aviso = items.filter({ has: page.getByRole("button", { name: boton, exact: true }) }).first();
        await expect(aviso.getByText("Recordatorio de la coordinación", { exact: true })).toBeVisible();
        await expect(aviso.getByText(`La fecha límite del registro es el ${en10.escrita}.`)).toBeVisible();
        await expect(aviso.getByText(`La coordinación del curso le recordó este paso el ${HOY()}.`)).toBeVisible();
      }
      await expect(panel(page).getByText("La coordinación del curso ve si abrió este recordatorio.")).toHaveCount(1);
      const caja = (await panel(page).boundingBox())!;
      const botonCampana = (await campana(page).boundingBox())!;
      expect(caja.y, "el panel queda debajo de la campana, dentro de la ventana").toBeGreaterThanOrEqual(botonCampana.y + botonCampana.height - 1);
      expect(caja.y + Math.min(caja.height, 200), "el panel empieza a la vista").toBeLessThanOrEqual(vista.height);
      await expect(page.getByRole("banner")).toContainText(correo);
      expect(caja.x, "el panel empieza dentro de la ventana").toBeGreaterThanOrEqual(0);
      expect(caja.x + caja.width, "el panel termina dentro de la ventana").toBeLessThanOrEqual(vista.width + 1);
      if (vista.width <= 640) expect(caja.width, "a 375 px el panel ocupa el ancho menos 8 px a cada lado").toBeGreaterThanOrEqual(vista.width - 17);
      else expect(caja.width, "a 1100 px el panel no pasa de 30 rem").toBeLessThanOrEqual(481);
      await sinDesplazamientoLateral(page, `panel de ${clave}`);
      await sinDatosDeOtraCuenta(page, correo, `panel de ${clave}`);
      await capturar(page, `1ef_panel_${clave}_${vista.width}.png`);
      await page.keyboard.press("Escape");
      await expect(panel(page)).toHaveCount(0);
      await expect(campana(page)).toBeFocused();
      await campana(page).click();
      await expect(panel(page)).toBeVisible();
      await page.mouse.click(vista.width - 4, vista.height - 4);
      await expect(panel(page)).toHaveCount(0);
    } finally {
      await contexto.close();
    }
  }

  test("1e · profesor.901 ve el número, el panel y «Mi siguiente paso» con la fecha y el recordatorio, a 1100 px", async ({ browser, baseURL }) => {
    await recorridoDelProfesor(browser, baseURL, PROFESOR_901, "901", ESCRITORIO, { sinLeer: 2, avisos: ["Subir el export de la sección 901", "Subir el export de la sección 901"] });
  });

  test("1f · profesor.999002 ve el número, el panel y «Mi siguiente paso» con la fecha y el recordatorio, a 375 px", async ({ browser, baseURL }) => {
    await recorridoDelProfesor(browser, baseURL, PROFESOR_999002, "999002", CELULAR, { sinLeer: 2, avisos: ["Subir el export de la sección 901", "Subir el export de la sección 903"] });
  });

  // --- 1g. La coordinación ve el recordatorio leído -----------------------------------------------------------------------------------------
  for (const vista of [ESCRITORIO, CELULAR]) {
    test(`1g · La coordinación del curso ve qué recordatorios se leyeron, a ${vista.width} px`, async ({ browser, baseURL }) => {
      await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
        await irAlAvance(page);
        const c1 = page.getByRole("region", { name: /^999001 / });
        for (const [numero, marca] of [["901", "Leído"], ["902", "Sin leer"], ["903", "Leído"]] as const) {
          await expect(c1.locator(`li[data-seccion="${numero}"] [data-lectura]`), `sección ${numero}`).toContainText(`Recordatorio enviado el ${HOY()}. ${marca}`);
        }
        await expect(page.getByRole("region", { name: /^999002 / }).locator("[data-lectura]")).toContainText("Leído");
        await expect(c1.getByRole("button", { name: "Sin leer (1)" })).toBeEnabled();
        await c1.getByRole("button", { name: "Sin leer (1)" }).click();
        await expect(c1.locator("li[data-seccion]")).toHaveCount(1);
        await expect(c1.locator('li[data-seccion="902"]')).toBeVisible();
        await sinDesplazamientoLateral(page, "P7 con el filtro «Sin leer»");
        await sinDatosDeOtraCuenta(page, COORDINACION_CURSO, "P7 de la coordinación del curso");
        await capturar(page, `1g_lectura_${vista.width}.png`);
      }, vista);
    });
  }

  // --- 2. La fecha en plazo, cerca, hoy, vencida y quitada, y la línea de lo vencido -------------------------------------------------------
  /** La carrera cambia su fecha con la pantalla (Cambiar o Quitar), a 1100 px, y el cambio queda en la base. */
  async function laCarreraFija(browser: Browser, baseURL: string | undefined, correo: string, fecha: Dia | null) {
    await comoUsuario(browser, baseURL, correo, LLEGADA_COORDINACION, async (page) => {
      await irAlAvance(page);
      const tarjeta = page.locator('[data-componente="fecha-limite"]').first();
      await expect(tarjeta).toBeVisible();
      if (fecha === null) await tarjeta.getByRole("button", { name: "Quitar fecha" }).click();
      else await fijarFecha(page, tarjeta, fecha, (await tarjeta.getByRole("button", { name: "Cambiar fecha límite" }).count()) > 0);
      if (fecha === null) await expect(tarjeta.getByRole("button", { name: "Fijar fecha límite" })).toBeVisible();
      else await expect(tarjeta.locator("[data-fecha]")).toHaveText(fecha.escrita);
    }, ESCRITORIO);
  }

  const REGLA_DE_LA_FECHA = (d: Dia, dias: number | null) =>
    dias === null ? null : dias > 3 ? `La fecha límite del registro es el ${d.escrita}.` : dias > 1 ? `Faltan ${dias} días para la fecha límite del registro, el ${d.escrita}.` : dias === 1 ? `Falta 1 día para la fecha límite del registro, el ${d.escrita}.` : dias === 0 ? "La fecha límite del registro es hoy." : `La fecha límite del registro venció el ${d.escrita}. Todavía puede registrar.`;

  /** Lo que el profesor lee de la fecha en P13 y en el panel: el texto, la marca de tono y que la huella de P13 no cambia. */
  async function elProfesorLee(browser: Browser, baseURL: string | undefined, correo: string, clave: string, vista: { width: number; height: number }, texto: string | null, tono: "Por vencer" | "Vencido" | null, captura: string) {
    await comoUsuario(browser, baseURL, correo, "Mi siguiente paso", async (page) => {
      const huella = await huellaDeP13(page);
      expect(huella, `P13 de ${clave} conserva orden, «Ahora», botones y conteo`).toEqual(LINEA_BASE[clave]);
      const cuerpo = principal(page);
      await expect(cuerpo.getByText(/fecha límite del registro/i), "textos de fecha en P13").toHaveCount(texto === null ? 0 : (clave === "999002" ? 2 : 1));
      if (texto !== null) await expect(cuerpo.getByText(texto).first()).toBeVisible();
      await expect(page.locator('[data-componente="linea-de-lo-vencido"]'), "la línea de lo vencido no sale en P13").toHaveCount(0);
      await capturar(page, `${captura}_p13_${vista.width}.png`);
      await campana(page).click();
      const items = panel(page).getByRole("listitem");
      await expect(items.first()).toBeVisible();
      for (const marca of ["Por vencer", "Vencido"] as const) {
        await expect(panel(page).getByText(marca, { exact: true }), `marca «${marca}» en el panel`).toHaveCount(marca === tono ? await items.count() : 0);
      }
      await capturar(page, `${captura}_panel_${vista.width}.png`);
      await sinDesplazamientoLateral(page, `panel de ${clave} (${captura})`);
    }, vista);
  }

  test("2a · La fecha en plazo, cerca, hoy, vencida y quitada, vista por el profesor", async ({ browser, baseURL }) => {
    const casos: [number, "Por vencer" | null, typeof ESCRITORIO][] = [[5, null, ESCRITORIO], [2, "Por vencer", CELULAR], [1, "Por vencer", ESCRITORIO], [0, "Por vencer", CELULAR]];
    for (const [dias, tono, vista] of casos) {
      const d = diaDeLima(dias);
      await laCarreraFija(browser, baseURL, DIRECCION_AMB, d);
      expect(sql("select to_char(fecha,'YYYY-MM-DD') from abet.fecha_limite_carrera f join abet.carrera c using (carrera_id) where c.codigo='AMB'")).toBe(d.iso);
      await elProfesorLee(browser, baseURL, PROFESOR_902, "902", vista, REGLA_DE_LA_FECHA(d, dias), tono, `2a_${dias === 0 ? "hoy" : `mas${dias}`}`);
    }
    // Quitada: la fecha desaparece y el recordatorio sigue.
    await laCarreraFija(browser, baseURL, DIRECCION_AMB, null);
    await elProfesorLee(browser, baseURL, PROFESOR_902, "902", ESCRITORIO, null, null, "2a_quitada");
    await comoUsuario(browser, baseURL, PROFESOR_902, "Mi siguiente paso", async (page) => {
      await expect(principal(page).getByText(`La coordinación del curso le recordó este paso el ${HOY()}.`)).toBeVisible();
    }, ESCRITORIO);
    // La carrera vuelve a fijarla: otra vez en plazo.
    await laCarreraFija(browser, baseURL, DIRECCION_AMB, diaDeLima(10));
  });

  test("2b · La fecha vencida: texto, marca y línea de lo vencido en otras pantallas, a 1100 y a 375 px", async ({ browser, baseURL }) => {
    const ayer = diaDeLima(-1);
    sql(`update abet.fecha_limite_carrera set fecha = '${ayer.iso}' where carrera_id = (select carrera_id from abet.carrera where codigo='AMB')`);
    await elProfesorLee(browser, baseURL, PROFESOR_902, "902", ESCRITORIO, REGLA_DE_LA_FECHA(ayer, -1), "Vencido", "2b_vencida");
    for (const vista of [ESCRITORIO, CELULAR]) {
      await comoUsuario(browser, baseURL, PROFESOR_902, "Mi siguiente paso", async (page) => {
        await expect(page.locator('[data-componente="linea-de-lo-vencido"]')).toHaveCount(0);
        await irAMisSecciones(page);
        const linea = page.locator('[data-componente="linea-de-lo-vencido"]');
        await expect(linea).toHaveText(`Tiene 1 paso vencido, el R-17 de la sección 902. La fecha límite del registro venció el ${ayer.escrita}.Ir al paso vencido de la sección 902`);
        expect(await linea.evaluate((e) => getComputedStyle(e).position), "la línea va en el flujo, sin flotar ni pegarse").toBe("static");
        const enlace = await linea.getByRole("button", { name: "Ir al paso vencido de la sección 902" }).boundingBox();
        expect(enlace!.height, "el enlace de la línea mide 44 px o más").toBeGreaterThanOrEqual(43.5);
        await capturar(page, `2b_linea_mis_secciones_${vista.width}.png`);
        await sinDesplazamientoLateral(page, "Mis secciones con la línea de lo vencido");
        await menu(page).getByRole("button", { name: "Cargas", exact: true }).click();
        await expect(principal(page).getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.locator('[data-componente="linea-de-lo-vencido"]'), "también en otras pantallas del menú").toHaveCount(1);
        await page.locator('[data-componente="linea-de-lo-vencido"]').getByRole("button", { name: "Ir al paso vencido de la sección 902" }).click();
        await expect(principal(page).getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
        await expect(page.locator('[data-componente="linea-de-lo-vencido"]'), "no sale en la pantalla a la que lleva").toHaveCount(0);
        await capturar(page, `2b_destino_${vista.width}.png`);
      }, vista);
    }
    // Con varios pasos vencidos la línea dice cuántos son y abre el panel.
    await comoUsuario(browser, baseURL, PROFESOR_999002, "Mi siguiente paso", async (page) => {
      await irAMisSecciones(page);
      const linea = page.locator('[data-componente="linea-de-lo-vencido"]');
      await expect(linea).toContainText("Tiene 2 pasos vencidos.");
      await linea.getByRole("button", { name: "Ver los 2 pasos vencidos" }).click();
      await expect(panel(page)).toBeVisible();
      await expect(panel(page).getByText("Vencido", { exact: true })).toHaveCount(2);
      await capturar(page, "2b_varios_vencidos_375.png");
    }, CELULAR);
    // Con la fecha solo cerca no hay línea.
    sql(`update abet.fecha_limite_carrera set fecha = '${diaDeLima(2).iso}' where carrera_id = (select carrera_id from abet.carrera where codigo='AMB')`);
    await comoUsuario(browser, baseURL, PROFESOR_902, "Mi siguiente paso", async (page) => {
      await irAMisSecciones(page);
      await expect(page.locator('[data-componente="linea-de-lo-vencido"]')).toHaveCount(0);
    }, ESCRITORIO);
    sql(`update abet.fecha_limite_carrera set fecha = '${ayer.iso}' where carrera_id = (select carrera_id from abet.carrera where codigo='AMB')`);
  });

  // --- 1h. El profesor declara con la fecha vencida: el aviso y el recordatorio desaparecen -----------------------------------------------
  async function declaraYDesaparece(browser: Browser, baseURL: string | undefined, correo: string, curso: string, export_: string, vista: { width: number; height: number }, quedan: number, clave: string) {
    const contexto = await browser.newContext({ baseURL, viewport: vista });
    try {
      const page = await contexto.newPage();
      await ingresar(page, correo);
      const antes = (await (await page.request.get("/api/avisos")).json()) as { recordatorios: { seccion_id: number }[]; fechas_limite: unknown[] };
      expect(antes.recordatorios, "antes de declarar la ruta 34 trae sus dos recordatorios").toHaveLength(2);
      // La fecha está vencida y nada se bloquea: sube el export y declara.
      await irAMisSecciones(page);
      await subirCarga(page, curso, export_);
      await expect(principal(page).getByText(/fecha límite|vencid/i), "P4 no menciona la fecha").toHaveCount(0);
      await declararR17(page, TEXTOS);
      await capturar(page, `1h_declarado_${clave}_${vista.width}.png`);
      await menu(page).getByRole("button", { name: /^Mi siguiente paso/ }).click();
      await expect(principal(page).getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
      await expect(principal(page).getByText("Cargando su siguiente paso")).toHaveCount(0);
      // Declarado, el documento pasa al paso 4 (descargar) y ya no lleva la fecha ni el recordatorio, que son de los pasos 1 a 3 (avisos.md, sección 4).
      await expect(principal(page).getByText(/Paso 4 de 4/).first(), "lo declarado pasa al paso 4, la descarga").toBeVisible();
      await expect(principal(page).getByText(/fecha límite del registro/i), "la fecha sale solo en los pasos 1 a 3").toHaveCount(quedan);
      await expect(principal(page).getByText(/le recordó este paso/), "el recordatorio sale solo en los pasos 1 a 3").toHaveCount(quedan);
      const despues = (await (await page.request.get("/api/avisos")).json()) as { recordatorios: { seccion_id: number }[]; sin_leer: number };
      expect(despues.recordatorios, "la ruta 34 ya no trae el recordatorio de la sección declarada").toHaveLength(quedan);
      expect(despues.sin_leer, "ningún recordatorio sin leer").toBe(0);
      expect(await nombreDeLaCampana(page)).toBe("Avisos");
      await campana(page).click();
      await expect(panel(page).getByRole("listitem")).toHaveCount(quedan + 1);
      const paso4 = panel(page).getByRole("listitem").filter({ hasText: "Paso 4 de 4" });
      await expect(paso4).toHaveCount(1);
      await expect(paso4.getByText(/fecha límite|recordó|^Vencido$|^Por vencer$|Recordatorio de la coordinación/)).toHaveCount(0);
      await capturar(page, `1h_panel_despues_${clave}_${vista.width}.png`);
    } finally {
      await contexto.close();
    }
  }

  test("1h · profesor.901 declara con la fecha vencida y su aviso y su recordatorio desaparecen, a 1100 px", async ({ browser, baseURL }) => {
    await declaraYDesaparece(browser, baseURL, PROFESOR_901, "999001", EXPORT_999001_901, ESCRITORIO, 1, "901");
  });

  test("1h · profesor.999002 declara con la fecha vencida y su aviso y su recordatorio desaparecen, a 375 px", async ({ browser, baseURL }) => {
    await declaraYDesaparece(browser, baseURL, PROFESOR_999002, "999002", EXPORT_999002_901, CELULAR, 1, "999002");
  });

  test("1i · La coordinación ve el R-17 declarado y deja de ofrecer el recordatorio de esa sección", async ({ browser, baseURL }) => {
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      const c1 = page.getByRole("region", { name: /^999001 / });
      const c2 = page.getByRole("region", { name: /^999002 / });
      await expect(c1.locator('li[data-seccion="901"] [data-estado]')).toHaveText("R-17 declarado");
      await expect(c1.locator('li[data-seccion="901"]').getByRole("button", { name: /Enviar recordatorio/ })).toHaveCount(0);
      await expect(c2.locator('li[data-seccion="901"] [data-estado]')).toHaveText("R-17 declarado");
      await expect(c1.getByRole("button", { name: "Faltan (2)" })).toBeVisible();
      await expect(c1.locator('li[data-seccion="903"] [data-estado]')).not.toHaveText("R-17 declarado");
      await capturar(page, "1i_curso_declarado_1100.png");
    }, ESCRITORIO);
  });

  // --- 2c. Un curso de dos carreras --------------------------------------------------------------------------------------------------
  test("2c · Un curso de dos carreras toma la fecha menor, también vencida, y un curso de una carrera no mira la otra", async ({ browser, baseURL }) => {
    const en10 = diaDeLima(10);
    const ayer = diaDeLima(-1);
    const manana = diaDeLima(1);
    const carrera = (c: string) => `carrera_id = (select carrera_id from abet.carrera where codigo='${c}')`;
    await laCarreraFija(browser, baseURL, DIRECCION_AMB, en10);
    await laCarreraFija(browser, baseURL, DIRECCION_IND, manana);
    // AMB en 10 días e IND mañana: 999001 está en las dos y toma mañana; 999003 solo está en AMB y conserva los 10 días.
    await elProfesorLee(browser, baseURL, PROFESOR_902, "902", ESCRITORIO, REGLA_DE_LA_FECHA(manana, 1), "Por vencer", "2c_ind_manana");
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      await expect(page.getByRole("region", { name: /^999001 / }).locator("[data-fecha]")).toHaveText(manana.escrita);
    }, ESCRITORIO);
    await comoUsuario(browser, baseURL, COORDINACION_OTRA, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      await expect(page.getByRole("region", { name: /^999003 / }).locator("[data-fecha]")).toHaveText(en10.escrita);
    }, CELULAR);
    // IND vencida con AMB en plazo: manda la vencida, y la coordinación del curso lo lee con R28-025.
    sql(`update abet.fecha_limite_carrera set fecha = '${ayer.iso}' where ${carrera("IND")}`);
    await elProfesorLee(browser, baseURL, PROFESOR_902, "902", CELULAR, REGLA_DE_LA_FECHA(ayer, -1), "Vencido", "2c_ind_vencida");
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      const tarjeta = page.getByRole("region", { name: /^999001 / }).locator('[data-componente="fecha-limite"]');
      await expect(tarjeta.locator("[data-fecha]")).toHaveText(ayer.escrita);
      await expect(tarjeta.getByText("Vencido", { exact: true })).toBeVisible();
      await expect(tarjeta.getByText("La fecha límite del registro venció. Los docentes todavía pueden registrar.")).toBeVisible();
      await capturar(page, "2c_curso_vencida_1100.png");
    }, ESCRITORIO);
    // IND la quita: vuelve la de AMB.
    await laCarreraFija(browser, baseURL, DIRECCION_IND, null);
    await elProfesorLee(browser, baseURL, PROFESOR_902, "902", ESCRITORIO, REGLA_DE_LA_FECHA(en10, 10), null, "2c_ind_quitada");
    // AMB vencida e IND en 10 días: la menor sigue siendo la vencida.
    await laCarreraFija(browser, baseURL, DIRECCION_IND, en10);
    sql(`update abet.fecha_limite_carrera set fecha = '${ayer.iso}' where ${carrera("AMB")}`);
    await elProfesorLee(browser, baseURL, PROFESOR_902, "902", ESCRITORIO, REGLA_DE_LA_FECHA(ayer, -1), "Vencido", "2c_amb_vencida");
    // Deja las dos carreras como estaban.
    await laCarreraFija(browser, baseURL, DIRECCION_AMB, en10);
    await laCarreraFija(browser, baseURL, DIRECCION_IND, null);
  });

  // --- 3. Lo que Frontend ABET no probó ---------------------------------------------------------------------------------------------------
  test("3a · 409 por un envío repetido: una pestaña vieja envía lo que otra pestaña ya envió", async () => {
    expect(pestanaB, "la pestaña B de 1c").not.toBeNull();
    const antes = sql("select count(*) from abet.recordatorio");
    const b = pestanaB!;
    const c1 = b.getByRole("region", { name: /^999001 / });
    await c1.getByRole("button", { name: "Enviar recordatorio a la sección 903", exact: true }).click();
    const fila = c1.locator('li[data-seccion="903"]');
    await expect(fila.locator('[data-componente="resultado-del-envio"]')).toHaveText("Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.");
    expect(sql("select count(*) from abet.recordatorio"), "el 409 no crea un segundo recordatorio").toBe(antes);
    await expect(fila.getByRole("button", { name: "Enviar recordatorio a la sección 903", exact: true }), "la pantalla se corrige sola y deja el botón sin uso").toBeDisabled();
    await capturar(b, "3a_409_una_seccion_1100.png");
    await b.context().close();
    // La pestaña C vieja intenta enviar a las tres de una vez.
    const c = pestanaC!;
    const curso = c.getByRole("region", { name: /^999001 / });
    await curso.getByRole("button", { name: "Enviar recordatorio a 3 secciones", exact: true }).click();
    await curso.getByRole("button", { name: "Enviar el recordatorio a los docentes de 3 secciones", exact: true }).click();
    const resultado = curso.locator('[data-componente="resultado-del-envio"]');
    await expect(resultado).toBeVisible();
    const texto = (await resultado.innerText()).trim();
    test.info().annotations.push({ type: "3a-lote", description: texto });
    expect(texto, "el 409 de un lote viejo se dice en español y sin datos de otras cuentas").toMatch(/^(Ya envió un recordatorio a esta sección hoy\. Puede enviar otro mañana\.|La sección no tiene pasos pendientes que recordar\.|Se envió a 0 de 3 secciones\.|Se omitieron .*)$/);
    expect(sql("select count(*) from abet.recordatorio"), "el lote viejo tampoco crea otros").toBe(antes);
    await capturar(c, "3a_409_lote_1100.png");
    await c.context().close();
  });

  test("3b · 409 de una sección que cambió entre la lectura y el envío", async ({ browser, baseURL }) => {
    const quitar = "delete from acceso.docente_seccion d using acceso.usuario_autorizado u, abet.seccion s, abet.asignatura a where d.usuario_id=u.usuario_id and u.correo='profesor.903@example.invalid' and d.seccion_id=s.seccion_id and s.numero='902' and s.asignatura_id=a.asignatura_id and a.codigo='999003'";
    const devolver = "insert into acceso.docente_seccion (usuario_id, seccion_id) select u.usuario_id, s.seccion_id from acceso.usuario_autorizado u, abet.seccion s join abet.asignatura a on a.asignatura_id=s.asignatura_id where u.correo='profesor.903@example.invalid' and s.numero='902' and a.codigo='999003' on conflict do nothing";
    try {
      await comoUsuario(browser, baseURL, COORDINACION_OTRA, "Mi siguiente paso", async (page) => {
        await irAlAvance(page);
        const c3 = page.getByRole("region", { name: /^999003 / });
        const boton = c3.getByRole("button", { name: "Enviar recordatorio a la sección 902", exact: true });
        await expect(boton).toBeEnabled();
        // Entre la lectura y el envío la sección pierde a su único destinatario: queda la propia coordinación, que no se recuerda a sí misma.
        sql(quitar);
        const antes = sql("select count(*) from abet.recordatorio");
        await boton.click();
        await expect(c3.locator('li[data-seccion="902"] [data-componente="resultado-del-envio"]')).toHaveText("La sección no tiene otro docente a quien recordar.");
        expect(sql("select count(*) from abet.recordatorio")).toBe(antes);
        await expect(c3.locator('li[data-seccion="902"]').getByRole("button", { name: /Enviar recordatorio/ }), "la pantalla se corrige: sin botón en esa fila").toHaveCount(0);
        await capturar(page, "3b_409_cambio_375.png");
        await sinDesplazamientoLateral(page, "P7 con el 409");
      }, CELULAR);
    } finally {
      sql(devolver);
    }
  });

  test("3c · Un 500 al enviar, al leer los avisos, al leer el avance y al leer la fecha", async ({ browser, baseURL }) => {
    const ERROR = { detail: "Ocurrió un error interno. Intente de nuevo." };
    // 500 al enviar desde P7: el mensaje es el del Back, sin trazas, y el botón sigue disponible para repetir.
    await comoUsuario(browser, baseURL, COORDINACION_OTRA, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      const c3 = page.getByRole("region", { name: /^999003 / });
      await page.route("**/api/recordatorios?*", (r) => (r.request().method() === "POST" ? r.fulfill({ status: 500, json: ERROR }) : r.continue()));
      await c3.getByRole("button", { name: "Enviar recordatorio a la sección 902", exact: true }).click();
      const dicho = c3.locator('li[data-seccion="902"] [data-componente="resultado-del-envio"]');
      await expect(dicho).toHaveText(ERROR.detail);
      await expect(c3.getByRole("button", { name: "Enviar recordatorio a la sección 902", exact: true })).toBeEnabled();
      expect(await page.locator("body").innerText()).not.toMatch(/Traceback|psycopg|SELECT |at \w+\.\w+/);
      await capturar(page, "3c_500_enviar_375.png");
      // 500 al leer el avance del curso: R28-032 con «Volver a cargar el avance», y se recupera.
      await page.unroute("**/api/recordatorios?*");
      await page.route("**/api/recordatorios?*", (r) => (r.request().method() === "GET" ? r.fulfill({ status: 500, json: ERROR }) : r.continue()));
      await menu(page).getByRole("button", { name: "Mi siguiente paso" }).click().catch(() => undefined);
      await menu(page).getByRole("button", { name: /^Mi siguiente paso/ }).click();
      await irAlAvance(page);
      await expect(principal(page).getByText("No pudimos cargar el avance del curso 999003.")).toBeVisible();
      await expect(principal(page).getByText("Cargando el avance del registro")).toHaveCount(0);
      await expect(principal(page).getByRole("button", { name: "Volver a cargar el avance" })).toBeVisible();
      await expect(page.getByRole("region", { name: /^999003 / }).getByText(/^901 · /), "la tabla de hoy sigue debajo del error").toBeVisible();
      await capturar(page, "3c_500_avance_375.png");
      await page.unroute("**/api/recordatorios?*");
      await principal(page).getByRole("button", { name: "Volver a cargar el avance" }).click();
      await expect(principal(page).getByText("No pudimos cargar el avance del curso 999003.")).toHaveCount(0);
      await expect(principal(page).getByRole("group", { name: "Mostrar secciones" }), "vuelve la vista del curso").toBeVisible();
    }, CELULAR);
    // 500 de la ruta 34: la campana sale sin número, la cabecera sin mensaje, y el panel y P13 dibujan solo los pasos.
    const contexto = await browser.newContext({ baseURL, viewport: ESCRITORIO });
    try {
      const page = await contexto.newPage();
      await page.route("**/api/avisos", (r) => r.fulfill({ status: 500, json: ERROR }));
      await ingresar(page, PROFESOR_902);
      await huellaDeP13(page);
      expect(await nombreDeLaCampana(page), "sin número ante un 500").toBe("Avisos");
      await expect(page.getByRole("banner").getByRole("alert")).toHaveCount(0);
      await expect(principal(page).getByText(/fecha límite del registro|le recordó este paso/)).toHaveCount(0);
      await expect(page.getByText(ERROR.detail), "ningún mensaje de error en pantalla por la ruta 34").toHaveCount(0);
      await campana(page).click();
      await expect(panel(page).getByRole("listitem")).toHaveCount(1);
      await expect(panel(page).getByRole("button", { name: "Subir el export de la sección 902", exact: true })).toBeVisible();
      await capturar(page, "3c_500_avisos_1100.png");
    } finally {
      await contexto.close();
    }
    // 500 de la fecha de la carrera: P7 dice el detalle del Back y no inventa una fecha.
    await comoUsuario(browser, baseURL, DIRECCION_AMB, LLEGADA_COORDINACION, async (page) => {
      await page.route("**/api/fecha-limite?*", (r) => r.fulfill({ status: 500, json: ERROR }));
      await irAlAvance(page);
      await expect(principal(page).getByText(ERROR.detail)).toBeVisible();
      await expect(page.locator('[data-componente="fecha-limite"] [data-fecha]'), "sin una fecha inventada").toHaveCount(0);
      await capturar(page, "3c_500_fecha_1100.png");
    }, ESCRITORIO);
  });

  test("3d · Los errores de la fecha: pasada, a 181 días, 409 de otro periodo, 403 y 500", async ({ browser, baseURL }) => {
    const FUERA = "Elija una fecha desde hoy hasta dentro de 180 días.";
    await comoUsuario(browser, baseURL, DIRECCION_AMB, LLEGADA_COORDINACION, async (page) => {
      await irAlAvance(page);
      const tarjeta = page.locator('[data-componente="fecha-limite"]');
      const antes = sql("select to_char(fecha,'YYYY-MM-DD') from abet.fecha_limite_carrera f join abet.carrera c using (carrera_id) where c.codigo='AMB'");
      for (const [dias, nombre] of [[-1, "ayer"], [181, "a 181 días"]] as const) {
        const d = diaDeLima(dias);
        await tarjeta.getByRole("button", { name: "Cambiar fecha límite" }).click();
        await tarjeta.getByLabel("Año").selectOption(String(d.anio));
        await tarjeta.getByLabel("Mes").selectOption(String(d.mes));
        await tarjeta.getByLabel("Día").selectOption(String(d.dia));
        await tarjeta.getByRole("button", { name: "Guardar fecha" }).click();
        await expect(tarjeta.getByText(FUERA), `${nombre}: el Back responde 422`).toBeVisible();
        await expect(tarjeta.getByLabel("Día"), `${nombre}: el borrador se conserva`).toHaveValue(String(d.dia));
        await expect(tarjeta.getByLabel("Mes")).toHaveValue(String(d.mes));
        expect(sql("select to_char(fecha,'YYYY-MM-DD') from abet.fecha_limite_carrera f join abet.carrera c using (carrera_id) where c.codigo='AMB'"), `${nombre}: la fecha de la base no cambia`).toBe(antes);
        for (const campo of ["Día", "Mes", "Año"]) {
          await expect(tarjeta.getByLabel(campo), `${nombre}: ${campo} marcado como inválido`).toHaveAttribute("aria-invalid", "true");
          await expect(tarjeta.getByLabel(campo)).toHaveAttribute("aria-describedby", /.+/);
        }
        await capturar(page, `3d_422_${dias < 0 ? "ayer" : "181"}_1100.png`);
        await tarjeta.getByRole("button", { name: "Cancelar" }).click();
        await expect(tarjeta.getByRole("button", { name: "Cambiar fecha límite" })).toBeFocused();
      }
      // Los demás errores de la ruta 38, con la respuesta que el Back da y que esta pantalla no puede provocar sola.
      for (const [estado, detalle] of [[409, "Solo se fija la fecha del periodo vigente."], [403, "La carrera no está a su cargo."], [500, "Ocurrió un error interno. Intente de nuevo."]] as const) {
        await page.route("**/api/fecha-limite?*", (r) => (r.request().method() === "PUT" ? r.fulfill({ status: estado, json: { detail: detalle } }) : r.continue()));
        await tarjeta.getByRole("button", { name: "Cambiar fecha límite" }).click();
        await tarjeta.getByLabel("Día").selectOption("28");
        await tarjeta.getByLabel("Mes").selectOption(String(diaDeLima(10).mes));
        await tarjeta.getByLabel("Año").selectOption(String(diaDeLima(10).anio));
        await tarjeta.getByRole("button", { name: "Guardar fecha" }).click();
        await expect(tarjeta.getByText(detalle)).toBeVisible();
        await expect(tarjeta.getByText(/28\/\d\d\/\d{4}/), "el mensaje no repite el valor").toHaveCount(0);
        await tarjeta.getByRole("button", { name: "Cancelar" }).click();
        await page.unroute("**/api/fecha-limite?*");
      }
    }, ESCRITORIO);
  });

  test("3e · Un 401 a mitad: el aviso de sesión vencida y la ruta 34 sin ciclo", async ({ browser, baseURL }) => {
    // Con la ruta 34: el panel pide los avisos, la sesión ya no existe, y la pantalla no los pide sin fin.
    const contexto = await browser.newContext({ baseURL, viewport: ESCRITORIO });
    try {
      const page = await contexto.newPage();
      const pedidos: number[] = [];
      page.on("request", (r) => { if (new URL(r.url()).pathname === "/api/avisos") pedidos.push(Date.now()); });
      await ingresar(page, PROFESOR_902);
      await huellaDeP13(page);
      await contexto.clearCookies();
      const antes = pedidos.length;
      await campana(page).click();
      await expect(page.getByText("La sesión venció. Ingrese otra vez.").first()).toBeVisible();
      await page.waitForTimeout(3000);
      expect(pedidos.length - antes, "la ruta 34 no se pide en ciclo tras el 401").toBeLessThanOrEqual(3);
      await capturar(page, "3e_401_avisos_1100.png");
      // Entra otra cuenta en la misma pestaña: no ve nada de la anterior.
      await expect(page.getByRole("heading", { level: 1, name: "Ingreso" })).toBeVisible();
    } finally {
      await contexto.close();
    }
    // Con la fecha de la carrera: el PUT recibe el 401 y la tarjeta dice que la sesión venció.
    await comoUsuario(browser, baseURL, DIRECCION_AMB, LLEGADA_COORDINACION, async (page) => {
      await irAlAvance(page);
      const tarjeta = page.locator('[data-componente="fecha-limite"]');
      await tarjeta.getByRole("button", { name: "Cambiar fecha límite" }).click();
      await tarjeta.getByLabel("Día").selectOption("28");
      await tarjeta.getByLabel("Mes").selectOption(String(diaDeLima(10).mes));
      await tarjeta.getByLabel("Año").selectOption(String(diaDeLima(10).anio));
      await page.context().clearCookies();
      await tarjeta.getByRole("button", { name: "Guardar fecha" }).click();
      await expect(page.getByText("La sesión venció. Ingrese otra vez.").first()).toBeVisible();
      await capturar(page, "3e_401_fecha_1100.png");
    }, ESCRITORIO);
  });

  // HALLAZGO D-1 (humo T974). Las rutas 36 a 38 se piden con `avisar: false`, así que un 401 a mitad de P7 no lleva al ingreso. El envío dice «La sesión venció.»
  // un instante y la recarga de la ruta 36 (otro 401) lo reemplaza por «No pudimos cargar el avance del curso 999003.» con un «Volver a cargar el avance» que
  // siempre falla. Se espera que la persona siga viendo que su sesión venció; el escenario está marcado como fallo esperado hasta que se arregle.
  test("3e · Un 401 al enviar un recordatorio desde P7 dice que la sesión venció (D-1)", async ({ browser, baseURL }) => {
    test.fail(true, "D-1: el 401 de la ruta 37 y de la recarga de la 36 termina en «No pudimos cargar el avance del curso»");
    await comoUsuario(browser, baseURL, COORDINACION_OTRA, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      await page.context().clearCookies();
      await page.getByRole("region", { name: /^999003 / }).getByRole("button", { name: "Enviar recordatorio a la sección 902", exact: true }).click();
      await capturar(page, "3e_401_envio_375.png");
      await expect(page.getByText("La sesión venció. Ingrese otra vez.").first()).toBeVisible();
    }, CELULAR);
  });

  test("3f · Otra cuenta entra en la misma pestaña y no ve los avisos de la anterior", async ({ browser, baseURL }) => {
    const contexto = await browser.newContext({ baseURL, viewport: ESCRITORIO });
    try {
      const page = await contexto.newPage();
      await observarLaCampana(page);
      await ingresar(page, PROFESOR_901);
      await campana(page).click();
      await expect(panel(page).getByRole("listitem").first()).toBeVisible();
      const texto901 = await panel(page).innerText();
      expect(texto901).toMatch(/sección 901/);
      await page.getByRole("button", { name: "Salir" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Ingreso" })).toBeVisible();
      await expect(campana(page), "sin sesión no hay campana").toHaveCount(0);
      // Entra una cuenta sin avisos, en la misma pestaña: la campana y el panel parten de cero.
      await page.getByLabel("Correo").fill(DIRECCION_AMB);
      await page.getByLabel("Contraseña", { exact: true }).fill(clave(DIRECCION_AMB));
      await page.getByRole("button", { name: "Ingresar" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
      expect(await nombreDeLaCampana(page), "sin el número de la cuenta anterior").toBe("Avisos");
      await campana(page).click();
      await expect(panel(page).getByText("No tiene avisos.")).toBeVisible();
      await expect(panel(page)).not.toContainText(/sección 90\d|999003|999001/);
      await expect(page.locator("body")).not.toContainText(PROFESOR_901);
      await capturar(page, "3f_otra_cuenta_1100.png");
      // Y al revés: la que tiene avisos entra después de la que no tenía.
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Salir" }).click();
      await page.getByLabel("Correo").fill(PROFESOR_902);
      await page.getByLabel("Contraseña", { exact: true }).fill(clave(PROFESOR_902));
      await page.getByRole("button", { name: "Ingresar" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
      await campana(page).click();
      await expect(panel(page).getByRole("listitem")).toHaveCount(1);
      await expect(panel(page)).not.toContainText(/sección 901/);
    } finally {
      await contexto.close();
    }
  });

  // --- 4. Las tres correcciones de 502045c ------------------------------------------------------------------------------------------------
  test("4a · La cuenta con carrera y con curso: la fecha de su carrera y la vista del curso solo donde coordina", async ({ browser, baseURL }) => {
    for (const vista of [ESCRITORIO, CELULAR]) {
      const contexto = await browser.newContext({ baseURL, viewport: vista });
      try {
        const page = await contexto.newPage();
        const pedidos: string[] = [];
        page.on("request", (r) => { const u = new URL(r.url()); if (u.pathname === "/api/recordatorios" || u.pathname === "/api/fecha-limite") pedidos.push(`${r.method()} ${u.pathname}${u.search}`); });
        await ingresar(page, DIRECCION_DOBLE);
        const sesion = (await (await page.request.get("/api/sesion")).json()) as { alcance: { tipo: string; carreras: string[] }; coordina_en_periodo_vigente: string[] };
        expect(sesion.alcance.tipo, "una cuenta con carrera y curso recibe el tipo CARRERA (BR-ACCESO-13)").toBe("CARRERA");
        expect(sesion.coordina_en_periodo_vigente).toEqual(["999004"]);
        await irAlAvance(page);
        await expect(principal(page).getByRole("region", { name: /^999004 / })).toBeVisible();
        const tarjeta = page.locator('[data-componente="fecha-limite"]').first();
        await expect(tarjeta.getByRole("heading", { level: 3, name: "Fecha límite del registro", exact: true })).toBeVisible();
        await expect(tarjeta.getByRole("button", { name: /^(Fijar|Cambiar) fecha límite$/ })).toBeVisible();
        const c4 = page.getByRole("region", { name: /^999004 / });
        await expect(c4.locator('li[data-seccion="901"]')).toBeVisible();
        await expect(c4.getByText("La sección no tiene otro docente a quien recordar.")).toBeVisible();
        await expect(c4.getByRole("group", { name: "Mostrar secciones" }), "el curso que coordina lleva el filtro y las filas").toBeVisible();
        // Los demás cursos de la carrera conservan la tabla de hoy: sin filtro, sin lectura y sin pedir la ruta 36.
        for (const otro of ["999001", "999002", "999003"]) {
          const region = page.getByRole("region", { name: new RegExp(`^${otro} `) });
          if ((await region.count()) === 0) continue;
          await expect(region.getByRole("group", { name: "Mostrar secciones" }), `${otro} conserva la tabla de hoy`).toHaveCount(0);
          await expect(region.getByRole("button", { name: /Enviar recordatorio/ })).toHaveCount(0);
        }
        const rutas36 = pedidos.filter((p) => p.startsWith("GET /api/recordatorios"));
        expect(rutas36.length, "pide la ruta 36 al menos para el curso que coordina").toBeGreaterThan(0);
        expect(rutas36.every((p) => p.includes("asignatura=999004")), `la ruta 36 solo se pide para 999004: ${rutas36.join(" | ")}`).toBe(true);
        await sinDesplazamientoLateral(page, "P7 de la cuenta con carrera y curso");
        await capturar(page, `4a_carrera_y_curso_${vista.width}.png`);
      } finally {
        await contexto.close();
      }
    }
  });

  test("4b · Un periodo que no es el vigente: se ve la fecha y la lectura, sin enviar ni cambiar la fecha", async ({ browser, baseURL }) => {
    for (const [vista, conFecha] of [[ESCRITORIO, false], [CELULAR, true]] as const) {
      if (conFecha) sql(`insert into abet.fecha_limite_carrera (periodo_id, carrera_id, fecha, fijada_por) select pe.periodo_id, c.carrera_id, '${diaDeLima(30).iso}', u.usuario_id from abet.periodo pe, abet.carrera c, acceso.usuario_autorizado u where pe.codigo='2026-1' and c.codigo='AMB' and u.correo='direccion.amb@example.invalid' on conflict do nothing`);
      const contexto = await browser.newContext({ baseURL, viewport: vista });
      try {
        const page = await contexto.newPage();
        const escrituras: string[] = [];
        page.on("request", (r) => { const u = new URL(r.url()); if (r.method() !== "GET" && (u.pathname === "/api/recordatorios" || u.pathname === "/api/fecha-limite")) escrituras.push(`${r.method()} ${u.pathname}`); });
        await ingresar(page, DIRECCION_DOBLE);
        await irAlAvance(page);
        await page.getByLabel("Periodo").selectOption("2026-1");
        await expect(principal(page).getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
        await expect(principal(page).getByRole("region", { name: /^999004 / })).toBeVisible();
        const tarjeta = page.locator('[data-componente="fecha-limite"]');
        await expect(tarjeta).toHaveCount(1);
        if (conFecha) await expect(tarjeta.locator("[data-fecha]")).toHaveText(diaDeLima(30).escrita);
        for (const nombre of ["Fijar fecha límite", "Cambiar fecha límite", "Quitar fecha", "Guardar fecha"]) await expect(principal(page).getByRole("button", { name: nombre }), `«${nombre}» no se ofrece fuera del periodo vigente`).toHaveCount(0);
        await expect(principal(page).getByRole("button", { name: /Enviar recordatorio/ }), "ningún envío fuera del periodo vigente").toHaveCount(0);
        await expect(principal(page).getByText(/Solo se envían recordatorios del periodo vigente|Solo se fija la fecha del periodo vigente/), "ningún texto de error de un botón que no se ofrece").toHaveCount(0);
        await sinDesplazamientoLateral(page, "P7 de un periodo viejo");
        await capturar(page, `4b_periodo_viejo_${conFecha ? "con" : "sin"}_fecha_${vista.width}.png`);
        // Y al volver al periodo vigente, la cuenta recupera sus botones.
        await page.getByLabel("Periodo").selectOption("2026-2");
        await expect(page.locator('[data-componente="fecha-limite"]').first().getByRole("button", { name: /^(Fijar|Cambiar) fecha límite$/ })).toBeVisible();
        expect(escrituras, "ninguna escritura de recordatorio ni de fecha").toEqual([]);
      } finally {
        await contexto.close();
      }
    }
  });

  test("4c · El esqueleto de 4 filas mientras responde la ruta 36 y la ruta 38, sin saltos al cargar", async ({ browser, baseURL }) => {
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
      await page.route("**/api/recordatorios?*", async (r) => {
        await new Promise((x) => setTimeout(x, 2500));
        await r.continue();
      });
      await irAlAvance(page);
      const c1 = page.getByRole("region", { name: /^999001 / });
      const esqueleto = c1.locator('[data-componente="esqueleto"][data-forma="p7-filas"]');
      await expect(esqueleto).toBeVisible();
      await expect(esqueleto).toContainText("Cargando el avance del registro");
      await expect(esqueleto.locator('[data-reserva="seccion"]'), "cuatro filas").toHaveCount(4);
      await expect(c1.locator("li[data-seccion]"), "ni la tabla de hoy ni las filas mientras responde").toHaveCount(0);
      await capturar(page, "4c_esqueleto_curso_1100.png");
      const alto = (await c1.boundingBox())!.height;
      await expect(c1.locator("li[data-seccion]").first()).toBeVisible({ timeout: 8000 });
      const despues = (await c1.boundingBox())!.height;
      test.info().annotations.push({ type: "4c-alto", description: `región 999001: ${Math.round(alto)} px con el esqueleto, ${Math.round(despues)} px con las filas` });
    }, ESCRITORIO);
    await comoUsuario(browser, baseURL, DIRECCION_AMB, LLEGADA_COORDINACION, async (page) => {
      await page.route("**/api/fecha-limite?*", async (r) => {
        await new Promise((x) => setTimeout(x, 2500));
        await r.continue();
      });
      await irAlAvance(page);
      const espera = principal(page).locator('div[role="status"][aria-busy="true"]');
      await expect(espera).toBeVisible();
      await capturar(page, "4c_esqueleto_fecha_375.png");
      await expect(page.locator('[data-componente="fecha-limite"]')).toBeVisible({ timeout: 8000 });
    }, CELULAR);
  });

  // --- 5. Lo que cambió en la punta del PR (8b8f9b6 y fd42166) --------------------------------------------------------------------------
  test("5a · El casillero «Mostrar solo las secciones que faltan» solo actúa sobre los cursos con la tabla de antes", async ({ browser, baseURL }) => {
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
      await irAlAvance(page);
      const casillero = principal(page).getByRole("checkbox", { name: "Mostrar solo las secciones que faltan" });
      await expect(principal(page).getByRole("region", { name: /^999001 / }).getByRole("group", { name: "Mostrar secciones" })).toBeVisible();
      await expect(casillero, "con todos los cursos en la vista de recordatorios no hay casillero").toHaveCount(0);
      await capturar(page, "5a_sin_casillero_1100.png");
      // Un curso que termina con la tabla de hoy (la ruta 36 responde 404) trae el casillero, que solo actúa sobre él.
      await page.route("**/api/recordatorios?*asignatura=999002*", (r) => r.fulfill({ status: 404, json: { detail: "No encontrado." } }));
      await irAlAvance(page);
      await menu(page).getByRole("button", { name: /^Mi siguiente paso/ }).click();
      await irAlAvance(page);
      await expect(casillero).toBeVisible();
      await casillero.check();
      await expect(principal(page).getByRole("region", { name: /^999002 / }).locator("li, [role='listitem']").filter({ hasText: /^901 · / }), "999002/901 está declarada: la tabla de hoy la oculta").toHaveCount(0);
      await expect(principal(page).getByRole("region", { name: /^999001 / }).locator('li[data-seccion="901"]'), "999001 conserva todas sus filas").toBeVisible();
      await capturar(page, "5a_casillero_solo_tabla_1100.png");
    }, ESCRITORIO);
  });

  test("5b · El .zip va después de las filas y la parte de arriba no salta al cargar", async ({ browser, baseURL }) => {
    for (const vista of [ESCRITORIO, CELULAR]) {
      await comoUsuario(browser, baseURL, COORDINACION_CURSO, "Mi siguiente paso", async (page) => {
        await page.route("**/api/recordatorios?*", async (r) => {
          await new Promise((x) => setTimeout(x, 2000));
          await r.continue();
        });
        await irAlAvance(page);
        const c1 = page.getByRole("region", { name: /^999001 / });
        const zip = c1.getByRole("button", { name: /^Descargar el \.zip del SO/ });
        const esqueleto = c1.locator('[data-componente="esqueleto"] [data-reserva="seccion"]').first();
        await expect(esqueleto).toBeVisible();
        const alto = async (l: typeof zip) => (await l.boundingBox())!.y + (await page.evaluate(() => window.scrollY));
        const yEsqueleto = await alto(esqueleto);
        const yTitulo = await alto(c1.getByRole("heading", { level: 2 }));
        const yR18 = await alto(c1.getByRole("button", { name: "Ver el R-18 del curso" }));
        const yZipAntes = await alto(zip);
        expect(yZipAntes, "mientras responde la ruta 36 el .zip ya va después del esqueleto").toBeGreaterThan(yEsqueleto);
        await expect(c1.locator("li[data-seccion]").first()).toBeVisible({ timeout: 8000 });
        expect(Math.abs((await alto(c1.getByRole("heading", { level: 2 }))) - yTitulo), "el título del curso no se mueve al cargar").toBeLessThanOrEqual(1);
        expect(await alto(c1.getByRole("button", { name: "Ver el R-18 del curso" })), "los botones de la cabecera del curso no se mueven").toBeCloseTo(yR18, 0);
        const ultima = c1.locator("li[data-seccion]").last();
        const cajaUltima = (await ultima.boundingBox())!;
        expect((await zip.boundingBox())!.y, "el .zip va debajo de la última fila").toBeGreaterThanOrEqual(cajaUltima.y + cajaUltima.height - 1);
        await sinDesplazamientoLateral(page, "P7 con el .zip después de las filas");
        await capturar(page, `5b_zip_despues_de_las_filas_${vista.width}.png`);
      }, vista);
    }
  });
});

// --- Punto 5 · Un Back sin las rutas 34 a 38 (6e9d1c4) ---------------------------------------------------------------------------------
// Corre solo con HUMO_028_VIEJO=1 sobre `api_local.sh --sin-https --humo-025` del Back 6e9d1c4, sin la siembra 028. Todo se ve como antes de la entrega.
test.describe("T974 · Humo con un Back sin las rutas de avisos", () => {
  test.skip(process.env.HUMO_028_VIEJO !== "1", "Corre solo con HUMO_028_VIEJO=1 sobre el Back 6e9d1c4.");
  test.use({ actionTimeout: 15000 });
  test.setTimeout(120_000);

  for (const [correo, llegada] of [[PROFESOR_901, "Mi siguiente paso"], [DIRECCION_AMB, /Mis secciones|Mi siguiente paso|Avance/], [COORDINACION_CURSO, "Mi siguiente paso"]] as const) {
    for (const vista of [CELULAR, ESCRITORIO]) {
      test(`5 · ${correo.split("@")[0]} a ${vista.width} px: sin número, sin error y sin controles nuevos`, async ({ browser, baseURL }) => {
        await comoUsuario(browser, baseURL, correo, llegada, async (page) => {
          const consola: string[] = [];
          page.on("pageerror", (e) => consola.push(String(e)));
          const respuestas: string[] = [];
          page.on("response", (r) => { if (/\/api\/(avisos|recordatorios|fecha-limite)/.test(r.url())) respuestas.push(`${r.status()} ${new URL(r.url()).pathname}`); });
          await page.reload();
          await expect(principal(page).getByRole("heading", { level: 1 })).toBeVisible();
          await page.waitForTimeout(1500);
          const c = campana(page);
          if (await c.count()) await expect(c, "la campana, si está, va sin número").toHaveAttribute("aria-label", "Avisos");
          const cuerpo = await page.locator("body").innerText();
          expect(cuerpo, "ningún error a la vista").not.toMatch(/No pudimos|Error|error inesperado|undefined|\[object/i);
          expect(cuerpo, "ningún control de la entrega 1").not.toMatch(/Enviar recordatorio|Fecha límite del registro|paso vencido/);
          if (await c.count()) {
            await c.click();
            await page.waitForTimeout(500);
            const p = await page.locator("body").innerText();
            expect(p, "el panel, si abre, no trae error").not.toMatch(/No pudimos|undefined|\[object/i);
            await page.keyboard.press("Escape");
          }
          if (correo === COORDINACION_CURSO) {
            await irAlAvance(page);
            await expect(principal(page).getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
            const av = await principal(page).innerText();
            expect(av, "P7 como antes, sin recordatorios ni fecha").not.toMatch(/Enviar recordatorio|Fecha límite|No pudimos cargar el avance/);
          }
          await sinDesplazamientoLateral(page, `5 ${correo}`);
          expect(consola, "ninguna excepción en la página").toEqual([]);
          await capturar(page, `5_back_viejo_${correo.split("@")[0]}_${vista.width}.png`);
          test.info().annotations.push({ type: "rutas nuevas", description: [...new Set(respuestas)].join(" | ") || "ninguna pedida" });
        }, vista);
      });
    }
  }
});
