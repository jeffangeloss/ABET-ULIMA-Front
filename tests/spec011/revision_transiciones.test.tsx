import { render, screen, waitFor, within } from "@testing-library/react";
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
});
