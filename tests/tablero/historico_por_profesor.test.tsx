// Spec 011 (US-184, US-185 y la franja provisional) y spec 026 (T796, T798 y T802). P9 con la API simulada: el título de la línea que sigue al profesor
// elegido, el segmentador de año y ciclo, lo elegido que deja de encajar y la barra sobre el lienzo. Qué dibuja cada vista está en
// vistas_del_tablero.test.tsx. Cambio del 2026-12-18 (T802): se retiraron las pruebas del área del promedio, de las líneas de alumnos aprobados y
// desaprobados, del segmentador de texto de competencia (US-186, que el riel de P9 ya no lleva, AD-449) y de «Sin dato» en las líneas de aprobados.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HistoricoPorProfesor } from "../../src/pantallas/HistoricoPorProfesor";
import { conIndicadores, fila, PROF, PROFESOR_DOS, PROFESOR_UNO, PROFESOR_VARIAS, QUIMICA_999, seccion, tableroConVarias, tableroHistoricoDelCurso, tableroQuimica, tableroUnoYTresProfesores } from "../respuestas_tablero";
import { abrir, lienzoDelTablero, lineaDeContexto, mosaico, mosaicos, mosaicosDelRiel, piezasDelLienzo, segmentador, tablaDeLaPieza, textoVisible } from "./ayuda_pantallas";

const LIENZO = /Tablero de Histórico por Profesor/;

describe("US-343 · P9 sigue al profesor elegido", () => {
  it("con un profesor elegido la pieza pasa de los gráficos pequeños a una línea del curso con su título", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroHistoricoDelCurso, LIENZO);
    expect(piezasDelLienzo()).toHaveLength(1);
    expect(textoVisible(piezasDelLienzo()[0])).toContain("2 de 3 profesores con más de un periodo subieron entre su primer y su último periodo");
    // El Tres baja de 82 a 80: «El curso bajó 2,0 puntos entre 2024-1 y 2026-1». Con una línea, los dos periodos están en la meta.
    await usuario.click(mosaico("PROFESOR", PROF.tres));
    expect(lineaDeContexto()).toBe("Química General, todos los periodos, 2 secciones, las dos de Profesor Inventado Tres.");
    const linea = piezasDelLienzo()[0];
    expect(textoVisible(linea)).toContain("El curso bajó 2,0 puntos entre 2024-1 y 2026-1");
    expect(tablaDeLaPieza(linea).filas).toEqual([
      ["2024-1", "82,0 %", "En la meta"],
      ["2026-1", "80,0 %", "En la meta"],
    ]);
    // El Uno sube de 70 a 76 y se mantiene en 76: sube 6,0 puntos entre su primer y su último periodo.
    await usuario.click(mosaico("PROFESOR", PROF.tres));
    await usuario.click(mosaico("PROFESOR", PROF.uno));
    expect(textoVisible(piezasDelLienzo()[0])).toContain("El curso subió 6,0 puntos entre 2024-1 y 2026-1");
  });

  it("con un solo profesor en el periodo, la misma pantalla no dibuja los gráficos pequeños de los otros (AD-441)", async () => {
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroUnoYTresProfesores, LIENZO);
    // Uno baja de 74 a 70; el Dos y el Tres solo tienen 2026-1. De los tres solo uno tiene más de un periodo y no sube.
    expect(textoVisible(piezasDelLienzo()[0])).toContain("El único profesor con más de un periodo bajó entre su primer y su último periodo");
    // El Dos (80 de 100) y el Tres (90 de 100) solo tienen 2026-1 y van en filas compactas debajo del gráfico del Uno, no en cajas de la grilla.
    const filas = Array.from(document.querySelectorAll("[data-fila-compacta]")).map((f) => f.textContent);
    expect(filas).toEqual([
      `${PROF.dos} solo tiene datos en 2026-1, con 80,0 %.En la meta`,
      `${PROF.tres} solo tiene datos en 2026-1, con 90,0 %.En la meta`,
    ]);
    expect(document.body.textContent).not.toContain("Hace falta más de un periodo");
    expect(document.querySelectorAll("[data-grafico-pequeno]")).toHaveLength(1);
  });

  it("en la carrera con un curso elegido suma el mosaico de profesor y dibuja un gráfico pequeño por profesor", async () => {
    await abrir(<HistoricoPorProfesor asignaturaInicial="5643" />, tableroQuimica, LIENZO);
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "true");
    expect(mosaicosDelRiel()).toContain("PROFESOR");
    expect(lineaDeContexto()).toBe("Ingeniería Industrial, Química General, todos los periodos, con 8 secciones y 4 profesores.");
    expect(textoVisible(piezasDelLienzo()[0])).toContain("2 de 2 profesores con más de un periodo subieron entre su primer y su último periodo");
    // Ningún periodo elegido: el curso de P7 no marca el periodo de la cabecera en P9.
    const grupo = within(segmentador("AÑO, CICLO"));
    for (const periodo of ["2025-1", "2025-2", "2026-1"]) expect(grupo.getByRole("checkbox", { name: periodo })).toHaveAttribute("aria-checked", "false");
  });

  it("sin ningún gráfico viejo: ni área, ni líneas de aprobados, ni tabla de secciones (lo que no debe pasar)", async () => {
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroHistoricoDelCurso, LIENZO);
    expect(screen.queryByRole("table", { name: "Secciones" })).toBeNull();
    expect(lienzoDelTablero().querySelector("polygon")).toBeNull();
    expect(document.body.textContent).not.toMatch(/Alumnos Aprobados|Promedio de CALIFICACIÓN|Secciones Aprobadas/);
  });
});

describe("US-184 · P9, lo elegido que deja de encajar", () => {
  it("lo elegido que deja de encajar sigue visible y deja el vacío una sola vez", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroConVarias, LIENZO);
    // El estado se alcanza por la interfaz: marcar 2025-1 y 2026-1, elegir Varias (que dicta solo en 2026-1) y desmarcar 2026-1.
    const periodos = within(segmentador("AÑO, CICLO"));
    await usuario.click(periodos.getByRole("checkbox", { name: "2025-1" }));
    await usuario.click(periodos.getByRole("checkbox", { name: "2026-1" }));
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    expect(periodos.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    await usuario.click(periodos.getByRole("checkbox", { name: "2026-1" }));
    expect(periodos.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "false");
    expect(periodos.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    expect(mosaico("PROFESOR", PROFESOR_VARIAS)).toHaveAttribute("aria-pressed", "true");
    expect(mosaicos("PROFESOR")).toContain(PROFESOR_VARIAS);
    // R26-026, AD-446: el vacío sale una vez y no hay ninguna pieza que lo repita.
    expect(screen.getAllByText("No hay datos para lo elegido.")).toHaveLength(1);
    expect(piezasDelLienzo()).toHaveLength(0);
  });

  it("elegir a «Varias» deja a «AÑO, CICLO» solo con el periodo donde dicta, que es lo que dejan los demás", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroConVarias, LIENZO);
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    const grupo = within(segmentador("AÑO, CICLO"));
    expect(grupo.queryByRole("checkbox", { name: "2025-1" })).toBeNull();
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toBeInTheDocument();
  });
});

describe("US-185 · Segmentador jerárquico de año y ciclo", () => {
  it("marcar un año elige sus ciclos y desmarcar un ciclo deja el otro", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroQuimica, LIENZO);
    const grupo = within(segmentador("AÑO, CICLO"));
    await usuario.click(grupo.getByRole("checkbox", { name: "2025" }));
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025-2" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "false");
    await usuario.click(grupo.getByRole("checkbox", { name: "2025-2" }));
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025-2" })).toHaveAttribute("aria-checked", "false");
    expect(grupo.getByRole("checkbox", { name: "2025" })).toHaveAttribute("aria-checked", "mixed");
    // Con un solo periodo elegido (2025-1), R26-018 en lugar de una línea de un punto: la 701 tiene 4 de 5 (80,0 %) y la 702 2 de 5 (40,0 %), en orden alfabético.
    expect(document.body).toHaveTextContent("Ningún profesor tiene más de un periodo con estos filtros");
    expect(Array.from(document.querySelectorAll("[data-fila-compacta]")).map((f) => f.textContent)).toEqual([
      `${PROFESOR_DOS} solo tiene datos en 2025-1, con 40,0 %.Debajo de la meta`,
      `${PROFESOR_UNO} solo tiene datos en 2025-1, con 80,0 %.En la meta`,
    ]);
    expect(document.body.textContent).not.toContain("Hace falta más de un periodo");
  });

  it("el chevron cierra y abre los ciclos de un año, y todos nacen abiertos", async () => {
    const usuario = userEvent.setup();
    await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroQuimica, LIENZO);
    const grupo = within(segmentador("AÑO, CICLO"));
    const chevron = grupo.getByRole("button", { name: "Ciclos de 2025" });
    expect(chevron).toHaveAttribute("aria-expanded", "true");
    await usuario.click(chevron);
    expect(chevron).toHaveAttribute("aria-expanded", "false");
    expect(grupo.queryByRole("checkbox", { name: "2025-1" })).toBeNull();
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toBeInTheDocument();
  });
});

describe("US-182 · La franja de cifras provisionales en P9", () => {
  it("P9 muestra la franja sobre el lienzo, una sola vez y fuera de todo visual, cuando una fila es provisional", async () => {
    const { lienzo } = await abrir(<HistoricoPorProfesor vista="CURSO" />, tableroQuimica, LIENZO);
    const franja = screen.getByText(/^Cifras provisionales\./);
    expect(screen.getAllByText(/Cifras provisionales/)).toHaveLength(1);
    expect(lienzo).not.toContainElement(franja);
    expect(franja.compareDocumentPosition(lienzo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("no la muestra si ninguna fila a la vista es provisional", async () => {
    const definitivo = { ...tableroQuimica, filas: tableroQuimica.filas.map((f) => ({ ...f, provisional: false })) };
    await abrir(<HistoricoPorProfesor vista="CURSO" />, definitivo, LIENZO);
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
  });

  it("la barra sobre el lienzo existe siempre, con o sin franja, para que el lienzo no se mueva", async () => {
    const usuario = userEvent.setup();
    const parcial = { ...tableroQuimica, filas: tableroQuimica.filas.map((f, i) => ({ ...f, provisional: i === 0 })) };
    const { lienzo } = await abrir(<HistoricoPorProfesor vista="CURSO" />, parcial, LIENZO);
    const barra = document.querySelector('[data-componente="barra-del-lienzo"]');
    expect(barra).not.toBeNull();
    expect(screen.queryByText(/Cifras provisionales/)).not.toBeNull();
    // Solo la fila 0 (la 701 de 2025-1) es provisional: sin ella a la vista la franja se va y la barra sigue en el mismo lugar.
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2026-1" }));
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toBe(barra);
    expect(barra!.nextElementSibling).toBe(lienzo.parentElement);
  });
});

describe("T830 · P9, el profesor sin ninguna calificación", () => {
  it("Un profesor sin datos va en una fila compacta con «Sin datos» y sin estado", async () => {
    // Profesor Inventado Uno en 2024-1, 2025-1 y 2026-1 con 70, 76 y 76 de 100; Profesor Inventado Cuatro con una sección de 2026-1 sin ninguna calificación.
    const respuesta = conIndicadores({
      carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
      carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
      secciones: [
        seccion("2024-1", "999101", QUIMICA_999, "301", [PROF.uno]),
        seccion("2025-1", "999101", QUIMICA_999, "301", [PROF.uno]),
        seccion("2026-1", "999101", QUIMICA_999, "301", [PROF.uno]),
        seccion("2026-1", "999101", QUIMICA_999, "302", [PROF.cuatro]),
      ],
      filas: [
        fila(0, [0, 30, 70, 0], { carrera: "IND", so: 4, pi: "4.1" }),
        fila(1, [0, 24, 76, 0], { carrera: "IND", so: 4, pi: "4.1" }),
        fila(2, [0, 24, 76, 0], { carrera: "IND", so: 4, pi: "4.1" }),
        fila(3, [0, 0, 0, 0], { carrera: "IND", so: 4, pi: "4.1" }),
      ],
    });
    await abrir(<HistoricoPorProfesor vista="CURSO" />, respuesta, LIENZO);
    const grilla = document.querySelector("[data-graficos-pequenos]")!;
    const lista = document.querySelector("[data-filas-compactas]")!;
    // La grilla trae un solo gráfico, el del Uno; el Cuatro no tiene caja en la grilla y va debajo de ella, en la lista de filas compactas.
    expect(grilla.querySelectorAll("[data-grafico-pequeno]")).toHaveLength(1);
    expect(grilla).toHaveTextContent(PROF.uno);
    expect(grilla).not.toHaveTextContent(PROF.cuatro);
    expect(grilla.nextElementSibling).toBe(lista);
    const filas = [...lista.querySelectorAll("[data-fila-compacta]")];
    expect(filas.map((f) => f.textContent)).toEqual([`${PROF.cuatro} · Sin datos`]);
    // Sin estado: ni el punto de la leyenda, ni el Status badge, ni un dibujo, ni el texto de «En la meta» o «Debajo de la meta».
    const sinEstado = filas[0];
    expect(sinEstado.querySelector("[data-estado], [data-punto-de-estado], [data-punto-de-leyenda], svg")).toBeNull();
    expect(sinEstado.textContent).not.toMatch(/En la meta|Debajo de la meta/);
    expect(sinEstado.children).toHaveLength(1);
    expect(textoVisible(piezasDelLienzo()[0])).toContain("El único profesor con más de un periodo subió entre su primer y su último periodo");
  });
});
