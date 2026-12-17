// Spec 020, US-224 y US-225. Escenarios @delegado_a_vitest de nivel_en_p3_y_constancia.feature y de siglas_y_export.feature del
// Back. Cada «it» lleva el título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { constancia31, indicadores31 } from "../../e2e/api_simulada";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { SubirExport } from "../../src/pantallas/SubirExport";
import { abrirMisSecciones, json, simularApi } from "../ayudas";
import {
  resultados410,
  resultadosDeVarias,
  seccionPublicada,
  usuarioCoordinacionCarrera,
  usuarioCoordinacionCurso,
  usuarioProfesor,
} from "../respuestas";
import { constancia412, indicadores412Meta } from "../respuestas_meta";
import { comoVa, montarP4 } from "../spec015/comun";

const NOMBRE_DE_LA_COLUMNA =
  "El nombre de cada columna es ABET SO y el código del PI, con un espacio y el corchete que agrega Blackboard. No lleve guion ni palabras entre el código y el corchete.";

function abrirP3(pi: string[]) {
  render(
    <SubirExport seccion={{ ...seccionPublicada, pi }} alResultado={vi.fn()} alVolver={vi.fn()} alVerResultado={vi.fn()} />,
  );
  return within(screen.getByRole("region", { name: "Antes de subir" })).getAllByRole("listitem");
}

describe("US-224 · El valor de 1 a 4 se llama nivel en P3 y en la Constancia", () => {
  it("«Antes de subir» llama nivel al valor de 1 a 4 y conserva la línea del nombre de la columna", () => {
    const lineas = abrirP3(["5.1", "5.2", "5.3"]).map((l) => l.textContent);
    expect(lineas).toContain("La columna es de tipo puntos, con 4 puntos, y cada estudiante lleva un nivel entero de 1 a 4.");
    expect(lineas).toContain(
      "Cada estudiante lleva un nivel de 1 a 4 en cada PI. Una celda vacía puede dejar fuera la fila completa de ese estudiante. Un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo.",
    );
    expect(lineas).toContain(NOMBRE_DE_LA_COLUMNA);
    expect(lineas.join(" ")).not.toMatch(/nota entera|no tiene nota|una nota fuera/);
  });

  // Cambio del 2026-12-14 (nivel fuera de escala, decisión de Jefferson). Un nivel fuera de 1 a 4 ya no deja publicar la
  // carga, así que el consejo se comprueba en la carga 31 RECHAZADA con sus 12 filas fuera de escala. Hasta el
  // 2026-12-13 se comprobaba en la carga 31 PUBLICADA, que ahora trae rechazos NIVEL_NO_NUMERICO.
  it("El consejo de las filas con un nivel fuera de 1 a 4 dice «nivel»", async () => {
    const rechazada: typeof constancia31 = {
      ...constancia31,
      estado: "RECHAZADA",
      rechazos: constancia31.rechazos.map((r) => ({
        ...r,
        motivo: "NIVEL_FUERA_DE_ESCALA",
        mensaje: r.mensaje.replace("valor que no es un nivel de 1 a 4", "nivel fuera de la escala 1 a 4"),
      })),
    };
    montarP4(rechazada, indicadores31);
    const consejo = await screen.findByText(/^Qué corregir\. /, { selector: "p" });
    expect(consejo.textContent).toBe(
      "Qué corregir. Algunas filas traen un nivel fuera de 1 a 4. Si registró la nota sobre 20, conviértala al nivel de 1 a 4 de la rúbrica del curso.",
    );
    expect(consejo.textContent).not.toMatch(/un valor fuera/);
  });
});

describe("US-225 · PI y SO llevan su nombre completo una vez por pantalla", () => {
  it.each([
    { pi: ["5.1"], linea: "En Blackboard, una columna por Indicador de Desempeño (PI), con el nombre ABET SO5.1." },
    {
      pi: ["5.1", "5.2", "5.3"],
      linea: "En Blackboard, una columna por Indicador de Desempeño (PI), con los nombres ABET SO5.1, ABET SO5.2 y ABET SO5.3.",
    },
  ])("La primera línea de «Antes de subir» explica el PI con uno o con varios PI ($pi)", ({ pi, linea }) => {
    const lineas = abrirP3(pi);
    expect(lineas[0].textContent).toBe(linea);
    expect(lineas.map((l) => l.textContent).join(" ")).not.toMatch(/una columna por PI/);
  });

  it("P4 explica el PI en el encabezado de la tabla de niveles", async () => {
    montarP4(constancia412, indicadores412Meta);
    const region = await comoVa();
    expect(within(region).getAllByRole("columnheader")[0].textContent).toBe("Indicador de Desempeño (PI)");
    // La única lista es la del logro de cada PI, y la rejilla de cuadritos no vuelve.
    expect(within(region).getAllByRole("list")).toHaveLength(1);
    expect(within(region).getByRole("list")).toHaveAccessibleName("El logro de cada Indicador de Desempeño (PI) frente a la meta");
    expect(region.querySelector("[data-rejilla], [data-cuadrito], [data-tarjeta-pi]")).toBeNull();
  });

  it.each([
    { cuenta: "el docente410@example.invalid", usuario: usuarioProfesor, titulo: "Mis logros por Student Outcome (SO)" },
    { cuenta: "una cuenta COORDINADOR de la carrera de Ambiental", usuario: usuarioCoordinacionCarrera, titulo: "Logros por Student Outcome (SO) de la carrera" },
    { cuenta: "una cuenta COORDINADOR del curso 450002", usuario: usuarioCoordinacionCurso, titulo: "Logros por Student Outcome (SO) del curso" },
  ])("El título de P6 explica el SO para cada cuenta ($cuenta)", async ({ usuario, titulo }) => {
    simularApi({ "GET /api/resultados": json(200, resultados410) });
    render(<MisLogros usuario={usuario} alVolver={vi.fn()} />);
    expect(await screen.findByRole("heading", { level: 1, name: titulo })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: /^(Mis logros|Logros) por SO/ })).toBeNull();
  });

  it("El párrafo de entrada de P6 explica el PI", async () => {
    simularApi({ "GET /api/resultados": json(200, resultados410) });
    render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
    const parrafo = await screen.findByText(/^Periodo 2026-2\./);
    expect(parrafo.textContent).toBe(
      "Periodo 2026-2. Cada fila compara un Indicador de Desempeño (PI) de una sección con la meta de la carrera, con las cifras del R-17 de su carga.",
    );
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("El menú, el botón de P4 y las tarjetas de P2 siguen sin glosa", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/resultados": json(200, resultadosDeVarias),
    });
    render(<App />);
    await abrirMisSecciones();
    const fila = (await screen.findAllByRole("listitem"))[0];
    expect(fila).toHaveTextContent("PI del plan: 5.1, 5.2, 5.3");
    expect(fila.textContent).not.toMatch(/Indicador de Desempeño/);
    const menu = within(screen.getByRole("banner")).getByRole("button", { name: "Ver mis logros por SO" });
    expect(menu).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Ver mis logros por SO" })).toHaveLength(1);
  });
});
