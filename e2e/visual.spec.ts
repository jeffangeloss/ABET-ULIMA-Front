import { expect, test, type Page } from "@playwright/test";
import { simularApi, type Cuenta } from "./api_simulada";
import { competenciasAmb2026_2, PROFESOR_UNO } from "../tests/respuestas_competencias";
import { PROFESOR_701 } from "../tests/respuestas_evolucion";

// Escenarios @playwright de US-82 en specs/008-ciclo-quimica-industrial/aceptacion/sistema_visual.feature del Back
// (T048). Cada prueba lleva el título del escenario, y el esquema suma la pantalla de su fila de Ejemplos. La API es la
// simulada de e2e/api_simulada.ts, con datos inventados, así que basta el Front de Vite que levanta playwright.config.ts.
// Cada prueba mira primero a 375 px, el ancho del escenario, y después a 1100 px, el de la configuración.

const ANCHOS = [375, 1100] as const;
const ALTO = 812;
const SECCION_701 = "5643 Química General, sección 701, 2026-1";

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

/** El documento no se desplaza de lado: su ancho no supera el de la ventana. */
async function anchoDelDocumento(page: Page) {
  return page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    cuerpo: document.body.scrollWidth,
    ventana: document.documentElement.clientWidth,
  }));
}

async function sinDesplazamientoLateral(page: Page) {
  const { documento, cuerpo, ventana } = await anchoDelDocumento(page);
  expect(documento, "ancho del documento").toBeLessThanOrEqual(ventana);
  expect(cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(ventana);
}

/**
 * Cada control que se ve, con su medida. Cuenta los botones, también el «Elegir archivo» oculto al lector de pantalla,
 * los enlaces, los selectores y los campos visibles. El campo de archivo de P3 queda fuera porque vive en sr-only y su
 * objetivo visible es el botón «Elegir archivo».
 */
async function controlesChicos(page: Page) {
  return page.evaluate(() => {
    const chicos: string[] = [];
    let contados = 0;
    for (const el of document.querySelectorAll<HTMLElement>("button, a[href], select, input, [role=button]")) {
      if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      if (el.classList.contains("sr-only")) continue;
      contados++;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) chicos.push(`${el.tagName} «${el.textContent?.trim()}» ${r.width}x${r.height}`);
    }
    return { contados, chicos };
  });
}

async function controlesDe24(page: Page) {
  const { contados, chicos } = await controlesChicos(page);
  expect(contados, "controles visibles").toBeGreaterThan(0);
  expect(chicos).toEqual([]);
}

type Pantalla = "Ingreso" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "P8" | "P9" | "P10";

/** Abre la pantalla con la API simulada y devuelve las rutas sin respuesta, que deben quedar vacías. */
async function abrir(page: Page, pantalla: Pantalla) {
  const cuenta: Cuenta =
    pantalla === "Ingreso"
      ? "ninguna"
      : pantalla === "P10"
        ? "director_ambiental"
        : pantalla === "P7" || pantalla === "P8" || pantalla === "P9"
          ? "coordinacion_curso"
          : "docente701";
  const api = await simularApi(page, cuenta);
  await page.goto("/");
  const titulo = (nombre: string) => page.getByRole("heading", { level: 1, name: nombre, exact: true });
  if (pantalla === "Ingreso") {
    await expect(titulo("Ingreso")).toBeVisible();
    return api;
  }
  if (pantalla === "P7") {
    await expect(titulo("Avance del registro del curso")).toBeVisible();
    await expect(page.getByText(/^701 · /)).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "5643 Química General" })).toBeVisible();
    return api;
  }
  if (pantalla === "P8") {
    // Spec 009, T032. La coordinación llega a P7 y abre P8 desde el menú.
    await expect(titulo("Avance del registro del curso")).toBeVisible();
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso" }).click();
    await expect(titulo("Resumen del curso")).toBeVisible();
    await expect(page.getByText("23 de 33 alumnos en el nivel esperado o superior (69,7 %)")).toBeVisible();
    await expect(page.getByRole("table", { name: "Secciones del PI 6.1" }).getByRole("row")).toHaveCount(5);
    return api;
  }
  if (pantalla === "P9") {
    // Spec 011, T044. La coordinación del curso llega a P7 y abre P9 desde el menú, con 5643 y sus tres periodos.
    await expect(titulo("Avance del registro del curso")).toBeVisible();
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Evolución del curso" }).click();
    await expect(titulo("Evolución del curso")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "PI 6.1 del SO 6" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3 })).toHaveText(["2026-1", "2025-2", "2025-1"]);
    return api;
  }
  if (pantalla === "P10") {
    // Spec 011, T044. El Director de Ambiental abre P10 desde el menú, con AMB en 2026-2.
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Competencias por estadío" }).click();
    await expect(titulo("Competencias por estadío")).toBeVisible();
    await expect(page.getByRole("region", { name: "Matriz de competencias" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO/ })).toBeVisible();
    return api;
  }
  await expect(titulo("Mis secciones")).toBeVisible();
  const tarjeta = page.getByRole("listitem").filter({ hasText: SECCION_701 });
  await expect(tarjeta).toHaveCount(1);
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  if (pantalla === "P3") {
    await tarjeta.getByRole("button", { name: "Subir export" }).click();
    await expect(titulo("Subir export")).toBeVisible();
    await expect(page.getByText(SECCION_701)).toBeVisible();
  }
  if (pantalla === "P4") {
    await tarjeta.getByRole("button", { name: "Ver resultado" }).click();
    await expect(titulo("Resultado de la carga")).toBeVisible();
    await expect(page.getByText("34 filas leídas, 22 aceptadas y 12 rechazadas")).toBeVisible();
    // Spec 005. La tabla del semáforo y el análisis por indicador entran también en la revisión a 375 px.
    await expect(page.getByRole("region", { name: "Cómo va su sección" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Análisis por indicador" })).toBeVisible();
  }
  if (pantalla === "P5") {
    await menu.getByRole("button", { name: "Cargas" }).click();
    await expect(titulo("Cargas")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: SECCION_701 })).toBeVisible();
  }
  if (pantalla === "P6") {
    await menu.getByRole("button", { name: "Ver mis logros por SO" }).click();
    await expect(titulo("Mis logros por SO")).toBeVisible();
    await expect(page.getByRole("img", { name: /^Logro 77,3 %/ })).toBeVisible();
  }
  return api;
}

const PANTALLAS: Pantalla[] = ["Ingreso", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9", "P10"];

test.describe("US-82 · Uso a 375 px y con teclado", () => {
  for (const pantalla of PANTALLAS) {
    test(`A 375 px de ancho ninguna pantalla se desplaza de lado (${pantalla})`, async ({ page }) => {
      await page.setViewportSize({ width: ANCHOS[0], height: ALTO });
      const api = await abrir(page, pantalla);
      for (const ancho of ANCHOS) {
        await page.setViewportSize({ width: ancho, height: ALTO });
        expect(await page.evaluate(() => window.innerWidth)).toBe(ancho);
        await sinDesplazamientoLateral(page);
        await controlesDe24(page);
      }
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  test("La tabla de rechazos de P4 se desplaza dentro de su región y no la página", async ({ page }) => {
    await page.setViewportSize({ width: ANCHOS[0], height: ALTO });
    const api = await abrir(page, "P4");
    const region = page.getByRole("region", { name: "Tabla de filas rechazadas" });
    await expect(region).toHaveAttribute("tabindex", "0");
    const tabla = region.getByRole("table", { name: "Filas rechazadas" });
    await expect(tabla.getByRole("row")).toHaveCount(13);
    expect(await region.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
    await sinDesplazamientoLateral(page);

    // Una tabla más ancha que la ventana, como la de un mensaje largo, se desplaza dentro de la región y la página no.
    await tabla.evaluate((el) => {
      el.style.minWidth = "900px";
    });
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      await sinDesplazamientoLateral(page);
      const medidas = await region.evaluate((el) => ({
        contenido: el.scrollWidth,
        visible: el.clientWidth,
        derecha: el.getBoundingClientRect().right,
      }));
      expect(medidas.contenido).toBeGreaterThan(medidas.visible);
      expect(medidas.derecha).toBeLessThanOrEqual(ancho);

      // El teclado alcanza la región y la desplaza con la flecha, sin mover la página.
      await region.focus();
      await expect(region).toBeFocused();
      await region.evaluate((el) => {
        el.scrollLeft = 0;
      });
      // Chromium pierde a veces la primera flecha que llega justo después del cambio de ancho, así que cada intento
      // vuelve a pulsarla con la región enfocada. Sin el desplazamiento por teclado, ningún intento mueve scrollLeft.
      await expect(async () => {
        await expect(region).toBeFocused();
        await page.keyboard.press("ArrowRight");
        expect(await region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      }).toPass({ timeout: 10_000 });
      expect(await page.evaluate(() => window.scrollX)).toBe(0);
    }
    expect(api.sinRespuesta).toEqual([]);
  });

  /**
   * Lo que tiene el foco: la etiqueta, su nombre y si se ve su anillo. El campo de archivo vive en sr-only, así que su
   * anillo es el del recuadro punteado que lo sigue (peer-focus-visible en SubirExport.tsx).
   */
  async function enfocado(page: Page) {
    return page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const etiqueta = (el as HTMLInputElement).labels?.[0];
      const nombre = (etiqueta ? etiqueta.childNodes[0]?.textContent : el.textContent)?.trim() ?? "";
      const conAnillo = el.classList.contains("sr-only") ? (el.nextElementSibling as HTMLElement | null) : el;
      const estilo = conAnillo ? getComputedStyle(conAnillo) : null;
      const anillo = estilo !== null && estilo.outlineStyle !== "none" && parseFloat(estilo.outlineWidth) >= 2;
      return { control: `${el.tagName.toLowerCase()}: ${nombre}`, anillo, color: estilo?.outlineColor ?? "" };
    });
  }

  /** El color de un token de @theme tal como lo calcula el navegador, para compararlo con el del anillo. */
  async function colorDelToken(page: Page, token: string) {
    return page.evaluate((nombre) => {
      const sonda = document.createElement("div");
      sonda.style.outline = `2px solid var(--color-${nombre})`;
      document.body.append(sonda);
      const color = getComputedStyle(sonda).outlineColor;
      sonda.remove();
      return color;
    }, token);
  }

  test("El foco se ve en cada control de P3 y sigue el orden de lectura", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P3");
      const colorFoco = await colorDelToken(page, "foco");
      // El foco parte del comienzo del documento, como al llegar con el teclado. El clic en (1, 1), sobre la franja
      // naranja que es el borde de la página (spec 014), mueve allí el punto de partida del Tab, que el clic en «Subir export» dejó en el contenido.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.mouse.click(1, 1);
      const recorrido: string[] = [];
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press("Tab");
        const actual = await enfocado(page);
        if (actual === null || recorrido.includes(actual.control)) break;
        expect(actual.anillo, `anillo de foco en ${actual.control}`).toBe(true);
        // El anillo es del token foco, el mismo en cada control.
        expect(actual.color, `color del anillo en ${actual.control}`).toBe(colorFoco);
        recorrido.push(actual.control);
      }
      // «Salir» va antes del menú porque la cuenta encabeza la página. «Antes de subir» se lee entre el periodo y el
      // archivo y no toma el foco, porque no es un control.
      expect(recorrido).toEqual([
        "button: Salir",
        "button: Mis secciones",
        "button: Cargas",
        "button: Ver mis logros por SO",
        "select: Periodo",
        "input: Export de Blackboard (.xlsx, .csv o .xls, hasta 1 MB)",
        "button: Subir",
        "button: Volver a mis secciones",
      ]);
      const orden = await page.evaluate(() => {
        const antes = document.querySelector("section[aria-labelledby=titulo-antes-de-subir]")!;
        const periodo = document.querySelector("header select")!;
        const archivo = document.querySelector("#archivo")!;
        return {
          despuesDelPeriodo: Boolean(periodo.compareDocumentPosition(antes) & Node.DOCUMENT_POSITION_FOLLOWING),
          antesDelArchivo: Boolean(antes.compareDocumentPosition(archivo) & Node.DOCUMENT_POSITION_FOLLOWING),
          enfocables: antes.querySelectorAll("a[href], button, input, select, [tabindex]").length,
        };
      });
      expect(orden).toEqual({ despuesDelPeriodo: true, antesDelArchivo: true, enfocables: 0 });
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  // Escenario @playwright de US-92 en pantalla_resumen_del_curso.feature de la spec 009 (T032).
  test("P8 a 375 px no se desplaza a lo ancho y se recorre con teclado", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P8");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);

      // Cada barra es un dibujo oculto al lector de pantalla, y su cifra está escrita en la fila o en la leyenda.
      const barras = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-barra]")].map((b) => ({
          tipo: b.dataset.barra,
          oculta: b.getAttribute("aria-hidden") === "true",
        })),
      );
      expect(barras.map((b) => b.tipo)).toEqual(["curso", "seccion", "seccion", "seccion"]);
      expect(barras.every((b) => b.oculta)).toBe(true);
      const tabla = page.getByRole("table", { name: "Secciones del PI 6.1" });
      await expect(tabla.getByRole("row").nth(1)).toContainText("70,0 % (7 de 10)");
      await expect(tabla.getByRole("row").nth(4)).toContainText("Sin carga publicada");
      await expect(page.getByText("Nivel esperado o superior, 23 alumnos, 69,7 %")).toBeVisible();
      await expect(page.getByText("Debajo del nivel esperado, 10 alumnos, 30,3 %")).toBeVisible();

      // El foco recorre la cabecera, el menú con «Evolución del curso» (spec 011), el periodo, el enlace a P9, el botón del R-18 (spec 016) y la tabla en orden, y la tabla se desplaza con las flechas si lo necesita.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.mouse.click(1, 1);
      const recorrido: string[] = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press("Tab");
        const actual = await enfocado(page);
        if (actual === null || recorrido.includes(actual.control)) break;
        expect(actual.anillo, `anillo de foco en ${actual.control}`).toBe(true);
        recorrido.push(actual.control);
      }
      // La región de la tabla es el último foco, y su nombre accesible es el texto de la tabla, que empieza por «Sección».
      expect(recorrido.at(-1)).toMatch(/^div: Sección/);
      expect(recorrido.slice(0, -1)).toEqual([
        "button: Salir",
        "button: Avance del registro del curso",
        "button: Resumen del curso",
        "button: Evolución del curso",
        "button: Secciones del curso",
        "button: Cargas",
        "button: Ver los logros por SO del curso",
        "select: Periodo",
        "button: Ver la evolución del curso",
        "button: Descargar el R-18 del curso (propuesta)",
      ]);
      expect(await tabla.getByRole("rowheader").allTextContents()).toEqual(["701", "702", "703", "704"]);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  // Escenario @playwright de US-101 en pantalla_evolucion_del_curso.feature de la spec 011 (T044).
  test("P9 a 375 px no se desplaza a lo ancho y se recorre con teclado", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P9");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);

      // Cada barra y cada punto es un dibujo oculto al lector de pantalla, y su cifra está escrita en el propio gráfico.
      const graficos = await page.evaluate(() =>
        [...document.querySelectorAll<SVGElement>("figure svg")].map((svg) => ({
          oculto: svg.getAttribute("aria-hidden") === "true",
          marcas: svg.querySelectorAll("[data-serie], [data-punto]").length,
          cifras: [...svg.querySelectorAll("[data-valor]")].map((t) => t.textContent?.trim() ?? ""),
        })),
      );
      expect(graficos).toHaveLength(2);
      expect(graficos.every((g) => g.oculto)).toBe(true);
      expect(graficos.map((g) => g.cifras)).toEqual([
        ["3,07", "2,75", "2,70"],
        ["12", "3", "8", "4", "6", "4"],
      ]);
      expect(graficos[1].marcas).toBe(6);
      await expect(page.getByText("2026-1, 12 aprobados y 3 desaprobados")).toBeAttached();
      await expect(page.getByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeVisible();

      // El foco recorre la cabecera, el menú, el periodo, el filtro «Profesor» y el resumen de cada periodo, en ese orden.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.mouse.click(1, 1);
      const recorrido: string[] = [];
      for (let i = 0; i < 16; i++) {
        await page.keyboard.press("Tab");
        const actual = await enfocado(page);
        if (actual === null || recorrido.includes(actual.control)) break;
        expect(actual.anillo, `anillo de foco en ${actual.control}`).toBe(true);
        recorrido.push(actual.control);
        if (actual.control === "summary: Secciones de 2025-1 (2)") break;
      }
      expect(recorrido.slice(recorrido.indexOf("select: Periodo"))).toEqual([
        "select: Periodo",
        "select: Profesor",
        "summary: Secciones de 2026-1 (4)",
        "summary: Secciones de 2025-2 (3)",
        "summary: Secciones de 2025-1 (2)",
      ]);

      // Con el teclado se abre el último periodo y su tabla, que se desplaza dentro de su región y no la página.
      await page.keyboard.press("Enter");
      const tabla = page.getByRole("region", { name: "Secciones de 2025-1 del PI 6.1" });
      await expect(tabla).toBeVisible();
      await expect(tabla).toHaveAttribute("tabindex", "0");
      expect(await tabla.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
      // Cada periodo se abre con su resumen y la página sigue sin desplazarse de lado, con las tres tablas a la vista.
      for (const resumen of ["Secciones de 2026-1 (4)", "Secciones de 2025-2 (3)"]) await page.getByText(resumen, { exact: true }).click();
      await expect(page.getByRole("region", { name: /^Secciones de .* del PI 6\.1$/ })).toHaveCount(3);
      await expect(page.getByRole("region", { name: "Secciones de 2026-1 del PI 6.1" }).getByRole("row").nth(4)).toContainText("Sin carga publicada");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("El filtro «Profesor» de P9 conserva el foco y no desplaza la página a 375 px", async ({ page }) => {
    await page.setViewportSize({ width: ANCHOS[0], height: ALTO });
    const api = await abrir(page, "P9");
    const filtro = page.getByRole("combobox", { name: "Profesor" });
    await filtro.focus();
    await filtro.selectOption(PROFESOR_701);
    await expect(page.getByText(`Cifras actualizadas para ${PROFESOR_701}.`, { exact: true })).toBeAttached();
    await expect(page.getByRole("heading", { level: 3 })).toHaveText(["2025-2"]);
    await expect(page.getByText("3 de 4 alumnos en el nivel esperado o superior (75,0 %)")).toBeVisible();
    await expect(filtro).toBeFocused();
    await sinDesplazamientoLateral(page);
    await controlesDe24(page);
    await filtro.selectOption("");
    await expect(page.getByRole("heading", { level: 3 })).toHaveText(["2026-1", "2025-2", "2025-1"]);
    await expect(filtro).toBeFocused();
    expect(api.pedidas.filter((p) => p.startsWith("GET /api/resumen-curso/evolucion"))).toEqual([
      "GET /api/resumen-curso/evolucion?asignatura=5643",
      `GET /api/resumen-curso/evolucion?asignatura=5643&profesor=${encodeURIComponent(PROFESOR_701).replace(/%20/g, "+")}`,
      "GET /api/resumen-curso/evolucion?asignatura=5643",
    ]);
    expect(api.sinRespuesta).toEqual([]);
  });

  // Escenario @playwright de US-103 en pantalla_competencias.feature de la spec 011 (T044).
  test("P10 a 375 px desplaza la matriz y el detalle dentro de sus regiones y se recorre con teclado", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P10");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);

      // La matriz va en su región, que a 375 px es más angosta que su tabla, y cada celda con medición escribe su cifra.
      const matriz = page.getByRole("region", { name: "Matriz de competencias" });
      await expect(matriz).toHaveAttribute("tabindex", "0");
      expect(await matriz.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
      const medidas = await matriz.evaluate((el) => ({ contenido: el.scrollWidth, visible: el.clientWidth, derecha: el.getBoundingClientRect().right }));
      expect(medidas.derecha).toBeLessThanOrEqual(ancho);
      if (ancho === ANCHOS[0]) expect(medidas.contenido).toBeGreaterThan(medidas.visible);
      // A 1100 px la matriz de tres estadíos cabe en la columna y ninguna celda de LOGRADO queda cortada.
      else expect(medidas.contenido).toBeLessThanOrEqual(medidas.visible);
      const g4 = matriz.getByRole("row").filter({ has: page.getByRole("rowheader", { name: /^G4 · SO 5 · PI 5\.1, 5\.2 y 5\.3/ }) });
      await expect(g4.getByRole("cell").nth(0)).toContainText("3 de 5 mediciones en el nivel esperado o superior (60,0 %)");
      await expect(g4.getByRole("cell").nth(1)).toContainText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)");
      await expect(g4.getByRole("cell").nth(2)).toContainText("9 de 10 mediciones en el nivel esperado o superior (90,0 %)");
      await expect(page.getByText(/alumnos/)).toHaveCount(0);

      // El foco llega al filtro «Profesor» y a la matriz, y la flecha desplaza la región sin mover la página.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.mouse.click(1, 1);
      const recorrido: string[] = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Tab");
        const actual = await enfocado(page);
        if (actual === null || recorrido.includes(actual.control)) break;
        expect(actual.anillo, `anillo de foco en ${actual.control}`).toBe(true);
        recorrido.push(actual.control);
        if (actual.control.startsWith("div: ")) break;
      }
      expect(recorrido.slice(recorrido.indexOf("select: Periodo"))).toEqual(["select: Periodo", "select: Profesor", expect.stringMatching(/^div: /)]);
      await matriz.evaluate((el) => {
        el.scrollLeft = 0;
      });
      await expect(async () => {
        await expect(matriz).toBeFocused();
        await page.keyboard.press("ArrowRight");
        if (ancho === ANCHOS[0]) expect(await matriz.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      }).toPass({ timeout: 10_000 });
      expect(await page.evaluate(() => window.scrollX)).toBe(0);

      // El detalle de G4 en REFUERZO escribe sus cifras y su tabla se desplaza dentro de su región.
      await page.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO/ }).click();
      const detalle = page.getByRole("heading", { level: 3, name: "G4 en REFUERZO, 2026-2" });
      await expect(detalle).toBeFocused();
      await expect(page.getByText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)", { exact: true })).toHaveCount(2);
      const tabla = page.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
      await expect(tabla).toBeVisible();
      await expect(tabla.getByRole("row")).toHaveCount(7);
      expect(await tabla.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
      const mt = await tabla.evaluate((el) => ({ contenido: el.scrollWidth, visible: el.clientWidth, derecha: el.getBoundingClientRect().right }));
      expect(mt.derecha).toBeLessThanOrEqual(ancho);
      if (ancho === ANCHOS[0]) expect(mt.contenido).toBeGreaterThan(mt.visible);
      // Hallazgo 7 de la revisión: a 1100 px la tabla de 7 columnas se ve entera, con «Porcentaje» y «Estado», sin desplazarse.
      else expect(mt.contenido, "la tabla del detalle cabe sin desplazarse a 1100 px").toBeLessThanOrEqual(mt.visible);
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("Un nombre de profesor válido de 120 letras sin espacios no desborda la tabla del detalle de P10", async ({ page }) => {
    const largo = "Z".repeat(120);
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await simularApi(page, "director_ambiental");
      // La ruta 24 con el nombre largo en las secciones de G4 en REFUERZO. Esta ruta se registra después y gana a la simulada.
      await page.route((url) => url.pathname === "/api/resumen-carrera/competencias", (ruta) =>
        ruta.fulfill({
          json: {
            ...competenciasAmb2026_2,
            competencias: competenciasAmb2026_2.competencias.map((c) => ({
              ...c,
              estadios: c.estadios.map((e) => ({
                ...e,
                asignaturas: e.asignaturas.map((a) => ({ ...a, secciones: a.secciones.map((x) => ({ ...x, profesores: x.profesores.length > 0 ? [largo] : [] })) })),
              })),
            })),
          },
        }),
      );
      await page.goto("/");
      await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Competencias por estadío" }).click();
      await page.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO/ }).click();
      const tabla = page.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
      await expect(tabla.getByText(largo)).toBeVisible();
      const m = await tabla.evaluate((el) => ({ contenido: el.scrollWidth, visible: el.clientWidth }));
      // Hallazgo 7, segunda vuelta: la palabra se corta en vez de ensanchar la tabla a 1100 px, y a 375 px la región sigue desplazándose.
      if (ancho === ANCHOS[0]) expect(m.contenido).toBeGreaterThan(m.visible);
      else expect(m.contenido, "la tabla con el nombre largo cabe sin desplazarse a 1100 px").toBeLessThanOrEqual(m.visible);
      await sinDesplazamientoLateral(page);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("La evolución de una competencia y el filtro «Profesor» de P10 no desplazan la página a 375 px", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P10");
      const filtro = page.getByRole("combobox", { name: "Profesor" });
      await page.getByRole("combobox", { name: "Competencia" }).selectOption("G4");
      const valores = page.getByRole("region", { name: "Valores por periodo de G4" });
      await expect(valores).toBeVisible();
      await expect(valores.getByRole("rowheader")).toHaveText(["2024-2", "2026-2"]);
      expect(await valores.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
      // Los gráficos son dibujos ocultos al lector de pantalla y cada barra al 100 % escribe su cifra en HTML.
      expect(await page.evaluate(() => [...document.querySelectorAll("figure svg")].every((svg) => svg.getAttribute("aria-hidden") === "true"))).toBe(true);
      await expect(page.getByText("12 logradas (80,0 %) y 3 desaprobadas (20,0 %) de 15 mediciones")).toBeVisible();
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);

      // Un filtro cambia las dos rutas con el mismo profesor, deja el foco en el selector y anuncia el cambio una sola vez.
      await filtro.focus();
      await filtro.selectOption(PROFESOR_UNO);
      await expect(page.getByText(`Cifras actualizadas para ${PROFESOR_UNO}.`, { exact: true })).toBeAttached();
      await expect(valores.getByRole("rowheader")).toHaveText(["2026-2"]);
      await expect(filtro).toBeFocused();
      await expect(page.getByText("4 de 5 mediciones en el nivel esperado o superior (80,0 %)").first()).toBeVisible();
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);
      const nombre = encodeURIComponent(PROFESOR_UNO).replace(/%20/g, "+");
      expect(api.pedidas.filter((p) => p.includes(`profesor=${nombre}`))).toEqual([
        `GET /api/resumen-carrera/competencias?periodo=2026-2&profesor=${nombre}`,
        `GET /api/resumen-carrera/competencias/evolucion?competencia=G4&profesor=${nombre}`,
      ]);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("El menú principal se usa solo con el teclado", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P2");
      const menu = page.getByRole("navigation", { name: "Menú principal" });
      await expect(menu.getByRole("button", { name: "Mis secciones" })).toHaveAttribute("aria-current", "page");
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const cargas = menu.getByRole("button", { name: "Cargas" });
      for (let i = 0; i < 10 && !(await cargas.evaluate((el) => el === document.activeElement)); i++) {
        await page.keyboard.press("Tab");
      }
      await expect(cargas).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { level: 1, name: "Cargas", exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: SECCION_701 })).toBeVisible();
      await expect(cargas).toHaveAttribute("aria-current", "page");
      await expect(menu.getByRole("button", { name: "Mis secciones" })).not.toHaveAttribute("aria-current", /.*/);
      await expect(menu.locator("[aria-current]")).toHaveCount(1);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });
});
