import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  ROTULO_COMPETENCIAS_EN_EL_PLAN,
  rotuloDeAvance,
  rotuloDeHistorico,
  rotuloDeLogros,
  rotuloDeResumen,
  rotuloDeSecciones,
  tituloDeLogros,
} from "../src/servicios/rotulos";
import { usuarioDirector } from "../tests/respuestas_r18";
import { simularApi, type Cuenta } from "./api_simulada";

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

// Spec 021, T257 (FR-119 y US-246). La columna de lectura de P1 a P7 y P11 va centrada en el marco, P8 a P10 siguen con
// todo el ancho y la cabecera, el menú y el contenedor miden lo mismo en las siete pantallas.

const ANCHOS_DE_LA_COLUMNA = [
  { ancho: 1100, margen: 146 },
  { ancho: 1920, margen: 556 },
] as const;

/** Las pantallas de lista del menú de la coordinación, con el título que las identifica. */
const LISTAS = [
  { boton: rotuloDeAvance(usuarioDirector), titulo: rotuloDeAvance(usuarioDirector) },
  { boton: rotuloDeSecciones(usuarioDirector), titulo: rotuloDeSecciones(usuarioDirector) },
  { boton: "Cargas", titulo: "Cargas" },
  { boton: rotuloDeLogros(usuarioDirector), titulo: tituloDeLogros(usuarioDirector) },
];

/** Los tableros, que no cambian de ancho. */
// R26-060. El director es la coordinación de la carrera: su menú dice «Resumen de la carrera» e «Histórico por curso».
const TABLEROS = [rotuloDeResumen(usuarioDirector), rotuloDeHistorico(usuarioDirector), ROTULO_COMPETENCIAS_EN_EL_PLAN].map((nombre) => ({ boton: nombre, titulo: nombre }));

async function cajaDe(elemento: Locator) {
  const caja = await elemento.boundingBox();
  if (!caja) throw new Error(`No se puede medir ${elemento}.`);
  return caja;
}

/** La caja de contenido del marco: el contenedor de la cabecera sin su px-pagina de 16 px por lado. */
async function contenidoDelMarco(page: Page) {
  const cabecera = await cajaDe(page.locator("header > div"));
  return { izquierda: cabecera.x + 16, ancho: cabecera.width - 32 };
}

async function abrir(page: Page, cuenta: Cuenta) {
  const api = await simularApi(page, cuenta);
  await page.goto("/");
  return api;
}

/** Abre cada pantalla con su botón del menú y devuelve la caja del main, la del título y la de la cabecera. */
async function recorrer(page: Page, pantallas: { boton: string; titulo: string }[]) {
  const menu = page.locator('nav[aria-label="Menú principal"]');
  const principal = page.getByRole("main");
  const medidas = [];
  for (const pantalla of pantallas) {
    await menu.getByRole("button", { name: pantalla.boton, exact: true }).click();
    const titulo = principal.getByRole("heading", { level: 1, name: pantalla.titulo, exact: true });
    await expect(titulo).toBeVisible();
    await expect(principal.locator('[data-componente="esqueleto"]')).toHaveCount(0);
    medidas.push({
      main: await cajaDe(principal),
      titulo: await cajaDe(titulo),
      cabecera: await cajaDe(page.locator("header > div")),
      menu: await cajaDe(menu),
    });
  }
  return medidas;
}

function sinMoverse(medidas: number[], borde: string) {
  for (const medida of medidas) expect(Math.abs(medida - medidas[0]), borde).toBeLessThanOrEqual(1);
}

for (const { width, height } of [
  { width: 375, height: 812 },
  { width: 1100, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`Los paneles conservan la alineación y no desbordan la página a ${width}×${height} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const api = await abrir(page, "director_ambiental");
    const medidas = await recorrer(page, [...LISTAS, ...TABLEROS]);

    sinMoverse(medidas.map((m) => m.cabecera.x), "izquierda de la cabecera");
    sinMoverse(medidas.map((m) => m.cabecera.width), "ancho de la cabecera");
    sinMoverse(medidas.map((m) => m.menu.x), "izquierda del menú");
    for (const grupo of [medidas.slice(0, LISTAS.length), medidas.slice(LISTAS.length)]) {
      sinMoverse(grupo.map((m) => m.main.x), "izquierda del contenido");
      sinMoverse(grupo.map((m) => m.titulo.x), "izquierda del título");
    }

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, "la página no se desplaza a lo ancho").toBeLessThanOrEqual(clientWidth);
    expect(api.sinRespuesta).toEqual([]);
  });
}

test("La columna de las pantallas de lista va centrada y la cabecera no se mueve", async ({ page }) => {
  for (const { ancho, margen } of ANCHOS_DE_LA_COLUMNA) {
    await test.step(`${ancho} px`, async () => {
      await page.setViewportSize({ width: ancho, height: 900 });
      const api = await abrir(page, "director_ambiental");
      const medidas = await recorrer(page, LISTAS);

      sinMoverse(medidas.map((m) => m.cabecera.x), "izquierda de la cabecera");
      sinMoverse(medidas.map((m) => m.cabecera.width), "ancho de la cabecera");
      sinMoverse(medidas.map((m) => m.menu.x), "izquierda del menú");
      sinMoverse(medidas.map((m) => m.titulo.x), "izquierda del título");

      const contenido = await contenidoDelMarco(page);
      for (const { main } of medidas) {
        expect(Math.abs(main.x - contenido.izquierda - margen), "margen izquierdo").toBeLessThanOrEqual(1);
        expect(Math.abs(contenido.izquierda + contenido.ancho - (main.x + main.width) - margen), "margen derecho").toBeLessThanOrEqual(1);
      }
      expect(api.sinRespuesta).toEqual([]);
    });
  }
});

test("Los tableros siguen con todo el ancho", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const api = await abrir(page, "director_ambiental");
  const medidas = await recorrer(page, TABLEROS);

  const contenido = await contenidoDelMarco(page);
  for (const { main } of medidas) expect(Math.abs(main.width - contenido.ancho)).toBeLessThanOrEqual(1);
  sinMoverse(medidas.map((m) => m.titulo.x), "izquierda del título");
  expect(api.sinRespuesta).toEqual([]);
});

test("P4 queda en la misma columna que Cargas", async ({ page }) => {
  for (const { ancho } of ANCHOS_DE_LA_COLUMNA) {
    await test.step(`${ancho} px`, async () => {
      await page.setViewportSize({ width: ancho, height: 900 });
      const api = await abrir(page, "director_ambiental");
      const menu = page.locator('nav[aria-label="Menú principal"]');
      await menu.getByRole("button", { name: "Cargas", exact: true }).click();
      const principal = page.getByRole("main");
      const tituloDeCargas = principal.getByRole("heading", { level: 1, name: "Cargas", exact: true });
      await expect(tituloDeCargas).toBeVisible();
      const cargas = { main: await cajaDe(principal), titulo: await cajaDe(tituloDeCargas) };

      await page.getByRole("button", { name: "Ver resultado", exact: true }).first().click();
      const tituloDeP4 = principal.getByRole("heading", { level: 1, name: "Resultado de la carga", exact: true });
      await expect(tituloDeP4).toBeVisible();
      const p4 = { main: await cajaDe(principal), titulo: await cajaDe(tituloDeP4) };

      expect(Math.abs(p4.main.x - cargas.main.x), "izquierda del main").toBeLessThanOrEqual(1);
      expect(Math.abs(p4.titulo.x - cargas.titulo.x), "izquierda del título").toBeLessThanOrEqual(1);
      expect(api.sinRespuesta).toEqual([]);
    });
  }
});

test("A 375 px nada cambia", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const api = await abrir(page, "director_ambiental");
  const medidas = await recorrer(page, [...LISTAS, ...TABLEROS]);

  const contenido = await contenidoDelMarco(page);
  for (const { main } of medidas) expect(Math.abs(main.width - contenido.ancho), "ancho del main").toBeLessThanOrEqual(1);
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "la página no se desplaza a lo ancho").toBeLessThanOrEqual(clientWidth);
  expect(api.sinRespuesta).toEqual([]);
});

// Spec 025, enmienda del 2026-12-18 (US-382, FR-347 y AD-477). La cabecera de cada tarjeta de curso de P7 suma «Ver el R-18 del curso» como
// tercer botón. A 375, 1100 y 1920 px los tres botones caben en la tarjeta, la fila se parte en líneas cuando no caben y la página no se
// desplaza a lo ancho.
for (const { width, height } of [
  { width: 375, height: 812 },
  { width: 1100, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`La cabecera de la tarjeta con tres botones se parte en líneas sin desplazar a lo ancho (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // La coordinación del curso de la API simulada abre P7 con el curso 5643 (avance5643); la dirección no tiene secciones en 2026-2.
    const api = await abrir(page, "coordinacion_curso");
    const menu = page.locator('nav[aria-label="Menú principal"]');
    await menu.getByRole("button", { name: /^Avance del registro/ }).click();
    const principal = page.getByRole("main");
    await expect(principal.getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
    await expect(principal.locator('[data-componente="esqueleto"]')).toHaveCount(0);
    const tarjetas = principal.getByRole("region").filter({ has: page.getByRole("heading", { level: 2 }) });
    const cuantas = await tarjetas.count();
    expect(cuantas, "tarjetas de curso en P7").toBeGreaterThan(0);
    for (let i = 0; i < cuantas; i++) {
      const tarjeta = tarjetas.nth(i);
      const caja = await cajaDe(tarjeta);
      const botones = [
        tarjeta.getByRole("button", { name: "Ver el resumen del curso", exact: true }),
        tarjeta.getByRole("button", { name: "Ver el histórico por profesor", exact: true }),
        tarjeta.getByRole("button", { name: "Ver el R-18 del curso", exact: true }),
      ];
      await expect(botones[2], `un solo «Ver el R-18 del curso» en la tarjeta ${i + 1}`).toHaveCount(1);
      for (const boton of botones) {
        const b = await cajaDe(boton);
        expect(b.x, "el botón empieza dentro de la tarjeta").toBeGreaterThanOrEqual(caja.x - 1);
        expect(b.x + b.width, "el botón termina dentro de la tarjeta").toBeLessThanOrEqual(caja.x + caja.width + 1);
      }
    }
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, "la página no se desplaza a lo ancho").toBeLessThanOrEqual(clientWidth);
    expect(api.sinRespuesta).toEqual([]);
  });
}
