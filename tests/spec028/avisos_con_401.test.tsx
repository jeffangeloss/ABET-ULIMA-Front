// Revisión de la entrega 1 (spec 028, FR-367). Un 401 de la ruta 34 invalida lo recordado (spec 019), y esa invalidación no debe volver
// a pedir la ruta 34 en un ciclo. Solo datos inventados.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { errorJson } from "../spec022/comun";
import { abrir, profesor902, sinExport } from "./comun";

describe("FR-367 · La ruta 34 con un 401", () => {
  it("Un 401 de la ruta 34 no la pide otra vez en un ciclo", async () => {
    const { de } = abrir({
      usuario: profesor902,
      secciones: [sinExport("999001/902")],
      rutas: { "GET /api/avisos": errorJson(401, "La sesión venció. Ingrese otra vez.") },
    });
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    expect(screen.getAllByText("La sesión venció. Ingrese otra vez.")).toHaveLength(1);
    expect(de("GET", "/api/avisos")).toHaveLength(1);
  });
});
