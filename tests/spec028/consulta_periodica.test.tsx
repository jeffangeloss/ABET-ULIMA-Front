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
const PAUSA = "La conversación dejó de actualizarse.";
const linea = (hora: string) => `Se actualiza sola cada 30 segundos mientras esta conversación está abierta. Última revisión: ${hora}.`;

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

describe("US-395 · La conversación abierta se pone al día sola", () => {
  it("Con la conversación a la vista se consulta cada 30 segundos", async () => {
    const { consultas, hilos } = await abierta();
    expect(consultas()).toHaveLength(1);
    await avanzar(30 * SEG);
    hilos.mia.push(mensaje(203, "COORDINACION", "Llegó sola."));
    await avanzar(30 * SEG);
    expect(screen.getByText("Llegó sola.")).toBeInTheDocument();
    await avanzar(30 * SEG);
    expect(consultas().slice(1).map((l) => parametro(l, "desde"))).toEqual(["202", "202", "203"]);
  });

  it.each([
    ["la pestaña queda oculta", () => cambiarPestana("hidden")],
    ["la cuenta va a otra pantalla", async () => void fireEvent.click(boton("Mis secciones"))],
    ["la cuenta cierra la conversación", async () => void fireEvent.click(boton("Cerrar la conversación"))],
    ["la sesión vence con un 401", null],
  ])("La consulta se detiene cuando nadie mira · %s", async (_caso, situacion) => {
    const { consultas } = await abierta(situacion === null ? despuesDeLaPrimera(() => errorJson(401, VENCIDA)) : {});
    if (situacion === null) await avanzar(30 * SEG);
    else await situacion();
    const antes = consultas().length;
    await avanzar(4 * MIN);
    expect(consultas()).toHaveLength(antes);
    if (situacion === null) {
      expect(screen.getByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
      expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
    }
  });

  it.each([
    ["escribir", () => escribir("a")],
    ["«Actualizar»", () => void fireEvent.click(boton("Actualizar"))],
  ])("Tras 5 minutos sin actividad la consulta se pausa y lo dice · reanuda %s", async (_caso, reanudar) => {
    const { consultas } = await abierta();
    await avanzar(5 * MIN - SEG);
    expect(screen.queryByText(PAUSA)).toBeNull();
    await avanzar(SEG);
    expect(screen.getByRole("status")).toHaveTextContent(PAUSA);
    const enPausa = consultas().length;
    await avanzar(5 * MIN);
    expect(consultas()).toHaveLength(enPausa);
    reanudar();
    await avanzar(0);
    expect(consultas()).toHaveLength(enPausa + 1);
    expect(screen.queryByText(PAUSA)).toBeNull();
    await avanzar(30 * SEG);
    expect(consultas()).toHaveLength(enPausa + 2);
  });

  it("Una consulta lenta no se encima con la siguiente", async () => {
    let enCurso = 0;
    let maximo = 0;
    const { consultas } = await abierta(
      despuesDeLaPrimera(async () => {
        maximo = Math.max(maximo, ++enCurso);
        await new Promise((ok) => setTimeout(ok, 45 * SEG));
        enCurso -= 1;
        return respuestaJson(200, { mensajes: [], hay_mas: false, puede_escribir: true });
      }),
    );
    await avanzar(90 * SEG);
    expect(maximo).toBe(1);
    // La segunda sale a los 30 s y termina a los 75 s, así que la tercera espera hasta los 105 s.
    expect(consultas()).toHaveLength(2);
    await avanzar(15 * SEG);
    expect(consultas()).toHaveLength(3);
  });

  it("Una falla espacia las consultas y conserva lo leído", async () => {
    const horas: number[] = [];
    let fallas = 0;
    await abierta(
      despuesDeLaPrimera(() => {
        horas.push(Date.now());
        return ++fallas <= 4 ? errorJson(500, "Ocurrió un error interno. Intente de nuevo.") : respuestaJson(200, { mensajes: [], hay_mas: false, puede_escribir: true });
      }),
    );
    const inicio = Date.now();
    for (let i = 0; i < 9; i++) {
      await avanzar(MIN);
      // Tocar la conversación evita la pausa sin pedir nada.
      fireEvent.keyDown(screen.getByRole("log"), { key: "ArrowUp" });
      expect(screen.getByText("Sí, la reviso hoy.")).toBeInTheDocument();
      if (i === 0) expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    }
    const esperas = horas.map((h, i) => Math.round((h - (horas[i - 1] ?? inicio)) / SEG));
    // Tras cuatro fallas la quinta responde y la espera vuelve a 30 segundos.
    expect(esperas.slice(0, 6)).toEqual([30, 60, 120, 120, 120, 30]);
    expect(screen.queryByRole("alert")).toBeNull();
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
  ])("Abrir, volver a la pestaña y enviar ponen al día la conversación · %s", async (caso, accion) => {
    const { consultas } = await abierta();
    if (caso === "envía un mensaje") escribir("Texto inventado");
    await avanzar(5 * MIN + 10 * SEG);
    expect(screen.getByText(PAUSA)).toBeInTheDocument();
    const antes = consultas().length;
    await accion();
    await avanzar(0);
    expect(consultas()).toHaveLength(antes + 1);
    expect(screen.queryByText(PAUSA)).toBeNull();
    await avanzar(30 * SEG - 1);
    expect(consultas()).toHaveLength(antes + 1);
    await avanzar(1);
    expect(consultas()).toHaveLength(antes + 2);
  });

  it("La conversación dice cuándo se revisó por última vez", async () => {
    vi.setSystemTime(new Date("2026-12-24T10:14:31-05:00"));
    await abierta();
    expect(screen.getByText(linea("10:14"))).toBeInTheDocument();
    await avanzar(31 * SEG);
    const dicha = screen.getByText(linea("10:15"));
    expect(dicha.closest("[aria-live], [role='status'], [role='log']")).toBeNull();
    await avanzar(5 * MIN);
    expect(screen.queryByText(/Última revisión/)).toBeNull();
    expect(screen.getByText(PAUSA)).toBeInTheDocument();
  });

  it("Con más de 50 mensajes nuevos se pide el resto enseguida", async () => {
    const { consultas, hilos } = await abierta();
    hilos.mia.push(...Array.from({ length: 70 }, (_, i) => mensaje(300 + i, "COORDINACION")));
    await avanzar(30 * SEG);
    expect(consultas().map((l) => parametro(l, "desde"))).toEqual([null, "202", "349"]);
    expect(screen.getByText("Texto inventado 369.")).toBeInTheDocument();
  });

  it("Un 404 de la ruta 40 no se reintenta por reloj y conserva lo leído y lo escrito", async () => {
    const { consultas } = await abierta(despuesDeLaPrimera(() => errorJson(404, "Not Found")));
    escribir("Borrador inventado");
    await avanzar(4 * MIN);
    expect(consultas()).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar los mensajes.");
    expect(screen.getByText("Sí, la reviso hoy.")).toBeInTheDocument();
    expect(campoDelMensaje()).toHaveValue("Borrador inventado");
  });

  it("Un 403 de una consulta por reloj limpia la conversación y la detiene", async () => {
    const { consultas } = await abierta(despuesDeLaPrimera(() => errorJson(403, "La conversación no está a su cargo.")));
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
    await avanzar(30 * SEG);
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
    await avanzar(60 * SEG);
    expect(document.querySelectorAll("[data-componente='conversacion']")).toHaveLength(1);
    expect(within(conversacionAbierta()!).getByRole("heading", { level: 2, name: "Docente de la sección 903" })).toBeInTheDocument();
    // Una al abrir cada una y las dos por reloj, que son solo de la 903.
    expect(de("GET", R40).map(profesorDe)).toEqual(["42", "43", "43", "43"]);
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

it("Escribir sin pausa no agrega consultas", async () => {
  const { consultas } = await abierta();
  for (const t of ["a", "ab", "abc"]) escribir(t);
  await avanzar(29 * SEG);
  expect(consultas()).toHaveLength(1);
  expect(campoDelMensaje()).toHaveValue("abc");
});
