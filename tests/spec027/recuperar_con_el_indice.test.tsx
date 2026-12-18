// Escenarios @delegado_a_vitest de US-377 en specs/027-trabajos-de-los-alumnos/aceptacion/recuperar_con_el_indice.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados: los tres trabajos de US-376 y variantes de su índice.
import { cleanup, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrirP14, archivo, asignar, casilla, CODIGOS, codigo, cuenta, csvDe, descargar, filasDelCsv, docx, elegir, entradaDelIndice, esperarArchivos,
  observarGuardado, pdf, tarjetaDe, tarjetas, textoDeCuenta, textoDe,
} from "./comun";

observarGuardado();

/** Los tres archivos de US-376, un grupo cada uno, con su paquete bajado: el índice y todas las entradas. */
async function paqueteDeTresArchivos() {
  const archivos = [pdf("g1.pdf"), pdf("g2.pdf"), docx("g3.docx")];
  const a = await abrirP14();
  await asignar(a, [
    { archivo: archivos[0], codigos: CODIGOS.slice(0, 3) },
    { archivo: archivos[1], codigos: CODIGOS.slice(3, 6) },
    { archivo: archivos[2], codigos: CODIGOS.slice(6) },
  ]);
  const { entradas } = await descargar(a);
  cleanup();
  return { archivos, entradas, csv: textoDe(csvDe(entradas).bytes).replace(/^﻿/, "") };
}

/** Abre P14 otra vez, elige los archivos y recupera con el índice dado. */
async function recuperarCon(archivos: File[], indice: string | Uint8Array, extra: File[] = []) {
  const a = await abrirP14();
  await elegir(a, [...archivos, ...extra]);
  await a.usuario.upload(entradaDelIndice(), archivo("indice.csv", indice, "text/csv"));
  return a;
}

const marcados = () => tarjetas().map((_, i) => CODIGOS.filter((c) => casilla(i, c).checked));

describe("US-377 · Recuperar la asignación con el índice", () => {
  it("Con los mismos archivos y el índice la asignación vuelve", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    await recuperarCon(archivos, csv);
    expect(await screen.findByText("Se recuperaron 3 archivos.")).toBeInTheDocument();
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
    expect(marcados()).toEqual([CODIGOS.slice(0, 3), CODIGOS.slice(3, 6), CODIGOS.slice(6)]);
    expect(tarjetas().map((_, i) => tarjetaDe(i).getByRole("combobox"))).toHaveLength(3);
  });

  it("Un archivo cambiado queda sin asignar", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    await recuperarCon([archivos[0], archivos[1], docx("g3.docx", "con un byte cambiado")], csv);
    expect(await screen.findByText("Se recuperaron 2 archivos.")).toBeInTheDocument();
    expect(screen.getByText("1 archivo no coincide con el índice y queda sin asignar.")).toBeInTheDocument();
    expect(marcados()).toEqual([CODIGOS.slice(0, 3), CODIGOS.slice(3, 6), []]);
    expect(tarjetaDe(2).getByText("0 marcados")).toBeInTheDocument();
  });

  it("los avisos de recuperar van en singular con 1 y en plural con 2 o más", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    await recuperarCon([archivos[0], pdf("g2.pdf", "cambiado"), docx("g3.docx", "cambiado")], csv);
    expect(await screen.findByText("Se recuperó 1 archivo.")).toBeInTheDocument();
    expect(screen.getByText("2 archivos no coinciden con el índice y quedan sin asignar.")).toBeInTheDocument();
    expect(screen.queryByText("Se recuperaron 1 archivos.")).toBeNull();
  });

  it("Un índice de otra sección se rechaza", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    await recuperarCon(archivos, csv.replace(/^410;/gm, "411;"));
    expect(await screen.findByText("El índice es de otra sección.")).toBeInTheDocument();
    expect(marcados()).toEqual([[], [], []]);
    expect(textoDeCuenta()).toContain("0 de 11 evaluados con su trabajo");
  });

  it("Un índice de una carga anterior avisa y no recupera", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    await recuperarCon(archivos, csv.replace(/^410;4101;/gm, "410;4090;"));
    expect(await screen.findByText("El índice es de un export anterior. Asigne los archivos de nuevo.")).toBeInTheDocument();
    expect(marcados()).toEqual([[], [], []]);
    expect(textoDeCuenta()).toContain("0 de 11 evaluados con su trabajo");
  });

  it("Un índice vuelto a guardar por Excel se lee", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    // Excel en una región con coma decimal guarda con punto y coma y entrecomilla cada campo.
    const deExcel = csv
      .split("\r\n")
      .filter((l) => l !== "")
      .map((l) => l.split(";").map((c) => `"${c}"`).join(";"))
      .join("\r\n");
    await recuperarCon(archivos, `﻿${deExcel}\r\n`);
    expect(await screen.findByText("Se recuperaron 3 archivos.")).toBeInTheDocument();
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
  });

  it("Un índice con coma también se recupera", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    const conComa = csv
      .split("\r\n")
      .filter((l) => l !== "")
      .map((l) => l.split(";").map((c) => (c.includes(",") || c.includes(" ") ? `"${c}"` : c)).join(","))
      .join("\r\n");
    await recuperarCon(archivos, `\uFEFF${conComa}\r\n`);
    expect(await screen.findByText("Se recuperaron 3 archivos.")).toBeInTheDocument();
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
  });

  it("Un código que ya no es evaluado no vuelve", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    const fila = csv.split("\r\n").find((l) => l.includes(`;${codigo(1)};`))!.split(";");
    fila[2] = codigo(12);
    const a = await recuperarCon(archivos, `${csv}${fila.join(";")}\r\n`);
    expect(await screen.findByText("Se recuperaron 3 archivos.")).toBeInTheDocument();
    expect(marcados()).toEqual([CODIGOS.slice(0, 3), CODIGOS.slice(3, 6), CODIGOS.slice(6)]);
    expect(screen.queryByRole("checkbox", { name: /^99000012/ })).toBeNull();
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
    const { entradas } = await descargar(a);
    expect(csvDe(entradas).texto).not.toContain(codigo(12));
    expect(filasDelCsv(csvDe(entradas).texto).filas.some((f) => f.includes(codigo(12)))).toBe(false);
  });

  it("Un código que Excel dejó en siete cifras se completa con ceros", async () => {
    const { archivos, csv } = await paqueteDeTresArchivos();
    const fila = csv.split("\r\n").find((l) => l.includes(`;${codigo(1)};`))!.split(";");
    // Siete cifras, sin el cero a la izquierda que Excel quitó: completado con ceros no es de ningún evaluado.
    fila[2] = "9900012";
    await recuperarCon(archivos, `${csv}${fila.join(";")}\r\n`);
    expect(await screen.findByText("Se recuperaron 3 archivos.")).toBeInTheDocument();
    expect(marcados()).toEqual([CODIGOS.slice(0, 3), CODIGOS.slice(3, 6), CODIGOS.slice(6)]);
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
  });

  it("Una rúbrica que arma el sistema no se recupera ni se cuenta", async () => {
    const { archivos, entradas, csv } = await paqueteDeTresArchivos();
    const rubricas = entradas.filter((e) => /_Rubrica_(de_medicion|general)\.xlsx$/.test(e.nombre));
    expect(rubricas).toHaveLength(4);
    const sueltas = rubricas.map((r) => archivo(r.nombre.split("/").pop()!, r.bytes));
    const a = await recuperarCon(archivos, csv, sueltas);
    expect(a).toBeTruthy();
    expect(await screen.findByText("Se recuperaron 3 archivos.")).toBeInTheDocument();
    expect(screen.getAllByText("La arma el sistema al descargar.")).toHaveLength(4);
    await esperarArchivos(3);
    expect(within(cuenta()).getByText("11 de 11 evaluados con su trabajo")).toBeInTheDocument();
  });
});
