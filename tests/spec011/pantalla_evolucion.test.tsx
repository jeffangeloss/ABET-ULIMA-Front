import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EvolucionCurso } from "../../src/pantallas/EvolucionCurso";
import type { CursosDelResumen } from "../../src/servicios/tipos";
import { json, simularApi, type Respuesta } from "../ayudas";
import { cursosDeQuimica } from "../respuestas";
import {
  evolucion5643,
  evolucion5643Filtrada,
  evolucion5643SinCifras,
  evolucionCon,
  periodo2025_1,
  periodo2025_2,
  periodo2026_1,
  PROFESOR_701,
} from "../respuestas_evolucion";

// Escenarios @delegado_a_vitest de US-101 en specs/011-historico-y-competencias/aceptacion/pantalla_evolucion_del_curso.feature
// del Back: el filtro «Profesor», la carga, los vacíos y los errores de P9, y el selector «Curso». La respuesta simulada es la del
// primer escenario de evolucion_del_curso.feature. La navegación por el menú y por los enlaces está en navegacion_evolucion.test.tsx.

const CURSOS = "GET /api/resumen-curso/cursos?periodo=2026-1";
const TODOS = "GET /api/resumen-curso/evolucion?asignatura=5643";
const FILTRADA = `${TODOS}&profesor=Profesor+Inventado+Setecientos+Uno`;
const SIN_RED = new Error("sin red");

const cursosDeLaCarrera: CursosDelResumen = {
  periodo: "2026-2",
  cursos: [
    { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" },
    { codigo: "450010", nombre: "Gestión Sostenible de Residuos" },
    { codigo: "5674", nombre: "Curso Inventado Cinco Seis" },
    { codigo: "6511", nombre: "Curso Inventado Seis Cinco" },
  ],
};

function abrir(props: Partial<React.ComponentProps<typeof EvolucionCurso>> = {}) {
  return render(<EvolucionCurso periodo="2026-1" asignaturaInicial="5643" {...props} />);
}

const filtro = () => screen.getByRole("combobox", { name: "Profesor" }) as HTMLSelectElement;

describe("US-101 · P9 pide la ruta 23 y la escribe", () => {
  it("P9 muestra la espera, enfoca el título y después las cifras con la línea del curso", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: json(200, evolucion5643) });
    abrir();
    expect(screen.getByRole("heading", { level: 1, name: "Evolución del curso" })).toHaveFocus();
    expect(document.querySelector("[data-componente='espera']")).toHaveTextContent("Cargando la evolución del curso…");
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(screen.queryByText("Cargando la evolución del curso…")).toBeNull();
    expect(screen.getByText("5643 Química General, todos los periodos de su cuenta")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "PI 6.1 del SO 6" })).toBeInTheDocument();
    // La ruta 21 trae un solo curso, así que no hay selector «Curso».
    expect(screen.queryByRole("combobox", { name: "Curso" })).toBeNull();
  });

  it("Un curso sin nombre se nombra solo por su código", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: json(200, { ...evolucion5643, asignatura: { codigo: "5643", nombre: null } }) });
    abrir();
    expect(await screen.findByText("5643, todos los periodos de su cuenta")).toBeInTheDocument();
  });

  it("Sin periodo elegido en la cabecera lo dice y no pide nada", () => {
    const { llamadas } = simularApi({});
    render(<EvolucionCurso periodo={undefined} asignaturaInicial="5643" />);
    expect(screen.getByText("Elija un periodo para ver la evolución del curso.")).toBeInTheDocument();
    expect(llamadas).toEqual([]);
  });

  it("Sin curso en el fragmento toma el primero de la ruta 21 y sin cursos lo dice con texto", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: json(200, evolucion5643) });
    const { unmount } = render(<EvolucionCurso periodo="2026-1" />);
    expect(await screen.findByText("5643 Química General, todos los periodos de su cuenta")).toBeInTheDocument();
    unmount();
    const { llamadas } = simularApi({ [CURSOS]: json(200, { periodo: "2026-1", cursos: [] }) });
    render(<EvolucionCurso periodo="2026-1" />);
    expect(await screen.findByText("No hay cursos con plan de medición en este periodo para su cuenta.")).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toEqual([CURSOS]);
  });

  it("Un curso sin cifras en ningún periodo lo dice con texto y sin selector de profesor", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: json(200, { ...evolucion5643SinCifras, profesores: [] }) });
    abrir();
    expect(await screen.findByText("No hay cifras de este curso en los periodos de su cuenta.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Profesor" })).toBeNull();
    expect(document.querySelector("figure")).toBeNull();
  });
});

describe("US-101 · P9 filtra gráficos y tabla por profesor", () => {
  it("P9 ofrece «Todos» y los profesores de la raíz en el orden de la API, sin el nombre de los alumnos", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: json(200, evolucion5643) });
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    expect(within(filtro()).getAllByRole("option").map((o) => o.textContent)).toEqual(["Todos", ...evolucion5643.profesores]);
    expect(filtro().value).toBe("");
    expect(filtro().className).toContain("sm:max-w-md");
  });

  it("P9 filtra gráficos y tabla por profesor y al volver a «Todos» pide la evolución sin el parámetro", async () => {
    const { llamadas } = simularApi({
      [CURSOS]: json(200, cursosDeQuimica),
      [TODOS]: json(200, evolucion5643),
      [FILTRADA]: json(200, evolucion5643Filtrada),
    });
    const u = userEvent.setup();
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    await u.selectOptions(filtro(), PROFESOR_701);
    // Con el filtro, la fila de 2025-2 pasa a 3 de 4 alumnos y las otras dos filas desaparecen.
    expect(await screen.findByText("3 de 4 alumnos en el nivel esperado o superior (75,0 %)")).toBeInTheDocument();
    expect(screen.queryByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["2025-2"]);
    const area = screen.getByRole("figure", { name: /Promedio de calificación por periodo/ });
    expect(Array.from(area.querySelectorAll("svg [data-valor]"), (n) => n.textContent)).toEqual(["2,75"]);
    const barras = screen.getByRole("figure", { name: /Alumnos aprobados y desaprobados/ });
    expect(Array.from(barras.querySelectorAll("svg [data-valor]"), (n) => n.textContent)).toEqual(["3", "1"]);
    expect(llamadas.map((l) => l.clave)).toEqual([CURSOS, TODOS, FILTRADA]);
    // El selector sigue con las opciones de antes del filtro y con el valor elegido, sin desmontarse.
    expect(within(filtro()).getAllByRole("option")).toHaveLength(5);
    expect(filtro().value).toBe(PROFESOR_701);
    // El detalle del periodo trae la sección filtrada con sus dos profesores.
    await u.click(screen.getByText("Secciones de 2025-2 (1)"));
    const tabla = screen.getByRole("region", { name: "Secciones de 2025-2 del PI 6.1" });
    expect(within(tabla).getAllByRole("rowheader").map((h) => h.textContent)).toEqual(["701"]);
    expect(within(tabla).getByText(/Profesora Inventada Setecientos Cero y Profesor Inventado Setecientos Uno/)).toBeInTheDocument();
    // Al volver a «Todos» pide la evolución sin el parámetro profesor.
    await u.selectOptions(filtro(), "Todos");
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toEqual([CURSOS, TODOS, FILTRADA, TODOS]);
  });

  it("El selector conserva el foco mientras llega la respuesta y la espera reemplaza solo los gráficos y la lista", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({
      [CURSOS]: json(200, cursosDeQuimica),
      [TODOS]: json(200, evolucion5643),
      [FILTRADA]: () => new Promise<Respuesta>((r) => (soltar = r)),
    });
    const u = userEvent.setup();
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    const antes = filtro();
    await u.selectOptions(antes, PROFESOR_701);
    expect(await screen.findByText("Cargando la evolución del curso…")).toBeInTheDocument();
    expect(document.querySelector("figure")).toBeNull();
    expect(filtro()).toBe(antes);
    expect(antes).toHaveFocus();
    expect(screen.getByText("5643 Química General, todos los periodos de su cuenta")).toBeInTheDocument();
    soltar(json(200, evolucion5643Filtrada));
    expect(await screen.findByText("3 de 4 alumnos en el nivel esperado o superior (75,0 %)")).toBeInTheDocument();
    expect(filtro()).toBe(antes);
    expect(antes).toHaveFocus();
  });

  it("Un párrafo de estado que existe desde el primer dibujo dice con qué filtro se actualizaron las cifras", async () => {
    simularApi({
      [CURSOS]: json(200, cursosDeQuimica),
      [TODOS]: json(200, evolucion5643),
      [FILTRADA]: json(200, evolucion5643Filtrada),
    });
    const u = userEvent.setup();
    abrir();
    const aviso = document.querySelector("[data-componente='cifras-actualizadas']") as HTMLElement;
    expect(aviso).toHaveAttribute("role", "status");
    expect(aviso).toHaveClass("sr-only");
    expect(aviso).toBeEmptyDOMElement();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    // La primera carga no es un cambio de filtro.
    expect(aviso).toBeEmptyDOMElement();
    await u.selectOptions(filtro(), PROFESOR_701);
    await waitFor(() => expect(aviso).toHaveTextContent("Cifras actualizadas para Profesor Inventado Setecientos Uno."));
    await u.selectOptions(filtro(), "Todos");
    await waitFor(() => expect(aviso).toHaveTextContent("Cifras actualizadas para Todos."));
  });

  it("Un profesor sin cifras lo dice con texto y deja el selector para volver a «Todos»", async () => {
    simularApi({
      [CURSOS]: json(200, cursosDeQuimica),
      [TODOS]: json(200, evolucion5643),
      [FILTRADA]: json(200, evolucion5643SinCifras),
    });
    const u = userEvent.setup();
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    await u.selectOptions(filtro(), PROFESOR_701);
    expect(await screen.findByText("No hay cifras de este curso para el profesor elegido.")).toBeInTheDocument();
    expect(screen.queryByText("No hay cifras de este curso en los periodos de su cuenta.")).toBeNull();
    expect(within(filtro()).getAllByRole("option")).toHaveLength(5);
  });

  it("Una respuesta tardía de un filtro anterior no pisa la del filtro vigente", async () => {
    let soltar: (r: Respuesta) => void = () => undefined;
    simularApi({
      [CURSOS]: json(200, cursosDeQuimica),
      [TODOS]: json(200, evolucion5643),
      [FILTRADA]: () => new Promise<Respuesta>((r) => (soltar = r)),
    });
    const u = userEvent.setup();
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    await u.selectOptions(filtro(), PROFESOR_701);
    await u.selectOptions(filtro(), "Todos");
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    soltar(json(200, evolucion5643Filtrada));
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(screen.queryByText("3 de 4 alumnos en el nivel esperado o superior (75,0 %)")).toBeNull();
  });
});

describe("US-101 · P9 escribe los errores de la ruta 23 sin reescribirlos", () => {
  it.each([
    { estado: 422, detail: "El nombre del profesor no es válido." },
    { estado: 403, detail: "Esta página es de la Coordinación." },
    { estado: 422, detail: "La asignatura no tiene la forma de un código de 4 o 6 cifras." },
  ])("un $estado escribe su detail ($detail) y conserva el selector para volver a «Todos»", async ({ estado, detail }) => {
    simularApi({
      [CURSOS]: json(200, cursosDeQuimica),
      [TODOS]: json(200, evolucion5643),
      [FILTRADA]: json(estado, { detail }),
    });
    const u = userEvent.setup();
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    await u.selectOptions(filtro(), PROFESOR_701);
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(filtro()).toBeInTheDocument();
    expect(document.querySelector("figure")).toBeNull();
    await u.selectOptions(filtro(), "Todos");
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Sin red, o con una respuesta que no es JSON, escribe «El servicio no respondió. Intente de nuevo.» y no ofrece reintento", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: () => { throw SIN_RED; } });
    const { unmount } = abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: { status: 200, texto: "<html></html>" } });
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
  });

  it("Sin curso en el fragmento y con la ruta 21 en error, P9 muestra ese error", async () => {
    simularApi({ [CURSOS]: json(403, { detail: "Esta página es de la Coordinación." }) });
    render(<EvolucionCurso periodo="2026-1" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Esta página es de la Coordinación.");
  });

  it("Con el curso del fragmento, la ruta 21 en error no detiene a P9, que sigue sin selector «Curso»", async () => {
    simularApi({ [CURSOS]: json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }), [TODOS]: json(200, evolucion5643) });
    abrir();
    expect(await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Curso" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("US-101 · La coordinación de la carrera elige el curso de la evolución", () => {
  it("La coordinación de la carrera elige el curso de la evolución", async () => {
    const alCambiarCurso = vi.fn();
    simularApi({
      "GET /api/resumen-curso/cursos?periodo=2026-2": json(200, cursosDeLaCarrera),
      "GET /api/resumen-curso/evolucion?asignatura=450002": json(200, { ...evolucion5643, asignatura: { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" } }),
    });
    const u = userEvent.setup();
    render(<EvolucionCurso periodo="2026-2" asignaturaInicial="450002" alCambiarCurso={alCambiarCurso} />);
    const selector = (await screen.findByRole("combobox", { name: "Curso" })) as HTMLSelectElement;
    expect(within(selector).getAllByRole<HTMLOptionElement>("option").map((o) => o.value)).toEqual(["450002", "450010", "5674", "6511"]);
    await u.selectOptions(selector, "6511");
    expect(alCambiarCurso).toHaveBeenCalledWith("6511");
  });

  it("Sin dirección que cambiar, elegir otro curso pide su evolución y vuelve a «Todos» los profesores", async () => {
    const { llamadas } = simularApi({
      "GET /api/resumen-curso/cursos?periodo=2026-2": json(200, cursosDeLaCarrera),
      "GET /api/resumen-curso/evolucion?asignatura=450002": json(200, { ...evolucion5643, asignatura: { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" } }),
      "GET /api/resumen-curso/evolucion?asignatura=450002&profesor=Profesor+Inventado+Setecientos+Uno": json(200, evolucion5643Filtrada),
      "GET /api/resumen-curso/evolucion?asignatura=6511": json(200, { ...evolucionCon([periodo2026_1, periodo2025_2, periodo2025_1]), asignatura: { codigo: "6511", nombre: "Curso Inventado Seis Cinco" } }),
    });
    const u = userEvent.setup();
    render(<EvolucionCurso periodo="2026-2" />);
    await screen.findByText("450002 Principios de Ingeniería Sostenible, todos los periodos de su cuenta");
    await u.selectOptions(filtro(), PROFESOR_701);
    await screen.findByText("3 de 4 alumnos en el nivel esperado o superior (75,0 %)");
    await u.selectOptions(screen.getByRole("combobox", { name: "Curso" }), "6511");
    expect(await screen.findByText("6511 Curso Inventado Seis Cinco, todos los periodos de su cuenta")).toBeInTheDocument();
    expect(filtro().value).toBe("");
    expect(llamadas.at(-1)?.clave).toBe("GET /api/resumen-curso/evolucion?asignatura=6511");
  });

  it("coordinador.quimica@example.invalid, con la ruta 21 de 2026-1 solo con 5643, no ve el selector «Curso»", async () => {
    simularApi({ [CURSOS]: json(200, cursosDeQuimica), [TODOS]: json(200, evolucion5643) });
    abrir();
    await screen.findByText("12 de 15 alumnos en el nivel esperado o superior (80,0 %)");
    expect(screen.queryByRole("combobox", { name: "Curso" })).toBeNull();
    expect(screen.getByRole("combobox", { name: "Profesor" })).toBeInTheDocument();
  });
});
