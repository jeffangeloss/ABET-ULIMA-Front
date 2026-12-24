import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { anchoDeLaPagina, capturar, exportInventado, guardaDeLocalhost, ingresar, irAMisSecciones } from "./comun";
import { subirCarga } from "./humo_r18_oficial";

// Spec 028, entrega 2, T988 (ABET-18). Humo del chat con la API real del Back (rama feat/028-mensajes) y el build del Front, con dos sesiones a la vez.
// Corre solo con HUMO_028_MENSAJES=1 sobre `bash scripts/api_local.sh --sin-https --humo-025` recién arrancada del Back, después de
// `bash e2e/humo_028_preparar.sh`, con el Front como `vite build` + `vite preview` en el 5173. SOCKET_028 es la carpeta del socket del clúster
// desechable: el humo cambia ahí lo que la pantalla no puede cambiar (quitar a un docente de su sección) y nada más. Nunca contra Preview,
// Production, Neon ni localhost:5432. Los escenarios van en orden y comparten lo que dejan en la base, así que corren juntos una vez por base
// recién arrancada. Todo es inventado.
const HUMO = process.env.HUMO_028_MENSAJES === "1";
if (HUMO) {
  const guardia = guardaDeLocalhost(process.env);
  if (!guardia.ok) throw new Error(guardia.mensaje);
}
const SOCKET = process.env.SOCKET_028 ?? "";
const CELULAR = { width: 375, height: 812 };
const ESCRITORIO = { width: 1100, height: 900 };
const ANCHO = { width: 1280, height: 900 };

const COORDINACION_CURSO = "coordinacion.curso@example.invalid"; // coordina 999001 y 999002 y dicta la 902 de 999001
const COORDINACION_OTRA = "coordinacion.otra@example.invalid"; // coordina 999003
const DIRECCION_AMB = "direccion.amb@example.invalid"; // coordinación de la carrera, no es parte
const PROFESOR_901 = "profesor.901@example.invalid"; // dicta la 901 de 999001 y la 901 de 999003, sin nombre en la base
const PROFESOR_999002 = "profesor.999002@example.invalid"; // dicta la 901 de 999002, con nombre
const NOMBRE_999002 = "Ana Prueba Uno";
const EXPORT_999001_901 = exportInventado("EXPORT_022_999001_901", "humo_022_999001_901.xlsx");
const P = "periodo=2026-2";

function sql(consulta: string): string {
  if (!/^\/.*\/abet_pg_[A-Za-z0-9]+$/.test(SOCKET)) throw new Error("SOCKET_028 no es la carpeta del socket de un clúster desechable.");
  return execFileSync(process.env.PSQL_028 ?? "psql", ["-X", "-q", "-At", "-h", SOCKET, "-p", "54329", "-U", "postgres", "-d", "abet_local", "-c", consulta], { encoding: "utf8" }).trim();
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Menú principal" });
const principal = (page: Page) => page.getByRole("main");
const campana = (page: Page) => page.getByRole("button", { name: /^Avisos(, \d+ sin leer)?$/ });
const lista = (page: Page) => page.getByRole("log");
const campo = (page: Page) => page.getByLabel("Escriba su mensaje");
const enviar = (page: Page) => page.getByRole("button", { name: /^(Enviar mensaje|Enviando)$/ });

async function contexto(browser: Browser, baseURL: string | undefined, viewport = ESCRITORIO): Promise<BrowserContext> {
  return browser.newContext({ baseURL, viewport });
}

/** Ingresa y abre P15 «Mensajes» desde el menú. */
async function irAMensajes(page: Page) {
  await menu(page).getByRole("button", { name: /^Mensajes/ }).click();
  await expect(principal(page).getByRole("heading", { level: 1, name: "Mensajes" })).toBeVisible();
}

/** Abre la conversación de la fila cuyo nombre empieza con `contraparte`. */
async function abrirFila(page: Page, contraparte: string | RegExp, cual: "first" | "last" = "first") {
  await principal(page).getByRole("button", { name: contraparte })[cual]().click();
  await expect(principal(page).getByRole("heading", { level: 2 })).toBeVisible();
}

async function escribir(page: Page, texto: string) {
  await campo(page).fill(texto);
  await enviar(page).click();
}

async function sinDesplazamientoLateral(page: Page, donde: string) {
  const { scrollWidth, clientWidth } = await anchoDeLaPagina(page);
  expect.soft(scrollWidth, `${donde}: sin desplazamiento lateral`).toBeLessThanOrEqual(clientWidth);
}

/** El estado de lo que dice la campana, sin esperar. */
const nombreDeLaCampana = async (page: Page) => (await campana(page).getAttribute("aria-label")) ?? "";

test.describe("T988 · Humo del chat entre la coordinación y el docente (entrega 2)", () => {
  test.skip(!HUMO, "Corre solo con HUMO_028_MENSAJES=1 sobre la API local recién arrancada con --humo-025 y preparada con e2e/humo_028_preparar.sh.");
  test.describe.configure({ timeout: 240_000, mode: "serial" });

  test("0 · La base está recién arrancada y sin mensajes", async () => {
    expect(sql("select count(*) from acceso.mensaje")).toBe("0");
  });

  test("1 · Ida y vuelta con dos sesiones a la vez, sin recargar", async ({ browser, baseURL }) => {
    const cCoord = await contexto(browser, baseURL, ESCRITORIO);
    const cProf = await contexto(browser, baseURL, CELULAR);
    try {
      const coord = await cCoord.newPage();
      const prof = await cProf.newPage();
      await ingresar(coord, COORDINACION_CURSO);
      await ingresar(prof, PROFESOR_999002);
      expect(await nombreDeLaCampana(prof)).toBe("Avisos");

      // La coordinación abre la conversación con el docente (aún vacía) y escribe.
      await irAMensajes(coord);
      // profesor.999002 también dicta la 903 de 999001, así que la coordinación lo ve en dos cursos y el de 999002 es el último.
      await abrirFila(coord, new RegExp(`^${NOMBRE_999002}`), "last");
      await expect(coord.getByText("Todavía no hay mensajes.")).toBeVisible();
      await expect(coord.getByText("No escriba nombres, códigos ni notas de estudiantes.")).toBeVisible();
      await capturar(coord, "m1a_coord_vacia_1100.png");
      await escribir(coord, "Revise la causa del PI 5.1 antes del viernes.");
      await expect(lista(coord).getByText("Revise la causa del PI 5.1 antes del viernes.")).toBeVisible();
      await expect(lista(coord).getByText("Usted")).toBeVisible();
      await expect(campo(coord)).toHaveValue("");
      await capturar(coord, "m1b_coord_envio_1100.png");

      // El docente, sin recargar la página, ve el aviso al abrir el panel: la ruta 34 se pide al abrirlo y no por reloj (pages/avisos.md).
      await campana(prof).click();
      await expect(prof.getByRole("region", { name: "Avisos" }).getByRole("link", { name: /Coordinación del curso 999002, 1 mensaje sin leer/ })).toBeVisible();
      await expect.poll(() => nombreDeLaCampana(prof)).toBe("Avisos, 1 sin leer");
      await campana(prof).click();
      await prof.reload();
      await expect(principal(prof).getByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeVisible();
      await expect.poll(() => nombreDeLaCampana(prof)).toBe("Avisos, 1 sin leer");
      await expect(principal(prof).getByRole("heading", { name: "Mensajes nuevos" })).toBeVisible();
      // La tarjeta no mueve el botón principal de «Ahora»: una sola marca «Ahora», un solo botón principal y a la vista sin desplazar a 375x812 (SC-182).
      const p13 = await prof.evaluate(() => {
        const m = document.querySelector("main")!;
        const principales = [...m.querySelectorAll('[class~="bg-institucional"]')].filter((e) => !(e as HTMLButtonElement).disabled) as HTMLElement[];
        const ahora = [...m.querySelectorAll("[data-marca]")].filter((e) => /^Ahora$/.test((e.textContent ?? "").trim())).length;
        return { principales: principales.length, ahora, fondo: principales[0]?.getBoundingClientRect().bottom ?? 0 };
      });
      expect(p13.principales, "P13 con la tarjeta: un solo botón principal").toBe(1);
      expect(p13.ahora, "P13 con la tarjeta: una sola marca «Ahora»").toBe(1);
      expect(p13.fondo, "P13 con la tarjeta: el botón principal queda a la vista a 375x812").toBeLessThanOrEqual(812);
      await capturar(prof, "m1c_docente_p13_375.png");
      await campana(prof).click();
      const linea = prof.getByRole("region", { name: "Avisos" }).getByRole("link", { name: /Coordinación del curso 999002, 1 mensaje sin leer/ });
      await expect(linea).toBeVisible();
      await capturar(prof, "m1d_docente_panel_375.png");
      await linea.click();
      await expect(principal(prof).getByRole("heading", { level: 1, name: "Mensajes" })).toBeVisible();
      const h2 = principal(prof).getByRole("heading", { level: 2 });
      await expect(h2).toBeFocused();
      await expect(lista(prof).getByText("Mensajes nuevos")).toBeVisible(); // el divisor
      await expect(lista(prof).getByText("Revise la causa del PI 5.1 antes del viernes.")).toBeVisible();
      await sinDesplazamientoLateral(prof, "P15 a 375 px");
      await capturar(prof, "m1e_docente_p15_375.png");
      // Abrir la conversación la marca leída: la campana baja sin recargar y el divisor se queda.
      await expect.poll(() => nombreDeLaCampana(prof)).toBe("Avisos");
      await expect(lista(prof).getByText("Mensajes nuevos")).toBeVisible();

      // El docente responde y la coordinación lo recibe sin recargar, dentro de la ventana de 30 segundos.
      await escribir(prof, "Listo, lo corrijo hoy.");
      await expect(lista(prof).getByText("Listo, lo corrijo hoy.")).toBeVisible();
      await expect(lista(coord).getByText("Listo, lo corrijo hoy.")).toBeVisible({ timeout: 40_000 });
      await expect(coord.getByText(/Última revisión: \d{2}:\d{2}/)).toBeVisible();
      await capturar(coord, "m1f_coord_recibe_1100.png");
      // El mensaje ajeno no sube la campana de quien tiene la conversación abierta y a la vista.
      await expect.poll(() => nombreDeLaCampana(coord)).toBe("Avisos");
    } finally {
      await cCoord.close();
      await cProf.close();
    }
  });
  test("2 · Negativos de las rutas 39 a 42 con el Director y con otra coordinación", async ({ browser, baseURL }) => {
    // El Director de la carrera no es parte: sin entrada en el menú, lista vacía y 403 en las tres rutas del curso. Otra coordinación, igual en un curso ajeno.
    const cDir = await contexto(browser, baseURL, ESCRITORIO);
    const cOtra = await contexto(browser, baseURL, CELULAR);
    try {
      const dir = await cDir.newPage();
      await ingresar(dir, DIRECCION_AMB, /^(Avance del registro( del curso)?|Secciones (de la carrera|del curso)|Mi siguiente paso)$/);
      await expect(menu(dir).getByRole("button", { name: /^Mensajes/ })).toHaveCount(0);
      await dir.goto("/#/mensajes");
      await expect(principal(dir).getByRole("heading", { level: 1, name: "Mensajes" })).toHaveCount(0);
      await capturar(dir, "m2a_director_sin_entrada_1100.png");
      const otra = await cOtra.newPage();
      await ingresar(otra, COORDINACION_OTRA);
      for (const [nombre, pagina] of [["Director", dir], ["otra coordinación", otra]] as const) {
        const lista39 = await pagina.request.get(`/api/conversaciones?${P}`);
        expect(lista39.status(), `${nombre}: ruta 39`).toBe(200);
        const filas = ((await lista39.json()) as { conversaciones: { asignatura: string }[] }).conversaciones;
        expect(filas.filter((f) => f.asignatura === "999002"), `${nombre}: ninguna conversación de 999002 en la lista`).toEqual([]);
        const destino = `${P}&asignatura=999002&profesor=11`;
        const lee = await pagina.request.get(`/api/conversaciones/mensajes?${destino}`);
        expect(lee.status(), `${nombre}: ruta 40`).toBe(403);
        expect(await lee.json()).toEqual({ detail: "La conversación no está a su cargo." });
        const envia = await pagina.request.post(`/api/conversaciones/mensajes?${destino}`, { data: { texto: "hola", clave_envio: "5a1d3c0e-2b4f-4c55-9a77-0e8d1c2b3a49" } });
        expect(envia.status(), `${nombre}: ruta 41`).toBe(403);
        const lee42 = await pagina.request.post(`/api/conversaciones/lectura?${destino}`, { data: { hasta: 1 } });
        expect(lee42.status(), `${nombre}: ruta 42`).toBe(403);
      }
      expect(sql("select count(*) from acceso.mensaje"), "nada se guardó con las cuentas ajenas").toBe("2");
      // La otra coordinación sí tiene el chat de su curso y no ve a los docentes de otro.
      await irAMensajes(otra);
      await expect(principal(otra).getByRole("button", { name: new RegExp(`^${NOMBRE_999002}`) })).toHaveCount(0);
      await expect(principal(otra).getByRole("button", { name: /^Docente de la sección 901/ })).toHaveCount(1);
      await sinDesplazamientoLateral(otra, "P15 de otra coordinación a 375 px");
      await capturar(otra, "m2b_otra_coordinacion_375.png");
    } finally {
      await cDir.close();
      await cOtra.close();
    }
  });

  test("3a · P3 «Subir export»: escribir a la coordinación a 375 y a 1100 px", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, CELULAR);
    try {
      const page = await c.newPage();
      await ingresar(page, PROFESOR_901);
      await irAMisSecciones(page);
      const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: "sección 901, 2026-2" }).filter({ hasText: "999001" });
      await tarjeta.getByRole("button", { name: "Subir export" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
      for (const vista of [CELULAR, ESCRITORIO]) {
        await page.setViewportSize(vista);
        const abrir = page.getByRole("button", { name: "Escribir a la coordinación del curso" });
        await expect(abrir).toBeVisible();
        await sinDesplazamientoLateral(page, `P3 a ${vista.width} px`);
        await capturar(page, `m3a_p3_cerrada_${vista.width}.png`);
        await abrir.click();
        await expect(principal(page).getByRole("heading", { level: 2, name: /Coordinación del curso 999001/ })).toBeFocused();
        await expect(campo(page)).toBeVisible();
        await sinDesplazamientoLateral(page, `P3 con la conversación a ${vista.width} px`);
        // «Subir» sigue a la vista y la conversación no lo tapa.
        await expect(page.getByRole("button", { name: "Subir", exact: true })).toBeVisible();
        await capturar(page, `m3a_p3_abierta_${vista.width}.png`);
        await page.getByRole("button", { name: "Cerrar la conversación" }).click();
        await expect(abrir).toBeFocused();
      }
      // Un mensaje del docente desde P3.
      await page.getByRole("button", { name: "Escribir a la coordinación del curso" }).click();
      await escribir(page, "Subo el export de la 901 hoy.");
      await expect(lista(page).getByText("Subo el export de la 901 hoy.")).toBeVisible();
    } finally {
      await c.close();
    }
  });

  test("3b · P4 «Resultado de la carga»: a 375, 1100 y 1280 px", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, ESCRITORIO);
    try {
      const page = await c.newPage();
      await ingresar(page, PROFESOR_901);
      await irAMisSecciones(page);
      const tarjeta = page.getByRole("main").getByRole("listitem").filter({ hasText: "999001" }).filter({ hasText: "sección 901, 2026-2" });
      await tarjeta.getByRole("button", { name: "Subir export" }).click();
      await page.locator("#archivo").setInputFiles(EXPORT_999001_901);
      await page.getByRole("button", { name: "Subir", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeVisible();
      await expect(page.getByText("Estado de la carga: Publicada")).toBeVisible();
      for (const vista of [CELULAR, ESCRITORIO, ANCHO]) {
        await page.setViewportSize(vista);
        const abrir = page.getByRole("button", { name: "Escribir a la coordinación del curso" });
        await expect(abrir).toBeVisible();
        if (!(await campo(page).isVisible())) await abrir.click();
        await expect(campo(page)).toBeVisible();
        await sinDesplazamientoLateral(page, `P4 con la conversación a ${vista.width} px`);
        const cajaCampo = await campo(page).boundingBox();
        const cajaDoc = await principal(page).getByRole("heading", { level: 1 }).boundingBox();
        expect(cajaCampo && cajaDoc).toBeTruthy();
        if (vista.width === ANCHO.width) {
          // Desde 80 rem, la conversación va a la derecha del documento (pages/mensajes.md, sección 4).
          expect(cajaCampo!.x, "a 1280 px la conversación queda a la derecha").toBeGreaterThan(cajaDoc!.x + 400);
        } else {
          expect(cajaCampo!.y, `a ${vista.width} px la conversación queda debajo del documento`).toBeGreaterThan(cajaDoc!.y);
        }
        await capturar(page, `m3b_p4_abierta_${vista.width}.png`);
        if (vista.width === CELULAR.width) {
          // A 375 px el botón de «Guardar declaración» y «Enviar mensaje» no compiten a la vez en la misma pantalla visible: se captura la ventana.
          await campo(page).scrollIntoViewIfNeeded();
          await capturar(page, "m3b_p4_envio_375.png");
        }
      }
      await page.setViewportSize(ESCRITORIO);
    } finally {
      await c.close();
    }
  });

  test("3c · P7 «Avance del registro del curso»: un botón por docente, a 375 y 1100 px", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, CELULAR);
    try {
      const page = await c.newPage();
      await ingresar(page, COORDINACION_CURSO);
      await menu(page).getByRole("button", { name: /^Avance del registro/ }).click();
      await expect(principal(page).getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
      const curso = principal(page);
      for (const vista of [CELULAR, ESCRITORIO]) {
        await page.setViewportSize(vista);
        const botones = curso.getByRole("button", { name: /^Escribir al? / });
        // 999001 trae tres docentes (901, 902 y 903) y 999002 uno: un botón por docente, 4 en total.
        await expect(botones).toHaveCount(4);
        await sinDesplazamientoLateral(page, `P7 a ${vista.width} px`);
        await capturar(page, `m3c_p7_${vista.width}.png`);
      }
      await page.setViewportSize(CELULAR);
      // La fila de la 901 trae el mensaje que el docente dejó desde P3.
      const fila901 = curso.getByRole("button", { name: /^Escribir al docente de la sección 901/ });
      await fila901.click();
      await expect(lista(page).getByText("Subo el export de la 901 hoy.")).toBeVisible();
      await expect(principal(page).getByRole("heading", { level: 2, name: "Docente de la sección 901" })).toBeFocused();
      await sinDesplazamientoLateral(page, "P7 con la conversación a 375 px");
      await capturar(page, "m3c_p7_abierta_375.png");
      // Con una conversación abierta, el único Primary button visible de la conversación es «Enviar mensaje».
      await expect(enviar(page)).toHaveCount(1);
      await escribir(page, "Gracias, la reviso.");
      await expect(lista(page).getByText("Gracias, la reviso.")).toBeVisible();
      await page.getByRole("button", { name: "Cerrar la conversación" }).click();
      await expect(fila901).toBeFocused();
      await expect(campo(page)).toHaveCount(0);
    } finally {
      await c.close();
    }
  });
  test("4 · Un envío que falló y se reintenta no se duplica", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, CELULAR);
    try {
      const page = await c.newPage();
      await ingresar(page, PROFESOR_999002);
      await irAMensajes(page);
      await abrirFila(page, /^Coordinación del curso 999002/);
      const antes = Number(sql("select count(*) from acceso.mensaje"));
      // La primera petición llega al Back y se guarda, pero la respuesta se pierde (se corta la conexión).
      let cortada = false;
      await page.route(/\/api\/conversaciones\/mensajes\?/, async (route) => {
        if (route.request().method() === "POST" && !cortada) {
          cortada = true;
          await route.fetch();
          await route.abort("connectionreset");
        } else {
          await route.continue();
        }
      });
      await campo(page).fill("Mensaje con reintento.");
      await enviar(page).click();
      await expect(page.getByRole("alert")).toBeVisible();
      await expect(campo(page)).toHaveValue("Mensaje con reintento.");
      await expect(lista(page).getByText("Mensaje con reintento.")).toHaveCount(0);
      await capturar(page, "m4a_envio_fallido_375.png");
      expect(Number(sql("select count(*) from acceso.mensaje")), "el Back guardó el primer intento").toBe(antes + 1);
      await enviar(page).click();
      await expect(lista(page).getByText("Mensaje con reintento.")).toHaveCount(1);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(Number(sql("select count(*) from acceso.mensaje")), "el reintento no duplica el mensaje").toBe(antes + 1);
      expect(sql("select count(*) from acceso.mensaje where texto = 'Mensaje con reintento.'")).toBe("1");
      await capturar(page, "m4b_reintento_375.png");
    } finally {
      await c.close();
    }
  });

  test("5 · El borrador de cada conversación se conserva al cambiar de una a otra", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, ESCRITORIO);
    try {
      const page = await c.newPage();
      await ingresar(page, COORDINACION_CURSO);
      await irAMensajes(page);
      await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last");
      await campo(page).fill("Borrador para Ana");
      await abrirFila(page, /^Docente de la sección 901/);
      await expect(campo(page)).toHaveValue("");
      await campo(page).fill("Borrador para la 901");
      await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last");
      await expect(campo(page)).toHaveValue("Borrador para Ana");
      await abrirFila(page, /^Docente de la sección 901/);
      await expect(campo(page)).toHaveValue("Borrador para la 901");
      await capturar(page, "m5_borradores_1100.png");
      // Cerrar la conversación también lo conserva, y enviar lo borra.
      await page.getByRole("button", { name: "Cerrar la conversación" }).click();
      await abrirFila(page, /^Docente de la sección 901/);
      await expect(campo(page)).toHaveValue("Borrador para la 901");
      await enviar(page).click();
      await expect(lista(page).getByText("Borrador para la 901")).toBeVisible();
      await expect(campo(page)).toHaveValue("");
      await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last");
      await expect(campo(page)).toHaveValue("Borrador para Ana");
      // Irse de la pantalla lo borra.
      await menu(page).getByRole("button", { name: /^Mi siguiente paso/ }).click();
      await irAMensajes(page);
      await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last");
      await expect(campo(page)).toHaveValue("");
    } finally {
      await c.close();
    }
  });

  test("6 · La conversación se pausa a los 5 minutos sin actividad y «Actualizar» la reanuda", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, ESCRITORIO);
    try {
      const page = await c.newPage();
      await page.clock.install();
      await ingresar(page, COORDINACION_CURSO);
      await irAMensajes(page);
      await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last");
      await expect(page.getByText(/Se actualiza sola cada 30 segundos/)).toBeVisible();
      // Un mensaje de la otra parte llega por la consulta periódica, en un reloj que avanza 31 segundos.
      sql("insert into acceso.mensaje (conversacion_id, autor_id, lado, texto, clave_envio) select c.conversacion_id, c.profesor_id, 'PROFESOR', 'Respuesta que llega sola.', gen_random_uuid() from acceso.conversacion c join abet.asignatura a using (asignatura_id) where a.codigo = '999002'");
      await page.clock.fastForward(31_000);
      await expect(lista(page).getByText("Respuesta que llega sola.")).toBeVisible();
      await page.clock.fastForward("05:10");
      await expect(page.getByRole("status").filter({ hasText: "La conversación dejó de actualizarse." })).toBeVisible();
      await expect(page.getByText(/Se actualiza sola cada 30 segundos/)).toHaveCount(0);
      await capturar(page, "m6a_pausa_1100.png");
      sql("insert into acceso.mensaje (conversacion_id, autor_id, lado, texto, clave_envio) select c.conversacion_id, c.profesor_id, 'PROFESOR', 'Llega con Actualizar.', gen_random_uuid() from acceso.conversacion c join abet.asignatura a using (asignatura_id) where a.codigo = '999002'");
      await page.clock.fastForward(60_000);
      await expect(lista(page).getByText("Llega con Actualizar.")).toHaveCount(0); // en pausa no consulta
      await page.getByRole("button", { name: "Actualizar" }).click();
      await expect(lista(page).getByText("Llega con Actualizar.")).toBeVisible();
      await expect(page.getByText(/Se actualiza sola cada 30 segundos/)).toBeVisible();
      await capturar(page, "m6b_reanuda_1100.png");
    } finally {
      await c.close();
    }
  });

  test("7 · La sesión vencida en cada ruta del chat lleva al ingreso", async ({ browser, baseURL }) => {
    // El 401 es de verdad: el manejador borra las cookies justo antes de que la petición salga.
    const casos: { ruta: string; patron: RegExp; metodo: string; preparar: (page: Page) => Promise<void>; disparar: (page: Page) => Promise<void> }[] = [
      { ruta: "39 (lista)", patron: /\/api\/conversaciones\?periodo/, metodo: "GET", preparar: async () => {}, disparar: async (page) => { await irAMensajes(page); } },
      { ruta: "40 (leer)", patron: /\/api\/conversaciones\/mensajes\?/, metodo: "GET", preparar: async () => {}, disparar: async (page) => { await irAMensajes(page); await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last"); } },
      { ruta: "41 (enviar)", patron: /\/api\/conversaciones\/mensajes\?/, metodo: "POST", preparar: async () => {}, disparar: async (page) => { await escribir(page, "No debe guardarse."); } },
      { ruta: "42 (marcar leída)", patron: /\/api\/conversaciones\/lectura\?/, metodo: "POST", preparar: async () => {
          sql("insert into acceso.mensaje (conversacion_id, autor_id, lado, texto, clave_envio) select c.conversacion_id, c.profesor_id, 'PROFESOR', 'Sin leer para el 401.', gen_random_uuid() from acceso.conversacion c join abet.asignatura a using (asignatura_id) where a.codigo = '999002'");
        }, disparar: async (page) => { await irAMensajes(page); await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last"); } },
    ];
    for (const caso of casos) {
      const c = await contexto(browser, baseURL, ESCRITORIO);
      try {
        const page = await c.newPage();
        await ingresar(page, COORDINACION_CURSO);
        await caso.preparar(page);
        if (caso.ruta.startsWith("41")) {
          await irAMensajes(page);
          await abrirFila(page, new RegExp(`^${NOMBRE_999002}`), "last");
          await campo(page).fill("No debe guardarse.");
        }
        let vencida = false;
        await page.route(caso.patron, async (route) => {
          if (route.request().method() === caso.metodo && !vencida) {
            vencida = true;
            await c.clearCookies();
          }
          await route.continue();
        });
        const guardados = sql("select count(*) from acceso.mensaje");
        if (caso.ruta.startsWith("41")) await enviar(page).click();
        else await caso.disparar(page);
        await expect(page.getByRole("heading", { level: 1, name: "Ingreso" }), `ruta ${caso.ruta}: lleva al ingreso`).toBeVisible();
        expect(vencida, `ruta ${caso.ruta}: se vencieron las cookies justo antes de la ruta`).toBe(true);
        expect(sql("select count(*) from acceso.mensaje"), `ruta ${caso.ruta}: no se guardó nada`).toBe(guardados);
        await capturar(page, `m7_sesion_vencida_ruta_${caso.ruta.slice(0, 2)}.png`);
      } finally {
        await c.close();
      }
    }
  });
  test("8 · El foco tras un 409 y tras un 403 del envío", async ({ browser, baseURL }) => {
    // 409: la coordinación escribe a un docente que ya no dicta el curso. El campo se va y el foco pasa al motivo.
    const cCoord = await contexto(browser, baseURL, ESCRITORIO);
    const cProf = await contexto(browser, baseURL, CELULAR);
    try {
      const coord = await cCoord.newPage();
      await ingresar(coord, COORDINACION_CURSO);
      await irAMensajes(coord);
      await abrirFila(coord, new RegExp(`^${NOMBRE_999002}`), "last");
      await campo(coord).fill("¿Sigue en el curso?");
      sql("delete from acceso.docente_seccion where usuario_id = 11 and seccion_id in (select s.seccion_id from abet.seccion s join abet.asignatura a using (asignatura_id) join abet.periodo p using (periodo_id) where a.codigo = '999002' and p.codigo = '2026-2')");
      await enviar(coord).click();
      const motivo = coord.getByText("El docente ya no dicta este curso en el periodo.");
      await expect(motivo.first()).toBeVisible();
      await expect(campo(coord)).toHaveCount(0);
      await expect(enviar(coord)).toHaveCount(0);
      const foco409 = await coord.evaluate(() => ({ texto: document.activeElement?.textContent ?? "", etiqueta: document.activeElement?.tagName ?? "", dentro: !!document.activeElement?.closest("main") }));
      expect(foco409.texto, "el foco queda en el motivo del 409").toContain("El docente ya no dicta este curso en el periodo.");
      expect(foco409.dentro).toBe(true);
      await capturar(coord, "m8a_409_1100.png");

      // 403: el docente escribe después de que su sección se quitó. Con el foco dentro de la conversación, pasa al título h2, que sigue a la vista.
      const prof = await cProf.newPage();
      await ingresar(prof, PROFESOR_901);
      await irAMensajes(prof);
      await abrirFila(prof, /^Coordinación del curso 999003/);
      await campo(prof).fill("¿Puedo subir hoy?");
      sql("delete from acceso.docente_seccion where usuario_id = 9 and seccion_id in (select s.seccion_id from abet.seccion s join abet.asignatura a using (asignatura_id) join abet.periodo p using (periodo_id) where a.codigo = '999003' and p.codigo = '2026-2')");
      await enviar(prof).click();
      const alerta = prof.getByRole("alert").filter({ hasText: "La conversación no está a su cargo." });
      await expect(alerta).toBeVisible();
      await expect(campo(prof)).toHaveCount(0);
      await expect(lista(prof)).toHaveCount(0);
      await expect(principal(prof).getByRole("heading", { level: 2, name: /Coordinación del curso 999003/ })).toBeFocused();
      await sinDesplazamientoLateral(prof, "P15 tras el 403 a 375 px");
      await capturar(prof, "m8b_403_375.png");
    } finally {
      await cCoord.close();
      await cProf.close();
    }
  });
  // D-1 (media a baja, Back, app/rutas/mensajes.py `_texto_y_clave` y ck_mensaje_texto de V1_26). Un texto de solo caracteres invisibles (U+200B, U+FEFF,
  // U+2060, U+3164, U+2800…) no es «solo blancos» para str.strip() ni para el CHECK, así que se guarda, sube la campana de la otra parte y se dibuja como
  // una burbuja en blanco. `test.fail` lo deja a la vista hasta que el Back lo rechace con 422 («Escriba un mensaje de 1 a 1000 caracteres.»).
  test.fail("D-1 · Un mensaje de solo caracteres invisibles se rechaza como uno vacío", async ({ browser, baseURL }) => {
    const c = await contexto(browser, baseURL, CELULAR);
    try {
      const page = await c.newPage();
      await ingresar(page, PROFESOR_999002);
      await irAMensajes(page);
      await abrirFila(page, /^Coordinación del curso 999001/);
      await campo(page).fill("\u200b\u200b\u200b");
      await enviar(page).click();
      await expect(page.getByRole("alert")).toContainText("Escriba un mensaje de 1 a 1000 caracteres.", { timeout: 5_000 });
    } finally {
      await c.close();
    }
  });
});

// Front nuevo con un Back sin las rutas del chat (develop sin la entrega 2) sobre la misma base con V1_26: todo se ve como antes, sin entrada y sin botones.
// Corre con HUMO_028_MENSAJES_VIEJO=1, URL_FRONT en un Vite cuyo proxy apunta a ese Back.
test.describe("T988 · Humo con un Back sin mensajes", () => {
  test.skip(process.env.HUMO_028_MENSAJES_VIEJO !== "1", "Corre solo con HUMO_028_MENSAJES_VIEJO=1 sobre el Back de develop sin la entrega 2.");
  for (const correo of [PROFESOR_901, COORDINACION_CURSO, DIRECCION_AMB]) {
    for (const vista of [CELULAR, ESCRITORIO]) {
      test(`9 · ${correo.split("@")[0]} a ${vista.width} px: sin entrada, sin botones y sin errores`, async ({ browser, baseURL }) => {
        const c = await contexto(browser, baseURL, vista);
        try {
          const page = await c.newPage();
          const respuestas: string[] = [];
          page.on("response", (r) => {
            if (/\/api\/(conversaciones|avisos)/.test(r.url())) respuestas.push(`${r.status()} ${new URL(r.url()).pathname}`);
          });
          await ingresar(page, correo, /^(Avance del registro( del curso)?|Secciones (de la carrera|del curso)|Mi siguiente paso)$/);
          await expect(campana(page)).toBeVisible();
          await expect(menu(page).getByRole("button", { name: /^Mensajes/ })).toHaveCount(0);
          expect(await nombreDeLaCampana(page)).toBe("Avisos");
          await campana(page).click();
          await expect(page.getByRole("region", { name: "Avisos" })).toBeVisible();
          await expect(page.getByText(/conversaciones? con mensajes sin leer/)).toHaveCount(0);
          await expect(page.getByRole("alert")).toHaveCount(0);
          await campana(page).click();
          // Las pantallas con botón «Escribir»: P7 de la coordinación y P3 del docente.
          if (correo === COORDINACION_CURSO) {
            await menu(page).getByRole("button", { name: /^Avance del registro/ }).click();
            await expect(principal(page).getByRole("heading", { level: 1, name: /^Avance del registro/ })).toBeVisible();
            await expect(principal(page).getByRole("button", { name: /^Escribir a/ })).toHaveCount(0);
          }
          if (correo === PROFESOR_901) {
            await irAMisSecciones(page);
            const tarjeta = principal(page).getByRole("listitem").filter({ hasText: "999003" }).filter({ hasText: "sección 901, 2026-2" });
            await tarjeta.getByRole("button", { name: "Subir export" }).click();
            await expect(page.getByRole("heading", { level: 1, name: "Subir export" })).toBeVisible();
            await expect(page.getByRole("button", { name: "Escribir a la coordinación del curso" })).toHaveCount(0);
          }
          await sinDesplazamientoLateral(page, `Back sin mensajes a ${vista.width} px`);
          expect(respuestas.filter((r) => /^5/.test(r)), "ninguna respuesta 5xx").toEqual([]);
          await capturar(page, `m9_back_sin_mensajes_${correo.split("@")[0]}_${vista.width}.png`);
        } finally {
          await c.close();
        }
      });
    }
  }
});
