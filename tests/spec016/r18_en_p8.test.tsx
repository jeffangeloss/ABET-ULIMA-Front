// Escenarios @delegado_a_vitest de US-132 en specs/016-r18-y-doble-rol/aceptacion/r18_en_p8.feature del Back (T042). Cada
// «it» lleva el título del escenario, y el esquema suma entre paréntesis el estado de su fila de Ejemplos. La ruta 20 y la
// 21 son las simuladas de siempre y la ruta 22 responde un libro inventado (contrato, sección 19). Solo datos inventados.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { errorJson, guardados, libro, NOMBRE_R18, observarGuardado, simularP8 } from "./comun";

const BOTON = "Descargar el R-18 del curso (propuesta)";
const PREPARANDO = "Preparando el R-18…";
const AVISO = "Este formato es una propuesta y no es la plantilla oficial del R-18 de la carrera.";
const NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

observarGuardado();

async function abrirP8() {
  render(<ResumenCurso periodo="2026-2" asignaturaInicial="450002" />);
  return screen.findByRole("button", { name: BOTON });
}

describe("US-132 · Descarga del R-18 desde P8", () => {
  it("La coordinación ve en P8 el botón del R-18 con su aviso de propuesta", async () => {
    simularP8();
    const boton = await abrirP8();
    expect(boton).toBeEnabled();
    expect(boton).toHaveTextContent(BOTON);
    // El aviso acompaña al botón y lo describe, para quien oye el botón sin ver la pantalla.
    expect(screen.getByText(AVISO)).toBeInTheDocument();
    expect(boton).toHaveAccessibleDescription(AVISO);
    // Es un botón secundario, no el principal.
    expect(boton.className).toContain("border-tinta");
    expect(boton.className).not.toContain("bg-institucional");
  });

  it("El botón se deshabilita mientras se arma el archivo", async () => {
    let soltar: (r: Response) => void = () => undefined;
    const { r18s } = simularP8(() => new Promise<Response>((resolver) => (soltar = resolver)));
    const boton = await abrirP8();
    // La región de estado ya está dibujada y vacía antes de pulsar, para que el cambio llegue al lector de pantalla.
    const region = document.querySelector("[data-componente='estado-r18']");
    expect(region).not.toBeNull();
    expect(region).toHaveAttribute("role", "status");
    expect(region?.textContent).toBe("");
    await userEvent.click(boton);
    await waitFor(() => expect(boton).toHaveTextContent(PREPARANDO));
    expect(boton).toBeDisabled();
    expect(region?.textContent).toBe(PREPARANDO);
    expect(r18s).toHaveLength(1);
    soltar(libro());
    await waitFor(() => expect(boton).toBeEnabled());
    expect(boton).toHaveTextContent(BOTON);
    expect(region?.textContent).toBe("");
  });

  it.each([
    { estado: 409, detail: "Ninguna sección del curso tiene una carga publicada para el R-18." },
    { estado: 403, detail: "Esta página es de la Coordinación." },
  ])("Un error de la ruta 22 muestra el detail de la API ($estado)", async ({ estado, detail }) => {
    simularP8(() => errorJson(estado, detail));
    const boton = await abrirP8();
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(boton).toBeEnabled();
    expect(guardados).toEqual([]);
  });

  it("Sin respuesta del servicio P8 lo dice sin inventar un archivo", async () => {
    simularP8(() => {
      throw new TypeError("sin red");
    });
    const boton = await abrirP8();
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toHaveTextContent(NO_RESPONDE);
    expect(boton).toBeEnabled();
    expect(guardados).toEqual([]);
  });

  it("Un nombre de archivo que no cumple el patrón se reemplaza por el nombre por defecto", async () => {
    simularP8(() => libro("../R018 raro.xlsx"));
    const boton = await abrirP8();
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(guardados[0].nombre).toBe(NOMBRE_R18);
  });
});

describe("US-132 · lo que el botón no debe hacer", () => {
  it("con un nombre válido guarda el archivo con ese nombre y pide solo la ruta 22 con GET", async () => {
    const { r18s } = simularP8();
    const boton = await abrirP8();
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(guardados[0].nombre).toBe(NOMBRE_R18);
    expect(r18s[0].url).toBe("/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002");
    expect((r18s[0].init?.method ?? "GET").toUpperCase()).toBe("GET");
  });

  it("un error anterior desaparece al pulsar otra vez y no deja un archivo a medias", async () => {
    let intento = 0;
    simularP8(() => (++intento === 1 ? errorJson(409, "Ninguna sección del curso tiene una carga publicada para el R-18.") : libro()));
    const boton = await abrirP8();
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sin periodo no hay botón ni se llama a la ruta 22", async () => {
    const { r18s } = simularP8();
    render(<ResumenCurso />);
    await screen.findByRole("group", { name: "Tablero de Resumen Curso" });
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    expect(r18s).toEqual([]);
  });

  it("mientras la ruta 20 no responde no hay botón", async () => {
    simularP8();
    render(<ResumenCurso periodo="2026-2" asignaturaInicial="450002" />);
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    await screen.findByRole("button", { name: BOTON });
  });

  it("el botón y su aviso no traen correos, códigos de estudiante ni la palabra undefined", async () => {
    simularP8();
    await abrirP8();
    const cuerpo = document.body.textContent ?? "";
    expect(cuerpo).not.toMatch(/@/);
    expect(cuerpo).not.toMatch(/undefined|NaN|null/);
    expect(within(document.body).queryByText(/\b\d{8}\b/)).toBeNull();
  });

  it("cambia de curso y el error del anterior no se queda en pantalla", async () => {
    simularP8(() => errorJson(409, "Ninguna sección del curso tiene una carga publicada para el R-18."));
    const boton = await abrirP8();
    await userEvent.click(boton);
    await screen.findByRole("alert");
    // Elegir otro curso en el segmentador CURSO deja el botón de ese curso, sin el error del anterior.
    await userEvent.click(within(document.querySelector('[data-segmentador="CURSO"]') as HTMLElement).getByRole("button", { name: /Sistemas Ambientales/ }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: BOTON })).toBeEnabled();
  });
});
