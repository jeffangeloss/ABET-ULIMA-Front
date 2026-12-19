// tarjeta_de_la_carrera.feature de la spec 025 (US-340, entrega 2), los escenarios @corte2 con @delegado_a_vitest. La coordinación de la
// carrera ve y descarga el R-18 listo de un curso que no coordina, sin órdenes que no le tocan. Solo datos inventados.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { botonLegible } from "../../src/componentes/estilos";
import {
  abrir,
  avanceConR17,
  botonesDe,
  cursoCon,
  cursoDeclarado,
  direccionAmb,
  entradaDelMenu,
  esperarP13,
  guardados,
  libro,
  listaLa,
  marcasAhora,
  numeroDelConteo,
  observarGuardado,
  principales,
  R17_LISTO,
  tarjeta,
} from "./comun";

observarGuardado();

const TRES_LISTOS: Parameters<typeof avanceConR17>[0] = {
  "999001/901": ["PUBLICADA", R17_LISTO],
  "999001/902": ["PUBLICADA", R17_LISTO],
  "999001/903": ["PUBLICADA", R17_LISTO],
};
const avanceDe999001 = () => avanceConR17({ ...TRES_LISTOS });
const SALE_R18 = "GET /api/resumen-curso/r18.xlsx";

describe("La tarjeta de la coordinación de la carrera", () => {
  it("Un R-18 declarado y no descargado es la tarjeta de la carrera", async () => {
    const api = abrir({
      usuario: direccionAmb,
      avance: avanceDe999001(),
      cursos: { "999001": cursoDeclarado(["901", "902", "903"], false) },
      rutas: { [SALE_R18]: libro("R018_999001_2026-2.xlsx") },
    });
    const t = await tarjeta();
    expect(t.getByText("Coordinación de la carrera")).toBeInTheDocument();
    expect(t.getByText("Ver y descargar")).toBeInTheDocument();
    expect(t.getByText("R-18 del curso 999001 · Paso 4 de 4")).toBeInTheDocument();
    expect(t.getByText("Declarado. Falta descargarlo.")).toBeInTheDocument();
    // El único botón principal es la descarga, y la tarjeta no es una orden: sin la marca «Ahora» y sin sombrero de curso.
    const [boton, ...otros] = principales();
    expect(otros).toHaveLength(0);
    expect(boton.textContent).toBe("Descargar el R-18 del curso 999001");
    expect(boton.className.startsWith(botonLegible)).toBe(true);
    expect(marcasAhora()).toHaveLength(0);
    expect(t.queryByText("Coordinación del curso")).toBeNull();
    expect(t.queryByText("Ahora")).toBeNull();
    // Descarga en ese clic, con la ruta 22 del curso y el periodo vigente.
    expect(api.r22()).toHaveLength(0);
    await userEvent.click(boton);
    await waitFor(() => expect(guardados.map((g) => g.nombre)).toEqual(["R018_999001_2026-2.xlsx"]));
    expect(api.r22().map((l) => [l.asignatura, l.periodo])).toEqual([["999001", "2026-2"]]);
  });

  it("La carrera nunca lee una orden de escribir o declarar un R-18", async () => {
    // 999001 con los tres R-17 listos y sin escribir (paso 2), y 999002 con su R-17 listo y sin escribir también.
    abrir({
      usuario: direccionAmb,
      avance: avanceConR17({ ...TRES_LISTOS, "999002/901": ["PUBLICADA", R17_LISTO] }),
      cursos: {
        "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]),
        "999002": cursoCon([listaLa("901")], { asignatura: "999002" }),
      },
    });
    expect(await screen.findByRole("heading", { level: 2, name: "Por ahora no le toca nada." })).toBeInTheDocument();
    await esperarP13();
    const textos = botonesDe();
    expect(textos.filter((t) => /escrib|declar/i.test(t))).toEqual([]);
    expect(screen.getByRole("main").textContent).not.toMatch(/Escribir el análisis|Declarar el R-18/);
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("Sin R-18 listos la carrera ve la espera", async () => {
    abrir({ usuario: direccionAmb, avance: avanceDe999001(), cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) } });
    expect(await screen.findByRole("heading", { level: 2, name: "Por ahora no le toca nada." })).toBeInTheDocument();
    await esperarP13();
    expect(screen.queryByRole("article")).toBeNull();
    expect(principales()).toHaveLength(0);
    expect(screen.queryByText(/No tiene secciones asignadas/)).toBeNull();
    expect(screen.queryByText("Ver y descargar")).toBeNull();
  });

  it("Un curso de otra carrera no aparece en la llegada de la carrera", async () => {
    const api = abrir({
      usuario: direccionAmb,
      avance: avanceConR17({ "999001/901": ["SIN_CARGA", { listo: false, motivo: "SIN_CARGA_PUBLICADA", provisional: null, declarada: false, descargado: false }] }),
      cursos: { "999003": cursoDeclarado(["901"], false, { asignatura: "999003" }) },
    });
    await screen.findByRole("region", { name: "La carrera" });
    await esperarP13();
    expect(screen.getByRole("main").textContent).not.toContain("999003");
    // La ruta 29 de un curso que la ruta 17 no trae no sale nunca.
    expect(api.r29().map((l) => l.asignatura)).not.toContain("999003");
    expect(screen.queryByText("Ver y descargar")).toBeNull();
  });

  it("Con todos los R-18 descargados y ningún R-17 que falte la carrera no lee la frase del vacío", async () => {
    abrir({ usuario: direccionAmb, avance: avanceDe999001(), cursos: { "999001": cursoDeclarado(["901", "902", "903"], true) } });
    expect(await screen.findByRole("heading", { level: 2, name: "Por ahora no le toca nada." })).toBeInTheDocument();
    await esperarP13();
    expect(screen.queryByText("No tiene secciones asignadas en el periodo 2026-2.")).toBeNull();
    expect(screen.queryByText(/Ya declaró/)).toBeNull();
    expect(screen.queryByRole("article")).toBeNull();
    expect(botonesDe()).toEqual(["Ver todas mis secciones"]);
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
    expect(numeroDelConteo()).toBeNull();
    expect(within(screen.getByRole("main")).queryByRole("region", { name: "La carrera" })).toBeNull();
  });
});
