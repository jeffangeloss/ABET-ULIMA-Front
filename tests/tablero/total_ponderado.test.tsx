// Spec 011, enmienda del 2026-12-09, US-188. El Total y la tarjeta «Promedio Nota» de P8 suman los conteos de todas las filas a la
// vista y recién entonces promedian (contrato 17.3). Con secciones del mismo tamaño el promedio de promedios coincide con el ponderado
// y ninguna prueba lo distingue, así que esta usa la 705 de 16 estudiantes junto a tres secciones de 5.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { tableroConTrece } from "../respuestas_tablero";
import { abrir, tablaDeSecciones, visual } from "./ayuda_pantallas";

describe("US-188 · El promedio del Total pesa a cada sección por sus estudiantes", () => {
  it("El Total y la tarjeta «Promedio Nota» dan el promedio de los conteos sumados y no el de los promedios de las secciones", async () => {
    await abrir(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" />, tableroConTrece, /Tablero de Resumen Curso/);
    const { filas, total } = tablaDeSecciones();
    // Esperado a mano: S = 17 + 16 + 13 + 51 = 97 sobre N = 5 + 5 + 5 + 16 = 31, 97 / 31 = 3,129 (3,13).
    // Promedio de promedios: (3,40 + 3,20 + 2,60 + 3,19) / 4 = 3,0975 (3,10).
    // Las filas van por profesor, no por promedio: se comparan sin orden.
    expect(filas.map((celdas) => celdas[2].textContent).sort()).toEqual(["2,60", "3,19", "3,20", "3,40"]);
    expect(total[2].textContent).toBe("3,13");
    expect(total[2].textContent).not.toBe("3,10");
    expect(within(visual("Promedio Nota")).getByText("3,13")).toBeInTheDocument();
    expect(screen.queryByText("3,10")).toBeNull();
  });
});
