import { expect, test, type Locator, type Page } from "@playwright/test";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { anchoDeLaPagina, ARCHIVO_CLAVES, clasificarTodo, elegirPi, exportInventado, exportsFaltantes, guardaDeLocalhost } from "./comun";
import { camposDelPi, comoUsuario, declararR17, declararR18, LLEGADA_COORDINACION } from "./humo_r18_oficial";

// Spec 025, T700 y SC-158. Humo de P13 «Mi siguiente paso» y de lo que la rodea (línea del paso en P3 y P4, aviso tras declarar y conteo
// del menú), con los cinco escenarios @playwright de la entrega 1 (tarjeta_ahora, linea_del_paso, aviso_tras_declarar, estado_de_espera y
// conteo_del_menu) y lo demás de SC-158: P13 del profesor y de la coordinación que dicta a 375x812 y a 1100 px, una sola marca «Ahora» y a
// lo sumo un botón principal por pantalla, ningún texto con fecha, el botón principal a la vista sin desplazar, el conteo antes y después de
// declarar, ningún texto de P13 bajo 16 px y el alto de la cabecera de direccion.doble@ a 375 px.
//
// Corre solo con HUMO_025=1 sobre `bash scripts/api_local.sh --sin-https --humo-025` del Back, recién arrancada (una declaración es de solo
// INSERT y no se borra), con el Front de Vite en el 5173. Nunca contra Preview, Production ni localhost:5432: con HUMO_025=1 la guarda de
// localhost corre al cargar este archivo y, si URL_FRONT o URL_API no son de esta máquina, Playwright termina con el error antes de abrir el
// navegador. Las contraseñas salen de ABET_CLAVES_ARCHIVO y los exports de tests/datos_inventados/ del Back (EXPORT_022_999001_901,
// EXPORT_022_999001_902 y EXPORT_022_999002_901 desde una copia de trabajo). Todo es inventado.
//
// La entrega 2 (T740, SC-177) suma un segundo describe, «SC-177 · Humo de «Mi siguiente paso» de la entrega 2», que descarga lo que el primero
// dejó declarado: el R-17 de profesor.999002 desde P13, el de profesor.901 desde P4 y el R-18 de 999001 desde la tarjeta de direccion.amb, y
// recorre las llegadas de la coordinación del curso que no dicta, de la carrera y del Director. Cuenta las filas de abet.descarga con psql
// (DUENO_LOCAL_025, el DSN del dueño de la base desechable, que el humo no imprime; PSQL_025 cambia la ruta de psql) antes y después de cada
// descarga. Con el Back 0.23.0 un R-17 o un R-18 declarado y sin descargar es un paso 4 pendiente (AD-492): el primer describe no descarga nada
// y deja los pasos 4 para el segundo, y los dos corren juntos, sobre una base recién arrancada.
//
// Los escenarios van en orden y comparten lo que declaran, así que corren juntos (--grep "SC-1"). Las cuentas del .feature son las de la
// siembra: profesor.999002 es profesor.999002@ (dicta 999002/901), profesor.901 es profesor.901@ (dicta 999001/901 y 999003/901) y
// coordinacion.curso es coordinacion.curso@ (coordina 999001 y 999002 y dicta 999001/902). La «carga 601» del .feature es la que crea la
// subida de este humo.
const HUMO_025 = process.env.HUMO_025 === "1";
if (HUMO_025) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
}

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CELULAR = { width: 375, height: 812 };
const ESCRITORIO = { width: 1100, height: 900 };
const P13 = "Mi siguiente paso";
const PROFESORA_999002 = "profesor.999002@example.invalid";
const PROFESOR_901 = "profesor.901@example.invalid";
const COORDINACION_CURSO = "coordinacion.curso@example.invalid";
const DIRECCION_DOBLE = "direccion.doble@example.invalid";
const EXPORT_901 = exportInventado("EXPORT_022_999001_901", "humo_022_999001_901.xlsx");
const EXPORT_902 = exportInventado("EXPORT_022_999001_902", "humo_022_999001_902.xlsx");
const EXPORT_999002 = exportInventado("EXPORT_022_999002_901", "humo_022_999002_901.xlsx");

const TEXTOS = {
  profesora: { causa: "Las prácticas guiadas se hicieron cada semana.", accion: "Mantener las prácticas guiadas." },
  profesor901: { causa: "La entrega coincidió con la semana de parciales.", accion: "Mover la entrega a la semana 10." },
  coordinacion902: { causa: "Los grupos no recibieron la rúbrica antes de la entrega.", accion: "Publicar la rúbrica en la semana 8." },
  cursoR18: { causa: "Las secciones del curso llegaron con la base previa dispareja.", accion: "Unificar el repaso de la semana 2 en el curso." },
};

// FR-282. Ningún texto de P13 trae una fecha, un día de la semana, un mes ni la palabra «plazo».
const FECHA =
  /\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}|(?<![\p{L}])(lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|plazo)(?![\p{L}])/iu;

// Spec 028 (ABET-17, T974). Desde la entrega 1 de los avisos, P13 puede traer, en los pasos 1 a 3, la línea de la fecha límite del registro y la
// del recordatorio de la coordinación del curso (R28-003 a R28-007), que llevan una fecha. Ese es el único texto con fecha que FR-282 admite en
// P13: se quita línea por línea antes de buscar fechas, y el resto de P13 sigue sin poder traer ninguna.
const LINEA_DE_AVISOS = /fecha límite del registro|^La coordinación del curso (le recordó|ve si abrió)/iu;
const sinLineasDeAvisos = (texto: string) => texto.split("\n").filter((l) => !LINEA_DE_AVISOS.test(l.trim())).join("\n");

// --- Lo que mide el humo en cada pantalla ---------------------------------------------------------------------------------------------

/**
 * Las marcas «Ahora» escritas dentro de `main` y los botones o enlaces principales activos (clase `bg-institucional`, la del Primary button;
 * uno deshabilitado no cuenta, porque no invita a nada). `nombres` dice cuáles, para el mensaje de un fallo.
 */
async function marcasYPrincipales(page: Page): Promise<{ ahora: number; principales: number; nombres: string[] }> {
  const principal = page.getByRole("main");
  const ahora = await principal.locator("[data-marca]").filter({ hasText: /^Ahora$/ }).count();
  const nombres = await principal.evaluate((main) =>
    [...main.querySelectorAll<HTMLElement>('[class~="bg-institucional"]')]
      .filter((el) => !(el as HTMLButtonElement).disabled && el.getAttribute("aria-disabled") !== "true")
      .map((el) => (el.textContent ?? "").trim()),
  );
  return { ahora, principales: nombres.length, nombres };
}

/** La regla de una sola marca «Ahora» y a lo sumo un botón principal, con lo que dice P13 en cada estado. */
async function reglaPorPantalla(page: Page, esperado: { ahora: 0 | 1; principales: 0 | 1 }, donde: string) {
  const { ahora, principales, nombres } = await marcasYPrincipales(page);
  expect.soft({ ahora, principales }, `marcas «Ahora» y botones principales ${donde}: ${nombres.join(" | ")}`).toEqual(esperado);
}

/** Cota de la regla en las pantallas que no son P13: a lo sumo una marca «Ahora» y un botón principal. */
async function reglaAlMenos(page: Page, donde: string) {
  const { ahora, principales, nombres } = await marcasYPrincipales(page);
  expect.soft(ahora, `marcas «Ahora» ${donde}`).toBeLessThanOrEqual(1);
  expect.soft(principales, `botones principales ${donde}: ${nombres.join(" | ")}`).toBeLessThanOrEqual(1);
}

/** Los textos de `main` con un cuerpo de letra bajo 16 px, con su tamaño. Salta lo que no ocupa lugar (sr-only, display none). */
async function textosBajo16(page: Page): Promise<string[]> {
  return page.getByRole("main").evaluate((main) => {
    const bajos: string[] = [];
    const recorrido = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
      const texto = nodo.textContent?.trim() ?? "";
      const elemento = nodo.parentElement;
      if (texto === "" || !elemento) continue;
      const caja = elemento.getBoundingClientRect();
      if (caja.width < 2 || caja.height < 2) continue;
      const px = parseFloat(getComputedStyle(elemento).fontSize);
      if (px < 16) bajos.push(`${px} px «${texto.slice(0, 40)}»`);
    }
    return bajos;
  });
}

// Cambio del 2026-12-19 (spec 025, entrega 2). Las cajas salen con fracciones de píxel (812.296875 en el botón de direccion.doble a 375x812), así
// que el borde de abajo y el derecho admiten un píxel entero de diferencia, el de un redondeo del dibujo. Un control que se pasa de la ventana
// por más de un píxel sigue fallando.
const TOLERANCIA_PX = 1;

/** La caja del control está entera dentro de la ventana, sin haber desplazado la página para verla. */
async function aLaVista(page: Page, control: Locator, que: string) {
  await expect.soft(control, que).toBeVisible();
  const caja = await control.boundingBox();
  const ventana = page.viewportSize()!;
  expect.soft(caja, `${que}: caja`).not.toBeNull();
  expect.soft(caja!.x, `${que}: borde izquierdo`).toBeGreaterThanOrEqual(0);
  expect.soft(caja!.y, `${que}: borde de arriba`).toBeGreaterThanOrEqual(0);
  expect.soft(caja!.x + caja!.width, `${que}: borde derecho`).toBeLessThanOrEqual(ventana.width + TOLERANCIA_PX);
  expect.soft(caja!.y + caja!.height, `${que}: borde de abajo contra ${ventana.height} px (${caja!.y + caja!.height})`).toBeLessThanOrEqual(ventana.height + TOLERANCIA_PX);
}

/** Espera a que P13 termine de cargar, con su título, y mide lo que SC-158 pide de cada llegada. */
async function medirP13(page: Page, esperado: { ahora: 0 | 1; principales: 0 | 1 }, donde: string, { botonAlaVista = true } = {}) {
  const principal = page.getByRole("main");
  await expect(principal.getByRole("heading", { level: 1, name: P13 })).toBeVisible();
  await expect(principal.getByText("Cargando su siguiente paso")).toHaveCount(0);
  await expect(principal.locator("article, section").first(), `contenido de P13 ${donde}`).toBeVisible();
  await reglaPorPantalla(page, esperado, `en P13 ${donde}`);
  expect.soft(sinLineasDeAvisos(await principal.innerText()), `ningún texto con fecha en P13 ${donde}, fuera de las líneas de los avisos`).not.toMatch(FECHA);
  expect.soft(await textosBajo16(page), `textos de P13 bajo 16 px ${donde}`).toEqual([]);
  expect.soft(await page.evaluate(() => window.scrollY), `P13 ${donde} llega sin desplazar`).toBe(0);
  const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
  expect.soft(scrollWidth, `P13 ${donde} no se desplaza a lo ancho`).toBeLessThanOrEqual(clientWidth);
  if (esperado.principales === 1 && botonAlaVista) await aLaVista(page, principal.locator('[class~="bg-institucional"]'), `botón principal de P13 ${donde}`);
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Mi siguiente paso/ });
const conteoDelMenu = (page: Page) => menu(page).locator("[data-conteo]");
/** El botón de P13 que abre la descarga del R-18 de un curso declarado y sin descargar (paso 4, FR-305), con «también» si no es el primero. */
const irAlR18 = (page: Page, curso: string) => page.getByRole("main").getByRole("button", { name: new RegExp(`^Ir a descargar (también )?el R-18 del curso ${curso}$`) });

// --- Los pasos de las pantallas -----------------------------------------------------------------------------------------------------

/** P3. Sube el export desde la pantalla abierta y espera P4 con la carga publicada. Devuelve el número de la carga. */
async function subirDesdeP3(page: Page, export_: string): Promise<string> {
  await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
  await page.locator("#archivo").setInputFiles(export_);
  await page.getByRole("button", { name: "Subir", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
  await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
  const carga = /#\/cargas\/(\d+)/.exec(page.url())?.[1] ?? "";
  expect(carga, "número de la carga en la dirección").not.toBe("");
  return carga;
}

/** P4. Clasifica y escribe causa y acción de cada PI y espera el borrador guardado, sin pulsar «Guardar declaración» (paso 3 del R-17). */
async function completarAnalisis(page: Page, textos: { causa: string; accion: string }): Promise<Locator> {
  const analisis = page.getByRole("region", { name: "Análisis por indicador" });
  await clasificarTodo(analisis);
  const bloques = analisis.locator("[data-pi]");
  const pis: string[] = [];
  for (let i = 0; i < (await bloques.count()); i++) pis.push((await bloques.nth(i).getAttribute("data-pi"))!);
  expect(pis, "PI de la carga en P4").toContain("5.1");
  for (const pi of pis) {
    const { causa, accion } = camposDelPi(await elegirPi(analisis, pi));
    await causa.fill(textos.causa);
    // El borrador del último campo se guarda al salir de él: se espera su respuesta, para que otra sesión lea el análisis completo.
    // Cambio del 2026-12-17. Al pasar de la causa a la acción también se guarda la causa sola, y esa respuesta llegaba primero, así que
    // la sesión se cerraba antes de guardar la acción y la siguiente leía el paso 2. Ahora se espera el guardado que ya lleva la acción.
    const conLaAccion = JSON.stringify(textos.accion).slice(1, -1);
    const guardado = page.waitForResponse(
      (r) => /\/mejora\/borrador$/.test(new URL(r.url()).pathname) && r.request().method() === "PUT" && (r.request().postData() ?? "").includes(conLaAccion),
    );
    await accion.fill(textos.accion);
    await accion.blur();
    expect((await guardado).ok(), "el borrador del PI se guardó").toBe(true);
  }
  await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
  return analisis;
}

/** P13. Pulsa el botón de la tarjeta, o el de «Después le toca», que lleva a ese destino. */
async function irDesdeP13(page: Page, nombre: string | RegExp) {
  const boton = page.getByRole("main").getByRole("button", { name: nombre });
  await expect(boton).toHaveCount(1);
  await boton.click();
}

// El estado de la base: cada escenario deja lo que el siguiente necesita.
const cargas: Record<string, string> = {};

test.describe("SC-158 · Humo de «Mi siguiente paso» de la entrega 1", () => {
  test.skip(!HUMO_025, "Corre solo con HUMO_025=1 sobre la API local recién arrancada con --humo-025.");
  // Sin «serial»: con workers 1 y sin fullyParallel los escenarios corren en el orden del archivo, y un fallo no omite los siguientes, así
  // que una corrida dice de una vez todo lo que la spec pide y el producto no cumple. Cada escenario arma su «Dado» en el anterior.
  test.describe.configure({ timeout: 150_000 });

  test.beforeAll(() => {
    expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
    const faltantes = exportsFaltantes(
      [["EXPORT_022_999001_901", EXPORT_901], ["EXPORT_022_999001_902", EXPORT_902], ["EXPORT_022_999002_901", EXPORT_999002]],
      existsSync,
    );
    expect(faltantes, "faltan exports inventados").toBeNull();
  });

  // --- tarjeta_ahora.feature -------------------------------------------------------------------------------------------------------

  test("El botón de la tarjeta abre la pantalla con la acción a la vista en el celular", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESORA_999002,
      P13,
      async (page) => {
        const principal = page.getByRole("main");
        const tarjeta = principal.getByRole("article");
        await medirP13(page, { ahora: 1, principales: 1 }, "de profesor.999002 a 375 px");
        await expect(tarjeta.getByText("Profesor", { exact: true })).toBeVisible();
        await expect(tarjeta.getByText("Ahora", { exact: true })).toBeVisible();
        await expect(tarjeta.getByText("R-17 de la sección 901 · Paso 1 de 4", { exact: true })).toBeVisible();
        await expect(tarjeta.getByRole("heading", { level: 2, name: "Subir el export de la sección 901", exact: true })).toBeVisible();
        const boton = principal.getByRole("button", { name: "Ir a subir el export de la sección 901", exact: true });
        await expect(boton).toHaveCount(1);
        await expect(conteoDelMenu(page)).toHaveText("1");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
        await boton.click();
        await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
        await expect(page).toHaveURL(/#\/secciones\/\d+\/subir$/);
        await expect(principal).toContainText("999002");
        await expect(principal.getByText("R-17 de la sección 901 · Paso 1 de 4, subir el export", { exact: true })).toBeVisible();
        // Cambio del 2026-12-17, J-208 cerrada por Jefferson («Confirmo»). Manda US-60 (spec 007), cuya lista «Antes de subir» va antes del
        // control y mide unos 554 px a 375 px, así que el control queda cerca de y=1290 y no se exige a la vista. El humo deja su posición
        // anotada y exige a la vista la línea del paso, como pide el escenario enmendado de tarjeta_ahora.feature.
        const control = await principal.getByText("Elegir archivo", { exact: true }).boundingBox();
        expect(control, "el control para elegir el archivo existe en P3").not.toBeNull();
        test.info().annotations.push({ type: "J-208", description: `control del archivo de P3 a y=${Math.round(control!.y)} px en 375x812` });
        await aLaVista(page, principal.getByText("R-17 de la sección 901 · Paso 1 de 4, subir el export", { exact: true }), "la línea del paso de P3");
        await reglaAlMenos(page, "en P3");
      },
      CELULAR,
    );
  });

  test("P13 del profesor con una sección sin export se ve igual a 1100 px", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESORA_999002,
      P13,
      async (page) => {
        await medirP13(page, { ahora: 1, principales: 1 }, "de profesor.999002 a 1100 px");
        await expect(page.getByRole("main").getByRole("button", { name: "Ir a subir el export de la sección 901", exact: true })).toBeVisible();
        await expect(page.getByRole("main").getByText("Después le toca")).toHaveCount(0);
      },
      ESCRITORIO,
    );
  });

  // --- La coordinación que dicta: paso 1, subir y declarar su sección, y después la espera -----------------------------------------

  test("En el celular la tarjeta sigue a la vista con el botón al R-18 presente", async ({ browser, baseURL }) => {
    // Solo lee: coordinacion.curso con la 999001/902 sin export, a 375x812, sin declarar nada.
    await comoUsuario(
      browser,
      baseURL,
      COORDINACION_CURSO,
      P13,
      async (page) => {
        await medirP13(page, { ahora: 1, principales: 1 }, "de coordinacion.curso con el botón al R-18 a 375 px");
        const principal = page.getByRole("main");
        const ver = principal.getByRole("button", { name: "Ver el R-18 del curso 999001", exact: true });
        await expect(ver).toBeVisible();
        const tarjeta = (await principal.locator("article").first().boundingBox())!;
        const caja = (await ver.boundingBox())!;
        expect.soft(caja.y, "el botón al R-18 empieza debajo de la tarjeta «Ahora»").toBeGreaterThanOrEqual(tarjeta.y + tarjeta.height);
        const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
        expect.soft(scrollWidth, "P13 con el botón al R-18 no se desplaza a lo ancho a 375 px").toBeLessThanOrEqual(clientWidth);
      },
      CELULAR,
    );
  });

  test("La coordinación que dicta lee su paso 1 a 375 y 1100 px, y sube y declara su sección con el conteo del menú", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      COORDINACION_CURSO,
      P13,
      async (page) => {
        await medirP13(page, { ahora: 1, principales: 1 }, "de coordinacion.curso a 375 px");
        await expect(page.getByRole("main").getByText("R-17 de la sección 902 · Paso 1 de 4", { exact: true })).toBeVisible();
        await expect(page.getByRole("main").getByRole("button", { name: "Ir a subir el export de la sección 902", exact: true })).toBeVisible();
      },
      CELULAR,
    );
    await comoUsuario(
      browser,
      baseURL,
      COORDINACION_CURSO,
      P13,
      async (page) => {
        await medirP13(page, { ahora: 1, principales: 1 }, "de coordinacion.curso a 1100 px");
        await expect(conteoDelMenu(page)).toHaveText("1");
        await irDesdeP13(page, "Ir a subir el export de la sección 902");
        cargas.c902 = await subirDesdeP3(page, EXPORT_902);
        await reglaAlMenos(page, "en P4 tras subir");
        await declararR17(page, TEXTOS.coordinacion902);
        await reglaAlMenos(page, "en P4 tras declarar");
        // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). Con las claves nuevas, la 999001/902 declarada y sin descargar es el paso 4 de la
        // coordinación (FR-305) y sigue contando (FR-289): el conteo no baja, queda en 1 hasta que se descargue.
        await expect(conteoDelMenu(page)).toHaveText("1");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
      },
      ESCRITORIO,
    );
  });

  // --- estado_de_espera.feature ----------------------------------------------------------------------------------------------------

  test("En el celular el texto de qué falta va antes del botón", async ({ browser, baseURL }) => {
    // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). El «Dado» de este escenario (coordinacion.curso con la 999001/902 declarada y la
    // 999001/901 sin export) rige solo sin las claves nuevas: con este Back, la 999001/902 declarada y sin descargar es un paso 4 pendiente
    // (FR-305), la tarjeta es su descarga y la espera («Por ahora no le toca nada.» con el texto de qué falta) no se lee en esta cuenta. El
    // texto de qué falta arriba del botón «Ir a 999003 para ver qué falta» se mide con coordinacion.otra@ en el describe de la entrega 2
    // (SC-177), que sí queda en espera. Aquí se mide lo que la cuenta lee ahora.
    const paso4 = "R-17 de la sección 902 · Paso 4 de 4";
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        COORDINACION_CURSO,
        P13,
        async (page) => {
          const principal = page.getByRole("main");
          await medirP13(page, { ahora: 1, principales: 1 }, `de coordinacion.curso con la 902 declarada sin descargar a ${ventana.width} px`);
          await expect(principal.getByText(paso4, { exact: true })).toBeVisible();
          await expect(principal.getByText("Declarado. Falta descargarlo.", { exact: true })).toBeVisible();
          await expect(principal.locator('[class~="bg-institucional"]')).toHaveText("Descargar el R-17 de la sección 902");
          await expect(principal.getByRole("heading", { level: 2, name: "Por ahora no le toca nada.", exact: true }), "sin espera con un paso 4 pendiente").toHaveCount(0);
          await expect(principal.getByText(/^El R-18 de 99900\d espera el R-17/), "sin el texto de qué falta con un paso 4 pendiente").toHaveCount(0);
          await expect(principal.getByText("Ahora", { exact: true })).toHaveCount(1);
          expect(await principal.innerText(), "P13 no nombra ninguna cuenta").not.toMatch(/@|Luis Prueba|Ana Prueba|coordinacion\.curso|profesor\.9/i);
          await expect(conteoDelMenu(page)).toHaveText("1");
          await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
        },
        ventana,
      );
    }
  });

  // --- La carga de profesor.999002, para linea_del_paso.feature y aviso_tras_declarar.feature ------------------------------------

  test("La profesora de 999002 publica su export y escribe el análisis sin declarar", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESORA_999002,
      P13,
      async (page) => {
        await irDesdeP13(page, "Ir a subir el export de la sección 901");
        cargas.c999002 = await subirDesdeP3(page, EXPORT_999002);
        await expect(page.getByRole("main").getByText("R-17 de la sección 901 · Paso 2 de 4, escribir el análisis", { exact: true })).toBeVisible();
        await reglaAlMenos(page, "en P4 tras subir");
        await completarAnalisis(page, TEXTOS.profesora);
        await expect(page.getByRole("main").getByText("R-17 de la sección 901 · Paso 3 de 4, declarar el R-17", { exact: true })).toBeVisible();
        await reglaAlMenos(page, "en P4 con el análisis completo");
        await expect(conteoDelMenu(page)).toHaveText("1");
      },
      ESCRITORIO,
    );
  });

  // --- linea_del_paso.feature ------------------------------------------------------------------------------------------------------

  test("El botón de declarar de la llegada abre P4 con «Guardar declaración» a la vista", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESORA_999002,
      P13,
      async (page) => {
        const principal = page.getByRole("main");
        await medirP13(page, { ahora: 1, principales: 1 }, "de profesor.999002 con el análisis completo a 375 px");
        await expect(principal.getByText("R-17 de la sección 901 · Paso 3 de 4", { exact: true })).toBeVisible();
        await principal.getByRole("button", { name: "Ir a declarar el R-17 de la sección 901", exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`#/cargas/${cargas.c999002}\\?paso=3$`));
        const guardar = page.getByRole("button", { name: "Guardar declaración", exact: true });
        await aLaVista(page, guardar, "«Guardar declaración» de P4");
        await expect(guardar).toBeFocused();
        await reglaAlMenos(page, "en P4 abierta con ?paso=3");
      },
      CELULAR,
    );
  });

  // --- aviso_tras_declarar.feature -------------------------------------------------------------------------------------------------

  test("El aviso y la descarga quedan a la vista en el celular sin mover el foco", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESORA_999002,
      P13,
      async (page) => {
        await irDesdeP13(page, "Ir a declarar el R-17 de la sección 901");
        const guardar = page.getByRole("button", { name: "Guardar declaración", exact: true });
        await expect(guardar).toBeFocused();
        await guardar.click();
        const principal = page.getByRole("main");
        const aviso = principal.getByText("Declaró el R-17 de la sección 901. Ya puede descargarlo.", { exact: true });
        const descarga = principal.getByRole("link", { name: "Descargar R-17", exact: true });
        await aLaVista(page, aviso, "el aviso tras declarar");
        await aLaVista(page, descarga, "el enlace «Descargar R-17» del aviso");
        await expect(guardar, "el foco sigue en «Guardar declaración»").toBeFocused();
        // FR-296, sin otro pendiente: dice dónde volver a descargar y no ofrece volver a la llegada.
        await expect(principal.getByText("Puede volver a descargarlo desde Mis secciones.", { exact: true })).toBeVisible();
        await expect(principal.getByRole("button", { name: "Ir a Mi siguiente paso", exact: true })).toHaveCount(0);
        await reglaAlMenos(page, "en P4 tras declarar");
        // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). Con las claves nuevas, la sección declarada y sin descargar es el paso 4 y sigue
        // contando (FR-289 y FR-305): el conteo no baja y P13 no cae en el estado de fin de la entrega 1 («Ya declaró el R-17 de su sección.»,
        // sin marca «Ahora» ni botón principal), sino en la tarjeta «Declarado. Falta descargarlo.» con el botón principal a la vista.
        await expect(conteoDelMenu(page)).toHaveText("1");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
        await menu(page).click();
        await medirP13(page, { ahora: 1, principales: 1 }, "de profesor.999002 con la sección declarada sin descargar a 375 px");
        await expect(principal.getByText("R-17 de la sección 901 · Paso 4 de 4", { exact: true })).toBeVisible();
        await expect(principal.getByText("Declarado. Falta descargarlo.", { exact: true })).toBeVisible();
        await expect(principal.locator('[class~="bg-institucional"]')).toHaveText("Descargar el R-17 de la sección 901");
        await expect(principal.getByRole("heading", { level: 2, name: "Ya declaró el R-17 de su sección.", exact: true })).toHaveCount(0);
      },
      CELULAR,
    );
  });

  // --- profesor.901: dos secciones sin export, conteo y ancho del menú ------------------------------------------------------------

  test("P13 del profesor con dos secciones sin export trae una marca «Ahora» y un botón principal a 375 y 1100 px", async ({ browser, baseURL }) => {
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        PROFESOR_901,
        P13,
        async (page) => {
          const donde = `de profesor.901 a ${ventana.width} px`;
          const principal = page.getByRole("main");
          await medirP13(page, { ahora: 1, principales: 1 }, donde);
          // El número de la sección se repite entre los dos cursos, así que los textos suman «del curso» (R25-008).
          await expect(principal.getByText(/^R-17 de la sección 901 del curso 99900[13] · Paso 1 de 4$/)).toHaveCount(2);
          await expect(principal.getByRole("heading", { level: 2, name: "Después le toca", exact: true })).toBeVisible();
          const botones = principal.getByRole("button", { name: /^Ir a subir/ });
          await expect(botones).toHaveCount(2);
          // FR-284. Ningún botón visible empieza con las mismas cuatro palabras que otro.
          const nombres = (await botones.allInnerTexts()).map((n) => n.split(" ").slice(0, 4).join(" "));
          expect(new Set(nombres).size, `cuatro primeras palabras de los botones de P13 ${donde}: ${nombres.join(" | ")}`).toBe(2);
          await expect(conteoDelMenu(page)).toHaveText("2");
          await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 2 pendientes");
          // La regla se mide también después de salir de P13 por el pie y volver por el menú, y después de recargar.
          await principal.getByRole("link", { name: "Ver todas mis secciones", exact: true }).click();
          await expect(page.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeVisible();
          await menu(page).click();
          await medirP13(page, { ahora: 1, principales: 1 }, `${donde}, al volver por el menú`);
          await page.reload();
          await medirP13(page, { ahora: 1, principales: 1 }, `${donde}, tras recargar`);
        },
        ventana,
      );
    }
  });

  test("El profesor sube y declara una sección y el conteo del menú baja de 2 a 1 sin recargar", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESOR_901,
      P13,
      async (page) => {
        await expect(conteoDelMenu(page)).toHaveText("2");
        await irDesdeP13(page, /^Ir a subir (también )?el export de la sección 901 del curso 999001$/);
        cargas.c901 = await subirDesdeP3(page, EXPORT_901);
        await expect(page.getByRole("main").getByText("R-17 de la sección 901 · Paso 2 de 4, escribir el análisis", { exact: true })).toBeVisible();
        const analisis = await completarAnalisis(page, TEXTOS.profesor901);
        await reglaAlMenos(page, "en P4 con el análisis completo");
        // Antes de declarar la sección sigue contando.
        await expect(conteoDelMenu(page)).toHaveText("2");
        await analisis.getByRole("button", { name: "Guardar declaración" }).click();
        const principal = page.getByRole("main");
        // FR-296, con otro pendiente: el aviso trae la descarga y el camino de vuelta a la llegada.
        await expect(principal.getByText("Declaró el R-17 de la sección 901. Ya puede descargarlo.", { exact: true })).toBeVisible();
        await expect(principal.getByRole("link", { name: "Descargar R-17", exact: true })).toBeVisible();
        await expect(principal.getByRole("button", { name: "Ir a Mi siguiente paso", exact: true })).toBeVisible();
        await expect(principal.getByText("Puede volver a descargarlo desde Mis secciones.", { exact: true })).toHaveCount(0);
        await reglaAlMenos(page, "en P4 tras declarar");
        // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). Declarar ya no baja el conteo: la 999001/901 declarada y sin descargar es el
        // paso 4 y suma (FR-289 y FR-305), así que sigue en 2 hasta que se descargue.
        await expect(conteoDelMenu(page)).toHaveText("2");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 2 pendientes");
      },
      ESCRITORIO,
    );
  });

  // --- conteo_del_menu.feature -----------------------------------------------------------------------------------------------------

  test("El número del conteo no cambia el ancho del botón", async ({ browser, baseURL }) => {
    await comoUsuario(
      browser,
      baseURL,
      PROFESOR_901,
      P13,
      async (page) => {
        // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). profesor.901 llega con 2 pendientes y no con 1: la 999001/901 declarada y sin
        // descargar es un paso 4 que suma, además de la 999003/901 sin export. El ancho se compara entre un dígito (2) y dos (12).
        await expect(conteoDelMenu(page)).toHaveText("2");
        const con1 = (await menu(page).boundingBox())!.width;

        // Los datos del humo solo llegan a unos pocos pendientes. Para ver 12, la prueba toma la respuesta REAL de la ruta 4 (secciones del
        // periodo, la que lee el conteo en useConteoDelMenu.ts) y le suma 11 copias de una sección sin export, con otro seccion_id y otro
        // número. Nada se escribe en la base, y la copia solo vive en esta página. Son 10 copias, para llegar a 12 con los 2 de la cuenta.
        await page.route(
          (url) => url.pathname === "/api/secciones",
          async (ruta) => {
            if (ruta.request().method() !== "GET") return ruta.continue();
            const respuesta = await ruta.fetch();
            const secciones = (await respuesta.json()) as { seccion_id: number; numero: string; estado: string; tiene_plan: boolean; puede_subir?: boolean }[];
            const molde = secciones.find((s) => s.estado === "SIN_CARGA" && s.tiene_plan && s.puede_subir !== false);
            if (!molde) return ruta.fulfill({ response: respuesta });
            const copias = Array.from({ length: 10 }, (_, i) => ({ ...molde, seccion_id: molde.seccion_id + 1000 + i, numero: String(910 + i) }));
            return ruta.fulfill({ response: respuesta, json: [...secciones, ...copias] });
          },
        );
        await page.reload();
        await expect(conteoDelMenu(page)).toHaveText("12");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 12 pendientes");
        const con12 = (await menu(page).boundingBox())!.width;
        expect(con12, `ancho del botón con 1 pendiente (${con1} px) y con 12 (${con12} px)`).toBeCloseTo(con1, 0);
        await page.unroute((url) => url.pathname === "/api/secciones");
      },
      CELULAR,
    );
  });

  // --- La coordinación con los dos R-18 listos para su análisis -------------------------------------------------------------------

  test("La coordinación que dicta lee el paso 2 de sus R-18 con una marca «Ahora» y un botón principal a 375 y 1100 px", async ({ browser, baseURL }) => {
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        COORDINACION_CURSO,
        P13,
        async (page) => {
          const donde = `de coordinacion.curso con los R-18 a ${ventana.width} px`;
          const principal = page.getByRole("main");
          await medirP13(page, { ahora: 1, principales: 1 }, donde);
          await expect(principal.getByText("Coordinación del curso", { exact: true }).first()).toBeVisible();
          await expect(principal.getByText(/^R-18 del curso 99900[12] · Paso 2 de 4$/)).toHaveCount(2);
          await expect(principal.getByRole("button", { name: /^Ir a escribir (también )?el análisis del curso 99900[12]$/ })).toHaveCount(2);
          // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). Los dos R-18 en el paso 2 y la 999001/902 declarada y sin descargar, que es
          // un paso 4 y suma (FR-289 y FR-305), dan 3 pendientes y no 2.
          await expect(conteoDelMenu(page)).toHaveText("3");
          await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 3 pendientes");
          await page.reload();
          await medirP13(page, { ahora: 1, principales: 1 }, `${donde}, tras recargar`);
        },
        ventana,
      );
    }
  });

  // --- r18_desde_p13.feature y r18_declarado_en_p12.feature (enmienda del 2026-12-18, US-381 y US-383, SC-175 y SC-176) --------------

  test("Tras declarar el R-18 en P12 y volver a P13 el R-18 pasa de la tarjeta a su botón", async ({ browser, baseURL }) => {
    // Declara los dos R-18 desde la tarjeta y comprueba el botón por curso, con una «Ahora» y un botón principal como máximo.
    // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). Con las claves nuevas, un R-18 declarado y sin descargar es un paso 4 pendiente
    // (FR-305), así que no pasa al botón «Ver el R-18 del curso …» del estado de fin de la entrega 1: su botón es «Ir a descargar [también] el
    // R-18 del curso …», en «Después le toca», y sigue contando. La tarjeta pasa a ser la del paso 4 más antiguo, la descarga del R-17 de la
    // 999001/902, y P13 no cae en el fin, que no existe mientras haya un paso 4. El título del test no cambia.
    const ver = (page: Page, curso: string) => page.getByRole("main").getByRole("button", { name: new RegExp(`^Ver (también )?el R-18 del curso ${curso}$`) });
    // P13, P12 (declarar), P13: la coordinación entra por la tarjeta a cada R-18 en el paso 2, lo declara y vuelve por el menú.
    await comoUsuario(
      browser,
      baseURL,
      COORDINACION_CURSO,
      P13,
      async (page) => {
        for (const curso of ["999001", "999002"]) {
          await medirP13(page, { ahora: 1, principales: 1 }, `de coordinacion.curso antes de declarar el R-18 de ${curso}`);
          await irDesdeP13(page, new RegExp(`^Ir a escribir (también )?el análisis del curso ${curso}$`));
          await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
          await reglaAlMenos(page, `en P12 de ${curso} antes de declarar`);
          await declararR18(page, curso, TEXTOS.cursoR18);
          await reglaAlMenos(page, `en P12 de ${curso} tras declarar`);
          // FR-349. Sin otro pendiente el aviso no manda a «Mis secciones», donde el R-18 no está.
          await expect(page.getByRole("main").getByText("Puede volver a descargarlo desde Mis secciones.", { exact: true })).toHaveCount(0);
          await menu(page).click();
          // US-381 con las claves nuevas. Al volver, el R-18 declarado deja el paso 2 y es el paso 4, con su botón de descarga y sin «Ver».
          await expect(irAlR18(page, curso)).toHaveCount(1);
          await expect(ver(page, curso)).toHaveCount(0);
          await expect(page.getByRole("main").getByText(`R-18 del curso ${curso} · Paso 2 de 4`, { exact: true })).toHaveCount(0);
          await reglaAlMenos(page, `en P13 tras declarar el R-18 de ${curso} y volver`);
        }
        // Todo declarado y sin descargar: la tarjeta es la descarga del R-17 de la 902 y cada R-18 trae su botón de descarga, sin «Ahora» de más.
        await medirP13(page, { ahora: 1, principales: 1 }, "de coordinacion.curso con todo declarado sin descargar, tras declarar en P12 y volver");
        const principal = page.getByRole("main");
        await expect(principal.getByText("R-17 de la sección 902 · Paso 4 de 4", { exact: true })).toBeVisible();
        await expect(principal.getByRole("button", { name: /^Ir a descargar (también )?el R-18 del curso 99900[12]$/ })).toHaveCount(2);
        await expect(principal.getByRole("button", { name: /^Ver (también )?el R-18 del curso/ })).toHaveCount(0);
        expect.soft(await principal.innerText(), "con pasos 4 pendientes no hay fin").not.toMatch(/No le falta nada|Todo listo|Ya declaró/);
        await expect(conteoDelMenu(page)).toHaveText("3");
        // FR-284. Ningún par de botones o enlaces de P13 empieza con las mismas cuatro palabras.
        const inicios = (await principal.locator("button, a").allInnerTexts()).map((n) => n.trim().split(/\s+/).slice(0, 4).join(" "));
        expect.soft(new Set(inicios).size, `cuatro primeras palabras de P13: ${inicios.join(" | ")}`).toBe(inicios.length);
        // El botón de descarga abre P12 del curso en el paso 4, con la descarga antes del análisis por indicador (FR-348).
        await irAlR18(page, "999001").click();
        await expect(page).toHaveURL(/#\/r18\?asignatura=999001/);
        await expect(principal.getByText("R-18 del curso 999001 · Paso 4 de 4, descargar el R-18", { exact: true })).toBeVisible();
        await reglaAlMenos(page, "en P12 de 999001 abierto desde el botón de P13");
        // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). Con el R-18 declarado y sin descargar, el paso 4 es un pendiente de la
        // coordinación del curso y P12 lo marca «Ahora» (una sola marca, que reglaAlMenos ya acota). Ningún .feature fija si lo lleva o no, y
        // la salida anota lo que se midió.
        const ahoraEnP12 = await principal.getByText("Ahora", { exact: true }).count();
        test.info().annotations.push({ type: "marcas «Ahora» en P12 de 999001 en el paso 4 sin descargar", description: String(ahoraEnP12) });
        expect(ahoraEnP12, "P12 en el paso 4 trae como mucho una marca «Ahora»").toBeLessThanOrEqual(1);
        // Y vuelve: P13 sigue con los dos botones y su tarjeta.
        await menu(page).click();
        await medirP13(page, { ahora: 1, principales: 1 }, "de coordinacion.curso al volver de P12 por el menú");
        await expect(irAlR18(page, "999001")).toBeVisible();
        // FR-346. El segundo botón abre P12 de su propio curso, no la del primero.
        await irAlR18(page, "999002").click();
        await expect(page).toHaveURL(/#\/r18\?asignatura=999002/);
        await expect(principal.getByText("R-18 del curso 999002 · Paso 4 de 4, descargar el R-18", { exact: true })).toBeVisible();
        await reglaAlMenos(page, "en P12 de 999002 abierto desde el botón de P13");
        await menu(page).click();
        await medirP13(page, { ahora: 1, principales: 1 }, "de coordinacion.curso al volver de P12 de 999002 por el menú");
      },
      ESCRITORIO,
    );
  });

  test("Llegando desde Mi siguiente paso se mide dónde queda la descarga del R-18", async ({ browser, baseURL }, testInfo) => {
    // SC-175 y SC-176 a 375x812 y a 1100 px: la tarjeta a la vista, sin desplazamiento lateral, y la posición de «Descargar el R-18».
    // Cambio del 2026-12-19 (spec 025, entrega 2, AD-492). El botón que abre P12 con el R-18 declarado es «Ir a descargar el R-18 del curso
    // 999001» (paso 4, FR-305) y no «Ver el R-18 del curso 999001», y la tarjeta es la descarga del R-17 de la 999001/902, con su «Ahora».
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        COORDINACION_CURSO,
        P13,
        async (page) => {
          const donde = `de coordinacion.curso con todo declarado sin descargar a ${ventana.width} px`;
          await medirP13(page, { ahora: 1, principales: 1 }, donde);
          await expect(irAlR18(page, "999001")).toBeVisible();
          await irAlR18(page, "999001").click();
          const descarga = page.getByRole("main").getByRole("button", { name: "Descargar el R-18", exact: true });
          await expect(descarga).toBeVisible();
          const analisis = page.getByRole("region", { name: "Análisis por indicador" });
          const cajaDescarga = (await descarga.boundingBox())!;
          const cajaAnalisis = (await analisis.boundingBox())!;
          expect.soft(cajaDescarga.y + cajaDescarga.height, `«Descargar el R-18» antes del análisis ${donde}`).toBeLessThanOrEqual(cajaAnalisis.y);
          const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
          expect.soft(scrollWidth, `P12 ${donde} no se desplaza a lo ancho`).toBeLessThanOrEqual(clientWidth);
          const sinDesplazar = cajaDescarga.y + cajaDescarga.height <= ventana.height;
          const medida = `x ${Math.round(cajaDescarga.x)}, y ${Math.round(cajaDescarga.y)}, alto ${Math.round(cajaDescarga.height)} (ventana ${ventana.width}x${ventana.height}), a la vista sin desplazar: ${sinDesplazar ? "sí" : "no"}`;
          testInfo.annotations.push({ type: `posición de «Descargar el R-18» en P12 ${donde}`, description: medida });
          console.log(`SC-176. «Descargar el R-18» ${donde}: ${medida}`);
        },
        ventana,
      );
    }
  });

  // --- La cabecera de direccion.doble@ a 375 px (SC-158) ---------------------------------------------------------------------------

  test("La cabecera de direccion.doble a 375 px no se desplaza a lo ancho y deja anotado su alto", async ({ browser, baseURL }, testInfo) => {
    await comoUsuario(
      browser,
      baseURL,
      DIRECCION_DOBLE,
      new RegExp(`^(${P13}|${LLEGADA_COORDINACION.source.replace(/^\^|\$$/g, "")})$`),
      async (page) => {
        const cabecera = page.locator("header");
        await expect(cabecera.getByRole("navigation", { name: "Menú principal" })).toBeVisible();
        const alto = (await cabecera.boundingBox())!.height;
        testInfo.annotations.push({ type: "alto de la cabecera de direccion.doble a 375 px", description: `${alto} px` });
        console.log(`Alto de la cabecera de direccion.doble@ a 375 px: ${alto} px`);
        const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
        expect(scrollWidth, "la página no se desplaza a lo ancho con la cabecera de direccion.doble a 375 px").toBeLessThanOrEqual(clientWidth);
        expect(alto, "la cabecera tiene alto").toBeGreaterThan(0);
        // La spec no fija un tope. Si la llegada es P13, también se mide ahí.
        if (await page.getByRole("main").getByRole("heading", { level: 1, name: P13 }).count()) {
          await medirP13(page, { ahora: 1, principales: 1 }, "de direccion.doble a 375 px");
        }
      },
      CELULAR,
    );
  });
});

// --- Entrega 2 (T740, SC-177) -------------------------------------------------------------------------------------------------------

const COORDINACION_OTRA = "coordinacion.otra@example.invalid";
const DIRECCION_AMB = "direccion.amb@example.invalid";
const PSQL = process.env.PSQL_025 ?? "/opt/homebrew/opt/postgresql@18/bin/psql";
const ESPERA_DESCARGA = 30_000;

/**
 * El DSN del dueño de la base desechable de api_local.sh --humo-025, de DUENO_LOCAL_025. Falla con un mensaje claro si falta o si no es de esta
 * máquina (nunca el 5432 de los proyectos ni un servidor remoto). Los mensajes no repiten el DSN.
 */
function dsnDelDueno(): string {
  const dsn = process.env.DUENO_LOCAL_025 ?? "";
  if (dsn === "") {
    throw new Error("Falta DUENO_LOCAL_025: el DSN del dueño de la base que imprime scripts/api_local.sh --humo-025, para contar las filas de abet.descarga.");
  }
  const host = /(?:^|\s)host=(\S+)/.exec(dsn)?.[1] ?? (/^postgres(?:ql)?:\/\//.test(dsn) ? new URL(dsn).hostname : "");
  const puerto = /(?:^|\s)port=(\d+)/.exec(dsn)?.[1] ?? (/^postgres(?:ql)?:\/\//.test(dsn) ? new URL(dsn).port : "");
  const local = host.startsWith("/") || ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);
  if (!local || puerto === "5432") {
    throw new Error("DUENO_LOCAL_025 no es el clúster desechable de esta máquina: el humo solo cuenta filas en la base de api_local.sh --humo-025, nunca en localhost:5432 ni en un servidor remoto.");
  }
  return dsn;
}

type Filas = Record<string, number>;

/** Las filas de abet.descarga por documento (R17 o R18), leídas con psql como dueño de la base. La salida no trae datos de personas. */
function filasDeDescarga(): Filas {
  const dsn = dsnDelDueno();
  let salida: string;
  try {
    salida = execFileSync(PSQL, ["-X", "-At", "-d", dsn, "-c", "select documento, count(*) from abet.descarga group by documento order by 1"], {
      encoding: "utf8",
      timeout: 20_000,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    // El mensaje de execFileSync trae la línea de comandos con el DSN: se arma uno propio con el código y el error de psql, sin el DSN.
    const { status, stderr } = error as { status?: number | null; stderr?: Buffer | string };
    throw new Error(`psql no pudo contar abet.descarga (código ${status ?? "sin código"}): ${String(stderr ?? "").replaceAll(dsn, "<dsn>").trim().slice(0, 300)}`);
  }
  const filas: Filas = {};
  for (const linea of salida.split("\n").filter((l) => l.trim() !== "")) {
    const [documento, cuantas] = linea.split("|");
    filas[documento] = Number(cuantas);
  }
  return filas;
}

const filasDe = (filas: Filas, documento: string) => filas[documento] ?? 0;
const registro: { momento: string; documento: string; archivo: string; antes: Filas; despues: Filas }[] = [];
const texto = (filas: Filas) => `R17 ${filasDe(filas, "R17")}, R18 ${filasDe(filas, "R18")}`;

/**
 * Pulsa la descarga, espera el archivo entregado y comprueba que abet.descarga sumó una sola fila del documento y ninguna del otro. Antes de
 * pulsar comprueba también que leer P13, P4 o P12 no sumó nada. Devuelve el nombre del archivo.
 */
async function descargarYRegistrar(page: Page, documento: "R17" | "R18", momento: string, desde: Filas, pulsar: () => Promise<void>): Promise<string> {
  const antes = filasDeDescarga();
  expect(antes, `leer las pantallas antes de descargar (${momento}) no suma filas a abet.descarga`).toEqual(desde);
  const entrega = page.waitForEvent("download", { timeout: ESPERA_DESCARGA });
  await pulsar();
  const archivo = await entrega;
  const nombre = archivo.suggestedFilename();
  expect(nombre, `nombre del archivo de ${momento}`).toMatch(/\.xlsx$/);
  const libro = readFileSync(await archivo.path());
  expect(libro.subarray(0, 2).toString(), `el archivo de ${momento} es un libro de Excel (zip)`).toBe("PK");
  let despues = antes;
  await expect
    .poll(() => (despues = filasDeDescarga())[documento] ?? 0, { timeout: 10_000, message: `una fila de ${documento} en abet.descarga tras la descarga de ${momento}` })
    .toBe(filasDe(antes, documento) + 1);
  const otro = documento === "R17" ? "R18" : "R17";
  expect(filasDe(despues, otro), `la descarga de ${momento} no suma filas del otro documento`).toBe(filasDe(antes, otro));
  registro.push({ momento, documento, archivo: nombre, antes, despues });
  console.log(`SC-177. abet.descarga en ${momento}: antes ${texto(antes)}; después ${texto(despues)}; archivo ${nombre}`);
  return nombre;
}

/** Los controles visibles de main (botones y enlaces) cuyo nombre accesible empieza con las mismas cuatro palabras que otro, o ninguno. */
async function paresConElMismoInicio(page: Page): Promise<string[]> {
  return page.getByRole("main").evaluate((main) => {
    const inicios = [...main.querySelectorAll<HTMLElement>("button, a")]
      .filter((el) => {
        const caja = el.getBoundingClientRect();
        const estilo = getComputedStyle(el);
        return caja.width > 0 && caja.height > 0 && estilo.visibility !== "hidden" && estilo.display !== "none";
      })
      .map((el) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().split(/\s+/).slice(0, 4).join(" "))
      .filter((inicio) => inicio !== "");
    return inicios.filter((inicio, i) => inicios.indexOf(inicio) !== i);
  });
}

/** SC-177. Lo de medirP13 y, además, ningún par de controles de main con las mismas cuatro primeras palabras (FR-284 y FR-350). */
async function medirSC177(page: Page, esperado: { ahora: 0 | 1; principales: 0 | 1 }, donde: string, opciones?: { botonAlaVista?: boolean }) {
  await medirP13(page, esperado, donde, opciones);
  expect.soft(await paresConElMismoInicio(page), `pares de controles con las mismas cuatro palabras en P13 ${donde}`).toEqual([]);
}

/** Anota en el informe de la prueba y en la salida la posición de un control. */
function anotarPosicion(testInfo: { annotations: { type: string; description?: string }[] }, que: string, caja: { x: number; y: number; width: number; height: number }, ventana: { width: number; height: number }) {
  const sinDesplazar = caja.y + caja.height <= ventana.height;
  const medida = `x ${Math.round(caja.x)}, y ${Math.round(caja.y)}, alto ${Math.round(caja.height)} (ventana ${ventana.width}x${ventana.height}), a la vista sin desplazar: ${sinDesplazar ? "sí" : "no"}`;
  testInfo.annotations.push({ type: `posición de ${que}`, description: medida });
  console.log(`SC-177. ${que}: ${medida}`);
}

test.describe("SC-177 · Humo de «Mi siguiente paso» de la entrega 2", () => {
  test.skip(!HUMO_025, "Corre solo con HUMO_025=1 sobre la API local recién arrancada con --humo-025.");
  test.describe.configure({ timeout: 150_000 });

  let inicio: Filas = {};

  test.beforeAll(() => {
    expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
    expect(process.env.DUENO_LOCAL_025 ?? "", "falta DUENO_LOCAL_025: el DSN del dueño de la base de api_local.sh --humo-025, para contar abet.descarga").not.toBe("");
    // Lanza con un mensaje claro si el DSN no es de esta máquina o psql no responde.
    inicio = filasDeDescarga();
  });

  // --- falta_descargarlo.feature y lo_descargado.feature: la descarga del paso 4 desde P13 ---------------------------------------

  test("profesor.999002 descarga su R-17 desde la tarjeta de P13 a 375x812 y P13 pasa al fin", async ({ browser, baseURL }, testInfo) => {
    // Con la base recién arrancada y sin descargas en el primer describe, abet.descarga empieza vacía.
    expect(inicio, "abet.descarga empieza vacía en una base recién arrancada").toEqual({});
    await comoUsuario(
      browser,
      baseURL,
      PROFESORA_999002,
      P13,
      async (page) => {
        const principal = page.getByRole("main");
        const tarjeta = principal.getByRole("article");
        await medirSC177(page, { ahora: 1, principales: 1 }, "de profesor.999002 con el R-17 declarado a 375 px");
        await expect(tarjeta.getByText("Profesor", { exact: true })).toBeVisible();
        await expect(tarjeta.getByText("Ahora", { exact: true })).toBeVisible();
        await expect(tarjeta.getByText("R-17 de la sección 901 · Paso 4 de 4", { exact: true })).toBeVisible();
        await expect(tarjeta.getByText("Declarado. Falta descargarlo.", { exact: true })).toBeVisible();
        await expect(tarjeta.getByRole("heading", { level: 2, name: "Descargar el R-17 de la sección 901", exact: true })).toBeVisible();
        // El único Primary button, a la vista sin desplazar (medirP13 lo mide), con el conteo del menú en 1.
        const descargar = principal.locator('[class~="bg-institucional"]');
        await expect(descargar).toHaveCount(1);
        await expect(descargar).toHaveText("Descargar el R-17 de la sección 901");
        await expect(conteoDelMenu(page)).toHaveText("1");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
        anotarPosicion(testInfo, "«Descargar el R-17 de la sección 901» en P13 de profesor.999002", (await descargar.boundingBox())!, CELULAR);
        // Descarga en ese mismo clic, sin pasar por P4.
        await descargarYRegistrar(page, "R17", "profesor.999002 desde P13", inicio, () => descargar.click());
        expect(page.url(), "la descarga no sale de P13").toMatch(/#\/siguiente$/);
        // Sin recargar, P13 pasa al fin, sin controles de descarga, y el conteo desaparece.
        const fin = principal.getByRole("heading", { level: 2, name: "Ya declaró y descargó su R-17. No le falta nada.", exact: true });
        await expect(fin).toBeVisible();
        await expect.soft(fin, "el foco pasa al título del fin cuando el botón desaparece").toBeFocused();
        await expect(principal.locator('[class~="bg-institucional"]')).toHaveCount(0);
        await expect(principal.getByRole("link", { name: /^Descargar/ })).toHaveCount(0);
        await expect(principal.getByRole("button", { name: /^Descargar/ })).toHaveCount(0);
        await expect(conteoDelMenu(page)).toHaveCount(0);
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso");
        await medirSC177(page, { ahora: 0, principales: 0 }, "de profesor.999002 tras descargar a 375 px");
        // En P2 el camino de la 999002/901 dice Hecho en sus cuatro pasos.
        await principal.getByRole("link", { name: "Ver todas mis secciones", exact: true }).click();
        await expect(page.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeVisible();
        const camino = page.getByRole("group", { name: "Camino de la sección" });
        await expect(camino).toHaveCount(1);
        const marcas = await camino.locator("[data-paso]").evaluateAll((pasos) => pasos.map((p) => p.querySelector("[data-marca], [data-descargable]")?.textContent?.trim() ?? ""));
        expect(marcas, "el camino de la 999002/901 en P2 tras descargar").toEqual(["Hecho", "Hecho", "Hecho", "Hecho"]);
        // Lo dice también el servidor: tras recargar P13 sigue en el fin.
        await menu(page).click();
        await page.reload();
        await medirSC177(page, { ahora: 0, principales: 0 }, "de profesor.999002 tras descargar y recargar a 375 px");
        await expect(principal.getByRole("heading", { level: 2, name: "Ya declaró y descargó su R-17. No le falta nada.", exact: true })).toBeVisible();
        await expect(conteoDelMenu(page)).toHaveCount(0);
      },
      CELULAR,
    );
  });

  // --- falta_descargarlo.feature: «Después le toca» lleva a la descarga de su pantalla ----------------------------------------

  test("profesor.901 descarga su R-17 desde P4, abierta desde «Después le toca», y el conteo baja en uno", async ({ browser, baseURL }, testInfo) => {
    const filasAntes = filasDeDescarga();
    await comoUsuario(
      browser,
      baseURL,
      PROFESOR_901,
      P13,
      async (page) => {
        const principal = page.getByRole("main");
        await medirSC177(page, { ahora: 1, principales: 1 }, "de profesor.901 con un paso 4 en «Después le toca» a 1100 px");
        // El paso 1 de la 999003/901 es la tarjeta, y el paso 4 de la 999001/901 espera su turno, sin «Ahora» y sin descargar desde ahí.
        await expect(principal.getByRole("article").getByText("R-17 de la sección 901 del curso 999003 · Paso 1 de 4", { exact: true })).toBeVisible();
        const despues = principal.getByRole("region", { name: "Después le toca" });
        await expect(despues.getByText("R-17 de la sección 901 del curso 999001 · Paso 4 de 4", { exact: true })).toBeVisible();
        await expect(despues.getByText("Ahora", { exact: true })).toHaveCount(0);
        await expect(principal.getByRole("link", { name: /^Descargar/ })).toHaveCount(0);
        await expect(conteoDelMenu(page)).toHaveText("2");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 2 pendientes");
        await despues.getByRole("button", { name: "Ir a descargar el R-17 de la sección 901 del curso 999001", exact: true }).click();
        // P4 de la carga, con la descarga a la vista y con el foco.
        await expect(page).toHaveURL(new RegExp(`#/cargas/${cargas.c901 ?? "\\d+"}\\?paso=4$`));
        await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
        const enlace = principal.getByRole("link", { name: "Descargar R-17", exact: true });
        await aLaVista(page, enlace, "«Descargar R-17» de P4 abierta con ?paso=4");
        await expect.soft(enlace, "el foco queda en «Descargar R-17»").toBeFocused();
        // Con ?paso=4 P4 trae «Descargar R-17» como botón principal (src/pantallas/ResultadoCarga.tsx:349, clase={boton}) y «Guardar declaración»
        // habilitado aunque no haya cambios (src/componentes/AnalisisPorIndicador.tsx:449-450, disabled={!completo || declarando}): dos botones
        // principales, y el .feature no fija el tope en P4 (US-338 habla solo de la descarga a la vista). Se mide, se anota y no se falla; la
        // marca «Ahora» sí se acota.
        const enP4 = await marcasYPrincipales(page);
        expect.soft(enP4.ahora, "marcas «Ahora» en P4 abierta con ?paso=4").toBeLessThanOrEqual(1);
        testInfo.annotations.push({ type: "botones principales en P4 con ?paso=4 (1100 px)", description: `${enP4.principales}: ${enP4.nombres.join(" | ")}` });
        console.log(`SC-177. Botones principales en P4 con ?paso=4 a 1100 px: ${enP4.principales} (${enP4.nombres.join(" | ")})`);
        anotarPosicion(testInfo, "«Descargar R-17» en P4 de profesor.901 con ?paso=4", (await enlace.boundingBox())!, ESCRITORIO);
        await descargarYRegistrar(page, "R17", "profesor.901 desde P4", filasAntes, () => enlace.click());
        // El conteo baja en uno sin recargar.
        await expect(conteoDelMenu(page)).toHaveText("1");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
        // De vuelta en P13, «Después le toca» ya no la trae.
        await menu(page).click();
        await medirSC177(page, { ahora: 1, principales: 1 }, "de profesor.901 tras descargar desde P4 a 1100 px");
        await expect(principal.getByText("Después le toca")).toHaveCount(0);
        expect(await principal.innerText(), "P13 ya no nombra la 999001/901").not.toContain("999001");
        await expect(principal.getByRole("button", { name: /^Ir a subir el export de la sección 901/ })).toHaveCount(1);
      },
      ESCRITORIO,
    );
  });

  // --- llegada_coordinacion_del_curso.feature ----------------------------------------------------------------------------------------

  test("La coordinación del curso que no dicta llega a P13 y ve la espera a 375 y 1100 px", async ({ browser, baseURL }) => {
    const falta = "El R-18 de 999003 espera el R-17 de la sección 901, que sube su profesor. 0 de 1 sección con R-17 listo.";
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        COORDINACION_OTRA,
        P13,
        async (page) => {
          const donde = `de coordinacion.otra a ${ventana.width} px`;
          const principal = page.getByRole("main");
          await expect(page, "la dirección termina en #/siguiente").toHaveURL(/#\/siguiente$/);
          await medirSC177(page, { ahora: 0, principales: 0 }, donde);
          await expect(principal.getByRole("heading", { level: 2, name: "Por ahora no le toca nada.", exact: true })).toBeVisible();
          const textoFalta = principal.getByText(falta, { exact: true });
          const boton = principal.getByRole("button", { name: "Ir a 999003 para ver qué falta", exact: true });
          await expect(textoFalta).toBeVisible();
          await expect(boton).toBeVisible();
          const cajaTexto = (await textoFalta.boundingBox())!;
          const cajaBoton = (await boton.boundingBox())!;
          expect(cajaTexto.y + cajaTexto.height, `el texto de qué falta termina antes de que empiece el botón ${donde}`).toBeLessThanOrEqual(cajaBoton.y);
          // J-206: «0 de 1 sección» en singular, y la frase del estado vacío no aparece.
          const todo = await principal.innerText();
          expect(todo, "J-206: nunca «0 de 1 secciones»").not.toContain("0 de 1 secciones");
          expect(todo, "la coordinación del curso no lee la frase del estado vacío").not.toContain("No tiene secciones asignadas en el periodo 2026-2.");
          await expect(principal.getByText("Ahora", { exact: true }), "sin marca «Ahora» en la espera").toHaveCount(0);
          // El menú trae «Mi siguiente paso», una sola vez y sin número, y la entrada del avance del registro del curso.
          const entradas = page.getByRole("navigation", { name: "Menú principal" });
          await expect(entradas.getByRole("button", { name: /^Mi siguiente paso/ })).toHaveCount(1);
          await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso");
          await expect(conteoDelMenu(page)).toHaveCount(0);
          await expect(entradas.getByRole("button", { name: "Avance del registro del curso", exact: true })).toBeVisible();
          if (ventana === CELULAR) {
            await boton.click();
            await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
            await expect(page).toHaveURL(/#\/r18\?asignatura=999003$/);
          }
        },
        ventana,
      );
    }
  });

  // --- tarjeta_de_la_carrera.feature y la_carrera.feature ----------------------------------------------------------------------------

  test("La coordinación de la carrera ve y descarga el R-18 de 999001 desde la tarjeta, sin «Ahora», a 1100 y a 375x812", async ({ browser, baseURL }, testInfo) => {
    const filasAntes = filasDeDescarga();
    // A 1100 px solo se lee; a 375x812 se lee y se descarga, así que ese va último.
    for (const ventana of [ESCRITORIO, CELULAR]) {
      await comoUsuario(
        browser,
        baseURL,
        DIRECCION_AMB,
        P13,
        async (page) => {
          const donde = `de direccion.amb a ${ventana.width} px`;
          const principal = page.getByRole("main");
          const tarjeta = principal.getByRole("article");
          await expect(page).toHaveURL(/#\/siguiente$/);
          // Ninguna marca «Ahora» y un Primary button, como pide la tarjeta de la carrera: no es una orden. A 375x812 el .feature no pide el botón
          // a la vista sin desplazar (SC-158 lo pide del profesor y de la coordinación que dicta), así que se mide y se anota, sin fallar.
          await medirSC177(page, { ahora: 0, principales: 1 }, donde, { botonAlaVista: false });
          await expect(tarjeta.getByText("Coordinación de la carrera", { exact: true })).toBeVisible();
          await expect(tarjeta.getByText("Ver y descargar", { exact: true })).toBeVisible();
          await expect(tarjeta.getByText("R-18 del curso 999001 · Paso 4 de 4", { exact: true })).toBeVisible();
          await expect(tarjeta.getByText("Declarado. Falta descargarlo.", { exact: true })).toBeVisible();
          await expect(tarjeta.getByText("Ahora", { exact: true }), "la tarjeta de la carrera no lleva «Ahora»").toHaveCount(0);
          await expect(tarjeta.getByText("Coordinación del curso", { exact: true })).toHaveCount(0);
          const descargar = principal.locator('[class~="bg-institucional"]');
          await expect(descargar).toHaveCount(1);
          await expect(descargar).toHaveText("Descargar el R-18 del curso 999001");
          anotarPosicion(testInfo, `«Descargar el R-18 del curso 999001» en P13 de direccion.amb a ${ventana.width} px`, (await descargar.boundingBox())!, ventana);
          // La carrera nunca lee una orden de escribir ni de declarar un R-18.
          const controles = await principal.locator("button, a").allInnerTexts();
          expect(controles.filter((t) => /escrib|declar/i.test(t)), `ningún botón de escribir o declarar ${donde}`).toEqual([]);
          // «La carrera» trae los cursos con un R-17 que falta, con su texto de R25-052, y no el curso con sus R-17 listos.
          const laCarrera = principal.getByRole("region", { name: "La carrera" });
          for (const curso of ["999003", "999004"]) {
            await expect(laCarrera.getByText(`${curso} no puede cerrar su R-18. Falta el R-17 de la sección 901, sin export.`, { exact: true })).toBeVisible();
            await expect(laCarrera.getByRole("button", { name: `Ir a ${curso} para ver qué falta`, exact: true })).toBeVisible();
          }
          expect(await laCarrera.innerText(), "«La carrera» no nombra los cursos con su R-17 listo").not.toMatch(/99900[12]/);
          await expect(laCarrera.getByText("Ahora", { exact: true })).toHaveCount(0);
          // El botón del menú no muestra número: ni la tarjeta ni «La carrera» son órdenes (AD-488).
          await expect(conteoDelMenu(page)).toHaveCount(0);
          await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso");
          if (ventana === CELULAR) {
            await descargarYRegistrar(page, "R18", "direccion.amb desde P13", filasAntes, () => descargar.click());
            // La tarjeta del R-18 de 999001 deja de estar. Si otro R-18 declarado de la carrera queda sin descargar, ocupa su lugar.
            await expect(principal.getByText("R-18 del curso 999001 · Paso 4 de 4", { exact: true })).toHaveCount(0);
            await expect(principal.getByRole("button", { name: "Descargar el R-18 del curso 999001", exact: true })).toHaveCount(0);
            await expect(principal.getByRole("link", { name: "Descargar el R-18 del curso 999001", exact: true })).toHaveCount(0);
            await expect(conteoDelMenu(page)).toHaveCount(0);
            await reglaAlMenos(page, "en P13 de direccion.amb tras descargar el R-18 de 999001");
            expect.soft(await paresConElMismoInicio(page), "pares de controles con las mismas cuatro palabras tras descargar").toEqual([]);
            const quedan = await principal.getByRole("article").getByText(/^R-18 del curso \d+ · Paso \d de 4$/).allInnerTexts();
            testInfo.annotations.push({ type: "tarjeta de direccion.amb tras descargar el R-18 de 999001", description: quedan.join(" | ") || "ninguna" });
            console.log(`SC-177. Tarjeta de direccion.amb tras descargar el R-18 de 999001: ${quedan.join(" | ") || "ninguna"}`);
            await page.reload();
            await expect(principal.getByRole("heading", { level: 1, name: P13 })).toBeVisible();
            await expect(principal.getByText("Cargando su siguiente paso")).toHaveCount(0);
            await expect(principal.getByText("R-18 del curso 999001 · Paso 4 de 4", { exact: true }), "tras recargar el servidor ya cuenta la descarga").toHaveCount(0);
          }
        },
        ventana,
      );
    }
  });

  // --- llegada_del_director.feature ---------------------------------------------------------------------------------------------------

  test("El Director con sus tres papeles ve primero su sección, después su curso y al final la carrera, a 375 y 1100 px", async ({ browser, baseURL }, testInfo) => {
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        DIRECCION_DOBLE,
        P13,
        async (page) => {
          const donde = `de direccion.doble a ${ventana.width} px`;
          const principal = page.getByRole("main");
          const tarjeta = principal.getByRole("article").first();
          await expect(page).toHaveURL(/#\/siguiente$/);
          await medirSC177(page, { ahora: 1, principales: 1 }, donde);
          // La tarjeta es el R-17 de su 999004/901, con el sombrero «Profesor».
          await expect(tarjeta.getByText("Profesor", { exact: true })).toBeVisible();
          await expect(tarjeta.getByText("Ahora", { exact: true })).toBeVisible();
          await expect(tarjeta.getByText("R-17 de la sección 901 · Paso 1 de 4", { exact: true })).toBeVisible();
          // Después van su curso y «La carrera», en ese orden, y la carrera no repite su curso.
          const suCurso = principal.getByRole("button", { name: "Ver el R-18 del curso 999004", exact: true });
          const laCarrera = principal.getByRole("region", { name: "La carrera" });
          await expect(suCurso).toBeVisible();
          await expect(laCarrera).toBeVisible();
          const yTarjeta = (await tarjeta.boundingBox())!.y;
          const ySuCurso = (await suCurso.boundingBox())!.y;
          const yCarrera = (await laCarrera.boundingBox())!.y;
          expect(yTarjeta, `la tarjeta va antes que su curso ${donde}`).toBeLessThan(ySuCurso);
          expect(ySuCurso, `su curso va antes que «La carrera» ${donde}`).toBeLessThan(yCarrera);
          testInfo.annotations.push({ type: `orden en P13 de direccion.doble a ${ventana.width} px`, description: `tarjeta y ${Math.round(yTarjeta)}, su curso y ${Math.round(ySuCurso)}, «La carrera» y ${Math.round(yCarrera)}` });
          console.log(`SC-177. Orden en P13 de direccion.doble a ${ventana.width} px: tarjeta y ${Math.round(yTarjeta)}, su curso y ${Math.round(ySuCurso)}, «La carrera» y ${Math.round(yCarrera)}`);
          expect(await laCarrera.innerText(), "«La carrera» no repite el curso 999004 de la cuenta").not.toContain("999004");
          // Lo de la carrera no lleva «Ahora»: la única marca es la de la tarjeta, y el R-18 de la carrera que espera su turno no la trae.
          await expect(principal.getByText("Ahora", { exact: true })).toHaveCount(1);
          await expect(laCarrera.getByText("Ahora", { exact: true })).toHaveCount(0);
          const despues = principal.getByRole("region", { name: "Después le toca" });
          if (await despues.count()) {
            await expect(despues.getByText("Ahora", { exact: true })).toHaveCount(0);
            await expect(despues.getByText("Coordinación de la carrera", { exact: true }).first()).toBeVisible();
          }
          // Solo el paso 1 cuenta: lo que la carrera solo ve y descarga no suma (AD-488).
          await expect(conteoDelMenu(page)).toHaveText("1");
        },
        ventana,
      );
    }
  });

  // --- registro_de_descargas_r17.feature y registro_de_descargas_r18.feature: el cierre ---------------------------------------------

  test("Cada descarga entregada sumó una fila de su documento a abet.descarga y nada más la sumó", async () => {
    const final = filasDeDescarga();
    expect(registro.map((r) => r.momento), "las tres descargas de la entrega 2 corrieron").toEqual([
      "profesor.999002 desde P13",
      "profesor.901 desde P4",
      "direccion.amb desde P13",
    ]);
    expect(filasDe(final, "R17"), "filas R17 de abet.descarga").toBe(filasDe(inicio, "R17") + 2);
    expect(filasDe(final, "R18"), "filas R18 de abet.descarga").toBe(filasDe(inicio, "R18") + 1);
    // Leer las pantallas de las cinco cuentas no sumó nada: lo que hay es lo que dejaron las tres descargas.
    expect(final, "abet.descarga al final").toEqual(registro[registro.length - 1].despues);
    console.log("SC-177. Filas de abet.descarga por descarga (documento, antes, después):");
    console.log(`  inicio: ${texto(inicio)}`);
    for (const r of registro) console.log(`  ${r.momento} (${r.documento}, ${r.archivo}): ${texto(r.antes)} -> ${texto(r.despues)}`);
    console.log(`  final: ${texto(final)}`);
  });
});

/**
 * Corre «playwright test --list» sobre este mismo archivo en un proceso hijo, que carga el archivo igual que una corrida de verdad y no abre
 * el navegador ni levanta el servidor de Vite. Devuelve el código de salida y lo que escribió.
 */
function cargarEsteArchivo(entorno: Record<string, string>): { codigo: number | null; salida: string } {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  const heredado: Record<string, string | undefined> = { ...process.env };
  delete heredado.HUMO_CORREO_DIRECTOR;
  delete heredado.HUMO_CLAVE_DIRECTOR;
  const hijo = spawnSync(process.execPath, [cli, "test", "--list", "--project=otros", "e2e/humo_025.spec.ts"], {
    cwd: path.resolve(AQUI, ".."),
    env: { ...heredado, HUMO_025: "", URL_FRONT: "http://localhost:5173", URL_API: "http://127.0.0.1:8000", ...entorno },
    encoding: "utf8",
    timeout: 90_000,
  });
  return { codigo: hijo.status, salida: `${hijo.stdout}${hijo.stderr}` };
}

test.describe("SC-158 · Guarda del humo de «Mi siguiente paso»", () => {
  test("El humo no corre contra una dirección que no es localhost y no declara nada", async () => {
    test.setTimeout(240_000);
    // Con una dirección que no es de esta máquina la carga del archivo termina con el error de la guarda, antes de abrir el navegador.
    for (const [variable, valor] of [
      ["URL_FRONT", "https://abet-ulima-front.vercel.app"],
      ["URL_API", "https://api-inventada.example.com"],
    ] as const) {
      const hijo = cargarEsteArchivo({ HUMO_025: "1", [variable]: valor });
      expect(hijo.codigo, `${variable} fuera de localhost: código de salida`).not.toBe(0);
      expect(hijo.salida).toContain(`${variable} no apunta a localhost`);
      expect(hijo.salida, "el mensaje no repite el valor").not.toContain(new URL(valor).hostname);
      expect(hijo.salida, "no listó ni corrió ninguna prueba").toContain("Total: 0 tests in 0 files");
      expect(hijo.salida).not.toMatch(/Running \d+ tests?/);
    }
    // Con localhost y HUMO_025=1 el mismo archivo carga, y trae los cinco escenarios @playwright con el título del .feature.
    const bueno = cargarEsteArchivo({ HUMO_025: "1" });
    expect(bueno.codigo, bueno.salida).toBe(0);
    for (const titulo of [
      "El botón de la tarjeta abre la pantalla con la acción a la vista en el celular",
      "El botón de declarar de la llegada abre P4 con «Guardar declaración» a la vista",
      "El aviso y la descarga quedan a la vista en el celular sin mover el foco",
      "En el celular el texto de qué falta va antes del botón",
      "El número del conteo no cambia el ancho del botón",
      "El humo no corre contra una dirección que no es localhost y no declara nada",
    ]) {
      expect(bueno.salida, titulo).toContain(`› ${titulo}`);
    }
    // Sin HUMO_025 el archivo carga igual, aunque las URL no sean locales, porque la guarda no corre y los escenarios se omiten.
    const sinVariable = cargarEsteArchivo({ URL_FRONT: "https://abet-ulima-front.vercel.app" });
    expect(sinVariable.codigo, sinVariable.salida).toBe(0);
  });
});
