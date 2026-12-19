import { expect, test, type Locator, type Page } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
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
// Los escenarios van en orden y comparten lo que declaran, así que corren juntos (--grep "SC-158"). Las cuentas del .feature son las de la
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

/** La caja del control está entera dentro de la ventana, sin haber desplazado la página para verla. */
async function aLaVista(page: Page, control: Locator, que: string) {
  await expect.soft(control, que).toBeVisible();
  const caja = await control.boundingBox();
  const ventana = page.viewportSize()!;
  expect.soft(caja, `${que}: caja`).not.toBeNull();
  expect.soft(caja!.x, `${que}: borde izquierdo`).toBeGreaterThanOrEqual(0);
  expect.soft(caja!.y, `${que}: borde de arriba`).toBeGreaterThanOrEqual(0);
  expect.soft(caja!.x + caja!.width, `${que}: borde derecho`).toBeLessThanOrEqual(ventana.width);
  expect.soft(caja!.y + caja!.height, `${que}: borde de abajo contra ${ventana.height} px`).toBeLessThanOrEqual(ventana.height);
}

/** Espera a que P13 termine de cargar, con su título, y mide lo que SC-158 pide de cada llegada. */
async function medirP13(page: Page, esperado: { ahora: 0 | 1; principales: 0 | 1 }, donde: string) {
  const principal = page.getByRole("main");
  await expect(principal.getByRole("heading", { level: 1, name: P13 })).toBeVisible();
  await expect(principal.getByText("Cargando su siguiente paso")).toHaveCount(0);
  await expect(principal.locator("article, section").first(), `contenido de P13 ${donde}`).toBeVisible();
  await reglaPorPantalla(page, esperado, `en P13 ${donde}`);
  expect.soft(await principal.innerText(), `ningún texto con fecha en P13 ${donde}`).not.toMatch(FECHA);
  expect.soft(await textosBajo16(page), `textos de P13 bajo 16 px ${donde}`).toEqual([]);
  expect.soft(await page.evaluate(() => window.scrollY), `P13 ${donde} llega sin desplazar`).toBe(0);
  const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
  expect.soft(scrollWidth, `P13 ${donde} no se desplaza a lo ancho`).toBeLessThanOrEqual(clientWidth);
  if (esperado.principales === 1) await aLaVista(page, principal.locator('[class~="bg-institucional"]'), `botón principal de P13 ${donde}`);
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Mi siguiente paso/ });
const conteoDelMenu = (page: Page) => menu(page).locator("[data-conteo]");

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
        // El conteo baja sin recargar, y sin número el nombre accesible vuelve a ser el del menú.
        await expect(conteoDelMenu(page)).toHaveCount(0);
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso");
      },
      ESCRITORIO,
    );
  });

  // --- estado_de_espera.feature ----------------------------------------------------------------------------------------------------

  test("En el celular el texto de qué falta va antes del botón", async ({ browser, baseURL }) => {
    // Dado que coordinacion.curso dicta la 999001/902 declarada y la 999001/901 sin export. La 999002/901 tampoco tiene carga todavía, así
    // que P13 trae también la espera del R-18 de 999002.
    const falta = "El R-18 de 999001 espera el R-17 de la sección 901, que sube su profesor. 1 de 2 secciones con R-17 listo.";
    await comoUsuario(
      browser,
      baseURL,
      COORDINACION_CURSO,
      P13,
      async (page) => {
        const principal = page.getByRole("main");
        await medirP13(page, { ahora: 0, principales: 0 }, "de coordinacion.curso en espera a 375 px");
        await expect(principal.getByRole("heading", { level: 2, name: "Por ahora no le toca nada.", exact: true })).toBeVisible();
        const texto = principal.getByText(falta, { exact: true });
        const boton = principal.getByRole("button", { name: "Ir a 999001 para ver qué falta", exact: true });
        await expect(texto).toBeVisible();
        await expect(boton).toBeVisible();
        const cajaTexto = (await texto.boundingBox())!;
        const cajaBoton = (await boton.boundingBox())!;
        expect(cajaTexto.y + cajaTexto.height, "el texto de qué falta termina antes de que empiece el botón").toBeLessThanOrEqual(cajaBoton.y);
        await expect(principal.getByText("Ahora", { exact: true }), "sin marca «Ahora» en la espera").toHaveCount(0);
        expect(await principal.innerText(), "la espera no nombra ninguna cuenta").not.toMatch(/@|Luis Prueba|Ana Prueba|coordinacion\.curso|profesor\.9/i);
        // Cambio del 2026-12-17 (J-206 de la spec 025, decisión de Jefferson). La espera del R-18 de 999002, de una sola sección, dice
        // «sección» en singular, como P12, y nunca «0 de 1 secciones».
        const falta999002 = "El R-18 de 999002 espera el R-17 de la sección 901, que sube su profesor. 0 de 1 sección con R-17 listo.";
        await expect.soft(principal.getByText(falta999002, { exact: true }), "J-206: «0 de 1 sección»").toBeVisible();
        expect.soft(await principal.innerText(), "J-206: nunca «0 de 1 secciones»").not.toContain("0 de 1 secciones");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso");
        await boton.click();
        await expect(page.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
        await expect(page).toHaveURL(/#\/r18\?asignatura=999001$/);
      },
      CELULAR,
    );
    await comoUsuario(
      browser,
      baseURL,
      COORDINACION_CURSO,
      P13,
      async (page) => {
        await medirP13(page, { ahora: 0, principales: 0 }, "de coordinacion.curso en espera a 1100 px");
        await expect(page.getByRole("main").getByText(falta, { exact: true })).toBeVisible();
      },
      ESCRITORIO,
    );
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
        // El conteo baja sin recargar, y P13 pasa al estado de fin, sin marca «Ahora» ni botón principal.
        await expect(conteoDelMenu(page)).toHaveCount(0);
        await menu(page).click();
        await medirP13(page, { ahora: 0, principales: 0 }, "de profesor.999002 con todo declarado a 375 px");
        await expect(principal.getByRole("heading", { level: 2, name: "Ya declaró el R-17 de su sección.", exact: true })).toBeVisible();
        await expect(principal.getByText("Puede descargarlo aquí o en Mis secciones.", { exact: true })).toBeVisible();
        await expect(principal.getByRole("link", { name: "Descargar el R-17 de la sección 901", exact: true })).toBeVisible();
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
        // Después de declarar baja a 1 sin recargar.
        await expect(conteoDelMenu(page)).toHaveText("1");
        await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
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
        await expect(conteoDelMenu(page)).toHaveText("1");
        const con1 = (await menu(page).boundingBox())!.width;

        // Los datos del humo solo llegan a unos pocos pendientes. Para ver 12, la prueba toma la respuesta REAL de la ruta 4 (secciones del
        // periodo, la que lee el conteo en useConteoDelMenu.ts) y le suma 11 copias de una sección sin export, con otro seccion_id y otro
        // número. Nada se escribe en la base, y la copia solo vive en esta página.
        await page.route(
          (url) => url.pathname === "/api/secciones",
          async (ruta) => {
            if (ruta.request().method() !== "GET") return ruta.continue();
            const respuesta = await ruta.fetch();
            const secciones = (await respuesta.json()) as { seccion_id: number; numero: string; estado: string; tiene_plan: boolean; puede_subir?: boolean }[];
            const molde = secciones.find((s) => s.estado === "SIN_CARGA" && s.tiene_plan && s.puede_subir !== false);
            if (!molde) return ruta.fulfill({ response: respuesta });
            const copias = Array.from({ length: 11 }, (_, i) => ({ ...molde, seccion_id: molde.seccion_id + 1000 + i, numero: String(910 + i) }));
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
          await expect(conteoDelMenu(page)).toHaveText("2");
          await expect(menu(page)).toHaveAccessibleName("Mi siguiente paso, 2 pendientes");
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
    const SIN_AHORA = { ahora: 0, principales: 0 } as const;
    const ver999001 = (page: Page) => page.getByRole("main").getByRole("button", { name: "Ver el R-18 del curso 999001", exact: true });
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
          // US-381. Al volver, el R-18 declarado deja la tarjeta y aparece su botón, con una «Ahora» como máximo.
          await expect(page.getByRole("main").getByRole("button", { name: new RegExp(`^Ver (también )?el R-18 del curso ${curso}$`) })).toHaveCount(1);
          await reglaAlMenos(page, `en P13 tras declarar el R-18 de ${curso} y volver`);
        }
        // Todo declarado: el fin del R-17 sin cambios y un Secondary button por curso, sin «Ahora» ni botón principal.
        await medirP13(page, SIN_AHORA, "de coordinacion.curso con todo declarado, tras declarar en P12 y volver");
        const principal = page.getByRole("main");
        await expect(principal.getByRole("heading", { level: 2, name: "Ya declaró el R-17 de su sección.", exact: true })).toBeVisible();
        await expect(ver999001(page)).toBeVisible();
        await expect(principal.getByRole("button", { name: "Ver también el R-18 del curso 999002", exact: true })).toBeVisible();
        await expect(principal.getByRole("button", { name: /^Ver (también )?el R-18 del curso/ })).toHaveCount(2);
        expect.soft(await principal.innerText(), "el fin no dice que no falta nada").not.toMatch(/No le falta nada|Todo listo/);
        await expect(conteoDelMenu(page)).toHaveCount(0);
        // FR-284. Ningún par de botones o enlaces de P13 empieza con las mismas cuatro palabras.
        const inicios = (await principal.locator("button, a").allInnerTexts()).map((n) => n.trim().split(/\s+/).slice(0, 4).join(" "));
        expect.soft(new Set(inicios).size, `cuatro primeras palabras de P13: ${inicios.join(" | ")}`).toBe(inicios.length);
        // El botón nuevo abre P12 del curso en el paso 4, con la descarga antes del análisis por indicador (FR-348).
        await ver999001(page).click();
        await expect(page).toHaveURL(/#\/r18\?asignatura=999001$/);
        await expect(principal.getByText("R-18 del curso 999001 · Paso 4 de 4, descargar el R-18", { exact: true })).toBeVisible();
        await reglaAlMenos(page, "en P12 de 999001 abierto desde el botón de P13");
        await expect(principal.getByText("Ahora", { exact: true }), "P12 en el paso 4 no lleva «Ahora»").toHaveCount(0);
        // Y vuelve: P13 sigue con los dos botones y sin «Ahora».
        await menu(page).click();
        await medirP13(page, SIN_AHORA, "de coordinacion.curso al volver de P12 por el menú");
        await expect(ver999001(page)).toBeVisible();
        // FR-346. El segundo botón abre P12 de su propio curso, no la del primero.
        await principal.getByRole("button", { name: "Ver también el R-18 del curso 999002", exact: true }).click();
        await expect(page).toHaveURL(/#\/r18\?asignatura=999002$/);
        await expect(principal.getByText("R-18 del curso 999002 · Paso 4 de 4, descargar el R-18", { exact: true })).toBeVisible();
        await reglaAlMenos(page, "en P12 de 999002 abierto desde el botón de P13");
        await menu(page).click();
        await medirP13(page, SIN_AHORA, "de coordinacion.curso al volver de P12 de 999002 por el menú");
      },
      ESCRITORIO,
    );
  });

  test("Llegando desde Mi siguiente paso se mide dónde queda la descarga del R-18", async ({ browser, baseURL }, testInfo) => {
    const SIN_AHORA = { ahora: 0, principales: 0 } as const;
    const ver999001 = (page: Page) => page.getByRole("main").getByRole("button", { name: "Ver el R-18 del curso 999001", exact: true });
    // SC-175 y SC-176 a 375x812 y a 1100 px: la tarjeta del fin a la vista, sin desplazamiento lateral, y la posición de «Descargar el R-18».
    for (const ventana of [CELULAR, ESCRITORIO]) {
      await comoUsuario(
        browser,
        baseURL,
        COORDINACION_CURSO,
        P13,
        async (page) => {
          const donde = `de coordinacion.curso con todo declarado a ${ventana.width} px`;
          await medirP13(page, SIN_AHORA, donde);
          await expect(ver999001(page)).toBeVisible();
          await ver999001(page).click();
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
