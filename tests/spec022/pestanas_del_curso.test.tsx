// Las pestañas por PI de P12 (J-176): el patrón de las de P4 de la spec 021, con el curso de varios PI. Los escenarios de
// p12_ayuda_y_analisis.feature hablan del bloque del PI 5.1 y valen con o sin pestañas, así que estas pruebas cubren lo que solo las
// pestañas agregan. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirAnalisis, accion, avanzar, causa, clasificar, cuerpoDe, cursoConPi, escribir, esperarFormulario, guardaVersion, hayPanel, panel, pi51, regionDeGuardado, tras } from "./analisis_comun";
import { respuestaJson } from "./comun";

const pi52 = { ...pi51, pi: "5.2", tipo: "BUENA_PRACTICA" as const, logrados: 17, calificados: 20, logro_pct: 85, secciones: [] };
const pi53 = { ...pi51, pi: "5.3", secciones: [] };
const TRES_PI = cursoConPi([pi51, pi52, pi53]);

const lista = () => screen.getByRole("tablist", { name: "Indicadores de Desempeño (PI) del análisis" });
const pestaña = (pi: string) => within(lista()).getByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
const elegir = (pi: string) => fireEvent.click(pestaña(pi));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Pestañas por PI de P12", () => {
  it("Con varios PI el análisis abre en la pestaña del primero y deja montados los demás paneles", async () => {
    abrirAnalisis(TRES_PI);
    await esperarFormulario();
    const tabs = within(lista()).getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["5.1Pendiente", "5.2Pendiente", "5.3Pendiente"]);
    expect(pestaña("5.1")).toHaveAttribute("aria-selected", "true");
    expect(pestaña("5.2")).toHaveAttribute("aria-selected", "false");
    expect(screen.getAllByRole("tabpanel")).toEqual([panel("5.1")]);
    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(3);
    expect(panel("5.2").hidden).toBe(true);
    expect(panel("5.1")).toHaveAttribute("tabindex", "0");
  });

  it("Elegir otra pestaña muestra su panel y conserva lo escrito en la anterior", async () => {
    abrirAnalisis(TRES_PI, { put: guardaVersion() });
    await esperarFormulario();
    const anterior = panel("5.1");
    escribir(causa("5.1"), "Texto de 5.1");
    elegir("5.2");
    expect(panel("5.2")).toBeVisible();
    expect(anterior).toHaveAttribute("hidden");
    // 5.2 es una buena práctica, y sus campos llevan los rótulos de su tipo.
    expect(within(panel("5.2")).getByRole("textbox", { name: "Causa del logro" })).toBeInTheDocument();
    elegir("5.1");
    expect(panel("5.1")).toBe(anterior);
    expect(causa("5.1")).toHaveValue("Texto de 5.1");
  });

  it("Cambiar de pestaña con texto pendiente guarda el borrador una sola vez, con todos los PI", async () => {
    const api = abrirAnalisis(TRES_PI, { put: guardaVersion() });
    await esperarFormulario();
    escribir(causa("5.1"), "Texto de 5.1");
    expect(api.puts()).toHaveLength(0);
    await tras(() => elegir("5.3"));
    // Sin esperar la pausa de 2,5 s: sale al cambiar de pestaña.
    expect(api.puts()).toHaveLength(1);
    expect(cuerpoDe(api.puts()[0])).toEqual({
      version: 0,
      indicadores: [
        { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "Texto de 5.1", accion: null, categorias_causa: [], categorias_accion: [] },
        { pi: "5.2", tipo: "BUENA_PRACTICA", causa: null, accion: null, categorias_causa: [], categorias_accion: [] },
        { pi: "5.3", tipo: "OPORTUNIDAD_MEJORA", causa: null, accion: null, categorias_causa: [], categorias_accion: [] },
      ],
    });
    // Lo que no debe pasar: elegir la misma pestaña, o cambiar sin texto nuevo, no guarda otra vez.
    await tras(() => elegir("5.3"));
    await tras(() => elegir("5.2"));
    await avanzar(20_000);
    expect(api.puts()).toHaveLength(1);
    expect(regionDeGuardado()).toHaveTextContent("Borrador guardado a las");
  });

  it("El estado de cada pestaña dice Completo, Pendiente o Muy largo con el texto escrito", async () => {
    abrirAnalisis(TRES_PI);
    await esperarFormulario();
    escribir(causa("5.1"), "Una causa.");
    escribir(accion("5.1"), "Una acción.");
    clasificar("5.1");
    escribir(causa("5.2"), "a".repeat(801));
    escribir(accion("5.3"), "   ");
    const estado = (pi: string) => pestaña(pi).textContent;
    expect(estado("5.1")).toBe("5.1Completo");
    expect(estado("5.2")).toBe("5.2Muy largo");
    expect(estado("5.3")).toBe("5.3Pendiente");
    expect(screen.getByRole("button", { name: "Guardar declaración" })).toBeDisabled();
  });

  it("Las flechas, Inicio y Fin mueven la selección y el foco, y solo la elegida entra en el orden del tabulador", async () => {
    abrirAnalisis(TRES_PI);
    await esperarFormulario();
    pestaña("5.1").focus();
    fireEvent.keyDown(pestaña("5.1"), { key: "ArrowRight" });
    await waitFor(() => expect(document.activeElement).toBe(pestaña("5.2")));
    expect(pestaña("5.2")).toHaveAttribute("aria-selected", "true");
    expect(pestaña("5.2")).toHaveAttribute("tabindex", "0");
    expect(pestaña("5.1")).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(pestaña("5.2"), { key: "End" });
    await waitFor(() => expect(document.activeElement).toBe(pestaña("5.3")));
    fireEvent.keyDown(pestaña("5.3"), { key: "ArrowRight" });
    await waitFor(() => expect(document.activeElement).toBe(pestaña("5.1")));
    fireEvent.keyDown(pestaña("5.1"), { key: "ArrowLeft" });
    await waitFor(() => expect(document.activeElement).toBe(pestaña("5.3")));
    fireEvent.keyDown(pestaña("5.3"), { key: "Home" });
    await waitFor(() => expect(document.activeElement).toBe(pestaña("5.1")));
    // Una tecla que no es de las pestañas no mueve nada.
    fireEvent.keyDown(pestaña("5.1"), { key: "a" });
    expect(pestaña("5.1")).toHaveAttribute("aria-selected", "true");
  });

  it("Un PI sin calificados no lleva pestaña ni panel, y con una cuenta sin permiso las pestañas dicen solo el código", async () => {
    const sinCalificados = { ...pi53, calificados: 0, logrados: 0, logro_pct: 0 };
    abrirAnalisis({ ...cursoConPi([pi51, pi52, sinCalificados]), puede_editar: false });
    await screen.findByRole("tablist");
    expect(within(lista()).getAllByRole("tab").map((t) => t.textContent)).toEqual(["5.1", "5.2"]);
    expect(hayPanel("5.3")).toBe(false);
    expect(screen.queryAllByRole("textbox")).toEqual([]);
  });

  it("Un curso con un solo PI no lleva pestañas", async () => {
    abrirAnalisis(respuestaJson(200, cursoConPi([pi51])));
    await esperarFormulario();
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("tabpanel")).toBeNull();
  });
});
