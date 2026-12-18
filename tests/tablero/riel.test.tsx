// Spec 026, T798 (US-345 y US-356, AD-446, AD-449, AD-451, J-209). El riel de mosaicos: plegado bajo 768 px detrás de «Filtros (N)», la leyenda
// del estado una sola vez, la leyenda de competencias solo en la carrera con el mosaico «Competencia», el vacío una sola vez en el lienzo y el globo
// de la descripción del PI en su mosaico. Los esperados salen de la spec y de las semillas, no de lo que dibuja la pantalla.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { TableroDeCompetencias } from "../../src/pantallas/CompetenciasPorNivel";
import { TableroHistorico } from "../../src/pantallas/HistoricoPorProfesor";
import { TableroDeResumen } from "../../src/pantallas/ResumenCurso";
import { estadoInicial } from "../../src/servicios/segmentadores";
import { tableroAmbientalConSo, tableroCarrera, tableroCursoVarios, tableroDelProfesor, tableroVacio } from "../respuestas_tablero";
import { lienzoDelTablero, mosaicosDelRiel, piezasDelLienzo, segmentador, textoVisible } from "./ayuda_pantallas";

/** jsdom deja el ancho de todo elemento en 0: así el tablero cree que su contenedor mide `ancho`. */
function simularAncho(ancho: number) {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => ancho });
}
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
});

describe("El riel se pliega bajo 768 px detrás de «Filtros (N)» (US-356)", () => {
  it("a 375 px no dibuja ningún mosaico hasta abrirlo, y el botón cuenta los mosaicos con algo elegido", async () => {
    simularAncho(375);
    const usuario = userEvent.setup();
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    const boton = screen.getByRole("button", { name: "Filtros (0)" });
    expect(boton).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector("[data-segmentador]")).toBeNull();
    expect(piezasDelLienzo()).toHaveLength(3);
    await usuario.click(boton);
    expect(boton).toHaveAttribute("aria-expanded", "true");
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "PROFESOR", "SECCIÓN"]);
    expect(boton.getAttribute("aria-controls")).toBe(document.querySelector('[data-componente="riel"]')!.id);
    await usuario.click(boton);
    expect(document.querySelector("[data-segmentador]")).toBeNull();
  });

  it("con el periodo y el curso elegidos dice «Filtros (2)», y lo elegido sigue filtrando con el riel cerrado", () => {
    simularAncho(375);
    render(<TableroDeResumen vista="CARRERA" datos={tableroCarrera} periodo="2026-1" asignaturaInicial="999103" />);
    expect(screen.getByRole("button", { name: "Filtros (2)" })).toBeInTheDocument();
    expect(document.querySelector("[data-segmentador]")).toBeNull();
    // Con el riel cerrado la tarjeta ya es la del curso elegido: 1230 de 1500.
    expect(textoVisible(piezasDelLienzo()[0])).toContain("1230 de 1500 calificaciones");
  });

  it("a 1366 px no hay botón: el riel va a la vista con todos sus mosaicos (lo que no debe pasar)", () => {
    simularAncho(1366);
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    expect(screen.queryByRole("button", { name: /^Filtros/ })).toBeNull();
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "PROFESOR", "SECCIÓN"]);
  });

  it("el botón de filtros mide al menos 44 px de alto para el dedo", () => {
    simularAncho(375);
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    expect(screen.getByRole("button", { name: "Filtros (0)" }).className).toMatch(/min-h-11/);
  });
});

describe("La leyenda del estado se escribe una sola vez por pantalla (AD-448)", () => {
  it.each([
    ["P8 del profesor", () => <TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} />],
    ["P8 de la carrera", () => <TableroDeResumen vista="CARRERA" datos={tableroCarrera} />],
    ["P9 del curso", () => <TableroHistorico vista="CURSO" datos={tableroCursoVarios} estadoInicial={estadoInicial({})} />],
    ["P10 de la carrera", () => <TableroDeCompetencias datos={tableroAmbientalConSo} estadoInicial={estadoInicial({})} />],
  ])("%s", (_nombre, pantalla) => {
    render(pantalla());
    const visible = textoVisible(lienzoDelTablero());
    expect(visible.match(/En la meta, 80 % o más/g) ?? []).toHaveLength(1);
    expect(lienzoDelTablero().querySelectorAll("[data-leyenda-del-estado]")).toHaveLength(1);
    // Ninguna pieza repite la leyenda: la pieza dice su estado con el rótulo corto de cada fila, sin «80 % o más».
    for (const pieza of piezasDelLienzo()) expect(textoVisible(pieza)).not.toMatch(/80 % o más/);
  });
});

describe("T830 · La leyenda del estado va bajo la línea de contexto", () => {
  it("La leyenda va una sola vez bajo la línea de contexto", () => {
    // profesor.701 con la 999101/701 publicada en 2026-1 abre el resumen.
    render(<TableroDeResumen vista="PROFESOR" datos={tableroDelProfesor} periodo="2026-1" />);
    const lienzo = lienzoDelTablero();
    const leyendas = lienzo.querySelectorAll("[data-leyenda-del-estado]");
    expect(leyendas).toHaveLength(1);
    const leyenda = leyendas[0];
    const linea = lienzo.querySelector('[data-componente="linea-de-contexto"]');
    expect(linea).not.toBeNull();
    // Bajo la línea de contexto: es su hermana de abajo, y va antes del riel y de la primera pieza.
    expect(linea!.nextElementSibling).toBe(leyenda);
    expect(linea!.parentElement).toBe(leyenda.parentElement);
    const despues = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(despues(leyenda, lienzo.querySelector('[data-componente="riel"]')!)).toBe(true);
    expect(despues(leyenda, piezasDelLienzo()[0])).toBe(true);
    // Los dos textos de la leyenda, cada uno con su marca dibujada y distinta («✓» y «✕»), y el color no va solo.
    const items = [...leyenda.querySelectorAll("li")];
    expect(items.map((li) => li.textContent)).toEqual(["En la meta, 80 % o más", "Debajo de la meta"]);
    const trazos = items.map((li) => li.querySelectorAll('svg[aria-hidden="true"] path'));
    expect(trazos.map((t) => t.length)).toEqual([1, 1]);
    expect(trazos[0][0].getAttribute("d")).not.toBe(trazos[1][0].getAttribute("d"));
    // Ninguna pieza repite esa leyenda: ni la lista, ni la frase «80 % o más».
    for (const pieza of piezasDelLienzo()) {
      expect(pieza.querySelector("[data-leyenda-del-estado]")).toBeNull();
      expect(textoVisible(pieza)).not.toMatch(/80 % o más/);
    }
    // Las piezas dicen el estado de cada fila con su rótulo corto, y eso no es la leyenda.
    expect(textoVisible(lienzo).match(/Debajo de la meta/g)!.length).toBeGreaterThan(1);
  });
});

describe("La leyenda «Competencias y Student Outcomes» solo va en la carrera con el mosaico «Competencia» (J-209)", () => {
  const titulo = () => screen.queryByRole("heading", { level: 2, name: "Competencias y Student Outcomes" });

  it("P8 de la carrera la dibuja debajo del lienzo", () => {
    render(<TableroDeResumen vista="CARRERA" datos={tableroAmbientalConSo} />);
    expect(titulo()).not.toBeNull();
    expect(lienzoDelTablero()).not.toContainElement(titulo());
  });

  it("P10 de la carrera la dibuja", () => {
    render(<TableroDeCompetencias datos={tableroAmbientalConSo} estadoInicial={estadoInicial({})} />);
    expect(titulo()).not.toBeNull();
  });

  it.each([
    ["P8 del profesor", () => <TableroDeResumen vista="PROFESOR" datos={tableroAmbientalConSo} />],
    ["P8 del curso", () => <TableroDeResumen vista="CURSO" datos={tableroAmbientalConSo} />],
    ["P9 de la carrera", () => <TableroHistorico vista="CARRERA" datos={tableroAmbientalConSo} estadoInicial={estadoInicial({})} />],
    ["P9 del curso", () => <TableroHistorico vista="CURSO" datos={tableroAmbientalConSo} estadoInicial={estadoInicial({})} />],
  ])("%s no la dibuja, aunque la respuesta traiga competencias", (_nombre, pantalla) => {
    render(pantalla());
    expect(titulo()).toBeNull();
    expect(document.querySelector("dl")).toBeNull();
    expect(document.querySelector('[data-segmentador="Competencia"]')).toBeNull();
  });
});

describe("El vacío se escribe una sola vez dentro del lienzo y sin riel (AD-446)", () => {
  it("una respuesta sin filas dice R26-025, sin lienzo, sin riel y sin ninguna pieza vacía", () => {
    render(<TableroDeResumen vista="CARRERA" datos={tableroVacio} />);
    expect(screen.getAllByText("Todavía no hay resultados publicados en su alcance.")).toHaveLength(1);
    expect(document.querySelector('[data-componente="lienzo"]')).toBeNull();
    expect(document.querySelector("[data-segmentador]")).toBeNull();
    expect(document.querySelector("figure")).toBeNull();
  });

  it("el profesor sin filas dice el mismo texto de sus secciones, y no el de la coordinación", () => {
    render(<TableroDeResumen vista="PROFESOR" datos={tableroVacio} />);
    expect(screen.getAllByText("Todavía no hay resultados publicados de sus secciones.")).toHaveLength(1);
    expect(screen.queryByText("Todavía no hay resultados publicados en su alcance.")).toBeNull();
  });

  it("con filas pero sin coincidencias dice R26-026 una vez dentro del lienzo y deja el riel para cambiar lo elegido", () => {
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} periodo="2030-1" />);
    expect(lienzoDelTablero()).toHaveTextContent("No hay datos para lo elegido.");
    expect(screen.getAllByText("No hay datos para lo elegido.")).toHaveLength(1);
    expect(piezasDelLienzo()).toHaveLength(0);
    expect(within(lienzoDelTablero()).getByRole("group", { name: "Tablero de Resumen Curso" })).toBeInTheDocument();
    expect(segmentador("AÑO, CICLO")).toBeInTheDocument();
  });
});

describe("El mosaico del PI lleva su descripción en un globo propio (AD-451)", () => {
  it("el puntero sobre el mosaico del PI abre el globo con la descripción oficial, y un clic sigue eligiéndolo", async () => {
    const usuario = userEvent.setup();
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    const mosaicoPi = within(segmentador("PI")).getByRole("button", { name: "4.1" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    await usuario.hover(mosaicoPi);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Descripción inventada del PI 4.1.");
    // El globo lleva solo la descripción: ninguna cifra vive en él.
    expect(screen.getByRole("tooltip").textContent).not.toMatch(/\d+,\d %/);
    await usuario.click(mosaicoPi);
    expect(mosaicoPi).toHaveAttribute("aria-pressed", "true");
    // Tras el clic el foco queda en el mosaico y el globo sigue abierto por el foco (WCAG 1.4.13); Escape lo cierra sin quitar el foco.
    await usuario.unhover(mosaicoPi);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await usuario.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(document.activeElement).toBe(mosaicoPi);
  });

  it("el foco del teclado abre el globo y Escape lo cierra sin quitar el foco", async () => {
    const usuario = userEvent.setup();
    render(<TableroDeResumen vista="CURSO" datos={tableroCursoVarios} />);
    const mosaicoPi = within(segmentador("PI")).getByRole("button", { name: "4.2" });
    mosaicoPi.focus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Descripción inventada del PI 4.2.");
    await usuario.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(document.activeElement).toBe(mosaicoPi);
  });

  it("los demás mosaicos no llevan globo, y un PI sin descripción tampoco (lo que no debe pasar)", async () => {
    const usuario = userEvent.setup();
    const sinDescripcion = { ...tableroCursoVarios, indicadores: tableroCursoVarios.indicadores!.map((i) => ({ ...i, pi_descripcion: null })) };
    render(<TableroDeResumen vista="CURSO" datos={sinDescripcion} />);
    await usuario.hover(within(segmentador("PI")).getByRole("button", { name: "4.1" }));
    expect(screen.queryByRole("tooltip")).toBeNull();
    await usuario.hover(within(segmentador("SECCIÓN")).getByRole("button", { name: "301" }));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});

describe("los rótulos largos del riel se parten en hasta dos líneas y no se cortan", () => {
  it("el mosaico de PROFESOR y la casilla de CURSO llevan «line-clamp-2», no «truncate», y su nombre accesible es el rótulo entero", () => {
    simularAncho(1366);
    render(<TableroDeResumen vista="CARRERA" datos={tableroCarrera} asignaturaInicial="999103" />);
    const profesores = segmentador("PROFESOR");
    const mosaico = within(profesores).getAllByRole("button")[0];
    expect(mosaico.className).toMatch(/\bline-clamp-2\b/);
    expect(mosaico.className).not.toMatch(/\btruncate\b/);
    // El nombre accesible es el texto completo: el recorte es solo visual.
    expect(within(profesores).getByRole("button", { name: mosaico.textContent! })).toBe(mosaico);
    const casilla = within(segmentador("CURSO")).getAllByRole("button")[0];
    const texto = casilla.querySelector("span")!;
    expect(texto.className).toMatch(/\bline-clamp-2\b/);
    expect(texto.className).not.toMatch(/\btruncate\b/);
    expect(within(segmentador("CURSO")).getByRole("button", { name: texto.textContent! })).toBe(casilla);
  });
});
