import { expect, test, type Locator, type Page } from "@playwright/test";
import { simularApi, type Cuenta } from "./api_simulada";

// Spec 019, T142 (US-190, US-192, US-195 y US-196). Humo de la precarga en el navegador, con la API simulada de
// e2e/api_simulada.ts y datos inventados, así que basta el Front de Vite que levanta playwright.config.ts. Las rutas
// retenidas esperan hasta que la prueba las suelta, así que «salieron antes de que volviera cualquiera» se comprueba sin
// relojes. Las capturas van a la carpeta de resultados de Playwright (test-results o DIR_RESULTADOS), fuera de git.

const ANCHOS = [375, 1100] as const;
// Arreglo del 2026-12-10 (hallazgo O2 de la spec 020). Entre 391 y 639 px la tarjeta del profesor deja de partir el título, el
// paso 1, el paso 2 y lo que falta en anchos distintos, así que P2 se mide también en esa franja, y de píxel en píxel de 360 a
// 640 px en su propio caso.
const ANCHOS_P2 = [375, 400, 480, 560, 639, 1100] as const;
const FRANJA_P2 = { desde: 360, hasta: 640 } as const;
const ALTO = 812;
const SESION = "GET /api/sesion";
const PERIODOS = "GET /api/periodos";
const SECCIONES = "GET /api/secciones";
const CARGAS = "GET /api/cargas";
const CUATRO = [SESION, PERIODOS, SECCIONES, CARGAS];

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

/**
 * Un observador de mutaciones, instalado antes de que cargue la página, que anota si algún dibujo mostró la Espera o el
 * Esqueleto mientras el fragmento era el de P2. Se lee con `vistos(page)`.
 */
async function vigilarEsperas(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __vistos: { espera: number; esqueleto: number } };
    w.__vistos = { espera: 0, esqueleto: 0 };
    const mirar = () => {
      if (!location.hash.startsWith("#/secciones")) return;
      if (document.querySelector('[data-componente="espera"]')) w.__vistos.espera++;
      if (document.querySelector('[data-componente="esqueleto"]')) w.__vistos.esqueleto++;
    };
    new MutationObserver(mirar).observe(document, { childList: true, subtree: true, attributes: true });
  });
}

async function vistos(page: Page) {
  return page.evaluate(() => (window as unknown as { __vistos: { espera: number; esqueleto: number } }).__vistos);
}

async function reiniciarVistos(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __vistos: { espera: number; esqueleto: number } }).__vistos = { espera: 0, esqueleto: 0 };
  });
}

/** Las rutas pedidas, sin la consulta y sin repetidas. */
function claves(pedidas: string[]) {
  return [...new Set(pedidas.map((p) => p.split("?")[0]))];
}

async function sinDesplazamientoLateral(page: Page) {
  const m = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    cuerpo: document.body.scrollWidth,
    ventana: document.documentElement.clientWidth,
  }));
  expect(m.documento, "ancho del documento").toBeLessThanOrEqual(m.ventana);
  expect(m.cuerpo, "ancho del cuerpo").toBeLessThanOrEqual(m.ventana);
}

test.describe("US-190 · Al recargar #/secciones, la ruta 2, la 18, la 4 y la 8 salen a la vez", () => {
  test("Las cuatro rutas salen antes de que vuelva cualquiera y P2 no muestra la Espera", async ({ page }) => {
    await vigilarEsperas(page);
    const api = await simularApi(page, "docente701", { retener: CUATRO });
    await page.goto("/#/secciones");
    // Con las cuatro retenidas, ninguna volvió todavía. Si el Front esperara la ruta 2 para pedir la 4, nunca saldría.
    await expect.poll(() => claves(api.pedidas).sort()).toEqual([...CUATRO].sort());
    expect(api.respondidas, "ninguna ruta respondió antes de que salieran las cuatro").toEqual([]);
    // La 4 y la 8 salen una sola vez aunque StrictMode repita el efecto, porque el segundo se une a la lectura en curso. La
    // ruta 2 sale dos veces en el Vite de desarrollo desde antes de la spec 019 (el efecto de la sesión no se une), así que
    // aquí se mira el conjunto de las cuatro y no su cuenta.
    for (const clave of [SECCIONES, CARGAS]) expect(api.pedidas.filter((p) => p.split("?")[0] === clave), clave).toHaveLength(1);
    // La ruta 8 de P2 sale sin seccion_id.
    expect(api.pedidas.find((p) => p.startsWith(CARGAS))).not.toContain("seccion_id");
    // Mientras responden la ruta 2 y la 18, main solo tiene su «Cargando» en sr-only (ADR-004, enmienda del 2026-12-07),
    // sin Espera ni esqueleto a la vista.
    await expect(page.locator("main")).toHaveAttribute("aria-busy", "true");
    await expect(page.locator("main").getByText("Cargando", { exact: true })).toHaveClass(/sr-only/);
    await expect(page.locator('main [data-componente="espera"], main [data-componente="esqueleto"]')).toHaveCount(0);

    api.soltar();
    await expect(page.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /701/ })).toBeVisible();
    expect((await vistos(page)).espera, "dibujos con la Espera en P2").toBe(0);
    // No sale ninguna ruta más de P2 al soltarlas: la pantalla usa lo que dejó la precarga.
    for (const clave of [SECCIONES, CARGAS]) expect(api.pedidas.filter((p) => p.split("?")[0] === clave), clave).toHaveLength(1);
    expect(api.sinRespuesta).toEqual([]);
  });
});

test.describe("US-192 · Volver a P2 desde Cargas la dibuja al instante", () => {
  test("Volver a P2 desde Cargas no muestra el esqueleto y la actualiza en silencio", async ({ page }) => {
    await vigilarEsperas(page);
    const api = await simularApi(page, "docente701");
    await page.goto("/#/secciones");
    await expect(page.getByRole("heading", { level: 2, name: /701/ })).toBeVisible();

    await page.getByRole("button", { name: "Cargas", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Cargas" })).toBeVisible();
    const antes = api.pedidas.filter((p) => p.startsWith(SECCIONES)).length;
    await reiniciarVistos(page);

    await page.getByRole("button", { name: "Mis secciones", exact: true }).click();
    await expect(page.getByRole("heading", { level: 2, name: /701/ })).toBeVisible();
    const v = await vistos(page);
    expect(v.esqueleto, "dibujos con el esqueleto al volver a P2").toBe(0);
    expect(v.espera, "dibujos con la Espera al volver a P2").toBe(0);
    // La memoria ya fue consumida, así que P2 la dibuja y vuelve a pedir la ruta 4 en silencio.
    await expect.poll(() => api.pedidas.filter((p) => p.startsWith(SECCIONES)).length).toBe(antes + 1);
    expect(api.sinRespuesta).toEqual([]);
  });
});

test.describe("US-195 · P2 espera con un esqueleto de sus tarjetas", () => {
  for (const ancho of ANCHOS_P2) {
    test(`El esqueleto de P2 reserva el alto de la tarjeta y no desborda (${ancho} px)`, async ({ page }, info) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      await vigilarEsperas(page);
      const api = await simularApi(page, "docente701", { retener: [SECCIONES, CARGAS] });
      await page.goto("/#/secciones");

      const esqueleto = page.locator('[data-componente="esqueleto"][data-forma="p2-profesor"]');
      await expect(esqueleto).toBeVisible();
      await expect(esqueleto).toHaveAttribute("role", "status");
      // Enmienda del 2026-12-10 (revisión de la spec 019, AD-269 enmendado). aria-busy va en el contenedor de las cajas y no en la
      // región que anuncia la espera.
      await expect(esqueleto).not.toHaveAttribute("aria-busy", /.*/);
      await expect(esqueleto.locator('[aria-hidden="true"]').first()).toHaveAttribute("aria-busy", "true");
      // El texto de espera solo existe para el lector de pantalla.
      await expect(page.getByText("Cargando secciones")).toHaveClass(/sr-only/);
      expect((await vistos(page)).espera, "la Espera no aparece en P2").toBe(0);
      await sinDesplazamientoLateral(page);
      await page.screenshot({ path: info.outputPath(`esqueleto_p2_${ancho}.png`), fullPage: true });

      const altoDelEsqueleto = await esqueleto.locator("[data-caja]").first().boundingBox();
      expect(altoDelEsqueleto, "tarjeta del esqueleto").not.toBeNull();

      api.soltar();
      const tarjeta = page.getByRole("heading", { level: 2, name: /701/ }).locator("xpath=ancestor::*[contains(@class,'rounded-tarjeta')][1]");
      await expect(tarjeta).toBeVisible();
      await expect(esqueleto).toHaveCount(0);
      await sinDesplazamientoLateral(page);
      const altoReal = await tarjeta.boundingBox();
      // El esqueleto copia la tarjeta del profesor, con las líneas que la tarjeta real parte por debajo de 640 px, así que al
      // llegar los datos el alto no cambia más que el redondeo de la fuente.
      const diferencia = Math.abs((altoReal?.height ?? 0) - (altoDelEsqueleto?.height ?? 0));
      info.annotations.push({ type: "alto", description: `esqueleto ${altoDelEsqueleto?.height} px, tarjeta ${altoReal?.height} px` });
      expect(diferencia, "diferencia de alto entre la tarjeta del esqueleto y la real").toBeLessThanOrEqual(2);
      await page.screenshot({ path: info.outputPath(`p2_con_datos_${ancho}.png`), fullPage: true });
      expect(api.sinRespuesta).toEqual([]);
    });
  }

  // Arreglo del 2026-12-10 (hallazgo O2 de la spec 020). Antes el esqueleto partía todas sus líneas juntas en 640 px y la tarjeta
  // real las deja de partir en anchos distintos, así que entre 393 y 639 px el esqueleto quedaba de 24 a 116 px más alto. Este
  // caso mide el esqueleto en cada ancho de la franja, suelta las rutas y mide la tarjeta real en los mismos anchos.
  test(`El esqueleto de P2 reserva el alto de la tarjeta en cada ancho de ${FRANJA_P2.desde} a ${FRANJA_P2.hasta} px`, async ({ page }, info) => {
    const anchos = Array.from({ length: FRANJA_P2.hasta - FRANJA_P2.desde + 1 }, (_, i) => FRANJA_P2.desde + i);
    const desbordes: string[] = [];
    const desborda = async (momento: string, ancho: number) => {
      const m = await page.evaluate(() => ({ documento: document.documentElement.scrollWidth, ventana: document.documentElement.clientWidth }));
      if (m.documento > m.ventana) desbordes.push(`${momento} a ${ancho} px: ${m.documento} de ${m.ventana} px`);
    };
    await page.setViewportSize({ width: anchos[0], height: ALTO });
    const api = await simularApi(page, "docente701", { retener: [SECCIONES, CARGAS] });
    await page.goto("/#/secciones");
    const esqueleto = page.locator('[data-componente="esqueleto"][data-forma="p2-profesor"]');
    await expect(esqueleto).toBeVisible();
    const delEsqueleto = new Map<number, number>();
    for (const ancho of anchos) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      delEsqueleto.set(ancho, (await cajaDe(esqueleto.locator("[data-caja]").first(), `tarjeta del esqueleto a ${ancho} px`)).height);
      await desborda("esqueleto", ancho);
    }

    api.soltar();
    const tarjeta = page.getByRole("heading", { level: 2, name: /701/ }).locator("xpath=ancestor::*[contains(@class,'rounded-tarjeta')][1]");
    await expect(tarjeta).toBeVisible();
    await expect(esqueleto).toHaveCount(0);
    const diferencias: string[] = [];
    for (const ancho of anchos) {
      await page.setViewportSize({ width: ancho, height: ALTO });
      const real = (await cajaDe(tarjeta, `tarjeta real a ${ancho} px`)).height;
      await desborda("tarjeta", ancho);
      if (Math.abs(real - delEsqueleto.get(ancho)!) > 2) diferencias.push(`${ancho} px: esqueleto ${delEsqueleto.get(ancho)}, tarjeta ${real}`);
    }
    info.annotations.push({ type: "anchos con diferencia", description: diferencias.length ? diferencias.join("; ") : "ninguno" });
    expect(diferencias, "anchos donde el esqueleto y la tarjeta difieren en más de 2 px").toEqual([]);
    expect(desbordes, "anchos con desplazamiento lateral").toEqual([]);
    expect(api.sinRespuesta).toEqual([]);
  });
});

/** La caja de un elemento en la página, que debe existir. */
async function cajaDe(locator: Locator, nombre: string) {
  const caja = await locator.boundingBox();
  expect(caja, nombre).not.toBeNull();
  return caja!;
}

interface FormaMedida {
  pantalla: string;
  forma: string;
  cuenta: Cuenta;
  fragmento: string;
  retener: string[];
  /**
   * Cada pieza del esqueleto, con la pieza real que debe ocupar su mismo lugar y su mismo alto. En P7 la tarjeta del curso se
   * compara solo por su posición y la primera fila solo por su alto, porque el bloque del R-17 y el número de filas dependen de los
   * datos.
   */
  piezas: { nombre: string; esqueleto: (e: Locator) => Locator; real: (page: Page) => Locator; soloPosicion?: boolean; soloAlto?: boolean }[];
}

// Enmienda del 2026-12-10 (revisión de la spec 019). P5, P6 y P7 se miden como P2: cada tarjeta del esqueleto debe empezar a la
// misma altura de la página y medir lo mismo que la tarjeta real que la reemplaza, con la misma tolerancia de 2 px, a 375 y a
// 1100 px. La posición vertical atrapa también las líneas que van fuera de una tarjeta, como el periodo de P6. En P7 se miden el
// resumen, la posición de la tarjeta del curso, su encabezado con los dos botones y el alto de la primera fila.
const FORMAS: FormaMedida[] = [
  {
    pantalla: "P5",
    forma: "p5",
    cuenta: "docente701",
    fragmento: "/#/cargas",
    retener: [SECCIONES, CARGAS],
    piezas: [
      {
        nombre: "primera carga",
        esqueleto: (e) => e.locator('[data-reserva="carga"]').nth(0),
        real: (page) => page.getByRole("region", { name: /701/ }).getByRole("listitem").nth(0),
      },
      {
        nombre: "segunda carga",
        esqueleto: (e) => e.locator('[data-reserva="carga"]').nth(1),
        real: (page) => page.getByRole("region", { name: /701/ }).getByRole("listitem").nth(1),
      },
    ],
  },
  {
    pantalla: "P6",
    forma: "p6",
    cuenta: "docente701",
    fragmento: "/#/logros",
    retener: ["GET /api/resultados"],
    piezas: [
      {
        nombre: "tarjeta de la sección",
        esqueleto: (e) => e.locator('[data-caja][data-reserva="seccion"]'),
        real: (page) => page.getByRole("region", { name: "Secciones" }).getByRole("listitem").first(),
      },
      {
        nombre: "tarjeta del primer PI del SO",
        esqueleto: (e) => e.locator('[data-caja][data-reserva="so"]'),
        real: (page) => page.getByRole("region", { name: /^SO / }).first().getByRole("listitem").first(),
      },
    ],
  },
  {
    pantalla: "P7",
    forma: "p7",
    cuenta: "coordinacion_curso",
    fragmento: "/#/avance",
    retener: ["GET /api/avance"],
    piezas: [
      {
        nombre: "tarjeta del resumen",
        esqueleto: (e) => e.locator('[data-caja][data-reserva="resumen"]'),
        real: (page) => page.getByRole("status").filter({ hasText: /secciones con carga publicada/ }).locator("xpath=.."),
      },
      {
        nombre: "tarjeta del curso",
        esqueleto: (e) => e.locator('[data-caja][data-reserva="curso"]'),
        real: (page) => page.getByRole("region", { name: /^5643 / }),
        soloPosicion: true,
      },
      {
        nombre: "encabezado del curso",
        esqueleto: (e) => e.locator('[data-reserva="encabezado"]'),
        real: (page) => page.getByRole("region", { name: /^5643 / }).locator("> div").first(),
      },
      {
        nombre: "primera fila del curso",
        esqueleto: (e) => e.locator('[data-reserva="curso"] [data-reserva="seccion"]').first(),
        real: (page) => page.getByRole("region", { name: /^5643 / }).getByRole("listitem").first(),
        soloAlto: true,
      },
    ],
  },
];

test.describe("US-196 · P5, P6 y P7 esperan con su propio esqueleto", () => {
  for (const f of FORMAS) {
    for (const ancho of ANCHOS) {
      test(`El esqueleto de ${f.pantalla} reserva el lugar y el alto de sus tarjetas y no desborda (${ancho} px)`, async ({ page }, info) => {
        await page.setViewportSize({ width: ancho, height: ALTO });
        const api = await simularApi(page, f.cuenta, { retener: f.retener });
        await page.goto(f.fragmento);
        const esqueleto = page.locator(`[data-componente="esqueleto"][data-forma="${f.forma}"]`);
        await expect(esqueleto).toBeVisible();
        await sinDesplazamientoLateral(page);
        await page.screenshot({ path: info.outputPath(`esqueleto_${f.forma}_${ancho}.png`), fullPage: true });
        const medidasDelEsqueleto = [];
        for (const pieza of f.piezas) medidasDelEsqueleto.push(await cajaDe(pieza.esqueleto(esqueleto), `${pieza.nombre} del esqueleto`));

        api.soltar();
        await expect(esqueleto).toHaveCount(0);
        await sinDesplazamientoLateral(page);
        for (const [i, pieza] of f.piezas.entries()) {
          const real = await cajaDe(pieza.real(page), `${pieza.nombre} real`);
          const delEsqueleto = medidasDelEsqueleto[i];
          info.annotations.push({
            type: pieza.nombre,
            description: `esqueleto y=${delEsqueleto.y} alto=${delEsqueleto.height}, real y=${real.y} alto=${real.height}`,
          });
          if (!pieza.soloAlto) expect.soft(Math.abs(real.y - delEsqueleto.y), `diferencia de posición: ${pieza.nombre}`).toBeLessThanOrEqual(2);
          if (!pieza.soloPosicion) expect.soft(Math.abs(real.height - delEsqueleto.height), `diferencia de alto: ${pieza.nombre}`).toBeLessThanOrEqual(2);
        }
        await page.screenshot({ path: info.outputPath(`${f.forma}_con_datos_${ancho}.png`), fullPage: true });
        expect(api.sinRespuesta).toEqual([]);
      });
    }
  }
});

// Enmienda del 2026-12-10 (revisión de la spec 019). Con forced-colors el navegador pinta los fondos con el color del lienzo, así
// que una caja sin su color del sistema desaparecería sobre la tarjeta y la espera se vería como marcos vacíos.
test.describe("US-195 · Con colores forzados el esqueleto se ve", () => {
  test("Con colores forzados las cajas del esqueleto se distinguen de su tarjeta (375 px)", async ({ page }, info) => {
    await page.setViewportSize({ width: 375, height: ALTO });
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    const api = await simularApi(page, "docente701", { retener: [SECCIONES, CARGAS] });
    await page.goto("/#/secciones");
    const esqueleto = page.locator('[data-componente="esqueleto"][data-forma="p2-profesor"]');
    await expect(esqueleto).toBeVisible();
    const colores = await esqueleto.locator("[data-caja]").first().evaluate((tarjeta) => {
      const caja = tarjeta.querySelector(".motion-safe\\:animate-pulse");
      return { tarjeta: getComputedStyle(tarjeta).backgroundColor, caja: caja ? getComputedStyle(caja).backgroundColor : null };
    });
    await page.screenshot({ path: info.outputPath("esqueleto_p2_colores_forzados_375.png"), fullPage: true });
    expect(colores.caja, "fondo de la caja").not.toBeNull();
    expect(colores.caja, "la caja se distingue de la tarjeta").not.toBe(colores.tarjeta);
    api.soltar();
    await expect(page.getByRole("heading", { level: 2, name: /701/ })).toBeVisible();
    expect(api.sinRespuesta).toEqual([]);
  });
});
