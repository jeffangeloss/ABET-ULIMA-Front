// despues_le_toca.feature de la spec 025 (US-324), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { abrir, botonesDe, despues, esperarP13, principales, profesor901, profesor999002, sinExport, tarjeta } from "./comun";

const tres = [sinExport("999001/901"), sinExport("999001/903"), sinExport("999002/901")];

describe("«Después le toca» y la vista completa", () => {
  it("Con tres pendientes «Después le toca» trae dos ítems sin la marca «Ahora»", async () => {
    abrir({ usuario: profesor901, secciones: tres });
    await tarjeta();
    const lista = despues()!;
    const items = within(lista).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(within(item).getByText("Profesor")).toBeInTheDocument();
      expect(within(item).getByText(/^R-17 de la sección 90\d.* · Paso 1 de 4$/)).toBeInTheDocument();
      expect(within(item).getAllByRole("button")).toHaveLength(1);
      expect(within(item).getByRole("button").className).not.toBe(principales()[0].className);
      expect(within(item).queryByText("Ahora")).toBeNull();
    }
  });

  it("Con cuatro pendientes «Después le toca» sigue con dos ítems", async () => {
    abrir({ usuario: profesor901, secciones: [...tres, sinExport("999002/902")] });
    await tarjeta();
    expect(within(despues()!).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText(/sección 902/)).toBeNull();
  });

  it("Con un solo pendiente no aparece «Después le toca»", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901")] });
    await tarjeta();
    expect(screen.queryByRole("heading", { name: "Después le toca" })).toBeNull();
  });

  it("Dos botones con el mismo verbo no empiezan con las mismas palabras", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901"), sinExport("999001/903")] });
    await tarjeta();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a subir el export de la sección 901"]);
    expect(within(despues()!).getByRole("button").textContent).toBe("Ir a subir también el export de la sección 903");
    const inicios = botonesDe().map((t) => t.split(" ").slice(0, 4).join(" "));
    expect(new Set(inicios).size).toBe(inicios.length);
  });

  it("El enlace del pie abre Mis secciones", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901")] });
    await esperarP13();
    await userEvent.click(await screen.findByRole("link", { name: "Ver todas mis secciones" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/secciones");
    expect(screen.queryByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeNull();
  });

  // FR-350. El tercer botón con el mismo verbo suma «además», y la regla de las cuatro palabras vale con tres botones.
  it("Con tres botones del mismo verbo el tercero suma «además»", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901"), sinExport("999001/902"), sinExport("999001/903")] });
    await tarjeta();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a subir el export de la sección 901"]);
    expect(within(despues()!).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Ir a subir también el export de la sección 902",
      "Ir a subir además el export de la sección 903",
    ]);
    const inicios = botonesDe().map((t) => t.split(" ").slice(0, 4).join(" "));
    expect(new Set(inicios).size).toBe(inicios.length);
    // Lo que no debe pasar: el tercero no repite «también» ni vuelve a la forma sin adverbio.
    expect(screen.queryByRole("button", { name: "Ir a subir también el export de la sección 903" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ir a subir el export de la sección 903" })).toBeNull();
  });
});
