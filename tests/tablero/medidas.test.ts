// Spec 011, US-188 y AD-241. Las medidas de P8, P9 y P10 con enteros (contrato 17.3) y los vectores compartidos con el Back, que
// los corre contra ROUND(numeric) de PostgreSQL. Ninguna prueba usa la función que se prueba para calcular lo esperado.
import { afterEach, describe, expect, it, vi } from "vitest";
import vectores from "./vectores_redondeo.json";
import {
  aTextoConPunto,
  enMeta,
  faltanParaLaMeta,
  metaDeFilas,
  porcentajeDeFilas,
  porcentajeDeSecciones,
  promedioDeFilas,
  promedioDeNiveles,
  seccionAprobada,
  textoPorcentajeCentesimas,
  textoPorcentajeDecimas,
  textoPromedio,
} from "../../src/servicios/tablero";
import { fila } from "../respuestas_tablero";

afterEach(() => vi.unstubAllGlobals());

describe("vectores de redondeo compartidos con el Back", () => {
  it.each(vectores.promedio)("promedio de $estudiantes_por_nivel da $esperado", (v) => {
    const centesimas = promedioDeNiveles(v.estudiantes_por_nivel);
    expect(centesimas === null ? null : aTextoConPunto(centesimas, 2)).toBe(v.esperado);
  });

  it.each(vectores.porcentaje)("porcentaje de $logrados de $calificados da $esperado", (v) => {
    const f = { ...fila(0, [0, 0, 0, 0]), logrados: v.logrados, calificados: v.calificados };
    const decimas = porcentajeDeFilas([f]);
    expect(decimas === null ? null : aTextoConPunto(decimas, 1)).toBe(v.esperado);
  });

  it.each(vectores.porcentaje_de_secciones)("$aprobadas de $con_veredicto secciones da $esperado", (v) => {
    const centesimas = porcentajeDeSecciones(v.aprobadas, v.con_veredicto);
    expect(centesimas === null ? null : aTextoConPunto(centesimas, 2)).toBe(v.esperado);
  });

  it.each(vectores.en_meta)("porcentaje $porcentaje contra meta $meta da $esperado", (v) => {
    const aDecimas = (t: string | null) => (t === null ? null : Math.round(Number(t) * 10));
    expect(enMeta(aDecimas(v.porcentaje), aDecimas(v.meta))).toBe(v.esperado);
  });

  // Spec 026, FR-312 y AD-442. Los esperados salen a mano de la tabla de la sección 17.5 del contrato.
  it.each(vectores.faltan_para_la_meta)("con $logrados de $calificados y meta $meta faltan $esperado", (v) => {
    const meta = v.meta === null ? null : Math.round(Number(v.meta) * 10);
    expect(faltanParaLaMeta(v.logrados, v.calificados, meta)).toBe(v.esperado);
  });
});

describe("medidas sobre filas", () => {
  it("suma los conteos de varias filas antes de promediar y de dividir", () => {
    const filas = [fila(0, [0, 0, 3, 2]), fila(1, [0, 1, 2, 2]), fila(2, [1, 1, 2, 1])];
    expect(promedioDeFilas(filas)).toBe(307);
    expect(porcentajeDeFilas(filas)).toBe(800);
  });

  it("deja el porcentaje en nulo con calificados en cero, con un logrado nulo o con más de un nivel esperado", () => {
    expect(porcentajeDeFilas([])).toBeNull();
    expect(porcentajeDeFilas([fila(0, [1, 1, 1, 1]), fila(1, [1, 1, 1, 1], { logrados: null })])).toBeNull();
    expect(porcentajeDeFilas([fila(0, [1, 1, 1, 1]), fila(1, [1, 1, 1, 1], { nivelEsperado: 2 })])).toBeNull();
    expect(porcentajeDeFilas([fila(0, [1, 1, 1, 1])])).toBe(500);
  });

  it("toma la meta común y la deja en nulo si difieren o si alguna falta", () => {
    expect(metaDeFilas([fila(0, [1, 1, 1, 1]), fila(1, [1, 1, 1, 1])])).toBe(800);
    expect(metaDeFilas([fila(0, [1, 1, 1, 1]), fila(1, [1, 1, 1, 1], { meta: 75 })])).toBeNull();
    expect(metaDeFilas([fila(0, [1, 1, 1, 1]), fila(1, [1, 1, 1, 1], { meta: null })])).toBeNull();
    expect(metaDeFilas([])).toBeNull();
  });

  it("aprueba una sección cuando su porcentaje llega a su meta y no da veredicto si falta una de las dos", () => {
    expect(seccionAprobada([fila(0, [0, 1, 2, 2])])).toBe(true); // 4 de 5 = 80,0 con meta 80,0
    expect(seccionAprobada([fila(0, [1, 1, 2, 1])])).toBe(false); // 3 de 5 = 60,0
    expect(seccionAprobada([fila(0, [0, 1, 2, 2], { meta: null })])).toBeNull();
    expect(seccionAprobada([fila(0, [0, 0, 0, 0])])).toBeNull();
  });

  it("cuenta los faltantes sobre las filas sumadas y no suma los de cada sección (AD-442)", () => {
    // 6 de 10 y 9 de 10: cada sección por sí sola pediría 2 y 0, y sumadas dan 15 de 20, que piden 16.
    expect(faltanParaLaMeta(15, 20, 800)).toBe(1);
    expect(faltanParaLaMeta(9, 10, 800)).toBe(0);
    expect(faltanParaLaMeta(6, 10, 800)).toBe(2);
    // Con la meta en 100,0 hacen falta todos, y con 0,0 ninguno.
    expect(faltanParaLaMeta(3, 7, 1000)).toBe(4);
    expect(faltanParaLaMeta(0, 7, 0)).toBe(0);
    // Un logrado nulo no tiene faltantes.
    expect(faltanParaLaMeta(null, 7, 800)).toBeNull();
  });

  it("compara décimas: 79,9 no llega a 80,0 aunque el redondeo a entero lo dejaría pasar", () => {
    const f = { ...fila(0, [0, 0, 0, 0]), logrados: 799, calificados: 1000 };
    expect(porcentajeDeFilas([f])).toBe(799);
    expect(seccionAprobada([f])).toBe(false);
  });
});

describe("formato en español", () => {
  it("escribe coma decimal, dos decimales en el promedio y un decimal con el signo de porcentaje separado", () => {
    expect(textoPromedio(307)).toBe("3,07");
    expect(textoPromedio(100)).toBe("1,00");
    expect(textoPromedio(null)).toBe("Sin dato");
    expect(textoPorcentajeDecimas(800)).toBe("80,0 %");
    expect(textoPorcentajeDecimas(1000)).toBe("100,0 %");
    expect(textoPorcentajeDecimas(null)).toBe("Sin dato");
    expect(textoPorcentajeCentesimas(6667)).toBe("66,67 %");
    expect(textoPorcentajeCentesimas(10000)).toBe("100,00 %");
  });
});

describe("GET /api/tablero", () => {
  it("pide la ruta sin parámetros y con la carrera codificada, y rechaza una carrera mal formada sin llamar a la red", async () => {
    const { obtenerTablero } = await import("../../src/servicios/tablero");
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (entrada: RequestInfo | URL) => {
        urls.push(String(entrada));
        return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
      }),
    );
    await obtenerTablero();
    await obtenerTablero("AMB");
    expect(urls).toEqual(["/api/tablero", "/api/tablero?carrera=AMB"]);
    for (const mala of ["amb", "A", "AMB&x=1", "../x", "ABCDEFGHIJK", ""]) {
      await expect(obtenerTablero(mala)).rejects.toMatchObject({ status: 422 });
    }
    expect(urls).toHaveLength(2);
  });
});
