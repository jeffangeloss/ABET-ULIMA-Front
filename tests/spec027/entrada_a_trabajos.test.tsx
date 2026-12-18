// Escenarios @delegado_a_vitest de US-368 en specs/027-trabajos-de-los-alumnos/aceptacion/entrada_a_trabajos.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. Solo datos inventados:
// la 410 del curso 450002, con la aplicación entera y la API simulada.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  abrir, analisisDe, direccionAmb, profesor901, publicada, respuestaJson, sinExport, type Mundo,
} from "../spec025/comun";
import { abrirMisSecciones } from "../ayudas";
import { datos410, observarGuardado, tardia } from "./comun";

observarGuardado();

const ruta4 = (carga: number | null, puede: boolean) => {
  const base = carga === null ? sinExport("999001/901") : publicada("999001/901");
  return { ...base, seccion_id: 410, numero: "410", asignatura: { codigo: "450002", nombre: "Asignatura Inventada" }, carga_id: carga, puede_subir: puede };
};
const mundo = (carga: number | null = 4101, puede = true, extra: Partial<Mundo> = {}): Mundo => ({
  usuario: profesor901,
  secciones: [ruta4(carga, puede)],
  analisis: carga === null ? {} : { [carga]: (() => { const a = analisisDe("999001/901", []); return { datos: { ...a.datos, carga_id: carga }, mejora: a.mejora }; })() },
  ...extra,
});
const BOTON = "Trabajos de los alumnos";
const botonDe = () => screen.queryByRole("button", { name: BOTON });

describe("US-368 · La entrada a P14 desde Mis secciones", () => {
  it.each([
    [4101, true, true],
    [null, true, false],
    [4101, false, false],
  ])("El botón aparece solo con carga publicada y puede_subir (carga %s, puede %s)", async (carga, puede, trae) => {
    abrir(mundo(carga, puede));
    await abrirMisSecciones();
    await screen.findByText(/410/);
    expect(botonDe() !== null).toBe(trae);
    if (trae) expect(botonDe()).toHaveClass("border-tinta");
  });

  it("La dirección abre P14 de esa sección", async () => {
    abrir(mundo(4101, true, { rutas: { "GET /api/secciones/410/trabajos": respuestaJson(200, datos410()) } }));
    await abrirMisSecciones();
    await userEvent.click(await screen.findByRole("button", { name: BOTON }));
    expect(await screen.findByRole("heading", { level: 1, name: BOTON })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/secciones/410/trabajos");
    expect(await screen.findByText("450002 Asignatura Inventada, sección 410, 2026-2.")).toBeInTheDocument();
  });

  it("La espera se anuncia mientras la ruta 32 no responde", async () => {
    const lenta = tardia<Response>();
    abrir(mundo(4101, true, { fragmento: "#/secciones/410/trabajos", rutas: { "GET /api/secciones/410/trabajos": () => lenta.promesa } }));
    const espera = await screen.findByText("Cargando los evaluados de la sección…");
    expect(espera.closest("[role='status']")).not.toBeNull();
    lenta.soltar(respuestaJson(200, datos410()));
    await screen.findByText("450002 Asignatura Inventada, sección 410, 2026-2.");
  });

  it("El 409 dice que falta publicar el export", async () => {
    abrir(mundo(4101, true, { fragmento: "#/secciones/410/trabajos", rutas: { "GET /api/secciones/410/trabajos": respuestaJson(409, { detail: "La sección todavía no tiene un export publicado.", codigo: "SIN_CARGA_PUBLICADA" }) } }));
    expect(await screen.findByText("La sección todavía no tiene un export publicado. Publíquelo antes de juntar los trabajos.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ir a Mis secciones" })).toBeInTheDocument();
  });

  it("Un 403 dice que la sección no está a su cargo", async () => {
    abrir({ ...mundo(4101, true), usuario: direccionAmb, fragmento: "#/secciones/410/trabajos", rutas: { "GET /api/secciones/410/trabajos": respuestaJson(403, { detail: "La sección no está a su cargo." }) } });
    expect(await screen.findByText("La sección no está a su cargo.")).toBeInTheDocument();
  });

  it("Un error de red se anuncia como alerta", async () => {
    abrir(mundo(4101, true, { fragmento: "#/secciones/410/trabajos", rutas: { "GET /api/secciones/410/trabajos": () => Promise.reject(new TypeError("red inventada")) } }));
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.getByRole("heading", { level: 1, name: BOTON })).toBeInTheDocument();
  });

  it("El Camino de 4 pasos sigue con 4 pasos", async () => {
    abrir(mundo());
    await abrirMisSecciones();
    const tarjeta = (await screen.findByRole("button", { name: BOTON })).closest("li")!;
    const camino = within(tarjeta).getByRole("group", { name: "Camino de la sección" });
    expect(camino.querySelectorAll("[data-paso]")).toHaveLength(4);
    expect(camino.contains(screen.getByRole("button", { name: BOTON }))).toBe(false);
  });
});
