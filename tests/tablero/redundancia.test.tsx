// Spec 026, T800 (FR-314, AD-448, US-352). El tablero se entiende con solo verlo: una medida sale una vez por pantalla y solo la meta se repite.
// Dos pruebas distintas. La primera lee el modelo de cada vista, sin DOM. La segunda mira lo que dibuja cada pantalla y exige que no vuelva ninguna
// pieza de hoy: Promedio Nota, % Profesores Aprobados, Alumnos Aprobados y Desaprobados, columnas, torta, tabla con fila Total, barra al 100 %,
// área, líneas de aprobados y barras apiladas. Los esperados de las piezas por vista salen de la tabla «Qué ve cada cuenta» de pages/tableros.md.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TableroDeCompetencias } from "../../src/pantallas/CompetenciasPorNivel";
import { TableroHistorico } from "../../src/pantallas/HistoricoPorProfesor";
import { TableroDeResumen } from "../../src/pantallas/ResumenCurso";
import { armarPantalla, type PantallaDelModelo, type Pieza } from "../../src/servicios/piezas_del_tablero";
import type { VistaDelTablero } from "../../src/servicios/rotulos";
import { estadoInicial } from "../../src/servicios/segmentadores";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import {
  conIndicadores,
  fila,
  PROF,
  QUIMICA_999,
  seccion,
  tableroAmbientalConSo,
  tableroCarrera,
  tableroCarreraConUnCurso,
  tableroCursoUnProfesor,
  tableroCursoVarios,
  tableroDelProfesor,
  tableroHistoricoDelCurso,
} from "../respuestas_tablero";
import { lienzoDelTablero, piezasDelLienzo, textoVisible } from "./ayuda_pantallas";

interface Caso {
  nombre: string;
  vista: VistaDelTablero;
  pantalla: PantallaDelModelo;
  datos: RespuestaTablero;
  curso?: string;
  /** Las piezas que dibuja, en orden, por su id. */
  piezas: string[];
}

const CASOS: Caso[] = [
  { nombre: "P8 del profesor", vista: "PROFESOR", pantalla: "P8", datos: tableroDelProfesor, piezas: ["meta", "por-seccion", "por-pi"] },
  { nombre: "P8 del curso con varios profesores", vista: "CURSO", pantalla: "P8", datos: tableroCursoVarios, piezas: ["meta", "por-pi", "por-profesor-y-seccion"] },
  { nombre: "P8 del curso con un solo profesor", vista: "CURSO", pantalla: "P8", datos: tableroCursoUnProfesor, piezas: ["meta", "por-seccion"] },
  { nombre: "P8 de la carrera sin curso", vista: "CARRERA", pantalla: "P8", datos: tableroCarrera, piezas: ["meta", "por-curso", "so-y-pi"] },
  { nombre: "P8 de la carrera con un curso", vista: "CARRERA", pantalla: "P8", datos: tableroCarreraConUnCurso, curso: "999103", piezas: ["meta", "so-y-pi", "por-profesor-y-seccion"] },
  { nombre: "P9 del profesor", vista: "PROFESOR", pantalla: "P9", datos: tableroDelProfesor, piezas: ["linea"] },
  { nombre: "P9 del curso con varios profesores", vista: "CURSO", pantalla: "P9", datos: tableroHistoricoDelCurso, piezas: ["pequenos"] },
  { nombre: "P9 de la carrera sin curso", vista: "CARRERA", pantalla: "P9", datos: tableroCarrera, piezas: ["pequenos"] },
  { nombre: "P10 de la carrera", vista: "CARRERA", pantalla: "P10", datos: tableroAmbientalConSo, piezas: ["competencias"] },
];

const modeloDe = (c: Caso) =>
  armarPantalla({ vista: c.vista, pantalla: c.pantalla, respuesta: c.datos, estado: estadoInicial(c.curso ? { curso: [c.curso] } : {}) });

function pantallaDe(c: Caso) {
  if (c.pantalla === "P8") return <TableroDeResumen vista={c.vista} datos={c.datos} asignaturaInicial={c.curso} />;
  if (c.pantalla === "P9") return <TableroHistorico vista={c.vista} datos={c.datos} estadoInicial={estadoInicial(c.curso ? { curso: [c.curso] } : {})} />;
  return <TableroDeCompetencias datos={c.datos} estadoInicial={estadoInicial({})} />;
}

/** Las filas de las piezas de barras, con el nombre de su pieza. */
function filasDe(piezas: readonly Pieza[]): { pieza: string; clave: string; etiqueta: string; cifra: string }[] {
  return piezas.flatMap((p) => (p.tipo === "barras" || p.tipo === "anidada" ? p.filas.map((f) => ({ pieza: p.id, clave: f.clave, etiqueta: f.etiqueta, cifra: f.cifra })) : []));
}

describe("AD-448 · El modelo de cada vista dice cada medida una sola vez", () => {
  it.each(CASOS)("$nombre dibuja las piezas de la tabla «Qué ve cada cuenta», en su orden", (c) => {
    expect(modeloDe(c).piezas.map((p) => p.id)).toEqual(c.piezas);
  });

  it.each(CASOS)("$nombre no repite ningún elemento en dos piezas ni dos filas con la misma clave", (c) => {
    const claves = filasDe(modeloDe(c).piezas).map((f) => f.clave);
    expect(new Set(claves).size).toBe(claves.length);
    const etiquetas = filasDe(modeloDe(c).piezas).map((f) => `${f.pieza}|${f.etiqueta}`);
    expect(new Set(etiquetas).size).toBe(etiquetas.length);
  });

  it.each(CASOS)("$nombre no repite el título de una pieza ni el de la pantalla", (c) => {
    const m = modeloDe(c);
    const titulos = m.piezas.map((p) => p.titulo);
    expect(new Set(titulos).size).toBe(titulos.length);
    expect(titulos).not.toContain(m.titulo);
  });

  // Las semillas de la carrera traen, por azar de sus cuentas, otra fila con la misma cifra que la tarjeta (75,3 % del PI 1.2 y 82,0 % del PI 4.1);
  // ahí la tarjeta se compara por entidad en la prueba anterior y en la del DOM. En las demás vistas ninguna fila repite la cifra de la tarjeta.
  it.each(CASOS.filter((c) => c.pantalla === "P8" && c.vista !== "CARRERA"))("$nombre dice la cifra de la tarjeta una sola vez, sin repetirla en ninguna otra pieza", (c) => {
    const m = modeloDe(c);
    const tarjeta = m.piezas[0];
    if (tarjeta.tipo !== "meta") throw new Error("la primera pieza de P8 es la tarjeta de la meta");
    const otras = JSON.stringify(m.piezas.slice(1));
    expect(otras).not.toContain(`"${tarjeta.cifra}"`);
    expect(JSON.stringify(tarjeta).split(`"${tarjeta.cifra}"`).length - 1).toBe(1);
  });

  it.each(CASOS)("$nombre repite solo la meta: todas las piezas con meta traen la misma", (c) => {
    const metas = modeloDe(c).piezas.map((p) => ("metaDecimas" in p ? p.metaDecimas : undefined)).filter((m) => m !== undefined);
    expect(metas.length).toBeGreaterThan(0);
    expect(new Set(metas).size).toBe(1);
    expect(metas[0]).toBe(800);
  });

  it.each(CASOS)("$nombre lleva la leyenda del estado en el modelo y ninguna pieza la trae", (c) => {
    const m = modeloDe(c);
    expect(m.leyenda).not.toBeNull();
    expect(JSON.stringify(m.piezas)).not.toMatch(/80 % o más/);
  });
});

describe("T799 · Ninguna pieza de hoy vuelve en ninguna vista", () => {
  const PERMITIDOS = ["meta", "por-seccion", "por-pi", "por-curso", "competencias", "por-profesor-y-seccion", "so-y-pi", "linea", "pequenos"];

  it.each(CASOS)("$nombre dibuja solo las piezas permitidas, sin tabla visible, sin columnas, sin torta, sin barra al 100 %, sin área", (c) => {
    render(pantallaDe(c));
    const figuras = piezasDelLienzo();
    expect(figuras.map((f) => f.getAttribute("data-visual"))).toEqual(c.piezas);
    for (const f of figuras) expect(PERMITIDOS).toContain(f.getAttribute("data-visual"));
    const lienzo = lienzoDelTablero();
    // La única tabla del lienzo es la del lector de pantalla de cada pieza, escondida.
    for (const tabla of lienzo.querySelectorAll("table")) expect(tabla.closest(".sr-only"), "tabla visible").not.toBeNull();
    expect(lienzo.querySelector("tfoot")).toBeNull();
    expect(lienzo.querySelector("polygon")).toBeNull();
    expect(lienzo.querySelector("rect[data-serie]")).toBeNull();
    expect(lienzo.querySelector("path[d*='A']")).toBeNull();
  });

  it.each(CASOS)("$nombre no escribe ningún texto de las piezas retiradas ni un nombre de docente donde no toca", (c) => {
    render(pantallaDe(c));
    const texto = document.body.textContent ?? "";
    for (const retirado of [
      "Promedio Nota",
      "% Profesores Aprobados",
      "Alumnos Aprobados",
      "Alumnos Desaprobados",
      "Secciones Aprobadas",
      "Secciones No Aprobadas",
      "Promedio de CALIFICACIÓN",
      "% Alumnos 3-4",
      "Total",
    ]) {
      expect(texto, retirado).not.toContain(retirado);
    }
    if (c.vista === "PROFESOR") expect(texto).not.toMatch(/Profesor Inventado/);
  });

  it.each(CASOS)("$nombre dice cada cifra de la pantalla en el lienzo una sola vez por pieza (la cifra visible no sale dos veces en una pieza)", (c) => {
    render(pantallaDe(c));
    for (const pieza of piezasDelLienzo()) {
      const visible = textoVisible(pieza);
      // La tarjeta de la meta dice su porcentaje una sola vez: «78,6 %» no aparece dos veces fuera de la tabla del lector de pantalla.
      if (pieza.getAttribute("data-visual") !== "meta") continue;
      const porcentajes = (visible.match(/\d+,\d %/g) ?? []).filter((p) => p !== "80,0 %");
      expect(porcentajes).toHaveLength(1);
    }
  });
});

describe("T830 · La tarjeta de la meta nombra la medida y los niveles una sola vez", () => {
  const TARJETA = "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";

  /**
   * 999101 en 2026-1, con la 701 del Uno y la 702 del Dos, cada una con tres PI de 51 calificados: 306 calificaciones. Los logrados de las seis filas
   * son 44, 44, 44, 43, 43 y 43, o sea 261, y floor((2000 · 261 + 306) / 612) = 853 décimas.
   */
  const curso261de306: RespuestaTablero = conIndicadores({
    carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
    carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
    secciones: [seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]), seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos])],
    filas: [
      ...["4.1", "4.2", "4.3"].map((pi, i) => fila(0, [0, 51 - [44, 44, 44][i], [44, 44, 44][i], 0], { carrera: "IND", so: 4, pi })),
      ...["4.1", "4.2", "4.3"].map((pi, i) => fila(1, [0, 51 - [43, 43, 43][i], [43, 43, 43][i], 0], { carrera: "IND", so: 4, pi })),
    ],
  });

  it("La tarjeta nombra la medida y los niveles una sola vez", () => {
    render(<TableroDeResumen vista="CURSO" datos={curso261de306} />);
    const tarjetas = screen.getAllByRole("figure", { name: TARJETA });
    expect(tarjetas).toHaveLength(1);
    expect(textoVisible(tarjetas[0])).toContain("85,3 %");
    expect(textoVisible(tarjetas[0])).toContain("261 de 306 calificaciones, cada alumno cuenta una vez por indicador");
    // Lo que se ve dice la frase de los niveles una sola vez en todo el lienzo (la tabla del lector de pantalla repite el título de la tarjeta como su
    // título, y solo ahí).
    const lienzo = lienzoDelTablero();
    expect(textoVisible(lienzo).match(/con nivel 3 \(Satisfactorio\) o 4 \(Sobresaliente\)/gi) ?? []).toHaveLength(1);
    expect(tarjetas[0].querySelectorAll("caption")).toHaveLength(1);
    expect(piezasDelLienzo().length).toBeGreaterThan(1);
    // Ninguna otra pieza la repite, ni con «Alumnos» ni con «Calificaciones», y ninguna dice «Satisfactorio» ni «Sobresaliente».
    for (const pieza of piezasDelLienzo().filter((p) => p !== tarjetas[0])) {
      expect(pieza.textContent ?? "").not.toMatch(/Satisfactorio|Sobresaliente|con nivel 3 \(/i);
    }
    expect(textoVisible(lienzoDelTablero().querySelector('[data-componente="linea-de-contexto"]')!)).not.toMatch(/Satisfactorio|Sobresaliente/);
  });
});
