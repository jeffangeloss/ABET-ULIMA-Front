import { expect, test, type Page } from "@playwright/test";
import { simularApi, type Cuenta } from "./api_simulada";
import type { RespuestaTablero } from "../src/servicios/tablero";
import { conExtras, fila, PROFESOR_UNO, seccion, tableroQuimica } from "../tests/respuestas_tablero";

// Spec 011, AD-243 (hallazgos 14, 15 y 30 de la revisión). Los segmentadores de P8, P9 y P10 caben en su caja a 1280 y 1440 px, sin recortar
// un mosaico, los mosaicos del PI de P8 no quedan en pocos píxeles, y la franja y el botón del R-18 no empujan el lienzo.
// Cambio del 2026-12-18 (spec 026, T822). La caja ya no es la del lienzo fijo de 16:9 sino la del riel de mosaicos (`Riel.tsx`), que bajo 768 px del
// contenedor se pliega detrás del botón «Filtros (N)»: las pruebas lo abren antes de medir, esperan el lienzo y no el título (que ahora sigue las filas
// filtradas, AD-453) y el título del primer bloque habla del riel. La API es la simulada de e2e/api_simulada.ts, con la ruta 28 sustituida por una
// respuesta inventada de una sola opción por segmentador, que es la del tablero original. Corre con
//   PUERTO_VISUAL=5198 npx playwright test e2e/tablero_segmentadores.spec.ts --project=otros

const ANCHOS_DEL_LIENZO_FIJO = [1280, 1440] as const;
/** Los anchos de la barra: el de 1100 px es el viewport por omisión, el de 640 px es 1280 px con la lupa al 200 % y el de 375 px es un teléfono. */
const ANCHOS_DE_LA_BARRA = [375, 640, 800, 1100, ...ANCHOS_DEL_LIENZO_FIJO] as const;
const ALTO = 900;

test.describe.configure({ mode: "parallel" });
test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

/** Una sola sección de 5643 en 2026-1 con el PI 6.1: un periodo, un curso, un PI, un profesor y una sección. */
const unaOpcion: RespuestaTablero = {
  ...tableroQuimica,
  secciones: [tableroQuimica.secciones[5]],
  filas: [{ ...tableroQuimica.filas[5], seccion: 0 }],
};

/** La sección 701 de 5643 con diez PI, del 6.1 al 6.10. */
const diezPi: RespuestaTablero = {
  ...tableroQuimica,
  secciones: [tableroQuimica.secciones[5]],
  filas: Array.from({ length: 10 }, (_, i) => ({ ...fila(0, [0, 0, 3, 2], { pi: `6.${i + 1}` }), seccion: 0 })),
};

/** Dos cursos en 2026-1: sin elegir uno no hay entrada al R-18 («Ver el R-18 del curso»), y al elegirlo aparece junto a la franja provisional. */
const dosCursos: RespuestaTablero = (() => {
  const { seccion: _omitida, ...f } = fila(0, [0, 1, 2, 2]);
  return conExtras({ ...unaOpcion }, [{ seccion: seccion("2026-1", "99000002", "Curso Inventado B", "801", [PROFESOR_UNO]), filas: [f] }]);
})();

type Pantalla = "P8" | "P9" | "P10";

/** Abre una pantalla del tablero con la ruta 28 sustituida: la última ruta registrada es la que responde. */
async function abrir(page: Page, pantalla: Pantalla, tablero: RespuestaTablero, conCuenta?: Cuenta) {
  const cuenta: Cuenta = conCuenta ?? (pantalla === "P10" ? "director_ambiental" : "coordinacion_curso");
  const api = await simularApi(page, cuenta);
  await page.route(/\/api\/tablero/, (ruta) =>
    ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tablero) }),
  );
  await page.goto("/");
  // R26-060. El menú de la coordinación de la carrera dice «Resumen de la carrera» e «Histórico por curso», y el de la coordinación de un curso conserva los de siempre.
  const deLaCarrera = cuenta === "director_ambiental";
  const rotulo = {
    P8: deLaCarrera ? "Resumen de la carrera" : "Resumen del curso",
    P9: deLaCarrera ? "Histórico por curso" : "Histórico por profesor",
    P10: "Competencias por nivel del curso en el plan",
  }[pantalla];
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: rotulo, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('[data-componente="lienzo"]')).toBeVisible();
  await abrirElRiel(page);
  await expect(page.locator("[data-segmentador]").first()).toBeVisible();
  return api;
}

/** Bajo 768 px de contenedor el riel espera detrás de «Filtros (N)»: se abre para medir sus mosaicos. */
async function abrirElRiel(page: Page) {
  const filtros = page.getByRole("button", { name: /^Filtros \(\d+\)$/ });
  if ((await filtros.count()) > 0 && (await filtros.getAttribute("aria-expanded")) === "false") await filtros.click();
}

/** Por cada segmentador con rejilla o lista: lo que sobra de alto, el mosaico más bajo y si algún botón queda fuera de su caja. */
async function medirSegmentadores(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-segmentador]")].flatMap((grupo) => {
      const caja = grupo.querySelector<HTMLElement>(".tablero-desplazable");
      if (caja === null) return [];
      const limites = caja.getBoundingClientRect();
      const botones = [...grupo.querySelectorAll<HTMLElement>("button")];
      return [
        {
          nombre: grupo.dataset.segmentador ?? "",
          sobra: caja.scrollHeight - caja.clientHeight,
          masBajo: Math.min(...botones.map((b) => b.getBoundingClientRect().height)),
          recortados: botones.filter((b) => {
            const r = b.getBoundingClientRect();
            return r.bottom > limites.bottom + 0.5 || r.top < limites.top - 0.5;
          }).length,
        },
      ];
    }),
  );
}

test.describe("Segmentadores del riel", () => {
  for (const pantalla of ["P8", "P9", "P10"] as const) {
    for (const ancho of ANCHOS_DEL_LIENZO_FIJO) {
      test(`${pantalla} a ${ancho} px deja cada segmentador entero, sin recorte ni barra de desplazamiento`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: ALTO });
        const api = await abrir(page, pantalla, unaOpcion);
        const medidas = await medirSegmentadores(page);
        expect(medidas.length).toBeGreaterThanOrEqual(pantalla === "P8" ? 3 : 2);
        for (const m of medidas) {
          expect(m.sobra, `${m.nombre}: alto que no cabe`).toBeLessThanOrEqual(1);
          expect(m.recortados, `${m.nombre}: botones fuera de su caja`).toBe(0);
          expect(m.masBajo, `${m.nombre}: mosaico más bajo`).toBeGreaterThanOrEqual(24);
        }
        expect(api.sinRespuesta).toEqual([]);
      });
    }
  }

  for (const ancho of [375, ...ANCHOS_DEL_LIENZO_FIJO]) {
    test(`P8 a ${ancho} px muestra los diez PI en mosaicos que no recortan su texto y la caja se desplaza por dentro`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      await abrir(page, "P8", diezPi);
      const pi = await page.evaluate(() => {
        const grupo = document.querySelector<HTMLElement>('[data-segmentador="PI"]')!;
        const botones = [...grupo.querySelectorAll<HTMLElement>("button")];
        return {
          cantidad: botones.length,
          masAngosto: Math.min(...botones.map((b) => b.getBoundingClientRect().width)),
          recortados: botones.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent),
        };
      });
      expect(pi.cantidad).toBe(10);
      expect(pi.masAngosto).toBeGreaterThanOrEqual(40);
      expect(pi.recortados).toEqual([]);
      const documento = await page.evaluate(() => ({ ancho: document.documentElement.scrollWidth, ventana: document.documentElement.clientWidth }));
      expect(documento.ancho).toBeLessThanOrEqual(documento.ventana);
    });
  }
});

test.describe("La barra sobre el lienzo", () => {
  for (const ancho of ANCHOS_DE_LA_BARRA) {
    test(`P8 a ${ancho} px no mueve el lienzo cuando aparecen la entrada al R-18 y la franja`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: ALTO });
      // Cambio del 2026-12-18 (spec 026, T822). El mosaico CURSO es de la coordinación de la carrera: la del curso ya tiene su curso y no lo elige.
      await abrir(page, "P8", dosCursos, "director_ambiental");
      // La coordinación de la carrera abre en su periodo más reciente (2026-2) y las filas inventadas son de 2026-1.
      await page.getByRole("banner").getByRole("combobox", { name: /^Periodo/ }).selectOption("2026-1");
      await expect(page.getByText(/^Cifras provisionales\./)).toBeVisible();
      await abrirElRiel(page);
      const lienzo = page.getByRole("group", { name: "Tablero de Resumen Curso" });
      // Cambio del 2026-12-18 (spec 026, T822). Se mide el lienzo contra el pie del título y no contra el documento: el título de P8 sigue las filas
      // filtradas (AD-453, el título «Resumen de la carrera» pasa a «Resumen del curso» al elegir un curso) y a 375 px el largo pasa de dos líneas a una,
      // lo que sube todo el contenido 36 px sin que la barra reservada haya fallado. Lo que importa aquí es que la franja y la entrada al R-18 no
      // empujen el lienzo.
      const arriba = () => lienzo.evaluate((el) => el.getBoundingClientRect().top - document.querySelector("main h1")!.getBoundingClientRect().bottom);
      const antes = await arriba();
      await expect(page.getByRole("button", { name: /Ver el R-18 del curso/ })).toHaveCount(0);
      await expect(page.getByText(/^Cifras provisionales\./)).toBeVisible();
      await page.getByRole("button", { name: "Curso Inventado B" }).click();
      await expect(page.getByRole("button", { name: /Ver el R-18 del curso/ })).toBeVisible();
      expect(await arriba()).toBe(antes);
      await page.getByRole("button", { name: "Curso Inventado B" }).click();
      await expect(page.getByRole("button", { name: /Ver el R-18 del curso/ })).toHaveCount(0);
      expect(await arriba()).toBe(antes);
    });
  }

  for (const pantalla of ["P9", "P10"] as const) {
    for (const ancho of ANCHOS_DE_LA_BARRA) {
      test(`${pantalla} a ${ancho} px deja el lienzo en su lugar con la franja puesta o quitada`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: ALTO });
        await abrir(page, pantalla, unaOpcion);
        const lienzo = page.getByRole("group", { name: /^Tablero de / });
        const franja = page.getByText(/^Cifras provisionales\./);
        await expect(franja).toBeVisible();
        const arriba = () => lienzo.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
        const conFranja = await arriba();
        await franja.evaluate((f) => f.remove());
        expect(await arriba()).toBe(conFranja);
      });
    }
  }
});
