// aviso_tras_declarar.feature de la spec 025 (US-333, FR-296), los escenarios @corte1 con @delegado_a_vitest. El aviso va junto a
// «Guardar declaración», con role="status", y no mueve el foco. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Seccion } from "../../src/servicios/tipos";
import { declaracionDe } from "../respuestas_mejora";
import { errorJson } from "../spec022/comun";
import { abrirP4, analisisDe, declarada, esperarP13, profesor901, profesor999002, publicada, respuestaJson, sinExport, textosDe, type Analisis } from "./comun";

const AVISO_901 = "Declaró el R-17 de la sección 901. Ya puede descargarlo.";
const VOLVER = "Puede volver a descargarlo desde Mis secciones.";
const IR = "Ir a Mi siguiente paso";

/**
 * P4 de la carga de la sección con su análisis completo sin declarar. La ruta 16 responde `respuesta`, y después la ruta 4 trae la
 * sección declarada junto con las `otras`.
 */
function declararEn(seccion: string, usuario = profesor999002, opciones: { pis?: string[]; otras?: Seccion[]; respuesta?: Response } = {}) {
  const pis = opciones.pis ?? ["1.1", "2.1"];
  const analisis: Analisis = analisisDe(seccion, pis, { pis });
  const id = analisis.datos.carga_id;
  let declaro = false;
  const respuesta = opciones.respuesta ?? respuestaJson(201, declaracionDe(analisis.datos, textosDe(pis)));
  const api = abrirP4({
    usuario,
    seccion,
    secciones: () => respuestaJson(200, [...(opciones.otras ?? []), declaro ? declarada(seccion) : publicada(seccion)]),
    analisis: { [id]: analisis },
    rutas: {
      [`POST /api/cargas/${id}/mejora/declaracion`]: () => {
        declaro = respuesta.ok;
        return respuesta.clone();
      },
      [`PUT /api/cargas/${id}/mejora/borrador`]: () => respuestaJson(200, analisis.mejora.borrador),
    },
  });
  return api;
}

/** Pulsa «Guardar declaración» con el foco en el botón, como lo hace la persona. */
async function pulsarDeclarar() {
  const boton = await screen.findByRole("button", { name: "Guardar declaración" });
  await waitFor(() => expect(boton).toBeEnabled());
  boton.focus();
  fireEvent.click(boton);
  return boton;
}

/** El aviso tras declarar, que es un role="status" con su texto. */
const aviso = async (texto: string) => (await screen.findByText(texto)).closest<HTMLElement>("[role='status']")!;

describe("US-333 · El aviso tras declarar con la descarga a la vista", () => {
  it("Tras declarar se lee el aviso con la descarga al lado", async () => {
    declararEn("999002/901", profesor999002, { pis: ["1.1"] });
    const boton = await pulsarDeclarar();
    const region = await aviso(AVISO_901);
    expect(boton.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(region).getByRole("link", { name: "Descargar R-17" })).toBeInTheDocument();
    // Lo que no debe pasar: el foco se va del botón, o la descarga sale dos veces.
    expect(boton).toHaveFocus();
    expect(screen.getAllByRole("link", { name: "Descargar R-17" })).toHaveLength(1);
  });

  it("Con dos SO el aviso trae un enlace por SO", async () => {
    declararEn("999001/901", profesor901);
    await pulsarDeclarar();
    const region = await aviso(AVISO_901);
    expect(within(region).getAllByRole("link").map((a) => a.textContent)).toEqual(["Descargar el R-17 del SO 1", "Descargar el R-17 del SO 2"]);
    expect(screen.queryByRole("link", { name: "Descargar R-17" })).toBeNull();
    expect(screen.getAllByRole("link", { name: "Descargar el R-17 del SO 1" })).toHaveLength(1);
  });

  it("Con otro pendiente el aviso lleva de vuelta a la llegada", async () => {
    declararEn("999002/901", profesor901, { otras: [sinExport("999001/901")] });
    await pulsarDeclarar();
    const region = await aviso(AVISO_901);
    const ir = await within(region).findByRole("button", { name: IR });
    expect(within(region).queryByText(VOLVER)).toBeNull();
    fireEvent.click(ir);
    expect(await esperarP13()).toBeInTheDocument();
  });

  it("Sin otro pendiente el aviso dice dónde volver a descargar", async () => {
    declararEn("999002/901");
    await pulsarDeclarar();
    const region = await aviso(AVISO_901);
    expect(await within(region).findByText(VOLVER)).toBeInTheDocument();
    expect(within(region).queryByRole("button", { name: IR })).toBeNull();
    expect(screen.queryByRole("button", { name: IR })).toBeNull();
  });

  it("Un 422 al declarar no muestra el aviso", async () => {
    const detalle = "Complete la causa y la acción de cada indicador.";
    declararEn("999002/901", profesor999002, { respuesta: errorJson(422, detalle) });
    await pulsarDeclarar();
    expect(await screen.findByText(detalle)).toBeInTheDocument();
    expect(screen.queryByText("Declaró el R-17 de la sección 901.", { exact: false })).toBeNull();
    expect(screen.queryByText(VOLVER)).toBeNull();
  });
});
