// estado_de_fin.feature de la spec 025 (US-326), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { R17_SUPERA_PLANTILLA_PROFESOR } from "../../src/servicios/ayudas";
import {
  abrir,
  analisisDe,
  conCambios,
  declarada,
  entradaDelMenu,
  esperarP13,
  indicadoresDe,
  marcasAhora,
  principales,
  profesor901,
  profesor999002,
  publicada,
  respuestaJson,
  tarjeta,
} from "./comun";

const FIN_DOS = "Ya declaró el R-17 de sus 2 secciones.";
const enlacesDeDescarga = () => screen.queryAllByRole("link", { name: /^Descargar/ });

describe("El estado de fin de la entrega 1", () => {
  it("Con dos secciones declaradas la llegada ofrece descargar cada R-17", async () => {
    abrir({
      usuario: profesor901,
      secciones: [declarada("999001/901"), declarada("999002/901")],
      rutas: {
        "GET /api/cargas/501/indicadores": respuestaJson(200, indicadoresDe(501, ["1.1", "1.2"])),
        "GET /api/cargas/601/indicadores": respuestaJson(200, indicadoresDe(601, ["1.1", "1.2"])),
      },
    });
    expect(await screen.findByRole("heading", { level: 2, name: FIN_DOS })).toBeInTheDocument();
    expect(screen.getByText("Puede descargarlos aquí o en Mis secciones.")).toBeInTheDocument();
    await waitFor(() => expect(enlacesDeDescarga()).toHaveLength(2));
    expect(enlacesDeDescarga().map((a) => a.getAttribute("href"))).toEqual(["/api/cargas/501/r17.xlsx", "/api/cargas/601/r17.xlsx"]);
    expect(marcasAhora()).toHaveLength(0);
    expect(principales()).toHaveLength(0);
  });

  it("Con una sola sección declarada el fin habla en singular", async () => {
    abrir({
      usuario: profesor999002,
      secciones: [declarada("999002/901")],
      rutas: { "GET /api/cargas/601/indicadores": respuestaJson(200, indicadoresDe(601, ["1.1"])) },
    });
    expect(await screen.findByRole("heading", { level: 2, name: "Ya declaró el R-17 de su sección." })).toBeInTheDocument();
    expect(screen.getByText("Puede descargarlo aquí o en Mis secciones.")).toBeInTheDocument();
    expect(screen.queryByText(/sus \d secciones/)).toBeNull();
  });

  it("Una carga de dos SO trae un enlace por SO en el fin", async () => {
    abrir({
      usuario: profesor901,
      secciones: [declarada("999001/901")],
      rutas: { "GET /api/cargas/501/indicadores": respuestaJson(200, indicadoresDe(501, ["1.1", "2.1"])) },
    });
    expect(await screen.findByRole("link", { name: "Descargar el R-17 del SO 1" })).toHaveAttribute("href", "/api/cargas/501/r17.xlsx?so=1");
    // FR-284. La segunda descarga suma «también», así que los dos botones no empiecen con las mismas cuatro palabras.
    expect(screen.getByRole("link", { name: "Descargar también el R-17 del SO 2" })).toHaveAttribute("href", "/api/cargas/501/r17.xlsx?so=2");
    const inicios = enlacesDeDescarga().map((a) => (a.textContent ?? "").split(" ").slice(0, 4).join(" "));
    expect(new Set(inicios).size).toBe(2);
    expect(screen.queryByRole("link", { name: "Descargar el R-17 de la sección 901" })).toBeNull();
  });

  it("Una sección con cambios sin declarar no deja llegar al fin", async () => {
    abrir({
      usuario: profesor901,
      secciones: [declarada("999001/901"), conCambios("999002/901")],
      analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true, cambios: true }) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 del curso 999002 · Paso 3 de 4")).toBeInTheDocument();
    expect(screen.queryByText(/Ya declaró el R-17/)).toBeNull();
  });

  it("Una sección que supera la plantilla no ofrece descarga en el fin", async () => {
    const supera = publicada("999002/901", { r17: { listo: false, motivo: "SUPERA_PLANTILLA", provisional: false } });
    abrir({ usuario: profesor999002, secciones: [supera], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }) } });
    expect(await screen.findByText(R17_SUPERA_PLANTILLA_PROFESOR)).toBeInTheDocument();
    expect(enlacesDeDescarga()).toHaveLength(0);
  });

  it("El fin no afirma que no falta nada y no suma al conteo", async () => {
    abrir({
      usuario: profesor901,
      secciones: [declarada("999001/901"), declarada("999002/901")],
      rutas: {
        "GET /api/cargas/501/indicadores": respuestaJson(200, indicadoresDe(501, ["1.1"])),
        "GET /api/cargas/601/indicadores": respuestaJson(200, indicadoresDe(601, ["1.1"])),
      },
    });
    await screen.findByRole("heading", { level: 2, name: FIN_DOS });
    await esperarP13();
    expect(screen.getByRole("main").textContent).not.toMatch(/No le falta nada|Todo listo/);
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
    expect(within(entradaDelMenu()).queryByText(/^\d+$/)).toBeNull();
  });
});
