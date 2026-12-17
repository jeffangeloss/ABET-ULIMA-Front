import { expect, test, type Page } from "@playwright/test";
import { simularApi, type Cuenta } from "./api_simulada";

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
    // Spec 011, enmienda del 2026-12-09. La coordinación llega a P7 y abre P8, que lee la ruta 28 una sola vez.
    await expect(titulo("Avance del registro del curso")).toBeVisible();
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Resumen del curso" }).click();
    await expect(titulo("Resumen del curso")).toBeVisible();
    await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
    await expect(page.getByRole("figure")).toHaveCount(6);
    return api;
  }
  if (pantalla === "P9") {
    await expect(titulo("Avance del registro del curso")).toBeVisible();
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Histórico por profesor" }).click();
    await expect(titulo("Histórico por profesor")).toBeVisible();
    await expect(page.getByRole("figure")).toHaveCount(2);
    return api;
  }
  if (pantalla === "P10") {
    // El Director de Ambiental abre P10 desde el menú.
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Competencias por nivel" }).click();
    await expect(titulo("Competencias por nivel")).toBeVisible();
    await expect(page.getByRole("figure")).toHaveCount(4);
    return api;
  }
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); P2 se abre desde el menú.
  await expect(titulo("Mi siguiente paso")).toBeVisible();
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Mis secciones" }).click();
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
    const seccion = page.getByRole("region", { name: "Cómo va su sección" });
    await expect(seccion.getByRole("table", { name: "Niveles y semáforo por PI" })).toBeVisible();
    await expect(seccion.locator("[data-tarjeta-pi], [data-rejilla], [data-cuadrito]")).toHaveCount(0);
    await expect(seccion.locator("[data-logro-pi]").first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Análisis por indicador" })).toBeVisible();
  }
  if (pantalla === "P5") {
    await menu.getByRole("button", { name: "Cargas" }).click();
    await expect(titulo("Cargas")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: SECCION_701 })).toBeVisible();
  }
  if (pantalla === "P6") {
    await menu.getByRole("button", { name: "Ver mis logros por SO" }).click();
    await expect(titulo("Mis logros por Student Outcome (SO)")).toBeVisible();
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
      // Cambio del 2026-12-17 (spec 025, FR-289): «Mi siguiente paso» lleva su rótulo visible y, aparte, el nombre con el conteo
      // para el lector, así que se toma el rótulo visible.
      const rotulo = el.querySelector("[data-rotulo]");
      const nombre = (etiqueta ? etiqueta.childNodes[0]?.textContent : (rotulo ?? el).textContent)?.trim() ?? "";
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
      // Cambio del 2026-12-17 (spec 025, FR-288): «Mi siguiente paso» va primera en el menú del profesor.
      expect(recorrido).toEqual([
        "button: Salir",
        "button: Mi siguiente paso",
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

  // Escenario @playwright de US-180 en pantallas_del_tablero.feature de la spec 011 (enmienda del 2026-12-09).
  test("P8 apila sus visuales a 375 px sin desplazar la página de lado", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P8");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);
      const cajas = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".tablero-caja")].map((c) => {
          const r = c.getBoundingClientRect();
          return { izquierda: r.left, derecha: r.right, arriba: r.top, abajo: r.bottom };
        }),
      );
      expect(cajas.length).toBeGreaterThan(5);
      if (ancho === 375) {
        // En una columna: todas las cajas empiezan en el mismo borde izquierdo, caben en la ventana y no se montan unas sobre otras.
        for (const c of cajas) {
          expect(c.izquierda).toBeCloseTo(cajas[0].izquierda, 0);
          expect(c.derecha).toBeLessThanOrEqual(ancho);
        }
        for (let i = 1; i < cajas.length; i++) expect(cajas[i].arriba).toBeGreaterThanOrEqual(cajas[i - 1].abajo - 1);
      }
      // La tabla de secciones se desplaza dentro de su región, con foco de teclado, y no la página.
      const region = page.getByRole("region", { name: "Secciones", exact: true });
      await expect(region).toHaveAttribute("tabindex", "0");
      if (ancho === 375) {
        // A 375 px la tabla y el gráfico de columnas son más anchos que su región: se desplazan dentro de ella, con foco de teclado, y la
        // página no (sinDesplazamientoLateral ya lo comprobó). Sin su ancho mínimo las columnas se aplastarían y esto no se cumpliría.
        const columnas = page.getByRole("region", { name: "Promedio de CALIFICACIÓN por PROFESOR y PI, desplazable", exact: true });
        for (const desplazable of [region, columnas]) {
          await expect(desplazable).toHaveAttribute("tabindex", "0");
          const { contenido, visible } = await desplazable.evaluate((el) => ({ contenido: el.scrollWidth, visible: el.clientWidth }));
          expect(contenido, "ancho del contenido de la región").toBeGreaterThan(visible);
        }
      }
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("P8 se recorre con el teclado y cada tablero deja ver su anillo de foco", async ({ page }) => {
    await page.setViewportSize({ width: ANCHOS[0], height: ALTO });
    const api = await abrir(page, "P8");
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
    // Cambio del 2026-12-17. El menú sigue desde el 2026-12-14 el orden en que se llena el registro, pedido de Jefferson
    // (comentario del menú en src/App.tsx), y este humo ya fallaba en develop con el orden anterior. La coordinación que no dicta
    // no tiene «Mi siguiente paso» (spec 025, FR-288).
    expect(recorrido.slice(0, 8)).toEqual([
      "button: Salir",
      "button: Secciones del curso",
      "button: Cargas",
      "button: Ver los logros por SO del curso",
      "button: Avance del registro del curso",
      "button: Resumen del curso",
      "button: Histórico por profesor",
      "select: Periodo",
    ]);
    expect(api.sinRespuesta).toEqual([]);
  });

  // T078 de la spec 011 para US-182, sin escenario propio: pantallas_del_tablero.feature delega a Vitest los de P9.
  test("P9 a 375 px apila sus segmentadores y sus dos gráficos sin desplazar la página", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P9");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);
      await expect(page.getByRole("figure").first()).toBeVisible();
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  // T078 de la spec 011 para US-183, sin escenario propio: pantallas_del_tablero.feature delega a Vitest los de P10.
  test("P10 a 375 px apila sus visuales y la tabla se desplaza dentro de su región", async ({ page }) => {
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P10");
      await sinDesplazamientoLateral(page);
      await controlesDe24(page);
      await expect(page.getByRole("region", { name: "Secciones", exact: true })).toHaveAttribute("tabindex", "0");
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

// Spec 011, enmienda del 2026-12-09. El dibujo de los gráficos del tablero en pantallas de portátil y en colores forzados.
test.describe("Spec 011 · Dibujo del tablero", () => {
  const ANCHOS_DE_PORTATIL = [1280, 1440] as const;

  test("P10 a 1280 y 1440 px dibuja la barra de aprobados con alto mayor que 0 dentro de su SVG y a la vista", async ({ page }) => {
    for (const ancho of ANCHOS_DE_PORTATIL) {
      await page.setViewportSize({ width: ancho, height: 900 });
      const api = await abrir(page, "P10");
      const barra = page.getByRole("figure", { name: /^Alumnos Aprobados y Alumnos Desaprobados/ });
      const medidas = await barra.evaluate((figura) => {
        const rect = figura.querySelector<SVGRectElement>('rect[data-serie="aprobados"]')!;
        const svg = rect.ownerSVGElement!;
        // La caja de P10 mide unos 9 px de región a 1280 px: la barra se alcanza desplazando la región, que es lo que hace el teclado y la rueda.
        rect.scrollIntoView({ block: "nearest" });
        const region = svg.closest<HTMLElement>('[role="region"]')!.getBoundingClientRect();
        const caja = rect.getBoundingClientRect();
        return {
          y: rect.y.baseVal.value,
          alto: rect.height.baseVal.value,
          altoDelSvg: svg.height.baseVal.value,
          visible: Math.min(caja.bottom, region.bottom) - Math.max(caja.top, region.top),
        };
      });
      expect(medidas.alto, `alto de la barra a ${ancho} px`).toBeGreaterThan(0);
      expect(medidas.y, `y de la barra a ${ancho} px`).toBeGreaterThanOrEqual(0);
      expect(medidas.y + medidas.alto, `fin de la barra a ${ancho} px`).toBeLessThanOrEqual(medidas.altoDelSvg);
      // Y, al desplazar la región hasta ella, se ven al menos 6 de sus 8 px (a 1280 px la región mide unos 8 px).
      expect(medidas.visible, `px visibles de la barra a ${ancho} px`).toBeGreaterThanOrEqual(6);
      await sinDesplazamientoLateral(page);
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("P8 dibuja cada rótulo de la torta entero a 375, 1280 y 1440 px", async ({ page }) => {
    for (const ancho of [375, ...ANCHOS_DE_PORTATIL, 1920]) {
      await page.setViewportSize({ width: ancho, height: ancho === 1920 ? 1080 : ALTO });
      const api = await abrir(page, "P8");
      const torta = page.getByRole("figure", { name: /^Secciones Aprobadas y Secciones No Aprobadas/ });
      const { rotulos, region, tajadas } = await torta.evaluate((figura) => {
        const svg = figura.querySelector<SVGSVGElement>("svg[role=img]")!;
        const ancho = svg.width.baseVal.value;
        const caja = svg.closest<HTMLElement>('[role="region"]')!.getBoundingClientRect();
        return {
          rotulos: [...svg.querySelectorAll("text")].map((t) => {
            const c = t.getBBox();
            return { texto: t.textContent, izquierda: c.x, derecha: c.x + c.width, ancho };
          }),
          region: { arriba: caja.top, abajo: caja.bottom, izquierda: caja.left, derecha: caja.right },
          tajadas: [...svg.querySelectorAll("[data-serie]")].map((el) => {
            const r = el.getBoundingClientRect();
            return { serie: el.getAttribute("data-serie"), arriba: r.top, abajo: r.bottom, izquierda: r.left, derecha: r.right };
          }),
        };
      });
      expect(rotulos.length, `rótulos de la torta a ${ancho} px`).toBeGreaterThan(0);
      for (const r of rotulos) {
        expect(r.izquierda, `«${r.texto}» a ${ancho} px`).toBeGreaterThanOrEqual(0);
        expect(r.derecha, `«${r.texto}» a ${ancho} px`).toBeLessThanOrEqual(r.ancho);
      }
      // La torta se ve: su región tiene alto y cada tajada cae entera dentro de ella. Con la leyenda al lado, un contenedor que centraba
      // a sus hijos dejaba la región en 0 px y la torta recortada, aunque sus rótulos midieran bien dentro del SVG.
      expect(region.abajo - region.arriba, `alto de la región de la torta a ${ancho} px`).toBeGreaterThan(100);
      expect(tajadas.length, `tajadas a ${ancho} px`).toBeGreaterThan(0);
      for (const t of tajadas) {
        expect(t.abajo - t.arriba, `alto de «${t.serie}» a ${ancho} px`).toBeGreaterThan(10);
        expect(t.arriba, `«${t.serie}» a ${ancho} px`).toBeGreaterThanOrEqual(region.arriba - 1);
        expect(t.abajo, `«${t.serie}» a ${ancho} px`).toBeLessThanOrEqual(region.abajo + 1);
        expect(t.izquierda, `«${t.serie}» a ${ancho} px`).toBeGreaterThanOrEqual(region.izquierda - 1);
        expect(t.derecha, `«${t.serie}» a ${ancho} px`).toBeLessThanOrEqual(region.derecha + 1);
      }
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("En el lienzo fijo ningún segmentador pisa a otro y los mosaicos siguen la rejilla del segmentador de botones", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    for (const pantalla of ["P8", "P9", "P10"] as const) {
      const api = await abrir(page, pantalla);
      const { cajas, rejillas } = await page.evaluate(() => ({
        cajas: [...document.querySelectorAll<HTMLElement>('.tablero-caja[data-tipo="segmentador"]')].map((el) => {
          const r = el.getBoundingClientRect();
          return { nombre: el.querySelector("[data-segmentador]")?.getAttribute("data-segmentador") ?? "", r: { x: r.left, y: r.top, w: r.width, h: r.height } };
        }),
        rejillas: [...document.querySelectorAll<HTMLElement>(".tablero-mosaicos")].map((el) => {
          const botones = [...el.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
          const primeraFila = botones.filter((b) => Math.abs(b.top - botones[0].top) < 1);
          return {
            nombre: el.closest("[data-segmentador]")?.getAttribute("data-segmentador") ?? "",
            valores: botones.length,
            columnas: Number(el.dataset.columnas),
            enLaPrimeraFila: primeraFila.length,
            alto: botones[0]?.height ?? 0,
          };
        }),
      }));
      expect(cajas.length, `segmentadores de ${pantalla}`).toBeGreaterThan(2);
      // Dos cajas se pisan si comparten más de 1 px de alto y de ancho: el .pbix trae dos que se pisaban (CURSO sobre PI en P8 y
      // AÑO, CICLO sobre CURSO en P9), y con más valores que en las capturas una tapaba el título de la otra.
      for (const [i, a] of cajas.entries()) {
        for (const b of cajas.slice(i + 1)) {
          const ancho = Math.min(a.r.x + a.r.w, b.r.x + b.r.w) - Math.max(a.r.x, b.r.x);
          const alto = Math.min(a.r.y + a.r.h, b.r.y + b.r.h) - Math.max(a.r.y, b.r.y);
          expect(ancho > 1 && alto > 1, `${pantalla}: «${a.nombre}» pisa a «${b.nombre}»`).toBe(false);
        }
      }
      // Tantas columnas como valores, hasta 3, y cada mosaico con 24 px de alto o más.
      for (const r of rejillas.filter((x) => x.valores > 0)) {
        expect(r.columnas, `${pantalla}: columnas de «${r.nombre}»`).toBe(Math.min(r.valores, 3));
        expect(r.enLaPrimeraFila, `${pantalla}: mosaicos en la primera fila de «${r.nombre}»`).toBe(r.columnas);
        expect(r.alto, `${pantalla}: alto de un mosaico de «${r.nombre}»`).toBeGreaterThanOrEqual(24);
      }
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("Con colores forzados el tramo de la serie uno de P10 se dibuja con un contorno de 1 px, y sin ellos no", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const api = await abrir(page, "P10");
    const tramo = page.getByRole("figure", { name: /^Secciones Aprobadas y Secciones No Aprobadas/ }).locator('rect[data-serie="a"]').first();
    await expect(tramo).toBeVisible();
    const anchoDelTrazo = () => tramo.evaluate((el) => getComputedStyle(el).strokeWidth);
    expect(await anchoDelTrazo()).toBe("0px");
    await page.emulateMedia({ forcedColors: "active" });
    await expect.poll(anchoDelTrazo).toBe("1px");
    expect(api.sinRespuesta).toEqual([]);
  });
});
