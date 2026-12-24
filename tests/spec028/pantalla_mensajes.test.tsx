// pantalla_mensajes.feature (US-394) y cambio_de_personas.feature (US-397) de la spec 028, entrega 2, los escenarios con @delegado_a_vitest
// que no dependen del reloj ni de la campana. Las respuestas copian la sección 27 del contrato. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrir,
  abrirP15,
  abrirP3,
  abrirP4Rechazada,
  abrirP7ConChat,
  AJENA,
  AVISO_DE_PRIVACIDAD,
  avanceConR17,
  CABECERA,
  campoDelMensaje,
  chat,
  conDocente,
  conversacionAbierta,
  conversacionDelDocente,
  coordinacionCurso,
  delDocente,
  direccionAmb,
  DOS_MENSAJES,
  entradaMensajes,
  errorJson,
  escribir,
  esperarP13,
  filaDe,
  filaDeLaLista,
  mensaje,
  parametro,
  profesor902,
  profesorDe,
  pulsarEnviar,
  R17_SIN_CARGA,
  R39,
  R40,
  reposo,
  respuestaJson,
  sinExport,
  tarjetaDelCurso,
  type Conversacion39,
} from "./comun_mensajes";
import { tardia } from "../spec022/comun";

const TRES_DOCENTES = () => [conDocente(41, ["901"], { docente: "Docente Inventado Uno" }), conDocente(42, ["902"]), conDocente(43, ["903"])];
const botonesDeEscribir = () => screen.queryAllByRole("button", { name: /^Escribir (a|al) / });
const SIN_IDENTIDADES = /@|\b4[1-9]\b|usuario_id/;
const guardado = () => [...Object.keys(window.localStorage), ...Object.keys(window.sessionStorage)];

describe("US-394 · La pantalla «Mensajes»", () => {
  it.each([
    ["profesor.902 · «Coordinación del curso 999001»", profesor902, [delDocente()], "Coordinación del curso 999001"],
    ["coordinacion.curso · el nombre del docente que tiene nombre", coordinacionCurso(), TRES_DOCENTES(), "Docente Inventado Uno"],
    ["coordinacion.curso · «Docente de la sección 903» si no tiene nombre", coordinacionCurso(), TRES_DOCENTES(), "Docente de la sección 903"],
  ])("Cada cuenta ve sus conversaciones con el nombre que le corresponde · %s", async (_caso, usuario, conversaciones, contraparte) => {
    abrir({ usuario, secciones: [sinExport("999001/902")], rutas: chat({ conversaciones }) });
    await esperarP13();
    fireEvent.click(await waitFor(() => entradaMensajes() ?? Promise.reject(new Error("sin entrada"))));
    expect(await screen.findByRole("heading", { level: 1, name: "Mensajes" })).toBeInTheDocument();
    expect(await filaDeLaLista(contraparte)).toHaveTextContent(contraparte);
    expect(window.location.hash).toBe("#/mensajes");
  });

  it("El aviso de privacidad está siempre a la vista junto al campo", async () => {
    await conversacionDelDocente();
    escribir("Texto largo inventado. ".repeat(40));
    const aviso = screen.getByRole("note");
    expect(aviso).toHaveTextContent(AVISO_DE_PRIVACIDAD);
    expect(campoDelMensaje().getAttribute("aria-describedby")!.split(" ")).toContain(aviso.id);
    expect(campoDelMensaje()).not.toHaveAttribute("placeholder");
    expect(campoDelMensaje()).not.toHaveAttribute("maxlength");
  });

  it.each([
    [422, "El mensaje no puede llevar códigos ni correos. Escríbalo sin datos de estudiantes."],
    [429, "Envió muchos mensajes seguidos. Espere un minuto."],
    [500, "Ocurrió un error interno. Intente de nuevo."],
  ])("Un mensaje rechazado conserva el texto en el campo · %i", async (estado, detalle) => {
    await conversacionDelDocente({ [`POST ${R40}`]: errorJson(estado, detalle) });
    escribir("Mensaje inventado que se rechaza");
    pulsarEnviar();
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(detalle);
    expect(campoDelMensaje()).toHaveValue("Mensaje inventado que se rechaza");
    expect(campoDelMensaje()).toHaveAccessibleDescription(expect.stringContaining(detalle));
    expect(campoDelMensaje()).toHaveFocus();
    expect(within(screen.getByRole("log")).queryByText("Mensaje inventado que se rechaza")).toBeNull();
  });

  it("El texto se muestra como texto", async () => {
    const texto = "<b>hola</b> https://example.invalid";
    await conversacionDelDocente({}, { mia: [mensaje(201, "COORDINACION", texto)] });
    const log = screen.getByRole("log");
    expect(within(log).getByText(texto)).toBeInTheDocument();
    expect(log.querySelector("b, a")).toBeNull();
  });

  it("El navegador no guarda los mensajes durante la sesión ni al cerrarla", async () => {
    let quien = profesor902;
    await conversacionDelDocente({
      "GET /api/sesion": () => respuestaJson(200, quien),
      "POST /api/sesion": () => respuestaJson(200, quien),
      "DELETE /api/sesion": new Response(null, { status: 204 }),
    });
    escribir("Mensaje inventado enviado");
    pulsarEnviar();
    expect(await within(screen.getByRole("log")).findByText("Mensaje inventado enviado")).toBeInTheDocument();
    escribir("Borrador inventado");
    expect(guardado()).toEqual([]);
    expect(window.location.href).not.toMatch(/inventado/i);
    expect(JSON.stringify(window.history.state)).not.toMatch(/inventado/i);
    fireEvent.click(screen.getByRole("button", { name: "Salir" }));
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    expect(guardado()).toEqual([]);
    quien = { ...profesor902, correo: "profesor.901@example.invalid" };
    fireEvent.change(screen.getByLabelText(/correo/i), { target: { value: quien.correo } });
    fireEvent.change(screen.getByLabelText(/^Contraseña/), { target: { value: "clave-inventada" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    await esperarP13();
    expect(conversacionAbierta()).toBeNull();
    expect(document.body.textContent).not.toMatch(/Mensaje inventado enviado|Borrador inventado|Sí, la reviso hoy/);
  });

  it("Una cuenta sin conversaciones posibles no ve la entrada del menú", async () => {
    const { de } = abrirP15({ usuario: direccionAmb, rutas: chat({ conversaciones: [] }) });
    await esperarP13();
    await waitFor(() => expect(de("GET", "/api/avisos").length).toBeGreaterThan(0));
    await reposo();
    expect(entradaMensajes()).toBeNull();
    expect(window.location.hash).toBe("#/siguiente");
    expect(de("GET", R39)).toHaveLength(0);
  });

  it("«Ver mensajes anteriores» suma los que faltan sin perder el lugar", async () => {
    const hilo = Array.from({ length: 70 }, (_, i) => mensaje(i + 1, i % 2 === 0 ? "COORDINACION" : "PROFESOR"));
    const { de } = await conversacionDelDocente({}, { mia: hilo });
    const log = screen.getByRole("log");
    await within(log).findByText("Texto inventado 70.");
    expect(within(log).queryByText("Texto inventado 20.")).toBeNull();
    // jsdom no mide: el alto de la lista sale del número de mensajes, 100 px cada uno.
    Object.defineProperty(log, "scrollHeight", { configurable: true, get: () => log.querySelectorAll("[data-mensaje]").length * 100 });
    log.scrollTop = 30;
    fireEvent.click(screen.getByRole("button", { name: "Ver mensajes anteriores" }));
    expect(await within(log).findByText("Texto inventado 1.")).toBeInTheDocument();
    expect(parametro(de("GET", R40).at(-1)!, "antes")).toBe("21");
    expect(Array.from(log.querySelectorAll<HTMLElement>("[data-mensaje]")).map((m) => Number(m.dataset.mensaje))).toEqual(hilo.map((m) => m.mensaje_id));
    expect(log.scrollTop).toBe(30 + 20 * 100);
    expect(screen.queryByRole("button", { name: "Ver mensajes anteriores" })).toBeNull();
  });

  it("Dos docentes sin nombre de la misma sección se distinguen", async () => {
    abrirP15({ usuario: coordinacionCurso(), rutas: chat({ conversaciones: [conDocente(43, ["903"]), conDocente(44, ["903"])] }) });
    expect(await filaDeLaLista("Docente 1 de la sección 903")).toBeInTheDocument();
    expect(await filaDeLaLista("Docente 2 de la sección 903")).toBeInTheDocument();
    expect(screen.getByRole("main").innerHTML).not.toMatch(/@/);
    expect(screen.getByRole("main").textContent).not.toMatch(SIN_IDENTIDADES);
  });

  it.each(["40", "41"])("Perder el acceso limpia la conversación · la ruta %s", async (ruta) => {
    let sinAcceso = false;
    const base = chat({ conversaciones: [delDocente()], hilos: { mia: [...Array.from({ length: 60 }, (_, i) => mensaje(i + 1, "COORDINACION"))] } });
    const leer = base[`GET ${R40}`] as (url: URL, init: undefined) => Response;
    await conversacionDelDocente({ ...base, [`GET ${R40}`]: (url) => (sinAcceso ? errorJson(403, AJENA) : leer(url, undefined)), [`POST ${R40}`]: errorJson(403, AJENA) });
    await screen.findByText("Texto inventado 60.");
    escribir("Borrador inventado");
    sinAcceso = true;
    if (ruta === "40") fireEvent.click(screen.getByRole("button", { name: "Ver mensajes anteriores" }));
    else pulsarEnviar();
    expect(await screen.findByRole("alert")).toHaveTextContent(AJENA);
    expect(screen.queryByText(/Texto inventado/)).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Escriba su mensaje" })).toBeNull();
    expect(document.body.innerHTML).not.toContain("Borrador inventado");
  });

  it("Una respuesta tardía de otra conversación se descarta", async () => {
    const lenta = tardia<Response>();
    const base = chat({ conversaciones: TRES_DOCENTES(), hilos: { 43: [mensaje(301, "PROFESOR", "Texto de la 903.")] } });
    const leer = base[`GET ${R40}`] as (url: URL, init: undefined) => Response;
    abrirP15({ usuario: coordinacionCurso(), rutas: { ...base, [`GET ${R40}`]: (url) => (url.searchParams.get("profesor") === "42" ? lenta.promesa : leer(url, undefined)) } });
    fireEvent.click(await filaDeLaLista("Docente de la sección 902"));
    fireEvent.click(await filaDeLaLista("Docente de la sección 903"));
    expect(await screen.findByText("Texto de la 903.")).toBeInTheDocument();
    lenta.soltar(respuestaJson(200, { mensajes: [mensaje(201, "PROFESOR", "Texto de la 902.")], hay_mas: false, puede_escribir: true }));
    await reposo();
    expect(screen.queryByText("Texto de la 902.")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Docente de la sección 903" })).toBeInTheDocument();
  });

  const LUGARES = {
    "Subir export de la 902": () => abrirP3({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } }) }),
    "Resultado de la carga de la 902": () => abrirP4Rechazada({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } }) }),
    "la fila de la 903 en P7": () => Promise.resolve(abrirP7ConChat(TRES_DOCENTES(), {}, { 43: DOS_MENSAJES() })),
  };
  it.each([
    ["Subir export de la 902", "Escribir a la coordinación del curso", "Subir export"],
    ["Resultado de la carga de la 902", "Escribir a la coordinación del curso", "Resultado de la carga"],
    ["la fila de la 903 en P7", "Escribir al docente de la sección 903", "Avance del registro"],
  ] as const)("La conversación se abre también en la sección y en P7 · %s", async (lugar, boton, titulo) => {
    const { de } = await LUGARES[lugar]();
    const abre = await screen.findByRole("button", { name: boton });
    expect(de("GET", R40)).toHaveLength(0);
    abre.focus();
    fireEvent.click(abre);
    expect(await screen.findByText("Sí, la reviso hoy.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(titulo);
    expect(screen.getByRole("note")).toHaveTextContent(AVISO_DE_PRIVACIDAD);
    expect(campoDelMensaje()).toBeInTheDocument();
    expect(screen.getByText(CABECERA)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Enviar mensaje" })).toHaveLength(1);
    expect(within(conversacionAbierta()!).getByRole("heading", { level: 2 })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Cerrar la conversación" }));
    expect(conversacionAbierta()).toBeNull();
    expect(screen.getByRole("button", { name: boton })).toHaveFocus();
  });

  it.each([
    ["direccion.amb · P7 con el curso 999001", () => Promise.resolve(abrir({ usuario: direccionAmb, fragmento: "#/avance", avance: avanceConR17({ "999001/902": ["SIN_CARGA", R17_SIN_CARGA] }), rutas: { ...chat({ conversaciones: [] }) } })), /999001/],
    ["coordinacion.curso · el resultado de la carga de la 903, que no dicta", () => abrirP4Rechazada({ usuario: coordinacionCurso(), rutas: chat({ conversaciones: TRES_DOCENTES() }) }, "999001/903"), /Constancia/],
    ["profesor.902 · el resultado de una carga de un periodo anterior", () => abrirP4Rechazada({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente()] }) }, "999001/902", "2026-1"), /Constancia/],
  ])("La conversación no se ofrece a quien no es parte · %s", async (_caso, abrirLugar, propio) => {
    await abrirLugar();
    expect((await within(screen.getByRole("main")).findAllByText(propio)).length).toBeGreaterThan(0);
    await reposo();
    expect(botonesDeEscribir()).toHaveLength(0);
    expect(screen.queryByRole("alert")?.textContent ?? "").not.toMatch(/conversaci|mensajes/i);
  });

  it("Una sección con dos docentes trae un botón por docente en P7", async () => {
    abrirP7ConChat([conDocente(42, ["903"], { docente: "Docente Inventado Dos" }), conDocente(43, ["903"])]);
    const curso = await tarjetaDelCurso();
    await screen.findByRole("button", { name: "Escribir a Docente Inventado Dos" });
    const fila = filaDe(curso, "903");
    expect(within(fila).getAllByRole("button", { name: /^Escribir/ }).map((b) => b.textContent)).toEqual(["Escribir a Docente Inventado Dos", "Escribir al docente de la sección 903"]);
    expect(fila.innerHTML).not.toMatch(/@/);
    expect(fila.textContent).not.toMatch(SIN_IDENTIDADES);
  });

  const CON_NOMBRE = () => ({ ...delDocente({ sin_leer: 1 }), docente: "Coordinadora Inventada", profesor: 77, nombre: "Coordinadora Inventada", correo: "coordinacion.curso@example.invalid" }) as Conversacion39;
  it.each([
    ["«Mensajes»", () => abrirP15({ usuario: profesor902, rutas: chat({ conversaciones: [CON_NOMBRE()], hilos: { mia: DOS_MENSAJES() } }) }), /^Coordinación del curso 999001/],
    ["la conversación en Subir export", () => abrirP3({ usuario: profesor902, rutas: chat({ conversaciones: [CON_NOMBRE()], hilos: { mia: DOS_MENSAJES() } }) }), "Escribir a la coordinación del curso"],
    ["la conversación en el resultado de la carga", () => abrirP4Rechazada({ usuario: profesor902, rutas: chat({ conversaciones: [CON_NOMBRE()], hilos: { mia: DOS_MENSAJES() } }) }), "Escribir a la coordinación del curso"],
  ])("El docente no ve el nombre de la coordinación en ningún lugar · %s", async (_lugar, abrirLugar, boton) => {
    const { de } = await abrirLugar();
    fireEvent.click(await screen.findByRole("button", { name: boton }));
    expect(await screen.findByRole("heading", { level: 2, name: "Coordinación del curso 999001" })).toBeInTheDocument();
    await screen.findByText("Sí, la reviso hoy.");
    const main = screen.getByRole("main").innerHTML;
    expect(main).not.toMatch(/Coordinadora Inventada|coordinacion\.curso@/);
    expect(de("GET", R40).map(profesorDe)).toEqual(de("GET", R40).map(() => null));
  });

  const OTRO_CURSO = () => respuestaJson(200, { conversaciones: [delDocente({ asignatura: "999002" })] });
  const OTRO_CURSO_COORDINA = () => respuestaJson(200, { conversaciones: [conDocente(41, ["901"], { asignatura: "999002" })] });
  const CAIDA = () => errorJson(500, "Ocurrió un error interno. Intente de nuevo.");
  it.each([
    ["responde 500 · Subir export de la 902", () => abrirP3({ usuario: profesor902, rutas: { ...chat({ conversaciones: [] }), [`GET ${R39}`]: CAIDA() } })],
    ["responde 500 · el resultado de la carga de la 902", () => abrirP4Rechazada({ usuario: profesor902, rutas: { ...chat({ conversaciones: [] }), [`GET ${R39}`]: CAIDA() } })],
    ["responde 500 · P7", () => Promise.resolve(abrirP7ConChat([], { [`GET ${R39}`]: CAIDA() }))],
    ["trae solo parejas de otro curso · el resultado de la carga de la 902", () => abrirP4Rechazada({ usuario: profesor902, rutas: { ...chat({ conversaciones: [] }), [`GET ${R39}`]: OTRO_CURSO() } })],
    ["trae solo parejas de otro curso · P7", () => Promise.resolve(abrirP7ConChat([], { [`GET ${R39}`]: OTRO_CURSO_COORDINA() }))],
  ])("Sin la pareja en la lista la pantalla sigue igual y sin el botón · %s", async (_caso, abrirLugar) => {
    const { de } = await abrirLugar();
    await waitFor(() => expect(de("GET", R39)).toHaveLength(1));
    await reposo();
    expect(botonesDeEscribir()).toHaveLength(0);
    // La constancia rechazada de P4 trae sus propios avisos: aquí solo se mira que ninguno hable del chat.
    expect(document.body.textContent).not.toMatch(/No pudimos cargar|Ocurrió un error interno/);
    expect(de("GET", R40)).toHaveLength(0);
  });
});

describe("US-397 · Qué pasa si cambia la coordinación o el docente", () => {
  it("La pantalla avisa que la coordinación puede cambiar", async () => {
    await conversacionDelDocente();
    expect(within(conversacionAbierta()!).getByText(CABECERA)).toBeInTheDocument();
  });
});
