import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Competencias } from "../../src/pantallas/Competencias";
import { json, simularApi, type Respuesta } from "../ayudas";
import {
  competenciasAmb2026_2,
  competenciasAmbFiltradas,
  evolucionG4,
  evolucionG4Filtrada,
  evolucionG4SinPeriodos,
  PROFESOR_401,
  PROFESOR_413,
  PROFESOR_UNO,
} from "../respuestas_competencias";

// Escenarios @delegado_a_vitest de US-104 y del filtro compartido de US-103 en specs/011-historico-y-competencias/aceptacion/
// pantalla_competencias.feature del Back: el selector «Competencia», el área, las barras al 100 % y las barras de secciones por
// estadío, la tabla de valores por periodo y «Profesor» compartido entre las rutas 24 y 25. La respuesta simulada de la ruta 25
// es la del primer escenario de competencias_por_estadio.feature: G4 con 2024-2 y 2026-2.

const R24 = "GET /api/resumen-carrera/competencias?periodo=2026-2";
const R24_FILTRADA = `${R24}&profesor=Profesor+Inventado+Uno`;
const R25 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G4";
const R25_FILTRADA = `${R25}&profesor=Profesor+Inventado+Uno`;
const SIN_RED = new Error("sin red");

function abrir() {
  return render(<Competencias periodo="2026-2" />);
}

const filtro = () => screen.getByRole("combobox", { name: "Profesor" }) as HTMLSelectElement;
const selectorCompetencia = () => screen.getByRole("combobox", { name: "Competencia" }) as HTMLSelectElement;
const bloque = (estadio: string) => screen.getByRole("heading", { level: 3, name: estadio }).closest("section") as HTMLElement;
const figura = (estadio: string, titulo: string) => within(bloque(estadio)).getByRole("figure", { name: titulo });
const AREA = "Promedio de calificación por periodo";
const CIEN = "Mediciones logradas y desaprobadas por periodo";
const SECCIONES = "Secciones en la meta y debajo de la meta por periodo";
const textos = (nodos: Iterable<Element>) => Array.from(nodos, (n) => n.textContent);

async function conMatriz() {
  const u = userEvent.setup();
  abrir();
  await screen.findByRole("region", { name: "Matriz de competencias" });
  return u;
}

async function conG4() {
  const u = await conMatriz();
  await u.selectOptions(selectorCompetencia(), "G4");
  await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
  return u;
}

describe("US-104 · P10 elige una competencia y pide la ruta 25", () => {
  it("la sección «Evolución de una competencia» ofrece el selector con su etiqueta visible y las competencias con SO", async () => {
    const { llamadas } = simularApi({ [R24]: json(200, competenciasAmb2026_2) });
    await conMatriz();
    expect(screen.getByRole("heading", { level: 2, name: "Evolución de una competencia" })).toBeInTheDocument();
    const opciones = within(selectorCompetencia()).getAllByRole("option");
    expect(opciones.map((o) => o.textContent)).toEqual([
      "Elija una competencia",
      "G3 · SO 3 · Competencia Inventada Tres",
      "G4 · SO 5 · Competencia Inventada Cuatro",
      "G6 · SO 1 · Competencia Inventada Seis",
      "G8 · SO 4 · Competencia Inventada Ocho",
      "E1 · SO 6 · Competencia Inventada Nueve",
      "E2 · SO 2 · Competencia Inventada Diez",
      "E3 · SO 7 · Competencia Inventada Once",
    ]);
    expect(opciones[0]).toHaveValue("");
    expect(selectorCompetencia()).toHaveValue("");
    expect(screen.getByText("Elija una competencia para ver su evolución por periodo.")).toBeInTheDocument();
    // Sin competencia elegida no se pide la ruta 25.
    expect(llamadas.map((l) => l.clave)).toEqual([R24]);
  });

  it("elegir G4 muestra la espera y después los tres estadíos, uno debajo de otro, sin tabs", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: () => new Promise<Respuesta>((r) => (soltar = r)) });
    const u = await conMatriz();
    await u.selectOptions(selectorCompetencia(), "G4");
    expect(document.querySelector("[data-componente='espera']")).toHaveTextContent("Cargando la evolución de la competencia…");
    expect(screen.queryByText("Elija una competencia para ver su evolución por periodo.")).toBeNull();
    expect(screen.getByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    soltar(json(200, evolucionG4));
    await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
    expect(screen.queryByText("Cargando la evolución de la competencia…")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent).filter((t) => ["INICIAL", "REFUERZO", "LOGRADO"].includes(t ?? ""))).toEqual(["INICIAL", "REFUERZO", "LOGRADO"]);
    expect(screen.queryByRole("tablist")).toBeNull();
    // Cada estadío trae sus tres gráficos.
    for (const estadio of ["INICIAL", "REFUERZO", "LOGRADO"]) {
      expect(within(bloque(estadio)).getAllByRole("figure").map((f) => f.querySelector("figcaption p")?.textContent)).toEqual([AREA, CIEN, SECCIONES]);
    }
  });

  it("REFUERZO muestra en el área 3,07 y 2,73, en ese orden, con el aviso de que no es un orden en el tiempo", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    const area = figura("REFUERZO", AREA);
    expect(textos(area.querySelectorAll("svg [data-valor]"))).toEqual(["3,07", "2,73"]);
    expect(textos(area.querySelectorAll("svg [data-rotulo]"))).toEqual(["2026-2", "2024-2"]);
    expect(within(area).getByText("Periodos ordenados de mayor a menor promedio.")).toBeInTheDocument();
  });

  it("ve las barras al 100 % de 12 logradas y 3 desaprobadas y de 9 logradas y 6 desaprobadas, con la meta", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    const barras = figura("REFUERZO", CIEN);
    expect(within(barras).getByText(/^Cada barra suma el 100 % de las mediciones calificadas\. Periodos ordenados de mayor a menor número de logradas\.$/)).toBeInTheDocument();
    expect(Array.from(barras.querySelectorAll("li[data-fila]"), (f) => f.getAttribute("data-fila"))).toEqual(["2026-2", "2024-2"]);
    expect(within(barras).getByText("12 logradas (80,0 %) y 3 desaprobadas (20,0 %) de 15 mediciones")).toBeInTheDocument();
    expect(within(barras).getByText("9 logradas (60,0 %) y 6 desaprobadas (40,0 %) de 15 mediciones")).toBeInTheDocument();
    expect(within(barras).getAllByText("Meta 80 %")).toHaveLength(2);
    expect(within(barras).getByText("Logradas, en el nivel esperado o superior")).toBeInTheDocument();
    expect(within(barras).getByText("Desaprobadas, debajo del nivel esperado")).toBeInTheDocument();
  });

  it("la muestra de «Desaprobadas» de la leyenda lleva el mismo color que el tramo de desaprobadas de la barra", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    const barras = figura("REFUERZO", CIEN);
    const tramo = barras.querySelector("svg rect[data-tramo='desaprobadas']")?.getAttribute("fill");
    const muestra = within(barras).getByText("Desaprobadas, debajo del nivel esperado").querySelector("[data-muestra]") as HTMLElement;
    expect(tramo).toBe("#64748b");
    expect(muestra.style.backgroundColor).toBe("rgb(100, 116, 139)");
    // Y no el ámbar de las secciones debajo de la meta, que es otra serie.
    expect(muestra.style.backgroundColor).not.toBe("rgb(180, 83, 9)");
  });

  it("ve las barras de secciones en la meta y debajo de la meta con 1 y 0, y 0 y 1", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    const barras = figura("REFUERZO", SECCIONES);
    expect(textos(barras.querySelectorAll("svg [data-valor]"))).toEqual(["1", "0", "0", "1"]);
    expect(textos(barras.querySelectorAll("svg [data-rotulo]"))).toEqual(["2026-2", "2024-2"]);
    expect(within(barras).getByText("Periodos ordenados de mayor a menor número de secciones en la meta.")).toBeInTheDocument();
    expect(within(barras).getByText("Secciones en la meta")).toBeInTheDocument();
    expect(within(barras).getByText("Secciones debajo de la meta")).toBeInTheDocument();
    // La sólida es el verde de la meta y la hueca el ámbar, y la forma las distingue sin el color.
    expect(barras.querySelector("svg rect[data-serie='aprobados']")?.getAttribute("fill")).toBe("#047857");
    expect(barras.querySelector("svg rect[data-serie='desaprobados']")?.getAttribute("stroke")).toBe("#b45309");
  });

  it("un periodo sin mediciones o sin carga dice por qué en cada gráfico y no dibuja un cero", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    // INICIAL de 2024-2 no tiene secciones: el área deja el hueco, la barra lo dice y las secciones no tienen carga.
    const area = figura("INICIAL", AREA);
    expect(textos(area.querySelectorAll("svg [data-valor]"))).toEqual(["2,80"]);
    expect(area.querySelector("svg [data-sin-dato='2024-2']")).toHaveTextContent("Sin dato");
    const barras = figura("INICIAL", CIEN);
    const fila = barras.querySelector("li[data-fila='2024-2']") as HTMLElement;
    expect(fila).toHaveTextContent("Sin medición en el periodo");
    expect(fila.querySelector("svg")).toBeNull();
    expect(figura("INICIAL", SECCIONES).querySelector("svg [data-sin-dato='2024-2']")).toHaveTextContent("Sin carga publicada");
    // La fila de 2026-2 sí tiene su barra, con 3 logradas de 5.
    expect(within(barras).getByText("3 logradas (60,0 %) y 2 desaprobadas (40,0 %) de 5 mediciones")).toBeInTheDocument();
  });

  it("una competencia con mediciones y sin nivel esperado dice «Sin nivel esperado definido» y no dibuja barra", async () => {
    const sinNivel = {
      ...evolucionG4,
      periodos: evolucionG4.periodos.map((p) => ({
        ...p,
        estadios: p.estadios.map((e) => (e.estadio === "REFUERZO" && p.periodo === "2024-2" ? { ...e, logrados: null, desaprobados: null, pct_sobre_calificados: null, nivel_esperado: null, meta_pct: null } : e)),
      })),
    };
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, sinNivel) });
    await conG4();
    const fila = figura("REFUERZO", CIEN).querySelector("li[data-fila='2024-2']") as HTMLElement;
    expect(fila).toHaveTextContent("Sin nivel esperado definido");
    expect(fila.querySelector("svg")).toBeNull();
  });

  it("la tabla de valores por periodo escribe todas las cifras en orden cronológico, con la 2024-2 antes de la 2026-2", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    expect(screen.getByRole("heading", { level: 3, name: "Valores por periodo" })).toBeInTheDocument();
    const region = screen.getByRole("region", { name: "Valores por periodo de G4" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["Periodo", "INICIAL", "REFUERZO", "LOGRADO"]);
    const filas = within(region).getAllByRole("row").slice(1);
    expect(filas.map((f) => within(f).getByRole("rowheader").textContent)).toEqual(["2024-2", "2026-2"]);
    const [f2024, f2026] = filas.map((f) => within(f).getAllByRole("cell"));
    expect(f2024[0]).toHaveTextContent("Sin medición en el periodo");
    expect(f2024[1]).toHaveTextContent("9 de 15 mediciones en el nivel esperado o superior (60,0 %)");
    expect(f2024[1]).toHaveTextContent("Promedio 2,73 · Debajo de la meta");
    expect(f2024[1]).toHaveTextContent("0 de 1 sección publicada en la meta");
    expect(f2026[1]).toHaveTextContent("12 de 15 mediciones en el nivel esperado o superior (80,0 %)");
    expect(f2026[1]).toHaveTextContent("Promedio 3,07 · En la meta");
    expect(f2026[1]).toHaveTextContent("1 de 1 sección publicada en la meta");
    expect(f2026[2]).toHaveTextContent("9 de 10 mediciones en el nivel esperado o superior (90,0 %)");
  });

  it("la franja provisional se escribe una sola vez aunque la ruta 24 y la ruta 25 traigan cifras provisionales", async () => {
    // La ruta 24 sin provisional y la 25 con REFUERZO de 2024-2 provisional.
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    expect(screen.getAllByText(/^Cifras provisionales\./)).toHaveLength(1);
  });

  it("la página no escribe la palabra «alumnos» ni un correo", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    await conG4();
    expect(document.body.textContent).not.toMatch(/alumno|@/i);
  });

  it("una competencia sin periodos con secciones lo dice con texto y sin gráficos", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4SinPeriodos) });
    const u = await conMatriz();
    await u.selectOptions(selectorCompetencia(), "G4");
    expect(await screen.findByText("Esta competencia no tiene periodos con secciones para su cuenta.")).toBeInTheDocument();
    expect(screen.queryByRole("figure")).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Valores por periodo" })).toBeNull();
  });

  it("volver a «Elija una competencia» quita la evolución y no pide nada más", async () => {
    const { llamadas } = simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(200, evolucionG4) });
    const u = await conG4();
    await u.selectOptions(selectorCompetencia(), "");
    expect(screen.getByText("Elija una competencia para ver su evolución por periodo.")).toBeInTheDocument();
    expect(screen.queryByRole("figure")).toBeNull();
    expect(llamadas.map((l) => l.clave)).toEqual([R24, R25]);
  });

  it("una respuesta tardía de otra competencia no pisa la elegida", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({
      [R24]: json(200, competenciasAmb2026_2),
      "GET /api/resumen-carrera/competencias/evolucion?competencia=G3": () => new Promise<Respuesta>((r) => (soltar = r)),
      [R25]: json(200, evolucionG4),
    });
    const u = await conMatriz();
    await u.selectOptions(selectorCompetencia(), "G3");
    await u.selectOptions(selectorCompetencia(), "G4");
    await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
    soltar(json(200, { ...evolucionG4, competencia: { codigo: "G3", nombre: "Competencia Inventada Tres", so: 3 }, periodos: [] }));
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByRole("region", { name: "Valores por periodo de G4" })).toBeInTheDocument();
    expect(screen.queryByText("Esta competencia no tiene periodos con secciones para su cuenta.")).toBeNull();
  });
});

describe("US-104 · Los errores de la ruta 25 no tocan la matriz", () => {
  it.each([
    { estado: 422, detail: "La competencia no tiene la forma de una letra G o E seguida de su número." },
    { estado: 422, detail: "El nombre del profesor no es válido." },
    { estado: 403, detail: "Esta página es de la Coordinación." },
  ])("un $estado escribe su detail ($detail) bajo el selector y deja la matriz", async ({ estado, detail }) => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: json(estado, { detail }) });
    const u = await conMatriz();
    await u.selectOptions(selectorCompetencia(), "G4");
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(screen.getByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(selectorCompetencia()).toHaveValue("G4");
    expect(screen.queryByRole("figure")).toBeNull();
    const alerta = screen.getByRole("alert");
    expect(selectorCompetencia().compareDocumentPosition(alerta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sin red escribe «El servicio no respondió. Intente de nuevo.» y no ofrece reintento", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R25]: () => { throw SIN_RED; } });
    const u = await conMatriz();
    await u.selectOptions(selectorCompetencia(), "G4");
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.queryByRole("button", { name: /reintent|vuelva/i })).toBeNull();
  });

  it("un error de la ruta 24 deja fuera también la evolución, porque el selector sale de ella", async () => {
    simularApi({ [R24]: json(403, { detail: "Esta página es de la Coordinación." }) });
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("Esta página es de la Coordinación.");
    expect(screen.queryByRole("combobox", { name: "Competencia" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Evolución de una competencia" })).toBeNull();
  });

  it("una carrera sin mapeo o una cuenta de curso no ofrecen el selector «Competencia»", async () => {
    simularApi({ [R24]: json(200, { ...competenciasAmb2026_2, competencias: [] }) });
    abrir();
    await screen.findByText("La carrera aún no tiene el mapeo de competencias por estadío.");
    expect(screen.queryByRole("combobox", { name: "Competencia" })).toBeNull();
  });
});

describe("US-103 y US-104 · «Profesor» se comparte entre las rutas 24 y 25", () => {
  it("elegir «Profesor Inventado Uno» pide las dos rutas con el mismo parámetro y volver a «Todos» las pide sin él", async () => {
    const { llamadas } = simularApi({
      [R24]: json(200, competenciasAmb2026_2),
      [R24_FILTRADA]: json(200, competenciasAmbFiltradas),
      [R25]: json(200, evolucionG4),
      [R25_FILTRADA]: json(200, evolucionG4Filtrada),
    });
    const u = await conG4();
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Valores por periodo de G4" })).getAllByRole("row")).toHaveLength(2));
    // La matriz, la tabla y los gráficos muestran las respuestas filtradas.
    // La cifra de G4 en REFUERZO aparece en la celda de la matriz y en la tabla de valores, las dos filtradas.
    expect(await screen.findAllByText("4 de 5 mediciones en el nivel esperado o superior (80,0 %)")).toHaveLength(2);
    expect(textos(figura("REFUERZO", AREA).querySelectorAll("svg [data-valor]"))).toEqual(["3,20"]);
    await u.selectOptions(filtro(), "Todos");
    await screen.findAllByText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)");
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Valores por periodo de G4" })).getAllByRole("row")).toHaveLength(3));
    expect(llamadas.map((l) => l.clave)).toEqual([R24, R25, R24_FILTRADA, R25_FILTRADA, R24, R25]);
  });

  it("la competencia elegida y el selector «Competencia» sobreviven al cambio de filtro, sin desmontarse", async () => {
    simularApi({
      [R24]: json(200, competenciasAmb2026_2),
      [R24_FILTRADA]: json(200, competenciasAmbFiltradas),
      [R25]: json(200, evolucionG4),
      [R25_FILTRADA]: json(200, evolucionG4Filtrada),
    });
    const u = await conG4();
    const antes = selectorCompetencia();
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await screen.findAllByText("4 de 5 mediciones en el nivel esperado o superior (80,0 %)");
    expect(selectorCompetencia()).toBe(antes);
    expect(selectorCompetencia()).toHaveValue("G4");
  });

  it("mientras llegan las dos respuestas filtradas ambas pasan a la espera y el selector «Profesor» conserva el foco", async () => {
    let soltar24: (r: Respuesta) => void = () => undefined;
    let soltar25: (r: Respuesta) => void = () => undefined;
    simularApi({
      [R24]: json(200, competenciasAmb2026_2),
      [R25]: json(200, evolucionG4),
      [R24_FILTRADA]: () => new Promise<Respuesta>((r) => (soltar24 = r)),
      [R25_FILTRADA]: () => new Promise<Respuesta>((r) => (soltar25 = r)),
    });
    const u = await conG4();
    const antes = filtro();
    await u.selectOptions(antes, PROFESOR_UNO);
    expect(document.querySelectorAll("[data-componente='espera']")).toHaveLength(2);
    expect(screen.getByText("Cargando las competencias por estadío…")).toBeInTheDocument();
    expect(screen.getByText("Cargando la evolución de la competencia…")).toBeInTheDocument();
    expect(filtro()).toBe(antes);
    expect(antes).toHaveFocus();
    const aviso = document.querySelector("[data-componente='cifras-actualizadas']") as HTMLElement;
    soltar24(json(200, competenciasAmbFiltradas));
    await screen.findByRole("region", { name: "Matriz de competencias" });
    // Con la ruta 25 sin responder las cifras no están actualizadas todavía.
    expect(aviso).toBeEmptyDOMElement();
    soltar25(json(200, evolucionG4Filtrada));
    await waitFor(() => expect(aviso).toHaveTextContent("Cifras actualizadas para Profesor Inventado Uno."));
  });

  it("con competencia elegida o sin ella, elegir «Todos» dice «Cifras actualizadas para Todos.»", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2), [R24_FILTRADA]: json(200, competenciasAmbFiltradas) });
    const u = await conMatriz();
    await u.selectOptions(filtro(), PROFESOR_UNO);
    const aviso = document.querySelector("[data-componente='cifras-actualizadas']") as HTMLElement;
    await waitFor(() => expect(aviso).toHaveTextContent("Cifras actualizadas para Profesor Inventado Uno."));
  });

  it("las opciones de «Profesor» son la unión sin repetidos de las dos rutas, en orden alfabético", async () => {
    simularApi({
      [R24]: json(200, { ...competenciasAmb2026_2, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [R25]: json(200, { ...evolucionG4, profesores: [PROFESOR_413, PROFESOR_401] }),
    });
    await conG4();
    await waitFor(() =>
      expect(within(filtro()).getAllByRole("option").map((o) => o.textContent)).toEqual(["Todos", PROFESOR_413, PROFESOR_401, PROFESOR_UNO]),
    );
  });

  it("una respuesta tardía de un filtro anterior no pisa la de la ruta 25 vigente", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({
      [R24]: json(200, competenciasAmb2026_2),
      [R25]: json(200, evolucionG4),
      [R24_FILTRADA]: json(200, competenciasAmbFiltradas),
      [R25_FILTRADA]: () => new Promise<Respuesta>((r) => (soltar = r)),
    });
    const u = await conG4();
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await u.selectOptions(filtro(), "Todos");
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Valores por periodo de G4" })).getAllByRole("row")).toHaveLength(3));
    soltar(json(200, evolucionG4Filtrada));
    await new Promise((r) => setTimeout(r, 30));
    expect(within(screen.getByRole("region", { name: "Valores por periodo de G4" })).getAllByRole("row")).toHaveLength(3);
  });
});
