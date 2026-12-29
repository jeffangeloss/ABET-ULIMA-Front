import { expect, test, type Page } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ARCHIVO_CLAVES,
  anchoDeLaPagina,
  celdaEnLaFilaDe,
  celdasTipadas,
  conteosDeSintesis,
  controlEnfocado,
  elegirPi,
  exportInventado,
  exportsFaltantes,
  fechaDeCelda,
  guardaDeLocalhost,
  hojasDelLibro,
  irAlAvance,
  irAMisSecciones,
  omitirProteccion,
  tabularHasta,
  todasLasCeldas,
} from "./comun";
import {
  LLEGADA_COORDINACION,
  abrirP12DesdeP8,
  cajasDeLaCabecera,
  camposDelPi,
  clasificarElCurso,
  comoUsuario,
  cifrasDeLaSeccion,
  columnaDelContenido,
  declararR17,
  descargarR18,
  esperarCifras,
  ESPERA as ESPERA_P12,
  fechasDeHoy,
  hoyEnLima,
  HOJAS_R18,
  revisarQueNoExpone,
  revisarSeccionIII,
  ROTULO_PORCENTAJE,
  subirCarga,
} from "./humo_r18_oficial";
import { horaEnLima, horaEntre } from "./hora_de_lima";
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
// _PROVISIONAL. P8 ofrece «Ver el R-18 del curso», que lleva a P12, y la descarga es «Descargar el R-18» de P12. El recorrido completo de
// humo_r18_oficial.feature, con datos inventados y la API local, es el bloque de HUMO_022 del final de este archivo (T356).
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
    await page.getByLabel("Contraseña", { exact: true }).fill(clave);
    await page.getByRole("button", { name: "Ingresar" }).click();
    // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353 y AD-491): la llegada es P13 y P7 se abre desde el menú.
    await expect(page.getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible({ timeout: ESPERA });
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Avance del registro/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible({ timeout: ESPERA });
  } catch {
    await page.getByLabel("Contraseña", { exact: true }).fill("").catch(() => undefined);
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
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: /^Resumen (del curso|de la carrera)$/ }).click();
    // Cambio del 2026-12-18 (spec 026, T822, AD-453). Sin un curso elegido, la coordinación de la carrera lee «Resumen de la carrera»; con uno, «Resumen del curso».
    await expect(page.getByRole("heading", { level: 1, name: /^Resumen (del curso|de la carrera)$/ })).toBeVisible();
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

// --- Spec 022, T356 y US-287. Humo del R-18 oficial de punta a punta, con humo_r18_oficial.feature del Back ---------------------------------
//
// Corre solo con HUMO_022=1, sobre scripts/api_local.sh del Back con la base desechable y la siembra de la 022 (999001 con las secciones 901 y
// 902, 999002 con la 901, el PI 5.1 con meta de 80,0 % y las cuentas de abajo), con el Front de Vite en el 5173 y recién arrancada, porque una
// declaración es de solo INSERT y no se borra. Nunca contra Preview, Production ni localhost:5432. Con HUMO_022=1 la guarda de localhost corre
// al cargar este archivo, como la de HUMO_017: si URL_FRONT o URL_API no son de esta máquina, Playwright termina con el error antes de abrir el
// navegador y no declara nada. Las contraseñas salen de ABET_CLAVES_ARCHIVO (e2e/comun.ts) y los exports de tests/datos_inventados/ del Back, que
// desde una copia de trabajo se pasan con EXPORT_022_999001_901, EXPORT_022_999001_902 y EXPORT_022_999002_901. Si falta alguno, el primer escenario lo dice por su variable.
// Los cuatro primeros escenarios van en orden y comparten lo que declaran, así que corren juntos (--grep "US-287"), y el quinto corre siempre.
const HUMO_022 = process.env.HUMO_022 === "1";
if (HUMO_022) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
}

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PROFESOR_901 = "profesor.901@example.invalid";
const PROFESOR_902 = "profesor.902@example.invalid";
const PROFESORA_999002 = "profesor.999002@example.invalid";
const COORDINACION_CURSO = "coordinacion.curso@example.invalid";
const EXPORT_901 = exportInventado("EXPORT_022_999001_901", "humo_022_999001_901.xlsx");
const EXPORT_902 = exportInventado("EXPORT_022_999001_902", "humo_022_999001_902.xlsx");
const EXPORT_999002 = exportInventado("EXPORT_022_999002_901", "humo_022_999002_901.xlsx");

// Textos inventados de cada declaración.
const R17_901 = { causa: "La entrega coincidió con la semana de parciales.", accion: "Mover la entrega a la semana 10 y revisar el avance en clase." };
const R17_902 = { causa: "Los grupos no recibieron la rúbrica antes de la entrega.", accion: "Publicar la rúbrica en la semana 8." };
const R17_999002 = { causa: "Las prácticas guiadas se hicieron cada semana.", accion: "Mantener las prácticas guiadas." };
// 10 de 12 calificados es 83,3 %, y el libro escribe el porcentaje con un decimal, como la E24 del R-17 (BR-R18-25).
const LOGRO_999002 = 0.833;

// K5 de la enmienda de J-173 (2026-12-11). En «Resumen por categorías», cada fila del análisis del curso dice «Curso» en la columna A,
// su campo en la C y sus categorías en la D; un texto largo repite esas columnas en sus filas de continuación. Devuelve los pares
// «campo: categorías» distintos, ordenados.
function filasDelCurso(libro: Buffer): string[] {
  const celdas = celdasTipadas(libro, "Resumen por categorías");
  const filas = Object.keys(celdas)
    .filter((ref) => /^A\d+$/.test(ref) && celdas[ref].valor === "Curso")
    .map((ref) => ref.slice(1));
  return [...new Set(filas.map((f) => `${celdas[`C${f}`]?.valor ?? ""}: ${celdas[`D${f}`]?.valor ?? ""}`))].sort();
}
const CURSO_999002 = {
  causa: "La práctica semanal cubre el instrumento de evaluación del curso.",
  accion: "Mantener la guía común de práctica durante el próximo periodo.",
};
const CURSO_999001 = {
  causa: "Las dos secciones dedicaron pocas sesiones a la práctica guiada.",
  accion: "Coordinar una sesión de práctica común antes del informe.",
};

// P7 ofrece una entrada por curso, también cuando la coordinación tiene más de uno a la vista.
async function abrirP12DesdeP7(page: Page, asignatura: string): Promise<void> {
  const curso = page.getByRole("region", { name: new RegExp(`^${asignatura} `) });
  const entrada = curso.getByRole("button", { name: ENTRADA_R18, exact: true });
  await expect(entrada).toBeVisible({ timeout: ESPERA_P12 });
  await Promise.all([
    page.waitForRequest((r) => {
      const url = new URL(r.url());
      return url.pathname === "/api/r18" && url.searchParams.get("periodo") === PERIODO && url.searchParams.get("asignatura") === asignatura;
    }, { timeout: ESPERA_P12 }),
    entrada.click(),
  ]);
  const principal = page.getByRole("main");
  await expect(principal.getByRole("heading", { level: 1, name: "R-18 del curso", exact: true })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`#/r18\\?asignatura=${asignatura}$`));
  await expect(principal.getByText("Cargando el R-18 del curso")).toHaveCount(0, { timeout: ESPERA_P12 });
  const listas = principal.getByText(/ con R-17 listo\.$/);
  await expect(listas.or(principal.getByText("Ninguna sección del curso tiene R-17 listo."))).toBeVisible();
}

test.describe("US-287 · Humo del R-18 oficial de punta a punta", () => {
  test.skip(!HUMO_022, "Corre solo con HUMO_022=1 sobre la API local recién arrancada con la siembra de la 022.");
  test.describe.configure({ mode: "serial" });

  test.beforeAll(() => {
    expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
    const faltantes = exportsFaltantes(
      [["EXPORT_022_999001_901", EXPORT_901], ["EXPORT_022_999001_902", EXPORT_902], ["EXPORT_022_999002_901", EXPORT_999002]],
      existsSync,
    );
    expect(faltantes, "faltan exports inventados").toBeNull();
  });

  // Lo que declaran los dos primeros escenarios y el cuarto lee: el día de hoy en hora de Lima y la carga de cada sección.
  let hoy: string[] = [];
  const cargas: Record<string, string> = {};

  test("De los R-17 pendientes al análisis del curso declarado", async ({ browser, baseURL }) => {
    hoy = fechasDeHoy(hoyEnLima());

    await test.step("Las dos secciones publican su carga, la 901 con 10 calificados y 8 en los niveles 3 y 4 y la 902 con 10 y 6", async () => {
      await comoUsuario(browser, baseURL, PROFESOR_901, "Mi siguiente paso", async (page) => {
        // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la tarjeta de la sección está en P2.
        await irAMisSecciones(page);
        cargas["901"] = await subirCarga(page, "999001", EXPORT_901);
      });
      await comoUsuario(browser, baseURL, PROFESOR_902, "Mi siguiente paso", async (page) => {
        // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la tarjeta de la sección está en P2.
        await irAMisSecciones(page);
        cargas["902"] = await subirCarga(page, "999001", EXPORT_902);
      });
    });

    await test.step("profesor.901 declara el R-17 de la 901 con su causa, su acción y sus categorías", async () => {
      await comoUsuario(browser, baseURL, PROFESOR_901, "Mi siguiente paso", async (page) => {
        await page.goto(`/#/cargas/${cargas["901"]}`);
        await declararR17(page, R17_901);
      });
    });

    await test.step("La coordinación abre P12 de 999001 desde P8: 1 de 2 listas, la 902 con su motivo y sin campos ni botones", async () => {
      await comoUsuario(browser, baseURL, COORDINACION_CURSO, LLEGADA_COORDINACION, async (page) => {
        await abrirP12DesdeP8(page, "999001");
        const principal = page.getByRole("main");
        await expect(principal.getByText("1 de 2 secciones con R-17 listo.", { exact: true })).toBeVisible();
        const pendiente = principal.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "902", exact: true }) });
        await expect(pendiente).toContainText("Declaración pendiente.");
        await expect(principal.getByRole("rowheader", { name: "901", exact: true })).toHaveCount(0);
        await expect(principal.getByRole("textbox")).toHaveCount(0);
        await expect(principal.getByRole("button", { name: "Guardar declaración" })).toHaveCount(0);
        await expect(principal.getByRole("button", { name: BOTON_R18 })).toHaveCount(0);
      });
    });

    await test.step("profesor.902 declara el R-17 de la 902", async () => {
      await comoUsuario(browser, baseURL, PROFESOR_902, "Mi siguiente paso", async (page) => {
        await page.goto(`/#/cargas/${cargas["902"]}`);
        const analisis = page.getByRole("region", { name: "Análisis por indicador" });
        const panel = await elegirPi(analisis, "5.1");
        const accion = panel.getByRole("group", { name: "Categorías de la acción de 5.1", exact: true });
        await accion.getByRole("checkbox", { name: "Contenido", exact: true }).check();
        await declararR17(page, R17_902);
      });
    });

    await test.step("La coordinación abre P12 otra vez: 2 de 2, el PI 5.1 del curso, la ayuda por sección y el formulario sin casillas", async () => {
      await comoUsuario(browser, baseURL, COORDINACION_CURSO, LLEGADA_COORDINACION, async (page) => {
        await abrirP12DesdeP8(page, "999001");
        const principal = page.getByRole("main");
        await expect(principal.getByText("2 de 2 secciones con R-17 listo.", { exact: true })).toBeVisible();
        const analisis = page.getByRole("region", { name: "Análisis por indicador" });
        const panel = await elegirPi(analisis, "5.1");
        await expect(panel.getByRole("heading", { level: 3 })).toHaveText("5.1 · Oportunidad de mejora");
        await expect(panel.getByText("Logro del curso", { exact: true }).locator("xpath=following-sibling::dd")).toHaveText("70,0 %");
        await expect(panel.getByText("Meta", { exact: true }).locator("xpath=following-sibling::dd")).toHaveText("80,0 %");

        // La ayuda trae lo que declaró cada sección: su logro y las categorías que marcó el profesor (clasificarTodo marca Alumnos y Metodología).
        const ayuda = panel.getByRole("list", { name: "Lo declarado por cada sección del PI 5.1", exact: true });
        for (const [seccion, logro] of [["901", "80,0 %"], ["902", "60,0 %"]]) {
          const fila = ayuda.locator(`[data-seccion="${seccion}"]`);
          await expect(fila).toContainText(`Sección ${seccion}`);
          await expect(fila).toContainText(logro);
          await expect(fila.getByRole("list", { name: `Categorías de la causa de la sección ${seccion}`, exact: true })).toContainText("Alumnos");
          await expect(fila.getByRole("list", { name: `Categorías de la acción de la sección ${seccion}`, exact: true })).toContainText("Metodología");
        }

        // La coordinación clasifica el PI con las mismas casillas de P4, escribe el análisis del curso y espera a que el borrador se guarde solo.
        await clasificarElCurso(analisis, "5.1");
        const { causa, accion } = camposDelPi(panel);
        await causa.fill(CURSO_999001.causa);
        await accion.fill(CURSO_999001.accion);
        await accion.blur();
        await expect(analisis.getByText(/^Borrador guardado a las \d{2}:\d{2}$/)).toBeVisible();
        const antes = horaEnLima();
        await analisis.getByRole("button", { name: "Guardar declaración" }).click();

        // «Declarado el» con la fecha de hoy y la hora de Lima (entre la de antes y la de después del clic, con 1 minuto de tolerancia),
        // y ningún nombre ni correo en la pantalla.
        const declarado = principal.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
        await expect(declarado).toBeVisible();
        // Lo declarado se lee con las insignias de categoría que marcó la coordinación (K4).
        const declaradas = panel.getByRole("group", { name: "Categorías declaradas de 5.1", exact: true });
        await expect(declaradas).toContainText("Alumnos");
        await expect(declaradas).toContainText("Metodología");
        const despues = horaEnLima();
        hoy = fechasDeHoy(hoy[0]);
        await expect(declarado).toHaveText(new RegExp(`^Declarado el (${hoy.join("|")}) \\d{2}:\\d{2}$`));
        const mostrada = /(\d{2}:\d{2})$/.exec(await declarado.innerText())?.[1] ?? "";
        expect(horaEntre(mostrada, antes, despues), `hora de «Declarado el» (${mostrada}) entre ${antes} y ${despues}, hora de Lima`).toBe(true);
        const visible = await principal.innerText();
        expect(visible).not.toContain("@");
        expect(visible).not.toContain("Luis Prueba Dos");
        expect(visible).not.toContain("Coordinador:");
        await expect(principal.getByRole("button", { name: BOTON_R18 })).toBeVisible();
      });
    });
  });

  test("El R-18 oficial de dos secciones trae las cifras y el análisis declarados", async ({ browser, baseURL }) => {
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, LLEGADA_COORDINACION, async (page) => {
      await abrirP12DesdeP8(page, "999001");
      const { nombre, libro } = await descargarR18(page);
      expect(nombre).toBe("R018_999001_2026-2.xlsx");
      expect(hojasDelLibro(libro)).toEqual(HOJAS_R18);

      const hoja = celdasTipadas(libro, "I_y_II");
      esperarCifras(cifrasDeLaSeccion(hoja, "901"), [2, 8, 10, 0.8], "fila de la sección 901 en «I_y_II»");
      esperarCifras(cifrasDeLaSeccion(hoja, "902"), [4, 6, 10, 0.6], "fila de la sección 902 en «I_y_II»");
      esperarCifras([Number(celdaEnLaFilaDe(hoja, "B", ROTULO_PORCENTAJE, "F")?.valor)], [0.7], "porcentaje del PI 5.1 en «I_y_II»");
      revisarSeccionIII(libro, {
        logro: 0.7,
        plan: "El indicador aún no alcanza lo esperado",
        causa: CURSO_999001.causa,
        accion: CURSO_999001.accion,
        rotulo: "PI 5.1: Oportunidad de mejora",
      });

      // D13 lleva el nombre de la cuenta que declaró el curso y D14 el día de la declaración, con el formato dd/mm/yyyy.
      // La coordinación clasificó la causa con «Alumnos» y la acción con «Metodología» (clasificarTodo), y el libro lo escribe en las
      // filas «Curso» de «Resumen por categorías».
      expect(filasDelCurso(libro), "filas «Curso» de «Resumen por categorías»").toEqual(["Acción: Metodología", "Causa: Alumnos"]);

      // Los conteos de US-156 se comprueban con el curso completo. La 902 aporta la oportunidad de mejora y la 901 la buena práctica.
      // El análisis del curso figura en la hoja, pero queda fuera del conteo de los R-17.
      const conteos = conteosDeSintesis(todasLasCeldas(libro, "Resumen por categorías"), "5.1");
      expect(conteos["Oportunidad de mejora: Causas"], "causas de oportunidad de mejora de 5.1").toMatchObject({
        Alumnos: "1", Metodología: "0", "Sin clasificar": "0", Textos: "1",
      });
      expect(conteos["Oportunidad de mejora: Acciones"], "acciones de oportunidad de mejora de 5.1").toMatchObject({
        Metodología: "1", Contenido: "1", Alumnos: "0", Textos: "1",
      });
      expect(conteos["Buena práctica: Causas"]["Textos"], "textos de causas de buena práctica de 5.1").toBe("1");
      expect(conteos["Buena práctica: Acciones"]["Textos"], "textos de acciones de buena práctica de 5.1").toBe("1");
      expect(hoja.D13?.valor, "D13 de «I_y_II»").toBe("Luis Prueba Dos");
      const d14 = hoja.D14 === undefined ? null : fechaDeCelda(hoja.D14);
      expect(d14, "D14 de «I_y_II» es una fecha dd/mm/yyyy").not.toBeNull();
      expect(hoy.length > 0 ? hoy : fechasDeHoy(hoyEnLima()), "D14 es la fecha de hoy").toContain(d14);
      revisarQueNoExpone(libro);
    });
  });

  test("El curso de una sección descarga el R-18 con el análisis que declara la coordinación", async ({ browser, baseURL }) => {
    const dias = fechasDeHoy(hoyEnLima());
    await test.step("La profesora de 999002 publica 12 calificados con 10 en los niveles 3 y 4 y declara el R-17 de la 901", async () => {
      await comoUsuario(browser, baseURL, PROFESORA_999002, "Mi siguiente paso", async (page) => {
        // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la tarjeta de la sección está en P2.
        await irAMisSecciones(page);
        await subirCarga(page, "999002", EXPORT_999002);
        await declararR17(page, R17_999002);
      });
    });

    // J-191 (2026-12-15): la coordinación del curso escribe el R-18, también en un curso de una sección; la de la carrera solo lo ve.
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, LLEGADA_COORDINACION, async (page) => {
      await irAlAvance(page);
      await abrirP12DesdeP7(page, "999002");
      const principal = page.getByRole("main");
      await expect(principal.getByText("1 de 1 sección con R-17 listo.")).toBeVisible();
      await expect(principal.getByRole("button", { name: "Descargar el R-18" })).toHaveCount(0);
      const analisis = principal.getByRole("region", { name: "Análisis por indicador" });
      const { causa, accion } = camposDelPi(analisis.locator('[data-pi="5.1"]'));
      await causa.fill(CURSO_999002.causa);
      await accion.fill(CURSO_999002.accion);
      await clasificarElCurso(analisis, "5.1");
      await analisis.getByRole("button", { name: "Guardar declaración" }).click();
      await expect(principal.getByText(/^Declarado el /)).toBeVisible();
      expect(await principal.innerText()).not.toMatch(/Coordinador:|Ana Prueba Uno|@/);

      const { nombre, libro } = await descargarR18(page);
      expect(nombre).toBe("R018_999002_2026-2.xlsx");
      const hoja = celdasTipadas(libro, "I_y_II");
      // El libro escribe el logro con un decimal del porcentaje, 83,3 %, como la E24 del R-17 (enmienda del 2026-12-11, T356).
      esperarCifras(cifrasDeLaSeccion(hoja, "901"), [2, 10, 12, LOGRO_999002], "fila de la sección 901 en «I_y_II»");
      esperarCifras([Number(celdaEnLaFilaDe(hoja, "B", ROTULO_PORCENTAJE, "F")?.valor)], [LOGRO_999002], "porcentaje del PI 5.1 en «I_y_II»");
      revisarSeccionIII(libro, { logro: LOGRO_999002, plan: "¡Felicidades!", causa: CURSO_999002.causa, accion: CURSO_999002.accion });
      expect(filasDelCurso(libro), "filas «Curso» de «Resumen por categorías»").toEqual(["Acción: Metodología", "Causa: Alumnos"]);
      // Desde J-191 declara la coordinación del curso, que tiene nombre, y D13 lo lleva, como en 999001.
      expect(hoja.D13?.valor, "D13 de «I_y_II» lleva el nombre de la coordinación del curso").toBe("Luis Prueba Dos");
      const d14 = hoja.D14 === undefined ? null : fechaDeCelda(hoja.D14);
      expect(d14, "D14 de «I_y_II» es una fecha dd/mm/yyyy").not.toBeNull();
      expect(dias, "D14 es el día de la declaración del curso").toContain(d14);
    });
  });

  test("P12 no desplaza la página a lo ancho ni mueve la cabecera en 375, 1100 y 1920 px", async ({ browser, baseURL }) => {
    const ANCHOS = [
      { width: 375, height: 812 },
      { width: 1100, height: 900 },
      { width: 1920, height: 1080 },
    ];
    await comoUsuario(browser, baseURL, COORDINACION_CURSO, LLEGADA_COORDINACION, async (page) => {
      for (const ancho of ANCHOS) await test.step(`${ancho.width} px`, async () => {
        await page.setViewportSize(ancho);
        await irAlAvance(page);
        const principal = page.getByRole("main");
        await expect(principal.locator('[data-componente="esqueleto"]')).toHaveCount(0);
        const p7 = await cajasDeLaCabecera(page);

        await abrirP12DesdeP7(page, "999001");
        const analisis = principal.getByRole("region", { name: "Análisis por indicador" });
        await expect(analisis).toBeVisible();
        const p12 = await cajasDeLaCabecera(page);
        const { width } = ancho;
        const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
        expect(scrollWidth, `la página no se desplaza a lo ancho en P12 a ${width} px`).toBeLessThanOrEqual(clientWidth);
        for (const parte of ["logo", "menu", "titulo"] as const) {
          for (const eje of ["x", "y"] as const) {
            const diferencia = Math.abs(p12[parte][eje] - p7[parte][eje]);
            expect(diferencia, `${parte}, eje ${eje}, P7 contra P12 a ${width} px`).toBeLessThanOrEqual(1);
          }
        }

        if (width > 768) {
          const { ancho: anchoDeColumna, izquierda, derecha } = await columnaDelContenido(page);
          const diferencia = Math.abs(izquierda - derecha);
          expect(anchoDeColumna, `ancho del contenido de P12 a ${width} px`).toBeLessThanOrEqual(768 + 1);
          expect(izquierda, `la columna queda separada de la izquierda a ${width} px`).toBeGreaterThan(8);
          expect(diferencia, `mismo espacio libre a cada lado a ${width} px`).toBeLessThanOrEqual(1);
        }

        const campos = analisis.getByRole("textbox");
        await expect(campos, "los dos campos del análisis del curso").toHaveCount(2);
        const declarar = analisis.getByRole("button", { name: "Guardar declaración" });
        await expect(declarar, "«Guardar declaración» habilitado, con el análisis completo").toBeEnabled();
        const recorrido = [
          { nombre: "el campo de la causa", control: campos.nth(0) },
          { nombre: "el campo de la acción", control: campos.nth(1) },
          { nombre: "«Guardar declaración»", control: declarar },
        ];
        for (const { nombre, control } of recorrido) {
          await tabularHasta(page, control);
          const foco = await controlEnfocado(page);
          expect(foco, `foco en ${nombre} a ${width} px`).toMatchObject({ focoVisible: true, anillo: true });
        }
      });
    });
  });
});

/**
 * Corre «playwright test --list» sobre este mismo archivo en un proceso hijo, que carga el archivo igual que una corrida de verdad y no abre
 * el navegador ni levanta el servidor de Vite. Devuelve el código de salida y lo que escribió.
 */
function cargarEsteArchivo(entorno: Record<string, string>): { codigo: number | null; salida: string } {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  // El hijo hereda el entorno del padre, que en la corrida manual del humo del Director trae URL_FRONT de Production y las dos variables
  // del Director. Se quitan las del Director, que el hijo no usa, y las dos direcciones parten de las locales: cada caso sobrescribe solo la que prueba.
  const heredado: Record<string, string | undefined> = { ...process.env };
  delete heredado.HUMO_CORREO_DIRECTOR;
  delete heredado.HUMO_CLAVE_DIRECTOR;
  const hijo = spawnSync(process.execPath, [cli, "test", "--list", "--project=otros", "e2e/humo_r18.spec.ts"], {
    cwd: path.resolve(AQUI, ".."),
    env: { ...heredado, URL_FRONT: "http://localhost:5173", URL_API: "http://127.0.0.1:8000", ...entorno },
    encoding: "utf8",
    timeout: 90_000,
  });
  return { codigo: hijo.status, salida: `${hijo.stdout}${hijo.stderr}` };
}

test.describe("US-287 · Guarda del humo del R-18 oficial", () => {
  test("El humo no corre contra una dirección que no es localhost y no declara nada", async () => {
    test.setTimeout(240_000);
    // Con una dirección que no es de esta máquina la carga del archivo termina con el error de la guarda, antes de abrir el navegador.
    for (const [variable, valor] of [
      ["URL_FRONT", "https://abet-ulima-front.vercel.app"],
      ["URL_API", "https://api-inventada.example.com"],
    ] as const) {
      const hijo = cargarEsteArchivo({ HUMO_022: "1", [variable]: valor });
      expect(hijo.codigo, `${variable} fuera de localhost: código de salida`).not.toBe(0);
      expect(hijo.salida).toContain(`${variable} no apunta a localhost`);
      expect(hijo.salida, "el mensaje no repite el valor").not.toContain(new URL(valor).hostname);
      expect(hijo.salida, "no listó ni corrió ninguna prueba").toContain("Total: 0 tests in 0 files");
      expect(hijo.salida).not.toMatch(/Running \d+ tests?/);
    }
    // Con localhost y HUMO_022=1 el mismo archivo carga, y trae los cinco escenarios con el título del .feature.
    const bueno = cargarEsteArchivo({ HUMO_022: "1", URL_FRONT: "http://localhost:5173", URL_API: "http://127.0.0.1:8000" });
    expect(bueno.codigo, bueno.salida).toBe(0);
    for (const titulo of [
      "De los R-17 pendientes al análisis del curso declarado",
      "El R-18 oficial de dos secciones trae las cifras y el análisis declarados",
      "El curso de una sección descarga el R-18 con el análisis que declara la coordinación",
      "P12 no desplaza la página a lo ancho ni mueve la cabecera en 375, 1100 y 1920 px",
      "El humo no corre contra una dirección que no es localhost y no declara nada",
    ]) {
      expect(bueno.salida, titulo).toContain(`› ${titulo}`);
    }
  });
});
