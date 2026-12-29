// US-403, @corte4. Ruta 34 con dos conteos independientes, y ruta 39 con ambas listas.
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Manejador } from "../spec022/comun";
import {
  abrir, avisosConChat, campana, conDocente, coordinacionCurso, delDocente, direccionAmb, documentosDeP13,
  errorJson, esperarP13, parametro, profesor902, R39, R40, R42, reposo, respuestaJson, sinExport,
} from "./comun_mensajes";

const curso = coordinacionCurso();
const carrera = direccionAmb;
const nombreCurso = "Coordinación del curso 999001";
const nombreCarrera = "Coordinación de la carrera Ingeniería Inventada";
const texto = "Mensaje inventado que solo se lee en el hilo.";
const hilo = (lado: "COORDINACION" | "CARRERA" = "COORDINACION") => ({
  asignatura: "999001", carrera: "AMB", carrera_nombre: "Ingeniería Inventada", lado,
  sin_leer: 2, ultimo_en: "2026-12-29T09:40:00-05:00", puede_escribir: true,
});
const avisos = (docentes: number, carreras: number) => ({ ...avisosConChat(docentes), sin_leer_con_la_carrera: carreras });
const pendientes = () => [sinExport("999001/902"), sinExport("999002/901")];

async function abrirPanel() {
  await esperarP13();
  fireEvent.click(campana());
  return screen.findByRole("region", { name: "Avisos" });
}

describe("@corte4 · US-403", () => {
  it.each([
    [curso, "COORDINACION", nombreCarrera, "curso 999001"],
    [carrera, "CARRERA", nombreCurso, "carrera Ingeniería Inventada"],
  ] as const)("La campana, el panel y «Mi siguiente paso» cuentan el hilo con la carrera", async (usuario, lado, contraparte, detalle) => {
    let sinLeer = 1;
    const rutas: Record<string, Manejador | Response> = {
      "GET /api/avisos": () => respuestaJson(200, avisos(0, sinLeer)),
      [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [], con_la_carrera: [hilo(lado)] }),
      [`GET ${R40}`]: () => respuestaJson(200, {
        mensajes: [{ mensaje_id: 202, lado: lado === "CARRERA" ? "COORDINACION" : "CARRERA", texto, enviado_en: "2026-12-29T09:40:00-05:00" }],
        hay_mas: false, puede_escribir: true,
      }),
      [`POST ${R42}`]: () => {
        sinLeer = 0;
        return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
      },
    };
    const { de } = abrir({ usuario, fragmento: "#/siguiente", rutas });
    const linea = `${contraparte}, ${detalle}, 2 mensajes sin leer`;
    expect(await screen.findByRole("button", { name: "Avisos, 1 sin leer" })).toBeInTheDocument();
    const panel = await abrirPanel();
    const tarjeta = await screen.findByRole("region", { name: "Mensajes nuevos" });
    expect(within(tarjeta).getByRole("link", { name: linea })).toBeInTheDocument();
    expect(tarjeta).not.toHaveTextContent(texto);
    expect(panel).not.toHaveTextContent(texto);
    expect(de("GET", R40)).toHaveLength(0);
    fireEvent.click(await within(panel).findByRole("link", { name: linea }));
    expect(await screen.findByRole("heading", { level: 2, name: contraparte })).toHaveFocus();
    expect(await within(await screen.findByRole("log")).findByText(texto)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /^Avisos$/ })).toBeInTheDocument();
    expect(de("GET", R40).map((l) => parametro(l, "carrera"))).toEqual(["AMB"]);
    expect(window.location.hash).toBe("#/mensajes");
    expect(JSON.stringify(window.history.state)).not.toMatch(/AMB|999001/);
  });

  it("La campana suma conversaciones y no mensajes", async () => {
    abrir({ usuario: curso, rutas: {
      "GET /api/avisos": () => respuestaJson(200, avisos(1, 1)),
      [`GET ${R39}`]: () => respuestaJson(200, {
        conversaciones: [conDocente(42, ["902"], { sin_leer: 3 })],
        con_la_carrera: [{ ...hilo(), sin_leer: 1 }],
      }),
    } });
    expect(await screen.findByRole("button", { name: "Avisos, 2 sin leer" })).toBeInTheDocument();
    const panel = await abrirPanel();
    expect((await within(panel).findAllByRole("link")).map((a) => a.textContent)).toEqual([
      "Docente de la sección 902, curso 999001, 3 mensajes sin leer",
      `${nombreCarrera}, curso 999001, 1 mensaje sin leer`,
    ]);
  });

  it.each([404, 500])("Si la lista de conversaciones falla se dice solo cuántas son", async (estado) => {
    abrir({ usuario: curso, rutas: {
      "GET /api/avisos": () => respuestaJson(200, avisos(1, 1)),
      [`GET ${R39}`]: () => errorJson(estado, estado === 404 ? "Not Found" : "Ocurrió un error interno. Intente de nuevo."),
    } });
    const panel = await abrirPanel();
    const tarjeta = await screen.findByRole("region", { name: "Mensajes nuevos" });
    await reposo();
    for (const region of [panel, tarjeta]) {
      expect(within(region).getByText("Tiene 2 conversaciones con mensajes sin leer.")).toBeInTheDocument();
      expect(within(region).getByRole("link", { name: "Abrir Mensajes" })).toHaveAttribute("href", "#/mensajes");
      expect(within(region).queryByRole("alert")).toBeNull();
    }
  });

  it("Un conteo viejo se corrige con una sola petición", async () => {
    let lecturas = 0;
    const { de } = abrir({ usuario: carrera, rutas: {
      "GET /api/avisos": () => respuestaJson(200, avisos(0, lecturas++ === 0 ? 1 : 0)),
      [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [], con_la_carrera: [] }),
    } });
    await esperarP13();
    await waitFor(() => expect(de("GET", R39)).toHaveLength(1));
    await waitFor(() => expect(campana()).toHaveAccessibleName("Avisos"));
    await reposo();
    expect(de("GET", "/api/avisos")).toHaveLength(2);
    expect(screen.queryByRole("region", { name: "Mensajes nuevos" })).toBeNull();
  });

  it("Un conteo viejo se corrige con una sola petición", async () => {
    let lecturas = 0;
    const { de } = abrir({ usuario: curso, rutas: {
      "GET /api/avisos": () => respuestaJson(200, avisos(1, lecturas++ === 0 ? 1 : 0)),
      [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [conDocente(42, ["902"], { sin_leer: 1 })], con_la_carrera: [] }),
    } });
    const tarjeta = await screen.findByRole("region", { name: "Mensajes nuevos" });
    expect(await within(tarjeta).findByRole("link", { name: "Docente de la sección 902, curso 999001, 1 mensaje sin leer" })).toBeInTheDocument();
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(2));
    expect(campana()).toHaveAccessibleName("Avisos, 1 sin leer");
  });

  it("La tarjeta «Mensajes nuevos» va al final de «Mi siguiente paso»", async () => {
    abrir({ usuario: profesor902, secciones: pendientes(), rutas: {
      "GET /api/avisos": () => respuestaJson(200, avisosConChat(1)),
      [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [delDocente({ sin_leer: 1 })] }),
    } });
    expect(await screen.findByRole("button", { name: "Avisos, 1 sin leer" })).toBeInTheDocument();
    const anteriores = await waitFor(() => {
      const documentos = documentosDeP13();
      expect(documentos.length).toBeGreaterThan(0);
      return documentos;
    });
    cleanup();
    abrir({ usuario: curso, secciones: pendientes(), rutas: {
      "GET /api/avisos": () => respuestaJson(200, avisos(0, 1)),
      [`GET ${R39}`]: () => respuestaJson(200, { conversaciones: [], con_la_carrera: [hilo()] }),
    } });
    const tarjeta = await screen.findByRole("region", { name: "Mensajes nuevos" });
    expect(await within(tarjeta).findByRole("link", { name: `${nombreCarrera}, curso 999001, 2 mensajes sin leer` })).toBeInTheDocument();
    expect(documentosDeP13().slice(0, anteriores.length)).toEqual(anteriores);
    expect(screen.getByRole("article").compareDocumentPosition(tarjeta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tarjeta.querySelector("button")).toBeNull();
  });
});
