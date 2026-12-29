// US-402, @corte4. La API simulada usa la sección 27 del contrato y datos inventados.
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { tardia, type Manejador } from "../spec022/comun";
import {
  abrir, abrirP15, abrirP3, abrirP4Rechazada, abrirP7ConChat, AJENA, AVISO_DE_PRIVACIDAD,
  avisosConChat, campoDelMensaje, delDocente, direccionAmb, entradaMensajes, errorJson, escribir,
  esperarP13, filaDeLaLista, parametro, profesor902, pulsarEnviar, R39, R40, R42, reposo,
  respuestaJson, VENCIDA, coordinacionCurso,
} from "./comun_mensajes";

const curso = coordinacionCurso(["999001"], false);
const carrera = direccionAmb;
const nombreCurso = "Coordinación del curso 999001";
const nombreCarrera = "Coordinación de la carrera Ingeniería Inventada";
const aviso = "Leen y escriben aquí todas las cuentas que coordinan el curso 999001 o la carrera Ingeniería Inventada, también si cambian las personas.";
const ayudaCurso = "Aquí aparecen los docentes con cuenta activa que dictan una sección de sus cursos y la coordinación de la carrera, si es otra cuenta. Las secciones que dicta usted no abren una conversación.";
const ayudaCursoAnterior = "Aquí aparece cada docente que dicta una sección de sus cursos y tiene su cuenta activa. Las secciones que dicta usted no abren una conversación.";
const ayudaCarrera = "Aquí aparece la coordinación de cada curso del plan de su carrera, cuando es una cuenta activa distinta de la suya.";
const ayudaDocente = "Cuando su curso tenga coordinación, podrá escribirle desde aquí.";
const hilos = (lado: "CARRERA" | "COORDINACION" = "COORDINACION") => ({
  asignatura: "999001", carrera: "AMB", carrera_nombre: "Ingeniería Inventada", lado,
  sin_leer: 0, ultimo_en: null, puede_escribir: true,
});
const vacia = { mensajes: [], hay_mas: false, puede_escribir: true };
const mensaje = (mensaje_id: number, lado: "CARRERA" | "COORDINACION" | "PROFESOR", texto: string) =>
  ({ mensaje_id, lado, texto, enviado_en: "2026-12-29T09:40:00-05:00" });
const conEntrega4 = (sinLeer = 0, docentes = 0) => ({ ...avisosConChat(docentes), sin_leer_con_la_carrera: sinLeer });
const rutas = (lado: "CARRERA" | "COORDINACION" = "COORDINACION"): Record<string, Manejador | Response> => ({
  "GET /api/avisos": () => respuestaJson(200, conEntrega4()),
  [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [], con_la_carrera: [hilos(lado)] }),
  [`GET ${R40}`]: () => respuestaJson(200, vacia),
  [`POST ${R42}`]: () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }),
});
const sesion = async (usuario: typeof curso, simuladas = rutas()) => {
  const api = abrir({ usuario, rutas: simuladas });
  await esperarP13();
  return api;
};
const esperarEntrada = () => waitFor(() => {
  const entrada = entradaMensajes();
  expect(entrada).toBeInTheDocument();
  return entrada!;
});

describe("@corte4 · US-402", () => {
  const cuentas = [[curso, "COORDINACION", nombreCarrera], [carrera, "CARRERA", nombreCurso]] as const;

  it.each(cuentas)("La lista dice con qué coordinación es cada hilo", async (usuario, lado, contraparte) => {
    abrirP15({ usuario, rutas: rutas(lado) });
    const fila = await filaDeLaLista(contraparte);
    expect(fila).toHaveTextContent(lado === "CARRERA" ? "Carrera Ingeniería Inventada" : "Curso 999001");
    expect(fila).not.toHaveTextContent(/@|usuario_id|undefined|null/);
  });

  it.each(cuentas)("Un aviso dice quién lee el hilo con la carrera antes de escribir", async (usuario, lado, contraparte) => {
    const { de } = abrirP15({ usuario, rutas: {
      ...rutas(lado),
      [`POST ${R40}`]: (_url, init) => respuestaJson(201, mensaje(201, lado, JSON.parse(String(init?.body)).texto)),
    } });
    fireEvent.click(await filaDeLaLista(contraparte));
    expect(await screen.findByText("Todavía no hay mensajes.")).toBeInTheDocument();
    expect(screen.getByText(aviso).compareDocumentPosition(campoDelMensaje()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(campoDelMensaje()).toHaveAccessibleDescription(AVISO_DE_PRIVACIDAD);
    expect(de("POST", R42)).toHaveLength(0);
    escribir("Texto inventado para iniciar el hilo.");
    pulsarEnviar();
    expect(await within(screen.getByRole("log")).findByText("Texto inventado para iniciar el hilo.")).toBeInTheDocument();
    const envio = de("POST", R40)[0];
    expect(parametro(envio, "carrera")).toBe("AMB");
    expect(parametro(envio, "profesor")).toBeNull();
    expect(Object.keys(JSON.parse(String(envio.init?.body))).sort()).toEqual(["clave_envio", "texto"]);
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
  });

  it("El mensaje de otra cuenta de la misma carrera no dice «Usted»", async () => {
    const mensajes = [mensaje(201, "CARRERA", "Consulta inventada."), mensaje(202, "CARRERA", "Segunda consulta inventada.")];
    abrirP15({ usuario: carrera, rutas: { ...rutas("CARRERA"), [`GET ${R40}`]: respuestaJson(200, { ...vacia, mensajes }) } });
    fireEvent.click(await filaDeLaLista(nombreCurso));
    const log = await screen.findByRole("log");
    expect(within(log).getAllByText(nombreCarrera)).toHaveLength(2);
    expect(within(log).queryByText("Usted")).toBeNull();
  });

  it("La cuenta que solo coordina la carrera ve «Mensajes» en el menú", async () => {
    await sesion(carrera, rutas("CARRERA"));
    fireEvent.click(await esperarEntrada());
    expect(await screen.findByRole("heading", { level: 1, name: "Mensajes" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/mensajes");
  });

  it("Un 401 de la ruta 39 lleva al ingreso con un solo aviso y sin ciclo cuando también vence la ruta 34", async () => {
    const avisos = tardia<Response>();
    const conversaciones = tardia<Response>();
    let primeraConsulta = true;
    const { de } = await sesion(carrera, {
      ...rutas("CARRERA"),
      "GET /api/avisos": () => {
        if (!primeraConsulta) return avisos.promesa;
        primeraConsulta = false;
        return respuestaJson(200, conEntrega4());
      },
      [`GET ${R39}`]: () => conversaciones.promesa,
    });
    fireEvent.click(await esperarEntrada());
    await screen.findByRole("heading", { level: 1, name: "Mensajes" });
    await waitFor(() => expect(de("GET", R39)).toHaveLength(1));

    fireEvent(document, new Event("visibilitychange"));
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(2));
    await act(async () => avisos.soltar(errorJson(401, VENCIDA)));
    const permanecioEnMensajes = screen.queryByRole("heading", { level: 1, name: "Mensajes" }) !== null;
    const avisosAntesDeLaLista = screen.queryAllByText(VENCIDA).length;

    await act(async () => conversaciones.soltar(errorJson(401, VENCIDA)));
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    await reposo();
    expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
    expect(de("GET", "/api/avisos")).toHaveLength(2);
    expect(de("GET", R39)).toHaveLength(1);
    expect({ permanecioEnMensajes, avisosAntesDeLaLista }).toEqual({
      permanecioEnMensajes: true,
      avisosAntesDeLaLista: 0,
    });
  });

  it.each([() => respuestaJson(200, avisosConChat()), () => errorJson(404, "Not Found")])(
    "Sin el hilo con la carrera en el Back la cuenta de la carrera no ve la entrada", async (respuesta) => {
      const { de } = abrirP15({ usuario: carrera, rutas: { ...rutas("CARRERA"), "GET /api/avisos": respuesta } });
      await esperarP13();
      await reposo();
      expect(entradaMensajes()).toBeNull();
      expect(de("GET", R39)).toHaveLength(0);
      cleanup();
      await sesion(carrera, rutas("CARRERA"));
      await esperarEntrada();
    },
  );

  it("La cuenta que solo coordina la carrera ve «Mensajes» en el menú", async () => {
    await sesion(carrera, { ...rutas("CARRERA"), "GET /api/avisos": () => errorJson(500, "Ocurrió un error interno. Intente de nuevo.") });
    await esperarEntrada();
  });

  it.each([[curso, ayudaCurso], [carrera, ayudaCarrera], [profesor902, ayudaDocente]] as const)(
    "La lista vacía explica a cada cuenta quién aparece", async (usuario, ayuda) => {
      const simuladas = { ...rutas(), [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [], con_la_carrera: [] }) };
      abrirP15({ usuario, rutas: simuladas });
      expect(await screen.findByText("No tiene conversaciones en este periodo.")).toBeInTheDocument();
      expect(screen.getByText(ayuda)).toBeInTheDocument();
      if (usuario === profesor902) expect(screen.getByRole("main")).not.toHaveTextContent(/carrera/i);
      cleanup();
      abrirP15({ usuario: curso, rutas: { ...rutas(), [`GET ${R39}`]: respuestaJson(200, { conversaciones: [] }) } });
      expect(await screen.findByText(ayudaCursoAnterior)).toBeInTheDocument();
    },
  );

  it.each([
    () => abrirP7ConChat([], rutas(), {}, curso),
    () => abrirP7ConChat([], rutas("CARRERA"), {}, carrera),
    () => abrirP3({ usuario: { ...curso, dicta_en_periodo_vigente: true }, rutas: rutas() }),
    () => abrirP4Rechazada({ usuario: { ...carrera, dicta_en_periodo_vigente: true }, rutas: rutas("CARRERA") }),
  ])("El hilo con la carrera se abre solo desde «Mensajes»", async (abrirPantalla) => {
    const { de } = await abrirPantalla();
    await screen.findByRole("heading", { level: 1 });
    await reposo();
    expect(within(screen.getByRole("main")).queryByRole("button", { name: /^Escribir/ })).toBeNull();
    expect(de("GET", R40)).toHaveLength(0);
    fireEvent.click(await esperarEntrada());
    expect(await filaDeLaLista(/Coordinación de(l curso| la carrera)/)).toBeInTheDocument();
  });

  it("Quien dicta un curso y coordina su carrera distingue sus dos hilos", async () => {
    const { de } = abrirP15({ usuario: { ...carrera, dicta_en_periodo_vigente: true }, rutas: {
      ...rutas("CARRERA"),
      [`GET ${R39}`]: respuestaJson(200, { conversaciones: [delDocente({ secciones: ["903"] })], con_la_carrera: [hilos("CARRERA")] }),
      [`GET ${R40}`]: (url) => respuestaJson(200, { ...vacia, mensajes: url.searchParams.has("carrera")
        ? [mensaje(201, "COORDINACION", "Texto inventado del hilo.")]
        : [mensaje(202, "COORDINACION", "Texto inventado del docente.")] }),
    } });
    const [docente, hilo] = await within(await screen.findByRole("list", { name: "Mensajes" })).findAllByRole("button");
    expect(docente).toHaveTextContent("Sección 903");
    expect(hilo).toHaveTextContent("Carrera Ingeniería Inventada");
    fireEvent.click(docente);
    expect(await screen.findByText("Texto inventado del docente.")).toBeInTheDocument();
    fireEvent.click(hilo);
    expect(await screen.findByText("Texto inventado del hilo.")).toBeInTheDocument();
    expect(screen.queryByText("Texto inventado del docente.")).toBeNull();
    expect(de("GET", R40).map((l) => parametro(l, "carrera"))).toEqual([null, "AMB"]);
    await waitFor(() => expect(de("POST", R42).map((l) => parametro(l, "carrera"))).toEqual([null, "AMB"]));
    expect(JSON.parse(String(de("POST", R42)[1].init?.body))).toEqual({ hasta: 201 });
  });

  it("Una cuenta sin conversaciones posibles no ve la entrada del menú", async () => {
    const usuario = { ...carrera, alcance: { ...carrera.alcance!, carreras: [] } };
    const { de } = abrirP15({ usuario, rutas: { ...rutas(), [`GET ${R39}`]: respuestaJson(200, { conversaciones: [], con_la_carrera: [] }) } });
    await esperarP13();
    expect(entradaMensajes()).toBeNull();
    expect(de("GET", R39)).toHaveLength(0);
    cleanup();
    await sesion(carrera, rutas("CARRERA"));
    await esperarEntrada();
  });

  it.each([
    [401, VENCIDA],
    [403, AJENA],
    [404, "Not Found"],
    [409, "La carrera no tiene otra coordinación activa."],
    [422, "El mensaje no puede llevar códigos ni correos. Escríbalo sin datos de estudiantes."],
    [429, "Envió muchos mensajes seguidos. Espere un minuto."],
    [500, "Ocurrió un error interno. Intente de nuevo."],
  ])("Un mensaje rechazado conserva el texto en el campo", async (estado, detalle) => {
    // Un 401 vuelve al ingreso. Un 403 quita la conversación y un 409 sin contraparte la deja en solo lectura.
    const { de } = abrirP15({ usuario: curso, rutas: { ...rutas(), [`POST ${R40}`]: errorJson(estado, detalle) } });
    fireEvent.click(await filaDeLaLista(nombreCarrera));
    await screen.findByRole("log");
    const borrador = "Borrador inventado.";
    escribir(borrador);
    pulsarEnviar();
    if (estado === 401) {
      await screen.findByRole("heading", { level: 1, name: "Ingreso" });
      expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
      expect(screen.queryByRole("log")).toBeNull();
    } else if (estado === 409) {
      expect(await screen.findByText(detalle)).toBeInTheDocument();
      expect(screen.queryByRole("textbox", { name: "Escriba su mensaje" })).toBeNull();
    } else {
      expect(await screen.findByRole("alert")).toHaveTextContent(detalle);
      if (estado === 403) expect(screen.queryByRole("log")).toBeNull();
      else expect(campoDelMensaje()).toHaveValue(borrador);
    }
    await reposo();
    expect(de("POST", R40)).toHaveLength(1);
    expect(de("GET", R40)).toHaveLength(1);
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
  });
});
