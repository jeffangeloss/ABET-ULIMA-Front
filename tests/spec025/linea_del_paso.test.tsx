// linea_del_paso.feature de la spec 025 (US-331, FR-283 y FR-294), los escenarios @corte1 con @delegado_a_vitest, y el foco que deja en
// P4 el botón de la llegada con ?paso=2 o ?paso=3. El foco se comprueba con waitFor después de un findBy. Solo datos inventados.
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SubirExport } from "../../src/pantallas/SubirExport";
import { abrirP4, analisisDe, cargaDe, declarada, esperarTitulo, lineaDelPaso, marcasDe, profesor999002, publicada, sinExport } from "./comun";

const P4 = "Resultado de la carga";
const caminoDeLaSeccion = () => screen.queryByRole("group", { name: "Camino de la sección" });
/** La línea va después del h1, es decir, bajo el título. */
const bajoElTitulo = (h1: HTMLElement, linea: HTMLElement | null) => linea !== null && (h1.compareDocumentPosition(linea) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

function abrirP3(reemplaza?: number) {
  render(<SubirExport seccion={sinExport("999002/901")} reemplaza={reemplaza} alResultado={vi.fn()} alVerResultado={vi.fn()} alVolver={vi.fn()} />);
}

describe("US-331 · La línea del documento y el paso en P3 y P4", () => {
  it("P3 dice el paso 1 de la sección", () => {
    abrirP3();
    const h1 = screen.getByRole("heading", { level: 1, name: "Subir export" });
    expect(lineaDelPaso()).toHaveTextContent(/^R-17 de la sección 901 · Paso 1 de 4, subir el export$/);
    expect(bajoElTitulo(h1, lineaDelPaso())).toBe(true);
    expect(marcasDe(caminoDeLaSeccion()!)).toEqual(["Ahora", "Pendiente", "Pendiente", "Pendiente"]);
    // Lo que no debe pasar: P3 no dice otro paso.
    expect(screen.queryByText(/· Paso [234] de 4/)).toBeNull();
  });

  it("P3 en modo reemplazo también dice el paso 1", () => {
    abrirP3(cargaDe("999002/901"));
    expect(screen.getByText("Reemplaza a la carga 601, la publicada de esta sección.")).toBeInTheDocument();
    expect(lineaDelPaso()).toHaveTextContent(/^R-17 de la sección 901 · Paso 1 de 4, subir el export$/);
    expect(screen.queryByText(/· Paso [234] de 4/)).toBeNull();
  });

  const pasos = [
    ["con el PI 1.1 sin causa", publicada("999002/901"), analisisDe("999002/901", ["2.1"]), 2, "escribir el análisis"],
    ["completa sin declarar", publicada("999002/901"), analisisDe("999002/901", ["1.1", "2.1"]), 3, "declarar el R-17"],
    ["declarada sin cambios", declarada("999002/901"), analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }), 4, "descargar el R-17"],
  ] as const;
  it.each(pasos)("P4 de la carga vigente dice su paso", async (_estado, seccion, analisis, paso, nombre) => {
    abrirP4({ usuario: profesor999002, seccion: "999002/901", secciones: [seccion], analisis: { 601: analisis } });
    const h1 = await esperarTitulo(P4);
    await waitFor(() => expect(lineaDelPaso()).not.toBeNull());
    expect(lineaDelPaso()).toHaveTextContent(new RegExp(`^R-17 de la sección 901 · Paso ${paso} de 4, ${nombre}$`));
    expect(bajoElTitulo(h1, lineaDelPaso())).toBe(true);
    const marcas = marcasDe(caminoDeLaSeccion()!);
    expect(marcas.slice(0, paso - 1).every((m) => m === "Hecho")).toBe(true);
    // Lo que no debe pasar: un solo «Ahora», y ninguno en el paso 4 declarado.
    expect(marcas.filter((m) => m === "Ahora")).toHaveLength(paso === 4 ? 0 : 1);
    expect(screen.getAllByText(/^R-17 de la sección 901 · Paso/)).toHaveLength(1);
  });

  it.each([["REEMPLAZADA"], ["RECHAZADA"], ["EN_CURSO"]] as const)("P4 de una carga que no es la vigente no muestra la línea", async (estado) => {
    abrirP4({ usuario: profesor999002, seccion: "999002/901", estado, secciones: [publicada("999002/901")] });
    await esperarTitulo(P4);
    expect(await screen.findByText(/^Estado de la carga:/)).toBeInTheDocument();
    expect(lineaDelPaso()).toBeNull();
    expect(caminoDeLaSeccion()).toBeNull();
    expect(screen.queryByText(/Paso \d de 4/)).toBeNull();
  });
});

describe("FR-283 · El botón de la llegada deja el foco donde se trabaja", () => {
  it("Con ?paso=3 el foco queda en «Guardar declaración»", async () => {
    abrirP4({ usuario: profesor999002, seccion: "999002/901", paso: 3, secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"]) } });
    const boton = await screen.findByRole("button", { name: "Guardar declaración" });
    await waitFor(() => expect(boton).toHaveFocus());
    // Lo que no debe pasar: el foco no queda en el título.
    expect(screen.getByRole("heading", { level: 1, name: P4 })).not.toHaveFocus();
  });

  it("Con ?paso=2 el foco queda en el panel del primer PI que falta", async () => {
    abrirP4({ usuario: profesor999002, seccion: "999002/901", paso: 2, secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1"]) } });
    const panel = await screen.findByRole("tabpanel");
    await waitFor(() => expect(panel).toHaveFocus());
    // El PI 2.1 es el que falta, y su pestaña queda elegida en lugar de la del 1.1.
    expect(panel).toHaveAttribute("data-pi", "2.1");
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(/2\.1/);
  });

  it("Sin ?paso el foco queda en el título de P4", async () => {
    abrirP4({ usuario: profesor999002, seccion: "999002/901", secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"]) } });
    const boton = await screen.findByRole("button", { name: "Guardar declaración" });
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: P4 })).toHaveFocus());
    expect(boton).not.toHaveFocus();
  });
});
