import { expect, test, type Page } from "@playwright/test";
import { simularApi, type Cuenta } from "./api_simulada";

// Escenarios @playwright de la spec 014 en specs/014-identidad-visual-ulima/aceptacion/ del Back (identidad_visual,
// encabezado_ulima y pantallas_ulima .feature). Cada prueba lleva el título de su escenario, y los esquemas suman el valor de
// su fila de Ejemplos. La API es la simulada de e2e/api_simulada.ts, con datos inventados, así que basta el Front de Vite que
// levanta playwright.config.ts. Los estilos se leen con getComputedStyle, así que no dependen de la letra instalada.

const ALTO = 812;
const SECCION_701 = "5643 Química General, sección 701, 2026-1";
const NARANJA_MARCA = "rgb(255, 81, 23)";
const BLANCO = "rgb(255, 255, 255)";
const PAPEL = "rgb(244, 244, 244)";

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

type Pantalla = "Ingreso" | "P2" | "P3" | "P4" | "P5" | "P6" | "P7" | "P8";

const TITULOS: Record<Pantalla, string> = {
  Ingreso: "Ingreso",
  P2: "Mis secciones",
  P3: "Subir export",
  P4: "Resultado de la carga",
  P5: "Cargas",
  P6: "Mis logros por Student Outcome (SO)",
  P7: "Avance del registro del curso",
  P8: "Resumen del curso",
};
const PANTALLAS = Object.keys(TITULOS) as Pantalla[];

const titulo = (page: Page, nombre: string) => page.getByRole("heading", { level: 1, name: nombre, exact: true });

/** Abre la pantalla con la API simulada y devuelve las rutas sin respuesta, que deben quedar vacías. */
async function abrir(page: Page, pantalla: Pantalla) {
  const cuenta: Cuenta = pantalla === "Ingreso" ? "ninguna" : pantalla === "P7" || pantalla === "P8" ? "coordinacion_curso" : "docente701";
  const api = await simularApi(page, cuenta);
  await page.goto("/");
  // Cambio del 2026-12-17 (spec 025, T702/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291) y P2 se abre desde el menú.
  // Cambio del 2026-12-19 (spec 025, entrega 2, FR-353 y AD-491): la coordinación también llega a P13 y abre P7 desde el menú.
  await expect(titulo(page, pantalla === "Ingreso" ? TITULOS.Ingreso : "Mi siguiente paso")).toBeVisible();
  if (cuenta === "coordinacion_curso") {
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: TITULOS.P7, exact: true }).click();
    await expect(titulo(page, TITULOS.P7)).toBeVisible();
  }
  if (pantalla === "P2" || pantalla === "P3" || pantalla === "P4") {
    await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: "Mis secciones", exact: true }).click();
    await expect(titulo(page, TITULOS.P2)).toBeVisible();
  }
  if (pantalla === "Ingreso" || pantalla === "P2" || pantalla === "P7") return api;
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  if (pantalla === "P8") await menu.getByRole("button", { name: "Resumen del curso", exact: true }).click();
  const tarjeta = page.getByRole("listitem").filter({ hasText: SECCION_701 });
  if (pantalla === "P3") await tarjeta.getByRole("button", { name: "Subir export" }).click();
  if (pantalla === "P4") await tarjeta.getByRole("button", { name: "Ver resultado" }).click();
  if (pantalla === "P5") await menu.getByRole("button", { name: "Cargas", exact: true }).click();
  if (pantalla === "P6") await menu.getByRole("button", { name: "Ver mis logros por SO", exact: true }).click();
  await expect(titulo(page, TITULOS[pantalla])).toBeVisible();
  if (pantalla === "P8") await expect(page.getByRole("group", { name: "Tablero de Resumen Curso" })).toBeVisible();
  if (pantalla === "P4") await expect(page.getByRole("region", { name: "Cómo va su sección" })).toBeVisible();
  if (pantalla === "P6") await expect(page.getByRole("img", { name: /^Logro 77,3 %/ })).toBeVisible();
  return api;
}

async function sinDesplazamientoLateral(page: Page) {
  const { documento, cuerpo, ventana } = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    cuerpo: document.body.scrollWidth,
    ventana: document.documentElement.clientWidth,
  }));
  expect(documento, "ancho del documento").toBeLessThanOrEqual(ventana);
  expect(cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(ventana);
}

/** El elemento raíz de la aplicación, que lleva el borde de la franja. */
const RAIZ = "#raiz > div";

test.describe("US-122 · Tablas", () => {
  // P8 ya no usa esta tabla: la del tablero lleva el estilo de Power BI (design-system/abet-ulima/pages/tableros.md), así que la
  // cabecera de la identidad se comprueba en la tabla de P4.
  test("Las cabeceras de las tablas van en mayúsculas de 12 px y su nombre no cambia", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    const api = await abrir(page, "P4");
    const estilos = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("thead th")].map((th) => {
        const e = getComputedStyle(th);
        return { texto: th.textContent, transformar: e.textTransform, tamano: e.fontSize };
      }),
    );
    expect(estilos.length).toBeGreaterThan(0);
    for (const th of estilos) expect(th, `cabecera ${th.texto}`).toMatchObject({ transformar: "uppercase", tamano: "12px" });
    await expect(page.getByRole("columnheader", { name: "Estado", exact: true })).toBeVisible();
    // Los th de fila del cuerpo no van en mayúsculas.
    const deFila = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("tbody th")].map((th) => getComputedStyle(th).textTransform),
    );
    expect(deFila.length).toBeGreaterThan(0);
    expect(deFila.every((t) => t === "none")).toBe(true);
    expect(api.sinRespuesta).toEqual([]);
  });

  test("La tabla de P4 cabe entera a 1100 px, con la barra del logro y el estado a la vista", async ({ page }) => {
    // Corrección del 2026-12-05: las cabeceras en mayúsculas ensanchaban la tabla y cortaban la barra del logro.
    await page.setViewportSize({ width: 1100, height: 900 });
    const api = await abrir(page, "P4");
    const region = page.getByRole("region", { name: "Tabla de niveles por PI" });
    const { cliente, contenido } = await region.evaluate((r) => ({ cliente: r.clientWidth, contenido: r.scrollWidth }));
    expect(contenido, "ancho de la tabla frente a su región").toBeLessThanOrEqual(cliente);
    const caja = (await region.boundingBox())!;
    for (const [nombre, elemento] of [
      ["barra del logro", region.locator("[data-barra]").first()],
      ["cabecera Estado", region.getByRole("columnheader", { name: "Estado", exact: true })],
    ] as const) {
      const b = (await elemento.boundingBox())!;
      expect(b.x + b.width, nombre).toBeLessThanOrEqual(caja.x + caja.width);
    }
    // Las cabeceras conservan su nombre y sus mayúsculas de 12 px.
    const cabecera = region.getByRole("columnheader", { name: "Alumnos que obtuvieron el nivel esperado o más, de los calificados", exact: true });
    await expect(cabecera).toHaveCSS("text-transform", "uppercase");
    await expect(cabecera).toHaveCSS("font-size", "12px");
    expect(api.sinRespuesta).toEqual([]);
  });
});

test.describe("US-120 · Encabezado", () => {
  test("La pantalla actual se subraya en naranja sobre el encabezado blanco", async ({ page }) => {
    const api = await abrir(page, "P8");
    const encabezado = page.getByRole("banner");
    expect(await encabezado.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(BLANCO);
    // Ocupa todo el ancho de la página, no solo el del contenido, que mide 768 px como mucho.
    const medidas = await encabezado.evaluate((el) => ({
      ancho: el.getBoundingClientRect().width,
      derecha: el.getBoundingClientRect().right,
      ventana: document.documentElement.clientWidth,
    }));
    expect(medidas.ancho).toBeGreaterThan(768);
    expect(medidas.derecha).toBe(medidas.ventana);

    const boton = page.getByRole("button", { name: "Resumen del curso", exact: true });
    await expect(boton).toHaveAttribute("aria-current", "page");
    const sombra = await boton.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(sombra).toContain(`${NARANJA_MARCA} 0px -3px 0px 0px inset`);
    const menu = page.getByRole("navigation", { name: "Menú principal" }).getByRole("button");
    const mayusculas = await menu.evaluateAll((els) => els.map((el) => getComputedStyle(el).textTransform));
    expect(mayusculas.length).toBeGreaterThan(1);
    expect(mayusculas.every((t) => t === "uppercase")).toBe(true);
    // Los demás botones del menú no llevan el subrayado naranja.
    const otro = page.getByRole("button", { name: "Cargas", exact: true });
    expect(await otro.evaluate((el) => getComputedStyle(el).boxShadow)).not.toContain(NARANJA_MARCA);
    expect(api.sinRespuesta).toEqual([]);
  });

  for (const { ancho, grosor, lado } of [
    { ancho: 375, grosor: 4, lado: "superior" },
    { ancho: 768, grosor: 8, lado: "izquierdo" },
    { ancho: 1100, grosor: 8, lado: "izquierdo" },
  ] as const) {
    test(`La franja naranja decora el borde de la página sin tapar el contenido (${ancho} px, ${grosor} px, ${lado})`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const api = await abrir(page, "P2");
      const raiz = await page.locator(RAIZ).first().evaluate((el) => {
        const e = getComputedStyle(el);
        const principal = document.querySelector("main")!.getBoundingClientRect();
        const caja = el.getBoundingClientRect();
        return {
          superior: [e.borderTopWidth, e.borderTopColor, e.borderTopStyle],
          izquierdo: [e.borderLeftWidth, e.borderLeftColor, e.borderLeftStyle],
          derecho: e.borderRightWidth,
          inferior: e.borderBottomWidth,
          principalDesde: { arriba: principal.top - caja.top, izquierda: principal.left - caja.left },
        };
      });
      const del = lado === "superior" ? raiz.superior : raiz.izquierdo;
      const otro = lado === "superior" ? raiz.izquierdo : raiz.superior;
      expect(del).toEqual([`${grosor}px`, NARANJA_MARCA, "solid"]);
      expect(otro[0]).toBe("0px");
      expect([raiz.derecho, raiz.inferior]).toEqual(["0px", "0px"]);
      // El contenido principal empieza después de ese borde.
      if (lado === "superior") expect(raiz.principalDesde.arriba).toBeGreaterThanOrEqual(grosor);
      else expect(raiz.principalDesde.izquierda).toBeGreaterThanOrEqual(grosor);
      await sinDesplazamientoLateral(page);
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  test("El orden del foco empieza en «Salir» y no pasa por el logo ni la franja", async ({ page }) => {
    const api = await abrir(page, "P2");
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.click(1, 1);
    const activo = () =>
      page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        // Cambio del 2026-12-17 (spec 025, FR-289): de «Mi siguiente paso» se toma el rótulo visible, sin el nombre para el lector.
        return el ? `${el.tagName.toLowerCase()}: ${(el.querySelector("[data-rotulo]") ?? el).textContent?.trim()}` : "";
      });
    await page.keyboard.press("Tab");
    expect(await activo()).toBe("button: Salir");
    await page.keyboard.press("Tab");
    // Cambio del 2026-12-17 (spec 025, FR-288): «Mi siguiente paso» va primera en el menú del profesor.
    expect(await activo()).toBe("button: Mi siguiente paso");
    // Ni el logo ni la franja son enfocables.
    const enfocables = await page.evaluate(() => ({
      logo: document.querySelector("header img")!.matches("a, button, [tabindex]") || document.querySelector("header img")!.closest("a") !== null,
      raiz: document.querySelector("#raiz > div")!.hasAttribute("tabindex"),
    }));
    expect(enfocables).toEqual({ logo: false, raiz: false });
    expect(api.sinRespuesta).toEqual([]);
  });
});

test.describe("US-123 · Pantallas", () => {
  for (const pantalla of PANTALLAS) {
    test(`Cada pantalla toma la identidad de la universidad con su título intacto (${pantalla})`, async ({ page }) => {
      const api = await abrir(page, pantalla);
      const h1 = titulo(page, TITULOS[pantalla]);
      await expect(h1).toBeVisible();
      const estilo = await h1.evaluate((el) => {
        const e = getComputedStyle(el);
        const caja = el.getBoundingClientRect();
        return { transformar: e.textTransform, peso: e.fontWeight, fuente: e.fontFamily, texto: el.textContent, ancho: caja.width, alto: caja.height };
      });
      if (pantalla === "Ingreso") {
        // Spec 014, enmienda del 2026-12-10 (US-288). El h1 de P1 se lee y recibe el foco, pero no se ve: la tarjeta ya dice qué sistema es.
        expect(estilo.texto).toBe(TITULOS[pantalla]);
        expect(estilo.ancho).toBeLessThanOrEqual(1);
        expect(estilo.alto).toBeLessThanOrEqual(1);
        expect(await page.locator(RAIZ).first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(PAPEL);
        expect(api.sinRespuesta).toEqual([]);
        return;
      }
      expect(estilo.transformar).toBe("uppercase");
      expect(Number(estilo.peso)).toBeGreaterThanOrEqual(700);
      expect(estilo.fuente.startsWith('"DIN Next LT Pro", Bahnschrift, "DIN Alternate"')).toBe(true);
      // El texto del DOM no cambia, porque las mayúsculas son de CSS.
      expect(estilo.texto).toBe(TITULOS[pantalla]);
      expect(await page.locator(RAIZ).first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(PAPEL);
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  test("A 375 px ninguna pantalla se desplaza de lado y cada control mide al menos 24 px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: ALTO });
    for (const pantalla of PANTALLAS.filter((p) => p !== "Ingreso")) {
      const api = await abrir(page, pantalla);
      expect(await page.evaluate(() => window.innerWidth)).toBe(375);
      await sinDesplazamientoLateral(page);
      if (pantalla === "P2" || pantalla === "P4" || pantalla === "P6" || pantalla === "P8") {
        const { contados, chicos } = await page.evaluate(() => {
          const chicos: string[] = [];
          let contados = 0;
          for (const el of document.querySelectorAll<HTMLElement>("button, a[href], select, input, [role=button]")) {
            if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.classList.contains("sr-only")) continue;
            contados++;
            const r = el.getBoundingClientRect();
            if (r.width < 24 || r.height < 24) chicos.push(`${el.tagName} «${el.textContent?.trim()}» ${r.width}x${r.height}`);
          }
          return { contados, chicos };
        });
        expect(contados, `controles visibles en ${pantalla}`).toBeGreaterThan(0);
        expect(chicos).toEqual([]);
      }
      expect(api.sinRespuesta).toEqual([]);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("Ningún correo se muestra en el cuerpo de P8, ni en minúsculas ni en mayúsculas", async ({ page }) => {
    const api = await abrir(page, "P8");
    const principal = await page.locator("main").innerText();
    expect(principal.length).toBeGreaterThan(0);
    expect(principal).not.toMatch(/example\.invalid/i);
    // El correo de la cuenta solo aparece en el encabezado.
    await expect(page.getByRole("banner")).toContainText("coordinador.quimica@example.invalid");
    expect(api.sinRespuesta).toEqual([]);
  });
});
