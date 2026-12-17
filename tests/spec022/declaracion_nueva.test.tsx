// T353. El punto de montaje del análisis por PI (`AnalisisDelCursoPorIndicador`, que construye T354) avisa a P12 con `alDeclarar`
// cuando la ruta 31 responde 201. Aquí el componente se reemplaza por uno de prueba que solo llama a esa función, para comprobar
// lo que P12 hace con ella: cambia la línea «Declarado el …», quita el aviso de lo desactualizado del estado y deja la descarga a
// la vista, sin pedir otra vez la ruta 29. Solo datos inventados.
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PropsAnalisisDelCursoPorIndicador } from "../../src/componentes/AnalisisDelCursoPorIndicador";
import { abrirP12, cursoCon, cursoDescargable, DECLARACION_AL_DIA, listaLa, pendiente } from "./comun";

const montajes: PropsAnalisisDelCursoPorIndicador[] = [];

vi.mock("../../src/componentes/AnalisisDelCursoPorIndicador", () => ({
  AnalisisDelCursoPorIndicador: (props: PropsAnalisisDelCursoPorIndicador) => {
    montajes.push(props);
    // Cambio del 2026-12-17 (spec 025, T648/FR-296): tras declarar, P12 pasa el aviso con la descarga del R-18 dentro por la propiedad
    // `aviso`, y el componente la dibuja junto a «Guardar declaración». El reemplazo de prueba la dibuja igual, para que la descarga siga a la vista.
    return (
      <>
        <button
          type="button"
          onClick={() => props.alDeclarar({ ...DECLARACION_AL_DIA, declarada_en: "2026-12-10T21:45:00Z" })}
        >
          Declaración de prueba
        </button>
        {props.aviso}
      </>
    );
  },
}));

describe("T353 · P12 y el punto de montaje del análisis por PI", () => {
  it("monta el análisis con el curso listo y le pasa el periodo, la asignatura y la respuesta de la ruta 29", async () => {
    montajes.length = 0;
    abrirP12(cursoDescargable);
    await screen.findByRole("button", { name: "Declaración de prueba" });
    expect(montajes.at(-1)).toMatchObject({ periodo: "2026-2", asignatura: "999001", curso: cursoDescargable });
  });

  it("no monta el análisis con un R-17 pendiente ni con un bloqueo", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902"), pendiente("903", "DECLARACION_PENDIENTE")]));
    await screen.findByText("2 de 3 secciones con R-17 listo.");
    expect(screen.queryByRole("button", { name: "Declaración de prueba" })).toBeNull();
  });

  it("no monta el análisis con un bloqueo aunque las secciones estén listas", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902")], { listo: false, bloqueo: "REGLAS_DISTINTAS" }));
    await screen.findByText("2 de 2 secciones con R-17 listo.");
    expect(screen.queryByRole("button", { name: "Declaración de prueba" })).toBeNull();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-296): la descarga del R-18 va dentro del aviso «Declaró el R-18 del curso … Ya puede descargarlo.», que el reemplazo de prueba dibuja con `props.aviso`.
  it("una declaración nueva cambia la línea de lo declarado y deja la descarga a la vista sin pedir otra vez la ruta 29", async () => {
    const api = abrirP12(cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { declaracion: DECLARACION_AL_DIA, desactualizada: true }), {
      r22: () => new Response("PK", { status: 200 }),
    });
    await screen.findByText("Declarado el 05/12/2026 10:15");
    // Con el análisis desactualizado la descarga no existe.
    expect(screen.queryByRole("button", { name: "Descargar el R-18" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Declaración de prueba" }));
    // 21:45 UTC es 16:45 en Lima.
    expect(await screen.findByText("Declarado el 10/12/2026 16:45")).toBeInTheDocument();
    expect(screen.queryByText("Declarado el 05/12/2026 10:15")).toBeNull();
    expect(screen.getByRole("button", { name: "Descargar el R-18" })).toBeEnabled();
    expect(api.r29()).toHaveLength(1);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-296): la descarga del R-18 va dentro del aviso «Declaró el R-18 del curso … Ya puede descargarlo.», que el reemplazo de prueba dibuja con `props.aviso`.
  it("sin declaración la línea de lo declarado existe vacía y la primera declaración la llena", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { declaracion: null }));
    await screen.findByText("3 de 3 secciones con R-17 listo.");
    const region = document.querySelector("[data-componente='linea-declarada']");
    expect(region).not.toBeNull();
    expect(region).toHaveAttribute("role", "status");
    expect(region!.textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Descargar el R-18" })).toBeNull();
    await userEvent.click(await screen.findByRole("button", { name: "Declaración de prueba" }));
    expect(await screen.findByText("Declarado el 10/12/2026 16:45")).toBeInTheDocument();
    // Es la misma región de antes, que ya existía vacía, y no un nodo nuevo.
    expect(document.querySelector("[data-componente='linea-declarada']")).toBe(region);
    expect(screen.getByRole("button", { name: "Descargar el R-18" })).toBeEnabled();
  });
});
