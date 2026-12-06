import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MisLogros } from "../../src/pantallas/MisLogros";
import type { Resultados, Usuario } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { resultadosConUnaPublicada, resultadosDelCoordinador, resultadosSinMedir, usuarioCoordinador } from "../respuestas";
import { constancia412, indicadores412Meta, resultados412Meta, resultados412SinMeta, resultadosConMeta } from "../respuestas_meta";
import { comoVa, montarP4, textosDeTarjetas } from "./comun";

// Escenarios @delegado_a_vitest de US-127 en specs/015-alumnos-para-la-meta/aceptacion/meta_en_mis_logros.feature del Back.
// Cada «it» lleva el título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila de Ejemplos.

const profesorVarias: Usuario = { correo: "docente.varias@example.invalid", rol: "PROFESOR" };
const FRASES = /Le faltó|Le faltaron|Pasó la meta|Llegó justo/;
const SIN_ROTOS = /undefined|NaN|\bnull\b/;

function abrir(resultados: Resultados, usuario: Usuario = profesorVarias) {
  simularApi({ "GET /api/resultados": json(200, resultados) });
  return render(<MisLogros usuario={usuario} alVolver={vi.fn()} />);
}

/** Las filas de un grupo de SO, con su línea vigente (el primer párrafo) y la frase de alumnos de su elemento propio. */
function filasDe(nombreSo: string) {
  return within(screen.getByRole("region", { name: nombreSo }))
    .getAllByRole("listitem")
    .map((li) => ({
      li,
      linea: li.querySelector("p")?.textContent ?? "",
      frase: li.querySelector<HTMLElement>("[data-frase-alumnos]"),
    }));
}

/** La frase de cada PI de la 412 de 450002, por PI, en el orden de la pantalla. */
const frasesDeLa412 = () =>
  filasDe("SO 5")
    .filter((f) => f.linea.includes("Sección 412 de 450002"))
    .map((f) => f.frase?.textContent ?? null);

describe("US-127 · La misma frase de la meta en Mis logros por SO", () => {
  it.each([
    { pi: "5.1", linea: "5.1 · Sección 412 de 450002 · 81,8 % (9 de 11) · En la meta", alumnos: "Llegó justo: la meta pedía 9 y llegaron 9." },
    { pi: "5.2", linea: "5.2 · Sección 412 de 450002 · 54,5 % (6 de 11) · Debajo de la meta", alumnos: "Le faltaron 3 alumnos: la meta pedía 9." },
    { pi: "5.3", linea: "5.3 · Sección 412 de 450002 · 90,9 % (10 de 11) · En la meta", alumnos: "Pasó la meta por 1 alumno: la meta pedía 9." },
  ])("Cada PI de la 412 lleva su frase de alumnos debajo de su línea vigente ($pi)", async ({ linea, alumnos }) => {
    abrir(resultados412Meta);
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    const fila = filasDe("SO 5").filter((f) => f.linea === linea);
    expect(fila).toHaveLength(1);
    // La línea no cambia y la frase va en un elemento propio, justo debajo de ella.
    expect(fila[0].frase).not.toBeNull();
    expect(fila[0].frase).toHaveTextContent(alumnos);
    expect(fila[0].frase?.textContent).toBe(alumnos);
    expect(fila[0].li.querySelector("p")?.nextElementSibling).toBe(fila[0].frase);
  });

  it("P4 y P6 escriben la misma frase con las mismas cifras", async () => {
    const p6 = abrir(resultados412Meta);
    await screen.findByRole("region", { name: "SO 5" });
    const deP6 = frasesDeLa412();
    p6.unmount();
    montarP4(constancia412, indicadores412Meta);
    const deP4 = textosDeTarjetas(await comoVa()).map((t) => /(Llegó justo|Le faltaron? |Pasó la meta)[^.]*\./.exec(t ?? "")?.[0] ?? null);
    expect(deP6).toEqual(["Llegó justo: la meta pedía 9 y llegaron 9.", "Le faltaron 3 alumnos: la meta pedía 9.", "Pasó la meta por 1 alumno: la meta pedía 9."]);
    expect(deP4).toEqual(deP6);
  });

  it("Un Back anterior sin las cifras de la meta deja P6 como antes", async () => {
    abrir(resultados412SinMeta);
    await screen.findByRole("region", { name: "SO 5" });
    const filas = filasDe("SO 5").filter((f) => f.linea.includes("Sección 412 de 450002"));
    expect(filas.map((f) => f.linea)).toEqual([
      "5.1 · Sección 412 de 450002 · 81,8 % (9 de 11) · En la meta",
      "5.2 · Sección 412 de 450002 · 54,5 % (6 de 11) · Debajo de la meta",
      "5.3 · Sección 412 de 450002 · 90,9 % (10 de 11) · En la meta",
    ]);
    for (const f of filas) {
      expect(f.frase).toBeNull();
      expect(f.li.querySelector("[data-barra=logro]")).not.toBeNull();
      expect(f.li.querySelector("[data-barra=niveles]")).not.toBeNull();
    }
    expect(document.body.textContent).not.toMatch(SIN_ROTOS);
  });

  it.each([
    { caso: "una sección SIN_CARGA", resultados: resultadosConMeta(resultadosConUnaPublicada), vigente: "Sin carga publicada" },
    { caso: "un PI sin calificaciones con 11 sin evidencia", resultados: resultadosConMeta(resultadosSinMedir), vigente: "Sin calificaciones (11 sin evidencia)" },
  ])("Lo que no se mide no lleva frase de alumnos ($caso)", async ({ resultados, vigente }) => {
    abrir(resultados);
    await screen.findByRole("region", { name: "SO 5" });
    const cuerpo = document.body;
    const li = Array.from(cuerpo.querySelectorAll("li")).filter((el) => el.textContent?.includes(vigente) && !el.querySelector("li"));
    expect(li.length).toBeGreaterThan(0);
    for (const el of li) {
      expect(el.textContent).not.toMatch(FRASES);
      expect(el.querySelector("[data-frase-alumnos]")).toBeNull();
    }
  });

  it("La coordinación ve la frase en P6 sin un orden por resultado", async () => {
    abrir(resultadosConMeta(resultadosDelCoordinador), { correo: usuarioCoordinador.correo, rol: "COORDINADOR" });
    await screen.findByRole("region", { name: "SO 5" });
    for (const so of ["SO 2", "SO 5"]) for (const f of filasDe(so)) expect(f.frase, f.linea).not.toBeNull();
    // Las secciones van por código y número, aunque la 411 traiga el mejor logro.
    const secciones = within(screen.getByRole("region", { name: "Secciones" }))
      .getAllByRole("listitem")
      .map((li) => li.querySelector("p")?.textContent);
    expect(secciones).toEqual([
      "Sección 410 de 450002",
      "Sección 411 de 450002",
      "Sección 412 de 450002",
      "Sección 410 de 450010",
      "Sección 412 de 450010",
    ]);
  });
});

