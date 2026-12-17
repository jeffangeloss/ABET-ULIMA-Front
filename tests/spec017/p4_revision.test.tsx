// Arreglos de la revisión adversarial del Front de la 017. No tocan los escenarios de la spec del Back: cubren la casilla
// marcada sin foco, la región de estado de «Falta clasificar…» y el mensaje que no desplaza las casillas.
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { textoDeLoQueFalta } from "../../src/servicios/mejora";
import { json } from "../ayudas";
import { borradorDe, indicadores410, indicadoresConPi, mejoraVaciaConCatalogo } from "../respuestas_mejora";
import { analisis, bloque, casilla, grupo, GUARDADO, montar, puts } from "./comun";

const MSG_422 = "Clasifique la causa y la acción de cada indicador con al menos una categoría.";
const PUT = "PUT /api/cargas/7/mejora/borrador";

describe("Revisión 017 · una casilla marcada sin foco se guarda al dejar P4", () => {
  it("Safari y Firefox de macOS no enfocan la casilla con el clic, y dejar P4 antes de 2,5 s envía el PUT con la lista", async () => {
    const { llamadas } = montar({ rutas: { [PUT]: json(200, GUARDADO) } });
    const region = await analisis();
    const g = grupo(bloque(region, "5.1"), "causa", "5.1");
    // fireEvent.click no mueve el foco, como el clic en Safari: el fieldset nunca recibe focusout.
    fireEvent.click(casilla(g, "Alumnos"));
    expect(casilla(g, "Alumnos")).not.toHaveFocus();
    expect(puts(llamadas)).toHaveLength(0);
    cleanup();
    await waitFor(() => expect(puts(llamadas)).toHaveLength(1));
    expect(puts(llamadas)[0].indicadores[0].categorias_causa).toEqual(["ALUMNOS"]);
    expect(llamadas.find((l) => l.clave === PUT)!.init?.keepalive).toBe(true);
  });

  it("Dejar P4 sin cambios pendientes no envía ningún guardado", async () => {
    const { llamadas } = montar({ rutas: { [PUT]: json(200, GUARDADO) } });
    await analisis();
    cleanup();
    await new Promise((r) => setTimeout(r, 30));
    expect(puts(llamadas)).toHaveLength(0);
  });
});

describe("Revisión 017 · «Falta clasificar…» vive en una región de estado", () => {
  // Cambio del 2026-12-17 (spec 025, T648/FR-295): «Guardar declaración» ya no queda sin descripción cuando no falta nada, porque apunta con aria-describedby a la línea «Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.».
  it("La región role=status existe vacía desde el primer dibujo, y su texto cambia al desmarcar", async () => {
    const u = userEvent.setup();
    // Desde el 2026-12-11 la región dice también el texto que falta escribir, así que la causa y la acción vienen escritas en el borrador.
    const escritos = Object.fromEntries(["5.1", "5.2", "5.3"].map((pi) => [pi, { causa: `Causa de ${pi}.`, accion: `Acción de ${pi}.` }]));
    montar({ mejora: { ...mejoraVaciaConCatalogo, borrador: borradorDe(indicadores410, escritos) }, rutas: { [PUT]: json(200, GUARDADO) } });
    const region = await analisis();
    const estado = within(region).getByRole("status");
    expect(estado).toHaveTextContent(/^Falta clasificar /);
    const boton = screen.getByRole("button", { name: "Guardar declaración" });
    expect(boton).toHaveAccessibleDescription(estado.textContent!);
    // Se marca todo lo que falta: la misma región sigue en el documento, vacía, y el botón ya no la enlaza.
    for (const pi of ["5.1", "5.2", "5.3"]) {
      await u.click(within(region).getByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) }));
      await u.click(casilla(grupo(bloque(region, pi), "causa", pi), "Alumnos"));
      await u.click(casilla(grupo(bloque(region, pi), "acción", pi), "Metodología"));
    }
    expect(within(region).getByRole("status")).toBe(estado);
    expect(estado).toBeEmptyDOMElement();
    expect(boton).toHaveAccessibleDescription("Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.");
    // Al desmarcar una, el texto vuelve a la misma región.
    await u.click(within(region).getByRole("tab", { name: /^5\.2 / }));
    await u.click(casilla(grupo(bloque(region, "5.2"), "acción", "5.2"), "Metodología"));
    expect(estado).toHaveTextContent("Falta clasificar la acción de 5.2.");
  });
});

describe("Revisión 017 · el mensaje de error no desaparece mientras sale el siguiente guardado", () => {
  it("El rechazo sigue en pantalla hasta que el PUT responde, para que las casillas no se desplacen", async () => {
    let n = 0;
    let soltar!: () => void;
    const espera = new Promise<void>((r) => (soltar = r));
    montar({
      rutas: {
        [PUT]: async () => {
          n += 1;
          if (n === 1) return json(422, { detail: MSG_422 });
          await espera;
          return json(200, GUARDADO);
        },
      },
    });
    const u = userEvent.setup();
    const region = await analisis();
    const g = grupo(bloque(region, "5.1"), "causa", "5.1");
    await u.click(casilla(g, "Contenido"));
    await u.click(document.body);
    expect(await within(region).findByRole("alert")).toHaveTextContent(MSG_422);
    // La segunda marca saca el guardado y el mensaje no se quita antes de la respuesta.
    await u.click(casilla(g, "Alumnos"));
    await u.click(document.body);
    await waitFor(() => expect(n).toBe(2));
    expect(within(region).getByText("Guardando…")).toBeInTheDocument();
    expect(within(region).getByRole("alert")).toHaveTextContent(MSG_422);
    soltar();
    await waitFor(() => expect(within(region).queryByRole("alert")).toBeNull());
    expect(await within(region).findByText(/^Borrador guardado a las /)).toBeInTheDocument();
  });
});

describe("Revisión 017 · el texto de lo que falta se acorta", () => {
  const campos = (n: number) => Array.from({ length: n }, (_, i) => `${i % 2 === 0 ? "la causa" : "la acción"} de 4.${Math.floor(i / 2) + 1}`);

  it("Con 1 campo lo nombra solo", () => {
    expect(textoDeLoQueFalta(campos(1))).toBe("Falta clasificar la causa de 4.1.");
  });

  it("Con 3 campos los nombra todos", () => {
    expect(textoDeLoQueFalta(campos(3))).toBe("Falta clasificar la causa de 4.1, la acción de 4.1 y la causa de 4.2.");
  });

  it("Con 4 campos nombra tres y dice «y 1 campo más»", () => {
    expect(textoDeLoQueFalta(campos(4))).toBe("Falta clasificar la causa de 4.1, la acción de 4.1, la causa de 4.2 y 1 campo más.");
  });

  it("Con 12 campos nombra tres y dice «y 9 campos más»", () => {
    expect(textoDeLoQueFalta(campos(12))).toBe("Falta clasificar la causa de 4.1, la acción de 4.1, la causa de 4.2 y 9 campos más.");
  });

  it("Con seis PI y nada marcado, P4 muestra el texto corto", async () => {
    const pis = ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];
    montar({ indicadores: indicadoresConPi(pis, 7), mejora: mejoraVaciaConCatalogo });
    const region = await analisis();
    expect(within(region).getByRole("status")).toHaveTextContent(
      "Falta clasificar la causa de 4.1, la acción de 4.1, la causa de 4.2 y 9 campos más.",
    );
  });
});
