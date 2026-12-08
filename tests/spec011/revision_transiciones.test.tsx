import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Competencias } from "../../src/pantallas/Competencias";
import { json, simularApi, type Respuesta } from "../ayudas";
import { competenciasAmb2026_2, evolucionG4, evolucionG4Filtrada, PROFESOR_413, PROFESOR_UNO } from "../respuestas_competencias";

// Revisión de la spec 011, tercera vuelta. P10 es una función de transición con elecciones (`profesor`, `competencia`), props
// vistas y, por ruta, un token y una clave de petición que salen de las elecciones y nunca de las listas que traen las respuestas.
// Estas pruebas recorren los tres casos en que una lista transitoria provocaba cambios en cadena.

const RUTA = "GET /api/resumen-carrera/competencias?periodo=2026-2";
const FILTRADA = `${RUTA}&profesor=Profesor+Inventado+Uno`;
const RUTA_G4 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G4";
const G4_FILTRADA = `${RUTA_G4}&profesor=Profesor+Inventado+Uno`;
const MATRIZ = { name: "Matriz de competencias" };
const VALORES_G4 = { name: "Valores por periodo de G4" };

/** UNO figura solo en la ruta 25 de G4: la ruta 24 sin filtro no lo trae. */
const todos24 = { ...competenciasAmb2026_2, profesores: [PROFESOR_413] };
const todos25 = { ...evolucionG4, profesores: [PROFESOR_413, PROFESOR_UNO] };
const filtrada25 = { ...evolucionG4Filtrada, profesores: [PROFESOR_413, PROFESOR_UNO] };

const pausa = () => new Promise((r) => setTimeout(r, 40));
const aviso = () => document.querySelector("[data-componente='cifras-actualizadas']")?.textContent ?? "";
const filtro = () => screen.getByRole("combobox", { name: "Profesor" }) as HTMLSelectElement;
const selector = () => screen.getByRole("combobox", { name: "Competencia" }) as HTMLSelectElement;
const veces = (llamadas: { clave: string }[], clave: string) => llamadas.filter((l) => l.clave === clave).length;

/** Monta P10 con G4 elegida y el profesor exclusivo de la ruta 25 elegido en «Profesor». */
async function conG4YElProfesorExclusivo(rutas: Record<string, Respuesta | (() => Promise<Respuesta>)>) {
  const api = simularApi(rutas);
  const u = userEvent.setup();
  const vista = render(<Competencias periodo="2026-2" />);
  await screen.findByRole("region", MATRIZ);
  await u.selectOptions(selector(), "G4");
  await screen.findByRole("region", VALORES_G4);
  await u.selectOptions(filtro(), PROFESOR_UNO);
  return { ...api, u, ...vista };
}

describe("P10 · una lista transitoria no provoca cambios en cadena", () => {
  it("A: un profesor exclusivo de la ruta 25 cuya ruta 24 da 500 se conserva: se ve el error, no se pide la 24 de Todos y no se anuncia nada", async () => {
    const { llamadas } = await conG4YElProfesorExclusivo({
      [RUTA]: json(200, todos24),
      [RUTA_G4]: json(200, todos25),
      [FILTRADA]: json(500, { detail: "Falla simulada del filtro" }),
      [G4_FILTRADA]: json(200, filtrada25),
    });
    expect(await screen.findByText("Falla simulada del filtro")).toBeInTheDocument();
    await pausa();
    expect(filtro().value).toBe(PROFESOR_UNO);
    expect(veces(llamadas, RUTA)).toBe(1);
    expect(screen.queryByRole("region", MATRIZ)).toBeNull();
    expect(aviso()).toBe("");
  });

  it("B: con G4 y un profesor exclusivo de la 25, un 200 filtrado con solo G3 retira G4, después el profesor, y G4 no reaparece", async () => {
    let t = 0;
    const soloG3 = { ...competenciasAmb2026_2, profesores: [PROFESOR_413], competencias: competenciasAmb2026_2.competencias.filter((c) => c.codigo === "G3") };
    const { llamadas } = await conG4YElProfesorExclusivo({
      // La segunda respuesta de «Todos» sí trae G4: aun así la competencia ya no se elige sola.
      [RUTA]: () => Promise.resolve(json(200, { ...todos24, carrera: { ...todos24.carrera, nombre: `Todos ${++t}` } })),
      [RUTA_G4]: json(200, todos25),
      [FILTRADA]: json(200, soloG3),
      [G4_FILTRADA]: () => new Promise<Respuesta>(() => undefined),
    });
    await waitFor(() => expect(aviso()).toBe("Cifras actualizadas para Todos."));
    await pausa();
    expect(filtro().value).toBe("");
    expect(selector().value).toBe("");
    expect(selector()).toContainElement(within(selector()).getByRole("option", { name: /^G4/ }));
    expect(screen.queryByRole("region", VALORES_G4)).toBeNull();
    expect(veces(llamadas, RUTA)).toBe(2);
    expect(veces(llamadas, RUTA_G4)).toBe(1);
    expect(screen.getByRole("region", MATRIZ)).toBeInTheDocument();
  });

  it.each([
    ["deCurso pasa a true", { deCurso: true }],
    ["el periodo pasa a undefined", { periodo: undefined }],
  ] as const)("C: con G4 y su 25 filtrada pendiente, cuando %s esa 25 no dibuja nada ni anuncia", async (_nombre, cambio) => {
    let soltar: (r: Respuesta) => void = () => undefined;
    const { rerender } = await conG4YElProfesorExclusivo({
      [RUTA]: json(200, todos24),
      [RUTA_G4]: json(200, todos25),
      [FILTRADA]: json(200, { ...todos24, profesores: [PROFESOR_413, PROFESOR_UNO] }),
      [G4_FILTRADA]: () => new Promise<Respuesta>((ok) => (soltar = ok)),
    });
    await waitFor(() => expect(screen.getByText("Cargando la evolución de la competencia…")).toBeInTheDocument());
    rerender(<Competencias {...{ periodo: "2026-2", ...cambio }} />);
    soltar(json(200, filtrada25));
    await pausa();
    expect(screen.queryByRole("region", VALORES_G4)).toBeNull();
    expect(screen.queryByText("Cargando la evolución de la competencia…")).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Competencia" })).toBeNull();
    expect(aviso()).toBe("");
  });

  it("D: el profesor no se normaliza contra la lista de otro periodo: la 25 de G3 llega antes que la 24 del periodo nuevo y la 24 lo confirma", async () => {
    const p1 = "GET /api/resumen-carrera/competencias?periodo=2026-1";
    const p2 = RUTA;
    const sufijo = "&profesor=Profesor+Inventado+Uno";
    const G3 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G3";
    let soltar24: (r: Respuesta) => void = () => undefined;
    const { llamadas, u, rerender } = await (async () => {
      const api = simularApi({
        [p1]: json(200, { ...todos24, periodo: "2026-1" }),
        [p1 + sufijo]: json(200, { ...todos24, periodo: "2026-1" }),
        [p2]: json(200, todos24),
        [p2 + sufijo]: () => new Promise<Respuesta>((ok) => (soltar24 = ok)),
        [RUTA_G4]: json(200, todos25),
        [G4_FILTRADA]: json(200, filtrada25),
        [G3 + sufijo]: json(200, { ...filtrada25, profesores: [PROFESOR_413] }),
      });
      const u = userEvent.setup();
      const vista = render(<Competencias periodo="2026-1" />);
      await screen.findByRole("region", MATRIZ);
      await u.selectOptions(selector(), "G4");
      await screen.findByRole("region", VALORES_G4);
      await u.selectOptions(filtro(), PROFESOR_UNO);
      await waitFor(() => expect(aviso()).toBe("Cifras actualizadas para Profesor Inventado Uno."));
      return { ...api, u, rerender: vista.rerender };
    })();
    // El periodo nuevo deja la 24 de UNO pendiente; se elige G3 y su 25 responde sin UNO antes que la 24.
    rerender(<Competencias periodo="2026-2" />);
    await waitFor(() => expect(veces(llamadas, p2 + sufijo)).toBe(1));
    await u.selectOptions(selector(), "G3");
    await waitFor(() => expect(veces(llamadas, G3 + sufijo)).toBe(1));
    await pausa();
    expect(filtro().value).toBe(PROFESOR_UNO);
    expect(veces(llamadas, p2)).toBe(0);
    soltar24(json(200, { ...todos24, profesores: [PROFESOR_413, PROFESOR_UNO] }));
    await screen.findByRole("region", MATRIZ);
    await pausa();
    expect(filtro().value).toBe(PROFESOR_UNO);
    expect(veces(llamadas, p2)).toBe(0);
  });

  it("E: el profesor no se normaliza mientras falta la lista de la competencia nueva: la 24 llega antes que la 25 de G3 y la 25 lo confirma", async () => {
    const G3 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G3";
    const sufijo = "&profesor=Profesor+Inventado+Uno";
    let soltar24: (r: Respuesta) => void = () => undefined;
    let soltar25: (r: Respuesta) => void = () => undefined;
    const api = simularApi({
      [RUTA]: json(200, todos24),
      [RUTA_G4]: json(200, todos25),
      [FILTRADA]: () => new Promise<Respuesta>((ok) => (soltar24 = ok)),
      [G4_FILTRADA]: () => new Promise<Respuesta>(() => undefined),
      [G3 + sufijo]: () => new Promise<Respuesta>((ok) => (soltar25 = ok)),
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", MATRIZ);
    await u.selectOptions(selector(), "G4");
    await screen.findByRole("region", VALORES_G4);
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await u.selectOptions(selector(), "G3");
    await waitFor(() => expect(veces(api.llamadas, G3 + sufijo)).toBe(1));
    // La 24 de UNO responde primero, sin UNO en su lista y sin que haya llegado la lista de G3.
    soltar24(json(200, todos24));
    await screen.findByRole("region", MATRIZ);
    await pausa();
    expect(filtro().value).toBe(PROFESOR_UNO);
    expect(veces(api.llamadas, RUTA)).toBe(1);
    soltar25(json(200, { ...filtrada25, competencia: { ...filtrada25.competencia, codigo: "G3" } }));
    await waitFor(() => expect(aviso()).toBe("Cifras actualizadas para Profesor Inventado Uno."));
    expect(filtro().value).toBe(PROFESOR_UNO);
    expect(veces(api.llamadas, RUTA)).toBe(1);
  });

  // El caso de codex-25. La lista `profesores` de la ruta 24 reúne las opciones del periodo antes del filtro (contrato, sección de la
  // ruta 24; `_leer_competencias` del Back no usa el argumento `profesor`), así que la lista confirmada del periodo y la de la
  // competencia vigentes valen para cualquier filtro: la normalización no espera al token vigente de la otra ruta.
  it.each([
    ["la 24 da 500 y después la 25 de G3 llega sin el profesor", "24 primero"],
    ["la 25 de G3 llega sin el profesor con la 24 pendiente, que después llega y se ignora", "25 primero"],
  ] as const)("F: %s: pasa a Todos, retira el error y pide una sola vez la 24 y la 25 de Todos", async (_nombre, orden) => {
    const G3 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G3";
    const G3_FILTRADA = `${G3}&profesor=Profesor+Inventado+Uno`;
    const g3 = (n: number) => ({ ...evolucionG4, competencia: { ...evolucionG4.competencia, codigo: "G3" }, profesores: [PROFESOR_413], periodos: evolucionG4.periodos.map((x) => ({ ...x, periodo: `${x.periodo} ‹${n}›` })) });
    let soltar24Uno: (r: Respuesta) => void = () => undefined;
    let soltar25Uno: (r: Respuesta) => void = () => undefined;
    let soltar24Todos: (r: Respuesta) => void = () => undefined;
    let soltar25Todos: (r: Respuesta) => void = () => undefined;
    let n24 = 0;
    const api = simularApi({
      // La primera 24 de «Todos» es la inicial y las siguientes quedan pendientes para comprobar el estado antes de responder.
      [RUTA]: () => (++n24 === 1 ? Promise.resolve(json(200, todos24)) : new Promise<Respuesta>((ok) => (soltar24Todos = ok))),
      [RUTA_G4]: json(200, todos25),
      [FILTRADA]: () => new Promise<Respuesta>((ok) => (soltar24Uno = ok)),
      [G4_FILTRADA]: () => new Promise<Respuesta>(() => undefined),
      [G3_FILTRADA]: () => new Promise<Respuesta>((ok) => (soltar25Uno = ok)),
      [G3]: () => new Promise<Respuesta>((ok) => (soltar25Todos = ok)),
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", MATRIZ);
    await u.selectOptions(selector(), "G4");
    await screen.findByRole("region", VALORES_G4);
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await u.selectOptions(selector(), "G3");
    await waitFor(() => expect(veces(api.llamadas, G3_FILTRADA)).toBe(1));
    expect(veces(api.llamadas, FILTRADA)).toBe(1);
    expect(filtro().value).toBe(PROFESOR_UNO);

    const falla24 = () => soltar24Uno(json(500, { detail: "Falla simulada de la 24 filtrada" }));
    const llega25SinUno = () => soltar25Uno(json(200, g3(1)));
    if (orden === "24 primero") {
      falla24();
      expect(await screen.findByText("Falla simulada de la 24 filtrada")).toBeInTheDocument();
      expect(filtro().value, "con el 500 de la 24 el profesor se queda: falta la lista de G3").toBe(PROFESOR_UNO);
      expect(veces(api.llamadas, RUTA)).toBe(1);
      llega25SinUno();
    } else {
      llega25SinUno();
    }
    // La lista del periodo (confirmada al inicio) y la de G3 (recién llegada) no traen al profesor: pasa a «Todos».
    await waitFor(() => expect(filtro().value).toBe(""));
    await pausa();
    expect(screen.queryByText("Falla simulada de la 24 filtrada"), "el error de la 24 filtrada se retira").toBeNull();
    expect(veces(api.llamadas, RUTA), "una sola 24 de Todos nueva").toBe(2);
    expect(veces(api.llamadas, G3), "una sola 25 de G3 de Todos").toBe(1);
    expect(screen.getByText("Cargando las competencias por estadío…")).toBeInTheDocument();
    expect(aviso()).toBe("");
    if (orden === "25 primero") {
      // La 24 filtrada vieja llega después y se ignora.
      soltar24Uno(json(500, { detail: "Falla simulada de la 24 filtrada" }));
      await pausa();
      expect(screen.queryByText("Falla simulada de la 24 filtrada")).toBeNull();
      expect(screen.getByText("Cargando las competencias por estadío…")).toBeInTheDocument();
      expect(veces(api.llamadas, RUTA)).toBe(2);
    }
    soltar24Todos(json(200, todos24));
    await screen.findByRole("region", MATRIZ);
    expect(aviso(), "falta la 25 de Todos").toBe("");
    soltar25Todos(json(200, g3(2)));
    await waitFor(() => expect(aviso()).toBe("Cifras actualizadas para Todos."));
    expect(filtro().value).toBe("");
    expect(veces(api.llamadas, RUTA)).toBe(2);
    expect(veces(api.llamadas, G3)).toBe(1);
  });

  // `SelectorDeProfesor` no dibuja nada sin opciones. Si «Profesor» tiene el foco cuando la lista queda vacía, P10 pasa el foco al
  // select «Competencia» y no lo deja caer al body.
  it.each([
    ["con el foco en «Profesor», pasa a «Competencia»", "profesor"],
    ["con el foco en otro control, no se mueve", "otro"],
    ["con el foco ya fuera de «Profesor», en una zona no enfocable, no se mueve y sigue en el body", "body"],
    ["con la salida de «Profesor» y el 200 vacío en el mismo instante, antes de cualquier temporizador, no se mueve", "carrera"],
  ] as const)("G: la 25 de G3 llega sin docentes y «Profesor» desaparece: %s", async (_nombre, donde) => {
    const enProfesor = donde === "profesor";
    const G3 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G3";
    const g3SinDocentes = { ...evolucionG4, competencia: { ...evolucionG4.competencia, codigo: "G3" }, profesores: [] };
    let soltar25: (r: Respuesta) => void = () => undefined;
    simularApi({
      [RUTA]: json(200, { ...competenciasAmb2026_2, profesores: [] }),
      [RUTA_G4]: json(200, { ...evolucionG4, profesores: [PROFESOR_UNO] }),
      [FILTRADA]: () => new Promise<Respuesta>(() => undefined),
      [G4_FILTRADA]: () => new Promise<Respuesta>(() => undefined),
      [`${G3}&profesor=Profesor+Inventado+Uno`]: () => new Promise<Respuesta>((ok) => (soltar25 = ok)),
      [G3]: () => new Promise<Respuesta>(() => undefined),
    });
    const u = userEvent.setup();
    render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", MATRIZ);
    expect(screen.queryByRole("combobox", { name: "Profesor" })).toBeNull();
    await u.selectOptions(selector(), "G4");
    await screen.findByRole("region", VALORES_G4);
    // Con un solo docente, que solo figura en la 25 de G4, se elige y se cambia a G3 mientras carga.
    await u.selectOptions(filtro(), PROFESOR_UNO);
    await u.selectOptions(selector(), "G3");
    expect(filtro().value).toBe(PROFESOR_UNO);
    if (donde === "otro") selector().focus();
    else filtro().focus();
    if (donde === "body") {
      // Se enfoca «Profesor» y se sale a una zona no enfocable antes de la respuesta: el foco cae al body sin `focusin`.
      filtro().blur();
      await pausa();
      expect(document.body).toHaveFocus();
    }
    const enfocado = enProfesor ? filtro() : donde === "otro" ? selector() : document.body;
    if (donde !== "carrera") expect(enfocado).toHaveFocus();
    if (donde === "carrera") {
      // La carrera: el foco sale de «Profesor» y el 200 vacío retira el selector sin que corra ningún `setTimeout(0)`.
      expect(filtro()).toHaveFocus();
      await act(async () => {
        filtro().blur();
        soltar25(json(200, g3SinDocentes));
      });
      expect(screen.queryByRole("combobox", { name: "Profesor" })).toBeNull();
      expect(selector()).not.toHaveFocus();
      expect(document.body).toHaveFocus();
      return;
    }
    soltar25(json(200, g3SinDocentes));
    await waitFor(() => expect(screen.queryByRole("combobox", { name: "Profesor" })).toBeNull());
    await pausa();
    if (enProfesor) {
      expect(document.activeElement, "el foco no cae al body").not.toBe(document.body);
      expect(selector()).toHaveFocus();
    } else if (donde === "otro") {
      expect(selector()).toHaveFocus();
      expect(document.activeElement).toBe(enfocado);
    } else {
      expect(selector()).not.toHaveFocus();
      expect(document.body).toHaveFocus();
    }
  });
});
