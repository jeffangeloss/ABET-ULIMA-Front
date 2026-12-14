// Enmienda de J-173 del 2026-12-11 (decisión K6 de notas_spec022/categorias_del_curso.md). La coordinación clasifica la causa y la acción de
// cada PI de P12 con las mismas cuatro casillas, la misma regla de estado y los mismos textos que el profesor en P4 (spec 017). El
// Back acepta y devuelve `categorias_causa` y `categorias_accion` en las rutas 29, 30 y 31 (K2 a K4). Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrirAnalisis,
  accion,
  borradorDe,
  botonDeclarar,
  catalogo,
  causa,
  cuerpoDe,
  cursoConPi,
  declaraEl,
  error409,
  errorJson,
  esperarFormulario,
  guardaVersion,
  OTRA_PESTANA,
  panel,
  pi51,
  escribir,
  salirDe,
  sinCatalogo,
  SIN_CAMBIOS,
  TRES_LISTAS,
} from "./analisis_comun";
import { cursoDeUnaSeccion } from "./comun";

const CAUSA_903 = "La sección 903 recibió el tema con dos semanas de retraso.";
const ACCION_903 = "Adelantar el tema y repasar la base en la primera semana.";
const FALTA_TODO = "Falta clasificar la causa de 5.1 y la acción de 5.1.";
const SIN_CLASIFICACION_422 = "Clasifique la causa y la acción de cada indicador con al menos una categoría.";
const NOMBRES = ["Contenido", "Metodología", "Alumnos", "Articulación curricular"];

const grupo = (campo: "causa" | "acción", pi = "5.1") =>
  within(panel(pi)).getByRole("group", { name: `Categorías de la ${campo} de ${pi}`, hidden: true });
const casilla = (campo: "causa" | "acción", nombre: string, pi = "5.1") =>
  within(grupo(campo, pi)).getByRole("checkbox", { name: nombre, hidden: true }) as HTMLInputElement;
/** Marca una casilla como lo hace la persona: un clic. Sacar el foco del grupo es lo que guarda. */
const marcar = (campo: "causa" | "acción", nombre: string) => fireEvent.click(casilla(campo, nombre));
/** Los nombres de las casillas marcadas de un grupo, en el orden en que están en pantalla. */
const marcadas = (campo: "causa" | "acción", pi = "5.1") =>
  within(grupo(campo, pi))
    .getAllByRole("checkbox", { hidden: true })
    .filter((c) => (c as HTMLInputElement).checked)
    .map((c) => c.closest("label")?.textContent);

/** El texto completo y las dos listas del PI 5.1, para las pruebas que parten de un análisis listo para declarar. */
async function clasificarYEscribir() {
  escribir(causa(), CAUSA_903);
  escribir(accion(), ACCION_903);
  marcar("causa", "Alumnos");
  marcar("acción", "Contenido");
}

describe("K6 · El formulario del análisis del curso clasifica la causa y la acción", () => {
  it("Cada PI trae las cuatro casillas de la causa y las cuatro de la acción, en el orden del catálogo, con su ayuda", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    for (const campo of ["causa", "acción"] as const) {
      const casillas = within(grupo(campo)).getAllByRole("checkbox", { hidden: true });
      expect(casillas.map((c) => c.closest("label")?.textContent)).toEqual(NOMBRES);
      expect(casillas.every((c) => !(c as HTMLInputElement).checked)).toBe(true);
    }
    // La misma ayuda que P4, un disclosure cerrado por grupo, con la ayuda del catálogo de la ruta 29.
    expect(within(panel("5.1")).getAllByText("Ver qué cubre cada categoría")).toHaveLength(2);
    expect(within(panel("5.1")).getAllByText(catalogo[0].ayuda)).toHaveLength(2);
    // Cada casilla se describe con su ayuda, aunque el disclosure esté cerrado.
    const descritaPor = casilla("causa", "Contenido").getAttribute("aria-describedby")!;
    expect(document.getElementById(descritaPor)).toHaveTextContent(catalogo[0].ayuda);
  });

  it("El grupo de la causa va debajo de su campo y el de la acción debajo del suyo", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    const despues = (a: HTMLElement, b: HTMLElement) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(despues(causa(), grupo("causa"))).toBe(true);
    expect(despues(grupo("causa"), accion())).toBe(true);
    expect(despues(accion(), grupo("acción"))).toBe(true);
  });

  it("Marcar las casillas y salir del grupo guarda las listas en el orden del catálogo, no en el que se marcaron", async () => {
    const api = abrirAnalisis(TRES_LISTAS, { put: guardaVersion() });
    await esperarFormulario();
    escribir(causa(), CAUSA_903);
    escribir(accion(), ACCION_903);
    marcar("causa", "Alumnos");
    marcar("causa", "Contenido");
    marcar("acción", "Articulación curricular");
    marcar("acción", "Metodología");
    // Entre una casilla y otra no se guarda nada: el guardado sale al sacar el foco del grupo.
    expect(api.puts()).toHaveLength(0);
    await salirDe(casilla("acción", "Metodología"));
    expect(api.puts()).toHaveLength(1);
    expect(cuerpoDe(api.puts()[0])).toEqual({
      version: 0,
      indicadores: [
        {
          pi: "5.1",
          tipo: "OPORTUNIDAD_MEJORA",
          causa: CAUSA_903,
          accion: ACCION_903,
          categorias_causa: ["CONTENIDO", "ALUMNOS"],
          categorias_accion: ["METODOLOGIA", "ARTICULACION_CURRICULAR"],
        },
      ],
    });
  });

  it("Un PI sin marcar viaja con las dos listas vacías, nunca sin las claves (el borrador admite una lista llena y la otra no)", async () => {
    const api = abrirAnalisis(TRES_LISTAS, { put: guardaVersion() });
    await esperarFormulario();
    escribir(causa(), CAUSA_903);
    marcar("causa", "Metodología");
    await salirDe(causa());
    expect(cuerpoDe(api.puts()[0]).indicadores).toEqual([
      { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: CAUSA_903, accion: null, categorias_causa: ["METODOLOGIA"], categorias_accion: [] },
    ]);
  });

  it("El borrador de la ruta 29 trae las casillas marcadas y las conserva al volver a guardar", async () => {
    const borrador = borradorDe(2, CAUSA_903, ACCION_903, "5.1", pi51.tipo, {
      categorias_causa: ["ALUMNOS", "CONTENIDO"],
      categorias_accion: ["METODOLOGIA"],
    });
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador }, { put: guardaVersion() });
    await esperarFormulario();
    // Aunque el Back las mande en otro orden, la pantalla las muestra en el del catálogo.
    expect(marcadas("causa")).toEqual(["Contenido", "Alumnos"]);
    expect(marcadas("acción")).toEqual(["Metodología"]);
    marcar("acción", "Alumnos");
    await salirDe(casilla("acción", "Alumnos"));
    expect(cuerpoDe(api.puts()[0])).toEqual({
      version: 2,
      indicadores: [
        {
          pi: "5.1",
          tipo: "OPORTUNIDAD_MEJORA",
          causa: CAUSA_903,
          accion: ACCION_903,
          categorias_causa: ["CONTENIDO", "ALUMNOS"],
          categorias_accion: ["METODOLOGIA", "ALUMNOS"],
        },
      ],
    });
  });

  it("«Usar el texto guardado» de un 409 trae también las categorías del borrador vigente", async () => {
    const vigente = borradorDe(3, "Texto de la otra pestaña.", "Acción de la otra pestaña.", "5.1", pi51.tipo, {
      categorias_causa: ["ARTICULACION_CURRICULAR"],
      categorias_accion: ["CONTENIDO"],
    });
    abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(2, null, null) }, { put: error409(OTRA_PESTANA, vigente) });
    await esperarFormulario();
    escribir(causa(), "Texto de esta pantalla.");
    marcar("causa", "Alumnos");
    await salirDe(causa());
    fireEvent.click(await screen.findByRole("button", { name: "Usar el texto guardado" }));
    expect(causa()).toHaveValue("Texto de la otra pestaña.");
    expect(marcadas("causa")).toEqual(["Articulación curricular"]);
    expect(marcadas("acción")).toEqual(["Contenido"]);
  });

  it("Un Back anterior, sin el catálogo en la ruta 29, no pinta casillas ni manda las claves de categorías", async () => {
    const api = abrirAnalisis(sinCatalogo(TRES_LISTAS), { put: guardaVersion() });
    await esperarFormulario();
    expect(screen.queryAllByRole("checkbox")).toEqual([]);
    escribir(causa(), CAUSA_903);
    await salirDe(causa());
    expect(JSON.stringify(cuerpoDe(api.puts()[0]))).not.toContain("categorias");
  });
});

// Los tres escenarios @delegado_a_vitest de la enmienda de J-173 en p12_ayuda_y_analisis.feature, con su título exacto (T357 y T360).
describe("K6 · Escenarios de p12_ayuda_y_analisis.feature", () => {
  it("Marcar categorías en la causa y en la acción las manda en el PUT, en el orden del catálogo", async () => {
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(1, null, null) }, { put: guardaVersion() });
    await esperarFormulario();
    marcar("causa", "Alumnos");
    marcar("causa", "Contenido");
    marcar("acción", "Metodología");
    await salirDe(casilla("acción", "Metodología"));
    expect(api.puts()).toHaveLength(1);
    const cuerpo = cuerpoDe(api.puts()[0]) as { version: number; indicadores: Record<string, unknown>[] };
    expect(cuerpo.version).toBe(1);
    const [pi] = cuerpo.indicadores.filter((i) => i.pi === "5.1");
    expect(pi.categorias_causa).toEqual(["CONTENIDO", "ALUMNOS"]);
    expect(pi.categorias_accion).toEqual(["METODOLOGIA"]);
    await waitFor(() => expect(marcadas("causa")).toEqual(["Contenido", "Alumnos"]));
    expect(marcadas("acción")).toEqual(["Metodología"]);
  });

  it("El formulario muestra marcadas las categorías que trae la ruta 29 en el borrador", async () => {
    const borrador = borradorDe(2, null, null, "5.1", pi51.tipo, {
      categorias_causa: ["CONTENIDO", "ALUMNOS"],
      categorias_accion: ["METODOLOGIA"],
    });
    abrirAnalisis({ ...TRES_LISTAS, borrador });
    await esperarFormulario();
    expect(marcadas("causa")).toEqual(["Contenido", "Alumnos"]);
    expect(marcadas("acción")).toEqual(["Metodología"]);
    const sinMarcar = (campo: "causa" | "acción") =>
      within(grupo(campo))
        .getAllByRole("checkbox", { hidden: true })
        .filter((c) => !(c as HTMLInputElement).checked)
        .map((c) => c.closest("label")?.textContent);
    expect(sinMarcar("causa")).toEqual(["Metodología", "Articulación curricular"]);
    expect(sinMarcar("acción")).toEqual(["Contenido", "Alumnos", "Articulación curricular"]);
  });

  it.each([
    { marcadas: "ninguna categoría marcada", clics: [] as ["causa" | "acción", string][] },
    { marcadas: "solo Contenido marcado en la causa", clics: [["causa", "Contenido"]] as ["causa" | "acción", string][] },
    { marcadas: "solo Metodología marcada en la acción", clics: [["acción", "Metodología"]] as ["causa" | "acción", string][] },
  ])(
    "La pestaña de un PI queda «Pendiente» mientras falte una categoría y el botón de declarar sigue deshabilitado ($marcadas)",
    async ({ clics }) => {
      const api = abrirAnalisis(cursoConPi([pi51, { ...pi51, pi: "5.2" }]), {
        put: guardaVersion(),
        post: declaraEl("2026-12-10T19:40:00Z"),
      });
      await esperarFormulario();
      escribir(causa("5.1"), "Falta práctica guiada en clase.");
      escribir(accion("5.1"), "Agregar dos talleres de práctica.");
      for (const [campo, nombre] of clics) marcar(campo, nombre);
      expect(screen.getByRole("tab", { name: /^5\.1/ }).textContent).toMatch(/Pendiente$/);
      expect(botonDeclarar()).toBeDisabled();
      fireEvent.click(botonDeclarar());
      expect(screen.queryAllByRole("alert").filter((a) => (a.textContent ?? "").trim() !== "")).toEqual([]);
      expect(api.posts()).toHaveLength(0);
    },
  );
});

describe("K6 · Una pestaña está Pendiente mientras falte texto o categoría, como en P4", () => {
  const pi52 = { ...pi51, pi: "5.2" };
  const estadoDe = (pi: string) => screen.getByRole("tab", { name: new RegExp(`^${pi}`) }).textContent;

  it("Con los dos textos y sin categorías el PI sigue Pendiente y el botón no se habilita", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    escribir(causa(), CAUSA_903);
    escribir(accion(), ACCION_903);
    expect(botonDeclarar()).toBeDisabled();
    // Una sola lista llena no alcanza.
    marcar("causa", "Alumnos");
    expect(botonDeclarar()).toBeDisabled();
    marcar("acción", "Contenido");
    expect(botonDeclarar()).toBeEnabled();
  });

  it("La pestaña dice Pendiente con un texto o una categoría de menos y Completo cuando están los cuatro", async () => {
    abrirAnalisis(cursoConPi([pi51, pi52]));
    await esperarFormulario();
    expect(estadoDe("5.1")).toMatch(/Pendiente$/);
    escribir(causa("5.1"), CAUSA_903);
    escribir(accion("5.1"), ACCION_903);
    marcar("causa", "Alumnos");
    expect(estadoDe("5.1")).toMatch(/Pendiente$/);
    marcar("acción", "Contenido");
    expect(estadoDe("5.1")).toMatch(/Completo$/);
    // Quitar la última categoría de una lista la vuelve a dejar Pendiente, y el otro PI no cambia.
    marcar("acción", "Contenido");
    expect(estadoDe("5.1")).toMatch(/Pendiente$/);
    expect(estadoDe("5.2")).toMatch(/Pendiente$/);
  });

  it("La región de estado nombra lo que falta de texto y de clasificación, y se vacía al completarlo", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    const region = document.querySelector<HTMLElement>("[data-componente='lo-que-falta']")!;
    expect(region).toHaveAttribute("role", "status");
    expect(region).toHaveTextContent("Falta escribir la causa de 5.1 y la acción de 5.1.");
    expect(region).toHaveTextContent(FALTA_TODO);
    escribir(causa(), CAUSA_903);
    escribir(accion(), ACCION_903);
    expect(region).not.toHaveTextContent("Falta escribir");
    expect(region).toHaveTextContent(FALTA_TODO);
    marcar("causa", "Alumnos");
    expect(region).toHaveTextContent("Falta clasificar la acción de 5.1.");
    marcar("acción", "Contenido");
    expect(region.textContent).toBe("");
  });
});

describe("K6 · El 422 de la ruta 31 y lo declarado", () => {
  it("El 422 de falta de clasificación se muestra junto al formulario sin perder el texto ni las casillas", async () => {
    const api = abrirAnalisis(TRES_LISTAS, {
      put: guardaVersion(),
      post: errorJson(422, SIN_CLASIFICACION_422),
    });
    await esperarFormulario();
    await clasificarYEscribir();
    fireEvent.click(botonDeclarar());
    const mensaje = await screen.findByText(SIN_CLASIFICACION_422);
    expect(mensaje.closest("[role='alert']")).not.toBeNull();
    expect(api.posts()).toHaveLength(1);
    // El mensaje queda junto al botón, y los textos y las casillas siguen como estaban.
    expect(botonDeclarar().compareDocumentPosition(mensaje) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(causa()).toHaveValue(CAUSA_903);
    expect(accion()).toHaveValue(ACCION_903);
    expect(marcadas("causa")).toEqual(["Alumnos"]);
    expect(marcadas("acción")).toEqual(["Contenido"]);
    expect(botonDeclarar()).toBeEnabled();
  });

  it("Declarar envía antes el guardado con las listas y después la versión que quedó guardada", async () => {
    const api = abrirAnalisis(TRES_LISTAS, { put: guardaVersion(), post: declaraEl("2026-12-11T15:00:00Z") });
    await esperarFormulario();
    await clasificarYEscribir();
    fireEvent.click(botonDeclarar());
    await waitFor(() => expect(api.posts()).toHaveLength(1));
    expect(api.puts()).toHaveLength(1);
    expect(cuerpoDe(api.puts()[0])).toMatchObject({
      indicadores: [{ categorias_causa: ["ALUMNOS"], categorias_accion: ["CONTENIDO"] }],
    });
    expect(cuerpoDe(api.posts()[0])).toEqual({ version: 1 });
  });

  it("Lo declarado muestra las categorías con las insignias de la ayuda, y «Sin clasificar» si las dos listas están vacías", async () => {
    const declaracion = {
      declarada_en: "2026-12-10T19:32:00Z",
      indicadores: [
        {
          pi: "5.1",
          tipo: "OPORTUNIDAD_MEJORA" as const,
          causa: CAUSA_903,
          accion: ACCION_903,
          categorias_causa: ["ALUMNOS" as const, "CONTENIDO" as const],
          categorias_accion: ["METODOLOGIA" as const],
        },
      ],
    };
    abrirAnalisis({ ...TRES_LISTAS, declaracion, borrador: borradorDe(2, CAUSA_903, ACCION_903) });
    await esperarFormulario();
    const declaradas = within(panel("5.1")).getByRole("group", { name: "Categorías declaradas de 5.1", hidden: true });
    expect(within(declaradas).getByText("Causa")).toBeInTheDocument();
    // Las insignias salen en el orden del Back y con el nombre escrito, como en P4.
    expect(within(declaradas).getAllByRole("listitem").map((i) => i.textContent)).toEqual(["Alumnos", "Contenido", "Metodología"]);
  });

  it("Una declaración anterior a las categorías, con las dos listas vacías, dice «Sin clasificar» una sola vez", async () => {
    const declaracion = {
      declarada_en: "2026-12-10T19:32:00Z",
      indicadores: [
        { pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA_903, accion: ACCION_903, categorias_causa: [], categorias_accion: [] },
      ],
    };
    abrirAnalisis({ ...TRES_LISTAS, declaracion });
    await esperarFormulario();
    const declaradas = within(panel("5.1")).getByRole("group", { name: "Categorías declaradas de 5.1", hidden: true });
    expect(within(declaradas).getAllByText("Sin clasificar")).toHaveLength(1);
  });

  it("Sin las listas en la declaración (un Back anterior) no aparece el grupo de categorías declaradas", async () => {
    const declaracion = {
      declarada_en: "2026-12-10T19:32:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA_903, accion: ACCION_903 }],
    };
    abrirAnalisis({ ...TRES_LISTAS, declaracion });
    await esperarFormulario();
    expect(within(panel("5.1")).queryByRole("group", { name: "Categorías declaradas de 5.1", hidden: true })).toBeNull();
  });

  it("Cambiar solo una categoría después de declarar avisa que el R-18 sale con la declaración anterior", async () => {
    const lista = { categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const] };
    const declaracion = {
      declarada_en: "2026-12-10T19:32:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA_903, accion: ACCION_903, ...lista }],
    };
    // El borrador que trae la ruta 29 ya difiere de lo declarado solo en la lista de la acción.
    const borrador = borradorDe(2, CAUSA_903, ACCION_903, "5.1", pi51.tipo, { ...lista, categorias_accion: ["METODOLOGIA"] });
    abrirAnalisis({ ...TRES_LISTAS, declaracion, borrador });
    await esperarFormulario();
    expect(screen.getByText(SIN_CAMBIOS)).toBeInTheDocument();
  });

  it("Lo que el borrador y la declaración dicen igual, con las mismas listas, no avisa de cambios sin declarar", async () => {
    const lista = { categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const] };
    const declaracion = {
      declarada_en: "2026-12-10T19:32:00Z",
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA_903, accion: ACCION_903, ...lista }],
    };
    abrirAnalisis({ ...TRES_LISTAS, declaracion, borrador: borradorDe(2, CAUSA_903, ACCION_903, "5.1", pi51.tipo, lista) });
    await esperarFormulario();
    expect(screen.queryByText(SIN_CAMBIOS)).toBeNull();
  });
});

describe("K4 · La lectura del análisis del curso", () => {
  it("Una cuenta sin permiso consulta las categorías del R-17 de la única sección", async () => {
    abrirAnalisis({ ...cursoDeUnaSeccion, puede_editar: false }, {}, { asignatura: "999002" });
    await screen.findByRole("heading", { level: 2, name: "Análisis por indicador" });
    const bloque = within(panel("5.1"));
    expect(bloque.getByRole("list", { name: "Categorías de la causa de la sección 901" })).toHaveTextContent("Metodología");
    expect(bloque.getByRole("list", { name: "Categorías de la acción de la sección 901" })).toHaveTextContent("Metodología");
    expect(screen.queryAllByRole("checkbox")).toEqual([]);
    expect(screen.queryAllByRole("textbox")).toEqual([]);
  });

  it("Una cuenta sin permiso lee la ayuda y los conteos, sin casillas", async () => {
    abrirAnalisis({ ...TRES_LISTAS, puede_editar: false });
    await screen.findByRole("heading", { level: 2, name: "Análisis por indicador" });
    expect(screen.queryAllByRole("checkbox")).toEqual([]);
    expect(within(panel("5.1")).getAllByRole("list", { name: /^Categorías de la causa de la sección/ })).toHaveLength(3);
  });
});
