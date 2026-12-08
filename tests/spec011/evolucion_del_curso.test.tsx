import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ResultadoDeLaEvolucion } from "../../src/pantallas/EvolucionCurso";
import type { EvolucionCurso, PeriodoDeLaEvolucion } from "../../src/servicios/tipos";
import {
  evolucion5643,
  evolucionCon,
  periodo2025_1,
  periodo2025_1SinCarga,
  periodo2025_2,
  periodo2026_1,
  PROFESORA_701,
  PROFESOR_701,
} from "../respuestas_evolucion";

// Escenarios @delegado_a_vitest de US-101 en specs/011-historico-y-competencias/aceptacion/pantalla_evolucion_del_curso.feature
// del Back, con lo que dibuja P9 a partir de la respuesta de la ruta 23. Cada «it» lleva el título de su escenario. La respuesta
// es la del primer escenario de evolucion_del_curso.feature, con 5643 en 2025-1, 2025-2 y 2026-1. La pantalla con su carga, su
// selector «Profesor» y la navegación se prueban en tests/spec011/pantalla_evolucion.test.tsx.

function abrir(evolucion: EvolucionCurso = evolucion5643) {
  return render(<ResultadoDeLaEvolucion evolucion={evolucion} />);
}

/** El li de un periodo en la lista del PI, por su h3. */
function fila(periodo: string): HTMLElement {
  return screen.getByRole("heading", { level: 3, name: periodo }).closest("li") as HTMLElement;
}

function valoresDe(figura: HTMLElement): (string | null)[] {
  return Array.from(figura.querySelectorAll("svg [data-valor]"), (n) => n.textContent);
}

const area = () => screen.getByRole("figure", { name: /Promedio de calificación por periodo/ });
const barras = () => screen.getByRole("figure", { name: /Alumnos aprobados y desaprobados por periodo/ });

describe("US-101 · P9 dibuja la evolución del curso", () => {
  it("P9 escribe una fila por periodo en porcentaje descendente con su cifra", () => {
    abrir();
    expect(screen.getByRole("heading", { level: 2, name: "PI 6.1 del SO 6" })).toBeInTheDocument();
    const lista = screen.getByRole("list", { name: "Periodos del PI 6.1, de mayor a menor porcentaje" });
    expect(within(lista).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["2026-1", "2025-2", "2025-1"]);
    const f2025_1 = within(fila("2025-1"));
    expect(f2025_1.getByText("6 de 10 alumnos en el nivel esperado o superior (60,0 %)")).toBeInTheDocument();
    expect(f2025_1.getByText("Debajo de la meta, meta 80 %")).toBeInTheDocument();
    const f2025_2 = within(fila("2025-2"));
    expect(f2025_2.getByText("8 de 12 alumnos en el nivel esperado o superior (66,7 %)")).toBeInTheDocument();
    expect(f2025_2.getByText("Debajo de la meta, meta 80 %")).toBeInTheDocument();
    const f2026_1 = within(fila("2026-1"));
    expect(f2026_1.getByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(f2026_1.getByText("En la meta, meta 80 %")).toBeInTheDocument();
    expect(f2026_1.getByText("Nivel esperado 3 de 4")).toBeInTheDocument();
  });

  it("Cada fila escribe su promedio, sus alumnos sin evidencia y sus secciones en la meta", () => {
    abrir();
    const f2025_1 = within(fila("2025-1"));
    expect(f2025_1.getByText("Promedio de calificación 2,70 de 4")).toBeInTheDocument();
    expect(f2025_1.getByText("1 de 2 secciones publicadas en la meta")).toBeInTheDocument();
    expect(f2025_1.queryByText(/sin evidencia/)).toBeNull();
    const f2025_2 = within(fila("2025-2"));
    expect(f2025_2.getByText("1 alumno sin evidencia, que no entra en el porcentaje ni en el promedio")).toBeInTheDocument();
    expect(f2025_2.getByText("1 de 3 secciones publicadas en la meta")).toBeInTheDocument();
    const f2026_1 = within(fila("2026-1"));
    expect(f2026_1.getByText("2 de 3 secciones publicadas en la meta")).toBeInTheDocument();
    expect(f2026_1.getByText("1 sección sin carga publicada")).toBeInTheDocument();
    expect(f2025_2.queryByText(/sin carga publicada/)).toBeNull();
  });

  it("P9 dibuja el área del promedio y las barras de aprobados y desaprobados", () => {
    abrir();
    // Área por promedio descendente, barras por aprobados descendentes (AD-109), con sus cifras escritas.
    expect(valoresDe(area())).toEqual(["3,07", "2,75", "2,70"]);
    expect(valoresDe(barras())).toEqual(["12", "3", "8", "4", "6", "4"]);
    const ordenArea = within(area()).getByText("Periodos ordenados de mayor a menor promedio.");
    expect(ordenArea).toBeInTheDocument();
    expect(within(barras()).getByText("Periodos ordenados de mayor a menor número de aprobados.")).toBeInTheDocument();
    // La leyenda permite distinguir cada serie sin depender del color: texto y una muestra hueca.
    const leyenda = within(barras()).getAllByRole("list").find((l) => l.querySelector("[data-muestra]")) as HTMLElement;
    expect(within(leyenda).getAllByRole("listitem").map((i) => i.textContent)).toEqual([
      "Aprobados, en el nivel esperado o superior",
      "Desaprobados, debajo del nivel esperado",
    ]);
    expect(leyenda.querySelectorAll("[data-muestra]")).toHaveLength(2);
  });

  it("El orden del eje sale del valor y no de la lista de periodos, con el año y el ciclo como desempate", () => {
    // Las barras ordenan por aprobados aunque la lista de periodos vaya por porcentaje.
    const masAprobados = { ...periodo2025_1, curso: { ...periodo2025_1.curso, logrados: 20, desaprobados: 4, calificados: 24, pct_sobre_calificados: 83.3, promedio_nivel: 2.5 } };
    abrir(evolucionCon([periodo2026_1, periodo2025_2, masAprobados]));
    expect(valoresDe(barras())).toEqual(["20", "4", "12", "3", "8", "4"]);
    expect(Array.from(barras().querySelectorAll("svg [data-rotulo]"), (n) => n.textContent)).toEqual(["2025-1", "2026-1", "2025-2"]);
    expect(Array.from(area().querySelectorAll("svg [data-rotulo]"), (n) => n.textContent)).toEqual(["2026-1", "2025-2", "2025-1"]);
  });

  it("El detalle de un periodo ordena las secciones y colorea el porcentaje por rango", async () => {
    const u = userEvent.setup();
    abrir();
    // Cerrados al cargar, sin tablas a la vista.
    expect(screen.queryByRole("table")).toBeNull();
    const resumen2025_2 = within(fila("2025-2")).getByText("Secciones de 2025-2 (3)");
    expect(resumen2025_2.tagName).toBe("SUMMARY");
    await u.click(resumen2025_2);
    await u.click(within(fila("2026-1")).getByText("Secciones de 2026-1 (4)"));
    // Varios abiertos a la vez.
    const t2025_2 = screen.getByRole("region", { name: "Secciones de 2025-2 del PI 6.1" });
    const t2026_1 = screen.getByRole("region", { name: "Secciones de 2026-1 del PI 6.1" });
    const numeros = (t: HTMLElement) => within(t).getAllByRole("rowheader").map((h) => h.textContent);
    expect(numeros(t2025_2)).toEqual(["702", "701", "703"]);
    expect(within(t2025_2).getByText(`${PROFESORA_701} y ${PROFESOR_701}`)).toBeInTheDocument();
    const rango = (t: HTMLElement) => Array.from(t.querySelectorAll("[data-rango]"), (c) => c.getAttribute("data-rango"));
    // 80,0 % toma el extremo superior de 2025-2 y 33,3 % el inferior.
    expect(rango(t2025_2)).toEqual(["alto", "89", "bajo"]);
    // En 2026-1 el mismo 80,0 % queda en la mitad y conserva «En la meta». La 704 queda al final sin color.
    expect(rango(t2026_1)).toEqual(["alto", "50", "bajo"]);
    const f701 = within(t2026_1).getByRole("rowheader", { name: "701" }).closest("tr") as HTMLElement;
    expect(within(f701).getByText("80,0 %")).toHaveAttribute("data-rango", "50");
    expect(within(f701).getByText("En la meta")).toBeInTheDocument();
    const ultima = within(t2026_1).getAllByRole("row").at(-1) as HTMLElement;
    expect(within(ultima).getByText("704")).toBeInTheDocument();
    expect(within(ultima).getByText("Sin profesor asignado")).toBeInTheDocument();
    expect(ultima.querySelector("[data-rango]")).toBeNull();
    // Cerrar un periodo quita su tabla y deja la otra.
    await u.click(within(fila("2025-2")).getByText("Secciones de 2025-2 (3)"));
    expect(screen.queryByRole("region", { name: "Secciones de 2025-2 del PI 6.1" })).toBeNull();
    expect(screen.getByRole("region", { name: "Secciones de 2026-1 del PI 6.1" })).toBeInTheDocument();
  });

  it("Un periodo sin cargas publicadas no dibuja una barra de 0 %", () => {
    abrir(evolucionCon([periodo2026_1, periodo2025_2, periodo2025_1SinCarga]));
    const f = within(fila("2025-1"));
    expect(f.getByText("Sin carga publicada")).toBeInTheDocument();
    expect(f.queryByText(/alumnos en el nivel esperado/)).toBeNull();
    expect(f.queryByText(/Promedio de calificación/)).toBeNull();
    expect(f.queryByText(/meta/)).toBeNull();
    // Ni punto de promedio ni barras: el hueco queda al final de cada gráfico, con su motivo.
    expect(area().querySelector("circle[data-punto='2025-1']")).toBeNull();
    expect(area().querySelector("[data-sin-dato='2025-1']")).toHaveTextContent("Sin dato");
    expect(barras().querySelector("[data-sin-dato='2025-1']")).toHaveTextContent("Sin carga publicada");
    expect(barras().querySelectorAll("rect[data-serie]")).toHaveLength(4);
    expect(valoresDe(barras())).toEqual(["12", "3", "8", "4"]);
    expect(Array.from(area().querySelectorAll("svg [data-rotulo]"), (n) => n.textContent).at(-1)).toBe("2025-1");
    // Las filas de 2025-2 y 2026-1 conservan su cifra y su barra.
    expect(within(fila("2025-2")).getByText("8 de 12 alumnos en el nivel esperado o superior (66,7 %)")).toBeInTheDocument();
    expect(valoresDe(area())).toEqual(["3,07", "2,75"]);
  });

  it("Un periodo con cargas publicadas sin calificados o sin nivel esperado lo dice en vez de dibujar un 0", () => {
    const sinCalificados: PeriodoDeLaEvolucion = {
      ...periodo2025_1SinCarga,
      conteo_secciones: { total: 2, publicadas: 2, en_meta: 0, debajo_de_la_meta: 0, sin_dato: 2 },
    };
    const sinNivel: PeriodoDeLaEvolucion = {
      ...periodo2025_2,
      periodo: "2025-0",
      nivel_esperado: null,
      curso: { ...periodo2025_2.curso, logrados: null, desaprobados: null, pct_sobre_calificados: null, promedio_nivel: 2.75, en_meta: null },
    };
    abrir(evolucionCon([periodo2026_1, sinCalificados, sinNivel]));
    expect(within(fila("2025-1")).getByText("Las cargas publicadas no tienen estudiantes calificados.")).toBeInTheDocument();
    expect(barras().querySelector("[data-sin-dato='2025-1']")).toHaveTextContent("Sin calificados");
    expect(within(fila("2025-0")).getByText("Sin nivel esperado definido")).toBeInTheDocument();
    expect(within(fila("2025-0")).queryByText(/Debajo de la meta|En la meta/)).toBeNull();
    expect(barras().querySelector("[data-sin-dato='2025-0']")).toHaveTextContent("Sin nivel esperado");
    expect(barras().querySelectorAll("rect[data-serie]")).toHaveLength(2);
  });

  it("P9 marca las cifras provisionales con una sola franja", () => {
    const provisional = (p: PeriodoDeLaEvolucion) => ({ ...p, provisional: true });
    abrir({
      ...evolucion5643,
      indicadores: [
        { so: 6, pi: "6.1", periodos: [periodo2026_1, periodo2025_2, periodo2025_1].map(provisional) },
        { so: 6, pi: "6.2", periodos: [provisional(periodo2026_1)] },
      ],
    });
    expect(screen.getAllByText(/^Cifras provisionales\./)).toHaveLength(1);
    expect(screen.getByText(/No usar como evidencia oficial\./)).toBeInTheDocument();
    // Dos PI, un bloque por cada uno y una sola leyenda del rango.
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["PI 6.1 del SO 6", "PI 6.2 del SO 6"]);
    expect(screen.getAllByText(/Color del porcentaje en cada tabla de secciones/)).toHaveLength(1);
  });

  it("Sin cifras provisionales no hay franja", () => {
    abrir();
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
  });

  it("El orden de lectura va de la leyenda del rango al primer PI, y cada periodo tiene un solo disclosure", () => {
    abrir();
    const leyenda = screen.getByText(/Color del porcentaje en cada tabla de secciones/);
    const pi = screen.getByRole("heading", { level: 2 });
    expect(leyenda.compareDocumentPosition(pi) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelectorAll("details")).toHaveLength(3);
    expect(document.querySelector("details[open]")).toBeNull();
  });
});
