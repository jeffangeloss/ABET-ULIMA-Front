// Escenarios @delegado_a_vitest de US-282 en specs/022-r18-oficial/aceptacion/p12_ayuda_y_analisis.feature del Back (T354). Cada «it»
// lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. Solo datos inventados: la respuesta
// trae un nombre y un correo de más y la prueba comprueba que P12 no los escribe (J-174).
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrirAnalisis,
  cursoConPi,
  entradasDeLaAyuda,
  filaDelConteo,
  insignias,
  panel,
  pi51,
  respuestaJson,
  sinCatalogo,
  TRES_LISTAS,
} from "./analisis_comun";

const esperarAyuda = () => screen.findByRole("list", { name: "Lo declarado por cada sección del PI 5.1" });
const seccion = (entrada: HTMLElement) => entrada.getAttribute("data-seccion");

describe("US-282 · La ayuda con lo que declaró cada sección", () => {
  it("Cada sección aparece con su logro, su tipo, sus textos y sus categorías en el PI 5.1", async () => {
    // La respuesta trae nombres y correos de profesores de más, que P12 no debe escribir aunque lleguen.
    const conIntruso = {
      ...TRES_LISTAS,
      indicadores: [{ ...pi51, secciones: pi51.secciones.map((s) => ({ ...s, profesor: "Profesor Inventado Novecientos Uno", correo: "profesor.901@example.invalid" })) }],
    };
    abrirAnalisis(respuestaJson(200, conIntruso));
    await esperarAyuda();
    const entradas = entradasDeLaAyuda();
    expect(entradas.map(seccion)).toEqual(["901", "902", "903"]);
    const [e901, e902, e903] = entradas;
    expect(e901).toHaveTextContent("83,7 %");
    expect(e901).toHaveTextContent("Buena práctica");
    expect(insignias(e901, "causa")).toEqual(["Metodología"]);
    expect(insignias(e901, "acción")).toEqual(["Contenido", "Metodología"]);
    expect(e902).toHaveTextContent("83,3 %");
    expect(e902).toHaveTextContent("Buena práctica");
    expect(insignias(e902, "causa")).toEqual(["Alumnos"]);
    expect(insignias(e902, "acción")).toEqual(["Metodología"]);
    expect(e903).toHaveTextContent("63,0 %");
    expect(e903).toHaveTextContent("Oportunidad de mejora");
    expect(insignias(e903, "causa")).toEqual(["Contenido", "Alumnos"]);
    expect(insignias(e903, "acción")).toEqual(["Contenido"]);
    // Cada fila trae el texto de la causa y de la acción que declaró la sección.
    for (const [entrada, s] of [[e901, pi51.secciones[0]], [e902, pi51.secciones[1]], [e903, pi51.secciones[2]]] as const) {
      expect(entrada).toHaveTextContent(s.causa);
      expect(entrada).toHaveTextContent(s.accion);
    }
    // Una fila no lleva el texto de otra.
    expect(e901).not.toHaveTextContent(pi51.secciones[1].causa);
    // Lo que no debe pasar: ningún nombre ni correo.
    for (const prohibido of ["Profesor Inventado", "@example.invalid", "profesor.901"]) {
      expect(document.body.textContent).not.toContain(prohibido);
    }
  });

  // Conteo de causas: Contenido 903 en oportunidades; Metodología 901 en buenas prácticas; Alumnos 902 en buenas prácticas y 903 en
  // oportunidades. Conteo de acciones: Contenido 901 en buenas prácticas y 903 en oportunidades; Metodología 901 y 902 en buenas
  // prácticas. Un texto con dos categorías cuenta una vez en cada una (J-118).
  const ejemplos: [campo: "causas" | "acciones", categoria: string, buenas: number, oportunidades: number, total: number][] = [
    ["causas", "Contenido", 0, 1, 1],
    ["causas", "Metodología", 1, 0, 1],
    ["causas", "Alumnos", 1, 1, 2],
    ["causas", "Articulación curricular", 0, 0, 0],
    ["acciones", "Contenido", 1, 1, 2],
    ["acciones", "Metodología", 2, 0, 2],
    ["acciones", "Alumnos", 0, 0, 0],
    ["acciones", "Articulación curricular", 0, 0, 0],
  ];
  it.each(ejemplos)(
    "Los conteos separan causas y acciones, y buenas prácticas y oportunidades de mejora (%s, %s)",
    async (campo, categoria, buenas, oportunidades, total) => {
      abrirAnalisis(TRES_LISTAS);
      await esperarAyuda();
      expect(filaDelConteo(campo, categoria)).toEqual([buenas, oportunidades, total]);
    },
  );

  it("Los conteos de la pantalla coinciden con los `conteos` de la respuesta en las cuatro categorías", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarAyuda();
    const nombres: Record<string, string> = { CONTENIDO: "Contenido", METODOLOGIA: "Metodología", ALUMNOS: "Alumnos", ARTICULACION_CURRICULAR: "Articulación curricular" };
    for (const [codigo, nombre] of Object.entries(nombres)) {
      for (const [campo, clave] of [["causas", "causa"], ["acciones", "accion"]] as const) {
        const buenas = pi51.conteos.BUENA_PRACTICA[clave][codigo] ?? 0;
        const oportunidades = pi51.conteos.OPORTUNIDAD_MEJORA[clave][codigo] ?? 0;
        expect(filaDelConteo(campo, nombre)).toEqual([buenas, oportunidades, buenas + oportunidades]);
      }
    }
  });

  it("Una sección sin calificados en el PI no aparece en su ayuda ni suma en sus conteos", async () => {
    // Sin la medición de 902 el curso queda en 53 de 70 (75,7 %), y la ruta 29 deja fuera su declaración y sus conteos.
    const sin902 = {
      ...pi51,
      calificados: 70,
      logrados: 53,
      logro_pct: 75.7,
      secciones: pi51.secciones.filter((s) => s.numero !== "902"),
      conteos: {
        OPORTUNIDAD_MEJORA: { causa: { CONTENIDO: 1, ALUMNOS: 1 }, accion: { CONTENIDO: 1 } },
        BUENA_PRACTICA: { causa: { METODOLOGIA: 1 }, accion: { CONTENIDO: 1, METODOLOGIA: 1 } },
      },
    };
    abrirAnalisis(cursoConPi([sin902]));
    await esperarAyuda();
    expect(entradasDeLaAyuda().map(seccion)).toEqual(["901", "903"]);
    expect(within(panel("5.1")).queryByText(/Sección 902/)).toBeNull();
    expect(filaDelConteo("causas", "Alumnos")).toEqual([0, 1, 1]);
    // Lo que no debe pasar: lo de 902 no queda en ninguna cifra.
    expect(filaDelConteo("causas", "Metodología")).toEqual([1, 0, 1]);
    expect(filaDelConteo("acciones", "Metodología")).toEqual([1, 0, 1]);
    expect(document.body.textContent).not.toContain(pi51.secciones[1].causa);
  });

  it("Una declaración sin categorías se lee con «Sin clasificar» y cuenta aparte", async () => {
    const sinListas = {
      ...pi51,
      secciones: pi51.secciones.map((s) => (s.numero === "903" ? { ...s, categorias_causa: [], categorias_accion: [] } : s)),
      // El contrato no fija la clave del «Sin clasificar», así que la pantalla no la lee: cuenta desde las declaraciones.
      conteos: {
        OPORTUNIDAD_MEJORA: { causa: {}, accion: {} },
        BUENA_PRACTICA: { causa: { METODOLOGIA: 1, ALUMNOS: 1 }, accion: { CONTENIDO: 1, METODOLOGIA: 2 } },
      },
    };
    abrirAnalisis(cursoConPi([sinListas]));
    await esperarAyuda();
    const e903 = entradasDeLaAyuda().find((e) => seccion(e) === "903")!;
    // «Sin clasificar» como única insignia de la fila, una sola vez y no una por campo.
    expect(within(e903).getAllByText("Sin clasificar")).toHaveLength(1);
    for (const nombre of ["Contenido", "Metodología", "Alumnos", "Articulación curricular"]) {
      expect(within(e903).queryByText(nombre)).toBeNull();
    }
    expect(filaDelConteo("causas", "Sin clasificar")).toEqual([0, 1, 1]);
    expect(filaDelConteo("acciones", "Sin clasificar")).toEqual([0, 1, 1]);
    expect(filaDelConteo("causas", "Contenido")[1]).toBe(0);
    // Lo que no debe pasar: las secciones clasificadas no suman en «Sin clasificar».
    const [primera] = entradasDeLaAyuda();
    expect(within(primera).queryByText("Sin clasificar")).toBeNull();
  });

  it("Sin el catálogo de categorías la ayuda muestra los textos sin insignias ni conteos", async () => {
    abrirAnalisis(respuestaJson(200, sinCatalogo(TRES_LISTAS)));
    await esperarAyuda();
    const entradas = entradasDeLaAyuda();
    expect(entradas).toHaveLength(3);
    for (const [entrada, s] of entradas.map((e, i) => [e, pi51.secciones[i]] as const)) {
      expect(entrada).toHaveTextContent(`${s.logro_pct.toFixed(1).replace(".", ",")} %`);
      expect(entrada).toHaveTextContent(s.causa);
      expect(entrada).toHaveTextContent(s.accion);
      expect(within(entrada).queryByRole("list")).toBeNull();
    }
    expect(entradas[0]).toHaveTextContent("Buena práctica");
    expect(entradas[2]).toHaveTextContent("Oportunidad de mejora");
    expect(within(panel("5.1")).queryByRole("region", { name: /^Conteo de/ })).toBeNull();
    expect(screen.queryByText("Sin clasificar")).toBeNull();
    for (const palabra of ["undefined", "NaN", "null"]) expect(document.body.textContent).not.toContain(palabra);
  });
});
