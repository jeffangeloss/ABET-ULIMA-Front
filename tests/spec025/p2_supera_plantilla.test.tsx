// Spec 025, FR-351 y R25-060 (T746). P2 «Mis secciones» no ofrece «Puede descargarlo» en una carga que supera la plantilla: el Back
// responde 422 en la ruta 7 y ese R-17 no se puede generar. Solo datos inventados. Cada esperado va escrito a mano.
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { lecturaDelPaso } from "../../src/servicios/siguiente_paso";
import { abrir, analisisDe, coordinacionCurso, declarada, profesor999002, publicada, sinDescargar, superaDeclarada } from "./comun";

const MENSAJE_COORDINACION = "El R-17 de esta sección no cabe en la plantilla.";
const MENSAJE_PROFESOR = "El R-17 de esta sección no cabe en la plantilla. Escriba a la coordinación de su carrera.";
const LINEA_DE_HOY = "Revise el resultado de la carga para completar lo que falte y descargar el R-17.";

/** La tarjeta de P2 de una sección, por el código de su curso y su número. */
const tarjetaDe = (curso: string, numero: string) => {
  const titulo = screen.getAllByRole("heading", { level: 2 }).find((h) => h.textContent?.startsWith(`${curso} `) && h.textContent.includes(`sección ${numero},`));
  return titulo!.closest("li") as HTMLElement;
};

/** Abre P2 y espera el camino de la sección. Devuelve su tarjeta y su paso 4. */
async function paso4De(m: Parameters<typeof abrir>[0], curso: string, numero: string) {
  abrir({ ...m, fragmento: "#/secciones" });
  await waitFor(() => expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(0));
  await waitFor(() => expect(within(tarjetaDe(curso, numero)).queryByRole("group", { name: "Camino de la sección" })).not.toBeNull());
  const tarjeta = tarjetaDe(curso, numero);
  const paso = tarjeta.querySelectorAll("[data-paso]")[3] as HTMLElement;
  return { tarjeta, paso };
}

const ocurrencias = (texto: string, de: string) => texto.split(de).length - 1;

describe("P2 con una carga que supera la plantilla", () => {
  it.each([
    { papel: "profesor", usuario: profesor999002, curso: "999002", numero: "901", seccion: "999002/901", espera: MENSAJE_PROFESOR, noEspera: null },
    {
      papel: "coordinación que dicta",
      usuario: coordinacionCurso(),
      curso: "999001",
      numero: "902",
      seccion: "999001/902",
      espera: MENSAJE_COORDINACION,
      noEspera: "Escriba a la coordinación",
    },
  ])("En P2 una carga con más PI que la plantilla y declarada no ofrece la descarga ($papel)", async ({ usuario, curso, numero, seccion, espera, noEspera }) => {
    const { tarjeta, paso } = await paso4De({ usuario, secciones: [superaDeclarada(seccion)] }, curso, numero);
    expect(paso.querySelector("[data-sin-descarga]")?.textContent).toBe("No disponible");
    expect(paso.querySelector("[data-descargable], [data-marca]")).toBeNull();
    // Sin etiqueta de color y fuera de la lectura: el lector de pantalla oye solo el sr-only del paso.
    const visible = paso.querySelector("[data-sin-descarga]") as HTMLElement;
    expect(visible.getAttribute("aria-hidden")).toBe("true");
    expect(visible.className).toContain("text-tinta");
    expect(visible.className).not.toMatch(/(^|\s)(bg-|rounded-full)/);
    expect(paso.querySelector(".sr-only")?.textContent).toBe("Paso 4 de 4, no disponible. Descargar el R-17");
    const texto = tarjeta.textContent ?? "";
    expect(texto).not.toContain("Puede descargarlo");
    expect(texto).not.toContain("descargar el R-17");
    expect(ocurrencias(texto, MENSAJE_COORDINACION)).toBe(1);
    expect(texto).toContain(espera);
    if (noEspera !== null) expect(texto).not.toContain(noEspera);
  });

  it("En P2 la carga que supera la plantilla con un Back sin declarada tampoco ofrece la descarga", async () => {
    const sinClave = publicada("999002/901", { r17: { listo: false, motivo: "SUPERA_PLANTILLA", provisional: null } });
    const { tarjeta, paso } = await paso4De(
      { usuario: profesor999002, secciones: [sinClave], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }) } },
      "999002",
      "901",
    );
    expect(paso.querySelector("[data-sin-descarga]")?.textContent).toBe("No disponible");
    const texto = tarjeta.textContent ?? "";
    expect(texto).not.toContain("Puede descargarlo");
    expect(texto).not.toContain("descargar el R-17");
    expect(ocurrencias(texto, MENSAJE_COORDINACION)).toBe(1);
    expect(texto).toContain(MENSAJE_PROFESOR);
  });

  it("En P2 una sección declarada que cabe en la plantilla sigue con Puede descargarlo", async () => {
    const { tarjeta, paso } = await paso4De(
      { usuario: profesor999002, secciones: [declarada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }) } },
      "999002",
      "901",
    );
    expect(paso.querySelector("[data-descargable]")?.textContent).toBe("Puede descargarlo");
    expect(paso.querySelector("[data-sin-descarga]")).toBeNull();
    expect(tarjeta.textContent).toContain(LINEA_DE_HOY);
    expect(tarjeta.textContent).not.toContain("no cabe en la plantilla");
  });

  it("En P2 una sección que cabe y no se descargó lleva su marca escrita y nunca No disponible", async () => {
    const { tarjeta, paso } = await paso4De({ usuario: profesor999002, secciones: [sinDescargar("999002/901")] }, "999002", "901");
    expect(paso.querySelector("[data-marca]")?.textContent).toBe("Ahora");
    expect(paso.querySelector("[data-sin-descarga]")).toBeNull();
    expect(tarjeta.textContent).not.toContain("No disponible");
  });
});

describe("lecturaDelPaso con sinDescarga", () => {
  it("Sin descarga el paso 4 sin marca se oye «no disponible» y con ella «puede descargarlo»", () => {
    expect(lecturaDelPaso(4, null, "Descargar el R-17", true)).toBe("Paso 4 de 4, no disponible. Descargar el R-17");
    expect(lecturaDelPaso(4, null, "Descargar el R-17", false)).toBe("Paso 4 de 4, puede descargarlo. Descargar el R-17");
    expect(lecturaDelPaso(4, null, "Descargar el R-17")).toBe("Paso 4 de 4, puede descargarlo. Descargar el R-17");
    // Con marca escrita, sinDescarga no cambia lo que se oye.
    expect(lecturaDelPaso(4, "Pendiente", "Descargar el R-17", true)).toBe("Paso 4 de 4, pendiente. Descargar el R-17");
  });
});
