// r18_declarado_en_p12.feature de la enmienda del 2026-12-18 de la spec 025 (US-383, FR-348, FR-349, AD-478 y AD-479). En P12, la
// descarga del R-18 va después del estado del curso y antes del análisis por indicador, en el mismo lugar del árbol desde el primer
// dibujo, y el aviso tras declarar sin otro pendiente no manda a «Mis secciones». La medida de 375x812 y 1100 px es el humo de
// humo_025.spec.ts. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { borradorClasificado, declaraEl, DECLARAR, DESCARGA, RUTA_31, TRES_LISTAS } from "../spec022/analisis_comun";
import { abrirP12, cursoDescargable, tardia } from "../spec022/comun";
import { abrirP12DelCurso, ajena, coordinacionCurso, cursoCon, declarada, listaLa, pendiente, respuestaJson, sinExport } from "./comun";

const AVISO = "Declaró el R-18 del curso 999001. Ya puede descargarlo.";
const VOLVER = "Puede volver a descargarlo desde Mis secciones.";
const IR = "Ir a Mi siguiente paso";

const region = () => document.querySelector<HTMLElement>("[data-componente='estado-r18']");
const lineaDeclarada = () => document.querySelector<HTMLElement>("[data-componente='linea-declarada']");
/** El primer nodo del análisis por indicador: el panel del PI. */
const analisis = () => document.querySelector<HTMLElement>("[data-pi]");
const antes = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe("US-383 · El R-18 declarado se descarga arriba en P12", () => {
  it("Con el R-18 al día la descarga va antes del análisis por indicador", async () => {
    abrirP12(cursoDescargable);
    const boton = await screen.findByRole("button", { name: DESCARGA });
    const conteo = screen.getByText("3 de 3 secciones con R-17 listo.");
    await waitFor(() => expect(analisis()).not.toBeNull());
    expect(antes(conteo, boton)).toBe(true);
    expect(antes(lineaDeclarada()!, boton)).toBe(true);
    expect(antes(boton, analisis()!)).toBe(true);
    expect(screen.getAllByRole("button", { name: DESCARGA })).toHaveLength(1);
  });

  it.each([
    ["paso 1", cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")])],
    ["paso 2", TRES_LISTAS],
    ["paso 3", { ...TRES_LISTAS, borrador: borradorClasificado(2, "El tema se dictó con retraso.", "Adelantar el tema.") }],
  ])("Sin el R-18 al día P12 no trae la descarga y su región no se mueve (%s)", async (_paso, curso) => {
    const { promesa, soltar } = tardia<Response>();
    abrirP12(() => promesa);
    const primera = region();
    expect(primera).not.toBeNull();
    soltar(respuestaJson(200, curso));
    await screen.findByText(/con R-17 listo\./);
    // Es el mismo nodo: la región no se remonta al llegar la ruta 29.
    expect(region()).toBe(primera);
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
    const conteo = screen.getByText(/con R-17 listo\./);
    expect(antes(conteo, primera!)).toBe(true);
    if (analisis() !== null) expect(antes(primera!, analisis()!)).toBe(true);
  });

  it("Sin otro pendiente el aviso del R-18 declarado trae la descarga y no manda a Mis secciones", async () => {
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": { ...TRES_LISTAS, borrador: borradorClasificado(2, "El tema se dictó con retraso.", "Adelantar el tema.") } },
      rutas: { [`POST ${RUTA_31}`]: declaraEl("2026-12-18T15:00:00Z") },
    });
    const declarar = await screen.findByRole("button", { name: DECLARAR });
    await waitFor(() => expect(declarar).toBeEnabled());
    fireEvent.click(declarar);
    const aviso = (await screen.findByText(AVISO)).closest<HTMLElement>("[role='status']")!;
    expect(within(aviso).getByRole("button", { name: DESCARGA })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: DESCARGA })).toHaveLength(1);
    // Se espera a que P12 sepa que no hay otro pendiente, el momento en que hoy aparece la frase.
    await waitFor(() => expect(within(aviso).queryByRole("button", { name: IR })).toBeNull());
    await new Promise((ok) => setTimeout(ok, 50));
    expect(screen.queryByText(VOLVER)).toBeNull();
    expect(screen.getByRole("main").textContent).not.toContain("Mis secciones");
  });

  it("Con otro pendiente el aviso del R-18 declarado sigue llevando a Mi siguiente paso", async () => {
    abrirP12DelCurso({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903")), sinExport("999002/901")],
      cursos: { "999001": { ...TRES_LISTAS, borrador: borradorClasificado(2, "El tema se dictó con retraso.", "Adelantar el tema.") } },
      rutas: { [`POST ${RUTA_31}`]: declaraEl("2026-12-18T15:00:00Z") },
    });
    const declarar = await screen.findByRole("button", { name: DECLARAR });
    await waitFor(() => expect(declarar).toBeEnabled());
    fireEvent.click(declarar);
    const aviso = (await screen.findByText(AVISO)).closest<HTMLElement>("[role='status']")!;
    expect(await within(aviso).findByRole("button", { name: IR })).toBeInTheDocument();
    expect(screen.queryByText(VOLVER)).toBeNull();
  });
});
