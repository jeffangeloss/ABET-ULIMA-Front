import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { simularApi, type Cuenta } from "./api_simulada";
import type { RespuestaTablero } from "../src/servicios/tablero";
import { conIndicadores, fila, FISICA_999, ORGANICA_999, PROF, QUIMICA_999, seccion } from "../tests/respuestas_tablero";

// Spec 026, tercer PR. Los estados con todo en la meta que el humo no alcanza: la tarjeta de la meta no repite con otras palabras lo que ya dice el
// título de la pieza de debajo (secciones frente a profesores, secciones frente a cursos), y una línea de cuenta que ninguna pieza dice se queda.
// La API es la simulada de e2e/api_simulada.ts, con la ruta 28 sustituida por una respuesta inventada (cursos 999101 a 999103, profesores
// «Profesor Inventado …», sin nombres de estudiantes). Sin API local ni base de datos. Con CAPTURAS_JUEZ definida (la carpeta de salida) guarda las
// capturas de página completa a 1366 px. Corre con
//   PUERTO_VISUAL=5198 CAPTURAS_JUEZ=/ruta/a/la/carpeta npx playwright test e2e/tablero_todos_en_meta.spec.ts --project=otros

test.use({ baseURL: `http://localhost:${process.env.PUERTO_VISUAL ?? 5199}` });

// La cuenta del Director de la simulada (`director_ambiental`, alcance de la carrera AMB) ve datos de Ambiental, y la coordinación del curso, de
// Industrial. Cada tablero lleva la carrera de la cuenta que lo abre, para que la captura no muestre a un Director con la carrera de otro.
const CARRERA = { codigo: "IND", nombre: "Ingeniería Industrial" };
const IND = { carrera: "IND", so: 4 };
const CARRERA_AMB = { codigo: "AMB", nombre: "Ingeniería Ambiental" };
// Las competencias del Director son las del humo de la spec 026 (`api_local.sh --humo-026`, ruta 28 de coordinacion.carrera026@): G3 con el SO 3 y G4 con el
// SO 5, con el nombre del catálogo, para que el riel y la leyenda de competencias digan lo mismo que el humo y no «(En blanco)» ni un SO inventado.
const G3_INICIAL = { codigo: "G3", estadio: "INICIAL", nombre: "Comunicación efectiva", so: [3] };
const G4_INICIAL = { codigo: "G4", estadio: "INICIAL", nombre: "Trabajo colaborativo", so: [5] };
const G4_REFUERZO = { ...G4_INICIAL, estadio: "REFUERZO" };
const G4_LOGRADO = { ...G4_INICIAL, estadio: "LOGRADO" };
// El catálogo de SO y PI de ese humo, que es el que muestra la leyenda y los globos. `conIndicadores` pone descripciones inventadas, y se cambian por estas.
const SO_DEL_HUMO: Record<number, string> = {
  3: "Habilidad para comunicarse efectivamente con una variedad de audiencias.",
  5: "Habilidad para trabajar efectivamente en un equipo cuyos miembros provean liderazgo, la creación de un ambiente colaborativo e inclusivo, de modo que se establezcan metas, planifiquen tareas y tracen objetivos.",
};
const PI_DEL_HUMO: Record<string, string> = {
  "3.1": "Estructura el mensaje técnico de acuerdo con la audiencia y el propósito comunicativo",
  "5.1": "Contribuye al cumplimiento de tareas y metas del equipo",
};
/** `conIndicadores` con las descripciones del catálogo del humo en los SO y PI que el humo trae. */
function conCatalogoDelHumo(base: RespuestaTablero): RespuestaTablero {
  const r = conIndicadores(base);
  return { ...r, indicadores: r.indicadores.map((i) => ({ ...i, so_descripcion: SO_DEL_HUMO[i.so] ?? i.so_descripcion, pi_descripcion: PI_DEL_HUMO[i.pi] ?? i.pi_descripcion })) };
}
/** Niveles de 100 calificados con `n` en el nivel 3, o sea `n` % con nivel 3 o 4. */
const de100 = (n: number): [number, number, number, number] => [0, 100 - n, n, 0];

/** Tres secciones de un curso en 2026-1, el periodo que la coordinación del curso abre por omisión, cada una con su profesor, con 85, 90 y 82 de 100 en su único PI: las tres sobre la meta de 80 %. */
const tresProfesoresEnMeta: RespuestaTablero = conIndicadores({
  carrera: CARRERA,
  carreras: [CARRERA],
  secciones: [
    seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]),
    seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos]),
    seccion("2026-1", "999101", QUIMICA_999, "703", [PROF.tres]),
  ],
  filas: [85, 90, 82].map((l, i) => fila(i, de100(l), { ...IND, pi: "4.1" })),
});

/**
 * Tres cursos de una sección cada uno en 2026-2, el periodo que el Director abre por omisión, con 85, 90 y 82 de 100: los tres cursos y las tres secciones
 * sobre la meta. El 999101 mide el PI 3.1 con G3 en Inicial, y el 999102 y el 999103 el PI 5.1 con G4 en Refuerzo y en Logrado, como el humo.
 */
const tresCursosEnMeta: RespuestaTablero = conCatalogoDelHumo({
  carrera: CARRERA_AMB,
  carreras: [CARRERA_AMB],
  secciones: [
    seccion("2026-2", "999101", QUIMICA_999, "701", [PROF.uno]),
    seccion("2026-2", "999102", ORGANICA_999, "702", [PROF.dos]),
    seccion("2026-2", "999103", FISICA_999, "703", [PROF.tres]),
  ],
  filas: [
    fila(0, de100(85), { carrera: "AMB", so: 3, pi: "3.1", competencias: [G3_INICIAL] }),
    fila(1, de100(90), { carrera: "AMB", so: 5, pi: "5.1", competencias: [G4_REFUERZO] }),
    fila(2, de100(82), { carrera: "AMB", so: 5, pi: "5.1", competencias: [G4_LOGRADO] }),
  ],
});

/**
 * Cuatro combinaciones de nivel del curso en el plan y competencia en 2026-2, todas con 9 de 10 (90,0 %), en los mismos tres cursos de la P8: G3 y G4
 * en Inicial en el 999101, G4 en Refuerzo en el 999102 y G4 en Logrado en el 999103. Quedan dos de las seis posibles sin datos (G3 en Refuerzo y en Logrado).
 */
const combinacionesEnMeta: RespuestaTablero = conCatalogoDelHumo({
  carrera: CARRERA_AMB,
  carreras: [CARRERA_AMB],
  secciones: [
    seccion("2026-2", "999101", QUIMICA_999, "701", [PROF.uno]),
    seccion("2026-2", "999102", ORGANICA_999, "702", [PROF.dos]),
    seccion("2026-2", "999103", FISICA_999, "703", [PROF.tres]),
  ],
  filas: [
    fila(0, [0, 1, 9, 0], { carrera: "AMB", so: 3, pi: "3.1", competencias: [G3_INICIAL] }),
    fila(0, [0, 1, 9, 0], { carrera: "AMB", so: 5, pi: "5.1", competencias: [G4_INICIAL] }),
    fila(1, [0, 1, 9, 0], { carrera: "AMB", so: 5, pi: "5.1", competencias: [G4_REFUERZO] }),
    fila(2, [0, 1, 9, 0], { carrera: "AMB", so: 5, pi: "5.1", competencias: [G4_LOGRADO] }),
  ],
});

type Pantalla = "P8" | "P10";

async function abrir(page: Page, cuenta: Cuenta, pantalla: Pantalla, tablero: RespuestaTablero) {
  await page.setViewportSize({ width: 1366, height: 900 });
  await simularApi(page, cuenta);
  await page.route(/\/api\/tablero/, (ruta) => ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tablero) }));
  await page.goto("/");
  const deLaCarrera = cuenta === "director_ambiental";
  const rotulo = pantalla === "P10" ? "Competencias por nivel del curso en el plan" : deLaCarrera ? "Resumen de la carrera" : "Resumen del curso";
  await page.getByRole("navigation", { name: "Menú principal" }).getByRole("button", { name: rotulo, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('[data-componente="lienzo"]')).toBeVisible();
  await expect(page.locator("figure[data-visual]").first()).toBeVisible();
}

/** La captura de página completa, solo si CAPTURAS_JUEZ trae la carpeta de salida. */
async function capturar(page: Page, nombre: string) {
  const carpeta = process.env.CAPTURAS_JUEZ;
  if (!carpeta) return;
  mkdirSync(carpeta, { recursive: true });
  await page.screenshot({ path: `${carpeta}/${nombre}.png`, fullPage: true });
}

/** El texto de la tarjeta de la meta, la figura `meta` de la pantalla. */
const tarjeta = (page: Page) => page.locator('figure[data-visual="meta"]');

test.describe("el tablero con todo en la meta no repite la cuenta", () => {
  test("la coordinación del curso con tres secciones de un profesor cada una: «Los 3 profesores llegaron a la meta» y la tarjeta sin cuenta de secciones", async ({ page }) => {
    await abrir(page, "coordinacion_curso", "P8", tresProfesoresEnMeta);
    const pieza = page.locator('figure[data-visual="por-profesor-y-seccion"]');
    await expect(pieza.locator("figcaption").getByText("Los 3 profesores llegaron a la meta", { exact: true })).toBeVisible();
    await expect(tarjeta(page)).toBeVisible();
    // Lo que no debe pasar: la cuenta de secciones con otras palabras, ni ninguna otra línea de cuenta.
    await expect(tarjeta(page).getByText(/secciones llegaron a la meta\./)).toHaveCount(0);
    await expect(tarjeta(page).getByText(/llegaron? a la meta\./)).toHaveCount(0);
    await capturar(page, "curso_todos_en_meta_P8");
  });

  test("la coordinación de la carrera sin curso con tres cursos de una sección cada uno: «Los 3 cursos llegaron a la meta» y la tarjeta sin cuenta de cursos ni de secciones", async ({ page }) => {
    await abrir(page, "director_ambiental", "P8", tresCursosEnMeta);
    const pieza = page.locator('figure[data-visual="por-curso"]');
    await expect(pieza.locator("figcaption").getByText("Los 3 cursos llegaron a la meta", { exact: true })).toBeVisible();
    await expect(tarjeta(page)).toBeVisible();
    await expect(tarjeta(page).getByText(/secciones llegaron a la meta\./)).toHaveCount(0);
    await expect(tarjeta(page).getByText(/cursos llegaron a la meta\./)).toHaveCount(0);
    // Tres cursos con dos PI (el 3.1 y el 5.1): la tarjeta cuenta calificaciones y dice que cada alumno cuenta una vez por curso e indicador. Lo que no debe
    // pasar: «alumnos» como unidad.
    const denominador = tarjeta(page).locator('[data-pieza-html="tarjeta-de-la-meta"] > p').first();
    await expect(denominador).toHaveText("257 de 300 calificaciones, cada alumno cuenta una vez por curso e indicador");
    await expect(denominador).not.toHaveText(/\d alumnos$/);
    // Los mosaicos de nivel y de competencia ofrecen opciones reales y ninguno es «(En blanco)».
    const riel = page.locator('[data-componente="riel"]');
    await expect(riel.getByText("(En blanco)")).toHaveCount(0);
    for (const opcion of ["Inicial", "Refuerzo", "Logrado", "G3", "G4"]) await expect(riel.getByRole("button", { name: opcion, exact: true })).toBeVisible();
    // La leyenda de competencias dice lo mismo que la del humo: G3 con el SO 3 y G4 con el SO 5, cada uno con la descripción del catálogo, y nada inventado.
    const leyenda = page.locator('[data-componente="leyenda-competencias"]');
    await expect(leyenda).toContainText("G3 · Comunicación efectiva");
    await expect(leyenda).toContainText(`SO 3. ${SO_DEL_HUMO[3]}`);
    await expect(leyenda).toContainText("G4 · Trabajo colaborativo");
    await expect(leyenda).toContainText(`SO 5. ${SO_DEL_HUMO[5]}`);
    await expect(leyenda).not.toContainText(/Descripción inventada|SO 4|Sin Student Outcome asociado/);
    await capturar(page, "carrera_todos_en_meta_P8");
  });

  test("P10 de la carrera con todas las combinaciones con datos en la meta: «Las 4 combinaciones con datos llegaron a la meta», sin el nivel del curso en el plan", async ({ page }) => {
    await abrir(page, "director_ambiental", "P10", combinacionesEnMeta);
    const pieza = page.locator('figure[data-visual="competencias"]');
    await expect(pieza.locator("figcaption").getByText("Las 4 combinaciones con datos llegaron a la meta", { exact: true })).toBeVisible();
    // Lo que no debe pasar: la forma larga del título («combinaciones de nivel del curso en el plan y competencia llegaron») ni la forma sin «con datos»,
    // porque la pieza dibuja seis filas y dos no tienen datos; ni título o fila que diga «debajo de la meta», porque las cuatro con datos están en la meta.
    await expect(pieza.locator("figcaption")).not.toContainText(/combinaciones de nivel del curso en el plan y competencia llegaron/);
    await expect(pieza.locator("figcaption").getByText("Las 4 combinaciones llegaron a la meta", { exact: true })).toHaveCount(0);
    await expect(pieza.getByText(/debajo de la meta/i)).toHaveCount(0);
    await capturar(page, "carrera_todos_en_meta_P10");
  });
});
