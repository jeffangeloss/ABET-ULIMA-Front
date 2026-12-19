// Escenarios @delegado_a_vitest de US-369 en specs/027-trabajos-de-los-alumnos/aceptacion/archivos_sueltos.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario. Solo datos inventados, con archivos armados en memoria.
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { abrirP14, archivo, datos410, docx, elegir, esperarArchivos, pdf, tarjetas, observarGuardado } from "./comun";

observarGuardado();

const sha256 = async (f: File) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer())), (b) => b.toString(16).padStart(2, "0")).join("");

describe("US-369 · Los archivos sueltos", () => {
  it("Los archivos elegidos se listan con su huella abreviada", async () => {
    const a = await abrirP14();
    const archivos = [pdf("uno.pdf"), pdf("dos.pdf"), docx("tres.docx")];
    await elegir(a, archivos);
    await esperarArchivos(3);
    expect(tarjetas()).toHaveLength(3);
    for (const [i, f] of archivos.entries()) {
      expect(within(tarjetas()[i]).getByText((await sha256(f)).slice(0, 8))).toBeInTheDocument();
    }
  });

  it("El nombre original nunca se muestra entero", async () => {
    const entero = "informe_final_del_curso_version_definitiva_para_acreditacion.pdf";
    const a = await abrirP14();
    await elegir(a, [pdf(entero)]);
    await esperarArchivos(1);
    expect(within(tarjetas()[0]).getByRole("heading", { level: 3 })).toHaveTextContent("inform….pdf");
    expect(document.body.textContent).not.toContain(entero);
    expect(document.body.innerHTML).not.toContain("informe_final_del_curso");
  });

  it("El mismo archivo elegido dos veces se lista una vez", async () => {
    const a = await abrirP14();
    await elegir(a, [pdf("contrato.pdf", "mismo contenido")]);
    await esperarArchivos(1);
    await elegir(a, [pdf("contrato.pdf", "mismo contenido")]);
    expect(await screen.findByText("Ya está en la lista.")).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(1);
  });

  it("Un archivo de más de 100 MB se rechaza antes de leerlo", async () => {
    const a = await abrirP14();
    const digest = vi.spyOn(crypto.subtle, "digest");
    const grande = pdf("grande.pdf");
    Object.defineProperty(grande, "size", { value: 100 * 1024 * 1024 + 1 });
    const leer = vi.fn(grande.arrayBuffer.bind(grande));
    Object.defineProperty(grande, "arrayBuffer", { value: leer });
    await elegir(a, [grande]);
    expect(await within(await screen.findByRole("alert")).findByText("Pasa de 100 MB.")).toBeInTheDocument();
    expect(digest).not.toHaveBeenCalled();
    expect(leer).not.toHaveBeenCalled();
    expect(tarjetas()).toHaveLength(0);
  });

  it("Un archivo que no se puede leer se anuncia y los demás siguen", async () => {
    const a = await abrirP14();
    const mala = pdf("mala.pdf");
    Object.defineProperty(mala, "arrayBuffer", { value: () => Promise.reject(new Error("lectura inventada")) });
    await elegir(a, [pdf("buena.pdf"), mala]);
    expect(await within(await screen.findByRole("alert")).findByText("No se pudo leer. Puede estar dañado.")).toBeInTheDocument();
    await esperarArchivos(1);
    expect(within(tarjetas()[0]).getByRole("heading", { level: 3 })).toHaveTextContent("buena….pdf");
  });

  it("Un navegador sin crypto.subtle lo dice como alerta", async () => {
    const a = await abrirP14();
    vi.stubGlobal("crypto", {});
    await elegir(a, [pdf("uno.pdf")]);
    expect(await within(await screen.findByRole("alert")).findByText("Este navegador no calcula la huella de los archivos. Use Chrome, Edge, Firefox o Safari actualizados.")).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(0);
  });

  it("Ninguna petición lleva bytes de un archivo", async () => {
    const a = await abrirP14(datos410());
    await elegir(a, [pdf("uno.pdf"), pdf("dos.pdf"), docx("tres.docx")]);
    await esperarArchivos(3);
    expect(a.llamadas.map((l) => `${l.metodo} ${l.ruta}`)).toEqual(["GET /api/secciones/410/trabajos"]);
    expect(a.llamadas.every((l) => l.init?.body === undefined)).toBe(true);
    expect(archivo("x.pdf", "x")).toBeTruthy();
  });
});
