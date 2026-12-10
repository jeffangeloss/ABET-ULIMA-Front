// Spec 020, US-221. Escenarios @delegado_a_vitest de respuesta_de_la_meta_sin_excedente.feature del Back. Cada «it» lleva el
// título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { constancia31, indicadores31 } from "../../e2e/api_simulada";
import { MisLogros } from "../../src/pantallas/MisLogros";
import type { IndicadoresCarga } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { constanciaConError } from "../respuestas";
import { indicadores410 } from "../respuestas_mejora";
import {
  cifras,
  conMeta,
  constancia412,
  indicadores410Ambar,
  indicadores410ConError,
  indicadores412Meta,
  indicadores61Calificados,
  resultados412Meta,
} from "../respuestas_meta";
import { comoVa, dibujoDe, montarP4, tarjetaDe, tarjetasDe, vaAntes } from "../spec015/comun";

const constancia410 = { ...constanciaConError, carga_id: 7 };
const SIN_FRASE = null;
const VIEJAS = /Pasó la meta|Llegó justo|la meta pedía/;

describe("US-221 · La respuesta de la meta dice si la sección llegó y cuántos alumnos le faltaron", () => {
  it.each([
    { pi: "5.1", estado: "Llegó a la meta de 80 %", cifra: "9 de 11 alumnos en nivel 3 o más (81,8 %).", alumnos: SIN_FRASE },
    { pi: "5.2", estado: "No llegó a la meta de 80 %", cifra: "6 de 11 alumnos en nivel 3 o más (54,5 %).", alumnos: "Le faltaron 3 alumnos para llegar a la meta." },
    { pi: "5.3", estado: "Llegó a la meta de 80 %", cifra: "10 de 11 alumnos en nivel 3 o más (90,9 %).", alumnos: SIN_FRASE },
  ])("Cada tarjeta de la 412 dice si llegó a la meta y, si no llegó, cuántos alumnos le faltaron ($pi)", async ({ pi, estado, cifra, alumnos }) => {
    montarP4(constancia412, indicadores412Meta);
    const tarjeta = tarjetaDe(await comoVa(), pi);
    expect(within(tarjeta).getByText(estado)).toBeInTheDocument();
    expect(within(tarjeta).getByText(cifra)).toBeInTheDocument();
    if (alumnos === null) {
      expect(tarjeta.querySelector("[data-frase]")).toBeNull();
    } else {
      expect(tarjeta.querySelector("[data-frase]")?.textContent).toBe(alumnos);
    }
    expect(tarjeta.textContent).not.toMatch(VIEJAS);
  });

  it("Con un solo alumno la frase va en singular", async () => {
    montarP4(constancia31, indicadores31);
    const tarjeta = tarjetaDe(await comoVa(), "6.1");
    expect(within(tarjeta).getByText("No llegó a la meta de 80 %")).toBeInTheDocument();
    expect(within(tarjeta).getByText("17 de 22 alumnos en nivel 3 o más (77,3 %).")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Le faltó 1 alumno para llegar a la meta.")).toBeInTheDocument();
    expect(tarjeta.textContent).not.toMatch(/Le faltaron|la meta pedía/);
  });

  it("Ninguna tarjeta dice el excedente ni la cifra que pedía la meta", async () => {
    montarP4(constancia412, indicadores412Meta);
    const region = await comoVa();
    for (const t of tarjetasDe(region)) expect(t.textContent).not.toMatch(VIEJAS);
    for (const f of region.querySelectorAll("[data-frase]")) expect(f.textContent).not.toContain(":");
  });

  it("Si todos los PI llegan a la meta, las tarjetas conservan su rejilla y la leyenda", async () => {
    const todos = conMeta(indicadores412Meta, [cifras(9, 0, 0), cifras(9, 0, 1), cifras(9, 0, 1)]);
    montarP4(constancia412, todos);
    const region = await comoVa();
    const tarjetas = tarjetasDe(region);
    expect(tarjetas).toHaveLength(3);
    for (const t of tarjetas) {
      const dibujo = dibujoDe(t);
      expect(dibujo.total).toBe(11);
      expect(dibujo.metas).toEqual([9]);
      expect(t.querySelector("[data-frase]")).toBeNull();
    }
    const leyendas = region.querySelectorAll("[data-leyenda-rejilla]");
    expect(leyendas).toHaveLength(1);
    expect(vaAntes(leyendas[0], tarjetas[0])).toBe(true);
  });

  it.each([
    { pi: "5.1", alumnos: SIN_FRASE },
    { pi: "5.2", alumnos: "Le faltaron 3 alumnos para llegar a la meta." },
    { pi: "5.3", alumnos: SIN_FRASE },
  ])("P6 dice lo mismo que la tarjeta en cada PI ($pi)", async ({ pi, alumnos }) => {
    simularApi({ "GET /api/resultados": json(200, resultados412Meta) });
    render(<MisLogros usuario={{ correo: "docente.varias@example.invalid", rol: "PROFESOR" }} alVolver={vi.fn()} />);
    const so5 = await screen.findByRole("region", { name: "SO 5" });
    const fila = within(so5)
      .getAllByRole("listitem")
      .filter((li) => li.querySelector("p")?.textContent?.startsWith(`${pi} · Sección 412 de 450002`));
    expect(fila).toHaveLength(1);
    const frase = fila[0].querySelector("[data-frase-alumnos]");
    if (alumnos === null) expect(frase).toBeNull();
    else expect(frase?.textContent).toBe(alumnos);
    expect(fila[0].textContent).not.toMatch(VIEJAS);
  });

  it("Los alumnos sin evidencia se dicen con el verbo del R-17 llenado", async () => {
    const dos = montarP4(constancia410, indicadores410Ambar);
    const plural = within(tarjetaDe(await comoVa(), "5.3")).getByText(
      "2 alumnos sin evidencia en este PI no han sido considerados en este porcentaje.",
    );
    expect(plural.textContent).not.toMatch(/no entran/);
    dos.unmount();
    const uno = { ...indicadores410Ambar, indicadores: indicadores410Ambar.indicadores.map((i) => (i.pi === "5.3" ? { ...i, sin_evidencia: 1 } : i)) };
    montarP4(constancia410, uno);
    expect(
      within(tarjetaDe(await comoVa(), "5.3")).getByText("1 alumno sin evidencia en este PI no ha sido considerado en este porcentaje."),
    ).toBeInTheDocument();
  });

  it("El aviso de los alumnos rechazados nombra el nivel", async () => {
    const doce = montarP4(constancia31, indicadores31);
    const region = await comoVa();
    const texto = "Faltan 12 alumnos en este resultado, porque sus filas se rechazaron por el nivel. Están en «Rechazos».";
    const encontrados = screen.getAllByText(texto);
    expect(encontrados).toHaveLength(1);
    expect(vaAntes(encontrados[0], tarjetasDe(region)[0])).toBe(true);
    expect(region.textContent).not.toMatch(/por la nota/);
    doce.unmount();
    montarP4(constancia410, indicadores410ConError);
    await comoVa();
    expect(screen.getAllByText("Falta 1 alumno en este resultado, porque su fila se rechazó por el nivel. Está en «Rechazos».")).toHaveLength(1);
  });

  it.each([
    { logrados: 45, frase: "Le faltaron 4 alumnos para llegar a la meta." },
    { logrados: 50, frase: SIN_FRASE },
  ])("Desde 61 calificados la tarjeta no dibuja cuadritos y la frase sigue la misma regla ($logrados)", async ({ logrados, frase }) => {
    const base = indicadores61Calificados.indicadores[0];
    const datos: IndicadoresCarga = {
      ...indicadores61Calificados,
      indicadores: [{ ...base, logrados, ...(frase === null ? cifras(49, 0, 1) : cifras(49, 4, 0)) }],
    };
    montarP4(constancia412, datos);
    const tarjeta = tarjetaDe(await comoVa(), base.pi);
    expect(dibujoDe(tarjeta).total).toBe(0);
    if (frase === null) expect(tarjeta.querySelector("[data-frase]")).toBeNull();
    else expect(tarjeta.querySelector("[data-frase]")?.textContent).toBe(frase);
  });

  it("Un Back anterior sin las cifras de la meta no dibuja rejilla ni leyenda", async () => {
    montarP4(constancia410, indicadores410);
    const region = await comoVa();
    expect(region.querySelector("[data-leyenda-rejilla]")).toBeNull();
    for (const t of tarjetasDe(region)) expect(dibujoDe(t).total).toBe(0);
  });
});
