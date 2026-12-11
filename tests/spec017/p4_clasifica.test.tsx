// Escenarios @delegado_a_vitest de US-148 y US-149 en specs/017-clasificacion-y-sintesis/aceptacion/p4_clasifica.feature
// del Back. Cada «it» lleva el título exacto del escenario. El escenario @playwright de 375 px vive en
// e2e/clasificacion_p4.spec.ts, y el de los humos en e2e/comun.ts.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { json } from "../ayudas";
import {
  borradorDe,
  catalogo,
  declaracionDe,
  indicadores410,
  mejoraVacia,
  mejoraVaciaConCatalogo,
  textos410,
  type Clasificaciones,
} from "../respuestas_mejora";
import { analisis, bloque as bloqueDelPi, casilla, grupo, GUARDADO, montar, NOMBRES, puts } from "./comun";

function bloque(region: HTMLElement, pi: string) {
  const tab = within(region).queryByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
  if (tab) fireEvent.click(tab);
  return bloqueDelPi(region, pi);
}

const TODAS: Clasificaciones = {
  "5.1": { categorias_causa: ["ALUMNOS"], categorias_accion: ["CONTENIDO", "METODOLOGIA"] },
  "5.2": { categorias_causa: ["METODOLOGIA"], categorias_accion: ["METODOLOGIA"] },
  "5.3": { categorias_causa: ["ALUMNOS"], categorias_accion: ["ARTICULACION_CURRICULAR"] },
};
const FALTA_ACCION_53: Clasificaciones = { ...TODAS, "5.3": { categorias_causa: ["ALUMNOS"], categorias_accion: [] } };
const SIN_CLASIFICAR: Clasificaciones = {};
const MSG_422 = "Clasifique la causa y la acción de cada indicador con al menos una categoría.";

afterEach(() => {
  vi.useRealTimers();
});

describe("US-148 · P4 muestra las casillas de categoría con su ayuda y exige clasificar para declarar", () => {
  it("P4 muestra por campo un grupo de casillas con la ayuda de cada categoría", async () => {
    montar({ mejora: { ...mejoraVaciaConCatalogo, borrador: borradorDe(indicadores410, textos410, 3, SIN_CLASIFICAR) } });
    const region = await analisis();
    const b = bloque(region, "5.1");
    for (const campo of ["causa", "acción"] as const) {
      const g = grupo(b, campo, "5.1");
      // El grupo es un fieldset con su legend, y su nombre no usa los rótulos de los campos de texto.
      expect(g.tagName).toBe("FIELDSET");
      expect(g.querySelector("legend")).toHaveTextContent(`Categorías de la ${campo} de 5.1`);
      expect(g.querySelector("legend")).not.toHaveTextContent(/Causa probable|Acción de mejora/);
      const casillas = within(g).getAllByRole("checkbox");
      // Cada casilla deja visible solo su nombre: la ayuda no vive en su etiqueta.
      expect(casillas.map((c) => (c as HTMLInputElement).labels?.[0]?.textContent)).toEqual(NOMBRES);
      // Debajo de la leyenda va un disclosure cerrado, y la ayuda vive en su description list, en el orden del catálogo.
      const detalles = g.querySelector("details")!;
      expect(g.children[0].tagName).toBe("LEGEND");
      expect(g.children[1]).toBe(detalles);
      expect(detalles).not.toHaveAttribute("open");
      expect(detalles.querySelector("summary")).toHaveTextContent("Ver qué cubre cada categoría");
      const terminos = Array.from(detalles.querySelectorAll("dt"));
      const definiciones = Array.from(detalles.querySelectorAll("dd"));
      expect(terminos.map((t) => t.textContent)).toEqual(NOMBRES);
      expect(definiciones.map((d) => d.textContent)).toEqual(catalogo.map((c) => c.ayuda));
      casillas.forEach((c, i) => {
        // La ayuda llega por aria-describedby al dd, con el disclosure cerrado: la descripción accesible incluye el nodo oculto.
        expect(c.getAttribute("aria-describedby")).toBe(definiciones[i].id);
        expect(c).toHaveAccessibleDescription(catalogo[i].ayuda);
        // Ninguna viene marcada si la respuesta trae las listas vacías.
        expect(c).not.toBeChecked();
      });
    }
    // Los dos campos de texto siguen con su rótulo propio y una sola coincidencia.
    expect(within(b).getByLabelText("Causa probable")).toBeInstanceOf(HTMLTextAreaElement);
    expect(within(b).getByLabelText("Acción de mejora")).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("El teclado recorre cada grupo en el orden leyenda, resumen y cuatro casillas", async () => {
    montar();
    const u = userEvent.setup();
    const region = await analisis();
    const b = bloque(region, "5.1");
    const g = grupo(b, "causa", "5.1");
    await u.click(within(b).getByLabelText("Causa probable"));
    await u.tab();
    expect(g.querySelector("summary")).toHaveFocus();
    for (const nombre of NOMBRES) {
      await u.tab();
      expect(casilla(g, nombre)).toHaveFocus();
    }
    await u.tab();
    expect(within(b).getByLabelText("Acción de mejora")).toHaveFocus();
  });

  it("Marcar casillas guarda las categorías con el texto en el mismo PUT", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { llamadas } = montar({ rutas: { "PUT /api/cargas/7/mejora/borrador": json(200, GUARDADO) } });
    const region = await analisis();
    const b = bloque(region, "5.1");
    fireEvent.change(within(b).getByLabelText("Causa probable"), { target: { value: textos410["5.1"].causa } });
    fireEvent.change(within(b).getByLabelText("Acción de mejora"), { target: { value: textos410["5.1"].accion } });
    fireEvent.click(casilla(grupo(b, "causa", "5.1"), "Alumnos"));
    // Se marcan en el orden «Metodología» y «Contenido», y el cuerpo las lleva en el orden del catálogo.
    fireEvent.click(casilla(grupo(b, "acción", "5.1"), "Metodología"));
    fireEvent.click(casilla(grupo(b, "acción", "5.1"), "Contenido"));
    expect(puts(llamadas)).toHaveLength(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    await waitFor(() => expect(puts(llamadas)).toHaveLength(1));
    const [cuerpo] = puts(llamadas);
    expect(cuerpo.indicadores[0]).toEqual({
      pi: "5.1",
      tipo: "OPORTUNIDAD_MEJORA",
      causa: textos410["5.1"].causa,
      accion: textos410["5.1"].accion,
      categorias_causa: ["ALUMNOS"],
      categorias_accion: ["CONTENIDO", "METODOLOGIA"],
    });
    // Lo que no debe pasar: ninguna clave fuera del contrato y las listas de los PI que no se tocaron, vacías.
    for (const r of cuerpo.indicadores) expect(Object.keys(r).sort()).toEqual(["accion", "categorias_accion", "categorias_causa", "causa", "pi", "tipo"]);
    expect(cuerpo.indicadores[1]).toMatchObject({ categorias_causa: [], categorias_accion: [] });
    // Desmarcar una categoría también viaja.
    fireEvent.click(casilla(grupo(b, "acción", "5.1"), "Contenido"));
    fireEvent.blur(casilla(grupo(b, "acción", "5.1"), "Contenido"));
    await waitFor(() => expect(puts(llamadas)).toHaveLength(2));
    expect(puts(llamadas)[1].indicadores[0].categorias_accion).toEqual(["METODOLOGIA"]);
  });

  it("La región de estado reserva el alto de una línea, para que «Guardando…» no desplace el clic de la casilla siguiente", async () => {
    montar();
    const region = await analisis();
    const estado = region.querySelector("[aria-live=polite]");
    expect(estado).toHaveClass("min-h-5");
    expect(estado).toBeEmptyDOMElement();
  });

  it("Mover el foco de una casilla a otra del mismo grupo no guarda, y salir del grupo sí", async () => {
    const { llamadas } = montar({ rutas: { "PUT /api/cargas/7/mejora/borrador": json(200, GUARDADO) } });
    const u = userEvent.setup();
    const region = await analisis();
    const g = grupo(bloque(region, "5.1"), "causa", "5.1");
    await u.click(casilla(g, "Contenido"));
    await u.click(casilla(g, "Alumnos"));
    expect(puts(llamadas)).toHaveLength(0);
    await u.click(document.body);
    await waitFor(() => expect(puts(llamadas)).toHaveLength(1));
    expect(puts(llamadas)[0].indicadores[0].categorias_causa).toEqual(["CONTENIDO", "ALUMNOS"]);
  });

  it("«Guardar declaración» queda deshabilitado hasta que cada PI tenga una categoría en la causa y en la acción", async () => {
    montar({ mejora: { ...mejoraVaciaConCatalogo, borrador: borradorDe(indicadores410, textos410, 3, FALTA_ACCION_53) } });
    const u = userEvent.setup();
    const region = await analisis();
    const boton = screen.getByRole("button", { name: "Guardar declaración" });
    expect(boton).toBeDisabled();
    // Un texto dice qué indicador y qué campo falta, y el botón lo enlaza.
    const falta = within(region).getByText("Falta clasificar la acción de 5.3.");
    expect(boton).toHaveAccessibleDescription("Falta clasificar la acción de 5.3.");
    expect(falta).toBeInTheDocument();
    await u.click(casilla(grupo(bloque(region, "5.3"), "acción", "5.3"), "Metodología"));
    expect(screen.getByRole("button", { name: "Guardar declaración" })).toBeEnabled();
    expect(within(region).queryByText(/Falta clasificar/)).toBeNull();
  });

  it("El texto de lo que falta nombra los primeros campos sin clasificar, en el orden de la pantalla, y cuenta el resto", async () => {
    montar({ mejora: { ...mejoraVaciaConCatalogo, borrador: borradorDe(indicadores410, textos410, 3, { "5.2": TODAS["5.2"] }) } });
    const region = await analisis();
    expect(within(region).getByText("Falta clasificar la causa de 5.1, la acción de 5.1, la causa de 5.3 y 1 campo más.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar declaración" })).toBeDisabled();
  });

  it("El 422 de la ruta 16 muestra su detail", async () => {
    const { llamadas } = montar({
      mejora: { ...mejoraVaciaConCatalogo, borrador: borradorDe(indicadores410, textos410, 3, TODAS) },
      rutas: { "POST /api/cargas/7/mejora/declaracion": json(422, { detail: MSG_422 }) },
    });
    const u = userEvent.setup();
    const region = await analisis();
    await u.click(screen.getByRole("button", { name: "Guardar declaración" }));
    expect(await within(region).findByRole("alert")).toHaveTextContent(MSG_422);
    expect(llamadas.some((l) => l.clave.startsWith("POST "))).toBe(true);
    // Las casillas conservan lo marcado.
    expect(casilla(grupo(bloque(region, "5.1"), "causa", "5.1"), "Alumnos")).toBeChecked();
    expect(casilla(grupo(bloque(region, "5.1"), "acción", "5.1"), "Contenido")).toBeChecked();
    expect(casilla(grupo(bloque(region, "5.1"), "acción", "5.1"), "Metodología")).toBeChecked();
    expect(casilla(grupo(bloque(region, "5.1"), "acción", "5.1"), "Alumnos")).not.toBeChecked();
  });

  it("Las categorías heredadas llegan marcadas", async () => {
    const heredado = { ...borradorDe(indicadores410, textos410, 0, { "5.1": TODAS["5.1"] }), actualizado_en: null };
    const { llamadas } = montar({
      mejora: { ...mejoraVaciaConCatalogo, borrador: heredado, heredado_de: 2 },
      rutas: { "PUT /api/cargas/7/mejora/borrador": json(200, GUARDADO), "POST /api/cargas/7/mejora/declaracion": json(422, { detail: MSG_422 }) },
    });
    const region = await analisis();
    const b = bloque(region, "5.1");
    expect(casilla(grupo(b, "causa", "5.1"), "Alumnos")).toBeChecked();
    expect(casilla(grupo(b, "acción", "5.1"), "Contenido")).toBeChecked();
    expect(casilla(grupo(b, "acción", "5.1"), "Metodología")).toBeChecked();
    expect(casilla(grupo(bloque(region, "5.2"), "causa", "5.2"), "Alumnos")).not.toBeChecked();
    // El primer PUT de la carga heredada, con version 0, ya lleva las listas.
    await userEvent.setup().click(casilla(grupo(bloque(region, "5.2"), "causa", "5.2"), "Contenido"));
    fireEvent.blur(casilla(grupo(bloque(region, "5.2"), "causa", "5.2"), "Contenido"));
    await waitFor(() => expect(puts(llamadas)).toHaveLength(1));
    expect(puts(llamadas)[0].version).toBe(0);
    expect(puts(llamadas)[0].indicadores[0]).toMatchObject({ categorias_causa: ["ALUMNOS"], categorias_accion: ["CONTENIDO", "METODOLOGIA"] });
  });

  it("Quien no edita la sección no ve casillas", async () => {
    montar({
      rol: "COORDINADOR",
      mejora: { ...mejoraVacia, categorias: catalogo, declaracion: declaracionDe(indicadores410, textos410, TODAS), puede_editar: false },
    });
    const region = await analisis();
    expect(within(region).queryAllByRole("checkbox")).toHaveLength(0);
    expect(within(region).queryAllByRole("group", { name: /^Categorías de la (causa|acción) de/ })).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Guardar declaración" })).toBeNull();
    expect(within(region).queryAllByRole("textbox")).toHaveLength(0);
  });

  it.each([
    { eleccion: "Usar el texto guardado", causa: "Texto de la otra pestaña.", marcada: "Contenido", libre: "Alumnos", versionDelPut: 3 },
    { eleccion: "Conservar el texto de esta pantalla", causa: "Texto de esta pestaña.", marcada: "Alumnos", libre: "Contenido", versionDelPut: 3 },
  ])("El 409 de otra pestaña conserva las categorías al elegir el texto guardado o el de la pantalla ($eleccion)", async ({ eleccion, causa, marcada, libre, versionDelPut }) => {
    const guardado = borradorDe(indicadores410, { "5.1": { causa: "Texto de la otra pestaña.", accion: "" } }, 3, { "5.1": { categorias_causa: ["CONTENIDO"], categorias_accion: [] } });
    let veces = 0;
    const { llamadas } = montar({
      rutas: {
        "PUT /api/cargas/7/mejora/borrador": () =>
          ++veces === 1 ? json(409, { detail: "Otra pestaña guardó un texto más reciente.", borrador: guardado }) : json(200, { version: 4, actualizado_en: null }),
      },
    });
    const u = userEvent.setup();
    const region = await analisis();
    const b = bloque(region, "5.1");
    const texto = within(b).getByLabelText("Causa probable");
    fireEvent.change(texto, { target: { value: "Texto de esta pestaña." } });
    await u.click(casilla(grupo(b, "causa", "5.1"), "Alumnos"));
    fireEvent.blur(casilla(grupo(b, "causa", "5.1"), "Alumnos"));
    expect(await within(region).findByText("Otra pestaña guardó un texto más reciente.")).toBeInTheDocument();
    await u.click(within(region).getByRole("button", { name: eleccion }));
    expect(texto).toHaveValue(causa);
    expect(casilla(grupo(b, "causa", "5.1"), marcada)).toBeChecked();
    expect(casilla(grupo(b, "causa", "5.1"), libre)).not.toBeChecked();
    if (eleccion === "Usar el texto guardado") {
      // El siguiente guardado envía esas listas en el mismo PUT, con la versión del borrador guardado.
      fireEvent.change(texto, { target: { value: "Texto de la otra pestaña, corregido." } });
      fireEvent.blur(texto);
    }
    await waitFor(() => expect(puts(llamadas)).toHaveLength(2));
    expect(puts(llamadas)[1].version).toBe(versionDelPut);
    expect(puts(llamadas)[1].indicadores[0].categorias_causa).toEqual([marcada === "Contenido" ? "CONTENIDO" : "ALUMNOS"]);
  });

  it("Llevar el texto a la carga N conserva las categorías marcadas", async () => {
    const alVerCarga = vi.fn();
    montar({
      alVerCarga,
      rutas: {
        "PUT /api/cargas/7/mejora/borrador": json(409, { detail: "La carga no está publicada y no admite causas ni acciones.", reemplazada_por: 2 }),
      },
    });
    const u = userEvent.setup();
    const region = await analisis();
    const b = bloque(region, "5.1");
    fireEvent.change(within(b).getByLabelText("Causa probable"), { target: { value: textos410["5.1"].causa } });
    await u.click(casilla(grupo(b, "causa", "5.1"), "Alumnos"));
    fireEvent.blur(casilla(grupo(b, "causa", "5.1"), "Alumnos"));
    await within(region).findByText("La carga no está publicada y no admite causas ni acciones.");
    await u.click(within(region).getByRole("button", { name: "Llevar el texto a la carga 2" }));
    expect(alVerCarga).toHaveBeenCalledWith(2, {
      "5.1": { causa: textos410["5.1"].causa, accion: "", categorias_causa: ["ALUMNOS"], categorias_accion: [] },
      "5.2": { causa: "", accion: "", categorias_causa: [], categorias_accion: [] },
      "5.3": { causa: "", accion: "", categorias_causa: [], categorias_accion: [] },
    });
  });

  it("P4 de la carga N abre con el texto y con «Alumnos» marcada en la causa de 5.1, sin tomarla de la ruta 14", async () => {
    // La ruta 14 de la carga nueva trae el catálogo y ningún borrador, así que lo marcado solo puede venir del texto traído.
    const { llamadas } = montar({
      indicadores: { ...indicadores410, carga_id: 2 },
      rutas: { "PUT /api/cargas/2/mejora/borrador": json(200, GUARDADO) },
      textosTraidos: {
        "5.1": { causa: textos410["5.1"].causa, accion: "", categorias_causa: ["ALUMNOS"], categorias_accion: [] },
        "5.2": { causa: "", accion: "", categorias_causa: [], categorias_accion: [] },
        "5.3": { causa: "", accion: "", categorias_causa: [], categorias_accion: [] },
      },
    });
    const region = await analisis();
    const b = bloque(region, "5.1");
    expect(within(b).getByLabelText("Causa probable")).toHaveValue(textos410["5.1"].causa);
    expect(casilla(grupo(b, "causa", "5.1"), "Alumnos")).toBeChecked();
    // El texto traído se guarda en la carga nueva sin esperar a que la persona escriba, con sus categorías.
    await waitFor(() => expect(puts(llamadas)).toHaveLength(1));
    expect(puts(llamadas)[0].indicadores[0]).toMatchObject({ pi: "5.1", categorias_causa: ["ALUMNOS"], categorias_accion: [] });
  });
});

describe("US-148 · Con un Back anterior sin categorías P4 queda como hoy", () => {
  it("Con un Back anterior sin categorías P4 queda como hoy", async () => {
    montar({ mejora: { ...mejoraVacia, borrador: borradorDe(indicadores410, textos410, 2) } });
    const region = await analisis();
    expect(within(region).queryAllByRole("checkbox")).toHaveLength(0);
    expect(within(region).queryAllByRole("group")).toHaveLength(0);
    // Declarar se habilita con la condición de la spec 016, sin categorías y sin el texto de lo que falta.
    expect(screen.getByRole("button", { name: "Guardar declaración" })).toBeEnabled();
    expect(within(region).queryByText(/Falta clasificar/)).toBeNull();
  });

  it("Con un Back anterior el PUT no trae claves de categorías", async () => {
    const { llamadas } = montar({
      mejora: { ...mejoraVacia, borrador: borradorDe(indicadores410, textos410, 2) },
      rutas: { "PUT /api/cargas/7/mejora/borrador": json(200, GUARDADO) },
    });
    const region = await analisis();
    const causa = within(bloque(region, "5.1")).getByLabelText("Causa probable");
    fireEvent.change(causa, { target: { value: "La entrega coincidió con la semana de parciales, otra vez." } });
    fireEvent.blur(causa);
    await waitFor(() => expect(puts(llamadas)).toHaveLength(1));
    for (const r of puts(llamadas)[0].indicadores) {
      expect(Object.keys(r).sort()).toEqual(["accion", "causa", "pi", "tipo"]);
    }
    expect(String(llamadas.find((l) => l.clave.startsWith("PUT "))!.init!.body)).not.toContain("categorias");
  });
});

describe("US-149 · La declaración vigente muestra sus categorías y avisa si está sin clasificar", () => {
  const AVISO = "Su declaración no tiene clasificación. Clasifique y declare de nuevo.";

  /** Los nombres de las insignias de un campo dentro del bloque de lo declarado de un PI. */
  function insignias(b: HTMLElement, pi: string, fila: "Causa" | "Acción") {
    const declarado = within(b).getByRole("group", { name: `Categorías declaradas de ${pi}` });
    const dd = within(declarado).getByText(fila).nextElementSibling as HTMLElement;
    return within(dd).getAllByRole("listitem").map((i) => i.textContent);
  }

  it("La declaración vigente muestra las categorías con su nombre escrito", async () => {
    montar({
      mejora: {
        ...mejoraVaciaConCatalogo,
        declaracion: declaracionDe(indicadores410, textos410, TODAS),
        borrador: borradorDe(indicadores410, textos410, 3, TODAS),
      },
    });
    const region = await analisis();
    const b = bloque(region, "5.1");
    expect(insignias(b, "5.1", "Causa")).toEqual(["Alumnos"]);
    expect(insignias(b, "5.1", "Acción")).toEqual(["Contenido", "Metodología"]);
    expect(insignias(bloque(region, "5.3"), "5.3", "Acción")).toEqual(["Articulación curricular"]);
    // Una declaración clasificada no trae el aviso ni «Sin clasificar».
    expect(within(region).queryByText(AVISO)).toBeNull();
    expect(within(region).queryByText("Sin clasificar")).toBeNull();
  });

  it("Las insignias de lo declarado salen de la declaración y no de las casillas del borrador", async () => {
    // El profesor corrigió el borrador después de declarar, así que las casillas y las insignias pueden diferir.
    montar({
      mejora: {
        ...mejoraVaciaConCatalogo,
        declaracion: declaracionDe(indicadores410, textos410, TODAS),
        borrador: borradorDe(indicadores410, textos410, 4, { ...TODAS, "5.1": { categorias_causa: ["CONTENIDO"], categorias_accion: ["CONTENIDO"] } }),
        borrador_pendiente: true,
      },
    });
    const region = await analisis();
    const b = bloque(region, "5.1");
    expect(casilla(grupo(b, "causa", "5.1"), "Contenido")).toBeChecked();
    expect(insignias(b, "5.1", "Causa")).toEqual(["Alumnos"]);
  });

  it("La coordinación ve las insignias y ninguna casilla es editable", async () => {
    montar({
      rol: "COORDINADOR",
      mejora: { ...mejoraVacia, categorias: catalogo, declaracion: declaracionDe(indicadores410, textos410, { "5.1": TODAS["5.1"] }), puede_editar: false },
    });
    const region = await analisis();
    expect(insignias(bloque(region, "5.1"), "5.1", "Causa")).toEqual(["Alumnos"]);
    expect(insignias(bloque(region, "5.1"), "5.1", "Acción")).toEqual(["Contenido", "Metodología"]);
    expect(within(region).queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Guardar declaración" })).toBeNull();
  });

  it("P4 avisa que la declaración vigente no está clasificada", async () => {
    montar({
      mejora: {
        ...mejoraVaciaConCatalogo,
        declaracion: declaracionDe(indicadores410, textos410, SIN_CLASIFICAR),
        borrador: borradorDe(indicadores410, textos410, 3, SIN_CLASIFICAR),
      },
      rutas: {
        "PUT /api/cargas/7/mejora/borrador": json(200, GUARDADO),
        "POST /api/cargas/7/mejora/declaracion": json(201, declaracionDe(indicadores410, textos410, TODAS)),
      },
    });
    const region = await analisis();
    expect(within(region).getByText(AVISO)).toBeInTheDocument();
    for (const pi of ["5.1", "5.2", "5.3"]) {
      const declarado = within(bloque(region, pi)).getByRole("group", { name: `Categorías declaradas de ${pi}` });
      expect(declarado).toHaveTextContent("Sin clasificar");
    }
    expect(within(region).getAllByText("Sin clasificar")).toHaveLength(3);
    // Clasificar y declarar de nuevo quita el aviso y las insignias vacías.
    const u = userEvent.setup();
    for (const pi of ["5.1", "5.2", "5.3"]) {
      await u.click(casilla(grupo(bloque(region, pi), "causa", pi), "Alumnos"));
      await u.click(casilla(grupo(bloque(region, pi), "acción", pi), "Contenido"));
    }
    await u.click(screen.getByRole("button", { name: "Guardar declaración" }));
    await waitFor(() => expect(within(region).queryByText(AVISO)).toBeNull());
    expect(within(region).queryByText("Sin clasificar")).toBeNull();
    expect(insignias(bloque(region, "5.1"), "5.1", "Causa")).toEqual(["Alumnos"]);
  });

  it("La coordinación ve «Sin clasificar» sin el aviso dirigido al profesor", async () => {
    montar({
      rol: "COORDINADOR",
      mejora: { ...mejoraVacia, categorias: catalogo, declaracion: declaracionDe(indicadores410, textos410, SIN_CLASIFICAR), puede_editar: false },
    });
    const region = await analisis();
    expect(within(region).getAllByText("Sin clasificar")).toHaveLength(3);
    expect(region).not.toHaveTextContent("Clasifique y declare de nuevo.");
  });

  it("Sin declaración, o con un Back anterior, no hay aviso ni «Sin clasificar»", async () => {
    montar({ mejora: mejoraVaciaConCatalogo });
    const region = await analisis();
    expect(within(region).queryByText(AVISO)).toBeNull();
    expect(within(region).queryByText("Sin clasificar")).toBeNull();
  });

  it("Una declaración de un Back anterior, sin listas, no muestra aviso ni insignias", async () => {
    montar({ mejora: { ...mejoraVacia, declaracion: declaracionDe(indicadores410, textos410), borrador: borradorDe(indicadores410, textos410, 3) } });
    const region = await analisis();
    expect(within(region).queryByText(AVISO)).toBeNull();
    expect(within(region).queryByText("Sin clasificar")).toBeNull();
    expect(within(region).queryAllByRole("group")).toHaveLength(0);
  });
});
