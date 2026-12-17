// Escenarios @delegado_a_vitest de US-279 en specs/022-r18-oficial/aceptacion/p12_entrada_y_estados.feature del Back (T353). Cada
// «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. El escenario @playwright de
// la entrada con el teclado a 375, 1100 y 1920 px queda para el humo (T356). Solo datos inventados.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { abrirApp, cursoDescargable, respuestaJson, simularRutas, tableroDe999, usuarioCoordinacionDelCurso, usuarioDireccionAmb, usuarioProfesor901 } from "./comun";

const BOTON = "Ver el R-18 del curso";

/** P8 con la ruta 28 simulada. Con `asignaturaInicial` el curso nace elegido en el segmentador CURSO, como con el enlace de P7. */
async function abrirP8(props: { periodo?: string; asignaturaInicial?: string }, alVerR18 = vi.fn()) {
  const api = simularRutas({ "GET /api/tablero": respuestaJson(200, tableroDe999) });
  render(<ResumenCurso {...props} alVerR18={alVerR18} />);
  await screen.findByRole("group", { name: "Tablero de Resumen Curso" });
  return { ...api, alVerR18 };
}

const rutasDelR18 = (api: ReturnType<typeof simularRutas>) => [...api.r22(), ...api.r29()];

describe("US-279 · La entrada a P12 desde P8", () => {
  it("P8 con un curso y un periodo ofrece la entrada a P12 y no la descarga propuesta", async () => {
    const api = await abrirP8({ periodo: "2026-2", asignaturaInicial: "999001" });
    const botones = screen.getAllByRole("button", { name: /R-18/ });
    // Un solo botón del R-18, secundario y sin aviso ni descripción que lo acompañe.
    expect(botones).toHaveLength(1);
    expect(botones[0]).toHaveAccessibleName(BOTON);
    expect(botones[0].className).toContain("border-tinta");
    expect(botones[0].className).not.toContain("bg-institucional");
    expect(botones[0]).not.toHaveAttribute("aria-describedby");
    // Va en la barra que está sobre el lienzo.
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toContainElement(botones[0]);
    expect(screen.queryByText("Descargar el R-18 del curso (propuesta)")).toBeNull();
    expect(screen.queryByRole("button", { name: /Descargar/ })).toBeNull();
    expect(screen.queryByText("Este formato es una propuesta y no es la plantilla oficial del R-18 de la carrera.")).toBeNull();
    expect(document.body.textContent).not.toMatch(/propuesta/i);
    // P8 no llama a la ruta 22 ni a la 29 mientras no pulsa el botón.
    expect(rutasDelR18(api)).toEqual([]);
    expect(api.llamadas.map((l) => l.ruta)).toEqual(["/api/tablero"]);
    expect(api.alVerR18).not.toHaveBeenCalled();
  });

  it.each([
    { caso: "los cursos 999001 y 999002 y el periodo 2026-2", props: { periodo: "2026-2" } },
    { caso: "el curso 999001 y los periodos 2026-1 y 2026-2", props: { asignaturaInicial: "999001" } },
  ])("La entrada no aparece cuando lo que está a la vista no es un solo curso en un solo periodo ($caso)", async ({ props }) => {
    const api = await abrirP8(props);
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    expect(rutasDelR18(api)).toEqual([]);
    // El botón sigue sin existir aunque la persona deje el curso y el periodo en uno solo después.
    await userEvent.click(within(document.querySelector('[data-segmentador="CURSO"]') as HTMLElement).getByRole("button", { name: /varias secciones/ }));
    if (props.periodo !== undefined) expect(screen.getByRole("button", { name: BOTON })).toBeInTheDocument();
    expect(rutasDelR18(api)).toEqual([]);
  });

  it("sin la función que abre P12 P8 no ofrece la entrada, y al pulsarla la entrega con la clave del curso", async () => {
    const api = simularRutas({ "GET /api/tablero": respuestaJson(200, tableroDe999) });
    const { unmount } = render(<ResumenCurso periodo="2026-2" asignaturaInicial="999001" />);
    await screen.findByRole("group", { name: "Tablero de Resumen Curso" });
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    unmount();
    const alVerR18 = vi.fn();
    render(<ResumenCurso periodo="2026-2" asignaturaInicial="999001" alVerR18={alVerR18} />);
    await userEvent.click(await screen.findByRole("button", { name: BOTON }));
    expect(alVerR18).toHaveBeenCalledExactlyOnceWith("999001");
    expect(api.r22()).toEqual([]);
  });

  it("La entrada no aparece cuando el único periodo a la vista no es el de la cabecera (revisión de la 022, hallazgo 1)", async () => {
    // Cabecera 2026-2, curso 999001 y el segmentador «AÑO, CICLO» movido aparte a 2026-1: P12 abriría con el periodo de la cabecera y no con lo que se mira.
    const api = await abrirP8({ periodo: "2026-2", asignaturaInicial: "999001" });
    expect(screen.getByRole("button", { name: BOTON })).toBeInTheDocument();
    const anio = within(document.querySelector('[data-segmentador="AÑO, CICLO"]') as HTMLElement);
    await userEvent.click(anio.getByRole("checkbox", { name: "2026-2" }));
    await userEvent.click(anio.getByRole("checkbox", { name: "2026-1" }));
    expect(anio.getByRole("checkbox", { name: "2026-1" })).toBeChecked();
    expect(anio.getByRole("checkbox", { name: "2026-2" })).not.toBeChecked();
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    // Lo que no debe pasar: ninguna llamada a P12 ni a las rutas del R-18. Al volver al periodo de la cabecera, la entrada vuelve.
    expect(api.alVerR18).not.toHaveBeenCalled();
    expect(rutasDelR18(api)).toEqual([]);
    await userEvent.click(anio.getByRole("checkbox", { name: "2026-1" }));
    await userEvent.click(anio.getByRole("checkbox", { name: "2026-2" }));
    await userEvent.click(screen.getByRole("button", { name: BOTON }));
    expect(api.alVerR18).toHaveBeenCalledExactlyOnceWith("999001");
  });

  it("El botón abre P12 con el periodo de la cabecera y la clave del curso", async () => {
    const api = abrirApp({
      usuario: usuarioCoordinacionDelCurso,
      fragmento: "#/resumen?asignatura=999001",
      r29: respuestaJson(200, cursoDescargable),
    });
    const boton = await screen.findByRole("button", { name: BOTON });
    // Antes de pulsarlo no sale ninguna de las dos rutas.
    expect(rutasDelR18(api)).toEqual([]);
    await userEvent.click(boton);
    expect(window.location.hash).toBe("#/r18?asignatura=999001");
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await screen.findByText("3 de 3 secciones con R-17 listo.");
    expect(api.r29()).toHaveLength(1);
    expect(api.r29()[0]).toMatchObject({ periodo: "2026-2", asignatura: "999001", url: "/api/r18?periodo=2026-2&asignatura=999001" });
    // Pulsar la entrada tampoco pide la descarga: la ruta 22 sale solo con «Descargar el R-18».
    expect(api.r22()).toEqual([]);
    // P8 ya no está a la vista.
    expect(screen.queryByRole("group", { name: "Tablero de Resumen Curso" })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-291): la pantalla de llegada del profesor es P13 «Mi siguiente paso», con el fragmento #/siguiente.
  it("Un profesor que escribe la dirección de P12 llega a su pantalla de llegada", async () => {
    const api = abrirApp({ usuario: usuarioProfesor901, fragmento: "#/r18?asignatura=999001", r29: respuestaJson(200, cursoDescargable) });
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "R-18 del curso" })).toBeNull();
    // Ni siquiera con espera: la ruta 29 no sale.
    await waitFor(() => expect(window.location.hash).toBe("#/siguiente"));
    expect(api.r29()).toEqual([]);
    expect(api.r22()).toEqual([]);
  });

  it("La coordinación que escribe la dirección de P12 llega a P12", async () => {
    const api = abrirApp({ usuario: usuarioDireccionAmb, fragmento: "#/r18?asignatura=999001", r29: respuestaJson(200, cursoDescargable) });
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await screen.findByText("3 de 3 secciones con R-17 listo.");
    expect(api.r29()).toHaveLength(1);
  });

  it.each(["#/r18", "#/r18?asignatura=", "#/r18?asignatura=99900a", "#/r18?asignatura=1234567890123", "#/r18?asignatura=999001&x=1"])(
    "Una dirección de P12 sin la clave del curso bien formada lleva a la llegada y no pide la ruta 29 (%s)",
    async (fragmento) => {
      const api = abrirApp({ usuario: usuarioDireccionAmb, fragmento, r29: respuestaJson(200, cursoDescargable) });
      expect(await screen.findByRole("heading", { level: 1, name: "Avance del registro" })).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "R-18 del curso" })).toBeNull();
      expect(api.r29()).toEqual([]);
    },
  );
});
