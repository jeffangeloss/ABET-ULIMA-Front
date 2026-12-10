// Spec 020, US-223. Escenarios @delegado_a_vitest de cifras_con_su_unidad.feature del Back. Cada «it» lleva el título exacto del
// escenario, y cada esquema suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MisLogros } from "../../src/pantallas/MisLogros";
import type { Resultados } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { constanciaConError, indicador, resultados410, resultadosSinMedir, SO_5, seccionConCarga, usuarioProfesor } from "../respuestas";
import { indicadores410, indicadores410SinNotas53 } from "../respuestas_mejora";
import { constancia412, indicadores412Meta } from "../respuestas_meta";
import { comoVa, montarP4, tarjetaDe } from "../spec015/comun";

const SIN_CALIFICACIONES = (n: string) => `Sin calificaciones (${n} sin evidencia)`;

function abrirP6(resultados: Resultados) {
  simularApi({ "GET /api/resultados": json(200, resultados) });
  render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
}

/** La fila de P6 de un PI de 11 alumnos con 6 logrados, con `calificados` calificados y `sin` sin evidencia. */
function p6De(calificados: number, sin: number, reparto: [number, number, number, number] = [0, 0, 0, 0]): Resultados {
  const pct = (6 / calificados) * 100;
  return {
    periodo: "2026-2",
    so: [SO_5],
    secciones: [
      seccionConCarga(1, "450002", "Principios de Ingeniería Sostenible", "410", 7, [
        indicador(5, "5.1", reparto, pct, false, {
          logrados: 6,
          calificados,
          sin_evidencia: sin,
          total: 11,
          pct_sobre_calificados: Math.round(pct * 10) / 10,
          pct_sobre_total: 54.5,
        }),
      ]),
    ],
  };
}

describe("US-223 · Las cifras dicen de qué alumnos hablan", () => {
  it("La tabla de niveles de P4 dice de qué alumnos habla cada columna", async () => {
    montarP4(constancia412, indicadores412Meta);
    const tabla = within(await comoVa()).getByRole("table");
    expect(within(tabla).getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
      "Indicador de Desempeño (PI)",
      "Nivel 1",
      "Nivel 2",
      "Nivel 3",
      "Nivel 4",
      "Alumnos que obtuvieron el nivel esperado o más, de los calificados",
      "% sobre el total de alumnos",
      "Logro",
      "Meta",
      "Estado",
    ]);
    expect(tabla.textContent).not.toMatch(/Logran \/ calificados|% sobre el total(?! de alumnos)/);
  });

  it.each([
    { calificados: 10, sin: 1, cifra: "60,0 % de los calificados (6 de 10) y 54,5 % del total (6 de 11), con 1 alumno sin evidencia" },
    { calificados: 8, sin: 3, cifra: "75,0 % de los calificados (6 de 8) y 54,5 % del total (6 de 11), con 3 alumnos sin evidencia" },
  ])("Los dos porcentajes de P6 dicen cuántos alumnos quedaron sin evidencia ($sin)", async ({ calificados, sin, cifra }) => {
    abrirP6(p6De(calificados, sin));
    const fila = (await screen.findAllByText(/^5\.1 · Sección 410 de 450002/))[0];
    expect(fila.textContent).toContain(cifra);
    expect(fila.textContent).not.toMatch(/\d sin evidencia/);
  });

  it("El reparto por nivel de P6 dice la unidad de cada conteo", async () => {
    abrirP6(p6De(11, 0, [1, 3, 5, 2]));
    const reparto = await screen.findByText("1 alumno en nivel 1, 3 alumnos en nivel 2, 5 alumnos en nivel 3, 2 alumnos en nivel 4");
    expect(reparto.textContent).not.toMatch(/Nivel \d:/);
  });

  it.each([
    { ruta: "la ruta 13", sin: 11, texto: SIN_CALIFICACIONES("11 alumnos") },
    { ruta: "la ruta 12", sin: 11, texto: SIN_CALIFICACIONES("11 alumnos") },
    { ruta: "la ruta 13", sin: 1, texto: SIN_CALIFICACIONES("1 alumno") },
  ])("Un PI sin calificaciones dice cuántos alumnos quedaron sin evidencia ($ruta, $sin)", async ({ ruta, sin, texto }) => {
    if (ruta === "la ruta 13") {
      const base = indicadores410SinNotas53.indicadores;
      montarP4(
        { ...constanciaConError, carga_id: 7 },
        { ...indicadores410SinNotas53, indicadores: [base[0], base[1], { ...base[2], sin_evidencia: sin, total: sin }] },
      );
      const tarjeta = tarjetaDe(await comoVa(), "5.3");
      expect(within(tarjeta).getByText(texto)).toBeInTheDocument();
      const fila = within(await comoVa()).getByRole("rowheader", { name: "5.3" }).closest("tr")!;
      expect(fila).toHaveTextContent(texto);
    } else {
      abrirP6(resultadosSinMedir);
      const linea = await screen.findByText(/^5\.3 · Sección 410 de 450002/);
      expect(linea.textContent).toBe(`5.3 · Sección 410 de 450002 · ${texto}`);
    }
    expect(document.body.textContent).not.toMatch(/\(\d+ sin evidencia\)/);
  });

  it("Las cifras con alumnos sin evidencia de la 410 siguen sin la forma vieja", async () => {
    abrirP6(resultados410);
    await screen.findByRole("region", { name: "SO 5" });
    expect(document.body.textContent).not.toMatch(/Nivel \d: \d/);
    expect(indicadores410.indicadores).toHaveLength(3);
  });
});
