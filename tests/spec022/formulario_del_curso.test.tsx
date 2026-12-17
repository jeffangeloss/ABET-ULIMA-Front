// Escenarios @delegado_a_vitest de US-283 en specs/022-r18-oficial/aceptacion/p12_ayuda_y_analisis.feature del Back (T354). Cada «it»
// lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. Las pruebas de tiempo usan el reloj
// falso con `shouldAdvanceTime`, como las de P4. Solo datos inventados.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnalisisDelCurso } from "../../src/pantallas/AnalisisDelCurso";
import {
  abrirAnalisis,
  accion,
  avanzar,
  borradorDe,
  botonDeclarar,
  causa,
  cuerpoDe,
  cursoConPi,
  error409,
  errorJson,
  esperarFormulario,
  guardaVersion,
  hayPanel,
  OTRA_PESTANA,
  panel,
  pi51,
  regionDeGuardado,
  respuestaJson,
  RUTA_30,
  escribir,
  salirDe,
  TRES_LISTAS,
} from "./analisis_comun";
import { tardia } from "./comun";

const CAUSA_903 = "La sección 903 recibió el tema con dos semanas de retraso.";
const ACCION_903 = "Adelantar el tema y repasar la base en la primera semana.";

describe("US-283 · El formulario del análisis del curso", () => {
  it("Con todos los R-17 listos aparece el formulario del PI 5.1 con sus casillas de categoría", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    const bloque = within(panel("5.1"));
    expect(bloque.getByRole("heading", { level: 3 })).toHaveTextContent("5.1 · Oportunidad de mejora");
    // El logro del curso y la meta, con los decimales de la respuesta.
    expect(bloque.getByText("78,0 %")).toBeInTheDocument();
    expect(bloque.getByText("80,0 %")).toBeInTheDocument();
    expect(causa()).toHaveValue("");
    expect(accion()).toHaveValue("");
    expect(bloque.getAllByText("0 de 800 caracteres")).toHaveLength(2);
    expect(screen.getByText("No escriba nombres, códigos ni correos de estudiantes.")).toBeInTheDocument();
    // Enmienda de J-173 (2026-12-11): la coordinación clasifica con las ocho casillas de P4, ninguna marcada al empezar. El detalle de las
    // casillas está en categorias_del_curso.test.tsx.
    expect(bloque.getAllByRole("checkbox", { hidden: true })).toHaveLength(8);
    expect(bloque.getAllByRole("checkbox", { hidden: true }).some((c) => (c as HTMLInputElement).checked)).toBe(false);
    // Cada grupo lleva su nombre y las cuatro categorías en el orden del catálogo, y la ayuda va dentro del formulario.
    for (const campo of ["causa", "acción"]) {
      const grupo = bloque.getByRole("group", { name: `Categorías de la ${campo} de 5.1`, hidden: true });
      expect(within(grupo).getAllByRole("checkbox", { hidden: true }).map((c) => c.closest("label")?.textContent)).toEqual([
        "Contenido",
        "Metodología",
        "Alumnos",
        "Articulación curricular",
      ]);
    }
    expect(bloque.getAllByText("Ver qué cubre cada categoría").length).toBeGreaterThan(0);
    expect(botonDeclarar()).toBeDisabled();
  });

  it("La nota de datos va una sola vez, antes de las pestañas, aunque el curso mida varios PI", async () => {
    const pi52 = { ...pi51, pi: "5.2" };
    abrirAnalisis(cursoConPi([pi51, pi52]));
    await esperarFormulario();
    expect(screen.getAllByText("No escriba nombres, códigos ni correos de estudiantes.")).toHaveLength(1);
    const nota = screen.getByText("No escriba nombres, códigos ni correos de estudiantes.");
    const pestañas = screen.getByRole("tablist");
    expect(nota.compareDocumentPosition(pestañas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // 5.1: 78 de 100 = 78,0 % no llega a la meta de 80,0 %. 5.2: 17 de 20 = 85,0 % y 5.3: 16 de 20 = 80,0 % la alcanzan (logro mayor o
  // igual que la meta). El tipo lo manda la ruta 29 y P12 lo copia sin calcularlo.
  const tipos = [
    ["5.1", 78, 100, "78,0 %", "OPORTUNIDAD_MEJORA", "Oportunidad de mejora", "Causa probable", "Acción de mejora"],
    ["5.2", 17, 20, "85,0 %", "BUENA_PRACTICA", "Buena práctica", "Causa del logro", "Buena práctica que conviene mantener o compartir"],
    ["5.3", 16, 20, "80,0 %", "BUENA_PRACTICA", "Buena práctica", "Causa del logro", "Buena práctica que conviene mantener o compartir"],
  ] as const;
  it.each(tipos)(
    "El tipo y los rótulos de cada PI salen del logro del curso contra su meta (%s)",
    async (pi, logrados, calificados, logro, tipo, texto, rotuloCausa, rotuloAccion) => {
      const indicador = { ...pi51, pi, tipo, logrados, calificados, logro_pct: Number(logro.replace(",", ".").replace(" %", "")), secciones: [], conteos: pi51.conteos };
      abrirAnalisis(cursoConPi([indicador]));
      await esperarFormulario();
      const bloque = within(panel(pi));
      expect(bloque.getByRole("heading", { level: 3 })).toHaveTextContent(`${pi} · ${texto}`);
      // Con el logro igual a la meta (5.3) el mismo texto sale dos veces, una por cifra.
      expect(bloque.getAllByText(logro)).toHaveLength(logro === "80,0 %" ? 2 : 1);
      expect(bloque.getAllByText("80,0 %").length).toBeGreaterThanOrEqual(1);
      expect(bloque.getByRole("textbox", { name: rotuloCausa })).toBeInTheDocument();
      expect(bloque.getByRole("textbox", { name: rotuloAccion })).toBeInTheDocument();
      // Lo que no debe pasar: los rótulos del otro tipo.
      const otro = tipo === "BUENA_PRACTICA" ? "Causa probable" : "Causa del logro";
      expect(bloque.queryByRole("textbox", { name: otro })).toBeNull();
    },
  );

  it("Un PI sin calificados en el curso no lleva bloque", async () => {
    const sinCalificados = { ...pi51, pi: "5.2", calificados: 0, logrados: 0, logro_pct: 0, secciones: [] };
    abrirAnalisis(cursoConPi([pi51, sinCalificados]));
    await esperarFormulario();
    expect(hayPanel("5.1")).toBe(true);
    expect(within(panel("5.1")).getAllByRole("textbox")).toHaveLength(2);
    expect(hayPanel("5.2")).toBe(false);
    expect(screen.queryByRole("tab", { name: /5\.2/ })).toBeNull();
    // Con un solo PI con calificados no hay pestañas.
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
  });
});

describe("US-283 · El borrador que se guarda solo", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("El borrador se guarda solo tras la pausa y la pantalla lo dice", async () => {
    const respuesta = tardia<Response>();
    const api = abrirAnalisis(TRES_LISTAS, { put: () => respuesta.promesa });
    await esperarFormulario();
    escribir(causa(), CAUSA_903);
    // El reloj sigue el tiempo real (`shouldAdvanceTime`), así que se deja un margen en vez de parar en el milisegundo 2499.
    await avanzar(2000);
    // Lo que no debe pasar: ningún PUT antes de la pausa de 2,5 s.
    expect(api.puts()).toHaveLength(0);
    await avanzar(600);
    await waitFor(() => expect(api.puts()).toHaveLength(1));
    const [put] = api.puts();
    expect(put.periodo).toBe("2026-2");
    expect(put.asignatura).toBe("999001");
    const cuerpo = cuerpoDe(put) as { version: number; indicadores: Record<string, unknown>[] };
    // El primer guardado lleva la versión 0 y el tipo del PI, la acción vacía va como nula y las dos listas van vacías (K2).
    expect(cuerpo).toEqual({
      version: 0,
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: CAUSA_903, accion: null, categorias_causa: [], categorias_accion: [] }],
    });
    expect(regionDeGuardado()).toHaveTextContent("Guardando…");
    respuesta.soltar(respuestaJson(200, { version: 1, actualizado_en: "2026-12-10T19:32:00Z" }));
    expect(await screen.findByText("Borrador guardado a las 14:32")).toBeInTheDocument();
    expect(regionDeGuardado()).toHaveTextContent("Borrador guardado a las 14:32");
    expect(regionDeGuardado()).not.toHaveTextContent("Guardando…");
  });

  it("Al salir del campo el borrador se guarda sin esperar la pausa", async () => {
    const respuesta = tardia<Response>();
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(1, null, null) }, { put: () => respuesta.promesa });
    await esperarFormulario();
    escribir(accion(), ACCION_903);
    await salirDe(accion());
    expect(api.puts()).toHaveLength(1);
    // Sin avanzar el reloj: salió por el foco y no por la pausa.
    expect(cuerpoDe(api.puts()[0])).toEqual({
      version: 1,
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: null, accion: ACCION_903, categorias_causa: [], categorias_accion: [] }],
    });
    expect(regionDeGuardado()).toHaveTextContent("Guardando…");
    respuesta.soltar(respuestaJson(200, { version: 2, actualizado_en: "2026-12-10T19:32:00Z" }));
    await waitFor(() => expect(regionDeGuardado()).toHaveTextContent("Borrador guardado a las"));
    // Lo que no debe pasar: salir de un campo sin cambios no guarda nada.
    await salirDe(causa());
    await avanzar(5000);
    expect(api.puts()).toHaveLength(1);
  });

  it("La región de guardado existe desde el primer dibujo y está vacía", async () => {
    abrirAnalisis(TRES_LISTAS, { put: guardaVersion() });
    await esperarFormulario();
    const region = regionDeGuardado();
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region.textContent).toBe("");
    // Reserva el alto de una línea para que «Guardando…» no empuje los controles.
    expect(region.className).toContain("min-h-5");
  });

  it("Otra pestaña de la coordinación del curso ve el mismo borrador y puede seguir escribiendo", async () => {
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(1, CAUSA_903, null) }, { put: guardaVersion() });
    await esperarFormulario();
    expect(causa()).toHaveValue(CAUSA_903);
    expect(accion()).toHaveValue("");
    escribir(accion(), ACCION_903);
    await salirDe(accion());
    expect(api.puts()).toHaveLength(1);
    // El siguiente PUT lleva la versión 1 y conserva la causa que guardó la otra pestaña.
    expect(cuerpoDe(api.puts()[0])).toEqual({
      version: 1,
      indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: CAUSA_903, accion: ACCION_903, categorias_causa: [], categorias_accion: [] }],
    });
  });

  const opciones = [
    ["Conservar el texto de esta pantalla"],
    ["Usar el texto guardado"],
  ] as const;
  it.each(opciones)("Dos pestañas escriben a la vez y la persona elige qué texto queda (%s)", async (opcion) => {
    const vigente = borradorDe(2, "Texto de la otra pestaña.", "Acción de la otra pestaña.");
    let n = 0;
    const api = abrirAnalisis(
      { ...TRES_LISTAS, borrador: borradorDe(1, null, null) },
      { put: (url, init) => (++n === 1 ? error409(OTRA_PESTANA, vigente) : guardaVersion()(url, init)) },
    );
    await esperarFormulario();
    escribir(causa(), "Texto de esta pantalla.");
    await salirDe(causa());
    expect(await screen.findByText(OTRA_PESTANA)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Conservar el texto de esta pantalla" })).toBeInTheDocument();
    // Lo que no debe pasar: tras el 409 no se reenvía solo, ni con el tiempo.
    await avanzar(20_000);
    expect(api.puts()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: opcion }));
    if (opcion === "Conservar el texto de esta pantalla") {
      await waitFor(() => expect(api.puts()).toHaveLength(2));
      // Los campos conservan el texto de la pantalla y el siguiente PUT lleva la versión 2.
      expect(causa()).toHaveValue("Texto de esta pantalla.");
      expect(cuerpoDe(api.puts()[1])).toMatchObject({ version: 2, indicadores: [{ causa: "Texto de esta pantalla." }] });
    } else {
      // Los campos muestran el borrador vigente, sin enviar nada todavía.
      expect(causa()).toHaveValue("Texto de la otra pestaña.");
      expect(accion()).toHaveValue("Acción de la otra pestaña.");
      expect(api.puts()).toHaveLength(1);
      escribir(accion(), "Acción corregida.");
      await salirDe(accion());
      expect(api.puts()).toHaveLength(2);
      expect(cuerpoDe(api.puts()[1])).toMatchObject({ version: 2 });
    }
    expect(screen.queryByText(OTRA_PESTANA)).toBeNull();
  });

  it("Un código de estudiante se rechaza y el texto sigue en pantalla", async () => {
    const detalle = "La declaración no puede llevar códigos ni correos. Describa las causas y las acciones sin datos de estudiantes.";
    const api = abrirAnalisis(TRES_LISTAS, { put: () => errorJson(422, detalle) });
    await esperarFormulario();
    escribir(accion(), "Reforzar con el alumno 99000123.");
    await salirDe(accion());
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(detalle);
    expect(accion()).toHaveValue("Reforzar con el alumno 99000123.");
    // La pantalla no repite el PUT mientras el texto no cambie, ni al salir otra vez ni con el tiempo.
    await salirDe(accion());
    await avanzar(20_000);
    expect(api.puts()).toHaveLength(1);
    // Con el texto corregido sí sale otra vez.
    escribir(accion(), "Reforzar con el grupo.");
    await salirDe(accion());
    expect(api.puts()).toHaveLength(2);
  });

  it("Un texto que pasa el tope se marca sin depender del color y no se envía", async () => {
    const api = abrirAnalisis(TRES_LISTAS, { put: guardaVersion() });
    await esperarFormulario();
    escribir(causa(), "a".repeat(801));
    const contador = screen.getByText("801 de 800 caracteres");
    expect(contador.className).toContain("font-semibold");
    expect(causa()).toHaveAttribute("aria-invalid", "true");
    expect(accion()).toHaveAttribute("aria-invalid", "false");
    await salirDe(causa());
    await avanzar(20_000);
    expect(screen.getByText("Cada campo admite hasta 800 caracteres.")).toBeInTheDocument();
    // Lo que no debe pasar: ningún PUT con ese texto, ni una segunda copia del aviso.
    expect(api.puts()).toHaveLength(0);
    expect(screen.getAllByText("Cada campo admite hasta 800 caracteres.")).toHaveLength(1);
    // En el tope exacto el campo es válido y se guarda.
    escribir(causa(), "a".repeat(800));
    expect(causa()).toHaveAttribute("aria-invalid", "false");
    expect(screen.getByText("800 de 800 caracteres").className).not.toContain("font-semibold");
    await salirDe(causa());
    expect(api.puts()).toHaveLength(1);
  });

  it("Si la ruta 30 no responde el texto sigue en pantalla", async () => {
    abrirAnalisis(TRES_LISTAS, {
      put: () => {
        throw new TypeError("sin red");
      },
    });
    await esperarFormulario();
    escribir(causa(), "Falta práctica guiada en clase.");
    await salirDe(causa());
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar el borrador. Su texto sigue en pantalla.");
    expect(causa()).toHaveValue("Falta práctica guiada en clase.");
  });

  it("Cambiar el periodo guarda antes el texto pendiente en el periodo y el curso de origen", async () => {
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(1, null, null) }, { put: guardaVersion() });
    await esperarFormulario();
    escribir(causa(), "Falta práctica guiada en clase.");
    await avanzar(1000);
    expect(api.puts()).toHaveLength(0);
    // La cabecera cambia el periodo: P12 se vuelve a dibujar con el periodo nuevo.
    act(() => api.rerender(<AnalisisDelCurso periodo="2026-1" asignatura="999001" />));
    await waitFor(() => expect(api.puts()).toHaveLength(1));
    const [put] = api.puts();
    expect([put.periodo, put.asignatura]).toEqual(["2026-2", "999001"]);
    expect(cuerpoDe(put)).toMatchObject({ version: 1, indicadores: [{ pi: "5.1", causa: "Falta práctica guiada en clase." }] });
    await waitFor(() => expect(api.r29().map((l) => l.periodo)).toEqual(["2026-2", "2026-1"]));
    // El PUT sale antes de pedir la ruta 29 del periodo nuevo, y ningún PUT lleva el periodo nuevo.
    expect(api.llamadas.findIndex((l) => l.metodo === "PUT")).toBeLessThan(api.llamadas.findIndex((l) => l.periodo === "2026-1"));
    await screen.findAllByRole("textbox");
    await avanzar(20_000);
    expect(api.puts().map((l) => l.periodo)).toEqual(["2026-2"]);
    // El periodo nuevo empieza con el formulario del periodo nuevo y no con el texto del anterior.
    expect(causa()).toHaveValue("");
  });

  it("Un curso con el texto sin cambios no manda nada al cambiar de periodo", async () => {
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(1, CAUSA_903, null) }, { put: guardaVersion() });
    await esperarFormulario();
    act(() => api.rerender(<AnalisisDelCurso periodo="2026-1" asignatura="999001" />));
    await screen.findAllByRole("textbox");
    await avanzar(20_000);
    expect(api.puts()).toHaveLength(0);
  });

  it("Una cuenta sin permiso de escritura ve el curso sin campos ni botones de escritura", async () => {
    const api = abrirAnalisis({ ...TRES_LISTAS, puede_editar: false }, { put: guardaVersion() });
    // La ayuda del PI 5.1 con lo que declaró cada sección.
    await screen.findByRole("list", { name: "Lo declarado por cada sección del PI 5.1" });
    const aviso = screen.getByText("Solo la coordinación del curso escribe este análisis.");
    expect(aviso.closest("[role='status']")).not.toBeNull();
    expect(screen.queryAllByRole("textbox")).toEqual([]);
    expect(screen.queryByRole("button", { name: "Guardar declaración" })).toBeNull();
    expect(screen.queryByText("No escriba nombres, códigos ni correos de estudiantes.")).toBeNull();
    await avanzar(5000);
    // La ruta 30 y la ruta 31 no reciben ninguna llamada.
    expect(api.llamadas.filter((l) => l.ruta === RUTA_30 || l.ruta === "/api/r18/declaracion")).toEqual([]);
    expect(api.llamadas.filter((l) => l.metodo !== "GET")).toEqual([]);
    // Con permiso el aviso no sale.
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-297): bajo el título P12 trae la línea «R-18 del curso {curso} · Paso {i} de 4», que nombra la clave del curso; el nombre del curso sigue sin aparecer.
  it("Una cuenta sin permiso no ve el análisis declarado del curso, ni la línea del nombre del curso ni el plan de acción (decisión 5 del líder)", async () => {
    const declarado = { declarada_en: "2026-12-10T20:30:00Z", indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "Causa declarada del curso entero.", accion: "Acción declarada del curso entero." }] };
    abrirAnalisis({ ...TRES_LISTAS, puede_editar: false, declaracion: declarado, borrador: borradorDe(2, "Causa del borrador del curso.", "Acción del borrador del curso.") });
    await screen.findByRole("list", { name: "Lo declarado por cada sección del PI 5.1" });
    // La línea «Declarado el …» sí está, porque es del estado del curso; los textos del análisis del curso no se leen.
    expect(screen.getByText("Declarado el 10/12/2026 15:30")).toBeInTheDocument();
    for (const texto of ["Causa declarada del curso entero.", "Acción declarada del curso entero.", "Causa del borrador del curso.", "Acción del borrador del curso."]) {
      expect(screen.queryByText(texto)).toBeNull();
    }
    expect(screen.queryByText(/plan de acción/i)).toBeNull();
    // Bajo el h1 no hay línea con el nombre del curso, solo el estado. Desde la spec 025 (FR-297) la línea del paso nombra la clave del curso.
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.queryByText(/Curso de prueba/)).toBeNull();
    expect(document.querySelector("h1")?.nextElementSibling?.textContent ?? "").toMatch(/^R-18 del curso 999001 · Paso \d de 4, /);
  });

  it("Con permiso de escritura no sale el aviso de que no puede escribir", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    expect(screen.queryByText("Solo la coordinación del curso escribe este análisis.")).toBeNull();
  });
});
