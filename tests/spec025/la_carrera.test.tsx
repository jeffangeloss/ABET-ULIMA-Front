// la_carrera.feature de la spec 025 (US-341, entrega 2), los escenarios @corte2 con @delegado_a_vitest. La sección «La carrera» sale de
// la ruta 17 y lista solo los cursos con un R-17 que falta (FR-353 y AD-489). Solo datos inventados.
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { botonSecundarioLegible } from "../../src/componentes/estilos";
import {
  abrir,
  avanceConR17,
  cursoCon,
  direccionAmb,
  esperarP13,
  listaLa,
  marcasAhora,
  principales,
  R17_LISTO,
  R17_SIN_CARGA,
  R17_SIN_DECLARAR,
} from "./comun";

/** La región «La carrera», cuando está. */
const laCarrera = async () => within(await screen.findByRole("region", { name: "La carrera" }));

describe("La sección «La carrera»", () => {
  it("Un curso sin un export trae su motivo y su botón", async () => {
    const api = abrir({ usuario: direccionAmb, avance: avanceConR17({ "999002/901": ["SIN_CARGA", R17_SIN_CARGA] }) });
    const lista = await laCarrera();
    expect(lista.getByText("999002 no puede cerrar su R-18. Falta el R-17 de la sección 901, sin export.")).toBeInTheDocument();
    const boton = lista.getByRole("button", { name: "Ir a 999002 para ver qué falta" });
    expect(boton.className).toContain(botonSecundarioLegible);
    // Sin sombrero, sin marca «Ahora» y sin pedir la ruta 29 de un curso que no puede cerrar.
    expect(lista.queryByText("Ahora")).toBeNull();
    expect(marcasAhora()).toHaveLength(0);
    expect(principales()).toHaveLength(0);
    expect(api.r29()).toHaveLength(0);
    // El botón abre P12 del curso.
    await userEvent.click(boton);
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/r18?asignatura=999002");
  });

  it("Una sección sin profesor se dice como tal", async () => {
    abrir({
      usuario: direccionAmb,
      avance: avanceConR17({
        "999001/901": ["PUBLICADA", R17_LISTO],
        "999001/902": ["PUBLICADA", R17_LISTO],
        "999001/903": ["SIN_PROFESOR", R17_SIN_CARGA],
      }),
    });
    const lista = await laCarrera();
    expect(lista.getByText("999001 no puede cerrar su R-18. Falta el R-17 de la sección 903, sin profesor asignado.")).toBeInTheDocument();
    // Las secciones con su R-17 listo no se nombran.
    expect(lista.queryByText(/sección 901|sección 902/)).toBeNull();
  });

  it("Un curso con sus R-17 listos y el R-18 sin declarar no aparece en «La carrera»", async () => {
    const api = abrir({
      usuario: direccionAmb,
      avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["PUBLICADA", R17_LISTO], "999001/903": ["PUBLICADA", R17_LISTO] }),
      cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) },
    });
    expect(await screen.findByRole("heading", { level: 2, name: "Por ahora no le toca nada." })).toBeInTheDocument();
    await esperarP13();
    expect(screen.queryByRole("region", { name: "La carrera" })).toBeNull();
    expect(screen.getByRole("main").textContent).not.toContain("999001");
    // La ruta 29 sale solo para este curso, que tiene todos sus R-17 listos.
    expect(api.r29().map((l) => l.asignatura)).toEqual(["999001"]);
  });

  it("Un curso con varias secciones que faltan las dice una por una, con su causa", async () => {
    abrir({
      usuario: direccionAmb,
      avance: avanceConR17({
        "999001/901": ["CON_RECHAZO", R17_SIN_CARGA],
        "999001/902": ["PUBLICADA", R17_SIN_DECLARAR],
        "999001/903": ["PUBLICADA", R17_LISTO],
        "999002/901": ["SIN_CARGA", R17_SIN_CARGA],
      }),
    });
    const lista = await laCarrera();
    expect(
      lista.getByText("999001 no puede cerrar su R-18. Falta el R-17 de la sección 901, con la carga rechazada. Falta el R-17 de la sección 902, sin declarar."),
    ).toBeInTheDocument();
    expect(lista.getAllByRole("listitem")).toHaveLength(2);
    expect(lista.getAllByRole("button").map((b) => b.textContent)).toEqual(["Ir a 999001 para ver qué falta", "Ir a 999002 para ver qué falta"]);
  });

  it("Una cuenta del curso, sin la carrera, no ve «La carrera»", async () => {
    abrir({
      usuario: { ...direccionAmb, alcance: { tipo: "CURSO", carreras: [], asignaturas: ["999001"] } },
      avance: avanceConR17({ "999002/901": ["SIN_CARGA", R17_SIN_CARGA] }),
    });
    await screen.findByRole("heading", { level: 2, name: "Por ahora no le toca nada." });
    expect(screen.queryByRole("region", { name: "La carrera" })).toBeNull();
    expect(screen.getByRole("main").textContent).not.toContain("999002");
  });
});
