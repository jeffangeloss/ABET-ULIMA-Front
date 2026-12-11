// Spec 011, enmienda del 2026-12-09. P8 replica «Resumen Curso» del tablero de Power BI: US-180, US-181, US-184, US-185 y US-188.
// Cada título es el del escenario de las historias.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import {
  fila,
  PROFESOR_DOS,
  PROFESOR_TRES,
  PROFESOR_UNO,
  PROFESOR_VARIAS,
  tableroConPromedioJusto,
  tableroConTrece,
  tableroConVarias,
  tableroQuimica,
  seccion,
  tableroAmbiental,
  tableroSinMeta,
} from "../respuestas_tablero";
import { abrir, filasDeGrafico, mosaico, mosaicos, segmentador, tablaDeSecciones, visual } from "./ayuda_pantallas";

const LIENZO = /Tablero de Resumen Curso/;
const abrirP8 = (respuesta = tableroQuimica, props: { periodo?: string; asignaturaInicial?: string } = { periodo: "2026-1", asignaturaInicial: "5643" }) =>
  abrir(<ResumenCurso {...props} alVerR18={vi.fn()} />, respuesta, LIENZO);

describe("US-180 · P8 replica las tarjetas, la torta y la barra al 100 % de «Resumen Curso»", () => {
  it("P8 escribe las tarjetas, la torta y la barra al 100 % con las cifras del curso", async () => {
    await abrirP8();
    expect(within(visual("Promedio Nota")).getByText("3,07")).toBeInTheDocument();
    expect(within(visual("% Profesores Aprobados")).getByText("66,67 %")).toBeInTheDocument();
    const torta = visual("Secciones Aprobadas y Secciones No Aprobadas");
    expect([...torta.querySelectorAll("svg text")].map((t) => t.textContent)).toEqual(["2 (66,67 %)", "1 (33,33 %)"]);
    expect(filasDeGrafico(torta)).toEqual([
      ["Secciones Aprobadas", "2 (66,67 %)"],
      ["Secciones No Aprobadas", "1 (33,33 %)"],
    ]);
    const barra = visual("Alumnos Aprobados y Alumnos Desaprobados");
    expect(barra.querySelector("rect[data-serie='aprobados']")).toHaveAttribute("data-porcentaje", "80");
    expect(barra.querySelector("rect[data-serie='desaprobados']")).toHaveAttribute("data-porcentaje", "20");
  });

  it("P8 conserva la entrada al R-18 y la franja provisional sobre el lienzo", async () => {
    const { lienzo } = await abrirP8();
    const franja = screen.getByText(/^Cifras provisionales\./);
    // Spec 022, T355. El botón «Descargar el R-18 del curso (propuesta)» pasó a «Ver el R-18 del curso», que lleva a P12.
    const boton = screen.getByRole("button", { name: "Ver el R-18 del curso" });
    expect(lienzo).not.toContainElement(franja);
    expect(lienzo).not.toContainElement(boton);
    expect(within(lienzo).queryByText(/Cifras provisionales/)).toBeNull();
    expect(screen.getAllByText(/Cifras provisionales/)).toHaveLength(1);
  });

  it("la barra sobre el lienzo existe siempre y la franja y la entrada al R-18 aparecen adentro sin mover el lienzo", async () => {
    const usuario = userEvent.setup();
    const { lienzo } = await abrirP8(tableroAmbiental, { periodo: "2026-2" });
    const barra = document.querySelector('[data-componente="barra-del-lienzo"]') as HTMLElement;
    const contenedor = lienzo.parentElement!;
    expect(barra).not.toBeNull();
    expect(barra.nextElementSibling).toBe(contenedor);
    expect(barra.dataset.reserva).toBe("franja-y-r18");
    expect(barra.className).toMatch(/(^| )min-h-\[/);
    // Sin un curso elegido no hay botón del R-18, pero la franja sí, y la barra no cambia de lugar ni de nodo al elegirlo.
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    await usuario.click(mosaico("CURSO", "Química Ambiental"));
    expect(screen.getByRole("button", { name: /R-18/ })).toBeInTheDocument();
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toBe(barra);
    expect(barra.contains(screen.getByRole("button", { name: /R-18/ }))).toBe(true);
    expect(barra.contains(screen.getByText(/^Cifras provisionales\./))).toBe(true);
    await usuario.click(mosaico("CURSO", "Química Ambiental"));
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toBe(barra);
    expect(barra.nextElementSibling).toBe(contenedor);
  });

  it("no ofrece el R-18 con más de un periodo a la vista y no muestra la franja sin cifras provisionales", async () => {
    const primera = await abrirP8(tableroQuimica, {});
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    primera.unmount();
    const definitivo = { ...tableroQuimica, filas: tableroQuimica.filas.map((f) => ({ ...f, provisional: false })) };
    await abrirP8(definitivo);
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
    expect(screen.getByRole("button", { name: /R-18/ })).toBeInTheDocument();
  });
});

describe("US-181 · P8 nombra a los profesores en la tabla y en el gráfico de columnas", () => {
  it("La tabla de P8 ordena por profesor descendente y colorea el porcentaje con la meta", async () => {
    await abrirP8();
    const { filas, total } = tablaDeSecciones();
    expect(filas.map((celdas) => celdas.map((c) => c.textContent))).toEqual([
      ["701", PROFESOR_UNO, "3,40", "100,0 % En la meta"],
      ["703", PROFESOR_TRES, "2,60", "60,0 % Debajo de la meta"],
      ["702", PROFESOR_DOS, "3,20", "80,0 % En la meta"],
    ]);
    expect(filas.map((celdas) => celdas[3].className.match(/bg-tablero-[a-z-]+/)?.[0])).toEqual([
      "bg-tablero-en-meta",
      "bg-tablero-bajo-meta",
      "bg-tablero-en-meta",
    ]);
    expect(total.map((c) => c.textContent)).toEqual(["Total", "", "3,07", "80,0 %"]);
    expect(screen.getByRole("columnheader", { name: "PROFESOR" })).toHaveAttribute("aria-sort", "descending");
  });

  it("El gráfico de columnas ordena a los profesores por su promedio", async () => {
    await abrirP8();
    const columnas = visual("Promedio de CALIFICACIÓN por PROFESOR y PI");
    expect(within(columnas).getByText("por PROFESOR y PI")).toBeInTheDocument();
    expect(filasDeGrafico(columnas)).toEqual([
      [PROFESOR_UNO, "3,40"],
      [PROFESOR_DOS, "3,20"],
      [PROFESOR_TRES, "2,60"],
    ]);
    expect(within(columnas).getByRole("columnheader", { name: "6.1" })).toBeInTheDocument();
    expect(within(columnas).getByRole("list").textContent).toBe("6.1");
    expect(columnas.querySelectorAll("rect[data-serie='6.1']")).toHaveLength(3);
  });

  it("Una sección sin profesor y una con dos profesores se nombran como en el tablero", async () => {
    await abrirP8(tableroConVarias);
    const { filas } = tablaDeSecciones();
    const fila = (numero: string) => filas.find((celdas) => celdas[0].textContent === numero)!;
    expect(fila("705")[1].textContent).toBe("(En blanco)");
    expect(fila("706")[1].textContent).toBe(`${PROFESOR_VARIAS}, ${PROFESOR_UNO}`);
    const nombres = filasDeGrafico(visual("Promedio de CALIFICACIÓN por PROFESOR y PI")).map(([nombre]) => nombre);
    expect(nombres).toEqual(expect.arrayContaining([PROFESOR_VARIAS, PROFESOR_UNO, "(En blanco)"]));
    // La 706 suma a cada uno de sus dos profesores: Setecientos Uno con la 701 [0, 0, 3, 2] y la 706 [0, 1, 2, 2] da (17 + 16) / 10.
    const porNombre = Object.fromEntries(filasDeGrafico(visual("Promedio de CALIFICACIÓN por PROFESOR y PI")));
    expect(porNombre[PROFESOR_UNO]).toBe("3,30");
    expect(porNombre[PROFESOR_VARIAS]).toBe("3,20");
    expect(porNombre["(En blanco)"]).toBe("3,30");
  });

  it("Una sección sin meta definida va sin color", async () => {
    await abrirP8(tableroSinMeta);
    const celda = tablaDeSecciones().filas.find((celdas) => celdas[0].textContent === "707")![3];
    expect(celda.className).not.toMatch(/bg-tablero/);
    expect(celda).toHaveTextContent("80,0 %");
    expect(celda).toHaveTextContent("Sin meta definida");
    expect(celda).not.toHaveTextContent(/En la meta|Debajo de la meta/);
  });
});

describe("US-184 · Segmentadores de mosaico y de lista que se filtran entre sí", () => {
  it("Un segmentador muestra solo los valores que dejan los demás", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    expect(mosaicos("PROFESOR")).toEqual([PROFESOR_DOS, PROFESOR_UNO, PROFESOR_TRES].sort());
    await usuario.click(mosaico("SECCIÓN", "701"));
    expect(mosaicos("PROFESOR")).toEqual([PROFESOR_UNO]);
  });

  it("Ctrl con clic suma un mosaico y un clic en el único elegido vuelve a todos", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    await usuario.click(mosaico("SECCIÓN", "701"));
    await usuario.keyboard("{Control>}");
    await usuario.click(mosaico("SECCIÓN", "702"));
    await usuario.keyboard("{/Control}");
    expect(mosaico("SECCIÓN", "701")).toHaveAttribute("aria-pressed", "true");
    expect(mosaico("SECCIÓN", "702")).toHaveAttribute("aria-pressed", "true");
    expect(mosaico("SECCIÓN", "703")).toHaveAttribute("aria-pressed", "false");
    expect(tablaDeSecciones().filas).toHaveLength(2);

    await usuario.keyboard("{Control>}");
    await usuario.click(mosaico("SECCIÓN", "701"));
    await usuario.keyboard("{/Control}");
    await usuario.click(mosaico("SECCIÓN", "702"));
    for (const numero of ["701", "702", "703"]) expect(mosaico("SECCIÓN", numero)).toHaveAttribute("aria-pressed", "false");
    expect(tablaDeSecciones().filas).toHaveLength(3);
  });

  it("Un valor que falta se muestra (En blanco)", async () => {
    await abrirP8();
    expect(mosaico("Nivel", "(En blanco)")).toBeInTheDocument();
    expect(mosaico("Competencia", "(En blanco)")).toBeInTheDocument();
  });

  it("elegir una sección conserva el código del curso en los mosaicos mientras las opciones sean de varios cursos", async () => {
    const usuario = userEvent.setup();
    const dosCursos: RespuestaTablero = {
      carrera: { codigo: null, nombre: null },
      carreras: [{ codigo: "IND", nombre: "Industrial inventada" }],
      secciones: [
        seccion("2026-1", "99005674", "Curso Inventado A", "401", [PROFESOR_UNO]),
        seccion("2026-1", "99006511", "Curso Inventado B", "401", [PROFESOR_UNO]),
        seccion("2026-1", "99007000", "Curso Inventado C", "501", [PROFESOR_UNO]),
      ],
      filas: [fila(0, [0, 1, 2, 2]), fila(1, [0, 1, 2, 2]), fila(2, [0, 1, 2, 2])],
    };
    await abrirP8(dosCursos, { periodo: "2026-1" });
    expect(mosaicos("SECCIÓN")).toEqual(["99005674 · 401", "99006511 · 401", "99007000 · 501"]);
    await usuario.click(mosaico("SECCIÓN", "99005674 · 401"));
    expect(mosaicos("SECCIÓN")).toEqual(["99005674 · 401", "99006511 · 401", "99007000 · 501"]);
    expect(mosaico("SECCIÓN", "99005674 · 401")).toHaveAttribute("aria-pressed", "true");
    await usuario.keyboard("{Control>}");
    await usuario.click(mosaico("SECCIÓN", "99006511 · 401"));
    await usuario.keyboard("{/Control}");
    expect(mosaicos("SECCIÓN")).toEqual(["99005674 · 401", "99006511 · 401", "99007000 · 501"]);
  });

  it("el curso se elige en una lista con un botón por fila y la sección se rotula con su número", async () => {
    await abrirP8();
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "true");
    expect(mosaicos("SECCIÓN")).toEqual(["701", "702", "703"]);
  });
});

describe("US-185 · Segmentador jerárquico de año y ciclo", () => {
  it("P8 nace con el periodo de la cabecera elegido", async () => {
    await abrirP8(tableroQuimica, { periodo: "2026-1" });
    const grupo = within(segmentador("AÑO, CICLO"));
    expect(grupo.getByRole("checkbox", { name: "2026" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025" })).toHaveAttribute("aria-checked", "false");
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "false");
  });

  it("un periodo de la cabecera sin filas queda elegido y deja los visuales sin datos", async () => {
    await abrirP8(tableroQuimica, { periodo: "2027-1" });
    expect(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2027-1" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByText("No hay datos para lo elegido.").length).toBeGreaterThan(0);
  });
});

describe("US-188 · Las cifras del tablero suman conteos con los redondeos de PostgreSQL", () => {
  it("El promedio se redondea a dos decimales con la mitad hacia arriba", async () => {
    await abrirP8(tableroConPromedioJusto);
    const fila = tablaDeSecciones().filas.find((celdas) => celdas[0].textContent === "708")!;
    expect(fila[2].textContent).toBe("1,01");
  });

  it("El porcentaje sale de sumar logrados y calificados", async () => {
    await abrirP8(tableroConTrece);
    const { filas, total } = tablaDeSecciones();
    expect(total[3].textContent).toBe("80,6 %");
    expect(filas.find((celdas) => celdas[0].textContent === "705")![3]).toHaveTextContent("81,3 %");
  });
});

describe("P8, estado y datos", () => {
  it("empieza con el curso de P7 elegido y no guarda nada en el navegador", async () => {
    const usuario = userEvent.setup();
    await abrirP8(tableroConVarias, { periodo: "2026-1", asignaturaInicial: "5643" });
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    await waitFor(() => expect(tablaDeSecciones().filas).toHaveLength(1));
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("pide la ruta 28 una sola vez y ningún segmentador pide otra respuesta", async () => {
    const usuario = userEvent.setup();
    const { api } = await abrirP8();
    await usuario.click(mosaico("SECCIÓN", "702"));
    await usuario.click(mosaico("PROFESOR", PROFESOR_DOS));
    expect(api.llamadas.map((l) => l.clave)).toEqual(["GET /api/tablero"]);
  });
});
