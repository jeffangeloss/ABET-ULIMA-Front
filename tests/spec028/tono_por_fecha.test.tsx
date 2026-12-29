// tono_por_fecha.feature de la spec 028 (US-390, FR-363, FR-369 y FR-385), los escenarios @corte1 con @delegado_a_vitest. El estado y
// los días los da la ruta 34 simulada, como el Back con el día de Lima. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import type { Seccion } from "../../src/servicios/tipos";
import indexCss from "../../src/index.css?raw";
import { borradorClasificado, TRES_LISTAS } from "../spec022/analisis_comun";
import { errorJson } from "../spec022/comun";
import {
  abrir,
  abrirPanel,
  analisisDe,
  avisoDe,
  avisosCon,
  coordinacionCurso,
  cursoCon,
  declarada,
  descargada,
  documentosDeP13,
  esperarP13,
  esperarTitulo,
  fechaDe,
  listaLa,
  panel,
  pendiente,
  profesor901,
  profesor902,
  rutaDeAvisos,
  sinDescargar,
  sinExport,
  type Mundo,
} from "./comun";

const LECTURA = { "POST /api/avisos/lectura": () => new Response(null, { status: 204 }) };
const POR_DECLARAR_R18 = { ...TRES_LISTAS, borrador: borradorClasificado(2, "El tema se dictó con retraso.", "Adelantar el tema.") };
/** La 911 de un curso inventado de otra carrera, 999003. */
const seccion911: Seccion = { ...sinExport("999002/902"), seccion_id: 46, asignatura: { codigo: "999003", nombre: "Curso de prueba de otra carrera" }, numero: "911" };
const linea = () => document.querySelector<HTMLElement>("[data-componente='linea-de-lo-vencido']");

describe("US-390 · El aviso cambia de tono cuando la fecha se acerca y cuando vence", () => {
  it.each([
    ["EN_PLAZO", 7, "La fecha límite del registro es el 30/12/2026."],
    ["CERCA", 2, "Faltan 2 días para la fecha límite del registro, el 30/12/2026."],
    ["CERCA", 1, "Falta 1 día para la fecha límite del registro, el 30/12/2026."],
    ["CERCA", 0, "La fecha límite del registro es hoy."],
    ["VENCIDA", -1, "La fecha límite del registro venció el 30/12/2026. Todavía puede registrar."],
  ] as const)("El aviso escribe la fecha según su estado", async (estado, dias, texto) => {
    abrir({ usuario: profesor902, secciones: [sinExport("999001/902")], rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", estado, dias)] })) });
    await esperarP13();
    const enP13 = await screen.findByText(texto);
    expect(screen.getByRole("main").querySelector("[data-documento='r17-42']")).toContainElement(enP13);
    const region = await abrirPanel();
    expect(within(avisoDe(region, "r17-42")).getByText(texto)).toBeInTheDocument();
    // Lo que no debe pasar: la fecha en otro formato o el texto de la coordinación.
    expect(screen.queryByText(/Los docentes todavía pueden registrar/)).toBeNull();
    expect(screen.queryByText(/2026-12-30/)).toBeNull();
  });

  it("El tono no depende solo del color", async () => {
    abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [sinExport("999001/902")], rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", "VENCIDA", -1)] })) });
    const region = await abrirPanel();
    const aviso = within(avisoDe(region, "r17-42"));
    const marca = aviso.getByText("Vencido");
    expect(aviso.getByText("La fecha límite del registro venció el 30/12/2026. Todavía puede registrar.")).toBeInTheDocument();
    expect(marca.className).toContain("text-error-texto");
    expect(marca.className).toContain("bg-error-fondo");
    const tokens = leerTokensDeColor(indexCss);
    expect(razonDeContraste(tokens["error-texto"], tokens["error-fondo"])).toBeGreaterThanOrEqual(4.5);
  });

  it("Sin pendientes no hay aviso de fecha", async () => {
    abrir({ usuario: profesor901, fragmento: "#/secciones", secciones: [descargada("999001/901")], rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", "VENCIDA", -1)] })) });
    const region = await abrirPanel();
    expect(within(region).getByText("No tiene avisos.")).toBeInTheDocument();
    expect(region.textContent).not.toMatch(/fecha límite/);
  });

  it("La fecha acompaña al R-17 y no al R-18", async () => {
    abrir({ usuario: coordinacionCurso(["999001"], false), fragmento: "#/secciones", cursos: { "999001": POR_DECLARAR_R18 }, rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", "VENCIDA", -1)] })) });
    const region = await abrirPanel();
    const aviso = avisoDe(region, "r18-999001");
    expect(within(aviso).getByRole("button", { name: "Declarar el R-18 del curso 999001" })).toBeInTheDocument();
    expect(aviso.textContent).not.toMatch(/fecha límite/);
  });

  it("Un curso sin fecha deja el aviso como estaba", async () => {
    abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [sinExport("999001/902")], rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999002", "VENCIDA", -1)] })) });
    const region = await abrirPanel();
    const aviso = avisoDe(region, "r17-42");
    expect(within(aviso).getByRole("button", { name: "Subir el export de la sección 902" })).toBeInTheDocument();
    expect(aviso.textContent).not.toMatch(/fecha/);
    expect(within(aviso).queryByText("Vencido")).toBeNull();
  });

  it.each([
    ["el paso 4 del R-17", { usuario: profesor902, secciones: [sinDescargar("999001/902")], analisis: { 502: analisisDe("999001/902", ["1.1"], { pis: ["1.1"] }) } }],
    ["la espera de los R-17 de otros", { usuario: coordinacionCurso(["999001"], false), cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]) } }],
    ["el fin con todo descargado", { usuario: profesor902, secciones: [descargada("999001/902")] }],
    ["el R-18 de un curso", { usuario: coordinacionCurso(["999001"], false), cursos: { "999001": POR_DECLARAR_R18 } }],
  ] as [string, Omit<Mundo, "rutas">][])("La fecha sale solo mientras el R-17 espera al docente", async (_situacion, mundo) => {
    abrir({ ...mundo, rutas: { ...rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", "VENCIDA", -1)] })), ...LECTURA } });
    await esperarP13();
    await waitFor(() => expect(screen.getByRole("main").querySelector("[data-estado]")).not.toBeNull());
    expect(screen.getByRole("main").textContent).not.toMatch(/fecha límite/);
    const region = await abrirPanel();
    expect(region.textContent).not.toMatch(/fecha límite/);
  });

  it.each([
    [
      "la 902 vencida",
      [sinExport("999001/902")],
      [fechaDe("999001", "VENCIDA", -1)],
      "Tiene 1 paso vencido, el R-17 de la sección 902. La fecha límite del registro venció el 30/12/2026.",
      "Ir al paso vencido de la sección 902",
    ],
    [
      "la 902 vencida y la 911, de un curso de otra carrera, con la fecha cerca",
      [sinExport("999001/902"), seccion911],
      [fechaDe("999001", "VENCIDA", -1), fechaDe("999003", "CERCA", 2, "2027-01-02")],
      "Tiene 1 paso vencido, el R-17 de la sección 902. La fecha límite del registro venció el 30/12/2026. Otro vence el 02/01/2027, el de la sección 911.",
      "Ir al paso vencido de la sección 902",
    ],
    ["la 902 y la 903 vencidas", [sinExport("999001/902"), sinExport("999001/903")], [fechaDe("999001", "VENCIDA", -1)], "Tiene 2 pasos vencidos.", "Ver los 2 pasos vencidos"],
  ] as const)("La línea de lo vencido lleva al paso desde otra pantalla", async (_pasos, secciones, fechas, texto, control) => {
    abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [...secciones], rutas: rutaDeAvisos(avisosCon({ fechas: [...fechas] })) });
    await esperarTitulo("Mis secciones");
    await waitFor(() => expect(linea()).not.toBeNull());
    const franja = linea()!;
    expect(franja).toHaveTextContent(texto);
    const boton = within(franja).getByRole("button", { name: control });
    // Bajo la cabecera, antes del contenido.
    expect(screen.getByRole("banner").compareDocumentPosition(franja) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(franja.compareDocumentPosition(screen.getByRole("main")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(boton);
    if (control.startsWith("Ir al paso")) {
      await waitFor(() => expect(window.location.hash).toBe("#/secciones/42/subir"));
      // Lo que no debe pasar: la línea sigue en la pantalla a la que lleva.
      expect(linea()).toBeNull();
    } else {
      expect(await screen.findByRole("region", { name: "Avisos" })).toBeInTheDocument();
      expect(panel()).not.toBeNull();
    }
  });

  it.each([
    ["la 902 vencida y la cuenta en «Mi siguiente paso»", { fragmento: "#/siguiente", secciones: [sinExport("999001/902")], fechas: [fechaDe("999001", "VENCIDA", -1)] }],
    ["la 902 con la fecha cerca y ningún paso vencido", { fragmento: "#/secciones", secciones: [sinExport("999001/902")], fechas: [fechaDe("999001", "CERCA", 2)] }],
    ["la 902 ya declarada y la fecha límite vencida", { fragmento: "#/secciones", secciones: [declarada("999001/902")], fechas: [fechaDe("999001", "VENCIDA", -1)] }],
    ["la ruta 34 que responde 500", { fragmento: "#/secciones", secciones: [sinExport("999001/902")], fechas: null }],
  ] as const)("La línea de lo vencido no sale donde no hace falta", async (_situacion, m) => {
    const { de } = abrir({
      usuario: profesor902,
      fragmento: m.fragmento,
      secciones: [...m.secciones],
      rutas: { ...rutaDeAvisos(m.fechas === null ? errorJson(500, "Falla inventada.") : avisosCon({ fechas: [...m.fechas] })), ...LECTURA },
    });
    await esperarTitulo(m.fragmento === "#/siguiente" ? "Mi siguiente paso" : "Mis secciones");
    await waitFor(() => expect(de("GET", "/api/avisos").length).toBeGreaterThan(0));
    if (m.fragmento === "#/siguiente") await waitFor(() => expect(documentosDeP13()).toEqual(["r17-42"]));
    else expect(await screen.findByText(/sección 902/)).toBeInTheDocument();
    await new Promise((ok) => setTimeout(ok, 50));
    expect(linea()).toBeNull();
    expect(screen.queryByText(/paso vencido|pasos vencidos/)).toBeNull();
  });

  it("La línea de lo vencido no sale donde no hace falta", async () => {
    // La 902 vencida y la cuenta en la pantalla de ese mismo paso, a la que llega desde la línea.
    abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [sinExport("999001/902")], rutas: rutaDeAvisos(avisosCon({ fechas: [fechaDe("999001", "VENCIDA", -1)] })) });
    await waitFor(() => expect(linea()).not.toBeNull());
    fireEvent.click(within(linea()!).getByRole("button", { name: "Ir al paso vencido de la sección 902" }));
    await waitFor(() => expect(window.location.hash).toBe("#/secciones/42/subir"));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveFocus();
    await new Promise((ok) => setTimeout(ok, 50));
    expect(linea()).toBeNull();
  });
});
