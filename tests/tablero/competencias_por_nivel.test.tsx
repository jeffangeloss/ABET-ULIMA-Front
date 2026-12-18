// Spec 011 (US-183 y la franja provisional) y spec 026 (T797, T798 y T802). P10 con la API simulada: la sola pieza de barras de la carrera, sus
// mosaicos, lo que dicen el profesor y la coordinación del curso (R26-028) y la barra sobre el lienzo. Cambio del 2026-12-18 (T802): se retiraron las
// pruebas de la tabla con fila Total, de las barras de secciones y de alumnos aprobados por periodo y del color por tramos de la tabla, que
// salieron con esas piezas (T799).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CompetenciasPorNivel } from "../../src/pantallas/CompetenciasPorNivel";
import { FRASE_COMPETENCIAS_DE_LA_CARRERA, ROTULO_COMPETENCIAS_EN_EL_PLAN } from "../../src/servicios/rotulos";
import { DESCRIPCION_SO_5, tableroAmbiental, tableroAmbientalConSo } from "../respuestas_tablero";
import { abrir, lienzoDelTablero, lineaDeContexto, mosaico, mosaicos, mosaicosDelRiel, piezasDelLienzo, segmentador, tablaDeLaPieza, textoVisible } from "./ayuda_pantallas";
import { simularApi } from "../ayudas";

const LIENZO = /Tablero de Resumen Competencias - Nivel/;
const abrirP10 = (respuesta = tableroAmbientalConSo) => abrir(<CompetenciasPorNivel />, respuesta, LIENZO);

describe("US-346 · P10 de la carrera, una sola pieza de barras", () => {
  it("empieza con todos los mosaicos sin elegir, sin la franja del curso, el botón del R-18 ni lista de curso", async () => {
    await abrirP10();
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "Nivel del curso en el plan", "Competencia"]);
    expect(mosaicos("Nivel del curso en el plan")).toEqual(["Inicial", "Logrado", "Refuerzo"]);
    expect(mosaicos("Competencia")).toEqual(["G2", "G3", "G4", "G8"]);
    for (const grupo of ["Nivel del curso en el plan", "Competencia"]) {
      for (const nombre of mosaicos(grupo)) expect(mosaico(grupo, nombre as string)).toHaveAttribute("aria-pressed", "false");
    }
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    expect(document.querySelector('[data-segmentador="CURSO"]')).toBeNull();
    expect(piezasDelLienzo()).toHaveLength(1);
  });

  it("dibuja una fila por cada combinación de nivel y competencia y dice «Ningún curso de ese nivel midió esta competencia» donde no hay datos", async () => {
    await abrirP10();
    // 3 niveles por 4 competencias son 12 combinaciones, y 4 tienen datos: Inicial G8, Refuerzo G4, Logrado G2 e Inicial G3.
    // El texto se parte en renglones dentro del SVG, así que se cuentan los textos que lo empiezan.
    const sinDatos = [...piezasDelLienzo()[0].querySelectorAll("svg text")].filter((t) => /^Ningún curso de/.test(t.textContent ?? ""));
    expect(sinDatos).toHaveLength(8);
    expect(sinDatos.every((t) => (t.textContent ?? "").replace(/\s+/g, " ") === "Ningún curso de ese nivel midió esta competencia" || /^Ningún curso de\s*ese nivel\s*midió\s*esta competencia$/.test(t.textContent ?? ""))).toBe(true);
    expect(tablaDeLaPieza(piezasDelLienzo()[0]).filas).toHaveLength(12);
  });

  it("elegir una competencia deja su fila, con el título de una sola fila, y el contexto cuenta lo elegido", async () => {
    const usuario = userEvent.setup();
    await abrirP10();
    await usuario.click(mosaico("Competencia", "G4"));
    // G4 es Refuerzo: 33 de 45 calificaciones (73,3 %), en 4 secciones y 3 profesores de Ambiental.
    expect(lineaDeContexto()).toBe("Ingeniería Ambiental, todos los periodos. Cubre los 3 cursos con resultados en este periodo, con 4 secciones y 3 profesores.");
    expect(tablaDeLaPieza(piezasDelLienzo()[0]).filas).toEqual([["Refuerzo, G4 Trabajo colaborativo", "73,3 %", "Debajo de la meta"]]);
    expect(textoVisible(piezasDelLienzo()[0])).toContain("Refuerzo, G4 Trabajo colaborativo está debajo de la meta");
  });

  it("elegir un periodo deja solo lo medido en él: 2024-2 trae la 450002 con 9 de 15, que es 60,0 %", async () => {
    const usuario = userEvent.setup();
    await abrirP10();
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2024-2" }));
    expect(mosaicos("Competencia")).toEqual(["G4"]);
    expect(tablaDeLaPieza(piezasDelLienzo()[0]).filas).toEqual([["Refuerzo, G4 Trabajo colaborativo", "60,0 %", "Debajo de la meta"]]);
  });

  it("la leyenda de competencias va debajo del lienzo, con el SO de G4 y la descripción de la fuente", async () => {
    const { lienzo } = await abrirP10();
    const titulo = screen.getByRole("heading", { level: 2, name: "Competencias y Student Outcomes" });
    expect(lienzo).not.toContainElement(titulo);
    expect(titulo.parentElement).toHaveTextContent(`SO 5. ${DESCRIPCION_SO_5}`);
  });

  it("sin ningún retiro de hoy: ni tabla de secciones, ni columnas, ni torta, ni 100 %, ni área (lo que no debe pasar)", async () => {
    await abrirP10();
    expect(screen.queryByRole("table", { name: "Secciones" })).toBeNull();
    expect(lienzoDelTablero().querySelector("polygon, polyline, circle[data-periodo]")).toBeNull();
    expect(document.body.textContent).not.toMatch(/% Alumnos 3-4|Promedio Nota|% Profesores Aprobados|Aprobados y/);
  });
});

describe("R26-028 · P10 del profesor y de la coordinación del curso", () => {
  it.each(["PROFESOR", "CURSO"] as const)("la vista %s lee solo la frase de la coordinación de la carrera, sin pedir la ruta 28", (vista) => {
    const { llamadas } = simularApi({});
    render(<CompetenciasPorNivel vista={vista} />);
    expect(screen.getByRole("heading", { level: 1, name: ROTULO_COMPETENCIAS_EN_EL_PLAN })).toBeInTheDocument();
    expect(screen.getByText(FRASE_COMPETENCIAS_DE_LA_CARRERA)).toBeInTheDocument();
    expect(document.querySelector('[data-componente="lienzo"]')).toBeNull();
    expect(document.querySelector("[data-segmentador]")).toBeNull();
    expect(llamadas).toHaveLength(0);
  });
});

describe("US-183 · La franja de cifras provisionales en P10", () => {
  it("P10 muestra la franja sobre el lienzo, una sola vez y fuera de todo visual, cuando una fila es provisional", async () => {
    const { lienzo } = await abrirP10(tableroAmbiental);
    const franja = screen.getByText(/^Cifras provisionales\./);
    expect(screen.getAllByText(/Cifras provisionales/)).toHaveLength(1);
    expect(lienzo).not.toContainElement(franja);
  });

  it("no la muestra si ninguna fila a la vista es provisional", async () => {
    const definitivo = { ...tableroAmbiental, filas: tableroAmbiental.filas.map((f) => ({ ...f, provisional: false })) };
    await abrirP10(definitivo);
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
  });
});
