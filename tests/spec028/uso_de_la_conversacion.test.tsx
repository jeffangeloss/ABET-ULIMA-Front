// Correcciones de la revisión visual del chat (spec 028, entrega 2) y decisiones del Gerente ABET del 2026-12-24: el foco, la primera vista, el
// divisor, el borrador por conversación y el título de P7. Lo que jsdom no mide se comprueba en Chromium. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  abrirP15,
  abrirP3,
  abrirP7ConChat,
  AJENA,
  campoDelMensaje,
  chat,
  conDocente,
  conversacionAbierta,
  conversacionDelDocente,
  coordinacionCurso,
  delDocente,
  DOS_MENSAJES,
  errorJson,
  escribir,
  filaDeLaLista,
  mensaje,
  profesor902,
  pulsarEnviar,
  R40,
  R42,
  reposo,
  respuestaJson,
  type Mensaje40,
} from "./comun_mensajes";
import { tardia, type Manejador } from "../spec022/comun";

const cuerpo = (init: RequestInit | undefined) => JSON.parse(String(init!.body)) as { texto: string; clave_envio: string };
const cerrar = () => fireEvent.click(screen.getByRole("button", { name: "Cerrar la conversación" }));
const DOCENTES = () => [conDocente(42, ["902"]), conDocente(43, ["903"])];
const abrirDosDocentes = (rutas: Record<string, Manejador | Response> = {}) => abrirP15({ usuario: coordinacionCurso(), rutas: { ...chat({ conversaciones: DOCENTES() }), ...rutas } });
const abrirFila = async (nombre: string | RegExp) => {
  fireEvent.click(await filaDeLaLista(nombre));
  await screen.findByRole("log");
};

afterEach(() => vi.restoreAllMocks());

describe("Al abrir la conversación", () => {
  it("La conversación entra a la vista y el foco sigue en el título", async () => {
    const vistas: { quien: string | undefined; opciones: unknown }[] = [];
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, opciones?: unknown) {
      vistas.push({ quien: this.dataset.componente, opciones });
    } as typeof HTMLElement.prototype.scrollIntoView;
    try {
      await conversacionDelDocente();
      await screen.findByText("Sí, la reviso hoy.");
      // Una vez con el esqueleto y otra con los mensajes, que miden más.
      await waitFor(() => expect(vistas.length).toBeGreaterThanOrEqual(2));
      expect(vistas.every((v) => v.quien === "conversacion" && JSON.stringify(v.opciones) === '{"block":"nearest"}')).toBe(true);
      expect(screen.getByRole("heading", { level: 2, name: "Coordinación del curso 999001" })).toHaveFocus();
    } finally {
      delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    }
  });

  it.each([
    ["en el divisor si hay mensajes sin leer", 1, 200],
    ["al final si no los hay", 0, 300],
  ])("La primera vista empieza %s", async (_caso, sin_leer, esperado) => {
    // jsdom no mide: cada mensaje ocupa 100 px y la lista entera 300.
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const i = Array.from(document.querySelectorAll("[data-mensaje]")).findIndex((m) => m === this || m.contains(this));
      return { top: i < 0 ? 0 : i * 100 } as DOMRect;
    });
    const hilo = [mensaje(201, "COORDINACION"), mensaje(202, "PROFESOR"), mensaje(203, "COORDINACION")];
    abrirP15({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente({ sin_leer })], hilos: { mia: hilo } }) });
    await abrirFila(/^Coordinación del curso 999001/);
    expect(screen.getByRole("log").scrollTop).toBe(esperado);
  });

  it("La lista de mensajes es una lista dentro de la región viva, y el divisor no cuenta como un mensaje", async () => {
    abrirP15({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente({ sin_leer: 1 })], hilos: { mia: [mensaje(201, "PROFESOR"), mensaje(202, "COORDINACION")] } }) });
    await abrirFila(/^Coordinación del curso 999001/);
    const lista = within(screen.getByRole("log")).getByRole("list");
    expect(within(lista).getAllByRole("listitem")).toHaveLength(2);
    expect(within(lista).getByText("Mensajes nuevos")).toBeInTheDocument();
  });

  it.each([
    ["una sección con dos docentes sin nombre", [conDocente(42, ["901", "903"]), conDocente(43, ["903"])], "Escribir al docente 1 de la sección 903", "Docente 1 de la sección 903"],
    ["un docente con dos secciones", [conDocente(42, ["901", "903"])], "Escribir al docente de la sección 903", "Docente de la sección 903"],
  ])("En P7 el título nombra la sección de la fila, igual que su botón · %s", async (_caso, conversaciones, boton, titulo) => {
    abrirP7ConChat(conversaciones);
    fireEvent.click(await screen.findByRole("button", { name: boton }));
    expect(await screen.findByRole("heading", { level: 2, name: titulo })).toHaveFocus();
  });

  it("En P15 el título conserva la menor de las secciones", async () => {
    abrirP15({ usuario: coordinacionCurso(), rutas: chat({ conversaciones: [conDocente(42, ["901", "903"])] }) });
    await abrirFila("Docente de la sección 901");
    expect(screen.getByRole("heading", { level: 2, name: "Docente de la sección 901" })).toBeInTheDocument();
  });
});

describe("El divisor «Mensajes nuevos»", () => {
  const conUnoSinLeer = async (rutas: Record<string, Manejador | Response> = {}) => {
    const api = abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [delDocente({ sin_leer: 1 })], hilos: { mia: [mensaje(201, "COORDINACION"), mensaje(202, "PROFESOR"), mensaje(203, "COORDINACION")] } }), ...rutas } });
    await abrirFila(/1 mensaje sin leer$/);
    // La fila pierde su marca con el 204 de la ruta 42, así que la lectura ya quedó anotada.
    await waitFor(() => expect(screen.queryByText("Mensaje nuevo")).toBeNull());
    await reposo();
    return api;
  };

  it("Sigue antes del primero sin leer después del 204 de la ruta 42, y se va al cerrar la conversación", async () => {
    const { de } = await conUnoSinLeer();
    expect(de("POST", R42)).toHaveLength(1);
    expect(screen.getByText("Mensajes nuevos").closest("li")).toHaveAttribute("data-mensaje", "203");
    cerrar();
    await abrirFila("Coordinación del curso 999001");
    await screen.findByText("Texto inventado 203.");
    expect(screen.queryByText("Mensajes nuevos")).toBeNull();
  });

  it("Se va al enviar un mensaje, y un envío rechazado lo conserva", async () => {
    let rechaza = true;
    await conUnoSinLeer({ [`POST ${R40}`]: () => (rechaza ? errorJson(500, "Falla inventada.") : respuestaJson(201, mensaje(204, "PROFESOR", "Mensaje enviado"))) });
    escribir("Mensaje enviado");
    pulsarEnviar();
    await screen.findByRole("alert");
    expect(screen.getByText("Mensajes nuevos")).toBeInTheDocument();
    rechaza = false;
    pulsarEnviar();
    await within(screen.getByRole("log")).findByText("Mensaje enviado");
    expect(screen.queryByText("Mensajes nuevos")).toBeNull();
  });
});

describe("El borrador de cada conversación", () => {
  it("Cambiar de conversación conserva lo escrito en cada una", async () => {
    abrirDosDocentes();
    await abrirFila("Docente de la sección 902");
    escribir("Borrador de la 902");
    await abrirFila("Docente de la sección 903");
    expect(campoDelMensaje()).toHaveValue("");
    escribir("Borrador de la 903");
    await abrirFila("Docente de la sección 902");
    expect(campoDelMensaje()).toHaveValue("Borrador de la 902");
    await abrirFila("Docente de la sección 903");
    expect(campoDelMensaje()).toHaveValue("Borrador de la 903");
    expect(Object.keys(window.localStorage).concat(Object.keys(window.sessionStorage))).toEqual([]);
  });

  it.each([
    ["P3", async () => void (await abrirP3({ usuario: profesor902, rutas: chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } }) })), "Escribir a la coordinación del curso"],
    ["P7", async () => void abrirP7ConChat(DOCENTES()), "Escribir al docente de la sección 903"],
  ])("Cerrar la conversación y volver a abrirla conserva lo escrito · %s", async (_lugar, abrirLugar, boton) => {
    await abrirLugar();
    fireEvent.click(await screen.findByRole("button", { name: boton }));
    await screen.findByRole("log");
    escribir("Borrador inventado");
    cerrar();
    expect(conversacionAbierta()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: boton }));
    expect(campoDelMensaje()).toHaveValue("Borrador inventado");
  });

  it("Enviar lo borra", async () => {
    await conversacionDelDocente();
    escribir("Mensaje inventado");
    pulsarEnviar();
    await waitFor(() => expect(campoDelMensaje()).toHaveValue(""));
    cerrar();
    await abrirFila("Coordinación del curso 999001");
    expect(campoDelMensaje()).toHaveValue("");
  });

  it("Un envío que responde con la conversación ya cerrada también lo borra", async () => {
    const lenta = tardia<Response>();
    await conversacionDelDocente({ [`POST ${R40}`]: () => lenta.promesa });
    escribir("Mensaje inventado");
    pulsarEnviar();
    cerrar();
    lenta.soltar(respuestaJson(201, mensaje(203, "PROFESOR", "Mensaje inventado")));
    await reposo();
    await abrirFila("Coordinación del curso 999001");
    expect(campoDelMensaje()).toHaveValue("");
  });

  it("Un envío fallido conserva su clave al cerrar y volver a abrir, para no duplicar el mensaje", async () => {
    const { de } = await conversacionDelDocente({ [`POST ${R40}`]: errorJson(500, "Falla inventada.") });
    escribir("Mensaje inventado");
    pulsarEnviar();
    await screen.findByRole("alert");
    cerrar();
    await abrirFila("Coordinación del curso 999001");
    pulsarEnviar();
    await waitFor(() => expect(de("POST", R40)).toHaveLength(2));
    const [a, b] = de("POST", R40).map((l) => cuerpo(l.init));
    expect(b).toEqual(a);
  });

  it.each(["40", "41", "42"])("Un 403 de la ruta %s lo borra", async (ruta) => {
    let sinAcceso = false;
    const hilos: Record<string, Mensaje40[]> = { 42: [mensaje(201, "COORDINACION")] };
    const base = chat({ conversaciones: DOCENTES(), hilos });
    const con403 = (clave: string): Manejador => (url, init) => (sinAcceso && url.searchParams.get("profesor") === "42" ? errorJson(403, AJENA) : (base[clave as keyof typeof base] as Manejador)(url, init));
    abrirP15({
      usuario: coordinacionCurso(),
      rutas: { ...base, ...(ruta === "40" ? { [`GET ${R40}`]: con403(`GET ${R40}`) } : ruta === "41" ? { [`POST ${R40}`]: con403(`POST ${R40}`) } : { [`POST ${R42}`]: errorJson(403, AJENA) }) },
    });
    await abrirFila("Docente de la sección 902");
    escribir("Borrador inventado");
    if (ruta === "41") {
      sinAcceso = true;
      pulsarEnviar();
    } else {
      // El mensaje nuevo del docente hace que la vuelta a la conversación lo lea (40) y lo marque (42).
      sinAcceso = ruta === "40";
      hilos[42].push(mensaje(202, "PROFESOR"));
      fireEvent.click(await filaDeLaLista("Docente de la sección 902"));
    }
    expect(await screen.findByRole("alert")).toHaveTextContent(AJENA);
    sinAcceso = false;
    hilos[42].pop();
    await abrirFila("Docente de la sección 903");
    await abrirFila("Docente de la sección 902");
    expect(campoDelMensaje()).toHaveValue("");
  });

  it("Irse de la pantalla lo borra", async () => {
    await conversacionDelDocente();
    escribir("Borrador inventado");
    fireEvent.click(screen.getByRole("button", { name: "Mis secciones" }));
    await screen.findByRole("heading", { level: 1, name: "Mis secciones" });
    fireEvent.click(screen.getByRole("button", { name: "Mensajes" }));
    await abrirFila("Coordinación del curso 999001");
    expect(campoDelMensaje()).toHaveValue("");
  });
});

describe("El foco y el botón del envío", () => {
  it("El botón conserva su ancho mínimo al decir «Enviando»", async () => {
    const lenta = tardia<Response>();
    await conversacionDelDocente({ [`POST ${R40}`]: () => lenta.promesa });
    const boton = screen.getByRole("button", { name: "Enviar mensaje" });
    expect(boton).toHaveClass("min-w-38");
    escribir("Mensaje inventado");
    pulsarEnviar();
    expect(await screen.findByRole("button", { name: "Enviando" })).toBe(boton);
    expect(boton).toHaveClass("min-w-38");
    lenta.soltar(respuestaJson(201, mensaje(203, "PROFESOR", "Mensaje inventado")));
    await screen.findByRole("button", { name: "Enviar mensaje" });
  });

  it("Tras un 409 que cierra la escritura, el motivo recibe el foco", async () => {
    await conversacionDelDocente({ [`POST ${R40}`]: errorJson(409, "El curso no tiene coordinación en este periodo.") });
    escribir("Mensaje inventado");
    campoDelMensaje().focus();
    fireEvent.keyDown(campoDelMensaje(), { key: "Enter", ctrlKey: true });
    const motivo = await screen.findByText("El curso no tiene coordinación en este periodo.");
    expect(document.activeElement).toContainElement(motivo);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("Un 403 de la ruta 41 en pleno envío lleva el foco al título", async () => {
    const lenta = tardia<Response>();
    await conversacionDelDocente({ [`POST ${R40}`]: () => lenta.promesa });
    escribir("Mensaje inventado");
    screen.getByRole("button", { name: "Enviar mensaje" }).focus();
    pulsarEnviar();
    await screen.findByRole("button", { name: "Enviando" });
    lenta.soltar(errorJson(403, AJENA));
    expect(await screen.findByRole("alert")).toHaveTextContent(AJENA);
    expect(screen.getByRole("heading", { level: 2, name: "Coordinación del curso 999001" })).toHaveFocus();
  });

  it.each([
    ["en el campo pasa al título", campoDelMensaje, () => screen.getByRole("heading", { level: 2, name: "Coordinación del curso 999001" })],
    ["en la fila de la lista se queda ahí", () => screen.getByRole("button", { name: "Coordinación del curso 999001" }), () => screen.getByRole("button", { name: "Coordinación del curso 999001" })],
  ])("Tras un 403 de la ruta 40, el foco %s", async (_caso, antes, despues) => {
    let sinAcceso = false;
    const base = chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } });
    await conversacionDelDocente({ [`GET ${R40}`]: (url, init) => (sinAcceso ? errorJson(403, AJENA) : (base[`GET ${R40}`] as Manejador)(url, init)) });
    await screen.findByText("Sí, la reviso hoy.");
    antes().focus();
    sinAcceso = true;
    // Volver a la pestaña consulta en ese momento, sin mover el foco.
    fireEvent(document, new Event("visibilitychange"));
    expect(await screen.findByRole("alert")).toHaveTextContent(AJENA);
    expect(despues()).toHaveFocus();
  });

  it("Una conversación que se abre sin permiso de escribir deja el foco en el título", async () => {
    abrirP15({ usuario: profesor902, rutas: { ...chat({ conversaciones: [delDocente({ puede_escribir: false })] }), [`GET ${R40}`]: respuestaJson(200, { mensajes: DOS_MENSAJES(), hay_mas: false, puede_escribir: false }) } });
    await abrirFila("Coordinación del curso 999001");
    expect(screen.getByRole("heading", { level: 2, name: "Coordinación del curso 999001" })).toHaveFocus();
  });

  it.each([
    ["vacío", ""],
    ["de 1001 caracteres", "a".repeat(1001)],
  ])("Con un mensaje %s el foco va al campo con el error local, también la segunda vez", async (_caso, texto) => {
    await conversacionDelDocente();
    escribir(texto);
    for (let i = 0; i < 2; i++) {
      screen.getByRole("button", { name: "Enviar mensaje" }).focus();
      pulsarEnviar();
      expect(await screen.findByRole("alert")).toHaveTextContent("Escriba un mensaje de 1 a 1000 caracteres.");
      expect(campoDelMensaje()).toHaveFocus();
    }
  });

  it("El contador se marca solo al pasar de 1000", async () => {
    await conversacionDelDocente();
    escribir("a".repeat(1000));
    expect(screen.getByText("1000 de 1000")).not.toHaveClass("text-error-texto");
    escribir("a".repeat(1001));
    expect(screen.getByText("1001 de 1000")).toHaveClass("text-error-texto", "font-semibold");
  });
});

it("Mientras dura la falla de la ruta 40 no se dice la hora de la última revisión", async () => {
  let falla = false;
  const base = chat({ conversaciones: [delDocente()], hilos: { mia: DOS_MENSAJES() } });
  await conversacionDelDocente({ ...base, [`GET ${R40}`]: (url, init) => (falla ? errorJson(500, "Falla inventada.") : (base[`GET ${R40}`] as Manejador)(url, init)) });
  await screen.findByText(/^Última revisión/);
  falla = true;
  fireEvent.click(await filaDeLaLista("Coordinación del curso 999001"));
  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
  expect(screen.queryByText(/^Última revisión/)).toBeNull();
  falla = false;
  fireEvent.click(screen.getByRole("button", { name: "Actualizar" }));
  expect(await screen.findByText(/^Última revisión/)).toBeInTheDocument();
});

describe("Un solo botón cuando falla la actualización de la conversación", () => {
  const VOLVER = { name: "Volver a cargar los mensajes" };
  const titulo = () => screen.getByRole("heading", { level: 2, name: "Coordinación del curso 999001" });
  const rutasCon = (falla: (url: URL) => boolean, hilo: Mensaje40[] = DOS_MENSAJES()) => {
    const base = chat({ conversaciones: [delDocente()], hilos: { mia: hilo } });
    const leer = base[`GET ${R40}`] as Manejador;
    return { ...base, [`GET ${R40}`]: ((url, init) => (falla(url) ? errorJson(500, "Falla inventada.") : leer(url, init))) as Manejador };
  };

  it("Con la conversación cargada, la falla de lo nuevo no trae botón propio y «Actualizar» reintenta con el foco", async () => {
    let falla = false;
    await conversacionDelDocente(rutasCon(() => falla));
    await screen.findByText("Sí, la reviso hoy.");
    falla = true;
    const actualizar = screen.getByRole("button", { name: "Actualizar" });
    actualizar.focus();
    fireEvent.click(actualizar);
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    expect(screen.queryByRole("button", VOLVER)).toBeNull();
    expect(screen.getByRole("button", { name: "Actualizar" })).toHaveFocus();
    falla = false;
    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(screen.getByRole("button", { name: "Actualizar" })).toHaveFocus();
  });

  it("La falla al abrir sigue con «Volver a cargar los mensajes» y el foco pasa al título al reintentar", async () => {
    let falla = true;
    abrirP15({ usuario: profesor902, rutas: rutasCon(() => falla) });
    fireEvent.click(await filaDeLaLista("Coordinación del curso 999001"));
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    expect(screen.queryByRole("button", { name: "Actualizar" })).toBeNull();
    screen.getByRole("button", VOLVER).focus();
    falla = false;
    fireEvent.click(screen.getByRole("button", VOLVER));
    expect(await screen.findByText("Sí, la reviso hoy.")).toBeInTheDocument();
    expect(screen.queryByRole("button", VOLVER)).toBeNull();
    expect(document.body).not.toHaveFocus();
    expect(titulo()).toHaveFocus();
  });

  it("La falla de «Ver mensajes anteriores» sigue con «Volver a cargar los mensajes» y el foco pasa al título al reintentar", async () => {
    let falla = false;
    const hilo = Array.from({ length: 70 }, (_, i) => mensaje(i + 1, i % 2 === 0 ? "COORDINACION" : "PROFESOR"));
    await conversacionDelDocente(rutasCon((url) => falla && url.searchParams.has("antes"), hilo), { mia: hilo });
    await screen.findByText("Texto inventado 70.");
    falla = true;
    fireEvent.click(screen.getByRole("button", { name: "Ver mensajes anteriores" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    expect(screen.getByRole("button", { name: "Actualizar" })).toBeInTheDocument();
    screen.getByRole("button", VOLVER).focus();
    falla = false;
    fireEvent.click(screen.getByRole("button", VOLVER));
    expect(await screen.findByText("Texto inventado 1.")).toBeInTheDocument();
    expect(screen.queryByRole("button", VOLVER)).toBeNull();
    expect(document.body).not.toHaveFocus();
    expect(titulo()).toHaveFocus();
  });
});
