// Spec 026, T795 a T799 y T802. Lo que cambió debajo de las pantallas: la acción «limpiar» de los segmentadores (US-353), las descripciones de PI para
// el globo del mosaico (AD-451), la leyenda de competencias que lee `indicadores` (J-209) y las piezas de línea y de gráficos pequeños con meta nula
// (AD-445). Los esperados están escritos a mano con las semillas de tests/respuestas_tablero.ts.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GraficosPequenos } from "../../src/componentes/tablero/piezas/GraficosPequenos";
import { LineaConRotulos } from "../../src/componentes/tablero/piezas/LineaConRotulos";
import type { GraficoPequeno, MarcaDeEje, PuntoDeLinea } from "../../src/componentes/tablero/piezas/tipos";
import { Visual } from "../../src/componentes/tablero/Visual";
import { descripcionesDePi } from "../../src/servicios/piezas_del_tablero";
import { estadoInicial, registrosDe, transicion } from "../../src/servicios/segmentadores";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import { leyendaDeCompetencias } from "../../src/servicios/tablero_vistas";
import { tableroAmbientalConSo, tableroCursoVarios } from "../respuestas_tablero";

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
});

describe("transicion · limpiar (US-353)", () => {
  const elegido = estadoInicial({ periodo: ["2026-1"], curso: ["999103"], profesor: ["Profesor Inventado Uno"], seccion: ["301", "302"] });

  it("vuelve a «todos» solo en los segmentadores dados y deja lo demás como estaba", () => {
    const nuevo = transicion(elegido, { tipo: "limpiar", segmentadores: ["profesor", "seccion"] });
    expect(nuevo.elegidos.profesor).toEqual([]);
    expect(nuevo.elegidos.seccion).toEqual([]);
    expect(nuevo.elegidos.periodo).toEqual(["2026-1"]);
    expect(nuevo.elegidos.curso).toEqual(["999103"]);
  });

  it("no cambia el estado que recibe y sin segmentadores no cambia nada (lo que no debe pasar)", () => {
    transicion(elegido, { tipo: "limpiar", segmentadores: ["profesor"] });
    expect(elegido.elegidos.profesor).toEqual(["Profesor Inventado Uno"]);
    expect(transicion(elegido, { tipo: "limpiar", segmentadores: [] }).elegidos).toEqual(elegido.elegidos);
  });
});

describe("descripcionesDePi (AD-451)", () => {
  it("devuelve la descripción oficial de cada PI de `indicadores`", () => {
    expect([...descripcionesDePi(tableroCursoVarios)]).toEqual([
      ["4.1", "Descripción inventada del PI 4.1."],
      ["4.2", "Descripción inventada del PI 4.2."],
    ]);
  });

  it("un PI sin descripción o con una descripción en blanco no lleva globo", () => {
    const base = tableroCursoVarios.indicadores!;
    const r: RespuestaTablero = { ...tableroCursoVarios, indicadores: [{ ...base[0], pi_descripcion: null }, { ...base[1], pi_descripcion: "   " }] };
    expect(descripcionesDePi(r).size).toBe(0);
  });

  it("un PI que dos carreras describen distinto no lleva ninguna, y si la describen igual lleva la de las dos", () => {
    const [uno] = tableroCursoVarios.indicadores!;
    const distinto: RespuestaTablero = { ...tableroCursoVarios, indicadores: [uno, { ...uno, carrera: "AMB", pi_descripcion: "Otra descripción inventada." }] };
    expect(descripcionesDePi(distinto).has("4.1")).toBe(false);
    const igual: RespuestaTablero = { ...tableroCursoVarios, indicadores: [uno, { ...uno, carrera: "AMB" }] };
    expect(descripcionesDePi(igual).get("4.1")).toBe("Descripción inventada del PI 4.1.");
  });

  it("sin `indicadores`, un Back anterior, no hay descripciones ni falla", () => {
    const { indicadores: _quitada, ...sinLista } = tableroCursoVarios;
    expect(descripcionesDePi(sinLista).size).toBe(0);
  });
});

describe("leyendaDeCompetencias con `indicadores` (J-209)", () => {
  const registros = registrosDe(tableroAmbientalConSo);

  it("la descripción del SO sale solo de `indicadores`, y sin ella queda «SO 5»", () => {
    const conLista = [{ carrera: "AMB", so: 5, pi: "5.1", so_descripcion: "Descripción de la lista, inventada.", pi_descripcion: null }];
    expect(leyendaDeCompetencias(registros, ["G4"], conLista)?.[0].so).toEqual([{ numero: 5, texto: "SO 5. Descripción de la lista, inventada." }]);
    // Spec 026, cuarto PR de AD-447: `filas[].so_descripcion` se retiró, así que la lista de la respuesta es la única fuente y sin ella queda «SO 5».
    expect(leyendaDeCompetencias(registros, ["G4"], tableroAmbientalConSo.indicadores)?.[0].so[0].texto).toMatch(/^SO 5\. Habilidad para trabajar efectivamente/);
    expect(leyendaDeCompetencias(registros, ["G4"])?.[0].so).toEqual([{ numero: 5, texto: "SO 5" }]);
  });

  it("una competencia ofrecida sin filas no entra, y «(En blanco)» no es una competencia", () => {
    expect(leyendaDeCompetencias(registros, ["G9"])).toEqual([]);
    expect(leyendaDeCompetencias(registros, ["(En blanco)"])).toEqual([]);
  });
});

describe("Línea y gráficos pequeños con meta nula (AD-445)", () => {
  const marcasDeY: MarcaDeEje[] = [
    { decimas: 500, texto: "50 %" },
    { decimas: 1000, texto: "100 %" },
  ];
  const puntos: PuntoDeLinea[] = [
    { periodo: "2025-1", decimas: 750, cifra: "75,0 %", estado: null },
    { periodo: "2026-1", decimas: 780, cifra: "78,0 %", estado: null },
  ];
  const pequeno: GraficoPequeno = { clave: "uno", nombre: "Profesor Inventado Uno", puntos };

  it("la línea sin meta dibuja los puntos y no dibuja la marca de la meta ni su rótulo", () => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 700 });
    const { container } = render(<Visual titulo="Su resultado subió">{(id) => <LineaConRotulos idTitulo={id} nombre="Por periodo" puntos={puntos} meta={null} marcasDeY={marcasDeY} />}</Visual>);
    expect(container.querySelectorAll("svg [data-punto]")).toHaveLength(2);
    expect(container.querySelector("svg line[data-marca-meta]")).toBeNull();
    expect(container.querySelector("svg")).not.toHaveTextContent("Meta");
  });

  it("con meta sí la dibuja, y por eso la prueba anterior distingue algo", () => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 700 });
    const { container } = render(
      <Visual titulo="Su resultado subió">{(id) => <LineaConRotulos idTitulo={id} nombre="Por periodo" puntos={puntos} meta={{ decimas: 800, texto: "80 %" }} marcasDeY={marcasDeY} />}</Visual>,
    );
    expect(container.querySelector("svg line[data-marca-meta]")).not.toBeNull();
    expect(container.querySelector("svg")).toHaveTextContent("Meta 80 %");
  });

  it("los gráficos pequeños sin meta no dibujan la marca en ninguno", () => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 900 });
    const { container } = render(
      <Visual titulo="Dos de dos subieron">{() => <GraficosPequenos nombre="Por periodo" periodos={["2025-1", "2026-1"]} graficos={[pequeno, { ...pequeno, clave: "dos", nombre: "Profesor Inventado Dos" }]} meta={null} marcasDeY={marcasDeY} />}</Visual>,
    );
    expect(container.querySelectorAll("[data-grafico-pequeno]")).toHaveLength(2);
    expect(container.querySelector("line[data-marca-meta]")).toBeNull();
    expect(container).not.toHaveTextContent("Meta");
  });
});
