// recordar_desde_p7.feature de la spec 028 (US-388, FR-358, FR-359, FR-360 y FR-371), los escenarios @corte1 con @delegado_a_vitest. Las
// rutas 36 y 37 simuladas copian la forma de las secciones 26.4 y 26.5 del contrato y de `app/rutas/avisos.py` del Back, con `null`, listas
// vacías, 404 y 500. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { epocaDeLosDatos } from "../../src/servicios/api";
import type { RecordatoriosDelCurso } from "../../src/servicios/recordatorios";
import { errorJson } from "../spec022/comun";
import {
  abrirP7,
  avanceCon,
  avanceConR17,
  coordinacionCurso,
  direccionAmb,
  fecha36,
  filaDe,
  idDe,
  R17_LISTO,
  R17_SIN_CARGA,
  R17_SIN_DECLARAR,
  recordatorios36,
  respuestaJson,
  seccion36,
  tarjetaDelCurso,
  ultimo,
  type Mundo,
} from "./comun";

const GET36 = "GET /api/recordatorios";
const POST37 = "POST /api/recordatorios";
const TRES = () => avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["SIN_CARGA", R17_SIN_CARGA], "999001/903": ["PUBLICADA", R17_SIN_DECLARAR] });
/** La 901 lista, la 902 sin carga y la 903 sin declarar, como las ve la ruta 36. */
const LAS_TRES = (cambios: Record<string, Partial<ReturnType<typeof seccion36>>> = {}) =>
  recordatorios36([
    seccion36("999001/901", { pendiente: false, ultimo: ultimo(1, 1, "2026-12-20T09:00:00-05:00"), ...cambios["901"] }),
    seccion36("999001/902", cambios["902"]),
    seccion36("999001/903", cambios["903"]),
  ]);
const con36 = (c: RecordatoriosDelCurso | Response) => ({ [GET36]: c instanceof Response ? c : respuestaJson(200, c) });
const cuerpoDe = (init: RequestInit | undefined) => JSON.parse(String(init?.body));
const nombres = (raiz: HTMLElement) => within(raiz).queryAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);
const filasVisibles = (raiz: HTMLElement) => within(raiz).getAllByRole("heading", { level: 3, name: /^Sección / }).map((h) => h.textContent);
async function p7(rutas: NonNullable<Mundo["rutas"]>, avance = TRES()) {
  const api = abrirP7({ usuario: coordinacionCurso(), avance, rutas });
  const curso = await tarjetaDelCurso();
  return { ...api, curso };
}

describe("US-388 · La coordinación recuerda desde «Avance del registro» y ve si se leyó", () => {
  it("P7 ofrece el recordatorio solo donde se puede enviar", async () => {
    const { curso } = await p7(con36(LAS_TRES()));
    await within(curso).findByRole("button", { name: "Enviar recordatorio a 2 secciones" });
    expect(within(filaDe(curso, "902")).getByRole("button", { name: "Enviar recordatorio a la sección 902" })).toHaveTextContent("Enviar recordatorio");
    expect(within(filaDe(curso, "903")).getByRole("button", { name: "Enviar recordatorio a la sección 903" })).toBeInTheDocument();
    expect(within(filaDe(curso, "901")).queryByRole("button", { name: /Enviar recordatorio/ })).toBeNull();
  });

  it("Enviar a todas pide confirmar cuántas secciones lo reciben", async () => {
    const { curso, de } = await p7(con36(recordatorios36([seccion36("999001/901"), seccion36("999001/902"), seccion36("999001/903", { recordada_hoy: true, ultimo: ultimo(1, 0, "2026-12-24T08:00:00-05:00") })])));
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 2 secciones" }));
    expect(within(curso).getByText("Se envía un recordatorio a los docentes de 2 secciones.")).toBeInTheDocument();
    expect(within(curso).getByRole("button", { name: "Enviar el recordatorio a los docentes de 2 secciones" })).toHaveTextContent("Enviar");
    fireEvent.click(within(curso).getByRole("button", { name: "Cancelar" }));
    expect(within(curso).queryByText(/Se envía un recordatorio/)).toBeNull();
    expect(de("POST", "/api/recordatorios")).toHaveLength(0);
  });

  it.each([
    ["sin leer", ultimo(1, 0), "Recordatorio enviado el 23/12/2026. Sin leer."],
    ["leído por su único docente", ultimo(1, 1), "Recordatorio enviado el 23/12/2026. Leído."],
    ["leído por sus dos docentes", ultimo(2, 2), "Recordatorio enviado el 23/12/2026. Leído."],
    ["leído por uno de sus dos docentes", ultimo(2, 1), "Recordatorio enviado el 23/12/2026. Lo leyó 1 de 2 docentes."],
    ["leído por dos de sus tres docentes", ultimo(3, 2), "Recordatorio enviado el 23/12/2026. Lo leyeron 2 de 3 docentes."],
  ] as const)("P7 dice si se leyó el último recordatorio · %s", async (_lectura, u, texto) => {
    const { curso } = await p7(con36(recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902", { ultimo: u, docentes: u.destinatarios }), seccion36("999001/903")])));
    const lectura = await waitFor(() => {
      const el = filaDe(curso, "902").querySelector<HTMLElement>("[data-lectura]");
      if (el === null) throw new Error("Sin lectura todavía.");
      return el;
    });
    expect(lectura.textContent).toBe(texto);
    // El punto oculto hace que el lector de pantalla oiga la frase entera cuando la marca va aparte.
    if (texto.endsWith("Sin leer.") || texto.endsWith("Leído.")) expect(lectura.querySelector(".sr-only")).toHaveTextContent(".");
  });

  it("Con el recordatorio de hoy el botón explica la espera", async () => {
    const { curso } = await p7(con36(recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902", { recordada_hoy: true, ultimo: ultimo(1, 0, "2026-12-24T08:00:00-05:00") }), seccion36("999001/903")])));
    const boton = await within(filaDe(await tarjetaDelCurso(), "902")).findByRole("button", { name: "Enviar recordatorio a la sección 902" });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAccessibleDescription("Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.");
    expect(within(filaDe(curso, "902")).getByText("Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.")).toBeInTheDocument();
    // La 902 no cuenta en el envío del curso: queda la 903 sola.
    expect(within(curso).getByRole("button", { name: "Enviar recordatorio a 1 sección" })).toBeInTheDocument();
  });

  it("La carrera ve P7 sin los controles del recordatorio", async () => {
    const api = abrirP7({ usuario: direccionAmb, avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["SIN_CARGA", R17_SIN_CARGA] }), rutas: { "GET /api/fecha-limite": respuestaJson(200, { fecha_limite: null }) } });
    const curso = await tarjetaDelCurso();
    expect(within(curso).queryByRole("button", { name: /Enviar recordatorio/ })).toBeNull();
    expect(within(curso).queryByText(/Recordatorio enviado/)).toBeNull();
    expect(screen.queryByRole("button", { name: /^(Todas|Faltan|Sin leer) \(/ })).toBeNull();
    expect(api.de("GET", "/api/recordatorios")).toHaveLength(0);
  });

  it("P7 no ofrece recordar una sección sin docente a quien enviarlo", async () => {
    const { curso } = await p7(con36(recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902"), seccion36("999001/903", { docentes: 0 })])));
    await within(curso).findByRole("button", { name: "Enviar recordatorio a 1 sección" });
    const fila = filaDe(curso, "903");
    expect(within(fila).getByText("La sección no tiene otro docente a quien recordar.")).toBeInTheDocument();
    expect(within(fila).queryByRole("button", { name: /Enviar recordatorio/ })).toBeNull();
  });

  it("P7 dice qué secciones no recibieron el recordatorio", async () => {
    let lecturas = 0;
    const { curso, de } = await p7({
      [GET36]: () => respuestaJson(200, LAS_TRES(lecturas++ === 0 ? {} : { "903": { pendiente: false } })),
      [POST37]: () => respuestaJson(201, { enviados: [{ seccion_id: idDe("999001/902"), destinatarios: 1 }], omitidas: [{ seccion_id: idDe("999001/903"), motivo: "SIN_PENDIENTE" }] }),
    });
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 2 secciones" }));
    fireEvent.click(within(curso).getByRole("button", { name: "Enviar el recordatorio a los docentes de 2 secciones" }));
    expect(await within(curso).findByText("Se envió a 1 de 2 secciones.")).toBeInTheDocument();
    await waitFor(() => expect(de("GET", "/api/recordatorios")).toHaveLength(2));
    expect(cuerpoDe(de("POST", "/api/recordatorios")[0].init)).toEqual({ secciones: [42, 43] });
  });

  it.each([
    ["la 902 y la 903 con pasos pendientes", "Enviar recordatorio a la sección 902", true],
    ["la 902 como única sección que puede recibirlo", "Enviar recordatorio a 1 sección", false],
  ] as const)("El envío a una sola sección sale con un clic · %s", async (_situacion, boton, conLaOtra) => {
    const lista = recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902"), seccion36("999001/903", conLaOtra ? {} : { pendiente: false })]);
    const { curso, de } = await p7({ [GET36]: respuestaJson(200, lista), [POST37]: respuestaJson(201, { enviados: [{ seccion_id: 42, destinatarios: 1 }], omitidas: [] }) });
    fireEvent.click(await within(curso).findByRole("button", { name: boton }));
    await waitFor(() => expect(de("POST", "/api/recordatorios")).toHaveLength(1));
    expect(cuerpoDe(de("POST", "/api/recordatorios")[0].init)).toEqual({ secciones: [42] });
    expect(de("POST", "/api/recordatorios")[0].url).toContain("asignatura=999001");
    expect(within(curso).queryByRole("button", { name: "Cancelar" })).toBeNull();
    expect(await within(curso).findByText("Se envió un recordatorio al docente de la sección 902.")).toBeInTheDocument();
  });

  it.each([
    ["la 902 y la 903", [[42, 1], [43, 1]], "Se envió un recordatorio a los docentes de 2 secciones."],
    ["la 902, con 1 en destinatarios", [[42, 1]], "Se envió un recordatorio al docente de la sección 902."],
    ["la 903, con 2 en destinatarios", [[43, 2]], "Se envió un recordatorio a los docentes de la sección 903."],
  ] as const)("P7 dice en pasado a quién se envió el recordatorio · %s", async (_enviadas, enviados, texto) => {
    const una = enviados.length === 1;
    const lista = recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902", una && enviados[0][0] === 43 ? { pendiente: false } : {}), seccion36("999001/903", una && enviados[0][0] === 42 ? { pendiente: false } : { docentes: 2 })]);
    const { curso } = await p7({ [GET36]: respuestaJson(200, lista), [POST37]: respuestaJson(201, { enviados: enviados.map(([seccion_id, destinatarios]) => ({ seccion_id, destinatarios })), omitidas: [] }) });
    if (una) fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 1 sección" }));
    else {
      fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 2 secciones" }));
      fireEvent.click(within(curso).getByRole("button", { name: "Enviar el recordatorio a los docentes de 2 secciones" }));
    }
    const dicho = await within(curso).findByText(texto);
    // Tras enviar, el foco va a lo que se dijo.
    await waitFor(() => expect(dicho.closest("[data-componente='resultado-del-envio']")).toHaveFocus());
  });

  it.each([
    ["Todas (3)", ["Sección 901", "Sección 902", "Sección 903"]],
    ["Faltan (2)", ["Sección 902", "Sección 903"]],
    ["Sin leer (1)", ["Sección 902"]],
  ] as const)("El filtro de P7 muestra solo las secciones elegidas · %s", async (filtro, secciones) => {
    const { curso } = await p7(con36(recordatorios36([seccion36("999001/901", { pendiente: false, ultimo: ultimo(1, 1) }), seccion36("999001/902", { ultimo: ultimo(1, 0) }), seccion36("999001/903")])));
    const boton = await within(curso).findByRole("button", { name: filtro });
    fireEvent.click(boton);
    expect(boton).toHaveAttribute("aria-pressed", "true");
    expect(filasVisibles(curso)).toEqual(secciones);
    expect(within(curso).getByRole("group", { name: "Mostrar secciones" })).toBeInTheDocument();
  });

  it("Con más de 100 secciones enviables P7 envía las 100 primeras", async () => {
    const todas = (recordadas: number) =>
      recordatorios36(Array.from({ length: 120 }, (_, i) => ({ ...seccion36("999001/902"), seccion_id: 1000 + i, numero: String(i + 1).padStart(3, "0"), recordada_hoy: i < recordadas })));
    let enviadas = false;
    const { curso, de } = await p7(
      {
        [GET36]: () => respuestaJson(200, todas(enviadas ? 100 : 0)),
        [POST37]: () => {
          enviadas = true;
          return respuestaJson(201, { enviados: Array.from({ length: 100 }, (_, i) => ({ seccion_id: 1000 + i, destinatarios: 1 })), omitidas: [] });
        },
      },
      avanceCon({ "999001/901": "PUBLICADA" }),
    );
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 100 secciones" }));
    fireEvent.click(within(curso).getByRole("button", { name: "Enviar el recordatorio a los docentes de 100 secciones" }));
    await waitFor(() => expect(de("POST", "/api/recordatorios")).toHaveLength(1));
    expect(cuerpoDe(de("POST", "/api/recordatorios")[0].init).secciones).toEqual(Array.from({ length: 100 }, (_, i) => 1000 + i));
    expect(await within(curso).findByRole("button", { name: "Enviar recordatorio a 20 secciones" })).toBeInTheDocument();
  });

  it.each([
    ["sin carga", "Sin carga"],
    ["con carga publicada y su R-17 sin declarar", "Declaración pendiente."],
    ["con su R-17 declarado", "R-17 declarado"],
  ] as const)("La fila de P7 del curso dice el estado de cada sección · %s", async (situacion, texto) => {
    const avance =
      situacion === "sin carga"
        ? avanceConR17({ "999001/902": ["SIN_CARGA", R17_SIN_CARGA] })
        : avanceConR17({ "999001/902": ["PUBLICADA", situacion.includes("sin declarar") ? R17_SIN_DECLARAR : R17_LISTO] });
    const { curso } = await p7(con36(recordatorios36([seccion36("999001/902", { pendiente: !situacion.includes("declarado"), ultimo: ultimo(1, 0) })])), avance);
    const fila = await waitFor(() => {
      const f = filaDe(curso, "902");
      if (f.querySelector("[data-lectura]") === null) throw new Error("Sin filas del curso todavía.");
      return f;
    });
    expect(within(fila).getByText(texto)).toBeInTheDocument();
    expect(fila.querySelector("[data-lectura]")).not.toBeNull();
    // La coordinación no ve «descargado» ni cambios sin declarar.
    expect(fila.textContent).not.toMatch(/descarg|borrador|sin declarar/i);
  });

  it("La vista de la carrera conserva sus filas de hoy", async () => {
    abrirP7({ usuario: direccionAmb, avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO] }), rutas: { "GET /api/fecha-limite": respuestaJson(200, { fecha_limite: null }) } });
    const curso = await tarjetaDelCurso();
    expect(within(curso).getByText("901 · Publicada")).toBeInTheDocument();
    expect(within(curso).queryByText("R-17 declarado")).toBeNull();
  });

  it("Una falla de la ruta 36 se dice y se puede reintentar", async () => {
    let n = 0;
    const { curso, de } = await p7({ [GET36]: () => (n++ === 0 ? errorJson(500, "Ocurrió un error interno. Intente de nuevo.") : respuestaJson(200, LAS_TRES())) });
    expect(await within(curso).findByText("No pudimos cargar el avance del curso 999001.")).toBeInTheDocument();
    expect(within(curso).queryByRole("button", { name: /Enviar recordatorio/ })).toBeNull();
    fireEvent.click(within(curso).getByRole("button", { name: "Volver a cargar el avance" }));
    await waitFor(() => expect(de("GET", "/api/recordatorios")).toHaveLength(2));
    expect(await within(curso).findByRole("button", { name: "Enviar recordatorio a 2 secciones" })).toBeInTheDocument();
  });

  // Lo que los escenarios no fijan y el contrato sí: el 404 de un Back sin la ruta, el 403 y el 409 con su detail.
  it("Con un Back sin la ruta 36, P7 del curso se ve como hoy", async () => {
    const { curso } = await p7(con36(errorJson(404, "Not Found")));
    await waitFor(() => expect(curso.textContent).toContain("901 · Publicada"));
    expect(curso.textContent).not.toMatch(/No pudimos cargar el avance/);
    expect(screen.queryByRole("button", { name: /Enviar recordatorio/ })).toBeNull();
  });

  it("El 403 de la ruta 36 dice su detail", async () => {
    const { curso } = await p7(con36(errorJson(403, "El curso no está a su cargo.")));
    expect(await within(curso).findByText("El curso no está a su cargo.")).toBeInTheDocument();
    expect(within(curso).queryByRole("button", { name: "Volver a cargar el avance" })).toBeNull();
  });

  it("El 409 de la ruta 37 dice su detail junto a la sección y vuelve a pedir la ruta 36", async () => {
    const { curso, de } = await p7({ [GET36]: respuestaJson(200, LAS_TRES()), [POST37]: errorJson(409, "Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.") });
    fireEvent.click(await within(filaDe(await tarjetaDelCurso(), "903")).findByRole("button", { name: "Enviar recordatorio a la sección 903" }));
    expect(await within(filaDe(curso, "903")).findByText("Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.")).toBeInTheDocument();
    await waitFor(() => expect(de("GET", "/api/recordatorios")).toHaveLength(2));
  });

  it("Enviar un recordatorio no vacía la memoria de las otras pantallas", async () => {
    const { curso } = await p7({ [GET36]: respuestaJson(200, LAS_TRES({ "903": { pendiente: false } })), [POST37]: respuestaJson(201, { enviados: [{ seccion_id: 42, destinatarios: 1 }], omitidas: [] }) });
    const antes = epocaDeLosDatos();
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 1 sección" }));
    await within(curso).findByText("Se envió un recordatorio al docente de la sección 902.");
    expect(epocaDeLosDatos()).toBe(antes);
  });

  it("Una respuesta de la ruta 36 con otra forma no inventa secciones", async () => {
    const { curso } = await p7(con36(respuestaJson(200, { secciones: [{ seccion_id: 42 }] })));
    expect(await within(curso).findByText("No pudimos cargar el avance del curso 999001.")).toBeInTheDocument();
  });

  it("La ruta 36 sin secciones deja la tabla de hoy", async () => {
    const { curso } = await p7(con36(recordatorios36([], fecha36("EN_PLAZO", 6))));
    await waitFor(() => expect(curso.textContent).toContain("901 · Publicada"));
    expect(nombres(curso)).not.toContain("Enviar recordatorio");
  });
});
