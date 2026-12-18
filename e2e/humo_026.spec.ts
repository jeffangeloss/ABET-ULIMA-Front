import { expect, request as playwrightRequest, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { anchoDeLaPagina, ARCHIVO_CLAVES, capturar, clave, guardaDeLocalhost, ingresar } from "./comun";

// Spec 026, T820 (SC-165, FR-323 y AD-450). Humo del tablero por rol: recorre las cuatro vistas de la ruta 28 con las cuentas inventadas de
// `bash scripts/api_local.sh --sin-https --humo-026` del Back, a 375 y a 1366 px, con el Front de Vite en el 5173. Solo lee: no sube ni declara nada,
// así que corre sobre una API recién arrancada o sobre una usada. Las cuatro vistas son:
//   profesor           profesor.tablero026@, que dicta la 701 y la 702 de 5643 en 2026-1
//   curso de varios    coordinador.quimica@, que coordina 5643 con los profesores de la 701, la 702 y la 703
//   curso de uno       coordinacion.uno026@, que coordina 6511 en 2026-2 con un solo profesor
//   carrera            coordinacion.carrera026@, que coordina la carrera AMB
// Por vista y por ancho comprueba el título de cada pantalla y sus piezas en el orden de «Qué ve cada cuenta» (pages/tableros.md), que ninguna
// pieza prohibida aparezca, el riel de mosaicos, que «faltan N alumnos» o «faltan N calificaciones» viva solo en la pieza por PI y que la página no se desplace a lo ancho. A
// 1366 px cruza el porcentaje con nivel 3 o 4 de la tarjeta y de cada fila con la ruta 20 (AD-450, en lugar de «Promedio Nota»), prueba que el
// profesor no recibe ni ve nombres de docentes, secciones ni cursos ajenos, y que el globo de un PI sale con el foco y se cierra con Escape (SC-165).
// Con DIR_CAPTURAS guarda las capturas de página completa de cada pantalla, que el juez de T821 lee. Corre solo con HUMO_026=1 y solo contra esta
// máquina: la guarda de localhost corre al cargar el archivo. Las contraseñas salen de ABET_CLAVES_ARCHIVO. Todo es inventado.
const HUMO_026 = process.env.HUMO_026 === "1";
if (HUMO_026) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
}

const BASE = process.env.URL_FRONT ?? "http://localhost:5173";
const CELULAR = { width: 375, height: 812 };
const ESCRITORIO = { width: 1366, height: 900 };

const PROFESOR = "profesor.tablero026@example.invalid";
const CURSO_VARIOS = "coordinador.quimica@example.invalid";
const CURSO_UNO = "coordinacion.uno026@example.invalid";
const CARRERA = "coordinacion.carrera026@example.invalid";
const LLEGADA = /^(Mi siguiente paso|Secciones del curso|Avance del registro del curso|Secciones de la carrera|Avance del registro)$/;

type Pieza = "meta" | "por-seccion" | "por-pi" | "por-curso" | "competencias" | "por-profesor-y-seccion" | "so-y-pi" | "linea" | "pequenos";

interface Pantalla {
  /** El botón del menú y, salvo que `titulo` diga otro, el título de la pantalla. */
  menu: string;
  titulo: string;
  /** Los `data-visual` de las figuras, en el orden en que van. */
  piezas: Pieza[];
  /** Los segmentadores del riel, por su `data-segmentador`, en su orden. */
  mosaicos: string[];
}

interface Vista {
  nombre: string;
  correo: string;
  /** Con la que se nombran las capturas. */
  archivo: string;
  resumen: Pantalla;
  historico: Pantalla;
  competencias?: Pantalla;
}

const PERIODO = "AÑO, CICLO";

// Los textos y el orden de «Qué ve cada cuenta» de pages/tableros.md. Con un solo PI no hay pieza por indicador ni por SO (sección 5 del mismo archivo), y
// con una sola sección no hay barras por sección.
const VISTAS: Vista[] = [
  {
    nombre: "profesor",
    correo: PROFESOR,
    archivo: "profesor",
    resumen: { menu: "Resumen de mis secciones", titulo: "Resumen de mis secciones", piezas: ["meta", "por-seccion"], mosaicos: [PERIODO, "PI"] },
    historico: { menu: "Histórico de mis secciones", titulo: "Histórico de mis secciones", piezas: ["linea"], mosaicos: [PERIODO, "PI"] },
  },
  {
    nombre: "coordinación de un curso con varios profesores",
    correo: CURSO_VARIOS,
    archivo: "curso_varios_profesores",
    resumen: { menu: "Resumen del curso", titulo: "Resumen del curso", piezas: ["meta", "por-profesor-y-seccion"], mosaicos: [PERIODO, "PI", "PROFESOR", "SECCIÓN"] },
    historico: { menu: "Histórico por profesor", titulo: "Histórico por profesor", piezas: ["pequenos"], mosaicos: [PERIODO, "PI", "PROFESOR"] },
  },
  {
    nombre: "coordinación de un curso con un solo profesor",
    correo: CURSO_UNO,
    archivo: "curso_un_profesor",
    resumen: { menu: "Resumen del curso", titulo: "Resumen del curso", piezas: ["meta", "por-pi"], mosaicos: [PERIODO, "PI", "SECCIÓN"] },
    historico: { menu: "Histórico por profesor", titulo: "Histórico del curso", piezas: ["linea"], mosaicos: [PERIODO, "PI"] },
  },
  {
    nombre: "coordinación de la carrera",
    correo: CARRERA,
    archivo: "carrera",
    resumen: {
      menu: "Resumen de la carrera",
      titulo: "Resumen de la carrera",
      piezas: ["meta", "por-curso", "so-y-pi"],
      mosaicos: ["CURSO", PERIODO, "PI", "Nivel del curso en el plan", "Competencia"],
    },
    historico: { menu: "Histórico por curso", titulo: "Histórico por curso", piezas: ["pequenos"], mosaicos: ["CURSO", PERIODO, "PI"] },
    competencias: {
      menu: "Competencias por nivel del curso en el plan",
      titulo: "Competencias por nivel del curso en el plan",
      piezas: ["competencias"],
      mosaicos: [PERIODO, "Nivel del curso en el plan", "Competencia"],
    },
  },
];

// --- Lo que mide el humo en cada pantalla ---------------------------------------------------------------------------------------------

const menuPrincipal = (page: Page) => page.getByRole("navigation", { name: "Menú principal" });
const lienzo = (page: Page) => page.getByRole("group", { name: /^Tablero de / });

/** Abre una pantalla desde el menú y espera su título y su lienzo. */
async function abrir(page: Page, pantalla: Pantalla) {
  await menuPrincipal(page).getByRole("button", { name: pantalla.menu, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: pantalla.titulo, exact: true })).toBeVisible();
  await expect(lienzo(page)).toBeVisible();
  await expect(page.getByText(/^Cargando/)).toHaveCount(0);
}

/** Bajo 768 px el riel se pliega detrás de «Filtros (N)»: se abre para leer sus mosaicos. */
async function abrirElRiel(page: Page) {
  const boton = page.getByRole("button", { name: /^Filtros \(\d+\)$/ });
  if ((await boton.count()) > 0 && (await boton.getAttribute("aria-expanded")) === "false") await boton.click();
}

const piezasDe = (page: Page): Promise<string[]> => page.getByRole("main").locator("[data-visual]").evaluateAll((e) => e.map((x) => x.getAttribute("data-visual") ?? ""));
const mosaicosDe = (page: Page): Promise<string[]> => page.getByRole("main").locator("[data-segmentador]").evaluateAll((e) => e.map((x) => x.getAttribute("data-segmentador") ?? ""));

/** Las filas de la tabla oculta de una pieza, como listas de celdas. */
async function filasDe(pieza: Locator): Promise<string[][]> {
  return pieza.locator("table tbody tr").evaluateAll((filas) => filas.map((f) => [...f.querySelectorAll("th, td")].map((c) => (c.textContent ?? "").trim())));
}

/** Lo que no se hace en el tablero por rol (pages/tableros.md): las medidas, las tarjetas y los gráficos que salieron. */
const PROHIBIDO_EN_EL_TEXTO = /Promedio Nota|Profesores Aprobados|Alumnos Aprobados|Aprobados y Desaprobados|% Alumnos 3-4|Alumnos Desaprobados/i;
const FALTAN = /faltan? \d+ (alumnos?|calificaci(ón|ones))/gi;

async function sinPiezasProhibidas(page: Page, donde: string) {
  const principal = page.getByRole("main");
  const texto = await principal.innerText();
  expect(texto, `ninguna medida retirada ${donde}`).not.toMatch(PROHIBIDO_EN_EL_TEXTO);
  // Ni la tabla con fila Total, ni gráficos de torta, columnas, área o barras apiladas: solo existen las piezas del modelo.
  await expect(principal.getByRole("rowheader", { name: "Total", exact: true }), `ninguna fila Total ${donde}`).toHaveCount(0);
  await expect(principal.getByRole("cell", { name: "Total", exact: true }), `ninguna celda Total ${donde}`).toHaveCount(0);
  await expect(principal.locator('[data-visual="torta"], [data-visual="columnas"], [data-visual="area"], [data-visual="apiladas"]'), `ni torta ni columnas ${donde}`).toHaveCount(0);
  await expect(principal.locator("svg path[data-torta], svg [data-sector]"), `ningún sector de torta ${donde}`).toHaveCount(0);
  // «faltan N alumnos» y «faltan N calificaciones» viven solo en las filas de la pieza por PI.
  const enTodo = texto.match(FALTAN)?.length ?? 0;
  const porPi = principal.locator('[data-visual="por-pi"]');
  const enPorPi = (await porPi.count()) === 0 ? 0 : ((await porPi.innerText()).match(FALTAN)?.length ?? 0);
  expect(enTodo, `«faltan N alumnos» solo en la pieza por PI ${donde}`).toBe(enPorPi);
}

/** Fuera de la carrera no hay SO ni competencias, y la leyenda «Competencias y Student Outcomes» no sale. */
async function sinCompetenciasFueraDeLaCarrera(page: Page, donde: string) {
  const principal = page.getByRole("main");
  await expect(principal.locator('[data-segmentador="SO"], [data-segmentador="Competencia"], [data-segmentador="Nivel del curso en el plan"]'), `ni SO ni competencia ${donde}`).toHaveCount(0);
  await expect(principal.getByText("Competencias y Student Outcomes"), `sin leyenda de competencias ${donde}`).toHaveCount(0);
  await expect(principal.locator('[data-visual="so-y-pi"], [data-visual="competencias"]'), `sin piezas de SO ${donde}`).toHaveCount(0);
}

/** Mide una pantalla del tablero: su título, sus piezas en orden, su riel, lo prohibido y que no se desplace a lo ancho. */
async function medir(page: Page, vista: Vista, pantalla: Pantalla, donde: string) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(new RegExp(`^${pantalla.titulo}$`, "i"));
  await expect(menuPrincipal(page).getByRole("button", { name: pantalla.menu, exact: true }), `el menú marca ${pantalla.menu} ${donde}`).toHaveAttribute("aria-current", "page");
  expect(await piezasDe(page), `piezas de ${pantalla.titulo} ${donde}`).toEqual(pantalla.piezas);
  await abrirElRiel(page);
  expect(await mosaicosDe(page), `mosaicos de ${pantalla.titulo} ${donde}`).toEqual(pantalla.mosaicos);
  await sinPiezasProhibidas(page, `en ${pantalla.titulo} ${donde}`);
  if (vista.competencias === undefined) await sinCompetenciasFueraDeLaCarrera(page, `en ${pantalla.titulo} ${donde}`);
  // Una sola vez la frase de «no hay datos» y nunca una pieza vacía: el humo solo tiene cuentas con resultados.
  await expect(page.getByRole("main").getByText("No hay datos para lo elegido.")).toHaveCount(0);
  const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
  expect(scrollWidth, `${pantalla.titulo} ${donde} no se desplaza a lo ancho`).toBeLessThanOrEqual(clientWidth);
}

// --- La ruta 28 y la ruta 20 como las lee otra sesión ------------------------------------------------------------------------------------

interface SeccionDeLaRuta28 {
  periodo: string;
  asignatura: string;
  asignatura_nombre: string;
  numero: string;
  profesores: string[];
}

interface Ruta28 {
  carrera: { codigo: string | null; nombre: string | null };
  carreras: { codigo: string; nombre: string }[];
  secciones: SeccionDeLaRuta28[];
  filas: object[];
  indicadores: { pi: string; so: number; pi_descripcion: string | null }[];
}

interface IndicadorDeLaRuta20 {
  pi: string;
  curso: { logrados: number; calificados: number; pct_sobre_calificados: number | null };
  secciones: { numero: string; carga_id: number | null; logrados: number; calificados: number; pct_sobre_calificados: number | null }[];
}

/** Una sesión de API de una cuenta, sin navegador, para leer lo que esa cuenta recibe. Las contraseñas no se imprimen. */
async function sesionDe(correo: string): Promise<APIRequestContext> {
  const api = await playwrightRequest.newContext({ baseURL: BASE });
  const r = await api.post("/api/sesion", { data: { correo, contrasena: clave(correo) } });
  expect(r.status(), "el ingreso de la cuenta del humo").toBe(200);
  return api;
}

async function leerRuta28(api: APIRequestContext): Promise<Ruta28> {
  const r = await api.get("/api/tablero");
  expect(r.status(), "la ruta 28").toBe(200);
  return (await r.json()) as Ruta28;
}

async function leerRuta20(api: APIRequestContext, periodo: string, asignatura: string): Promise<IndicadorDeLaRuta20[]> {
  const r = await api.get(`/api/resumen-curso?periodo=${periodo}&asignatura=${asignatura}`);
  expect(r.status(), `la ruta 20 de ${asignatura} en ${periodo}`).toBe(200);
  return ((await r.json()) as { indicadores: IndicadorDeLaRuta20[] }).indicadores;
}

/** El porcentaje de L sobre C como lo escribe el tablero: décimas redondeadas hacia arriba en la mitad, con coma. Sin las funciones del Front. */
function textoDe(logrados: number, calificados: number): string {
  const decimas = Math.floor((2000 * logrados + calificados) / (2 * calificados));
  return `${Math.floor(decimas / 10)},${decimas % 10} %`;
}

const sumar = (xs: readonly { logrados: number; calificados: number }[]) => ({ logrados: xs.reduce((a, x) => a + x.logrados, 0), calificados: xs.reduce((a, x) => a + x.calificados, 0) });

/** El periodo y la cifra de la tarjeta de la meta de P8: su línea de contexto lo nombra, y la cifra y su denominador salen de la tabla oculta. */
async function tarjetaDeLaMeta(page: Page): Promise<{ periodo: string; cifra: string; cantidad: string; titulo: string }> {
  const contexto = await page.locator('[data-componente="linea-de-contexto"]').innerText();
  const periodo = /periodo (\d{4}-\d)/.exec(contexto)?.[1] ?? "";
  expect(periodo, `la línea de contexto nombra el periodo: «${contexto}»`).not.toBe("");
  const tarjeta = page.locator('[data-visual="meta"]');
  const filas = await filasDe(tarjeta);
  const valor = (medida: string) => filas.find((f) => f[0] === medida)?.[1] ?? "";
  return { periodo, cifra: valor("Con nivel 3 o 4"), cantidad: valor("Cantidad"), titulo: (await tarjeta.locator("figcaption").innerText()).trim() };
}

// --- Las pruebas -------------------------------------------------------------------------------------------------------------------------

test.describe("SC-165 · Humo del tablero por rol", () => {
  test.skip(!HUMO_026, "Corre solo con HUMO_026=1 sobre la API local recién arrancada con --humo-026.");
  test.describe.configure({ timeout: 90_000 });

  test.beforeAll(() => {
    expect(ARCHIVO_CLAVES, "falta ABET_CLAVES_ARCHIVO").not.toBe("");
  });

  for (const [ancho, tamano] of [[375, CELULAR], [1366, ESCRITORIO]] as const) {
    test.describe(`a ${ancho} px`, () => {
      test.use({ viewport: tamano });

      for (const vista of VISTAS) {
        test(`${vista.nombre}: título y piezas de cada pantalla, en su orden y sin piezas prohibidas`, async ({ page }) => {
          const donde = `de ${vista.nombre} a ${ancho} px`;
          await ingresar(page, vista.correo, LLEGADA);
          for (const [clavePantalla, pantalla] of [["P8", vista.resumen], ["P9", vista.historico], ["P10", vista.competencias]] as const) {
            if (pantalla === undefined) continue;
            await abrir(page, pantalla);
            await medir(page, vista, pantalla, donde);
            // Las capturas del juez (T821) son solo a 1366 px.
            if (ancho === 1366) await capturar(page, `${vista.archivo}_${clavePantalla}.png`);
          }
          if (vista.competencias === undefined) {
            // El profesor y la coordinación del curso que abren P10 leen que las competencias son de la carrera, y el menú no la ofrece.
            await expect(menuPrincipal(page).getByRole("button", { name: "Competencias por nivel del curso en el plan", exact: true })).toHaveCount(0);
            await page.goto("/#/competencias");
            await expect(page.getByText("Las competencias son de la coordinación de la carrera.")).toBeVisible();
          }
        });
      }
    });
  }

  test.describe("a 1366 px", () => {
    test.use({ viewport: ESCRITORIO });

    test("el profesor no recibe ni ve nombres de docentes, secciones ni cursos ajenos, en la pantalla ni en la ruta 28", async ({ page }) => {
      // Lo ajeno sale de lo que ven la coordinación del curso y la de la carrera: sus profesores, sus secciones y sus cursos.
      const delCurso = await leerRuta28(await sesionDe(CURSO_VARIOS));
      const delaCarrera = await leerRuta28(await sesionDe(CARRERA));
      const delaCuenta = await sesionDe(PROFESOR);
      const propio = await leerRuta28(delaCuenta);

      const docentes = [...new Set([...delCurso.secciones, ...delaCarrera.secciones].flatMap((s) => s.profesores))];
      expect(docentes.length, "hay docentes que el profesor no debe ver").toBeGreaterThanOrEqual(4);
      const suyas = new Set(propio.secciones.map((s) => `${s.periodo}/${s.asignatura}/${s.numero}`));
      expect([...suyas].sort(), "las secciones del profesor son la 701 y la 702 de 5643 en 2026-1").toEqual(["2026-1/5643/701", "2026-1/5643/702"]);
      const ajenas = [...delCurso.secciones, ...delaCarrera.secciones].filter((s) => !suyas.has(`${s.periodo}/${s.asignatura}/${s.numero}`));
      expect(ajenas.length, "hay secciones ajenas contra las que comparar").toBeGreaterThan(0);
      const cursosAjenos = [...new Set(delaCarrera.secciones.map((s) => s.asignatura_nombre))];

      // La respuesta: sin nombres, con `profesores` vacía en cada sección, solo sus secciones y ningún correo.
      const cuerpo = JSON.stringify(propio);
      for (const d of docentes) expect(cuerpo, `la ruta 28 del profesor no trae a ${d}`).not.toContain(d);
      for (const s of propio.secciones) expect(s.profesores, `profesores de la sección ${s.numero}`).toEqual([]);
      expect(new Set(propio.secciones.map((s) => s.asignatura)), "solo su curso en la ruta 28").toEqual(new Set(["5643"]));
      expect(propio.secciones, "solo sus dos secciones en la ruta 28").toHaveLength(2);
      for (const c of cursosAjenos.filter((x) => x !== "Química General")) expect(cuerpo, `la ruta 28 del profesor no trae el curso ${c}`).not.toContain(c);
      expect(cuerpo).not.toMatch(/@|example\.invalid|subida_por|nombre_archivo|sha256/i);
      // Y la ruta 20, que es de la coordinación, sigue cerrada para el profesor.
      const cerrada = await delaCuenta.get("/api/resumen-curso?periodo=2026-1&asignatura=5643");
      expect(cerrada.status()).toBe(403);

      // La pantalla: ni en P8 ni en P9 aparece un docente, la sección 703 de otro profesor ni un curso de otra carrera o de otro profesor.
      await ingresar(page, PROFESOR, LLEGADA);
      for (const pantalla of [VISTAS[0].resumen, VISTAS[0].historico]) {
        await abrir(page, pantalla);
        await abrirElRiel(page);
        const texto = await page.locator("body").innerText();
        for (const d of docentes) expect(texto, `${pantalla.titulo} no nombra a ${d}`).not.toContain(d);
        expect(texto, `${pantalla.titulo} no trae la sección 703`).not.toMatch(/\b703\b/);
        expect(texto, `${pantalla.titulo} no trae periodos ajenos`).not.toMatch(/2025/);
        for (const c of cursosAjenos.filter((x) => x !== "Química General")) expect(texto, `${pantalla.titulo} no trae el curso ${c}`).not.toContain(c);
        // El correo de la cuenta que ingresó va en la cabecera; ningún correo entra al tablero.
        expect(await page.getByRole("main").innerText(), `${pantalla.titulo} sin correos`).not.toMatch(/@/);
      }
    });

    test("el porcentaje con nivel 3 o 4 de cada vista coincide con la ruta 20 (AD-450)", async ({ page }) => {
      // --- Profesor. Su tarjeta suma sus dos secciones de la ruta 20 de la coordinación del curso. ---
      const coordinacion = await sesionDe(CURSO_VARIOS);
      const pi61 = (await leerRuta20(coordinacion, "2026-1", "5643")).find((i) => i.pi === "6.1");
      expect(pi61, "la ruta 20 de 5643 trae el PI 6.1").toBeDefined();
      // Solo las secciones con carga publicada, que son las que dan una fila (la ruta 20 lista también las que no subieron).
      const secciones = new Map(pi61!.secciones.filter((s) => s.carga_id !== null).map((s) => [s.numero, s]));

      await ingresar(page, PROFESOR, LLEGADA);
      await abrir(page, VISTAS[0].resumen);
      const suyas = sumar([secciones.get("701")!, secciones.get("702")!]);
      const tarjetaProfesor = await tarjetaDeLaMeta(page);
      expect(tarjetaProfesor.periodo).toBe("2026-1");
      expect(tarjetaProfesor.cifra, "tarjeta del profesor").toBe(textoDe(suyas.logrados, suyas.calificados));
      expect(tarjetaProfesor.cantidad, "alumnos de la tarjeta del profesor").toBe(`${suyas.logrados} de ${suyas.calificados} alumnos`);
      const filasDelProfesor = await filasDe(page.locator('[data-visual="por-seccion"]'));
      for (const numero of ["701", "702"]) {
        const s = secciones.get(numero)!;
        expect(filasDelProfesor.find((f) => f[0] === `Sección ${numero}`)?.[1], `fila de la sección ${numero}`).toBe(textoDe(s.logrados, s.calificados));
      }
      expect(filasDelProfesor, "solo sus dos secciones").toHaveLength(2);
      await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

      // --- Coordinación de un curso con varios profesores. La tarjeta es el curso de la ruta 20 y cada fila, una sección. ---
      const nombres = new Map((await leerRuta28(coordinacion)).secciones.filter((s) => s.periodo === "2026-1").map((s) => [s.numero, s.profesores[0]]));
      await ingresar(page, CURSO_VARIOS, LLEGADA);
      await abrir(page, VISTAS[1].resumen);
      const tarjetaCurso = await tarjetaDeLaMeta(page);
      expect(tarjetaCurso.periodo).toBe("2026-1");
      expect(tarjetaCurso.cifra, "tarjeta del curso con varios profesores").toBe(textoDe(pi61!.curso.logrados, pi61!.curso.calificados));
      expect(tarjetaCurso.cantidad).toBe(`${pi61!.curso.logrados} de ${pi61!.curso.calificados} alumnos`);
      const filasPorProfesor = await filasDe(page.locator('[data-visual="por-profesor-y-seccion"]'));
      expect(filasPorProfesor, "una fila por sección del periodo").toHaveLength(secciones.size);
      for (const [numero, s] of secciones) {
        const fila = filasPorProfesor.find((f) => f[0] === `${nombres.get(numero)}, sección ${numero}`);
        expect(fila?.[1], `fila de la sección ${numero}`).toBe(textoDe(s.logrados, s.calificados));
      }
      await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

      // --- Coordinación de un curso con un solo profesor. Con dos PI la tarjeta cuenta calificaciones: la suma de los PI de la ruta 20. ---
      const delUno = await sesionDe(CURSO_UNO);
      const indicadoresUno = await leerRuta20(delUno, "2026-2", "6511");
      expect(indicadoresUno.map((i) => i.pi).sort()).toEqual(["3.1", "5.1"]);
      const sumaUno = sumar(indicadoresUno.map((i) => i.curso));
      await ingresar(page, CURSO_UNO, LLEGADA);
      await abrir(page, VISTAS[2].resumen);
      const tarjetaUno = await tarjetaDeLaMeta(page);
      expect(tarjetaUno.periodo).toBe("2026-2");
      expect(tarjetaUno.titulo).toMatch(/^Calificaciones con nivel 3/);
      expect(tarjetaUno.cifra, "tarjeta del curso de un profesor").toBe(textoDe(sumaUno.logrados, sumaUno.calificados));
      expect(tarjetaUno.cantidad).toMatch(new RegExp(`^${sumaUno.logrados} de ${sumaUno.calificados} calificaciones`));
      const filasPorPi = await filasDe(page.locator('[data-visual="por-pi"]'));
      for (const i of indicadoresUno) {
        expect(filasPorPi.find((f) => f[0] === `PI ${i.pi}`)?.[1], `fila del PI ${i.pi}`).toBe(textoDe(i.curso.logrados, i.curso.calificados));
      }
      await page.getByRole("banner").getByRole("button", { name: "Salir" }).click();

      // --- Coordinación de la carrera. La tarjeta suma los cursos del periodo y cada fila es un curso de la ruta 20. ---
      const carrera = await sesionDe(CARRERA);
      const periodoDeLaCarrera = "2026-2";
      const cursos = ((await (await carrera.get(`/api/resumen-curso/cursos?periodo=${periodoDeLaCarrera}`)).json()) as { cursos: { codigo: string; nombre: string }[] }).cursos;
      const porCurso = new Map<string, { logrados: number; calificados: number }>();
      for (const c of cursos) {
        const s = sumar((await leerRuta20(carrera, periodoDeLaCarrera, c.codigo)).map((i) => i.curso));
        if (s.calificados > 0) porCurso.set(c.nombre, s);
      }
      expect(porCurso.size, "cursos con resultados en 2026-2").toBe(3);
      const sumaCarrera = sumar([...porCurso.values()]);
      await ingresar(page, CARRERA, LLEGADA);
      await abrir(page, VISTAS[3].resumen);
      const tarjetaCarrera = await tarjetaDeLaMeta(page);
      expect(tarjetaCarrera.periodo).toBe(periodoDeLaCarrera);
      expect(tarjetaCarrera.cifra, "tarjeta de la carrera").toBe(textoDe(sumaCarrera.logrados, sumaCarrera.calificados));
      expect(tarjetaCarrera.cantidad).toMatch(new RegExp(`^${sumaCarrera.logrados} de ${sumaCarrera.calificados} calificaciones`));
      const filasPorCurso = await filasDe(page.locator('[data-visual="por-curso"]'));
      expect(filasPorCurso, "una fila por curso con resultados").toHaveLength(porCurso.size);
      for (const [nombre, s] of porCurso) {
        expect(filasPorCurso.find((f) => f[0] === nombre)?.[1], `fila del curso ${nombre}`).toBe(textoDe(s.logrados, s.calificados));
      }
    });

    test("el globo de un PI sale con el foco, no lleva cifras y se cierra con Escape (SC-165)", async ({ page }) => {
      const ruta28 = await leerRuta28(await sesionDe(CURSO_UNO));
      const descripcion = ruta28.indicadores.find((i) => i.pi === "3.1")?.pi_descripcion ?? "";
      expect(descripcion, "la ruta 28 trae la descripción del PI 3.1").not.toBe("");

      await ingresar(page, CURSO_UNO, LLEGADA);
      await abrir(page, VISTAS[2].resumen);
      const principal = page.getByRole("main");

      // El mosaico del PI 3.1 del riel: con el foco del teclado sale el globo con la descripción, y Escape lo cierra sin quitar el foco.
      const mosaico = principal.locator('[data-segmentador="PI"]').getByRole("button", { name: "3.1", exact: true });
      await mosaico.focus();
      const globo = principal.getByRole("tooltip");
      await expect(globo, "el globo del mosaico con el foco").toBeVisible();
      await expect(globo).toContainText(descripcion);
      expect((await globo.innerText()).replace(/\s+/g, " "), "el globo no lleva cifras de resultados").not.toMatch(/\d+(,\d+)?\s?%|alumnos/i);
      await page.keyboard.press("Escape");
      await expect(globo, "Escape cierra el globo").toHaveCount(0);
      await expect(mosaico, "Escape no quita el foco").toBeFocused();
      // Quitar el foco y volver a ponerlo lo abre otra vez: el cierre fue de ese globo y no deja la pieza muerta.
      await page.getByRole("heading", { level: 1 }).click();
      await mosaico.focus();
      await expect(globo, "el globo vuelve con el foco").toBeVisible();
      await page.keyboard.press("Escape");
      await expect(globo).toHaveCount(0);

      // La etiqueta del PI de la pieza por indicador es enfocable y lleva el mismo globo.
      const etiqueta = principal.locator('[data-visual="por-pi"]').locator('[aria-describedby]').first();
      await etiqueta.focus();
      await expect(principal.getByRole("tooltip"), "el globo de la etiqueta de la fila").toContainText(descripcion);
      await page.keyboard.press("Escape");
      await expect(principal.getByRole("tooltip")).toHaveCount(0);
      await expect(etiqueta).toBeFocused();
    });
  });

  test.describe("a 375 px", () => {
    test.use({ viewport: CELULAR });

    test("el globo de un PI sale con el foco del mosaico en el riel plegado y Escape lo cierra", async ({ page }) => {
      const ruta28 = await leerRuta28(await sesionDe(CURSO_UNO));
      const descripcion = ruta28.indicadores.find((i) => i.pi === "3.1")?.pi_descripcion ?? "";
      expect(descripcion).not.toBe("");
      await ingresar(page, CURSO_UNO, LLEGADA);
      await abrir(page, VISTAS[2].resumen);
      await abrirElRiel(page);
      const mosaico = page.getByRole("main").locator('[data-segmentador="PI"]').getByRole("button", { name: "3.1", exact: true });
      await mosaico.focus();
      const globo = page.getByRole("main").getByRole("tooltip");
      await expect(globo).toBeVisible();
      await expect(globo).toContainText(descripcion);
      // El globo cabe en la ventana del celular.
      const caja = await globo.boundingBox();
      expect(caja, "el globo se dibuja").not.toBeNull();
      expect(caja!.x, "el globo no sale por la izquierda").toBeGreaterThanOrEqual(0);
      expect(caja!.x + caja!.width, "el globo no sale por la derecha").toBeLessThanOrEqual(CELULAR.width);
      await page.keyboard.press("Escape");
      await expect(globo).toHaveCount(0);
      await expect(mosaico).toBeFocused();
    });
  });
});
