import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import type { Constancia, IndicadorDeCarga, IndicadoresCarga, Mejora } from "../../src/servicios/tipos";
import { json, simularApi, type Respuesta } from "../ayudas";
import { constanciaPublicada701 } from "../respuestas";
import { declaracionDe, indicadores410, mejoraVacia } from "../respuestas_mejora";

// Escenarios @delegado_a_vitest de US-319 en specs/024-entregables-por-so/aceptacion/enlace_r17_por_so.feature del Back (T542 y
// T570 de la spec 024). Cada «it» lleva el título exacto del escenario, y un esquema repite ese título en cada fila con it.each.
// P4 lee los SO de los indicadores de la ruta 13 y pide la ruta 7 con so (contrato, sección 23). Datos inventados y valores
// esperados escritos a mano. El escenario sin declaración vigente usa la ruta 14 sin declaración.

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const TEXTOS: Record<string, { causa: string; accion: string }> = {
  "2.1": { causa: "La entrega coincidió con la semana de parciales.", accion: "Mover la entrega a la semana 10." },
  "2.2": { causa: "Los grupos no recibieron la rúbrica antes.", accion: "Publicar la rúbrica en la semana 8." },
  "5.1": { causa: "El trabajo en equipo se evaluó solo al final.", accion: "Revisar el trabajo en equipo en dos avances." },
  "6.1": { causa: "Los problemas se resolvieron sin tabla de datos.", accion: "Pedir la tabla de datos desde la semana 3." },
};

/** Un indicador de la ruta 13 con el SO y el PI dados, sobre uno de la 410 de 450002 que ya trae todas las demás claves. */
function indicadorDe(pi: string): IndicadorDeCarga {
  return { ...indicadores410.indicadores[0], so: Number(pi.split(".")[0]), pi, hallazgo: `${pi}: 63,6 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.` };
}

function indicadoresDe(cargaId: number, pis: string[]): IndicadoresCarga {
  return { ...indicadores410, carga_id: cargaId, indicadores: pis.map(indicadorDe) };
}

const constanciaDe = (cargaId: number): Constancia => ({ ...constanciaPublicada701, carga_id: cargaId });

function libro(nombre: string | null): Response {
  const cabeceras: Record<string, string> = { "content-type": XLSX };
  if (nombre !== null) cabeceras["content-disposition"] = nombre;
  return new Response("PK-inventado", { status: 200, headers: cabeceras });
}

interface Montaje {
  cargaId: number;
  pis: string[];
  /** Ruta 14 con la declaración vigente, o sin ella. */
  declarada?: boolean;
  ruta13?: Respuesta;
  /** La respuesta de la ruta 7, por el valor de so (o null sin so). */
  libro?: (so: string | null) => Response | Promise<Response>;
}

/** P4 de una carga PUBLICADA con las rutas 13 y 14 simuladas, y la ruta 7 con una Response completa. */
function montar({ cargaId, pis, declarada = true, ruta13, libro: respuestaLibro = () => libro('attachment; filename="R017_x.xlsx"') }: Montaje) {
  const indicadores = indicadoresDe(cargaId, pis);
  const mejora: Mejora = declarada ? { ...mejoraVacia, declaracion: declaracionDe(indicadores, TEXTOS) } : mejoraVacia;
  const { falso } = simularApi({
    [`GET /api/cargas/${cargaId}/indicadores`]: ruta13 ?? json(200, indicadores),
    [`GET /api/cargas/${cargaId}/mejora`]: json(200, mejora),
  });
  const base = falso.getMockImplementation()!;
  const pedidos: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada).startsWith(`/api/cargas/${cargaId}/r17.xlsx`)) {
        pedidos.push({ url: String(entrada), init });
        return respuestaLibro(new URL(String(entrada), "https://front.example").searchParams.get("so"));
      }
      return base(entrada, init);
    }),
  );
  render(<ResultadoCarga cargaId={cargaId} rol="PROFESOR" constanciaInicial={constanciaDe(cargaId)} alVolver={vi.fn()} />);
  return pedidos;
}

let guardados: { nombre: string; href: string }[] = [];

beforeEach(() => {
  guardados = [];
  URL.createObjectURL = vi.fn(() => "blob:inventado");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    guardados.push({ nombre: this.download, href: this.href });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  // @ts-expect-error jsdom no trae estas funciones y la prueba las agrega.
  delete URL.createObjectURL;
  // @ts-expect-error igual que la anterior.
  delete URL.revokeObjectURL;
});

const enlacesPorSo = () => screen.queryAllByRole("link", { name: /^Descargar el R-17 del SO/ });

describe("US-319 · El profesor descarga su R-17 de cada SO en P4", () => {
  it("Una carga de dos SO muestra un enlace por SO", async () => {
    montar({ cargaId: 7001, pis: ["2.1", "2.2", "5.1"] });
    await screen.findByRole("link", { name: "Descargar el R-17 del SO 2" });
    expect(enlacesPorSo().map((e) => e.textContent)).toEqual(["Descargar el R-17 del SO 2", "Descargar el R-17 del SO 5"]);
    expect(enlacesPorSo().map((e) => e.getAttribute("href"))).toEqual(["/api/cargas/7001/r17.xlsx?so=2", "/api/cargas/7001/r17.xlsx?so=5"]);
    // El enlace de hoy no queda junto a los de cada SO.
    expect(screen.queryByRole("link", { name: "Descargar R-17" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Descargar R-17" })).toBeNull();
  });

  it("Una carga de dos SO muestra un enlace por SO, en orden y sin repetir, aunque los PI lleguen desordenados", async () => {
    montar({ cargaId: 7001, pis: ["5.1", "2.2", "5.2", "2.1"] });
    await screen.findByRole("link", { name: "Descargar el R-17 del SO 2" });
    expect(enlacesPorSo().map((e) => e.textContent)).toEqual(["Descargar el R-17 del SO 2", "Descargar el R-17 del SO 5"]);
  });

  it("Una carga de un SO muestra el enlace de hoy", async () => {
    montar({ cargaId: 7002, pis: ["6.1"] });
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(enlace).toHaveAttribute("href", "/api/cargas/7002/r17.xlsx");
    expect(enlace.getAttribute("href")).not.toContain("so=");
    expect(enlacesPorSo()).toEqual([]);
  });

  it("Una carga de un SO con varios PI muestra el enlace de hoy", async () => {
    montar({ cargaId: 7002, pis: ["2.1", "2.2"] });
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(enlace).toHaveAttribute("href", "/api/cargas/7002/r17.xlsx");
    expect(enlacesPorSo()).toEqual([]);
  });

  it.each([
    ["la ruta 13 sin respuesta de un Back anterior (404)", json(404, { detail: "Not Found" })],
    ["la ruta 13 con una lista vacía de indicadores y la declaración vigente", json(200, { ...indicadoresDe(7001, []), indicadores: [] })],
  ])("Sin indicadores queda el enlace de hoy", async (_caso, ruta13) => {
    montar({ cargaId: 7001, pis: [], ruta13 });
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(enlace).toHaveAttribute("href", "/api/cargas/7001/r17.xlsx");
    expect(enlacesPorSo()).toEqual([]);
  });

  it.each([
    [2, 'attachment; filename="R017_450010_410_2026-2_SO2_PROVISIONAL.xlsx"', "R017_450010_410_2026-2_SO2_PROVISIONAL.xlsx"],
    [5, 'attachment; filename="R017_450010_410_2026-2_SO5_PROVISIONAL.xlsx"', "R017_450010_410_2026-2_SO5_PROVISIONAL.xlsx"],
    [2, 'attachment; filename="../x.xlsx"', "R017_carga_7001_SO2.xlsx"],
    [5, "attachment", "R017_carga_7001_SO5.xlsx"],
  ])("El respaldo del nombre del R-17 lleva el SO", async (so, cabecera, guardado) => {
    montar({ cargaId: 7001, pis: ["2.1", "2.2", "5.1"], libro: () => libro(cabecera) });
    fireEvent.click(await screen.findByRole("link", { name: `Descargar el R-17 del SO ${so}` }));
    await waitFor(() => expect(guardados).toEqual([{ nombre: guardado, href: "blob:inventado" }]));
  });

  it("El clic en el enlace de un SO pide la ruta 7 con ese so", async () => {
    const pedidos = montar({ cargaId: 7001, pis: ["2.1", "2.2", "5.1"] });
    const enlace = await screen.findByRole("link", { name: "Descargar el R-17 del SO 5" });
    // fireEvent devuelve false cuando el manejador cancela la navegación del enlace.
    expect(fireEvent.click(enlace)).toBe(false);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(pedidos.map((p) => p.url)).toEqual(["/api/cargas/7001/r17.xlsx?so=5"]);
    expect(pedidos[0].init?.credentials).toBe("same-origin");
    expect((pedidos[0].init?.method ?? "GET").toUpperCase()).toBe("GET");
    // Ninguna petición con so=2, porque nadie pulsó ese enlace.
    expect(pedidos.filter((p) => p.url.includes("so=2"))).toEqual([]);
  });

  it("Un enlace por SO queda en espera por su cuenta y el otro sigue disponible", async () => {
    let soltar: (r: Response) => void = () => undefined;
    const pedidos = montar({
      cargaId: 7001,
      pis: ["2.1", "2.2", "5.1"],
      libro: (so) => (so === "2" ? new Promise<Response>((resolver) => (soltar = resolver)) : libro("attachment")),
    });
    fireEvent.click(await screen.findByRole("link", { name: "Descargar el R-17 del SO 2" }));
    const esperando = await screen.findByRole("link", { name: "Preparando R-17…" });
    expect(esperando).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: "Descargar el R-17 del SO 5" })).not.toHaveAttribute("aria-disabled");
    // Un segundo clic en el enlace en espera no sale.
    fireEvent.click(esperando);
    expect(pedidos).toHaveLength(1);
    soltar(libro('attachment; filename="R017_450010_410_2026-2_SO2_PROVISIONAL.xlsx"'));
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(await screen.findByRole("link", { name: "Descargar el R-17 del SO 2" })).not.toHaveAttribute("aria-disabled");
  });

  it("Sin la declaración vigente no hay enlaces por SO", async () => {
    const pedidos = montar({ cargaId: 7001, pis: ["2.1", "2.2", "5.1"], declarada: false });
    expect(await screen.findByRole("button", { name: "Descargar R-17" })).toBeDisabled();
    expect(enlacesPorSo()).toEqual([]);
    expect(screen.queryByRole("link", { name: "Descargar R-17" })).toBeNull();
    expect(pedidos).toEqual([]);
  });
});
