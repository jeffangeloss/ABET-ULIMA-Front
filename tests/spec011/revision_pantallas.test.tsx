import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TablaPorRango } from "../../src/componentes/TablaPorRango";
import { Competencias } from "../../src/pantallas/Competencias";
import { json, simularApi, type Respuesta } from "../ayudas";
import {
  asignaturaDeCelda,
  celdaConMediciones,
  competenciasAmb2026_2,
  competenciasAmbFiltradas,
  competenciasCon,
  evolucionG4,
  PROFESOR_401,
  PROFESOR_413,
  PROFESOR_UNO,
  seccionDeCelda,
} from "../respuestas_competencias";

// Revisión de la spec 011 (hallazgos 1, 3, 4 y 9 de P9 y P10). Cada prueba falló antes del arreglo.

const R24 = "GET /api/resumen-carrera/competencias?periodo=2026-2";
const R25_G4 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G4";
const R25_G3 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G3";
const con = (ruta: string, nombre: string) => `${ruta}&profesor=${encodeURIComponent(nombre).replaceAll("%20", "+")}`;
const filtro = () => screen.getByRole("combobox", { name: "Profesor" }) as HTMLSelectElement;
const selectorCompetencia = () => screen.getByRole("combobox", { name: "Competencia" }) as HTMLSelectElement;

describe("hallazgo 1 · P10 vuelve a «Todos» si el profesor deja de estar en las opciones", () => {
  it("al pasar de G4 a G3, un profesor que solo figura en el histórico de G4 se quita y las dos rutas salen sin filtro", async () => {
    const evolucionG3 = { ...evolucionG4, competencia: { codigo: "G3", nombre: "Competencia Inventada Tres", so: 3 }, profesores: [PROFESOR_413] };
    const { llamadas } = simularApi({
      [R24]: json(200, { ...competenciasAmb2026_2, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [con(R24, PROFESOR_401)]: json(200, { ...competenciasAmbFiltradas, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [R25_G4]: json(200, evolucionG4),
      [con(R25_G4, PROFESOR_401)]: json(200, evolucionG4),
      [R25_G3]: json(200, evolucionG3),
      [con(R25_G3, PROFESOR_401)]: json(200, { ...evolucionG3, periodos: [] }),
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.selectOptions(selectorCompetencia(), "G4");
    await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
    await u.selectOptions(filtro(), PROFESOR_401);
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain(con(R25_G4, PROFESOR_401)));
    await u.selectOptions(selectorCompetencia(), "G3");
    await waitFor(() => expect(filtro()).toHaveValue(""));
    const claves = llamadas.map((l) => l.clave);
    // Después del cambio a G3, la 24 y la 25 vuelven a pedirse sin filtro y ya no se pide con el nombre fuera de las opciones.
    expect(claves.slice(-2).sort()).toEqual([R24, R25_G3].sort());
    await waitFor(() => expect(filtro()).toHaveValue(""));
  });
});

describe("hallazgo 1, segunda vuelta · sin competencia las opciones salen solo de la ruta 24", () => {
  it("al quitar la competencia, un profesor que solo figura en G4 vuelve a «Todos» y la ruta 24 sale sin filtro", async () => {
    const { llamadas } = simularApi({
      [R24]: json(200, { ...competenciasAmb2026_2, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [con(R24, PROFESOR_401)]: json(200, { ...competenciasAmbFiltradas, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [R25_G4]: json(200, evolucionG4),
      [con(R25_G4, PROFESOR_401)]: json(200, evolucionG4),
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.selectOptions(selectorCompetencia(), "G4");
    await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
    await u.selectOptions(filtro(), PROFESOR_401);
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain(con(R25_G4, PROFESOR_401)));
    await screen.findByRole("region", { name: "Matriz de competencias" });
    const antes = llamadas.length;
    await u.selectOptions(selectorCompetencia(), "");
    await waitFor(() => expect(filtro()).toHaveValue(""));
    await waitFor(() => expect(llamadas.slice(antes).map((l) => l.clave)).toEqual([R24]));
    await screen.findByRole("region", { name: "Matriz de competencias" });
  });
});

describe("hallazgo 1, tercera vuelta · la ruta 24 sale del filtro efectivo y una petición vieja no bloquea la nueva", () => {
  it("si se quita G4 con la ruta 24 filtrada pendiente y esa petición termina con 500, la ruta 24 se pide sin filtro", async () => {
    let fallar: (r: Respuesta) => void = () => undefined;
    const filtrada = con(R24, PROFESOR_401);
    const { llamadas } = simularApi({
      [R24]: json(200, { ...competenciasAmb2026_2, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [filtrada]: () => new Promise<Respuesta>((ok) => (fallar = ok)),
      [R25_G4]: json(200, evolucionG4),
      [con(R25_G4, PROFESOR_401)]: json(200, evolucionG4),
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.selectOptions(selectorCompetencia(), "G4");
    await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
    await u.selectOptions(filtro(), PROFESOR_401);
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain(filtrada));
    // Se quita G4 mientras la ruta 24 filtrada sigue pendiente, y esa petición vieja termina con 500.
    await u.selectOptions(selectorCompetencia(), "");
    fallar(json(500, { detail: "Error interno." }));
    expect(await screen.findByRole("region", { name: "Matriz de competencias" })).toBeInTheDocument();
    expect(filtro()).toHaveValue("");
    expect(llamadas.at(-1)?.clave).toBe(R24);
    expect(screen.queryByText("Error interno.")).toBeNull();
  });
});

describe("hallazgo 1, cuarta vuelta · el resultado anterior se retira y el aviso espera a las cifras nuevas", () => {
  const VACIO = "Esta competencia no tiene periodos con secciones para su cuenta.";
  const ESPERA = "Cargando la evolución de la competencia…";
  const evolucionG3 = { ...evolucionG4, competencia: { codigo: "G3", nombre: "Competencia Inventada Tres", so: 3 }, profesores: [PROFESOR_413] };

  async function enG3ConProfesorFuera(resp: { r24: () => Promise<Respuesta>; r25: () => Promise<Respuesta> }) {
    simularApi({
      [R24]: resp.r24,
      [con(R24, PROFESOR_401)]: json(200, { ...competenciasAmbFiltradas, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [R25_G4]: json(200, evolucionG4),
      [con(R25_G4, PROFESOR_401)]: json(200, evolucionG4),
      // La ruta 25 de G3 filtrada por el profesor que no dicta G3 responde sin periodos: el resultado vacío del profesor anterior.
      [con(R25_G3, PROFESOR_401)]: json(200, { ...evolucionG3, periodos: [] }),
      [R25_G3]: resp.r25,
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.selectOptions(selectorCompetencia(), "G4");
    await screen.findByRole("heading", { level: 3, name: "REFUERZO" });
    await u.selectOptions(filtro(), PROFESOR_401);
    await screen.findAllByText(/Cifras actualizadas para/);
    await u.selectOptions(selectorCompetencia(), "G3");
    await waitFor(() => expect(filtro()).toHaveValue(""));
  }

  it("mientras las dos rutas sin filtro siguen pendientes se ve la espera, ni el vacío del profesor anterior ni un aviso de «Todos»", async () => {
    let soltar24: (r: Respuesta) => void = () => undefined;
    let soltar25: (r: Respuesta) => void = () => undefined;
    let cargas24 = 0;
    await enG3ConProfesorFuera({
      // La primera ruta 24 sin filtro es la carga inicial; la segunda es la que sigue pendiente tras volver a «Todos».
      r24: () => (++cargas24 === 1 ? Promise.resolve(json(200, competenciasAmb2026_2)) : new Promise<Respuesta>((ok) => (soltar24 = ok))),
      r25: () => new Promise<Respuesta>((ok) => (soltar25 = ok)),
    });
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByText(VACIO)).toBeNull();
    expect(document.body).toHaveTextContent(ESPERA);
    expect(screen.queryByRole("region", { name: "Matriz de competencias" })).toBeNull();
    expect(document.querySelector("[data-componente='cifras-actualizadas']")).not.toHaveTextContent("Cifras actualizadas para Todos.");
    soltar24(json(200, competenciasAmb2026_2));
    await screen.findByRole("region", { name: "Matriz de competencias" });
    // Con la ruta 25 todavía pendiente, el aviso sigue sin anunciar.
    expect(document.querySelector("[data-componente='cifras-actualizadas']")).not.toHaveTextContent("Cifras actualizadas para Todos.");
    soltar25(json(200, evolucionG3));
    await waitFor(() => expect(document.querySelector("[data-componente='cifras-actualizadas']")).toHaveTextContent("Cifras actualizadas para Todos."));
  });

  it("si la ruta 25 nueva falla, queda solo el mensaje de error, sin el resultado del filtro anterior", async () => {
    await enG3ConProfesorFuera({
      r24: () => Promise.resolve(json(200, competenciasAmb2026_2)),
      r25: () => Promise.resolve(json(500, { detail: "Error interno." })),
    });
    expect(await screen.findByText("Error interno.")).toBeInTheDocument();
    expect(screen.queryByText(VACIO)).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "REFUERZO" })).toBeNull();
  });
});

describe("hallazgo 3 · cada cifra de la tabla por rango se muestra según su propia disponibilidad", () => {
  const sinNivel = { numero: "413", estado: "PUBLICADA" as const, profesores: [PROFESOR_413], logrados: null, calificados: 5, promedio_nivel: 2.4, pct_sobre_calificados: null, en_meta: null };

  it.each(["curso", "carrera"] as const)("variante %s: una publicada sin nivel esperado conserva su promedio y dice qué falta", (variante) => {
    render(
      <TablaPorRango
        etiqueta="t"
        variante={variante}
        secciones={[{ ...sinNivel, asignatura: { codigo: "450002", nombre: "A" } }]}
        nivelEsperado={null}
        metaPct={null}
      />,
    );
    const fila = screen.getAllByRole("row")[1];
    expect(within(fila).getByText("2,40")).toBeInTheDocument();
    expect(within(fila).getByText("Sin nivel esperado")).toBeInTheDocument();
    expect(within(fila).getByText("Sin porcentaje")).toBeInTheDocument();
    expect(fila.querySelector("[data-rango]")).toHaveAttribute("data-rango", "ninguno");
  });

  it("una publicada con porcentaje y sin promedio muestra el porcentaje y dice «Sin dato» solo en el promedio", () => {
    render(<TablaPorRango etiqueta="t" secciones={[{ ...seccionDeCelda("413", 4, 5, 80, 3.2, true, []), promedio_nivel: null }]} nivelEsperado={3} metaPct={80} />);
    const fila = screen.getAllByRole("row")[1];
    expect(within(fila).getByText("80,0 %")).toBeInTheDocument();
    expect(within(fila).getByText("Sin dato")).toBeInTheDocument();
  });
});

describe("hallazgo 4 · un PI con calificados y sin logrados dice que falta el nivel esperado, no que no tiene medición", () => {
  it("el detalle de la celda rotula «sin nivel esperado definido» y deja «sin medición» para los PI sin calificados", async () => {
    const g4 = competenciasAmb2026_2.competencias.find((c) => c.codigo === "G4")!;
    const celda = celdaConMediciones(
      "REFUERZO", 4, 5, 80, 3.2, true, [0, 1, 2, 2], { total: 1, publicadas: 1, en_meta: 1, debajo_de_la_meta: 0, sin_dato: 0 },
      [
        { pi: "5.1", logrados: null, calificados: 5, pct_sobre_calificados: null },
        { pi: "5.2", logrados: 0, calificados: 0, pct_sobre_calificados: null },
      ],
      [asignaturaDeCelda("450002", "A", [seccionDeCelda("413", 4, 5, 80, 3.2, true, [])])],
    );
    simularApi({ [R24]: json(200, competenciasCon([{ ...g4, estadios: [celda] }])) });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    await u.click(screen.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO:/ }));
    const panel = screen.getByRole("region", { name: "G4 en REFUERZO, 2026-2" });
    expect(within(panel).getByText("PI 5.1, sin nivel esperado definido")).toBeInTheDocument();
    expect(within(panel).getByText("PI 5.2, sin medición")).toBeInTheDocument();
  });
});

describe("hallazgo 9 · aria-controls solo apunta a un detalle que existe", () => {
  it("la celda cerrada no lleva aria-controls y la abierta lo lleva hacia su detalle", async () => {
    simularApi({ [R24]: json(200, competenciasAmb2026_2) });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", { name: "Matriz de competencias" });
    const cerradas = screen.getAllByRole("button", { name: /^Ver el detalle de/ });
    for (const b of cerradas) expect(b).not.toHaveAttribute("aria-controls");
    await u.click(screen.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO:/ }));
    const abierta = screen.getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO:/ });
    expect(document.getElementById(abierta.getAttribute("aria-controls")!)).not.toBeNull();
    const otras = screen.getAllByRole("button", { name: /^Ver el detalle de/ }).filter((b) => b !== abierta);
    for (const b of otras) expect(b).not.toHaveAttribute("aria-controls");
  });
});
