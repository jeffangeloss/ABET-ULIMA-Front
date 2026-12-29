// mensajes_sin_leer.feature (US-396) de la spec 028, entrega 2, los escenarios con @delegado_a_vitest: la línea del panel, la tarjeta
// «Mensajes nuevos» de P13, la falla de la ruta 39, el conteo viejo y la campana que baja al leer. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrir,
  abrirP15,
  avisosConChat,
  avisosCon,
  campana,
  chat,
  conDocente,
  coordinacionCurso,
  delDocente,
  documentosDeP13,
  errorJson,
  esperarP13,
  fechaDe,
  filaDeLaLista,
  mensaje,
  numeroDeLaCampana,
  panel,
  profesor902,
  profesorDe,
  R39,
  R40,
  R42,
  recordatorioDe,
  reposo,
  respuestaJson,
  sinExport,
  VENCIDA,
  type Conversacion39,
} from "./comun_mensajes";
import type { Usuario } from "../../src/servicios/tipos";
import type { Manejador } from "../spec022/comun";

const DOS_PENDIENTES = () => [sinExport("999001/902"), sinExport("999002/901")];
const enP13 = (usuario: Usuario, conversaciones: Conversacion39[], n: number, rutas: Record<string, Manejador | Response> = {}, secciones = DOS_PENDIENTES()) =>
  abrir({ usuario, fragmento: "#/siguiente", secciones, rutas: { ...chat({ conversaciones, avisos: avisosConChat(n), hilos: { mia: [mensaje(201, "COORDINACION", "Texto secreto inventado")], 42: [mensaje(201, "PROFESOR", "Texto secreto inventado")] } }), ...rutas } });
const abrirElPanel = async () => {
  await esperarP13();
  fireEvent.click(campana());
  return screen.findByRole("region", { name: "Avisos" });
};
const tarjetaDeMensajes = () => screen.queryByRole("region", { name: "Mensajes nuevos" });
const enlaces = (raiz: HTMLElement) => within(raiz).queryAllByRole("link", { name: /sin leer$/ });

describe("US-396 · Con quién es cada conversación sin leer", () => {
  it.each([
    ["profesor.902", profesor902, [delDocente({ sin_leer: 2 }), delDocente({ asignatura: "999002", secciones: ["901"] })], "Coordinación del curso 999001, 2 mensajes sin leer", "Coordinación del curso 999001"],
    ["coordinacion.curso", coordinacionCurso(), [conDocente(42, ["902"], { sin_leer: 2 }), conDocente(43, ["903"])], "Docente de la sección 902, curso 999001, 2 mensajes sin leer", "Docente de la sección 902"],
  ])("El panel dice con quién es cada conversación sin leer y la abre en «Mensajes» · %s", async (_cuenta, usuario, conversaciones, linea, contraparte) => {
    const { de } = enP13(usuario, conversaciones, 1);
    const region = await abrirElPanel();
    const enlace = await within(region).findByRole("link", { name: linea });
    expect(enlaces(region)).toHaveLength(1);
    expect(enlace).toHaveClass("min-h-11");
    expect(region).not.toHaveTextContent("Texto secreto inventado");
    fireEvent.click(enlace);
    const titulo = await screen.findByRole("heading", { level: 2, name: contraparte });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Mensajes");
    expect(titulo).toHaveFocus();
    expect(panel()).toBeNull();
    expect(window.location.hash).toBe("#/mensajes");
    expect(window.location.href + JSON.stringify(window.history.state)).not.toMatch(/profesor|42/);
    await waitFor(() => expect(de("GET", R40).map(profesorDe)).toEqual([usuario === profesor902 ? null : "42"]));
  });

  it.each(["el panel", "«Mi siguiente paso»"])("Si la lista de conversaciones falla se dice solo cuántas son · %s", async (lugar) => {
    enP13(profesor902, [], 2, { [`GET ${R39}`]: errorJson(500, "Ocurrió un error interno. Intente de nuevo.") });
    const raiz = lugar === "el panel" ? await abrirElPanel() : await waitFor(() => tarjetaDeMensajes() ?? Promise.reject(new Error("sin tarjeta")));
    await reposo();
    expect(within(raiz).getByText("Tiene 2 conversaciones con mensajes sin leer.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(within(raiz).getByRole("link", { name: "Abrir Mensajes" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Mensajes" })).toBeInTheDocument();
  });

  it.each([
    ["trae conversaciones_sin_leer en 0", () => respuestaJson(200, avisosConChat(0, avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })))],
    ["responde 500", () => errorJson(500, "Falla inventada.")],
  ])("Sin conversaciones sin leer no se pide la lista ni sale la tarjeta · %s", async (_respuesta, r34) => {
    const { de } = enP13(profesor902, [], 0, { "GET /api/avisos": r34 });
    await screen.findByRole("article");
    const region = await abrirElPanel();
    await reposo();
    expect(de("GET", R39)).toHaveLength(0);
    expect(document.body).not.toHaveTextContent("Mensajes nuevos");
    expect(region).not.toHaveTextContent(/conversaci/);
  });

  it("La tarjeta «Mensajes nuevos» va al final de «Mi siguiente paso»", async () => {
    const mirar = async () => {
      const article = await screen.findByRole("article");
      const main = screen.getByRole("main");
      return {
        documentos: documentosDeP13(),
        ahora: article.querySelector("[data-marca]")?.textContent,
        principales: Array.from(main.querySelectorAll("button.bg-institucional")).map((b) => b.textContent),
        conteo: document.querySelector("[data-conteo]")?.textContent,
      };
    };
    const sin = enP13(profesor902, [delDocente()], 0);
    await waitFor(() => expect(document.querySelector("[data-conteo]")).not.toBeNull());
    const antes = await mirar();
    expect(antes.documentos).toHaveLength(2);
    sin.unmount();
    enP13(profesor902, [delDocente({ sin_leer: 1 })], 1);
    const enlace = await screen.findByRole("link", { name: "Coordinación del curso 999001, 1 mensaje sin leer" });
    await waitFor(() => expect(document.querySelector("[data-conteo]")).not.toBeNull());
    expect(await mirar()).toEqual(antes);
    const tarjeta = tarjetaDeMensajes()!;
    const ultimo = Array.from(document.querySelectorAll("[data-documento]")).at(-1)!;
    expect(ultimo.compareDocumentPosition(tarjeta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const todas = screen.getByRole("link", { name: "Ver todas mis secciones" });
    expect(tarjeta.compareDocumentPosition(todas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(tarjeta).queryAllByRole("button")).toHaveLength(0);
    expect(tarjeta.textContent).not.toMatch(/\d{2}\/\d{2}\/\d{4}|Ahora/);
    fireEvent.click(enlace);
    expect(await screen.findByRole("heading", { level: 2, name: "Coordinación del curso 999001" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/mensajes");
  });

  it("Leer la conversación baja la campana sin esperar otra carga", async () => {
    let leida = false;
    const { de } = abrirP15({
      usuario: profesor902,
      rutas: {
        ...chat({ conversaciones: [delDocente({ sin_leer: 1 })], hilos: { mia: [mensaje(201, "COORDINACION")] } }),
        "GET /api/avisos": () => respuestaJson(200, avisosConChat(leida ? 0 : 1)),
        [`POST ${R42}`]: () => {
          leida = true;
          return new Response(null, { status: 204 });
        },
      },
    });
    await waitFor(() => expect(numeroDeLaCampana()).toHaveTextContent("1"));
    const antes = de("GET", "/api/avisos").length;
    fireEvent.click(await filaDeLaLista(/^Coordinación del curso 999001/));
    await waitFor(() => expect(numeroDeLaCampana()).toBeNull());
    expect(de("GET", "/api/avisos")).toHaveLength(antes + 1);
  });

  it.each(["el panel", "«Mi siguiente paso»"])("Un conteo viejo se corrige con una sola petición · %s", async (lugar) => {
    // El conteo sigue viejo al entrar y, en el panel, también al abrirlo: solo la petición de la corrección lo trae al día.
    const viejas = lugar === "el panel" ? 2 : 1;
    let pedidas = 0;
    const { de } = enP13(profesor902, [delDocente()], 0, {
      "GET /api/avisos": () => respuestaJson(200, avisosConChat(++pedidas <= viejas ? 1 : 0)),
      // Con la llegada caída P13 no dibuja su tarjeta, así que en el primer caso solo el panel corrige el conteo.
      ...(lugar === "el panel" ? { "GET /api/secciones": errorJson(500, "Falla inventada.") } : {}),
    });
    if (lugar === "el panel") {
      await esperarP13();
      await waitFor(() => expect(numeroDeLaCampana()).toHaveTextContent("1"));
      fireEvent.click(campana());
    }
    await waitFor(() => expect(numeroDeLaCampana()).toBeNull());
    await reposo(100);
    expect(document.body).not.toHaveTextContent(/conversaci[oó]n(es)? con mensajes sin leer/);
    expect(tarjetaDeMensajes()).toBeNull();
    expect(de("GET", R39)).toHaveLength(1);
    // Al entrar, al abrir el panel si es el caso, y una sola vez más.
    expect(de("GET", "/api/avisos")).toHaveLength(lugar === "el panel" ? 3 : 2);
  });
});

describe("US-394 · El nombre de la coordinación, en los dos lugares de US-396", () => {
  it.each(["el panel de avisos", "la tarjeta «Mensajes nuevos»"])("El docente no ve el nombre de la coordinación en ningún lugar · %s", async (lugar) => {
    const conNombre = { ...delDocente({ sin_leer: 1 }), docente: "Coordinadora Inventada", profesor: 77, nombre: "Coordinadora Inventada", correo: "coordinacion.curso@example.invalid" } as Conversacion39;
    enP13(profesor902, [conNombre], 1);
    const raiz = lugar === "el panel de avisos" ? await abrirElPanel() : await screen.findByRole("region", { name: "Mensajes nuevos" });
    expect(await within(raiz).findByRole("link", { name: "Coordinación del curso 999001, 1 mensaje sin leer" })).toBeInTheDocument();
    expect(document.body.innerHTML).not.toMatch(/Coordinadora Inventada|coordinacion\.curso@/);
  });
});

describe("Reglas del conteo que no tienen escenario propio", () => {
  it("Con los documentos caídos el panel igual dice los mensajes sin leer", async () => {
    enP13(profesor902, [delDocente({ sin_leer: 1 })], 1, { "GET /api/secciones": errorJson(500, "Falla inventada.") });
    const region = await abrirElPanel();
    expect(await within(region).findByText("No pudimos cargar sus avisos.")).toBeInTheDocument();
    expect(within(region).getByRole("link", { name: "Coordinación del curso 999001, 1 mensaje sin leer" })).toBeInTheDocument();
    expect(tarjetaDeMensajes()).toBeNull();
  });

  it("Un conteo que sigue viejo tras corregirlo no se pide en un ciclo", async () => {
    const { de } = enP13(profesor902, [delDocente()], 1);
    await esperarP13();
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(2));
    await reposo(150);
    expect(de("GET", "/api/avisos")).toHaveLength(2);
    expect(de("GET", R39)).toHaveLength(1);
    expect(tarjetaDeMensajes()).toBeNull();
  });

  it("Mientras la ruta 39 responde se dice cuántas son, y con una sola en singular", async () => {
    enP13(profesor902, [], 1, { [`GET ${R39}`]: () => new Promise<Response>(() => {}) });
    expect(await screen.findByText("Tiene 1 conversación con mensajes sin leer.")).toBeInTheDocument();
  });

  it("El panel sin documentos y con un mensaje sin leer no dice «No tiene avisos.»", async () => {
    enP13(profesor902, [delDocente({ sin_leer: 1 })], 1, {}, []);
    const region = await abrirElPanel();
    await within(region).findByRole("link", { name: /1 mensaje sin leer$/ });
    await reposo();
    expect(region).not.toHaveTextContent("No tiene avisos.");
  });

  it("Anotar la lectura de un recordatorio conserva las conversaciones en la campana", async () => {
    const base = avisosCon({ fechas: [fechaDe("999001", "CERCA", 3)], recordatorios: [recordatorioDe("999001/902", 14)] });
    enP13(profesor902, [delDocente({ sin_leer: 1 })], 1, { "GET /api/avisos": respuestaJson(200, avisosConChat(1, base)), "POST /api/avisos/lectura": new Response(null, { status: 204 }) });
    await waitFor(() => expect(numeroDeLaCampana()).toHaveTextContent("1"));
    await reposo();
    expect(numeroDeLaCampana()).toHaveTextContent("1");
  });

  it("Un 401 de la ruta 39 pedida desde el panel lleva al ingreso con un solo aviso", async () => {
    const { de } = enP13(profesor902, [], 1, { [`GET ${R39}`]: errorJson(401, VENCIDA) });
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    await reposo(100);
    expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
    expect(de("GET", R39)).toHaveLength(1);
  });
});
