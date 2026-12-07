// Spec 016, T045 y US-133. P4 elige por lo que la API dice de la cuenta en esa sección (puede_editar de la ruta 14) y no solo
// por el rol los textos del R-17 que hablan de «el profesor». Una cuenta COORDINADOR que dicta la sección declara ella misma,
// así que no espera a un profesor. Solo datos inventados.
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import type { Constancia, Mejora, Rol } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { constanciaConError } from "../respuestas";
import { indicadores410, mejoraVacia } from "../respuestas_mejora";

const TEXTO_PROFESOR = "El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.";
const TEXTO_COORDINACION = "El R-17 se habilita cuando el profesor de la sección declare el análisis por indicador.";

function abrir(rol: Rol, mejora: Mejora) {
  const id = indicadores410.carga_id;
  const constancia: Constancia = { ...constanciaConError, carga_id: id };
  simularApi({
    [`GET /api/cargas/${id}/indicadores`]: json(200, indicadores410),
    [`GET /api/cargas/${id}/mejora`]: json(200, mejora),
  });
  render(<ResultadoCarga cargaId={id} rol={rol} constanciaInicial={constancia} alVolver={vi.fn()} />);
  return screen.findByRole("button", { name: "Descargar R-17" });
}

describe("US-133 · P4 de la coordinación que dicta la sección", () => {
  it("una cuenta COORDINADOR que puede editar ve el texto del R-17 de quien declara, no el del profesor ausente", async () => {
    expect(await abrir("COORDINADOR", { ...mejoraVacia, puede_editar: true })).toBeDisabled();
    expect(screen.getByText(TEXTO_PROFESOR)).toBeInTheDocument();
    expect(screen.queryByText(TEXTO_COORDINACION)).toBeNull();
  });

  it("una cuenta COORDINADOR que solo lee sigue viendo que espera al profesor", async () => {
    expect(await abrir("COORDINADOR", { ...mejoraVacia, puede_editar: false })).toBeDisabled();
    expect(screen.getByText(TEXTO_COORDINACION)).toBeInTheDocument();
    expect(screen.queryByText(TEXTO_PROFESOR)).toBeNull();
  });

  it("el PROFESOR conserva su texto aunque la ruta 14 no traiga puede_editar verdadero", async () => {
    expect(await abrir("PROFESOR", { ...mejoraVacia, puede_editar: false })).toBeDisabled();
    expect(screen.getByText(TEXTO_PROFESOR)).toBeInTheDocument();
    expect(screen.queryByText(TEXTO_COORDINACION)).toBeNull();
  });
});
