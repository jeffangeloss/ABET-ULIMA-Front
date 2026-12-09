import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { simularApi, type Clasificacion } from "./api_simulada";
import { clasificarTodo, declararSiHaceFalta } from "./comun";
import { indicadoresConPi, mejoraVaciaConCatalogo } from "../tests/respuestas_mejora";

// Escenario @playwright de US-148 en specs/017-clasificacion-y-sintesis/aceptacion/p4_clasifica.feature del Back (T052 y
// T064). La API es la simulada de e2e/api_simulada.ts con datos inventados, así que basta el Front de Vite que levanta
// playwright.config.ts. Con DIR_CAPTURAS, cada estado deja su captura de la región «Análisis por indicador», fuera del repo.

const ANCHOS = [375, 1100] as const;
const SECCION_701 = "5643 Química General, sección 701, 2026-1";
const CATEGORIAS = ["Contenido", "Metodología", "Alumnos", "Articulación curricular"];
const COMIENZOS_DE_AYUDA = ["Secuencia, distribución", "Estrategias pedagógicas", "Asistencia, motivación", "Alineamiento entre asignaturas"];
const CATEGORIAS_AYUDA_CONTENIDO = "Secuencia, distribución, alcance y pertinencia de los contenidos del curso.";

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

/** Abre P4 de la 31 de la 701 con lo que trae la ruta 14 y devuelve la región del análisis. */
async function abrirP4(page: Page, clasificacion: Clasificacion, ancho: number, opciones: { declarar422?: boolean } = {}) {
  await page.setViewportSize({ width: ancho, height: 900 });
  const api = await simularApi(page, "docente701", { clasificacion, ...opciones });
  await page.goto("/");
  await page.getByRole("listitem").filter({ hasText: SECCION_701 }).getByRole("button", { name: "Ver resultado" }).click();
  const region = page.getByRole("region", { name: "Análisis por indicador" });
  await expect(region).toBeVisible();
  return { api, region };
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

async function capturar(region: ReturnType<Page["getByRole"]>, nombre: string) {
  const carpeta = process.env.DIR_CAPTURAS;
  if (!carpeta) return;
  mkdirSync(carpeta, { recursive: true });
  await region.screenshot({ path: path.join(carpeta, nombre) });
}

type Propiedad = "color" | "outlineColor" | "accentColor";

/**
 * La razón de contraste WCAG entre una propiedad de color calculada del elemento (texto, contorno del foco o acento de la
 * casilla) y su fondo efectivo, que se compone con los fondos de sus ancestros sobre el blanco del lienzo. El navegador resuelve
 * cualquier formato de color (oklch, color-mix, colores del sistema con colores forzados) al pasarlo por un canvas.
 */
async function contraste(elemento: Locator, propiedad: Propiedad): Promise<number> {
  return elemento.evaluate((el, prop) => {
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = 1;
    const c = lienzo.getContext("2d", { willReadFrequently: true })!;
    const rgba = (css: string): number[] => {
      c.clearRect(0, 0, 1, 1);
      c.fillStyle = "#00ff00";
      c.fillStyle = css;
      c.fillRect(0, 0, 1, 1);
      const d = c.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const luz = (rgb: number[]) => {
      const [r, g, b] = rgb.slice(0, 3).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const valor = getComputedStyle(el)[prop as "color"];
    if (valor === "auto" || valor === "") return -1;
    const capas: number[][] = [];
    for (let n: Element | null = el; n; n = n.parentElement) {
      const f = rgba(getComputedStyle(n).backgroundColor);
      if (f[3] > 0) capas.push(f);
      if (f[3] === 1) break;
    }
    let fondo = [255, 255, 255];
    for (const f of capas.reverse()) fondo = fondo.map((v, i) => f[i] * f[3] + v * (1 - f[3]));
    const [a, b] = [luz(rgba(valor)), luz(fondo)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, propiedad);
}

const TEXTO = 4.5;
const NO_TEXTO = 3;

for (const ancho of ANCHOS) {
  test.describe(`US-148 · P4 clasifica a ${ancho} px`, () => {
    test(`A ${ancho} px los grupos de casillas no desplazan la página a lo ancho y se recorren con el teclado`, async ({ page }) => {
      const { api, region } = await abrirP4(page, "vacia", ancho);
      await sinDesplazamientoLateral(page);
      await capturar(region, `p4_despues_${ancho}_sin_marcar.png`);

      // Cada casilla es un objetivo de 44 px como mínimo, y cada grupo trae sus cuatro categorías en el orden del catálogo.
      for (const campo of ["causa", "acción"]) {
        const grupo = region.getByRole("group", { name: `Categorías de la ${campo} de 6.1` });
        const casillas = grupo.getByRole("checkbox");
        await expect(casillas).toHaveCount(4);
        for (let i = 0; i < 4; i++) {
          const fila = grupo.locator("label").nth(i);
          await expect(fila).toHaveText(CATEGORIAS[i]);
          const caja = (await fila.boundingBox())!;
          expect(caja.height, `alto de «${CATEGORIAS[i]}» en la ${campo}`).toBeGreaterThanOrEqual(44);
          expect(caja.width, `ancho de «${CATEGORIAS[i]}» en la ${campo}`).toBeGreaterThanOrEqual(44);
        }
      }

      // La ayuda vive en un disclosure cerrado por grupo, y su resumen mide 44 px de alto como mínimo.
      const resumen = region.getByRole("group", { name: "Categorías de la causa de 6.1" }).locator("summary");
      await expect(resumen).toHaveText(/Ver qué cubre cada categoría/);
      expect((await resumen.boundingBox())!.height, "alto del resumen").toBeGreaterThanOrEqual(44);
      await expect(region.locator("details[open]")).toHaveCount(0);
      await expect(region.getByText(CATEGORIAS_AYUDA_CONTENIDO).first()).toBeHidden();

      // El teclado recorre cada grupo en el orden leyenda, resumen y cuatro casillas, con su nombre y su ayuda, y el foco se ve.
      await region.getByLabel("Causa probable").focus();
      await page.keyboard.press("Tab");
      await expect(resumen).toBeFocused();
      expect(await resumen.evaluate((el) => getComputedStyle(el).outlineStyle), "foco del resumen").not.toBe("none");
      await page.keyboard.press("Tab");
      for (let i = 0; i < 4; i++) {
        const enfocada = page.locator(":focus");
        const foco = await enfocada.evaluate((el) => ({
          nombre: (el as HTMLInputElement).labels?.[0]?.textContent,
          contorno: getComputedStyle(el).outlineStyle,
        }));
        expect(foco.nombre).toBe(CATEGORIAS[i]);
        expect(foco.contorno).not.toBe("none");
        // La descripción accesible que calcula el navegador, con el disclosure cerrado, es la ayuda del dd que enlaza aria-describedby.
        await expect(region.locator("details[open]")).toHaveCount(0);
        await expect(enfocada).toHaveAccessibleDescription(/Describa el grupo, sin nombres, códigos ni correos de estudiantes\.$/);
        await expect(enfocada).toHaveAccessibleDescription(new RegExp(`^${COMIENZOS_DE_AYUDA[i]}`));
        if (i < 3) await page.keyboard.press("Tab");
      }
      await page.keyboard.press("Tab");
      await expect(region.getByLabel("Acción de mejora")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(region.getByRole("group", { name: "Categorías de la acción de 6.1" }).locator("summary")).toBeFocused();
      // Con el teclado el resumen abre y cierra la ayuda, y abierta se lee.
      await page.keyboard.press("Enter");
      await expect(region.getByRole("group", { name: "Categorías de la acción de 6.1" }).locator("details")).toHaveAttribute("open", "");
      await expect(region.getByText(CATEGORIAS_AYUDA_CONTENIDO).last()).toBeVisible();
      await sinDesplazamientoLateral(page);
      await capturar(region, `p4_despues_${ancho}_ayuda_abierta.png`);
      await page.keyboard.press("Enter");
      await expect(region.locator("details[open]")).toHaveCount(0);

      // Contraste de 4,5 a 1 en el texto (nombre de la casilla y resumen) y de 3 a 1 en el acento de la casilla y en el contorno
      // del foco, contra su fondo. El foco queda en el resumen de la acción tras el Enter, y el Tab siguiente lo pasa a la casilla.
      const grupoAccion = region.getByRole("group", { name: "Categorías de la acción de 6.1" });
      const medirTodo = async (conAcento: boolean) => {
        await expect(page.locator(":focus")).toHaveText(/Ver qué cubre cada categoría/);
        expect(await contraste(grupoAccion.locator("label").first(), "color"), "texto del nombre de la casilla").toBeGreaterThanOrEqual(TEXTO);
        expect(await contraste(grupoAccion.locator("summary"), "color"), "texto del resumen").toBeGreaterThanOrEqual(TEXTO);
        expect(await contraste(page.locator(":focus"), "outlineColor"), "contorno del foco en el resumen").toBeGreaterThanOrEqual(NO_TEXTO);
        await page.keyboard.press("Tab");
        const casillaEnfocada = page.locator(":focus");
        await expect(casillaEnfocada).toHaveAttribute("type", "checkbox");
        expect(await contraste(casillaEnfocada, "outlineColor"), "contorno del foco en la casilla").toBeGreaterThanOrEqual(NO_TEXTO);
        if (conAcento) expect(await contraste(casillaEnfocada, "accentColor"), "acento de la casilla").toBeGreaterThanOrEqual(NO_TEXTO);
        await page.keyboard.press("Shift+Tab");
      };
      await medirTodo(true);

      // Marcar una casilla no desplaza la página. Con colores forzados el navegador las pinta con los colores del sistema, que
      // el estilo no anula, y la marcada se distingue de la que no, porque sus capturas difieren.
      const causaCasillas = region.getByRole("group", { name: "Categorías de la causa de 6.1" });
      await causaCasillas.getByRole("checkbox", { name: "Alumnos" }).check();
      await sinDesplazamientoLateral(page);
      await page.emulateMedia({ forcedColors: "active" });
      await expect(causaCasillas.getByRole("checkbox", { name: "Alumnos" })).toBeChecked();
      const marcada = causaCasillas.getByRole("checkbox", { name: "Alumnos" });
      const sinMarcar = causaCasillas.getByRole("checkbox", { name: "Contenido" });
      for (const casillaForzada of [marcada, sinMarcar]) {
        const estilo = await casillaForzada.evaluate((el) => ({ ajuste: getComputedStyle(el).forcedColorAdjust, apariencia: getComputedStyle(el).appearance }));
        expect(estilo.ajuste, "forced-color-adjust de la casilla").not.toBe("none");
        expect(estilo.apariencia, "appearance de la casilla").not.toBe("none");
      }
      expect((await marcada.screenshot()).equals(await sinMarcar.screenshot()), "la casilla marcada se ve igual que la que no con colores forzados").toBe(false);
      await grupoAccion.locator("summary").focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await medirTodo(false);
      await sinDesplazamientoLateral(page);
      expect(api.sinRespuesta).toEqual([]);
    });

    test(`A ${ancho} px la declaración con sus insignias y el aviso de la declaración sin clasificar no desplazan la página`, async ({ page }) => {
      const { api, region } = await abrirP4(page, "declaracion_sin_clasificar", ancho);
      await expect(region.getByText("Su declaración no tiene clasificación. Clasifique y declare de nuevo.")).toBeVisible();
      await expect(region.getByText("Sin clasificar")).toHaveCount(1);
      expect(await contraste(region.getByText("Sin clasificar"), "color"), "texto de la insignia «Sin clasificar»").toBeGreaterThanOrEqual(TEXTO);
      await sinDesplazamientoLateral(page);
      await capturar(region, `p4_despues_${ancho}_declaracion_sin_clasificar.png`);

      const clasificada = await abrirP4(page, "declaracion", ancho);
      const declarado = clasificada.region.getByRole("group", { name: "Categorías declaradas de 6.1" });
      await expect(declarado.getByRole("listitem")).toHaveText(["Alumnos", "Contenido", "Metodología"]);
      expect(await contraste(declarado.getByRole("listitem").first(), "color"), "texto de la insignia de categoría").toBeGreaterThanOrEqual(TEXTO);
      await sinDesplazamientoLateral(page);
      await capturar(clasificada.region, `p4_despues_${ancho}_declaracion_clasificada.png`);
      expect(api.sinRespuesta).toEqual([]);
    });

    test(`A ${ancho} px el 422 de la clasificación y lo que falta marcar se leen sin desplazar la página`, async ({ page }) => {
      const { region } = await abrirP4(page, "borrador", ancho, { declarar422: true });
      const declarar = region.getByRole("button", { name: "Guardar declaración" });
      await expect(declarar).toBeEnabled();
      await region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox", { name: "Contenido" }).uncheck();
      await region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox", { name: "Metodología" }).uncheck();
      await expect(declarar).toBeDisabled();
      await expect(region.getByText("Falta clasificar la acción de 6.1.")).toBeVisible();
      expect(await contraste(region.getByText("Falta clasificar la acción de 6.1."), "color"), "texto de «Falta clasificar…»").toBeGreaterThanOrEqual(TEXTO);
      await capturar(region, `p4_despues_${ancho}_falta_clasificar.png`);
      await region.getByRole("group", { name: "Categorías de la acción de 6.1" }).getByRole("checkbox", { name: "Contenido" }).check();
      await expect(declarar).toBeEnabled();
      await declarar.click();
      await expect(region.getByRole("alert")).toHaveText("Clasifique la causa y la acción de cada indicador con al menos una categoría.");
      await sinDesplazamientoLateral(page);
    });
  });
}

test.describe("US-148 · Los humos que declaran marcan una categoría en cada campo", () => {
  test("clasificarTodo marca una categoría en la causa y otra en la acción de cada PI, y declararSiHaceFalta declara", async ({ page }) => {
    const cuerpos: unknown[] = [];
    const { api, region } = await abrirP4(page, "vacia", 1100);
    page.on("request", (r) => r.method() === "PUT" && cuerpos.push(r.postDataJSON()));
    await clasificarTodo(region);
    const causa = region.getByRole("group", { name: "Categorías de la causa de 6.1" });
    const accion = region.getByRole("group", { name: "Categorías de la acción de 6.1" });
    await expect(causa.getByRole("checkbox", { name: "Alumnos" })).toBeChecked();
    await expect(causa.getByRole("checkbox", { checked: true })).toHaveCount(1);
    await expect(accion.getByRole("checkbox", { name: "Metodología" })).toBeChecked();
    await expect(accion.getByRole("checkbox", { checked: true })).toHaveCount(1);
    await declararSiHaceFalta(page);
    await expect(region.getByText(/^Declarado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeVisible();
    expect(cuerpos.length, "guardados antes de declarar").toBeGreaterThan(0);
    expect(cuerpos.at(-1)).toMatchObject({ indicadores: [{ pi: "6.1", categorias_causa: ["ALUMNOS"], categorias_accion: ["METODOLOGIA"] }] });
    expect(api.sinRespuesta).toEqual([]);
  });

  test("con un Back anterior a la 017 clasificarTodo no hace nada y el PUT no trae categorías", async ({ page }) => {
    const cuerpos: unknown[] = [];
    const { api, region } = await abrirP4(page, "anterior", 1100);
    page.on("request", (r) => r.method() === "PUT" && cuerpos.push(r.postDataJSON()));
    await clasificarTodo(region);
    await expect(region.getByRole("checkbox")).toHaveCount(0);
    await declararSiHaceFalta(page);
    expect(cuerpos.length, "guardados antes de declarar").toBeGreaterThan(0);
    expect(JSON.stringify(cuerpos)).not.toContain("categorias");
    expect(api.sinRespuesta).toEqual([]);
  });
});

/** Altos medidos de P4 con seis PI, el tope del R-17, antes y después de pasar la ayuda a un disclosure por grupo. */
test.describe("US-148 · La ayuda en un disclosure mantiene corto a P4 con seis PI", () => {
  // Antes, con la ayuda visible junto a cada casilla, la región medía 7536 px a 1100 px y 12 584 px a 375 px. Después mide 4472 px y 5708 px.
  const TOPE = { 1100: 4800, 375: 6200 } as const;
  for (const ancho of ANCHOS) {
    test(`A ${ancho} px la región con seis PI no supera ${TOPE[ancho]} px, con la ayuda cerrada`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await simularApi(page, "docente701", { clasificacion: "vacia" });
      const pis = ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];
      await page.route("**/api/cargas/31/indicadores", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(indicadoresConPi(pis, 31)) }));
      await page.route("**/api/cargas/31/mejora", (r) =>
        r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...mejoraVaciaConCatalogo, tope_por_campo: 561 }) }),
      );
      await page.goto("/");
      await page.getByRole("listitem").filter({ hasText: SECCION_701 }).getByRole("button", { name: "Ver resultado" }).click();
      const region = page.getByRole("region", { name: "Análisis por indicador" });
      await expect(region.locator("[data-pi]")).toHaveCount(6);
      await expect(region.locator("details")).toHaveCount(12);
      const alto = await region.evaluate((e) => Math.round(e.getBoundingClientRect().height));
      const pagina = await page.evaluate(() => document.documentElement.scrollHeight);
      console.log(`ALTO ${ancho}: región ${alto} px, página ${pagina} px`);
      expect(alto, "alto de la región").toBeLessThan(TOPE[ancho]);
      await sinDesplazamientoLateral(page);
      await capturar(region, `p4_despues_${ancho}_seis_pi_cerrada.png`);
    });
  }
});
