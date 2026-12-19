// Escenarios @delegado_a_vitest de US-371 en specs/027-trabajos-de-los-alumnos/aceptacion/de_quien_es_cada_archivo.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados, con los 11 evaluados de la 410 de 99000001 a 99000011.
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { abrirP14, asignar, casilla, CODIGOS, codigo, cuenta, datos410, elegirPieza, marcar, observarGuardado, pdf, plantilla450002, tarjetaDe, tarjetas, textoDeCuenta } from "./comun";

observarGuardado();

const tresArchivos = () => [pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf")];

describe("US-371 · Indicar de quién es cada archivo", () => {
  it("Un archivo queda ligado a los 5 integrantes de su grupo", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 5) }]);
    expect(tarjetaDe(0).getByText("5 marcados")).toBeInTheDocument();
    expect(CODIGOS.slice(0, 5).every((c) => casilla(0, c).checked)).toBe(true);
    expect(CODIGOS.slice(5).some((c) => casilla(0, c).checked)).toBe(false);
    expect(within(cuenta()).getByText("5 de 11 evaluados con su trabajo")).toBeInTheDocument();
  });

  it("Un archivo queda ligado a un solo alumno", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("c.pdf"), codigos: [codigo(11)] }]);
    expect(tarjetaDe(0).getByText("1 marcado")).toBeInTheDocument();
    expect(CODIGOS.filter((c) => casilla(0, c).checked)).toEqual([codigo(11)]);
  });

  it("Cada archivo elige una pieza de la plantilla", async () => {
    const a = await abrirP14(datos410({ plantilla: plantilla450002() }));
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: [] }]);
    const lista = tarjetaDe(0).getByRole("combobox");
    expect(within(lista).getAllByRole("option").map((o) => o.textContent)).toEqual(["Trabajo", "Bitácora"]);
    await elegirPieza(a, 0, "Bitácora");
    expect(lista).toHaveDisplayValue("Bitácora");
  });

  it("Un no evaluado no aparece para elegir", async () => {
    // La ruta 32 ya viene sin 99000012 ni 99000013, rechazadas en el export.
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: [] }]);
    expect(tarjetaDe(0).getAllByRole("checkbox")).toHaveLength(11);
    expect(tarjetaDe(0).queryByRole("checkbox", { name: /99000012|99000013/ })).toBeNull();
    expect(tarjetaDe(0).getAllByRole("checkbox").map((c) => c.getAttribute("aria-label")?.slice(0, 8))).toEqual(CODIGOS);
  });

  it("Quitar un código lo deja sin trabajo", async () => {
    const a = await abrirP14();
    await asignar(a, [
      { archivo: tresArchivos()[0], codigos: CODIGOS.slice(0, 5) },
      { archivo: tresArchivos()[1], codigos: CODIGOS.slice(5, 10) },
      { archivo: tresArchivos()[2], codigos: [codigo(11)] },
    ]);
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
    await marcar(a, 2, [codigo(11)]);
    expect(within(cuenta()).getByText("10 de 11 evaluados con su trabajo")).toBeInTheDocument();
    expect(within(cuenta()).getByText("Falta el trabajo de 1 evaluado, 99000011.")).toBeInTheDocument();
  });

  it("la cuenta de casillas marcadas va en singular con 1 y en plural con 0 o con 2 o más", async () => {
    const a = await abrirP14();
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: [] }]);
    expect(tarjetaDe(0).getByText("0 marcados")).toBeInTheDocument();
    await marcar(a, 0, [codigo(1)]);
    expect(tarjetaDe(0).getByText("1 marcado")).toBeInTheDocument();
    await marcar(a, 0, [codigo(2)]);
    expect(tarjetaDe(0).getByText("2 marcados")).toBeInTheDocument();
  });

  it("La asignación no se guarda en el navegador ni en el servidor", async () => {
    const abrir = vi.fn();
    vi.stubGlobal("indexedDB", { open: abrir });
    const a = await abrirP14();
    await asignar(a, [
      { archivo: tresArchivos()[0], codigos: CODIGOS.slice(0, 5) },
      { archivo: tresArchivos()[1], codigos: CODIGOS.slice(5, 10) },
      { archivo: tresArchivos()[2], codigos: [codigo(11)] },
    ]);
    expect(tarjetas()).toHaveLength(3);
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
    expect(abrir).not.toHaveBeenCalled();
    expect(a.llamadas.map((l) => `${l.metodo} ${l.ruta}`)).toEqual(["GET /api/secciones/410/trabajos"]);
    expect(textoDeCuenta()).toContain("11 de 11 evaluados con su trabajo");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
