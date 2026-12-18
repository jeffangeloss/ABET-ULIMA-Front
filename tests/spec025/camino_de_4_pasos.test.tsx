// camino_de_4_pasos.feature de la spec 025 (US-330), los escenarios @corte1 con @delegado_a_vitest. P2 «Mis secciones» con el Camino de
// 4 pasos del R-17. Solo datos inventados.
import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import { simularApi, type Respuesta } from "../ayudas";
import {
  abrir,
  ajena,
  analisisDe,
  coordinacionCurso,
  declarada,
  marcasAhora,
  marcasDe,
  profesor901,
  profesor999002,
  publicada,
  rechazadaDe,
  sinExport,
} from "./comun";

/** La tarjeta de P2 de una sección, por el código de su curso y su número. */
const tarjetaDe = (curso: string, numero: string) => {
  const titulo = screen.getAllByRole("heading", { level: 2 }).find((h) => h.textContent?.startsWith(`${curso} `) && h.textContent.includes(`sección ${numero},`));
  return titulo!.closest("li") as HTMLElement;
};
const caminoDe = (curso: string, numero: string) => within(tarjetaDe(curso, numero)).queryByRole("group", { name: "Camino de la sección" });

/** Abre P2 por su fragmento y espera a que cada sección tenga su camino, o a que se sepa que no lo tendrá. */
async function abrirP2(m: Parameters<typeof abrir>[0], curso: string, numero: string, conCamino = true) {
  abrir({ ...m, fragmento: "#/secciones" });
  await waitFor(() => expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(0));
  if (conCamino) await waitFor(() => expect(caminoDe(curso, numero)).not.toBeNull());
}

describe("El camino de 4 pasos en «Mis secciones»", () => {
  it("Una sección con el análisis por escribir marca el paso 2 «Ahora»", async () => {
    await abrirP2({ usuario: profesor999002, secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["2.1"]) } }, "999002", "901");
    expect(marcasDe(caminoDe("999002", "901")!)).toEqual(["Hecho", "Ahora", "Pendiente", "Pendiente"]);
    // Lo que no debe pasar: ningún otro paso lleva «Ahora».
    expect(marcasAhora()).toHaveLength(1);
  });

  it("Una carga rechazada marca el paso 1 «Corregir»", async () => {
    await abrirP2({ usuario: profesor999002, secciones: [sinExport("999002/901")], cargas: [rechazadaDe("999002/901")] }, "999002", "901");
    const marcas = marcasDe(caminoDe("999002", "901")!);
    expect(marcas[0]).toBe("Corregir");
    expect(marcas).not.toContain("Hecho");
    expect(marcasAhora()).toHaveLength(0);
  });

  it("Un R-17 declarado marca tres pasos hechos y ofrece la descarga sin marca de color", async () => {
    await abrirP2(
      { usuario: profesor999002, secciones: [declarada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }) } },
      "999002",
      "901",
    );
    const camino = caminoDe("999002", "901")!;
    expect(marcasDe(camino)).toEqual(["Hecho", "Hecho", "Hecho", "Puede descargarlo"]);
    const paso4 = camino.querySelectorAll("[data-paso]")[3];
    expect(paso4.querySelector("[data-marca]")).toBeNull();
    expect(marcasAhora()).toHaveLength(0);
    expect(screen.getByRole("main").textContent).not.toMatch(/\bAhora\b/);
  });

  it("La sección que dicta la coordinación trae el camino y las demás del curso no", async () => {
    await abrirP2(
      { usuario: coordinacionCurso(), secciones: [ajena(sinExport("999001/901")), sinExport("999001/902"), ajena(sinExport("999001/903"))] },
      "999001",
      "902",
    );
    // El camino aparece con el paso 1 «Pendiente» y pasa a «Ahora» cuando P2 sabe qué sección va primero (FR-280).
    await waitFor(() => expect(marcasAhora()).toHaveLength(1));
    expect(marcasDe(caminoDe("999001", "902")!)).toEqual(["Ahora", "Pendiente", "Pendiente", "Pendiente"]);
    expect(caminoDe("999001", "901")).toBeNull();
    expect(caminoDe("999001", "903")).toBeNull();
    expect(screen.getAllByRole("group", { name: "Camino de la sección" })).toHaveLength(1);
  });

  it("Una sección sin plan no trae camino", async () => {
    await abrirP2({ usuario: profesor999002, secciones: [sinExport("999002/901", { tiene_plan: false, pi: [] })] }, "999002", "901", false);
    expect(caminoDe("999002", "901")).toBeNull();
    expect(screen.queryByRole("group", { name: "Camino de la sección" })).toBeNull();
    expect(marcasAhora()).toHaveLength(0);
  });

  it("P2 tiene como mucho una marca «Ahora»", async () => {
    await abrirP2({ usuario: profesor901, secciones: [sinExport("999001/901"), sinExport("999002/901")] }, "999002", "901");
    // El «Ahora» llega un momento después del camino, cuando P2 sabe qué sección va primero (FR-280).
    await waitFor(() => expect(marcasAhora()).toHaveLength(1));
    expect(marcasDe(caminoDe("999001", "901")!)[0]).toBe("Ahora");
    expect(marcasDe(caminoDe("999002", "901")!)).toEqual(["Pendiente", "Pendiente", "Pendiente", "Pendiente"]);
  });

  it("El lector oye el número del paso y su marca", async () => {
    await abrirP2({ usuario: profesor999002, secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["2.1"]) } }, "999002", "901");
    const camino = caminoDe("999002", "901")!;
    const actual = camino.querySelector("[aria-current='step']")!;
    expect(actual.querySelector(".sr-only")).toHaveTextContent("Paso 2 de 4, ahora. Escribir el análisis");
    // El número, el punto y la marca visibles quedan ocultos para el lector, así que el paso se oye una sola vez.
    expect(within(camino as HTMLElement).getAllByText("Paso 2 de 4, ahora. Escribir el análisis")).toHaveLength(1);
    expect(camino.querySelectorAll("[aria-current='step']")).toHaveLength(1);
    expect(actual.querySelector("[data-marca]")).toHaveAttribute("aria-hidden", "true");
  });

  it("El esqueleto de P2 reserva el alto de los cuatro pasos", () => {
    const sostenida = () => new Promise<Respuesta>(() => undefined);
    simularApi({ "GET /api/secciones": sostenida, "GET /api/cargas": sostenida });
    render(<MisSecciones usuario={profesor901} alSubir={vi.fn()} alVerResultado={vi.fn()} />);
    const esqueleto = screen.getByRole("status");
    const tarjetas = esqueleto.querySelectorAll("[data-caja]");
    expect(tarjetas.length).toBeGreaterThan(0);
    for (const t of tarjetas) {
      expect(t.querySelectorAll('[data-reserva="camino"] > div')).toHaveLength(4);
    }
  });
});
