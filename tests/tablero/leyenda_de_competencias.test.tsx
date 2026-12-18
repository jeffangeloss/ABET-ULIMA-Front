// Enmienda del 2026-12-10 de la spec 011, P8. Debajo del lienzo, que sigue idéntico al .pbix, una leyenda de definiciones
// dice a qué Student Outcome (SO) contribuye cada competencia que ofrece el segmentador «Competencia». Nace del pedido de Jefferson,
// «Especificar a los coordinadores tanto de los G4 y de los outcomes».
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import { leyendaDeCompetencias } from "../../src/servicios/tablero_vistas";
import { registrosDe } from "../../src/servicios/segmentadores";
import { DESCRIPCION_SO_4, DESCRIPCION_SO_5, tableroAmbiental, tableroAmbientalConSo } from "../respuestas_tablero";
import { abrir, mosaico } from "./ayuda_pantallas";

const LIENZO = /Tablero de Resumen Curso/;
const abrirP8 = (respuesta: RespuestaTablero, periodo = "2026-2") => abrir(<ResumenCurso periodo={periodo} />, respuesta, LIENZO);

/** La leyenda como pares «término» y «definiciones», o null si P8 no la escribe. */
function leyenda(): { dt: string; dd: string[] }[] | null {
  const titulo = screen.queryByRole("heading", { level: 2, name: "Competencias y Student Outcomes" });
  if (titulo === null) return null;
  const lista = titulo.parentElement!.querySelector("dl")!;
  return [...lista.querySelectorAll(":scope > div")].map((g) => ({
    dt: g.querySelector("dt")!.textContent!,
    dd: [...g.querySelectorAll("dd")].map((d) => d.textContent!),
  }));
}

describe("P8 · La leyenda de competencias y Student Outcomes", () => {
  it("escribe una definición por competencia del segmentador, con su SO y su descripción", async () => {
    await abrirP8(tableroAmbientalConSo);
    expect(leyenda()).toEqual([
      { dt: "G2 · Solución de problemas", dd: ["Sin Student Outcome asociado."] },
      { dt: "G3", dd: ["Sin Student Outcome asociado."] },
      { dt: "G4 · Trabajo colaborativo", dd: [`SO 5. ${DESCRIPCION_SO_5}`] },
      { dt: "G8 · Comportamiento ético", dd: [`SO 4. ${DESCRIPCION_SO_4}`] },
    ]);
  });

  // Cambio del 2026-12-18 (spec 026, T795 y T802): el lienzo fijo de 1920 por 1080 se retiró, así que la prueba ya no mide la caja «Competencia» de
  // 193 por 101; sigue exigiendo que la leyenda vaya fuera del lienzo, debajo de él, y que el mosaico «Competencia» exista en el riel (J-209).
  it("va fuera del lienzo y debajo de él, con el mosaico «Competencia» en el riel", async () => {
    const { lienzo } = await abrirP8(tableroAmbientalConSo);
    const titulo = screen.getByRole("heading", { level: 2, name: "Competencias y Student Outcomes" });
    expect(lienzo).not.toContainElement(titulo);
    expect(Boolean(lienzo.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(lienzo.querySelector('[data-segmentador="Competencia"]')).not.toBeNull();
    // Los tokens del lienzo no salen de él: la leyenda usa los del sistema.
    expect(titulo.parentElement!.outerHTML).not.toMatch(/tablero-/);
  });

  it("sigue a las competencias que ofrece el segmentador en ese momento", async () => {
    await abrirP8(tableroAmbientalConSo, "2024-2");
    expect(leyenda()).toEqual([{ dt: "G4 · Trabajo colaborativo", dd: [`SO 5. ${DESCRIPCION_SO_5}`] }]);
    // Elegir el mosaico no cambia lo que el segmentador ofrece, y la leyenda lo sigue.
    await userEvent.setup().click(mosaico("Competencia", "G4"));
    expect(leyenda()?.map((e) => e.dt)).toEqual(["G4 · Trabajo colaborativo"]);
  });

  it("escribe un SO por renglón cuando la competencia contribuye a varios", async () => {
    const dosSo: RespuestaTablero = {
      ...tableroAmbientalConSo,
      filas: tableroAmbientalConSo.filas.map((f) => ({
        ...f,
        competencias: f.competencias.map((c) => (c.codigo === "G4" ? { ...c, so: [5, 4] } : c)),
      })),
    };
    await abrirP8(dosSo);
    expect(leyenda()?.find((e) => e.dt.startsWith("G4"))?.dd).toEqual([`SO 4. ${DESCRIPCION_SO_4}`, `SO 5. ${DESCRIPCION_SO_5}`]);
  });

  it("escribe solo «SO 5» si la descripción del SO no llega, y solo el código si falta el nombre", async () => {
    const sinTextos: RespuestaTablero = {
      ...tableroAmbientalConSo,
      indicadores: tableroAmbientalConSo.indicadores?.map((i) => ({ ...i, so_descripcion: null })),
      filas: tableroAmbientalConSo.filas.map((f) => ({
        ...f,
        competencias: f.competencias.map(({ nombre: _nombre, ...c }) => c),
      })),
    };
    await abrirP8(sinTextos);
    expect(leyenda()).toEqual([
      { dt: "G2", dd: ["Sin Student Outcome asociado."] },
      { dt: "G3", dd: ["Sin Student Outcome asociado."] },
      { dt: "G4", dd: ["SO 5"] },
      { dt: "G8", dd: ["SO 4"] },
    ]);
    expect(document.body.textContent).not.toMatch(/undefined|NaN|\bnull\b/);
  });

  it("con un Back anterior, sin nombre ni so, no escribe la leyenda ni un título vacío", async () => {
    // Lo que no debe pasar: «Sin Student Outcome asociado.» para todas las competencias solo porque el Back no manda el dato.
    await abrirP8(tableroAmbiental);
    expect(screen.queryByRole("heading", { name: "Competencias y Student Outcomes" })).toBeNull();
    expect(document.querySelector("dl")).toBeNull();
    expect(screen.queryByText("Sin Student Outcome asociado.")).toBeNull();
  });

  it("la leyenda no incluye «(En blanco)», que no es una competencia", async () => {
    const conBlanco: RespuestaTablero = {
      ...tableroAmbientalConSo,
      filas: [...tableroAmbientalConSo.filas, { ...tableroAmbientalConSo.filas[0], pi: "5.9", competencias: [] }],
    };
    await abrirP8(conBlanco);
    expect(leyenda()?.map((e) => e.dt)).not.toContain("(En blanco)");
    expect(leyenda()).toHaveLength(4);
  });

  it("el servicio devuelve null sin nombre ni so y ordena los SO de menor a mayor", () => {
    expect(leyendaDeCompetencias(registrosDe(tableroAmbiental), ["G4"])).toBeNull();
    const dos: RespuestaTablero = {
      ...tableroAmbientalConSo,
      filas: tableroAmbientalConSo.filas.map((f) => ({ ...f, competencias: f.competencias.map((c) => (c.codigo === "G4" ? { ...c, so: [5, 3, 5] } : c)) })),
    };
    expect(leyendaDeCompetencias(registrosDe(dos), ["G4"])?.[0].so.map((s) => s.numero)).toEqual([3, 5]);
  });

  it("con dos carreras separa el nombre y la descripción del SO de cada una y dice la carrera en el rótulo", () => {
    // Con alcance CURSO la ruta 28 mezcla carreras (Química General es común a tres), cada una con su catálogo. IND llega primero
    // y la leyenda sale en orden alfabético de carrera, AMB antes que IND.
    const base = tableroAmbientalConSo.filas[0];
    const mezcla: RespuestaTablero = {
      ...tableroAmbientalConSo,
      filas: [
        { ...base, carrera: "IND", so: 6, competencias: [{ codigo: "G4", estadio: "INICIAL", nombre: "Trabajo en equipo", so: [6] }] },
        { ...base, carrera: "AMB", so: 6, competencias: [{ codigo: "G4", estadio: "REFUERZO", nombre: "Trabajo colaborativo", so: [6] }] },
      ],
    };
    // La descripción del SO viaja solo en `indicadores[]` (spec 026, 17.5), una entrada por carrera.
    const indicadores = [
      { carrera: "IND", so: 6, pi: base.pi, so_descripcion: "SO 6 de Industrial (texto inventado).", pi_descripcion: null },
      { carrera: "AMB", so: 6, pi: base.pi, so_descripcion: "SO 6 de Ambiental (texto inventado).", pi_descripcion: null },
    ];
    expect(leyendaDeCompetencias(registrosDe(mezcla), ["G4"], indicadores)).toEqual([
      { clave: "AMB|G4", codigo: "G4", rotulo: "G4 · Trabajo colaborativo (AMB)", so: [{ numero: 6, texto: "SO 6. SO 6 de Ambiental (texto inventado)." }] },
      { clave: "IND|G4", codigo: "G4", rotulo: "G4 · Trabajo en equipo (IND)", so: [{ numero: 6, texto: "SO 6. SO 6 de Industrial (texto inventado)." }] },
    ]);
    // Con una sola carrera el rótulo no lleva la carrera.
    expect(leyendaDeCompetencias(registrosDe(tableroAmbientalConSo), ["G4"])?.[0].rotulo).toBe("G4 · Trabajo colaborativo");
  });
});
