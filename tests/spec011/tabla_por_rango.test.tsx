import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LeyendaDelRango, TablaPorRango } from "../../src/componentes/TablaPorRango";
import { seccionesDeLaCelda } from "../../src/servicios/evolucion";
import {
  periodo2025_2,
  periodo2026_1,
  PROFESOR_701,
  PROFESORA_701,
  PROFESORA_702,
  seccionEvolucion,
  seccionSinCargaEvolucion,
} from "../respuestas_evolucion";
import { asignaturaDeCelda, PROFESOR_401, PROFESOR_413, seccionDeCelda, seccionSinCargaDeCelda } from "../respuestas_competencias";

// US-101 de la spec 011 (FR-011 y AD-109). La tabla de secciones de un periodo con el color del porcentaje relativo al rango de
// esa misma tabla. La API ya trae el orden (porcentaje descendente y nulos al final), así que la tabla no reordena.

function filas(): HTMLElement[] {
  return screen.getAllByRole("row").slice(1);
}

function dibujar(periodo = periodo2025_2, cambios: { nivelEsperado?: number | null; metaPct?: number | null } = {}) {
  return render(
    <TablaPorRango
      etiqueta={`Secciones de ${periodo.periodo} del PI 6.1`}
      secciones={periodo.secciones}
      nivelEsperado={cambios.nivelEsperado === undefined ? periodo.nivel_esperado : cambios.nivelEsperado}
      metaPct={cambios.metaPct === undefined ? periodo.meta_pct : cambios.metaPct}
    />,
  );
}

describe("US-101 · TablaPorRango", () => {
  it("va dentro de una región desplazable con nombre y trae sus seis columnas", () => {
    dibujar();
    const region = screen.getByRole("region", { name: "Secciones de 2025-2 del PI 6.1" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("overflow-x-auto");
    const encabezados = within(region).getAllByRole("columnheader").map((c) => c.textContent);
    expect(encabezados).toEqual(["Sección", "Profesor", "Aprobados", "Promedio", "Porcentaje", "Estado"]);
  });

  it("escribe las secciones en el orden de la respuesta, con profesor, aprobados, promedio, porcentaje y estado", () => {
    dibujar();
    expect(filas().map((f) => within(f).getByRole("rowheader").textContent)).toEqual(["702", "701", "703"]);
    const [f702, f701, f703] = filas().map((f) => within(f).getAllByRole("cell").map((c) => c.textContent));
    expect(f702).toEqual([PROFESORA_702, "4 de 5 alumnos", "3,20", "80,0 %", "En la meta"]);
    // Una sección con dos docentes los junta con «y», en el orden alfabético de la API.
    expect(f701).toEqual([`${PROFESORA_701} y ${PROFESOR_701}`, "3 de 4 alumnos", "2,75", "75,0 %", "Debajo de la meta"]);
    // Un alumno sin evidencia se dice debajo de los aprobados y no entra en la cifra.
    expect(f703[1]).toBe("1 de 3 alumnos1 sin evidencia");
  });

  it("colorea el porcentaje por su lugar en el rango de la tabla: el mayor en el extremo alto y el menor en el bajo", () => {
    dibujar();
    const celdas = filas().map((f) => f.querySelector("[data-rango]") as HTMLElement);
    expect(celdas.map((c) => c.getAttribute("data-rango"))).toEqual(["alto", "89", "bajo"]);
    expect(celdas[0].getAttribute("style")).toContain("var(--color-rango-alto)");
    expect(celdas[2].getAttribute("style")).toContain("var(--color-rango-bajo)");
    expect(celdas[1].getAttribute("style")).toContain("color-mix(in oklab, var(--color-pendiente-fondo), var(--color-rango-alto) 78%)");
    // La celda del porcentaje lleva su texto en tinta, el único texto que contrasta con los dos extremos.
    expect(celdas[0]).toHaveClass("text-tinta");
  });

  it("el mismo 80,0 % toma un color distinto según la tabla en que está y conserva su estado en texto", () => {
    dibujar(periodo2026_1);
    const f701 = filas()[1];
    expect(within(f701).getByRole("rowheader")).toHaveTextContent("701");
    expect(f701.querySelector("[data-rango]")).toHaveAttribute("data-rango", "50");
    expect(within(f701).getByText("En la meta")).toBeInTheDocument();
  });

  it("una sección sin carga queda al final, sin profesor y sin color de porcentaje", () => {
    dibujar(periodo2026_1);
    const ultima = filas()[3];
    expect(within(ultima).getByRole("rowheader")).toHaveTextContent("704");
    expect(within(ultima).getByText("Sin profesor asignado")).toBeInTheDocument();
    const texto = within(ultima).getByText("Sin carga publicada");
    expect(texto).toHaveAttribute("colspan", "4");
    expect(ultima.querySelector("[data-rango]")).toBeNull();
    expect(ultima.getAttribute("style")).toBeNull();
  });

  it("con un solo porcentaje, o con todos iguales, el fondo es el neutro y no el coral ni el verde azulado", () => {
    render(
      <TablaPorRango
        etiqueta="Secciones de 2026-1 del PI 6.1"
        secciones={[seccionEvolucion(1, "701", 4, 5, 80.0, 3.2, true, [PROFESOR_701]), seccionSinCargaEvolucion(2, "702")]}
        nivelEsperado={3}
        metaPct={80}
      />,
    );
    const celda = document.querySelector("[data-rango]") as HTMLElement;
    expect(celda).toHaveAttribute("data-rango", "neutro");
    expect(celda.getAttribute("style")).toContain("var(--color-pendiente-fondo)");
    expect(celda.getAttribute("style")).not.toContain("rango-");
  });

  it("escribe la meta sobre la tabla, y la omite si el periodo no tiene una sola meta", () => {
    const { unmount } = dibujar();
    expect(screen.getByText("Meta 80 %.")).toBeInTheDocument();
    unmount();
    dibujar(periodo2025_2, { metaPct: null });
    expect(screen.queryByText(/^Meta /)).toBeNull();
  });

  it("una sección publicada sin porcentaje dice por qué, con los textos de P8", () => {
    const sinNivel = seccionEvolucion(1, "701", 0, 0, 0, 0, false, [], { logrados: null, calificados: null, pct_sobre_calificados: null, promedio_nivel: null, en_meta: null });
    const sinCalificados = { ...sinNivel, seccion_id: 2, numero: "702", sin_evidencia: 1 };
    const { unmount } = render(<TablaPorRango etiqueta="t" secciones={[sinNivel]} nivelEsperado={null} metaPct={null} />);
    expect(screen.getByText("Sin nivel esperado, sin porcentaje")).toBeInTheDocument();
    unmount();
    render(<TablaPorRango etiqueta="t" secciones={[sinCalificados]} nivelEsperado={3} metaPct={80} />);
    expect(screen.getByText("Sin calificaciones (1 sin evidencia)")).toBeInTheDocument();
    expect(document.querySelector("[data-rango]")).toBeNull();
  });

  it("la leyenda del rango dice qué significa el color y que no indica la meta", () => {
    render(<LeyendaDelRango />);
    expect(
      screen.getByText("Color del porcentaje en cada tabla de secciones: coral el menor y verde azulado el mayor. No indica la meta."),
    ).toBeInTheDocument();
    expect(document.querySelector("[data-muestra-rango]")).toHaveAttribute("aria-hidden", "true");
  });
});

// US-103 de la spec 011 (FR-011 y AD-109). La misma tabla en P10: la primera columna es la asignatura, la unidad son mediciones
// y la columna dice «Aprobadas». La tabla no reordena: P10 junta las asignaturas y las ordena antes (seccionesDeLaCelda).
describe("US-103 · TablaPorRango en P10", () => {
  const filasDeLaCelda = seccionesDeLaCelda([
    asignaturaDeCelda("450002", "Principios de Ingeniería Sostenible", [
      seccionDeCelda("413", 12, 15, 80.0, 3.07, true, [PROFESOR_413]),
      seccionSinCargaDeCelda("410"),
    ]),
    asignaturaDeCelda("5674", "Curso Inventado Cinco Seis", [
      seccionDeCelda("401", 9, 10, 90.0, 3.3, true, [PROFESOR_401]),
      seccionDeCelda("402", 3, 5, 60.0, 2.5, false, [PROFESOR_401]),
    ]),
  ]);

  function dibujar(secciones = filasDeLaCelda) {
    return render(<TablaPorRango variante="carrera" etiqueta="Secciones de G4 en REFUERZO" secciones={secciones} nivelEsperado={3} metaPct={80} />);
  }

  it("trae la columna «Asignatura» primero, «Aprobadas» y la región con el nombre que recibe", () => {
    dibujar();
    const region = screen.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getAllByRole("columnheader").map((c) => c.textContent)).toEqual([
      "Asignatura", "Sección", "Profesor", "Aprobadas", "Promedio", "Porcentaje", "Estado",
    ]);
    expect(screen.getByText("Meta 80 %.")).toBeInTheDocument();
  });

  it("escribe el código y el nombre de la asignatura como encabezado de la fila y la sección en su propia celda", () => {
    dibujar();
    const [primera] = filas();
    expect(within(primera).getByRole("rowheader")).toHaveTextContent("5674");
    expect(within(primera).getByRole("rowheader")).toHaveTextContent("Curso Inventado Cinco Seis");
    expect(within(primera).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "401", PROFESOR_401, "9 de 10 mediciones", "3,30", "90,0 %", "En la meta",
    ]);
  });

  it("escribe las mediciones con el plural y nunca la palabra «alumnos»", () => {
    dibujar();
    const celdas = filas().map((f) => within(f).queryAllByRole("cell").map((c) => c.textContent));
    expect(celdas[1][2]).toBe("12 de 15 mediciones");
    expect(document.body.textContent).not.toMatch(/alumno/i);
    cleanup();
    render(
      <TablaPorRango
        variante="carrera"
        etiqueta="t"
        secciones={seccionesDeLaCelda([asignaturaDeCelda("450002", "A", [seccionDeCelda("413", 1, 1, 100, 4, true, [PROFESOR_413])])])}
        nivelEsperado={3}
        metaPct={80}
      />,
    );
    expect(screen.getByText("1 de 1 medición")).toBeInTheDocument();
  });

  it("conserva el orden que recibe y colorea cada porcentaje con el rango de esa tabla, el nulo sin color", () => {
    dibujar();
    expect(filas().map((f) => within(f).getAllByRole("cell")[0].textContent)).toEqual(["401", "413", "402", "410"]);
    const marcas = filas().map((f) => f.querySelector("[data-rango]")?.getAttribute("data-rango") ?? null);
    expect(marcas).toEqual(["alto", "67", "bajo", null]);
  });

  it("una sección sin carga dice «Sin carga publicada» en cuatro columnas y sin profesor dice «Sin profesor asignado»", () => {
    dibujar();
    const ultima = filas()[3];
    expect(within(ultima).getByText("Sin profesor asignado")).toBeInTheDocument();
    expect(within(ultima).getByText("Sin carga publicada")).toHaveAttribute("colspan", "4");
  });

  it("con un solo porcentaje visible el fondo es el neutro, como al filtrar por un profesor", () => {
    dibujar(seccionesDeLaCelda([asignaturaDeCelda("450002", "A", [seccionDeCelda("413", 4, 5, 80.0, 3.2, true, [PROFESOR_413])])]));
    expect(document.querySelector("[data-rango]")).toHaveAttribute("data-rango", "neutro");
  });

  it("una publicada sin porcentaje dice por qué sin inventar las evidencias que la ruta 24 no trae", () => {
    const fila = { ...seccionDeCelda("413", 0, 0, 0, 0, false, []), logrados: null, calificados: null, pct_sobre_calificados: null, promedio_nivel: null, en_meta: null };
    dibujar(seccionesDeLaCelda([asignaturaDeCelda("450002", "A", [fila])]));
    expect(screen.getByText("Sin calificaciones")).toBeInTheDocument();
  });
});
