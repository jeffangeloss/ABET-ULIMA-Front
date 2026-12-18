// Escenarios @delegado_a_vitest de US-370 en specs/027-trabajos-de-los-alumnos/aceptacion/zip_de_blackboard.feature del Back (T898).
// Cada «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrirP14, elegir, esperarArchivos, observarGuardado, pdfDe, tarjetas, zipArchivo, zipDe, zipManual } from "./comun";

observarGuardado();

const nombres = () => tarjetas().map((t) => within(t).getByRole("heading", { level: 3 }).textContent);
const bytes = (t: string) => new TextEncoder().encode(t);

describe("US-370 · El zip de Blackboard", () => {
  it("Un zip con carpetas se lista archivo por archivo", async () => {
    const zip = await zipDe([
      { nombre: "Entregas", carpeta: true },
      { nombre: "Entregas/Grupo1", carpeta: true },
      { nombre: "Entregas/Grupo1/alfa.pdf", datos: pdfDe("alfa") },
      { nombre: "Entregas/Grupo1/beta.pdf", datos: pdfDe("beta") },
      { nombre: "Entregas/Grupo2", carpeta: true },
      { nombre: "Entregas/Grupo2/gamma.docx", datos: bytes("PK gamma") },
      { nombre: "Entregas/Grupo2/delta.pdf", datos: pdfDe("delta") },
      { nombre: "Entregas/leame.pdf", datos: pdfDe("leame") },
    ]);
    const a = await abrirP14();
    await elegir(a, [zipArchivo("blackboard.zip", zip)]);
    await esperarArchivos(5);
    expect(nombres()).toHaveLength(5);
    expect(nombres().some((n) => /Grupo|Entregas/.test(n ?? ""))).toBe(false);
  });

  it("Los nombres en UTF-8 y en cp437 se leen", async () => {
    const utf8 = await zipDe([{ nombre: "Diseño_final.pdf", datos: pdfDe("utf8") }]);
    // En cp437 la ñ es el byte 0xA4 y la bandera del bit 11 va apagada.
    const nombreCp437 = Uint8Array.from([...bytes("Dise"), 0xa4, ...bytes("o_final.pdf")]);
    const cp437 = zipManual([{ nombre: nombreCp437, datos: pdfDe("cp437") }]);
    for (const [archivoZip, huella] of [[utf8, "utf8"], [cp437, "cp437"]] as const) {
      const a = await abrirP14();
      await elegir(a, [zipArchivo(`${huella}.zip`, archivoZip)]);
      await esperarArchivos(1);
      expect(nombres()).toEqual(["Diseño….pdf"]);
      expect(document.body.textContent).not.toContain("Diseño_final.pdf");
      document.body.innerHTML = "";
    }
  });

  it("Un ZIP64 se lee", async () => {
    const zip = await zipDe([{ nombre: "uno.pdf", datos: pdfDe("uno") }, { nombre: "dos.pdf", datos: pdfDe("dos") }], { zip64: true });
    const a = await abrirP14();
    await elegir(a, [zipArchivo("grande.zip", zip)]);
    await esperarArchivos(2);
    expect(nombres().sort()).toEqual(["dos….pdf", "uno….pdf"]);
  });

  it.each([
    ["una entrada cifrada", "Está cifrado."],
    ["una entrada con un método desconocido", "Usa una compresión que el sistema no lee."],
    ["una entrada con la ruta ../fuera.pdf", "Su ruta sale de la carpeta."],
    ["una entrada con la ruta /raiz/fuera.pdf", "Su ruta sale de la carpeta."],
  ])("Una entrada que no se puede leer se rechaza con su motivo (%s)", async (entrada, motivo) => {
    const datos = pdfDe("entrada");
    const una = {
      "una entrada cifrada": { nombre: bytes("cifrada.pdf"), datos, bandera: 1 },
      "una entrada con un método desconocido": { nombre: bytes("rara.pdf"), datos, metodo: 12 },
      "una entrada con la ruta ../fuera.pdf": { nombre: bytes("../fuera.pdf"), datos },
      "una entrada con la ruta /raiz/fuera.pdf": { nombre: bytes("/raiz/fuera.pdf"), datos },
    }[entrada]!;
    const a = await abrirP14();
    await elegir(a, [zipArchivo("con_una_mala.zip", zipManual([una]))]);
    expect(await within(await screen.findByRole("alert")).findByText(motivo)).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(0);
  });

  it("Un zip dentro de un zip se lista como un archivo", async () => {
    const interior = await zipDe([{ nombre: "secreto.pdf", datos: pdfDe("secreto") }]);
    const zip = await zipDe([{ nombre: "interior.zip", datos: interior }, { nombre: "trabajo.pdf", datos: pdfDe("trabajo") }]);
    const a = await abrirP14();
    await elegir(a, [zipArchivo("exterior.zip", zip)]);
    await esperarArchivos(2);
    expect(nombres().sort()).toEqual(["interi….zip", "trabaj….pdf"]);
  });

  it("Un zip dañado se anuncia como alerta", async () => {
    const zip = await zipDe([{ nombre: "uno.pdf", datos: pdfDe("uno") }, { nombre: "dos.pdf", datos: pdfDe("dos") }]);
    const a = await abrirP14();
    await elegir(a, [zipArchivo("cortado.zip", zip.slice(0, zip.length - 40))]);
    expect(await within(await screen.findByRole("alert")).findByText("No se pudo leer. Puede estar dañado.")).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(0);
  });
});
