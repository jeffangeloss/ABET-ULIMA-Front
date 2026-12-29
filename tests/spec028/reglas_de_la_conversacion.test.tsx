// Reglas de `pages/mensajes.md` y de la sección 27.7 del contrato que no tienen escenario propio: la sesión vencida, el Back sin chat, los
// estados de P15 y de la conversación, el envío y sus límites. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { botonLegible } from "../../src/componentes/estilos";
import { epocaDeLosDatos } from "../../src/servicios/api";
import {
  AJENA,
  tarjetaDelCurso,
  abrir,
  abrirP15,
  abrirP3,
  abrirP7ConChat,
  avisosConChat,
  AVISOS_VACIOS,
  campoDelMensaje,
  chat,
  conDocente,
  conversacionAbierta,
  conversacionDelDocente,
  coordinacionCurso,
  delDocente,
  DOS_MENSAJES,
  entradaMensajes,
  errorJson,
  escribir,
  esperarP13,
  filaDeLaLista,
  mensaje,
  parametro,
  profesor902,
  pulsarEnviar,
  R39,
  R40,
  R42,
  reposo,
  respuestaJson,
  sinExport,
  VENCIDA,
} from "./comun_mensajes";
import { tardia } from "../spec022/comun";

const alIngreso = () => screen.findByRole("heading", { level: 1, name: "Ingreso" });
const cuerpo = (init: RequestInit | undefined) => JSON.parse(String(init?.body));
const principales = () => Array.from(document.querySelectorAll<HTMLElement>("main button")).filter((b) => b.className.startsWith(botonLegible));

describe("La sesión vencida en las rutas 39 a 42 lleva al ingreso", () => {
  it.each([
    ["39", `GET ${R39}`],
    ["40", `GET ${R40}`],
    ["41", `POST ${R40}`],
    ["42", `POST ${R42}`],
  ])("Un 401 de la ruta %s lleva al ingreso con un solo aviso y sin ciclo", async (ruta, clave) => {
    const [metodo, camino] = clave.split(" ");
    const { de } = abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [delDocente({ sin_leer: 1 })], hilos: { mia: [mensaje(201, "COORDINACION")] } }), [clave]: errorJson(401, VENCIDA) } });
    if (ruta !== "39") fireEvent.click(await filaDeLaLista(/^Coordinación del curso 999001/));
    if (ruta === "41") {
      await screen.findByRole("log");
      escribir("Texto inventado");
      pulsarEnviar();
    }
    await alIngreso();
    await reposo(100);
    expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
    expect(de(metodo, camino)).toHaveLength(1);
    expect(conversacionAbierta()).toBeNull();
  });
});

describe("US-394 · Con un Back sin estas rutas todo se ve como hoy (FR-383)", () => {
  it.each([
    ["200 sin conversaciones_sin_leer · Subir export", () => respuestaJson(200, AVISOS_VACIOS), "P3"],
    ["200 sin conversaciones_sin_leer · P7", () => respuestaJson(200, AVISOS_VACIOS), "P7"],
    ["404 · Subir export", () => errorJson(404, "Not Found"), "P3"],
    ["404 · P7", () => errorJson(404, "Not Found"), "P7"],
  ])("Un Back sin mensajes no muestra la entrada ni los botones · %s", async (_caso, r34, lugar) => {
    const rutas = { "GET /api/avisos": r34 };
    const { de } = lugar === "P3" ? await abrirP3({ usuario: profesor902, rutas }) : abrirP7ConChat([conDocente(42, ["902"])], rutas);
    if (lugar === "P7") await tarjetaDelCurso();
    await waitFor(() => expect(de("GET", "/api/avisos").length).toBeGreaterThan(0));
    await reposo();
    expect(entradaMensajes()).toBeNull();
    expect(screen.queryByRole("button", { name: /^Escribir/ })).toBeNull();
    expect(de("GET", R39)).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Una falla de la ruta 34 no esconde la entrada", async () => {
    abrir({ usuario: profesor902, secciones: [sinExport("999001/902")], rutas: { ...chat({ conversaciones: [delDocente()] }), "GET /api/avisos": errorJson(500, "Falla inventada.") } });
    await esperarP13();
    await waitFor(() => expect(entradaMensajes()).not.toBeNull());
  });
});

describe("Los estados de P15 y de la conversación", () => {
  const sinConversaciones = "No tiene conversaciones en este periodo.";
  const ayudaDocente = "Cuando su curso tenga coordinación, podrá escribirle desde aquí.";
  const ayudaCoordinacion = "Aquí aparece cada docente que dicta una sección de sus cursos y tiene su cuenta activa. Las secciones que dicta usted no abren una conversación.";

  it.each([
    ["solo dicta", profesor902, ayudaDocente, ayudaCoordinacion],
    ["solo coordina", coordinacionCurso(["999001"], false), ayudaCoordinacion, ayudaDocente],
    ["coordina y dicta", coordinacionCurso(["999001"], true), ayudaCoordinacion, ayudaDocente],
  ])("La lista vacía explica quién aparece si la cuenta %s", async (_cuenta, usuario, ayuda, otraAyuda) => {
    const { de } = abrirP15({ usuario, rutas: chat({ conversaciones: [] }) });
    const principal = await screen.findByText(sinConversaciones);
    expect(principal.nextElementSibling).toHaveTextContent(ayuda);
    expect(principal.nextElementSibling?.tagName).toBe("P");
    expect(screen.queryByText(otraAyuda)).toBeNull();
    expect(within(screen.getByRole("main")).queryByRole("button")).toBeNull();
    expect(de("GET", R39)).toHaveLength(1);
  });

  it.each([
    ["docente", profesor902, delDocente()],
    ["coordinación", coordinacionCurso(), conDocente(42, ["902"])],
  ])("La lista con conversaciones no muestra los textos del estado vacío · %s", async (_cuenta, usuario, conversacion) => {
    abrirP15({ usuario, rutas: chat({ conversaciones: [conversacion] }) });
    await screen.findByRole("list", { name: "Mensajes" });
    for (const texto of [sinConversaciones, ayudaDocente, ayudaCoordinacion]) {
      expect(screen.queryByText(texto)).toBeNull();
    }
  });

  it("La lista no muestra los textos del estado vacío mientras carga", async () => {
    const respuesta = tardia<Response>();
    abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [] }), [`GET ${R39}`]: () => respuesta.promesa } });
    await within(await screen.findByRole("main")).findByRole("status", { busy: true });
    for (const texto of [sinConversaciones, ayudaDocente, ayudaCoordinacion]) {
      expect(screen.queryByText(texto)).toBeNull();
    }
    respuesta.soltar(respuestaJson(200, { conversaciones: [] }));
    await screen.findByText(sinConversaciones);
  });

  it.each([404, 500])("Un %i de la ruta 39 dice la falla y permite pedirla otra vez", async (estado) => {
    let falla = true;
    const base = chat({ conversaciones: [delDocente()] });
    const { de } = abrirP15({ usuario: profesor902, rutas: { ...base, [`GET ${R39}`]: () => (falla ? errorJson(estado, "Falla inventada.") : respuestaJson(200, { conversaciones: [delDocente()] })) } });
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar sus conversaciones.");
    for (const texto of [sinConversaciones, ayudaDocente, ayudaCoordinacion]) {
      expect(screen.queryByText(texto)).toBeNull();
    }
    falla = false;
    fireEvent.click(screen.getByRole("button", { name: "Volver a cargar las conversaciones" }));
    expect(await filaDeLaLista("Coordinación del curso 999001")).toBeInTheDocument();
    expect(de("GET", R39)).toHaveLength(2);
  });

  it("La fila sin leer dice «Mensaje nuevo» y su cuenta, y al leer se quita", async () => {
    abrirP15({ usuario: coordinacionCurso(), rutas: chat({ conversaciones: [conDocente(42, ["902"], { sin_leer: 2, ultimo_en: "2026-12-24T09:40:00-05:00" }), conDocente(43, [], { puede_escribir: false })], hilos: { 42: [mensaje(201, "PROFESOR"), mensaje(202, "PROFESOR")] } }) });
    const fila = await filaDeLaLista("Docente de la sección 902, curso 999001, 2 mensajes sin leer");
    expect(fila).toHaveTextContent("Mensaje nuevo");
    expect(fila).toHaveTextContent("24/12/2026 09:40");
    expect(await filaDeLaLista("Docente que ya no dicta el curso")).not.toHaveTextContent("Mensaje nuevo");
    fireEvent.click(fila);
    await waitFor(() => expect(fila).not.toHaveTextContent("Mensaje nuevo"));
  });

  it.each([
    ["con nombre", "Docente Inventado Tres", "Docente Inventado Tres"],
    ["sin nombre", null, "Docente que ya no dicta el curso"],
  ])("El docente que ya no dicta el curso sale con su nombre si la ruta 39 lo trae · %s", async (_caso, docente, contraparte) => {
    abrirP15({ usuario: coordinacionCurso(), rutas: chat({ conversaciones: [conDocente(43, [], { docente, puede_escribir: false })] }) });
    fireEvent.click(await filaDeLaLista(contraparte));
    expect(await screen.findByRole("heading", { level: 2, name: contraparte })).toBeInTheDocument();
  });

  it("El divisor «Mensajes nuevos» va dentro del primero sin leer y sigue ahí al marcar la lectura", async () => {
    const lectura = tardia<Response>();
    abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [delDocente({ sin_leer: 1 })], hilos: { mia: [mensaje(201, "COORDINACION"), mensaje(202, "PROFESOR"), mensaje(203, "COORDINACION")] } }), [`POST ${R42}`]: () => lectura.promesa } });
    fireEvent.click(await filaDeLaLista(/1 mensaje sin leer$/));
    const divisor = await within(await screen.findByRole("log")).findByText("Mensajes nuevos");
    expect(divisor.closest("li")).toHaveAttribute("data-mensaje", "203");
    lectura.soltar(new Response(null, { status: 204 }));
    await waitFor(() => expect(screen.queryByText("Mensaje nuevo")).toBeNull());
    await reposo();
    expect(screen.getByText("Mensajes nuevos").closest("li")).toHaveAttribute("data-mensaje", "203");
  });

  it("Marca la lectura hasta el último mensaje visto sin vaciar la memoria del Front y sin repetirla", async () => {
    const { de } = await conversacionDelDocente();
    await waitFor(() => expect(de("POST", R42)).toHaveLength(1));
    const epoca = epocaDeLosDatos();
    expect(cuerpo(de("POST", R42)[0].init)).toEqual({ hasta: 202 });
    escribir("Otro texto inventado");
    pulsarEnviar();
    await within(screen.getByRole("log")).findByText("Otro texto inventado");
    await reposo();
    expect(epocaDeLosDatos()).toBe(epoca);
    expect(de("POST", R42)).toHaveLength(1);
  });

  it.each([422, 500])("Un %i de la ruta 42 no se dice, conserva lo leído y no se repite en un ciclo", async (estado) => {
    const { de } = await conversacionDelDocente({ [`POST ${R42}`]: errorJson(estado, "Falla inventada.") });
    await waitFor(() => expect(de("POST", R42)).toHaveLength(1));
    await reposo();
    expect(de("POST", R42)).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("¿Puede revisar la sección 902?")).toBeInTheDocument();
  });

  it("Un 403 de la ruta 42 limpia la conversación", async () => {
    // El 403 llega enseguida y quita la lista de mensajes, así que aquí no se espera por ella.
    const { de } = abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } }), [`POST ${R42}`]: errorJson(403, AJENA) } });
    fireEvent.click(await filaDeLaLista("Coordinación del curso 999001"));
    expect(await screen.findByRole("alert")).toHaveTextContent(AJENA);
    expect(de("POST", R42)).toHaveLength(1);
    expect(screen.queryByText("¿Puede revisar la sección 902?")).toBeNull();
  });

  it("Una conversación sin mensajes lo dice y ofrece el campo", async () => {
    abrirP15({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente()] }) });
    fireEvent.click(await filaDeLaLista("Coordinación del curso 999001"));
    expect(await screen.findByText("Todavía no hay mensajes.")).toBeInTheDocument();
    expect(campoDelMensaje()).toBeInTheDocument();
  });

  it.each([404, 500])("Un %i de la ruta 40 dice la falla, conserva el texto y permite volver a cargar", async (estado) => {
    let falla = true;
    const base = chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } });
    const leer = base[`GET ${R40}`] as (url: URL, init: undefined) => Response;
    abrirP15({ usuario: profesor902, rutas: { ...base, [`GET ${R40}`]: (url) => (falla ? errorJson(estado, "Not Found") : leer(url, undefined)) } });
    fireEvent.click(await filaDeLaLista("Coordinación del curso 999001"));
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    escribir("Borrador inventado");
    falla = false;
    fireEvent.click(screen.getByRole("button", { name: "Volver a cargar los mensajes" }));
    expect(await screen.findByText("Sí, la reviso hoy.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(campoDelMensaje()).toHaveValue("Borrador inventado");
  });

  it.each([
    ["el docente en un curso sin coordinación", profesor902, delDocente({ puede_escribir: false }), "Coordinación del curso 999001", "El curso no tiene coordinación en este periodo."],
    ["la coordinación con quien dejó el curso", coordinacionCurso(), conDocente(43, [], { puede_escribir: false }), "Docente que ya no dicta el curso", "El docente ya no dicta este curso en el periodo."],
  ])("Sin permiso de escribir se lee sin campo · %s", async (_caso, usuario, conversacion, contraparte, texto) => {
    abrirP15({ usuario, rutas: { ...chat({ conversaciones: [conversacion] }), [`GET ${R40}`]: respuestaJson(200, { mensajes: DOS_MENSAJES(), hay_mas: false, puede_escribir: false }) } });
    fireEvent.click(await filaDeLaLista(contraparte));
    expect(await screen.findByText("Sí, la reviso hoy.")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(texto);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar mensaje" })).toBeNull();
  });
});

describe("El envío", () => {
  it.each([
    ["vacío", ""],
    ["de solo espacios", "   \n "],
    ["de 1001 caracteres", "a".repeat(1001)],
  ])("Un texto %s no sale y dice el límite junto al campo", async (_caso, texto) => {
    const { de } = await conversacionDelDocente();
    escribir(texto);
    pulsarEnviar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Escriba un mensaje de 1 a 1000 caracteres.");
    expect(campoDelMensaje()).toHaveValue(texto);
    expect(de("POST", R40)).toHaveLength(0);
  });

  it("El contador cuenta puntos de código, como el Back", async () => {
    await conversacionDelDocente();
    escribir("a\u0301😀");
    expect(screen.getByText("2 de 1000")).toBeInTheDocument();
  });

  it("Un reintento del mismo texto repite la clave de envío y un texto editado lleva otra", async () => {
    const { de } = await conversacionDelDocente({ [`POST ${R40}`]: errorJson(500, "Falla inventada.") });
    escribir("Texto inventado");
    for (const n of [1, 2, 3]) {
      if (n === 3) escribir("Texto inventado y editado");
      pulsarEnviar();
      await waitFor(() => expect(de("POST", R40)).toHaveLength(n));
      await screen.findByRole("button", { name: "Enviar mensaje" });
    }
    const claves = de("POST", R40).map((l) => cuerpo(l.init).clave_envio);
    expect(claves[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(claves[1]).toBe(claves[0]);
    expect(claves[2]).not.toBe(claves[0]);
  });

  it("Tras el 409 de una clave ya usada el mismo texto sale con otra clave", async () => {
    const { de } = await conversacionDelDocente({ [`POST ${R40}`]: errorJson(409, "Ese envío ya se usó con otro mensaje. Escriba el mensaje otra vez.") });
    escribir("Texto inventado");
    pulsarEnviar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Ese envío ya se usó con otro mensaje.");
    pulsarEnviar();
    await waitFor(() => expect(de("POST", R40)).toHaveLength(2));
    const [a, b] = de("POST", R40).map((l) => cuerpo(l.init).clave_envio);
    expect(b).not.toBe(a);
  });

  it("Mientras responde dice «Enviando», un segundo envío no sale, y al terminar el campo queda vacío y con el foco", async () => {
    const lenta = tardia<Response>();
    const { de } = await conversacionDelDocente({ [`POST ${R40}`]: () => lenta.promesa });
    escribir("Texto inventado");
    fireEvent.keyDown(campoDelMensaje(), { key: "Enter", ctrlKey: true });
    const boton = await screen.findByRole("button", { name: "Enviando" });
    expect(boton).toBeDisabled();
    fireEvent.keyDown(campoDelMensaje(), { key: "Enter", metaKey: true });
    expect(de("POST", R40)).toHaveLength(1);
    lenta.soltar(respuestaJson(201, mensaje(203, "PROFESOR", "Texto inventado")));
    await screen.findByRole("button", { name: "Enviar mensaje" });
    expect(campoDelMensaje()).toHaveValue("");
    expect(campoDelMensaje()).toHaveFocus();
  });

  it("Un mensaje de la otra parte anterior al recién enviado no se pierde", async () => {
    const hilos = { mia: DOS_MENSAJES() };
    const { de } = await conversacionDelDocente({}, hilos);
    await screen.findByText("Sí, la reviso hoy.");
    hilos.mia.push(mensaje(203, "COORDINACION", "Llegó antes del envío."));
    escribir("Texto inventado");
    pulsarEnviar();
    expect(await screen.findByText("Llegó antes del envío.")).toBeInTheDocument();
    expect(parametro(de("GET", R40).at(-1)!, "desde")).toBe("202");
    expect(within(screen.getByRole("log")).getAllByText("Texto inventado")).toHaveLength(1);
  });
});

describe("P7 con una conversación abierta", () => {
  it("«Enviar mensaje» es el único Primary button, y la confirmación del envío y la conversación no conviven", async () => {
    abrirP7ConChat([conDocente(42, ["902"]), conDocente(43, ["903"])], {
      "GET /api/recordatorios": respuestaJson(200, { fecha_limite: null, secciones: ["902", "903"].map((numero, i) => ({ seccion_id: 42 + i, numero, pendiente: true, docentes: 1, recordada_hoy: false, ultimo: null })) }),
    });
    const enviarATodas = await screen.findByRole("button", { name: "Enviar recordatorio a 2 secciones" });
    fireEvent.click(enviarATodas);
    expect(screen.getByText("Se envía un recordatorio a los docentes de 2 secciones.")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Escribir al docente de la sección 902" }));
    expect(screen.queryByText("Se envía un recordatorio a los docentes de 2 secciones.")).toBeNull();
    await screen.findByText("Todavía no hay mensajes.");
    expect(principales().map((b) => b.textContent)).toEqual(["Enviar mensaje"]);
    fireEvent.click(enviarATodas);
    expect(conversacionAbierta()).toBeNull();
    expect(screen.getByText("Se envía un recordatorio a los docentes de 2 secciones.")).toBeInTheDocument();
  });

  it("El filtro que oculta la fila cierra su conversación y no vuelve al mostrarla", async () => {
    abrirP7ConChat([conDocente(43, ["903"])]);
    fireEvent.click(await screen.findByRole("button", { name: "Escribir al docente de la sección 903" }));
    expect(conversacionAbierta()).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Faltan (1)" }));
    expect(conversacionAbierta()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Todas (3)" }));
    expect(conversacionAbierta()).toBeNull();
  });
});

describe("El conteo de la ruta 34", () => {
  it("Un conversaciones_sin_leer de otra forma se trata como una falla y no inventa un cero", async () => {
    abrir({ usuario: profesor902, secciones: [sinExport("999001/902")], rutas: { ...chat({ conversaciones: [] }), "GET /api/avisos": respuestaJson(200, { ...avisosConChat(3), conversaciones_sin_leer: null }) } });
    await esperarP13();
    await waitFor(() => expect(entradaMensajes()).not.toBeNull());
    expect(screen.getByRole("button", { name: "Avisos" })).toBeInTheDocument();
  });
});
