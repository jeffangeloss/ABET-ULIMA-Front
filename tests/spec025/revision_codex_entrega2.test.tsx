// Revisión de código de la entrega 2 de la spec 025: el periodo de la cabecera al ir de P13 a P12 (FR-277) y el paso 4 del Camino tras
// declarar otra vez el R-18 (FR-305 y AD-492). Solo datos inventados (999001 y 999002, cuentas @example.invalid).
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { borradorClasificado, declaraEl, DESACTUALIZADA, DECLARAR, RUTA_31 } from "../spec022/analisis_comun";
import {
  abrir,
  abrirP12DelCurso,
  ajena,
  avanceConR17,
  coordinacionCurso,
  cursoCon,
  DECLARACION_AL_DIA,
  declarada,
  direccionAmb,
  entradaDelMenu,
  esperarP13,
  indicadoresDe,
  listaLa,
  lineaDelPaso,
  marcasDe,
  PERIODO,
  R17_LISTO,
  R17_SIN_CARGA,
  respuestaJson,
  tarjeta,
} from "./comun";

const OTRO = "2026-1";
const CAUSA = "El tema se dictó con retraso.";
const ACCION = "Adelantar el tema.";
const TODOS = [listaLa("901"), listaLa("902"), listaLa("903")];

/** El mundo de `abrir` con dos periodos en la cabecera: 2026-2 vigente y 2026-1. */
const conDosPeriodos = (m: Parameters<typeof abrir>[0]): Parameters<typeof abrir>[0] => ({
  ...m,
  rutas: { ...m.rutas, "GET /api/periodos": respuestaJson(200, { vigente: PERIODO, periodos: [PERIODO, OTRO] }) },
});

/** Elige 2026-1 en la cabecera y devuelve su selector. */
async function elegirOtroPeriodo() {
  const selector = await screen.findByLabelText("Periodo");
  await userEvent.selectOptions(selector, OTRO);
  expect(selector).toHaveValue(OTRO);
  return selector;
}

/** Las llamadas a la ruta 29 que salieron después de la cuenta dada. */
const r29Desde = (api: ReturnType<typeof abrir>, antes: number) => api.r29().slice(antes);

describe("El periodo de la cabecera al ir de P13 a P12", () => {
  it("El botón del R-18 de P13 abre P12 con el periodo vigente aunque la cabecera muestre otro", async () => {
    const api = abrir(
      conDosPeriodos({
        usuario: coordinacionCurso(),
        fragmento: "#/secciones",
        secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
        cursos: { "999001": cursoCon(TODOS) },
      }),
    );
    const selector = await elegirOtroPeriodo();
    await userEvent.click(entradaDelMenu());
    await esperarP13();
    const t = await tarjeta();
    const antes = api.r29().length;
    await userEvent.click(t.getByRole("button", { name: "Ir a escribir el análisis del curso 999001" }));
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await waitFor(() => expect(r29Desde(api, antes).length).toBeGreaterThan(0));
    expect(r29Desde(api, antes).map((l) => [l.asignatura, l.periodo])).not.toContainEqual(["999001", OTRO]);
    expect(r29Desde(api, antes).at(-1)).toMatchObject({ asignatura: "999001", periodo: PERIODO });
    expect(selector).toHaveValue(PERIODO);
  });

  it("El botón al R-18 que P13 deja fuera de la tarjeta abre P12 con el periodo vigente", async () => {
    const api = abrir(
      conDosPeriodos({
        usuario: coordinacionCurso(),
        fragmento: "#/secciones",
        secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
        cursos: { "999001": cursoCon(TODOS, { declaracion: DECLARACION_AL_DIA }) },
        rutas: { "GET /api/cargas/502/indicadores": respuestaJson(200, indicadoresDe(502, ["1.1"])) },
      }),
    );
    const selector = await elegirOtroPeriodo();
    await userEvent.click(entradaDelMenu());
    const antes = api.r29().length;
    await userEvent.click(await screen.findByRole("button", { name: "Ver el R-18 del curso 999001" }));
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await waitFor(() => expect(r29Desde(api, antes).length).toBeGreaterThan(0));
    expect(r29Desde(api, antes).map((l) => l.periodo)).not.toContain(OTRO);
    expect(selector).toHaveValue(PERIODO);
  });

  it("El botón de «La carrera» abre P12 con el periodo vigente aunque la cabecera muestre otro", async () => {
    const api = abrir(
      conDosPeriodos({
        usuario: direccionAmb,
        fragmento: "#/secciones",
        avance: avanceConR17({ "999002/901": ["SIN_CARGA", R17_SIN_CARGA] }),
      }),
    );
    const selector = await elegirOtroPeriodo();
    await userEvent.click(entradaDelMenu());
    const antes = api.r29().length;
    await userEvent.click(await screen.findByRole("button", { name: "Ir a 999002 para ver qué falta" }));
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await waitFor(() => expect(r29Desde(api, antes).length).toBeGreaterThan(0));
    expect(r29Desde(api, antes).map((l) => [l.asignatura, l.periodo])).not.toContainEqual(["999002", OTRO]);
    expect(r29Desde(api, antes).at(-1)).toMatchObject({ asignatura: "999002", periodo: PERIODO });
    expect(selector).toHaveValue(PERIODO);
  });

  it("El enlace al R-18 de P7 abre P12 con el periodo de la cabecera y no lo cambia", async () => {
    const avance = avanceConR17({
      "999001/901": ["PUBLICADA", R17_LISTO],
      "999001/902": ["PUBLICADA", R17_LISTO],
      "999001/903": ["PUBLICADA", R17_LISTO],
    });
    const api = abrir(
      conDosPeriodos({
        usuario: coordinacionCurso(["999001"], false),
        fragmento: "#/avance",
        rutas: {
          "GET /api/avance": (url) => respuestaJson(200, { ...avance, periodo: url.searchParams.get("periodo") ?? PERIODO }),
        },
        cursos: { "999001": cursoCon(TODOS) },
      }),
    );
    const selector = await elegirOtroPeriodo();
    const antes = api.r29().length;
    await userEvent.click(await screen.findByRole("button", { name: "Ver el R-18 del curso" }));
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await waitFor(() => expect(r29Desde(api, antes).some((l) => l.asignatura === "999001" && l.periodo === OTRO)).toBe(true));
    expect(r29Desde(api, antes).filter((l) => l.asignatura === "999001").map((l) => l.periodo)).not.toContain(PERIODO);
    expect(selector).toHaveValue(OTRO);
  });
});

describe("El paso 4 del Camino de P12 tras declarar otra vez", () => {
  const desactualizado = (cambios: Parameters<typeof cursoCon>[1] = {}) =>
    cursoCon(TODOS, {
      declaracion: { declarada_en: "2026-12-10T20:30:00Z", indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA, accion: ACCION, categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const] }] },
      desactualizada: true,
      borrador: borradorClasificado(2, CAUSA, ACCION),
      ...cambios,
    });

  async function declararOtraVez(curso: ReturnType<typeof desactualizado>) {
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": curso },
      rutas: { [`POST ${RUTA_31}`]: declaraEl("2026-12-19T15:00:00Z") },
    });
    expect(await screen.findByText(DESACTUALIZADA)).toBeInTheDocument();
    const boton = await screen.findByRole("button", { name: DECLARAR });
    await waitFor(() => expect(boton).toBeEnabled());
    fireEvent.click(boton);
    await waitFor(() => expect(lineaDelPaso()).toHaveTextContent("Paso 4 de 4"));
    return screen.getByRole("group", { name: "Camino del R-18 del curso" });
  }

  it("Declarar otra vez un R-18 descargado deja el paso 4 sin la marca «Hecho»", async () => {
    const camino = await declararOtraVez(desactualizado({ descargado: true }));
    expect(marcasDe(camino)).toEqual(["Hecho", "Hecho", "Hecho", "Ahora"]);
  });

  it("Declarar otra vez sin `descargado` en la ruta 29 deja el paso 4 en «Puede descargarlo»", async () => {
    const camino = await declararOtraVez(desactualizado());
    expect(marcasDe(camino)).toEqual(["Hecho", "Hecho", "Hecho", "Puede descargarlo"]);
  });
});
