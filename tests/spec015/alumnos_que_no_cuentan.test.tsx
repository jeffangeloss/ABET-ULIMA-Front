import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { constancia31, indicadores31 } from "../../e2e/api_simulada";
import type { Constancia } from "../../src/servicios/tipos";
import { constanciaConError, constanciaLimpia } from "../respuestas";
import {
  constancia412,
  indicadores410Ambar,
  indicadores410CodigoRepetido,
  indicadores410ConError,
  indicadores412Meta,
} from "../respuestas_meta";
import { comoVa, montarP4, tarjetaDe, tarjetasDe, vaAntes } from "./comun";

// Escenarios @delegado_a_vitest de US-126 en specs/015-alumnos-para-la-meta/aceptacion/alumnos_que_no_cuentan.feature del
// Back. Cada «it» lleva el título exacto del escenario. Los demás escenarios del archivo son del Back.

const constancia410 = { ...constanciaConError, carga_id: 7 };

/** El aviso de rechazos de la sección, que lleva su propio atributo para no confundirlo con la franja provisional. */
const avisos = (region: HTMLElement) => Array.from(region.querySelectorAll<HTMLElement>("[data-aviso-rechazos]"));

describe("US-126 · Los alumnos que no entran en el resultado", () => {
  it("La 701 avisa una sola vez que faltan 12 alumnos rechazados por la nota", async () => {
    montarP4(constancia31, indicadores31);
    const region = await comoVa();
    const texto = "Faltan 12 alumnos en este resultado, porque sus filas se rechazaron por el nivel. Están en «Rechazos».";
    const encontrados = screen.getAllByText(texto);
    expect(encontrados).toHaveLength(1);
    expect(avisos(region)).toHaveLength(1);
    expect(vaAntes(encontrados[0], tarjetasDe(region)[0])).toBe(true);
    expect(avisos(region)[0]).toHaveTextContent(texto);
    // Lo que no debe pasar: el aviso no repite «Reemplazar carga», que la página ya nombra una vez en su remisión.
    expect(avisos(region)[0].textContent).not.toMatch(/Reemplazar carga|corrija|Para sumarlo/);
    expect(screen.getAllByText(/Reemplazar carga/)).toHaveLength(1);
  });

  it("Con un solo alumno rechazado el aviso va en singular", async () => {
    montarP4(constancia410, indicadores410ConError);
    const region = await comoVa();
    expect(within(avisos(region)[0]).getByText("Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos».")).toBeInTheDocument();
    expect(avisos(region)).toHaveLength(1);
  });

  it("Una fila rechazada por el código se avisa como fila y no como alumno", async () => {
    const constancia: Constancia = {
      ...constanciaLimpia,
      carga_id: 7,
      filas_aceptadas: 10,
      filas_rechazadas: 1,
      rechazos: [
        {
          fila: 12,
          pi: null,
          motivo: "CODIGO_DUPLICADO",
          efecto: "RECHAZA_FILA",
          mensaje: "Fila 12, código de estudiante repetido. La fila completa queda fuera.",
        },
      ],
    };
    montarP4(constancia, indicadores410CodigoRepetido);
    const region = await comoVa();
    expect(screen.getAllByText("1 fila se rechazó por el código del alumno y no entra en este resultado. Está en «Rechazos».")).toHaveLength(1);
    expect(avisos(region)).toHaveLength(1);
    expect(avisos(region)[0]).not.toHaveTextContent("Falta 1 alumno");
    expect(avisos(region)[0]).not.toHaveTextContent(/Faltan? \d+ alumnos?/);
  });

  it("Sin filas rechazadas no hay aviso de rechazos", async () => {
    montarP4(constancia412, indicadores412Meta);
    const region = await comoVa();
    expect(avisos(region)).toHaveLength(0);
    expect(screen.queryByText(/en este resultado/)).toBeNull();
    expect(screen.queryByText(/se rechaz/)).toBeNull();
    // Un Back anterior, que no manda los dos conteos, tampoco avisa ni escribe «undefined».
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
  });

  it("Los alumnos sin evidencia se avisan en la tarjeta de su PI", async () => {
    montarP4(constancia410, indicadores410Ambar);
    const region = await comoVa();
    expect(within(tarjetaDe(region, "5.3")).getByText("2 alumnos sin evidencia en este PI no han sido considerados en este porcentaje.")).toBeInTheDocument();
    for (const pi of ["5.1", "5.2"]) expect(tarjetaDe(region, pi)).not.toHaveTextContent("sin evidencia");
    // TRATO_SIN_EVIDENCIA sigue pendiente, así que ningún texto dice que esos alumnos «no cuentan».
    for (const t of tarjetasDe(region)) expect(t.textContent).not.toMatch(/no cuentan/);
  });

  it("La coordinación lee el aviso sin una orden dirigida al profesor", async () => {
    montarP4(constancia410, indicadores410ConError, { rol: "COORDINADOR" });
    const region = await comoVa();
    expect(avisos(region)).toHaveLength(1);
    expect(avisos(region)[0]).toHaveTextContent("Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos».");
    expect(avisos(region)[0].textContent).not.toMatch(/corrija|Para sumarlo/i);
  });
});
