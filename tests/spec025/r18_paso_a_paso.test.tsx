// r18_paso_a_paso.feature de la spec 025 (US-334), los escenarios @corte1 con @delegado_a_vitest. P12 dice en qué paso del R-18 va el
// curso, con su Camino de 4 pasos, y la marca «Ahora» solo para la coordinación del curso. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { BloqueoR18 } from "../../src/servicios/r18";
import { borradorClasificado, declaraEl, DESACTUALIZADA, DECLARAR, DESCARGA, LISTAS, RUTA_31, TRES_LISTAS } from "../spec022/analisis_comun";
import {
  abrirP12DelCurso,
  ajena,
  coordinacionCurso,
  cursoCon,
  declarada,
  direccionAmb,
  lineaDelPaso,
  listaLa,
  marcasAhora,
  marcasDe,
  pendiente,
  sinExport,
} from "./comun";

const TODOS = [listaLa("901"), listaLa("902"), listaLa("903")];
const CAUSA = "El tema se dictó con retraso.";
const ACCION = "Adelantar el tema.";
const camino = () => screen.queryByRole("group", { name: "Camino del R-18 del curso" });
const esperarLinea = async (texto: string) => {
  await waitFor(() => expect(lineaDelPaso()).toHaveTextContent(texto));
  expect(lineaDelPaso()).toHaveTextContent(new RegExp(`^${texto}$`));
};
/** La coordinación del curso que dicta la 999001/902 y ve la 901 y la 903 de otros profesores. */
const seccionesDelMundo = (...estado: [ReturnType<typeof sinExport>?, ReturnType<typeof sinExport>?, ReturnType<typeof sinExport>?]) => [
  ajena(estado[0] ?? declarada("999001/901")),
  estado[1] ?? declarada("999001/902"),
  ajena(estado[2] ?? declarada("999001/903")),
];

describe("El R-18 paso a paso en P12", () => {
  it("Con un R-17 de otro profesor pendiente el paso 1 va sin «Ahora»", async () => {
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: seccionesDelMundo(sinExport("999001/901")),
      cursos: { "999001": cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]) },
    });
    await esperarLinea("R-18 del curso 999001 · Paso 1 de 4, reunir los R-17");
    expect(marcasDe(camino()!)).toEqual(["Pendiente", "Pendiente", "Pendiente", "Pendiente"]);
    expect(marcasAhora()).toHaveLength(0);
    expect(screen.getByRole("main").textContent).not.toMatch(/\bAhora\b/);
  });

  it("Con su propia sección pendiente el paso 1 lleva «Ahora»", async () => {
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: seccionesDelMundo(undefined, sinExport("999001/902")),
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]) },
    });
    await waitFor(() => expect(marcasAhora()).toHaveLength(1));
    const paso1 = camino()!.querySelectorAll("[data-paso]")[0];
    expect(paso1).toHaveTextContent("Reunir los R-17");
    expect(paso1.querySelector("[data-marca]")).toHaveTextContent("Ahora");
    expect(marcasDe(camino()!).slice(1)).toEqual(["Pendiente", "Pendiente", "Pendiente"]);
  });

  it("Con todos los R-17 listos y el análisis vacío el paso es escribir", async () => {
    abrirP12DelCurso({ usuario: coordinacionCurso(), secciones: seccionesDelMundo(), cursos: { "999001": cursoCon(TODOS) } });
    await esperarLinea("R-18 del curso 999001 · Paso 2 de 4, escribir el análisis del curso");
    expect(marcasDe(camino()!)).toEqual(["Hecho", "Ahora", "Pendiente", "Pendiente"]);
    expect(screen.queryByText(/· Paso 1 de 4/)).toBeNull();
  });

  it("Un análisis desactualizado vuelve al paso 3 con su aviso de siempre", async () => {
    const declaracion = { declarada_en: "2026-12-10T20:30:00Z", indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA, accion: ACCION, ...LISTAS }] };
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: seccionesDelMundo(),
      cursos: { "999001": { ...TRES_LISTAS, declaracion, desactualizada: true, borrador: borradorClasificado(2, CAUSA, ACCION) } },
    });
    await esperarLinea("R-18 del curso 999001 · Paso 3 de 4, declarar el R-18");
    expect(await screen.findByText(DESACTUALIZADA)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
  });

  it("Tras declarar el R-18 el aviso deja la descarga a la vista", async () => {
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: seccionesDelMundo(),
      cursos: { "999001": { ...TRES_LISTAS, borrador: borradorClasificado(2, CAUSA, ACCION) } },
      rutas: { [`POST ${RUTA_31}`]: declaraEl("2026-12-10T21:00:00Z") },
    });
    const boton = await screen.findByRole("button", { name: DECLARAR });
    await waitFor(() => expect(boton).toBeEnabled());
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
    fireEvent.click(boton);
    const aviso = (await screen.findByText("Declaró el R-18 del curso 999001. Ya puede descargarlo.")).closest<HTMLElement>("[role='status']")!;
    expect(boton.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // La descarga va dentro del aviso y sale una sola vez.
    expect(within(aviso).getByRole("button", { name: DESCARGA })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: DESCARGA })).toHaveLength(1);
    await esperarLinea("R-18 del curso 999001 · Paso 4 de 4, descargar el R-18");
  });

  it("La coordinación de la carrera ve los pasos sin «Ahora» y sin campos", async () => {
    abrirP12DelCurso({ usuario: direccionAmb, cursos: { "999001": cursoCon(TODOS, { puede_editar: false }) } });
    await waitFor(() => expect(camino()).not.toBeNull());
    await esperarLinea("R-18 del curso 999001 · Paso 2 de 4, escribir el análisis del curso");
    expect(marcasAhora()).toHaveLength(0);
    expect(screen.getByRole("main").textContent).not.toMatch(/\bAhora\b/);
    expect(screen.queryAllByRole("textbox", { hidden: true })).toHaveLength(0);
    expect(screen.queryByRole("button", { name: DECLARAR })).toBeNull();
  });

  it.each(["REGLAS_DISTINTAS", "MAS_DE_44_SECCIONES", "CURSO_DE_VARIAS_CARRERAS"] as BloqueoR18[])(
    "Un curso con bloqueo queda en el paso 1 sin «Ahora»",
    async (bloqueo) => {
      abrirP12DelCurso({ usuario: coordinacionCurso(), secciones: seccionesDelMundo(), cursos: { "999001": cursoCon(TODOS, { bloqueo }) } });
      await esperarLinea("R-18 del curso 999001 · Paso 1 de 4, reunir los R-17");
      expect(marcasAhora()).toHaveLength(0);
      expect(marcasDe(camino()!)).toEqual(["Pendiente", "Pendiente", "Pendiente", "Pendiente"]);
    },
  );

  it("El sombrero no se repite en P12", async () => {
    abrirP12DelCurso({ usuario: coordinacionCurso(), secciones: seccionesDelMundo(), cursos: { "999001": cursoCon(TODOS) } });
    await esperarLinea("R-18 del curso 999001 · Paso 2 de 4, escribir el análisis del curso");
    expect(screen.queryByText("Coordinación del curso")).toBeNull();
    expect(screen.queryByText("Profesor")).toBeNull();
  });
});
