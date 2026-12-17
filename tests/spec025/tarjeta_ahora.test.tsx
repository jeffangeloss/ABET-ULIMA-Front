// tarjeta_ahora.feature de la spec 025 (US-322), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrir, analisisDe, esperarP13, marcasAhora, principales, profesor901, profesor999002, publicada, rechazadaDe, sinExport, conCambios, tarjeta } from "./comun";

describe("La tarjeta «Ahora» de la llegada", () => {
  it("Sin export la tarjeta pide subir el export de la sección", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901")] });
    expect(await esperarP13()).toBeInTheDocument();
    const t = await tarjeta();
    expect(t.getByText("Profesor")).toBeInTheDocument();
    expect(t.getByText("Ahora")).toBeInTheDocument();
    expect(t.getByText("R-17 de la sección 901 · Paso 1 de 4")).toBeInTheDocument();
    expect(t.getByRole("heading", { level: 2, name: "Subir el export de la sección 901" })).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a subir el export de la sección 901"]);
    // Lo que no debe pasar: ni el botón de otro paso ni un segundo principal.
    expect(screen.queryByRole("button", { name: /Ir a escribir|Ir a declarar/ })).toBeNull();
  });

  it("Con la última carga rechazada la tarjeta pide el export corregido", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901")], cargas: [rechazadaDe("999002/901")] });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 · Paso 1 de 4")).toBeInTheDocument();
    expect(t.getByText(/^La última carga se rechazó y no se publicó\./)).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a subir el export corregido de la sección 901"]);
    expect(screen.queryByRole("button", { name: "Ir a subir el export de la sección 901" })).toBeNull();
  });

  it("Con PI sin completar la tarjeta pide escribir el análisis", async () => {
    abrir({ usuario: profesor999002, secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["2.1"]) } });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 · Paso 2 de 4")).toBeInTheDocument();
    expect(t.getByText(/Falta escribir el análisis de 1 de 2 PI\.$/)).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a escribir el análisis de la sección 901"]);
    expect(t.queryByText(/Paso 3 de 4/)).toBeNull();
  });

  it("Con todo escrito y sin declarar la tarjeta pide declarar el R-17", async () => {
    abrir({ usuario: profesor999002, secciones: [publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"]) } });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 · Paso 3 de 4")).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a declarar el R-17 de la sección 901"]);
    expect(t.queryByText(/Tiene cambios sin declarar/)).toBeNull();
  });

  it("Con cambios sin declarar sobre una declaración anterior la tarjeta pide declarar de nuevo", async () => {
    abrir({
      usuario: profesor999002,
      secciones: [conCambios("999002/901")],
      analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true, cambios: true }) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 · Paso 3 de 4")).toBeInTheDocument();
    expect(
      t.getByText("Tiene cambios sin declarar. El R-17 sale con la declaración anterior hasta que pulse Guardar declaración."),
    ).toBeInTheDocument();
    expect(t.queryByText(/El análisis está escrito/)).toBeNull();
  });

  it("La llegada tiene una sola marca «Ahora» y un solo botón principal", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901"), sinExport("999001/903"), sinExport("999002/901")] });
    await tarjeta();
    expect(marcasAhora()).toHaveLength(1);
    expect(principales()).toHaveLength(1);
    // Los de «Después le toca» son secundarios.
    const despues = screen.getByRole("region", { name: "Después le toca" });
    expect(within(despues).getAllByRole("button")).toHaveLength(2);
  });

  it("Ningún texto de la llegada trae una fecha o un plazo", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901"), sinExport("999001/903"), sinExport("999002/901")] });
    await tarjeta();
    const texto = screen.getByRole("main").textContent ?? "";
    expect(texto).not.toMatch(/\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2}|lunes|martes|miércoles|jueves|viernes|sábado|domingo/i);
    expect(texto).not.toMatch(/enero|febrero|marzo|abril|mayo|junio|julio|agosto|setiembre|septiembre|octubre|noviembre|diciembre|plazo|vence/i);
  });
});
