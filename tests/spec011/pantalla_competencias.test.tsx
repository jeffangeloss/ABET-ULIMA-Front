import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Competencias } from "../../src/pantallas/Competencias";
import { json, simularApi, type Respuesta } from "../ayudas";
import {
  asignaturaDeCelda,
  celdaConMediciones,
  celdaSinMediciones,
  competenciasAmb2026_2,
  competenciasAmbFiltradas,
  competenciasCon,
  competenciasFueraDeAlcance,
  competenciasSinMapeo,
  PROFESOR_UNO,
  seccionDeCelda,
  seccionSinCargaDeCelda,
} from "../respuestas_competencias";

// Escenarios @delegado_a_vitest de US-103 en specs/011-historico-y-competencias/aceptacion/pantalla_competencias.feature del Back:
// la matriz de P10, su detalle por celda, los estados vacíos, la franja, el rótulo «mediciones» y los errores. La respuesta simulada
// es la del primer escenario de competencias_por_estadio.feature. El menú y el fragmento están en navegacion_competencias.test.tsx.

const RUTA = "GET /api/resumen-carrera/competencias?periodo=2026-2";
const FILTRADA = `${RUTA}&profesor=Profesor+Inventado+Uno`;
const SIN_RED = new Error("sin red");

function abrir(props: Partial<React.ComponentProps<typeof Competencias>> = {}) {
  return render(<Competencias periodo="2026-2" {...props} />);
}

const filtro = () => screen.getByRole("combobox", { name: "Profesor" }) as HTMLSelectElement;
const celda = (competencia: string, estadio: string) =>
  screen.getByRole("button", { name: new RegExp(`^Ver el detalle de ${competencia} en ${estadio}:`) });
const filaDe = (competencia: string) => screen.getByRole("rowheader", { name: new RegExp(`^${competencia}(?!\\d)`) }).closest("tr") as HTMLElement;

async function conMatriz(respuesta = competenciasAmb2026_2) {
  simularApi({ [RUTA]: json(200, respuesta) });
  const vista = abrir();
  await screen.findByRole("region", { name: "Matriz de competencias" });
  return vista;
}

describe("US-103 · P10 escribe la matriz de competencias por estadío", () => {
  it("muestra la espera, enfoca el título y después la carrera, la unidad y la matriz", async () => {
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2) });
    abrir();
    expect(screen.getByRole("heading", { level: 1, name: "Competencias por estadío" })).toHaveFocus();
    expect(document.querySelector("[data-componente='espera']")).toHaveTextContent("Cargando las competencias por estadío…");
    expect(await screen.findByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(screen.queryByText("Cargando las competencias por estadío…")).toBeNull();
    expect(screen.getByText("AMB Ingeniería Ambiental, periodo 2026-2")).toBeInTheDocument();
    expect(screen.getByText("Cada medición es el nivel de un estudiante en un PI.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Matriz de competencias" })).toBeInTheDocument();
  });

  it("la matriz va en una región desplazable con nombre, con su tabla y sus tres estadíos en columnas", async () => {
    await conMatriz();
    const region = screen.getByRole("region", { name: "Matriz de competencias" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("overflow-x-auto");
    // El prefijo sr-only de cada celda es absoluto: sin `relative` en la región su contenedor es la página, y a 375 px la región lo
    // recorta pero el documento se desplaza de lado (T044, e2e/visual.spec.ts).
    expect(region).toHaveClass("relative");
    const tabla = within(region).getByRole("table", { name: "Competencias por estadío de 2026-2" });
    expect(within(tabla).getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["Competencia", "INICIAL", "REFUERZO", "LOGRADO"]);
  });

  it("la fila G4 dice una cifra, la meta y el estado en cada estadío, con «mediciones»", async () => {
    await conMatriz();
    const g4 = filaDe("G4");
    const [inicial, refuerzo, logrado] = within(g4).getAllByRole("cell");
    expect(within(inicial).getByText("3 de 5 mediciones en el nivel esperado o superior (60,0 %)")).toBeInTheDocument();
    expect(within(inicial).getByText("Debajo de la meta")).toBeInTheDocument();
    expect(within(refuerzo).getByText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(within(refuerzo).getByText("En la meta")).toBeInTheDocument();
    expect(within(logrado).getByText("9 de 10 mediciones en el nivel esperado o superior (90,0 %)")).toBeInTheDocument();
    expect(within(logrado).getByText("En la meta")).toBeInTheDocument();
  });

  it("la fila de cada competencia dice su SO y sus PI medidos, y el nombre de la competencia debajo", async () => {
    await conMatriz();
    const encabezado = screen.getByRole("rowheader", { name: /^G4/ });
    expect(encabezado).toHaveTextContent("G4 · SO 5 · PI 5.1, 5.2 y 5.3");
    expect(encabezado).toHaveTextContent("Competencia Inventada Cuatro");
    expect(screen.getByRole("rowheader", { name: /^G3/ })).toHaveTextContent("G3 · SO 3 · PI 3.1");
    // Un SO sin PI en el periodo se queda en «SO 1».
    expect(screen.getByRole("rowheader", { name: /^G6/ }).textContent).toContain("G6 · SO 1");
    expect(screen.getByRole("rowheader", { name: /^G6/ }).textContent).not.toContain("PI");
  });

  it("la matriz conserva G1 a G8 y E1 a E3, en ese orden, sin reordenar por resultado", async () => {
    await conMatriz();
    const codigos = screen.getAllByRole("rowheader").map((r) => /^(G|E)\d+/.exec(r.textContent ?? "")?.[0]);
    expect(codigos).toEqual(["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "E1", "E2", "E3"]);
  });

  it("cada celda con mediciones lleva una barra con la línea de la meta, oculta al lector de pantalla", async () => {
    await conMatriz();
    const barra = within(filaDe("G4")).getAllByRole("cell")[1].querySelector("[data-barra='celda']") as HTMLElement;
    expect(barra).toHaveAttribute("aria-hidden", "true");
    expect(barra.querySelector("[data-lleno]")).toHaveStyle({ width: "80%" });
    expect(barra.querySelector("[data-meta]")).toHaveStyle({ left: "80%" });
    // El 60 % de G4 en INICIAL queda debajo de la meta.
    const inicial = within(filaDe("G4")).getAllByRole("cell")[0].querySelector("[data-barra='celda'] [data-lleno]") as HTMLElement;
    expect(inicial).toHaveStyle({ width: "60%" });
  });

  it("G3 en REFUERZO y en LOGRADO dice «Sin medición en el periodo» y no dibuja barra, porcentaje ni botón", async () => {
    await conMatriz();
    const [, refuerzo, logrado] = within(filaDe("G3")).getAllByRole("cell");
    for (const c of [refuerzo, logrado]) {
      expect(c).toHaveTextContent("Sin medición en el periodo");
      expect(c.querySelector("[data-barra]")).toBeNull();
      expect(c.textContent).not.toContain("%");
      expect(within(c).queryByRole("button")).toBeNull();
    }
  });

  it("una celda con secciones sin carga dice «Sin medición en el periodo», cuántas faltan y abre su detalle", async () => {
    await conMatriz();
    const e2 = within(filaDe("E2")).getAllByRole("cell")[1];
    expect(within(e2).getByText("Sin medición en el periodo")).toBeInTheDocument();
    expect(within(e2).getByText("2 secciones sin carga publicada")).toBeInTheDocument();
    expect(e2.querySelector("[data-barra]")).toBeNull();
    expect(within(e2).getByRole("button")).toBeInTheDocument();
  });

  it("las competencias sin SO lo dicen en la fila, con una sola celda de tres columnas y sin cifra ni botón", async () => {
    await conMatriz();
    for (const codigo of ["G1", "G2", "G5", "G7"]) {
      const fila = filaDe(codigo);
      expect(within(fila).getByRole("rowheader").textContent).toMatch(new RegExp(`^${codigo}Competencia Inventada`));
      const celdas = within(fila).getAllByRole("cell");
      expect(celdas).toHaveLength(1);
      expect(celdas[0]).toHaveTextContent("Sin SO asociado");
      expect(celdas[0]).toHaveAttribute("colspan", "3");
      expect(within(fila).queryByRole("button")).toBeNull();
      expect(fila.textContent).not.toContain("%");
    }
  });

  it("una competencia con varios SO sin SO propio se escribe con sus celdas y no dice «Sin SO asociado»", async () => {
    const g4 = competenciasAmb2026_2.competencias.find((c) => c.codigo === "G4")!;
    await conMatriz(competenciasCon([{ ...g4, so: null }]));
    const encabezado = screen.getByRole("rowheader", { name: /^G4/ });
    expect(encabezado).toHaveTextContent("G4 · PI 5.1, 5.2 y 5.3");
    expect(encabezado.textContent).not.toContain("SO");
    expect(screen.queryByText("Sin SO asociado")).toBeNull();
    expect(celda("G4", "REFUERZO")).toBeInTheDocument();
  });

  it("la palabra «alumnos» no aparece en la matriz ni en la página", async () => {
    await conMatriz();
    expect(document.body.textContent).not.toMatch(/alumno/i);
  });

  it("ninguna celda trae un correo ni un dato de estudiante", async () => {
    await conMatriz();
    expect(document.body.textContent).not.toMatch(/@|\b99\d{6}\b/);
  });
});

describe("US-103 · La franja de cifras provisionales", () => {
  it("con una celda provisional escribe la franja una sola vez, sobre la matriz", async () => {
    const g4 = competenciasAmb2026_2.competencias.find((c) => c.codigo === "G4")!;
    const provisional = competenciasCon(competenciasAmb2026_2.competencias.map((c) => (c === g4 ? { ...g4, estadios: g4.estadios.map((e) => ({ ...e, provisional: true })) } : c)));
    await conMatriz(provisional);
    const franjas = screen.getAllByText(/^Cifras provisionales\./);
    expect(franjas).toHaveLength(1);
    const matriz = screen.getByRole("region", { name: "Matriz de competencias" });
    expect(franjas[0].compareDocumentPosition(matriz) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sin una sola celda provisional no escribe la franja", async () => {
    await conMatriz();
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
  });
});

describe("US-103 · P10 tiene un estado vacío con texto para cada caso", () => {
  it("una carrera sin el mapeo lo dice con texto, sin matriz ni celdas con porcentaje", async () => {
    simularApi({ "GET /api/resumen-carrera/competencias?periodo=2026-1": json(200, competenciasSinMapeo) });
    render(<Competencias periodo="2026-1" />);
    expect(await screen.findByText("La carrera aún no tiene el mapeo de competencias por estadío.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Matriz de competencias" })).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.body.textContent).not.toContain("%");
  });

  it("una carrera fuera del alcance, con el código en null, dice que las competencias son de la coordinación de la carrera", async () => {
    simularApi({ [RUTA]: json(200, competenciasFueraDeAlcance) });
    abrir();
    expect(await screen.findByText("Las competencias son de la coordinación de la carrera.")).toBeInTheDocument();
    expect(screen.queryByText("La carrera aún no tiene el mapeo de competencias por estadío.")).toBeNull();
  });

  it("la coordinación de un curso lee que la página es de la carrera y no pide ninguna ruta", () => {
    const { llamadas } = simularApi({});
    abrir({ deCurso: true });
    expect(screen.getByText("Las competencias son de la coordinación de la carrera.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(document.querySelector("[data-componente='espera']")).toBeNull();
    expect(llamadas).toEqual([]);
  });

  it("sin periodo elegido en la cabecera lo dice y no pide nada", () => {
    const { llamadas } = simularApi({});
    render(<Competencias periodo={undefined} />);
    expect(screen.getByText("Elija un periodo para ver las competencias por estadío.")).toBeInTheDocument();
    expect(llamadas).toEqual([]);
  });
});

describe("US-103 · El detalle de una celda", () => {
  it("cada celda con secciones es un botón con aria-expanded cerrado y, solo al abrirse, aria-controls hacia su detalle", async () => {
    await conMatriz();
    const boton = celda("G4", "REFUERZO");
    expect(boton).toHaveAttribute("aria-expanded", "false");
    expect(boton).not.toHaveAttribute("aria-controls");
    expect(boton).toHaveAccessibleName(/^Ver el detalle de G4 en REFUERZO:\s?12 de 15 mediciones en el nivel esperado o superior \(80,0 %\)/);
  });

  it("despliega G4 en REFUERZO con su título, su cifra, sus frases de sección y sus PI", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    const boton = celda("G4", "REFUERZO");
    expect(boton).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByRole("region", { name: "G4 en REFUERZO, 2026-2" });
    expect(panel).toHaveAttribute("id", boton.getAttribute("aria-controls"));
    const titulo = within(panel).getByRole("heading", { level: 3, name: "G4 en REFUERZO, 2026-2" });
    expect(titulo).toHaveFocus();
    const frases = within(within(panel).getAllByRole("list")[0]).getAllByRole("listitem").map((li) => li.textContent);
    expect(frases).toEqual([
      "12 de 15 mediciones en el nivel esperado o superior (80,0 %)",
      "Promedio de calificación 3,07 de 4",
      "1 de 1 sección publicada en la meta",
      "5 secciones sin carga publicada",
    ]);
    expect(within(panel).getByText("En la meta, meta 80 %")).toBeInTheDocument();
    expect(within(panel).getByText("Nivel esperado 3 de 4")).toBeInTheDocument();
    expect(within(panel).getByRole("heading", { level: 4, name: "Indicadores de la celda" })).toBeInTheDocument();
    expect(within(panel).getAllByText(/^PI 5\.\d, 4 de 5 \(80,0 %\)$/).map((li) => li.textContent)).toEqual([
      "PI 5.1, 4 de 5 (80,0 %)", "PI 5.2, 4 de 5 (80,0 %)", "PI 5.3, 4 de 5 (80,0 %)",
    ]);
  });

  it("la primera fila de la tabla es la 413 de 450002 con su profesor, 12 de 15 mediciones (80,0 %) y promedio 3,07", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    const tabla = screen.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
    const filas = within(tabla).getAllByRole("row").slice(1);
    expect(within(filas[0]).getByRole("rowheader")).toHaveTextContent("450002");
    expect(within(filas[0]).getByRole("rowheader")).toHaveTextContent("Principios de Ingeniería Sostenible");
    expect(within(filas[0]).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "413", "Profesor Inventado Cuatrocientos Trece", "12 de 15 mediciones", "3,07", "80,0 %", "En la meta",
    ]);
  });

  it("ve la 410, la 411 y la 412 de 450002 y la 410 y la 412 de 450010 con «Sin carga publicada» y sin barra de 0 %", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    const tabla = screen.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
    const sinCarga = within(tabla).getAllByRole("row").slice(2);
    expect(sinCarga.map((f) => `${within(f).getByRole("rowheader").textContent?.slice(0, 6)}-${within(f).getAllByRole("cell")[0].textContent}`)).toEqual([
      "450002-410", "450002-411", "450002-412", "450010-410", "450010-412",
    ]);
    expect(within(tabla).getAllByText("Sin carga publicada")).toHaveLength(5);
    expect(tabla.querySelector("[data-barra]")).toBeNull();
    expect(tabla.textContent).not.toMatch(/(^|\D)0,0 %/);
  });

  it("abrir el detalle no reordena la matriz y solo una celda está abierta a la vez", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    await u.click(celda("G4", "LOGRADO"));
    expect(celda("G4", "REFUERZO")).toHaveAttribute("aria-expanded", "false");
    expect(celda("G4", "LOGRADO")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("region", { name: /^G4 en / })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 3, name: "G4 en LOGRADO, 2026-2" })).toHaveFocus();
    expect(within(screen.getByRole("region", { name: "Matriz de competencias" })).getAllByRole("rowheader").map((r) => /^(G|E)\d+/.exec(r.textContent ?? "")?.[0])).toEqual(["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "E1", "E2", "E3"]);
  });

  it("«Cerrar el detalle» cierra el panel y devuelve el foco a la celda que lo abrió", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    await u.click(screen.getByRole("button", { name: "Cerrar el detalle" }));
    expect(screen.queryByRole("region", { name: "G4 en REFUERZO, 2026-2" })).toBeNull();
    expect(celda("G4", "REFUERZO")).toHaveAttribute("aria-expanded", "false");
    expect(celda("G4", "REFUERZO")).toHaveFocus();
  });

  it("pulsar de nuevo la celda abierta la cierra y el foco sigue en ella", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    await u.click(celda("G4", "REFUERZO"));
    expect(screen.queryByRole("region", { name: "G4 en REFUERZO, 2026-2" })).toBeNull();
    expect(celda("G4", "REFUERZO")).toHaveFocus();
  });

  it("se maneja con el teclado: Enter abre la celda y el foco pasa al título del detalle", async () => {
    await conMatriz();
    const u = userEvent.setup();
    celda("G4", "INICIAL").focus();
    await u.keyboard("{Enter}");
    expect(screen.getByRole("heading", { level: 3, name: "G4 en INICIAL, 2026-2" })).toHaveFocus();
  });

  it("una celda con secciones y sin mediciones abre un detalle sin porcentaje, con sus secciones sin carga", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(within(filaDe("E2")).getAllByRole("button")[0]);
    const panel = screen.getByRole("region", { name: "E2 en REFUERZO, 2026-2" });
    const frases = within(within(panel).getAllByRole("list")[0]).getAllByRole("listitem").map((li) => li.textContent);
    expect(frases).toEqual(["Sin medición en el periodo", "2 secciones sin carga publicada"]);
    expect(within(panel).getByText("PI 2.1, sin medición")).toBeInTheDocument();
    expect(within(panel).getByText("PI 2.2, sin medición")).toBeInTheDocument();
    expect(within(panel).getAllByText("Sin carga publicada")).toHaveLength(2);
    expect(panel.textContent).not.toMatch(/\d,\d %/);
  });

  it("dice cuántas mediciones quedaron sin evidencia y que no entran en el porcentaje ni en el promedio", async () => {
    const g4 = competenciasAmb2026_2.competencias.find((c) => c.codigo === "G4")!;
    const conEvidencia = { ...g4, estadios: g4.estadios.map((e) => (e.estadio === "REFUERZO" ? { ...e, sin_evidencia: 2 } : e)) };
    await conMatriz(competenciasCon([conEvidencia]));
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    expect(screen.getByText("2 mediciones sin evidencia, que no entran en el porcentaje ni en el promedio")).toBeInTheDocument();
  });

  it("con mediciones y sin nivel esperado dice «Sin nivel esperado definido» sin barra, y la celda abre su detalle", async () => {
    const sinNivel = celdaConMediciones(
      "REFUERZO", 0, 0, 0, 0, false, [1, 1, 1, 1], { total: 1, publicadas: 1, en_meta: 0, debajo_de_la_meta: 0, sin_dato: 1 }, [],
      [asignaturaDeCelda("450002", "Principios de Ingeniería Sostenible", [seccionDeCelda("413", 0, 0, 0, 0, false, [])])],
      { logrados: null, desaprobados: null, calificados: 4, pct_sobre_calificados: null, promedio_nivel: 2.5, en_meta: null, nivel_esperado: null, meta_pct: null },
    );
    const g4 = competenciasAmb2026_2.competencias.find((c) => c.codigo === "G4")!;
    await conMatriz(competenciasCon([{ ...g4, estadios: [g4.estadios[0], sinNivel, g4.estadios[2]] }]));
    const c = celda("G4", "REFUERZO");
    expect(c).toHaveTextContent("Sin nivel esperado definido");
    expect(c.querySelector("[data-barra]")).toBeNull();
  });
});

describe("US-103 · El detalle ordena y colorea sin reordenar la matriz", () => {
  // Una celda con 60,0 %, 80,0 %, 90,0 % y una sección sin medición de otra asignatura.
  const g4 = competenciasAmb2026_2.competencias.find((c) => c.codigo === "G4")!;
  const refuerzo = {
    ...g4.estadios[1],
    asignaturas: [
      asignaturaDeCelda("450002", "Principios de Ingeniería Sostenible", [seccionDeCelda("413", 12, 15, 80.0, 3.07, true, ["Profesor A"]), seccionDeCelda("414", 3, 5, 60.0, 2.4, false, ["Profesor B"])]),
      asignaturaDeCelda("450010", "Gestión Sostenible de Residuos", [seccionDeCelda("401", 9, 10, 90.0, 3.3, true, ["Profesor C"]), seccionSinCargaDeCelda("410")]),
    ],
  };

  it("el detalle lista 90,0 %, 80,0 %, 60,0 % y nulo en ese orden entre todas las asignaturas", async () => {
    await conMatriz(competenciasCon([{ ...g4, estadios: [g4.estadios[0], refuerzo, g4.estadios[2]] }]));
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    const tabla = screen.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
    const filas = within(tabla).getAllByRole("row").slice(1);
    expect(filas.map((f) => within(f).getAllByRole("cell")[4]?.textContent ?? "nulo")).toEqual(["90,0 %", "80,0 %", "60,0 %", "nulo"]);
  });

  it("el fondo de 90,0 % y 60,0 % usa los extremos de esa tabla y el nulo queda sin color", async () => {
    await conMatriz(competenciasCon([{ ...g4, estadios: [g4.estadios[0], refuerzo, g4.estadios[2]] }]));
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    const tabla = screen.getByRole("region", { name: "Secciones de G4 en REFUERZO" });
    const marcas = within(tabla).getAllByRole("row").slice(1).map((f) => f.querySelector("[data-rango]")?.getAttribute("data-rango") ?? null);
    expect(marcas).toEqual(["alto", "67", "bajo", null]);
  });

  it("la matriz no lleva fondo de rango: solo las tablas de detalle lo llevan", async () => {
    await conMatriz();
    expect(screen.getByRole("region", { name: "Matriz de competencias" }).querySelector("[data-rango]")).toBeNull();
    expect(screen.queryByText(/Color del porcentaje/)).toBeNull();
  });

  it("la leyenda del color se escribe una sola vez, con el detalle abierto", async () => {
    await conMatriz();
    const u = userEvent.setup();
    await u.click(celda("G4", "REFUERZO"));
    expect(screen.getAllByText(/Color del porcentaje en cada tabla de secciones/)).toHaveLength(1);
  });
});

describe("US-103 · El filtro «Profesor» de la matriz", () => {
  it("elegir un profesor pide la ruta 24 con él y vuelve a «Todos» sin el parámetro", async () => {
    const { llamadas } = simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: json(200, competenciasAmbFiltradas) });
    const u = userEvent.setup();
    abrir();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    expect(within(filtro()).getAllByRole("option").map((o) => o.textContent)).toEqual(["Todos", ...competenciasAmb2026_2.profesores]);
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await screen.findByText("4 de 5 mediciones en el nivel esperado o superior (80,0 %)");
    expect(within(filaDe("G4")).getAllByRole("cell")[0]).toHaveTextContent("Sin medición en el periodo");
    await u.selectOptions(filtro(), "Todos");
    await screen.findByText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)");
    expect(llamadas.map((l) => l.clave)).toEqual([RUTA, FILTRADA, RUTA]);
  });

  it("mientras llega la respuesta filtrada la matriz pasa a la espera y el selector no se desmonta ni pierde el foco", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: () => new Promise<Respuesta>((r) => (soltar = r)) });
    const u = userEvent.setup();
    abrir();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    const antes = filtro();
    await u.selectOptions(antes, PROFESOR_UNO);
    expect(document.querySelector("[data-componente='espera']")).toHaveTextContent("Cargando las competencias por estadío…");
    expect(screen.queryByRole("region", { name: "Matriz de competencias" })).toBeNull();
    expect(filtro()).toBe(antes);
    expect(antes).toHaveFocus();
    soltar(json(200, competenciasAmbFiltradas));
    expect(await screen.findByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(filtro()).toBe(antes);
  });

  it("un párrafo de estado que existe desde el primer dibujo dice con qué filtro se actualizaron las cifras", async () => {
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: json(200, competenciasAmbFiltradas) });
    const u = userEvent.setup();
    abrir();
    const aviso = document.querySelector("[data-componente='cifras-actualizadas']") as HTMLElement;
    expect(aviso).toHaveAttribute("role", "status");
    expect(aviso).toHaveClass("sr-only");
    expect(aviso).toBeEmptyDOMElement();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    expect(aviso).toBeEmptyDOMElement();
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await waitFor(() => expect(aviso).toHaveTextContent("Cifras actualizadas para Profesor Inventado Uno."));
    await u.selectOptions(filtro(), "Todos");
    await waitFor(() => expect(aviso).toHaveTextContent("Cifras actualizadas para Todos."));
  });

  it("con el detalle abierto, el filtro vuelve a dibujarlo con las secciones que quedan y un único porcentaje con fondo neutro", async () => {
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: json(200, competenciasAmbFiltradas) });
    const u = userEvent.setup();
    abrir();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.click(celda("G4", "REFUERZO"));
    await u.selectOptions(filtro(), PROFESOR_UNO);
    const tabla = await screen.findByRole("region", { name: "Secciones de G4 en REFUERZO" });
    expect(within(tabla).getAllByRole("row")).toHaveLength(2);
    expect(tabla.querySelector("[data-rango]")).toHaveAttribute("data-rango", "neutro");
    expect(filtro()).toHaveValue(PROFESOR_UNO);
  });

  it("una celda abierta que el filtro deja sin secciones no dibuja el detalle ni aria-controls, y vuelve con las cifras de Todos", async () => {
    // G3 en INICIAL tiene una sección, y el filtro la deja fuera: la celda deja de ser interactiva.
    const sinSecciones = {
      ...competenciasAmbFiltradas,
      competencias: competenciasAmbFiltradas.competencias.map((c) =>
        c.codigo === "G3" ? { ...c, estadios: c.estadios.map((e) => ({ ...celdaSinMediciones(e.estadio) })) } : c,
      ),
    };
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: json(200, sinSecciones) });
    const u = userEvent.setup();
    abrir();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.click(celda("G3", "INICIAL"));
    expect(await screen.findByRole("region", { name: "G3 en INICIAL, 2026-2" })).toBeInTheDocument();
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await waitFor(() => expect(screen.queryByRole("region", { name: "G3 en INICIAL, 2026-2" })).toBeNull());
    expect(document.querySelector("[aria-controls]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cerrar el detalle" })).toBeNull();
    expect(filtro()).toHaveFocus();
    // Al volver a «Todos» la celda recupera sus secciones y el detalle vuelve con las cifras de Todos, sin mover el foco del filtro.
    await u.selectOptions(filtro(), "Todos");
    const panel = await screen.findByRole("region", { name: "G3 en INICIAL, 2026-2" });
    expect(within(panel).getByText("2 de 5 mediciones en el nivel esperado o superior (40,0 %)")).toBeInTheDocument();
    expect(celda("G3", "INICIAL")).toHaveAttribute("aria-controls", panel.id);
    expect(filtro()).toHaveFocus();
  });

  it("una respuesta tardía de un filtro anterior no pisa la del filtro vigente", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: () => new Promise<Respuesta>((r) => (soltar = r)) });
    const u = userEvent.setup();
    abrir();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await u.selectOptions(filtro(), "Todos");
    await screen.findByText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)");
    soltar(json(200, competenciasAmbFiltradas));
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByText("12 de 15 mediciones en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(screen.queryByText("4 de 5 mediciones en el nivel esperado o superior (80,0 %)")).toBeNull();
  });
});

describe("US-103 · P10 escribe los errores de la ruta 24 sin reescribirlos", () => {
  it.each([
    { estado: 422, detail: "El nombre del profesor no es válido." },
    { estado: 422, detail: "El periodo no tiene la forma AAAA-C." },
    { estado: 422, detail: "La carrera no tiene la forma de un código de 2 a 10 letras mayúsculas." },
    { estado: 403, detail: "Esta página es de la Coordinación." },
  ])("un $estado escribe su detail ($detail) en lugar de la matriz y deja el selector para volver a «Todos»", async ({ estado, detail }) => {
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [FILTRADA]: json(estado, { detail }) });
    const u = userEvent.setup();
    abrir();
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.selectOptions(filtro(), PROFESOR_UNO);
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(screen.queryByRole("region", { name: "Matriz de competencias" })).toBeNull();
    expect(filtro()).toBeInTheDocument();
    await u.selectOptions(filtro(), "Todos");
    expect(await screen.findByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sin red, o con una respuesta que no es JSON, escribe «El servicio no respondió. Intente de nuevo.» y no ofrece reintento", async () => {
    simularApi({ [RUTA]: () => { throw SIN_RED; } });
    const { unmount } = abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    simularApi({ [RUTA]: { status: 200, texto: "<html></html>" } });
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
  });
});
