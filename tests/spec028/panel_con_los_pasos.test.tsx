// panel_con_los_pasos.feature de la spec 028 (US-385, FR-368 y FR-369), los escenarios @corte1 con @delegado_a_vitest. Solo datos
// inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { declaracionDe } from "../respuestas_mejora";
import { borradorClasificado, TRES_LISTAS } from "../spec022/analisis_comun";
import { errorJson } from "../spec022/comun";
import {
  abrir,
  abrirP4,
  abrirPanel,
  ajena,
  analisisDe,
  avanceConR17,
  AVISOS_VACIOS,
  avisoDe,
  avisosCon,
  campana,
  coordinacionCurso,
  cursoCon,
  cursoDeclarado,
  declarada,
  direccionAmb,
  documentosDelPanel,
  documentosDeP13,
  entradaDelMenu,
  esperarP13,
  fechaDe,
  listaLa,
  marcasAhora,
  panel,
  pendiente,
  principales,
  profesor902,
  publicada,
  R17_LISTO,
  recordatorioDe,
  respuestaJson,
  rutaDeAvisos,
  sinDescargar,
  sinExport,
  textosDe,
} from "./comun";

/** La 902 en el paso 1 y la 903 en el paso 3 de profesor.902. */
const PASO1_Y_PASO3 = { secciones: [sinExport("999001/902"), publicada("999001/903")], analisis: { 503: analisisDe("999001/903", ["1.1", "2.1"]) } };

const lecturas = (de: (m: string, r: string) => unknown[]) => de("POST", "/api/avisos/lectura");

describe("US-385 · El panel dice los mismos pasos que «Mi siguiente paso»", () => {
  it("El panel y «Mi siguiente paso» nombran los mismos documentos en el mismo orden", async () => {
    abrir({ usuario: profesor902, ...PASO1_Y_PASO3, rutas: rutaDeAvisos(AVISOS_VACIOS) });
    await esperarP13();
    await waitFor(() => expect(documentosDeP13()).toEqual(["r17-42", "r17-43"]));
    const region = await abrirPanel();
    expect(documentosDelPanel(region)).toEqual(documentosDeP13());
    const a902 = within(avisoDe(region, "r17-42"));
    expect(a902.getByText("R-17 de la sección 902 del curso 999001 · Paso 1 de 4")).toBeInTheDocument();
    expect(a902.getByRole("button", { name: "Subir el export de la sección 902" })).toBeInTheDocument();
    const a903 = within(avisoDe(region, "r17-43"));
    expect(a903.getByText("R-17 de la sección 903 del curso 999001 · Paso 3 de 4")).toBeInTheDocument();
    expect(a903.getByRole("button", { name: "Declarar el R-17 de la sección 903" })).toBeInTheDocument();
    // Lo que no debe pasar: un Primary button o la marca «Ahora» dentro del panel.
    expect(within(region).queryByText("Ahora")).toBeNull();
  });

  it.each([
    ["paso 1 del R-17 de una sección", { secciones: [sinExport("999001/902")] }, "Subir el export de la sección 902", "#/secciones/42/subir"],
    ["paso 2 del R-17 de una sección", { secciones: [publicada("999001/902")], analisis: { 502: analisisDe("999001/902", []) } }, "Escribir el análisis de la sección 902", "#/cargas/502?paso=2"],
    ["paso 3 del R-17 de una sección", { secciones: [publicada("999001/902")], analisis: { 502: analisisDe("999001/902", ["1.1", "2.1"]) } }, "Declarar el R-17 de la sección 902", "#/cargas/502?paso=3"],
    ["paso 4 del R-17 de una sección", { secciones: [sinDescargar("999001/902")], analisis: { 502: analisisDe("999001/902", ["1.1"], { pis: ["1.1"] }) } }, "Descargar el R-17 de la sección 902", "#/cargas/502?paso=4"],
  ])("Cada aviso lleva a la pantalla donde se resuelve", async (_paso, mundo, boton, destino) => {
    abrir({ usuario: profesor902, fragmento: "#/secciones", ...mundo, rutas: rutaDeAvisos(AVISOS_VACIOS) });
    const region = await abrirPanel();
    fireEvent.click(within(region).getByRole("button", { name: boton }));
    await waitFor(() => expect(window.location.hash).toBe(destino));
    expect(panel()).toBeNull();
    expect(campana()).toHaveAttribute("aria-expanded", "false");
  });

  it("Cada aviso lleva a la pantalla donde se resuelve", async () => {
    const porDeclarar = { ...TRES_LISTAS, borrador: borradorClasificado(2, "El tema se dictó con retraso.", "Adelantar el tema.") };
    abrir({ usuario: coordinacionCurso(["999001"], false), fragmento: "#/secciones", cursos: { "999001": porDeclarar }, rutas: rutaDeAvisos(AVISOS_VACIOS) });
    const region = await abrirPanel();
    fireEvent.click(within(region).getByRole("button", { name: "Declarar el R-18 del curso 999001" }));
    await waitFor(() => expect(window.location.hash).toBe("#/r18?asignatura=999001"));
    expect(panel()).toBeNull();
  });

  it("El aviso desaparece al resolverse", async () => {
    const pis = ["1.1"];
    const analisis = analisisDe("999001/903", pis, { pis });
    let declaro = false;
    abrirP4({
      usuario: profesor902,
      seccion: "999001/903",
      secciones: () => respuestaJson(200, [declaro ? declarada("999001/903") : publicada("999001/903")]),
      analisis: { 503: analisis },
      rutas: {
        ...rutaDeAvisos(AVISOS_VACIOS),
        "POST /api/cargas/503/mejora/declaracion": () => {
          declaro = true;
          return respuestaJson(201, declaracionDe(analisis.datos, textosDe(pis)));
        },
        "PUT /api/cargas/503/mejora/borrador": () => respuestaJson(200, analisis.mejora.borrador),
      },
    });
    let region = await abrirPanel();
    expect(within(region).getByRole("button", { name: "Declarar el R-17 de la sección 903" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    const declarar = await screen.findByRole("button", { name: "Guardar declaración" });
    await waitFor(() => expect(declarar).toBeEnabled());
    fireEvent.click(declarar);
    await screen.findByText("Declaró el R-17 de la sección 903. Ya puede descargarlo.");
    region = await abrirPanel();
    // Lo que no debe pasar: el panel sigue pidiendo declarar la 903.
    expect(within(region).queryByRole("button", { name: "Declarar el R-17 de la sección 903" })).toBeNull();
  });

  it.each([
    [
      "coordinacion.curso",
      "su R-18 en espera de los R-17 de otros profesores",
      { usuario: coordinacionCurso(["999001"], false), cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]) } },
    ],
    [
      "direccion.amb",
      "el R-18 de un curso que no coordina listo para descargar",
      {
        usuario: direccionAmb,
        avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["PUBLICADA", R17_LISTO], "999001/903": ["PUBLICADA", R17_LISTO] }),
        cursos: { "999001": cursoDeclarado(["901", "902", "903"], false) },
      },
    ],
    ["profesor.902", "una sección sin plan de medición", { usuario: profesor902, secciones: [sinExport("999001/902", { tiene_plan: false })] }],
  ])("El panel no trae lo que le toca a otra persona", async (_cuenta, _documento, mundo) => {
    abrir({ fragmento: "#/secciones", ...mundo, rutas: rutaDeAvisos(AVISOS_VACIOS) });
    const region = await abrirPanel();
    expect(documentosDelPanel(region)).toEqual([]);
    expect(within(region).getByText("No tiene avisos.")).toBeInTheDocument();
  });

  it("Sin pendientes el panel lo dice", async () => {
    abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [ajena(sinExport("999001/902"))], rutas: rutaDeAvisos(AVISOS_VACIOS) });
    const region = await abrirPanel();
    expect(within(region).getByText("No tiene avisos.")).toBeInTheDocument();
    expect(within(region).queryByRole("alert")).toBeNull();
  });

  it("Una falla al leer los pasos se dice y se puede reintentar", async () => {
    let falla = true;
    const { de } = abrir({
      usuario: profesor902,
      fragmento: "#/cargas",
      secciones: () => (falla ? errorJson(500, "Ocurrió un error interno. Intente de nuevo.") : respuestaJson(200, [sinExport("999001/902")])),
      rutas: rutaDeAvisos(AVISOS_VACIOS),
    });
    const region = await abrirPanel();
    const alerta = within(region).getByRole("alert");
    expect(alerta).toHaveTextContent("No pudimos cargar sus avisos.");
    expect(within(region).queryByText("No tiene avisos.")).toBeNull();
    const antes = de("GET", "/api/secciones").length;
    falla = false;
    fireEvent.click(within(alerta).getByRole("button", { name: "Volver a cargar los avisos" }));
    expect(await within(region).findByRole("button", { name: "Subir el export de la sección 902" })).toBeInTheDocument();
    expect(de("GET", "/api/secciones").length).toBeGreaterThan(antes);
  });

  it("El panel se maneja con el teclado", async () => {
    const u = userEvent.setup();
    abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [sinExport("999001/902")], rutas: rutaDeAvisos(AVISOS_VACIOS) });
    await screen.findByRole("heading", { level: 1, name: "Mis secciones" });
    campana().focus();
    await u.keyboard("{Enter}");
    const region = await screen.findByRole("region", { name: "Avisos" });
    expect(within(region).getByRole("heading", { level: 2, name: "Avisos" })).toHaveFocus();
    expect(campana()).toHaveAttribute("aria-expanded", "true");
    expect(campana().getAttribute("aria-controls")).toBe(region.id);
    await u.keyboard("{Escape}");
    expect(panel()).toBeNull();
    expect(campana()).toHaveFocus();
  });

  it("La fecha y el recordatorio no cambian el orden, la marca ni el conteo de «Mi siguiente paso»", async () => {
    const sin = abrir({ usuario: profesor902, ...PASO1_Y_PASO3, rutas: rutaDeAvisos(errorJson(404, "No encontrado.")) });
    await esperarP13();
    await waitFor(() => expect(documentosDeP13()).toEqual(["r17-42", "r17-43"]));
    const ordenSin = documentosDeP13();
    await waitFor(() => expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 2 pendientes"));
    sin.unmount();
    abrir({
      usuario: profesor902,
      ...PASO1_Y_PASO3,
      rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", "CERCA", 2)], recordatorios: [recordatorioDe("999001/903", 15)] })),
    });
    await esperarP13();
    await screen.findByText("La coordinación del curso le recordó este paso el 27/12/2026.");
    expect(documentosDeP13()).toEqual(ordenSin);
    expect(marcasAhora()).toHaveLength(1);
    expect(principales()).toHaveLength(1);
    await waitFor(() => expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 2 pendientes"));
  });

  it("El cuarto pendiente recordado sale en el panel y no en «Mi siguiente paso»", async () => {
    const cuatro = [sinExport("999001/901"), sinExport("999001/902"), sinExport("999001/903"), sinExport("999002/901")];
    const { de } = abrir({
      usuario: profesor902,
      secciones: cuatro,
      rutas: { ...rutaDeAvisos(avisosCon({ recordatorios: [recordatorioDe("999002/901", 21)] })), "POST /api/avisos/lectura": () => new Response(null, { status: 204 }) },
    });
    await esperarP13();
    await waitFor(() => expect(documentosDeP13()).toEqual(["r17-41", "r17-42", "r17-43"]));
    await waitFor(() => expect(campana()).toHaveAccessibleName("Avisos, 1 sin leer"));
    expect(screen.queryByText(/le recordó este paso/)).toBeNull();
    expect(lecturas(de)).toHaveLength(0);
    const region = await abrirPanel();
    expect(documentosDelPanel(region)).toEqual(["r17-41", "r17-42", "r17-43", "r17-44"]);
    expect(within(avisoDe(region, "r17-44")).getByText("La coordinación del curso le recordó este paso el 27/12/2026.")).toBeInTheDocument();
    await waitFor(() => expect(lecturas(de)).toHaveLength(1));
    expect(JSON.parse(String((lecturas(de)[0] as { init: RequestInit }).init.body))).toEqual({ recordatorios: [21] });
  });

  it.each([404, 500])("«Mi siguiente paso» se dibuja completa sin la ruta 34", async (estado) => {
    const { de } = abrir({ usuario: profesor902, ...PASO1_Y_PASO3, rutas: rutaDeAvisos(errorJson(estado, "Falla inventada.")) });
    await esperarP13();
    await waitFor(() => expect(documentosDeP13()).toEqual(["r17-42", "r17-43"]));
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(1));
    expect(screen.queryByText(/fecha límite/)).toBeNull();
    expect(screen.queryByText(/le recordó/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("Falla inventada.")).toBeNull();
  });
});
