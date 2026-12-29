import { expect, test, type Browser, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { anchoDeLaPagina, capturar, guardaDeLocalhost, ingresar } from "./comun";

// Spec 028, entrega 4, T1013 (ABET-23). Humo del hilo entre la coordinación del curso y la de la carrera, con la API real del Back y el build
// del Front, a 375x812 y a 1100 px. Corre solo con HUMO_028_CARRERA sobre `bash scripts/api_local.sh --sin-https --humo-025` recién arrancada y
// después de `bash e2e/humo_028_carrera_preparar.sh`, que siembra el caso de Production: cinco cursos de una sección dictada por su
// coordinación, dos de esas cuentas también con la fila de la carrera. Los modos son tres.
//   HUMO_028_CARRERA=1             Front y Back con el hilo
//   HUMO_028_CARRERA=front-viejo   Front 0.24.0 (URL_FRONT) con el Back nuevo
//   HUMO_028_CARRERA=back-viejo    Front nuevo con el Back 0.24.0
// SOCKET_028 es la carpeta del socket del clúster desechable. Nunca contra Preview, Production, Neon ni localhost:5432. Los escenarios van en
// orden y comparten lo que dejan en la base. Todo es inventado.
const MODO = process.env.HUMO_028_CARRERA ?? "";
if (MODO) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
}
const SOCKET = process.env.SOCKET_028 ?? "";
const CELULAR = { width: 375, height: 812 };
const ESCRITORIO = { width: 1100, height: 900 };
const cuenta = (n: string) => `coord.${n}@example.invalid`;
const UNO = cuenta("uno"); // coordina y dicta 999011, y coordina la carrera IND
const DOS = cuenta("dos"); // coordina y dicta 999012, y coordina la carrera IND
const TRES = cuenta("tres"); // solo coordina y dicta 999013
const DIRECCION_AMB = "direccion.amb@example.invalid"; // solo coordina la carrera AMB y no dicta
const COORDINACION_CURSO = "coordinacion.curso@example.invalid"; // coordina 999001, del plan de AMB
const PROFESOR = "profesor.901@example.invalid"; // dicta la 901 de 999001
const CARRERA = "Coordinación de la carrera Ingeniería Industrial";
const CURSO = "Coordinación del curso 999013";
const QUIENES = "Leen y escriben aquí todas las cuentas que coordinan el curso 999013 o la carrera Ingeniería Industrial, también si cambian las personas.";
const PREGUNTA = "Buenos días. El registro del curso queda listo esta semana.";
const RESPUESTA = "Gracias. La carrera lo revisa el lunes.";

function sql(consulta: string): string {
  if (!/^\/.*\/abet_pg_[A-Za-z0-9]+$/.test(SOCKET)) throw new Error("SOCKET_028 no es la carpeta del socket de un clúster desechable.");
  return execFileSync("psql", ["-X", "-q", "-At", "-h", SOCKET, "-p", "54329", "-U", "postgres", "-d", "abet_local", "-c", consulta], { encoding: "utf8" }).trim();
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Menú principal" });
const principal = (page: Page) => page.getByRole("main");
const entrada = (page: Page) => menu(page).getByRole("button", { name: /^Mensajes/ });
const campana = (page: Page) => page.getByRole("button", { name: /^Avisos(, \d+ sin leer)?$/ });
const panel = (page: Page) => page.getByRole("region", { name: "Avisos" });
const hilo = (page: Page) => page.getByRole("log");
const filas = (page: Page) => principal(page).getByRole("button", { name: /^Coordinación (de la carrera|del curso)/ });

/** Abre una sesión propia y falla si la página lanza un error o si una respuesta de la API es 5xx. */
async function conSesion(browser: Browser, baseURL: string | undefined, correo: string, viewport: { width: number; height: number }, paso: (page: Page) => Promise<void>) {
  const contexto = await browser.newContext({ baseURL, viewport });
  const fallas: string[] = [];
  try {
    const page = await contexto.newPage();
    page.on("pageerror", (e) => fallas.push(e.message));
    page.on("response", (r) => r.status() >= 500 && fallas.push(`${r.status()} ${new URL(r.url()).pathname}`));
    await ingresar(page, correo);
    await paso(page);
    expect(fallas, `${correo}: sin errores de página ni 5xx`).toEqual([]);
  } finally {
    await contexto.close();
  }
}

async function irAMensajes(page: Page) {
  await entrada(page).click();
  await expect(principal(page).getByRole("heading", { level: 1, name: "Mensajes" })).toBeVisible();
}

async function escribir(page: Page, texto: string) {
  await page.getByLabel("Escriba su mensaje").fill(texto);
  await page.getByRole("button", { name: "Enviar mensaje" }).click();
  await expect(hilo(page).getByText(texto)).toBeVisible();
}

async function sinDesborde(page: Page, donde: string) {
  const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
  expect.soft(scrollWidth, `${donde}: sin desplazamiento lateral`).toBeLessThanOrEqual(clientWidth);
}

/** Lo que una cuenta recibe de las rutas 34 y 39 y de la 40 con y sin `carrera`, con su estado. */
async function loQueRecibe(page: Page) {
  const rutas = ["/api/avisos", "/api/conversaciones?periodo=2026-2", "/api/conversaciones/mensajes?periodo=2026-2&asignatura=999001",
    "/api/conversaciones/mensajes?periodo=2026-2&asignatura=999001&carrera=AMB"];
  return Promise.all(rutas.map(async (r) => { const x = await page.request.get(r); return { r, estado: x.status(), cuerpo: await x.text() }; }));
}

test.describe("T1013 · Humo del hilo con la carrera (entrega 4)", () => {
  test.skip(MODO !== "1", "Corre solo con HUMO_028_CARRERA=1 sobre la base preparada con e2e/humo_028_carrera_preparar.sh.");
  test.describe.configure({ timeout: 120_000, mode: "serial" });

  test("0 · La base trae el caso de Production y ningún mensaje", async () => {
    expect(sql("select count(*) from acceso.mensaje")).toBe("0");
    expect(sql("select count(*) from acceso.coordinacion_alcance ca join abet.carrera c using (carrera_id) where c.codigo = 'IND'")).toBe("2");
  });

  test("1 · Quien solo coordina su curso encuentra a la carrera y le escribe", async ({ browser, baseURL }) => {
    await conSesion(browser, baseURL, TRES, ESCRITORIO, async (page) => {
      await expect(campana(page)).toHaveAccessibleName("Avisos");
      await irAMensajes(page);
      await expect(filas(page)).toHaveCount(1);
      await expect(filas(page)).toContainText("Curso 999013");
      await principal(page).getByRole("button", { name: CARRERA }).click();
      await expect(principal(page).getByRole("heading", { level: 2, name: CARRERA })).toBeFocused();
      await expect(page.getByText(QUIENES)).toBeVisible();
      await expect(page.getByText("Todavía no hay mensajes.")).toBeVisible();
      await expect(page.getByText("No escriba nombres, códigos ni notas de estudiantes.")).toBeVisible();
      await escribir(page, PREGUNTA);
      await expect(hilo(page).getByText(CURSO)).toBeVisible();
      await expect(hilo(page).getByText("Usted")).toHaveCount(0);
      await sinDesborde(page, "P15 a 1100 px");
      await capturar(page, "c1_curso_1100.png");
    });
  });

  test("2 · Las dos cuentas de la carrera leen el mismo hilo, cada una con su marca, y una responde a 375 px", async ({ browser, baseURL }) => {
    await conSesion(browser, baseURL, UNO, CELULAR, async (page) => {
      await expect(campana(page)).toHaveAccessibleName("Avisos, 1 sin leer");
      await expect(principal(page).getByRole("heading", { name: "Mensajes nuevos" })).toBeVisible();
      const linea = `${CURSO}, carrera Ingeniería Industrial, 1 mensaje sin leer`;
      await expect(principal(page).getByRole("link", { name: linea })).toBeVisible();
      await sinDesborde(page, "P13 a 375 px");
      await capturar(page, "c2a_p13_375.png");
      await campana(page).click();
      await expect(panel(page).getByRole("link", { name: linea })).toBeVisible();
      await sinDesborde(page, "panel a 375 px");
      await capturar(page, "c2b_panel_375.png");
      await panel(page).getByRole("link", { name: linea }).click();
      await expect(principal(page).getByRole("heading", { level: 2, name: CURSO })).toBeFocused();
      await expect(page.getByText(QUIENES)).toBeVisible();
      await expect(hilo(page).getByText(PREGUNTA)).toBeVisible();
      await expect(campana(page)).toHaveAccessibleName("Avisos");
      await escribir(page, RESPUESTA);
      await expect(hilo(page).getByText(CARRERA)).toBeVisible();
      await sinDesborde(page, "P15 a 375 px");
      await capturar(page, "c2c_hilo_375.png");
    });
    // La lectura de UNO no cambia la de DOS, y la respuesta de UNO no le cuenta, porque es de su propio lado.
    await conSesion(browser, baseURL, DOS, ESCRITORIO, async (page) => {
      await expect(campana(page)).toHaveAccessibleName("Avisos, 1 sin leer");
      await expect(principal(page).getByRole("link", { name: `${CURSO}, carrera Ingeniería Industrial, 1 mensaje sin leer` })).toBeVisible();
      await campana(page).click();
      await capturar(page, "c2d_panel_1100.png");
      await campana(page).click();
      await irAMensajes(page);
      await principal(page).getByRole("button", { name: new RegExp(`^${CURSO}`) }).click();
      await expect(hilo(page).getByText(PREGUNTA)).toBeVisible();
      await expect(hilo(page).getByText(RESPUESTA)).toBeVisible();
      await expect(hilo(page).getByText("Usted")).toHaveCount(0);
      await expect(campana(page)).toHaveAccessibleName("Avisos");
    });
    expect(sql("select count(*) from acceso.conversacion_lectura l join acceso.conversacion c using (conversacion_id) where c.carrera_id is not null")).toBe("2");
  });

  test("3 · Quien preguntó recibe la respuesta en la campana, en el panel y en «Mi siguiente paso»", async ({ browser, baseURL }) => {
    await conSesion(browser, baseURL, TRES, CELULAR, async (page) => {
      await expect(campana(page)).toHaveAccessibleName("Avisos, 1 sin leer");
      const linea = `${CARRERA}, curso 999013, 1 mensaje sin leer`;
      await expect(principal(page).getByRole("link", { name: linea })).toBeVisible();
      await campana(page).click();
      await panel(page).getByRole("link", { name: linea }).click();
      await expect(hilo(page).getByText(RESPUESTA)).toBeVisible();
      await expect(campana(page)).toHaveAccessibleName("Avisos");
    });
  });

  test("4 · Cada cuenta de la carrera ve un hilo por curso y escribe del lado del curso en el suyo", async ({ browser, baseURL }) => {
    for (const [correo, propio, ajeno] of [[UNO, "999011", "999012"], [DOS, "999012", "999011"]] as const) {
      await conSesion(browser, baseURL, correo, ESCRITORIO, async (page) => {
        await irAMensajes(page);
        await expect(filas(page)).toHaveCount(5);
        await expect(filas(page).filter({ hasText: CARRERA })).toHaveCount(1);
        await expect(principal(page).getByRole("button", { name: new RegExp(`^Coordinación del curso ${propio}`) })).toHaveCount(0);
        await expect(principal(page).getByRole("button", { name: new RegExp(`^Coordinación del curso ${ajeno}`) })).toHaveCount(1);
        await principal(page).getByRole("button", { name: new RegExp(`^${CARRERA}`) }).click();
        await escribir(page, `Consulta del curso ${propio}`);
        await expect(hilo(page).getByText(`Coordinación del curso ${propio}`)).toBeVisible();
        await capturar(page, `c4_${propio}_1100.png`);
      });
    }
    expect(sql("select string_agg(a.codigo || ':' || m.lado, ' ' order by m.mensaje_id) from acceso.mensaje m join acceso.conversacion c using (conversacion_id) join abet.asignatura a using (asignatura_id) where a.codigo in ('999011', '999012')"))
      .toBe("999011:COORDINACION 999012:COORDINACION");
  });

  for (const [ancho, viewport] of [["375", CELULAR], ["1100", ESCRITORIO]] as const) {
    test(`5 · Quien solo coordina la carrera y no dicta ve «Mensajes» en el menú, a ${ancho} px`, async ({ browser, baseURL }) => {
      await conSesion(browser, baseURL, DIRECCION_AMB, viewport, async (page) => {
        await expect(entrada(page)).toBeVisible();
        await sinDesborde(page, `menú a ${ancho} px`);
        await irAMensajes(page);
        await expect(filas(page).filter({ hasText: "Coordinación del curso 999001" })).toHaveCount(1);
        await sinDesborde(page, `lista a ${ancho} px`);
        await capturar(page, `c5_direccion_${ancho}.png`);
        await menu(page).getByRole("button", { name: /^Avance del registro/ }).click();
        await expect(principal(page).getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
        await expect(principal(page).getByRole("button", { name: /^Escribir/ })).toHaveCount(0);
      });
    });
  }

  for (const [ancho, viewport, curso, correo] of [["375", CELULAR, "999014", cuenta("cuatro")], ["1100", ESCRITORIO, "999015", cuenta("cinco")]] as const) {
    test(`Las dos coordinaciones conversan en teléfono y en computadora, a ${ancho} px`, async ({ browser, baseURL }) => {
      await conSesion(browser, baseURL, DOS, viewport, async (carrera) => {
        await irAMensajes(carrera);
        await principal(carrera).getByRole("button", { name: new RegExp(`^Coordinación del curso ${curso}`) }).click();
        await escribir(carrera, `La carrera escribe primero al ${curso}`);
        await conSesion(browser, baseURL, correo, viewport, async (page) => {
          await irAMensajes(page);
          await principal(page).getByRole("button", { name: new RegExp(`^${CARRERA}`) }).click();
          await expect(hilo(page).getByText(`La carrera escribe primero al ${curso}`)).toBeVisible();
          await escribir(page, `El ${curso} responde`);
          await sinDesborde(page, `el curso a ${ancho} px`);
        });
        await carrera.getByRole("button", { name: "Actualizar" }).click();
        await expect(hilo(carrera).getByText(`El ${curso} responde`)).toBeVisible();
        await expect(hilo(carrera).getByText(`La carrera escribe primero al ${curso}`)).toBeVisible();
        await sinDesborde(carrera, `la carrera a ${ancho} px`);
      });
    });
  }

  test("6 · Un docente del curso recibe lo mismo antes y después de que las coordinaciones conversan", async ({ browser, baseURL }) => {
    let antes: unknown;
    await conSesion(browser, baseURL, PROFESOR, ESCRITORIO, async (page) => {
      antes = await loQueRecibe(page);
    });
    await conSesion(browser, baseURL, COORDINACION_CURSO, ESCRITORIO, async (page) => {
      await irAMensajes(page);
      await principal(page).getByRole("button", { name: /^Coordinación de la carrera Ingeniería Ambiental/ }).first().click();
      await escribir(page, "Mensaje reservado entre coordinaciones.");
    });
    await conSesion(browser, baseURL, DIRECCION_AMB, ESCRITORIO, async (page) => {
      await expect(campana(page)).toHaveAccessibleName("Avisos, 1 sin leer");
    });
    await conSesion(browser, baseURL, PROFESOR, CELULAR, async (page) => {
      const despues = await loQueRecibe(page);
      expect(despues).toEqual(antes);
      expect(despues.map((x) => x.estado)).toEqual([200, 200, 200, 403]);
      await expect(campana(page)).toHaveAccessibleName("Avisos");
      await expect(principal(page).getByText("Mensajes nuevos")).toHaveCount(0);
      await irAMensajes(page);
      await expect(page.getByText(/carrera/i)).toHaveCount(0);
      await capturar(page, "c6_docente_375.png");
    });
  });
});

test.describe("T1013 · El Front 0.24.0 con el Back nuevo", () => {
  test.skip(MODO !== "front-viejo", "Corre solo con HUMO_028_CARRERA=front-viejo, después del modo 1 en la misma base.");
  for (const [correo, conEntrada] of [[TRES, true], [UNO, true], [DIRECCION_AMB, false], [PROFESOR, true]] as const) {
    test(`${correo} sigue como en la 0.24.0`, async ({ browser, baseURL }) => {
      expect(Number(sql("select count(*) from acceso.mensaje where lado = 'CARRERA'")), "la base ya tiene hilos").toBeGreaterThan(0);
      await conSesion(browser, baseURL, correo, ESCRITORIO, async (page) => {
        await expect(campana(page)).toHaveAccessibleName("Avisos");
        await expect(entrada(page)).toHaveCount(conEntrada ? 1 : 0);
        if (!conEntrada) return;
        await irAMensajes(page);
        await expect(principal(page).getByText(/No pudimos|carrera/)).toHaveCount(0);
      });
    });
  }
});

test.describe("T1013 · El Front nuevo con el Back 0.24.0", () => {
  test.skip(MODO !== "back-viejo", "Corre solo con HUMO_028_CARRERA=back-viejo, con la API del Back 0.24.0.");
  for (const [correo, conEntrada] of [[TRES, true], [UNO, true], [DIRECCION_AMB, false], [PROFESOR, true]] as const) {
    test(`${correo} no ve el hilo ni una falla`, async ({ browser, baseURL }) => {
      await conSesion(browser, baseURL, correo, CELULAR, async (page) => {
        const conCarrera: string[] = [];
        page.on("request", (r) => /[?&]carrera=/.test(r.url()) && r.url().includes("/conversaciones") && conCarrera.push(r.url()));
        await expect(campana(page)).toHaveAccessibleName("Avisos");
        await expect(entrada(page)).toHaveCount(conEntrada ? 1 : 0);
        if (conEntrada) {
          await irAMensajes(page);
          await expect(principal(page).getByText(/No pudimos|carrera/)).toHaveCount(0);
          await sinDesborde(page, "P15 a 375 px");
        }
        expect(conCarrera).toEqual([]);
      });
    });
  }
});
