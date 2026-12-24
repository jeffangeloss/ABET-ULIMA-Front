// recibir_recordatorio.feature de la spec 028 (US-387, FR-369 y FR-370), los escenarios @corte1 con @delegado_a_vitest. Solo datos
// inventados.
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { epocaDeLosDatos } from "../../src/servicios/api";
import { errorJson } from "../spec022/comun";
import {
  abrir,
  abrirPanel,
  avisoDe,
  avisosCon,
  campana,
  documentosDelPanel,
  documentosDeP13,
  esperarP13,
  numeroDeLaCampana,
  profesor902,
  recordatorioDe,
  rutaDeAvisos,
  sinExport,
} from "./comun";

const RECORDO = "La coordinación del curso le recordó este paso el 27/12/2026.";
const CONSTANCIA = "La coordinación del curso ve si abrió este recordatorio.";
const OK_204 = () => new Response(null, { status: 204 });

describe("US-387 · El profesor recibe el recordatorio y su lectura queda anotada", () => {
  it("El recordatorio se une a su documento en el panel y en «Mi siguiente paso»", async () => {
    abrir({
      usuario: profesor902,
      secciones: [sinExport("999001/902")],
      rutas: { ...rutaDeAvisos(avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })), "POST /api/avisos/lectura": OK_204 },
    });
    await esperarP13();
    const texto = await screen.findByText(RECORDO);
    expect(documentosDeP13()).toEqual(["r17-42"]);
    expect(screen.getAllByText(RECORDO)).toHaveLength(1);
    // Debajo del botón del documento, nunca encima.
    const boton = screen.getByRole("button", { name: "Ir a subir el export de la sección 902" });
    expect(boton.compareDocumentPosition(texto) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const region = await abrirPanel();
    expect(documentosDelPanel(region)).toEqual(["r17-42"]);
    expect(within(avisoDe(region, "r17-42")).getAllByText(RECORDO)).toHaveLength(1);
  });

  it.each([
    ["el panel", "#/secciones"],
    ["«Mi siguiente paso»", "#/siguiente"],
  ])("Dibujar el recordatorio anota la lectura y baja el contador", async (lugar, fragmento) => {
    const { de } = abrir({
      usuario: profesor902,
      fragmento,
      secciones: [sinExport("999001/902")],
      rutas: { ...rutaDeAvisos(avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })), "POST /api/avisos/lectura": OK_204 },
    });
    await waitFor(() => expect(numeroDeLaCampana()?.textContent).toBe("1"));
    if (lugar === "el panel") {
      expect(de("POST", "/api/avisos/lectura")).toHaveLength(0);
      await abrirPanel();
    }
    const epoca = epocaDeLosDatos();
    await waitFor(() => expect(de("POST", "/api/avisos/lectura")).toHaveLength(1));
    const [lectura] = de("POST", "/api/avisos/lectura") as { init: RequestInit }[];
    expect(JSON.parse(String(lectura.init.body))).toEqual({ recordatorios: [14] });
    await waitFor(() => expect(numeroDeLaCampana()).toBeNull());
    expect(campana()).toHaveAccessibleName("Avisos");
    // Lo que no debe pasar: la lectura vacía la memoria de las otras pantallas o sale dos veces.
    expect(epocaDeLosDatos()).toBe(epoca);
    expect(de("POST", "/api/avisos/lectura")).toHaveLength(1);
  });

  it("Una lectura que falla deja el recordatorio sin leer", async () => {
    const { de } = abrir({
      usuario: profesor902,
      fragmento: "#/secciones",
      secciones: [sinExport("999001/902")],
      rutas: { ...rutaDeAvisos(avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })), "POST /api/avisos/lectura": errorJson(500, "Ocurrió un error interno. Intente de nuevo.") },
    });
    await waitFor(() => expect(numeroDeLaCampana()?.textContent).toBe("1"));
    const region = await abrirPanel();
    await waitFor(() => expect(de("POST", "/api/avisos/lectura")).toHaveLength(1));
    await new Promise((ok) => setTimeout(ok, 50));
    expect(numeroDeLaCampana()?.textContent).toBe("1");
    expect(region).toBeInTheDocument();
    expect(within(region).getByText(RECORDO)).toBeInTheDocument();
    expect(within(region).queryByRole("alert")).toBeNull();
  });

  it.each([["el panel"], ["«Mi siguiente paso»"]])("La constancia de lectura se dice una sola vez", async (lugar) => {
    abrir({
      usuario: profesor902,
      fragmento: lugar === "el panel" ? "#/secciones" : "#/siguiente",
      secciones: [sinExport("999001/902"), sinExport("999001/903")],
      rutas: {
        ...rutaDeAvisos(avisosCon({ recordatorios: [recordatorioDe("999001/902", 14), recordatorioDe("999001/903", 15)] })),
        "POST /api/avisos/lectura": OK_204,
      },
    });
    const raiz = lugar === "el panel" ? await abrirPanel() : (await esperarP13(), screen.getByRole("main"));
    await waitFor(() => expect(within(raiz).getAllByText(RECORDO)).toHaveLength(2));
    const constancias = within(raiz).getAllByText(CONSTANCIA);
    expect(constancias).toHaveLength(1);
    const [primero] = within(raiz).getAllByText(RECORDO);
    expect(primero.compareDocumentPosition(constancias[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const segundo = within(raiz).getAllByText(RECORDO)[1];
    expect(constancias[0].compareDocumentPosition(segundo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
