// Escenarios @delegado_a_vitest de US-366 y US-367 en specs/027-trabajos-de-los-alumnos/aceptacion/trabajos_en_el_avance.feature del Back
// (T897 y T898). Cada «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. Solo datos
// inventados: la 410 con carga y la 417 sin ella, con la aplicación entera y la ruta 17 simulada.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { abrir, avanceCon, direccionAmb } from "../spec025/comun";
import type { Avance, TrabajosDeAvance } from "../../src/servicios/tipos";

const PREFIJO = "Trabajos de los alumnos";

/** La ruta 17 con la 410 publicada y la 417 sin carga, con el campo «trabajos» de la 410 como se pida y sin la clave si es `ausente`. */
function avance(trabajos: TrabajosDeAvance | null | "ausente", de417: TrabajosDeAvance | null | "ausente" = null): Avance {
  const base = avanceCon({ "999001/901": "PUBLICADA", "999001/902": "SIN_CARGA" });
  const [a, b] = base.secciones;
  const con = (s: typeof a, numero: string, t: TrabajosDeAvance | null | "ausente") => ({ ...s, numero, ...(t === "ausente" ? {} : { trabajos: t }) });
  return { ...base, secciones: [con(a, "410", trabajos), con(b, "417", de417)] };
}

const abrirP7 = (datos: Avance) => abrir({ usuario: direccionAmb, fragmento: "#/avance", avance: datos });
const filaDe = async (numero: string) => (await screen.findByText(new RegExp(`\\b${numero}\\b`), { selector: "li *" })).closest("li")!;

describe("US-366 · Los trabajos de los alumnos en el avance", () => {
  it.each([
    ["COMPLETO", 11, 11, "Trabajos de los alumnos, 11 de 11 evaluados, completo."],
    ["INCOMPLETO", 11, 8, "Trabajos de los alumnos, 8 de 11 evaluados."],
    ["SIN_REVISAR", 11, null, "Trabajos de los alumnos sin revisar."],
    ["REVISAR_DE_NUEVO", 11, null, "Trabajos de los alumnos por revisar de nuevo, el export o la plantilla cambió."],
  ] as const)("Cada estado de los trabajos tiene su texto en P7 (%s)", async (estado, evaluados, ligados, texto) => {
    abrirP7(avance({ estado, evaluados, ligados }));
    const fila = await filaDe("410");
    expect(within(fila).getByText(texto)).toBeInTheDocument();
  });

  it("La sección sin carga publicada no lleva línea de trabajos", async () => {
    abrirP7(avance({ estado: "INCOMPLETO", evaluados: 11, ligados: 8 }, null));
    const fila = await filaDe("417");
    expect(fila.textContent).not.toContain(PREFIJO);
  });

  it("Un Back sin el campo trabajos no rompe la lista", async () => {
    abrirP7(avance("ausente", "ausente"));
    const fila410 = await filaDe("410");
    expect(await filaDe("417")).toBeInTheDocument();
    expect(fila410.textContent).not.toContain(PREFIJO);
    expect(document.body.textContent).not.toContain(PREFIJO);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("El texto de los trabajos no depende solo del color", async () => {
    abrirP7(avance({ estado: "INCOMPLETO", evaluados: 11, ligados: 8 }));
    const fila = await filaDe("410");
    expect(fila.tagName).toBe("LI");
    const linea = within(fila).getByText("Trabajos de los alumnos, 8 de 11 evaluados.");
    expect(fila.contains(linea)).toBe(true);
    expect(linea.closest("td, th, tr, table")).toBeNull();
    // Leída sin estilos, la línea dice lo mismo, porque el texto es el del elemento y no una clase.
    expect(linea.textContent).toBe("Trabajos de los alumnos, 8 de 11 evaluados.");
  });
});
