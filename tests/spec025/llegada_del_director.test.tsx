// llegada_del_director.feature de la spec 025 (US-342, entrega 2), los escenarios @corte2 con @delegado_a_vitest. El Director que dicta,
// coordina un curso y coordina la carrera ve primero sus pasos de profesor y de curso, y al final la carrera. Solo datos inventados.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrir,
  ajena,
  analisisDe,
  avanceConR17,
  cursoCon,
  cursoDeclarado,
  declarada,
  despues,
  directorDeTresPapeles,
  listaLa,
  marcasAhora,
  pendiente,
  principales,
  publicada,
  R17_LISTO,
  R17_SIN_CARGA,
  R17_SIN_DECLARAR,
  sinExport,
  tarjeta,
} from "./comun";


/** Antes que, en el orden del documento. */
const antes = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("La llegada del Director con sus tres papeles", () => {
  it("La sección propia va primero y la carrera al final", async () => {
    abrir({
      usuario: directorDeTresPapeles,
      secciones: [ajena(declarada("999001/901")), publicada("999001/902"), ajena(declarada("999001/903"))],
      analisis: { 502: analisisDe("999001/902", ["1.1", "2.1"]) },
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "DECLARACION_PENDIENTE"), listaLa("903")]) },
      avance: avanceConR17({
        "999001/901": ["PUBLICADA", R17_LISTO],
        "999001/902": ["PUBLICADA", R17_SIN_DECLARAR],
        "999001/903": ["PUBLICADA", R17_LISTO],
        "999002/901": ["SIN_CARGA", R17_SIN_CARGA],
      }),
    });
    const t = await tarjeta();
    expect(t.getByText("Profesor")).toBeInTheDocument();
    expect(t.getByText("R-17 de la sección 902 · Paso 3 de 4")).toBeInTheDocument();
    // Después van su curso y «La carrera», en ese orden, y la carrera no repite el curso que la cuenta coordina.
    const suCurso = await screen.findByRole("button", { name: "Ver el R-18 del curso 999001" });
    const carrera = await screen.findByRole("region", { name: "La carrera" });
    const pie = screen.getByRole("link", { name: "Ver todas mis secciones" });
    expect(antes(t.getByRole("heading", { level: 2 }), suCurso)).toBe(true);
    expect(antes(suCurso, carrera)).toBe(true);
    expect(antes(carrera, pie)).toBe(true);
    expect(within(carrera).getByText("999002 no puede cerrar su R-18. Falta el R-17 de la sección 901, sin export.")).toBeInTheDocument();
    expect(within(carrera).queryByText(/999001/)).toBeNull();
    expect(marcasAhora()).toHaveLength(1);
  });

  it("Tener la carrera nunca reemplaza los pasos propios", async () => {
    abrir({
      usuario: directorDeTresPapeles,
      secciones: [ajena(declarada("999001/901")), sinExport("999001/902"), ajena(declarada("999001/903"))],
      cursos: {
        "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]),
        "999002": cursoDeclarado(["901"], false, { asignatura: "999002" }),
      },
      avance: avanceConR17({
        "999001/901": ["PUBLICADA", R17_LISTO],
        "999001/902": ["SIN_CARGA", R17_SIN_CARGA],
        "999001/903": ["PUBLICADA", R17_LISTO],
        "999002/901": ["PUBLICADA", R17_LISTO],
      }),
    });
    const t = await tarjeta();
    expect(t.getByText("Profesor")).toBeInTheDocument();
    expect(t.getByText("R-17 de la sección 902 · Paso 1 de 4")).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a subir el export de la sección 902"]);
    // El R-18 listo de la carrera espera su turno en «Después le toca», sin la marca «Ahora» y sin descargar desde ahí.
    const item = within(await screen.findByRole("region", { name: "Después le toca" })).getByRole("listitem");
    expect(within(item).getByText("Coordinación de la carrera")).toBeInTheDocument();
    expect(within(item).getByText("R-18 del curso 999002 · Paso 4 de 4")).toBeInTheDocument();
    expect(within(item).getByRole("button").textContent).toBe("Ir a descargar el R-18 del curso 999002");
    expect(within(item).queryByText("Ahora")).toBeNull();
    expect(marcasAhora()).toHaveLength(1);
    expect(despues()).not.toBeNull();
  });
});
