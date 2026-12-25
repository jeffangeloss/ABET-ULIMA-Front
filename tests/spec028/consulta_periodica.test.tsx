// consulta_periodica.feature (US-395) de la spec 028, entrega 2, y los dos escenarios de pantalla_mensajes.feature (US-394) sobre la consulta
// pendiente. El reloj es simulado y ninguna prueba espera de verdad. Solo datos inventados.
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  abrirP15,
  abrirP7ConChat,
  avanzar,
  campoDelMensaje,
  chat,
  conDocente,
  conversacionAbierta,
  delDocente,
  DOS_MENSAJES,
  errorJson,
  escribir,
  mensaje,
  parametro,
  profesor902,
  profesorDe,
  pulsarEnviar,
  R40,
  respuestaJson,
  VENCIDA,
  type Mensaje40,
} from "./comun_mensajes";
import type { Manejador } from "../spec022/comun";

const SEG = 1000;
const MIN = 60 * SEG;
const linea = (hora: string) => `Última revisión: ${hora}. Pulse «Actualizar» para ver si hay mensajes nuevos.`;

let visibilidad: DocumentVisibilityState;
beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-24T10:00:00-05:00") });
  visibilidad = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibilidad);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const cambiarPestana = (v: DocumentVisibilityState) =>
  act(async () => {
    visibilidad = v;
    document.dispatchEvent(new Event("visibilitychange"));
  });

const boton = (name: string | RegExp) => screen.getByRole("button", { name });

/** P15 de profesor.902 con su conversación abierta y su primera lectura hecha. */
async function abierta(rutas: Record<string, Manejador | Response> = {}, hilos: Record<string, Mensaje40[]> = { mia: DOS_MENSAJES() }) {
  const base = chat({ conversaciones: [delDocente()], hilos });
  const api = abrirP15({ usuario: profesor902, rutas: { ...base, ...rutas } });
  await avanzar(50);
  fireEvent.click(boton("Coordinación del curso 999001"));
  await avanzar(0);
  const leer = base[`GET ${R40}`] as Manejador;
  return { ...api, hilos, leer, consultas: () => api.de("GET", R40) };
}

/** Una ruta 40 que responde a la primera consulta y después lo que diga `luego`. */
function despuesDeLaPrimera(luego: Manejador, hilos = { mia: DOS_MENSAJES() }): Record<string, Manejador> {
  const leer = chat({ conversaciones: [delDocente()], hilos })[`GET ${R40}`] as Manejador;
  let n = 0;
  return { [`GET ${R40}`]: (url, init) => (++n === 1 ? leer(url, init) : luego(url, init)) };
}

describe("US-395 · La conversación abierta se pone al día al abrirla, al volver, al enviar y con «Actualizar»", () => {
  it("Con la conversación a la vista no sale ninguna consulta por reloj", async () => {
    const { consultas, hilos } = await abierta();
    expect(consultas()).toHaveLength(1);
    hilos.mia.push(mensaje(203, "COORDINACION", "No llega sola."));
    await avanzar(10 * MIN);
    expect(consultas()).toHaveLength(1);
    expect(screen.queryByText("No llega sola.")).toBeNull();
    expect(screen.queryByText("La conversación dejó de actualizarse.")).toBeNull();
  });

  it("Pulsar «Actualizar» dos veces no deja dos consultas a la vez", async () => {
    let vivas = 0;
    let maximo = 0;
    const { consultas } = await abierta(
      despuesDeLaPrimera((_url, init) => {
        vivas += 1;
        maximo = Math.max(maximo, vivas);
        return new Promise<Response>((ok, mal) => {
          let viva = true;
          const fin = () => {
            if (viva) vivas -= 1;
            viva = false;
          };
          init!.signal!.addEventListener("abort", () => {
            fin();
            mal(new DOMException("Cancelada", "AbortError"));
          });
          setTimeout(() => {
            fin();
            ok(respuestaJson(200, { mensajes: [], hay_mas: false, puede_escribir: true }));
          }, 45 * SEG);
        });
      }),
    );
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    expect(maximo).toBe(1);
    await avanzar(50 * SEG);
    expect(vivas).toBe(0);
    expect(consultas()).toHaveLength(3);
  });

  it("Una falla conserva lo leído y no se reintenta sola", async () => {
    const { consultas } = await abierta(despuesDeLaPrimera(() => errorJson(500, "Ocurrió un error interno. Intente de nuevo.")));
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    expect(consultas()).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    expect(screen.getByText("Sí, la reviso hoy.")).toBeInTheDocument();
    await avanzar(10 * MIN);
    expect(consultas()).toHaveLength(2);
    expect(screen.getByText("Sí, la reviso hoy.")).toBeInTheDocument();
  });

  it.each([
    ["vuelve a abrir la conversación", async () => void fireEvent.click(boton("Coordinación del curso 999001"))],
    [
      "vuelve a la pestaña",
      async () => {
        await cambiarPestana("hidden");
        await cambiarPestana("visible");
      },
    ],
    [
      "envía un mensaje",
      async () => {
        pulsarEnviar();
      },
    ],
    ["pulsa «Actualizar»", async () => void fireEvent.click(boton("Actualizar"))],
  ])("Abrir, volver a la pestaña, enviar y «Actualizar» ponen al día la conversación · %s", async (caso, accion) => {
    const { consultas, hilos } = await abierta();
    if (caso === "envía un mensaje") escribir("Texto inventado");
    await avanzar(10 * MIN);
    const antes = consultas().length;
    hilos.mia.push(mensaje(203, "COORDINACION", "Llegó al pedirlo."));
    await accion();
    await avanzar(0);
    expect(consultas()).toHaveLength(antes + 1);
    expect(screen.getByText("Llegó al pedirlo.")).toBeInTheDocument();
    await avanzar(10 * MIN);
    expect(consultas()).toHaveLength(antes + 1);
  });

  it("«Actualizar» está a la vista en la conversación cargada y «Enviar mensaje» sigue siendo el principal", async () => {
    await abierta();
    expect(boton("Actualizar")).toHaveClass("bg-superficie");
    expect(boton("Enviar mensaje")).not.toHaveClass("bg-superficie");
  });

  it("La conversación dice cuándo se revisó por última vez", async () => {
    vi.setSystemTime(new Date("2026-12-24T10:14:31-05:00"));
    await abierta();
    const dicha = screen.getByText(linea("10:14"));
    expect(dicha.closest("[aria-live], [role='status'], [role='log']")).toBeNull();
    await avanzar(31 * SEG);
    vi.setSystemTime(new Date("2026-12-24T10:15:05-05:00"));
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    expect(screen.getByText(linea("10:15"))).toBeInTheDocument();
    expect(screen.queryByText(/Se actualiza sola/)).toBeNull();
  });

  it("Un 401 de la consulta lleva al ingreso y no se reintenta", async () => {
    const { consultas } = await abierta(despuesDeLaPrimera(() => errorJson(401, VENCIDA)));
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    const antes = consultas().length;
    await avanzar(4 * MIN);
    expect(consultas()).toHaveLength(antes);
    expect(screen.getByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
  });

  it("Con más de 50 mensajes nuevos se pide el resto enseguida", async () => {
    const { consultas, hilos } = await abierta();
    hilos.mia.push(...Array.from({ length: 70 }, (_, i) => mensaje(300 + i, "COORDINACION")));
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    expect(consultas().map((l) => parametro(l, "desde"))).toEqual([null, "202", "349"]);
    expect(screen.getByText("Texto inventado 369.")).toBeInTheDocument();
  });

  it("Un 404 de la ruta 40 no se reintenta y conserva lo leído y lo escrito", async () => {
    const { consultas } = await abierta(despuesDeLaPrimera(() => errorJson(404, "Not Found")));
    escribir("Borrador inventado");
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    await avanzar(4 * MIN);
    expect(consultas()).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    expect(screen.getByText("Sí, la reviso hoy.")).toBeInTheDocument();
    expect(campoDelMensaje()).toHaveValue("Borrador inventado");
  });

  it("Un 403 de una consulta limpia la conversación y la detiene", async () => {
    const { consultas } = await abierta(despuesDeLaPrimera(() => errorJson(403, "La conversación no está a su cargo.")));
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    await avanzar(4 * MIN);
    expect(consultas()).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("La conversación no está a su cargo.");
    expect(screen.queryByText("Sí, la reviso hoy.")).toBeNull();
  });

  it("Un mensaje que llega con la pestaña oculta no se marca leído hasta que la persona vuelve", async () => {
    const pendiente = { soltar: (_: Response) => {} };
    const { de } = await abierta(despuesDeLaPrimera(() => new Promise<Response>((ok) => (pendiente.soltar = ok))));
    const lecturas = () => de("POST", "/api/conversaciones/lectura");
    expect(lecturas()).toHaveLength(1);
    fireEvent.click(boton("Actualizar"));
    await avanzar(0);
    visibilidad = "hidden";
    await act(async () => pendiente.soltar(respuestaJson(200, { mensajes: [mensaje(203, "COORDINACION")], hay_mas: false, puede_escribir: true })));
    await avanzar(0);
    expect(lecturas()).toHaveLength(1);
    await cambiarPestana("visible");
    await act(async () => pendiente.soltar(respuestaJson(200, { mensajes: [], hay_mas: false, puede_escribir: true })));
    await avanzar(0);
    expect(lecturas()).toHaveLength(2);
  });
});

describe("US-394 · La consulta pendiente al cambiar de conversación", () => {
  const DOCENTES = () => [conDocente(42, ["902"]), conDocente(43, ["903"])];
  const nuncaResponde: Manejador = (_url, init) => new Promise((_ok, mal) => init!.signal!.addEventListener("abort", () => mal(new DOMException("Cancelada", "AbortError"))));
  const senal = (l: { init: RequestInit | undefined }) => l.init!.signal!;

  it("Solo una conversación está abierta a la vez", async () => {
    const { de } = abrirP7ConChat(DOCENTES());
    await avanzar(50);
    fireEvent.click(boton("Escribir al docente de la sección 902"));
    await avanzar(0);
    fireEvent.click(boton("Escribir al docente de la sección 903"));
    await avanzar(0);
    await cambiarPestana("hidden");
    await cambiarPestana("visible");
    await avanzar(0);
    expect(document.querySelectorAll("[data-componente='conversacion']")).toHaveLength(1);
    expect(within(conversacionAbierta()!).getByRole("heading", { level: 2, name: "Docente de la sección 903" })).toBeInTheDocument();
    // Una al abrir cada una, y al volver a la pestaña sale una sola, la de la 903.
    expect(de("GET", R40).map(profesorDe)).toEqual(["42", "43", "43"]);
  });

  it.each([
    ["abre la de la 903", () => fireEvent.click(boton("Escribir al docente de la sección 903"))],
    ["cierra la conversación", () => fireEvent.click(boton("Cerrar la conversación"))],
    ["elige un filtro que oculta la 902", () => fireEvent.click(boton(/^Sin leer/))],
    ["va a «Mensajes»", () => fireEvent.click(boton("Mensajes"))],
  ])("Al dejar una conversación se cancela su consulta pendiente · %s", async (caso, accion) => {
    const { seccion36, recordatorios36, ultimo } = await import("./comun");
    const { de } = abrirP7ConChat(DOCENTES(), {
      [`GET ${R40}`]: nuncaResponde,
      "GET /api/recordatorios": respuestaJson(200, recordatorios36([seccion36("999001/902"), seccion36("999001/903", { ultimo: ultimo(1, 0) })])),
    });
    await avanzar(50);
    fireEvent.click(boton("Escribir al docente de la sección 902"));
    await avanzar(0);
    expect(senal(de("GET", R40)[0]).aborted).toBe(false);
    let canceladaAntes = true;
    const original = globalThis.fetch;
    vi.stubGlobal("fetch", (r: RequestInfo | URL, init?: RequestInit) => {
      if (String(r).startsWith(R40)) canceladaAntes &&= senal(de("GET", R40)[0]).aborted;
      return original(r, init);
    });
    accion();
    await avanzar(4 * MIN);
    expect(senal(de("GET", R40)[0]).aborted).toBe(true);
    expect(canceladaAntes).toBe(true);
    const abreOtra = caso.startsWith("abre");
    expect(de("GET", R40).map(profesorDe)).toEqual(abreOtra ? ["42", "43"] : ["42"]);
    expect(conversacionAbierta() === null).toBe(!abreOtra);
    if (caso.startsWith("va a")) expect(screen.getByRole("heading", { level: 1, name: "Mensajes" })).toBeInTheDocument();
  });
});

it("Escribir no agrega consultas", async () => {
  const { consultas } = await abierta();
  for (const t of ["a", "ab", "abc"]) escribir(t);
  await avanzar(10 * MIN);
  expect(consultas()).toHaveLength(1);
  expect(campoDelMensaje()).toHaveValue("abc");
});
