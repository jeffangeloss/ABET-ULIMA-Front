import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { constancia31, indicadores31 } from "../../e2e/api_simulada";
import type { IndicadoresCarga } from "../../src/servicios/tipos";
import { json } from "../ayudas";
import { constanciaConError, constanciaReemplazada, constanciaSinColumna } from "../respuestas";
import { indicadores412 } from "../respuestas_mejora";
import {
  cifras,
  conCifras,
  constancia412,
  indicadores410Aprobado,
  indicadores410Ambar,
  indicadores410ConError,
  indicadores410SinNotasMeta,
  indicadores412Meta,
  indicadores60Calificados,
  indicadores61Calificados,
} from "../respuestas_meta";
import { comoVa, dibujoDe, montarP4, tarjetaDe, tarjetasDe, textosDeTarjetas, vaAntes } from "./comun";

// Escenarios @delegado_a_vitest de US-125 y US-128 en specs/015-alumnos-para-la-meta/aceptacion/respuesta_de_la_meta.feature
// del Back. Cada «it» lleva el título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila.

const constancia410 = { ...constanciaConError, carga_id: 7 };
const SIN_ROTOS = /undefined|NaN|\bnull\b/;

describe("US-125 · La respuesta de la meta arriba del resultado de la carga", () => {
  it("«Cómo va su sección» va antes de los rechazos y abre con una tarjeta por PI", async () => {
    montarP4(constancia410, indicadores410ConError);
    const region = await comoVa();
    const rechazos = screen.getByRole("heading", { name: "Rechazos" });
    const constancia = screen.getByRole("heading", { name: "Constancia" });
    expect(vaAntes(region, rechazos)).toBe(true);
    expect(vaAntes(region, constancia)).toBe(true);
    // La franja provisional abre la sección, y las tarjetas van antes de la tabla de niveles.
    const franja = within(region).getByText(/^Resultados provisionales\./);
    const tarjetas = tarjetasDe(region);
    expect(tarjetas.map((t) => t.dataset.tarjetaPi)).toEqual(["5.1", "5.2", "5.3"]);
    expect(vaAntes(franja, tarjetas[0])).toBe(true);
    expect(vaAntes(tarjetas[2], within(region).getByRole("table"))).toBe(true);
    for (const [k, cifra] of ["6 de 10", "6 de 10", "7 de 10"].entries()) {
      expect(within(tarjetas[k]).getByText("No llegó a la meta de 80 %")).toBeInTheDocument();
      expect(tarjetas[k]).toHaveTextContent(`${cifra} alumnos en nivel 3 o más`);
    }
  });

  it.each([
    { pi: "5.1", estado: "Llegó a la meta de 80 %", cifra: "9 de 11 alumnos en nivel 3 o más (81,8 %).", alumnos: null },
    { pi: "5.2", estado: "No llegó a la meta de 80 %", cifra: "6 de 11 alumnos en nivel 3 o más (54,5 %).", alumnos: "Le faltaron 3 alumnos para llegar a la meta." },
    { pi: "5.3", estado: "Llegó a la meta de 80 %", cifra: "10 de 11 alumnos en nivel 3 o más (90,9 %).", alumnos: null },
  ])("Cada tarjeta de la 412 dice si llegó a la meta y cuántos alumnos le faltaron o le sobraron ($pi)", async ({ pi, estado, cifra, alumnos }) => {
    montarP4(constancia412, indicadores412Meta);
    const tarjeta = tarjetaDe(await comoVa(), pi);
    const estadoEl = within(tarjeta).getByText(estado);
    const cifraEl = within(tarjeta).getByText(cifra);
    // El orden de lectura es el estado, la cifra y la frase de alumnos, que solo lleva la sección que no llegó (spec 020, J-154).
    expect(vaAntes(estadoEl, cifraEl)).toBe(true);
    if (alumnos === null) {
      expect(tarjeta.querySelector("[data-frase]")).toBeNull();
    } else {
      expect(vaAntes(cifraEl, within(tarjeta).getByText(alumnos))).toBe(true);
    }
  });

  it("Con un solo alumno la frase va en singular", async () => {
    montarP4(constancia31, indicadores31);
    const tarjeta = tarjetaDe(await comoVa(), "6.1");
    expect(within(tarjeta).getByText("No llegó a la meta de 80 %")).toBeInTheDocument();
    expect(within(tarjeta).getByText("17 de 22 alumnos en nivel 3 o más (77,3 %).")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Le faltó 1 alumno para llegar a la meta.")).toBeInTheDocument();
  });

  it("Con otro nivel esperado y otra meta la tarjeta los toma del conjunto de reglas", async () => {
    montarP4(constancia410, indicadores410Aprobado);
    const region = await comoVa();
    const tarjeta = tarjetaDe(region, "5.1");
    expect(within(tarjeta).getByText("Llegó a la meta de 70 %")).toBeInTheDocument();
    expect(within(tarjeta).getByText("10 de 11 alumnos en nivel 2 o más (90,9 %).")).toBeInTheDocument();
    expect(tarjeta.querySelector("[data-frase]")).toBeNull();
    for (const t of tarjetasDe(region)) expect(t).not.toHaveTextContent("nivel 3");
  });

  it("Un PI en ámbar no llegó a la meta y la tabla conserva su semáforo", async () => {
    montarP4(constancia410, indicadores410Ambar);
    const region = await comoVa();
    const tarjeta = tarjetaDe(region, "5.3");
    expect(within(tarjeta).getByText("No llegó a la meta de 80 %")).toBeInTheDocument();
    expect(within(tarjeta).getByText("7 de 9 alumnos en nivel 3 o más (77,8 %).")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Le faltó 1 alumno para llegar a la meta.")).toBeInTheDocument();
    const fila = within(within(region).getByRole("table")).getByRole("rowheader", { name: "5.3" }).closest("tr")!;
    expect(fila.querySelector("[data-luz]")).toHaveAttribute("data-luz", "AMBAR");
    expect(fila).toHaveTextContent("Cerca de la meta");
  });

  it("Un PI sin calificaciones no inventa alumnos que faltan", async () => {
    montarP4(constancia410, indicadores410SinNotasMeta);
    const region = await comoVa();
    const tarjeta = tarjetaDe(region, "5.3");
    expect(within(tarjeta).getByText("Sin calificaciones (11 alumnos sin evidencia)")).toBeInTheDocument();
    expect(tarjeta).not.toHaveTextContent("Le faltaron");
    expect(tarjeta).not.toHaveTextContent("Le faltó");
    expect(dibujoDe(tarjeta).total).toBe(0);
    expect(tarjeta.textContent).not.toMatch(/0(,0)? %/);
    // Los PI con calificaciones conservan su frase.
    expect(tarjetaDe(region, "5.1")).toHaveTextContent("Le faltaron 2 alumnos para llegar a la meta.");
  });

  it("Un Back anterior sin las cifras de la meta deja la tabla sin tarjetas rotas", async () => {
    montarP4(constancia412, indicadores412);
    const region = await comoVa();
    expect(within(region).getByRole("table", { name: "Niveles y semáforo por PI" })).toBeInTheDocument();
    expect(within(region).getAllByRole("row")).toHaveLength(4);
    for (const t of tarjetasDe(region)) {
      expect(t.querySelector("[data-frase]")).toBeNull();
      expect(dibujoDe(t).total).toBe(0);
    }
    expect(region.querySelector("[data-leyenda-rejilla]")).toBeNull();
    expect(document.body.textContent).not.toMatch(SIN_ROTOS);
  });

  it("Las tarjetas dependen solo de la ruta 13 y reservan su lugar mientras cargan", async () => {
    // La ruta 14 responde 500: las tres tarjetas y la tabla se ven, y el análisis muestra su propio error.
    const primera = montarP4(constancia412, indicadores412Meta, {
      mejora: json(500, { detail: "Ocurrió un error interno. Intente de nuevo." }),
    });
    const region = await comoVa();
    expect(tarjetasDe(region)).toHaveLength(3);
    expect(within(region).getByRole("table")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Ocurrió un error interno. Intente de nuevo.");
    expect(screen.queryByRole("region", { name: "Análisis por indicador" })).toBeNull();
    primera.unmount();

    // Mientras la ruta 13 no responde, un esqueleto con el alto de las tarjetas anuncia su espera.
    let abrir: (() => void) | undefined;
    const respuesta = new Promise<void>((r) => (abrir = r));
    montarP4(constancia412, async () => {
      await respuesta;
      return json(200, indicadores412Meta);
    });
    const esqueleto = (await screen.findByText("Cargando cómo va su sección")).parentElement!;
    expect(esqueleto).toHaveAttribute("data-componente", "esqueleto-meta");
    expect(esqueleto).toHaveAttribute("aria-live", "polite");
    expect(esqueleto).toHaveAttribute("aria-busy", "true");
    expect(esqueleto.querySelectorAll("[data-caja]")).toHaveLength(3);
    expect(screen.queryByRole("region", { name: "Cómo va su sección" })).toBeNull();
    abrir?.();
    expect(await comoVa()).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Cargando cómo va su sección")).toBeNull());
  });

  it.each([
    { estado: "RECHAZADA", constancia: constanciaSinColumna },
    { estado: "REEMPLAZADA", constancia: constanciaReemplazada },
  ])("Una carga que no está publicada no muestra tarjetas ($estado)", async ({ constancia }) => {
    const { llamadas } = montarP4(constancia, indicadores412Meta);
    expect(await screen.findByText(/no tiene R-17\.$/)).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 20));
    expect(llamadas.filter((l) => l.clave.includes("/indicadores"))).toHaveLength(0);
    expect(screen.queryByRole("region", { name: "Cómo va su sección" })).toBeNull();
    expect(screen.queryByText("Cargando cómo va su sección")).toBeNull();
    expect(document.querySelector("[data-tarjeta-pi]")).toBeNull();
  });

  it("Las tarjetas hablan solo de la sección y van en orden de SO y PI", async () => {
    montarP4(constancia412, indicadores412Meta);
    const region = await comoVa();
    const tarjetas = tarjetasDe(region);
    // 81,8 %, 54,5 % y 90,9 %: por porcentaje irían 5.3, 5.1 y 5.2.
    expect(tarjetas.map((t) => t.dataset.tarjetaPi)).toEqual(["5.1", "5.2", "5.3"]);
    for (const texto of textosDeTarjetas(region)) expect(texto).not.toMatch(/curso|otra sección|profesor/i);
    const franjas = screen.getAllByText(/^Resultados provisionales/);
    expect(franjas).toHaveLength(1);
    expect(vaAntes(franjas[0], tarjetas[0])).toBe(true);
  });

  it("La coordinación ve las mismas tarjetas con el mismo texto", async () => {
    const profesor = montarP4(constancia412, indicadores412Meta, { rol: "PROFESOR" });
    const deProfesor = textosDeTarjetas(await comoVa());
    profesor.unmount();
    montarP4(constancia412, indicadores412Meta, { rol: "COORDINADOR" });
    const deCoordinacion = textosDeTarjetas(await comoVa());
    expect(deCoordinacion).toHaveLength(3);
    expect(deCoordinacion).toEqual(deProfesor);
    expect(deCoordinacion[1]).toContain("Le faltaron 3 alumnos para llegar a la meta.");
  });

  it.each([
    { pi: "5.1", llenos: 9, faltaron: 0, vacios: 2 },
    { pi: "5.2", llenos: 6, faltaron: 3, vacios: 2 },
    { pi: "5.3", llenos: 10, faltaron: 0, vacios: 1 },
  ])(
    "Cada tarjeta de la 412 dibuja un cuadrito por alumno calificado con la meta marcada ($pi)",
    async ({ pi, llenos, faltaron, vacios }) => {
      montarP4(constancia412, indicadores412Meta);
      const tarjeta = tarjetaDe(await comoVa(), pi);
      const dibujo = dibujoDe(tarjeta);
      expect(dibujo.total).toBe(11);
      expect(dibujo.filas).toEqual([10, 1]);
      expect([dibujo.llenos, dibujo.faltantes, dibujo.vacios]).toEqual([llenos, faltaron, vacios]);
      // El cuadrito 9 lleva el borde grueso de la meta, y ningún otro.
      expect(dibujo.metas).toEqual([9]);
      expect(dibujo.cuadritos[8].querySelector("[data-marca-meta]")).not.toBeNull();
      expect(tarjeta.querySelectorAll("[data-marca-meta]")).toHaveLength(1);
      expect(dibujo.cuadritos.filter((c) => c.querySelector("[data-marca-meta]") !== null)).toEqual([dibujo.cuadritos[8]]);
      // Sin una barra de color en un solo lado ni un estilo inline en el cuadrito: la marca es su propia pieza.
      for (const c of dibujo.cuadritos) {
        expect(c.className).not.toMatch(/(^|\s)border-[tblrxyse]-/);
        expect(c.getAttribute("style")).toBeNull();
      }
      expect(tarjeta.querySelector("[data-marca-meta]")).toHaveAttribute("aria-hidden", "true");
      // Los llenos van primero, después los faltantes y al final los vacíos.
      expect(dibujo.cuadritos.map((c) => c.dataset.cuadrito)).toEqual([
        ...Array(llenos).fill("lleno"),
        ...Array(faltaron).fill("faltante"),
        ...Array(vacios).fill("vacio"),
      ]);
      // El dibujo no lo lee el lector de pantalla y el texto de la tarjeta dice las mismas cifras.
      expect(dibujo.rejilla).toHaveAttribute("aria-hidden", "true");
      expect(tarjeta).toHaveTextContent(`${llenos} de 11 alumnos en nivel 3 o más`);
    },
  );

  it("La 701 dibuja 22 cuadritos en tres filas con la meta en el 18", async () => {
    montarP4(constancia31, indicadores31);
    const dibujo = dibujoDe(tarjetaDe(await comoVa(), "6.1"));
    expect(dibujo.total).toBe(22);
    expect(dibujo.filas).toEqual([10, 10, 2]);
    expect([dibujo.llenos, dibujo.faltantes, dibujo.vacios]).toEqual([17, 1, 4]);
    expect(dibujo.metas).toEqual([18]);
    expect(dibujo.cuadritos[17].dataset.cuadrito).toBe("faltante");
  });

  it("La leyenda dice con texto qué significa cada cuadrito", async () => {
    montarP4(constancia412, indicadores412Meta);
    const region = await comoVa();
    const textos = [
      "Alumno que llegó al nivel esperado",
      "Alumno que a la sección le faltó para llegar a la meta",
      "Otro alumno que no llegó al nivel esperado",
      "Alumno con el que la sección llega a la meta",
    ];
    const primera = tarjetasDe(region)[0];
    for (const texto of textos) {
      const encontrados = screen.getAllByText(texto);
      expect(encontrados, texto).toHaveLength(1);
      expect(vaAntes(encontrados[0], primera)).toBe(true);
    }
    // Cada muestra se dibuja del mismo tamaño que los cuadritos y se distingue por su borde o su relleno, no por el color.
    const muestras = Array.from(region.querySelectorAll<HTMLElement>("[data-muestra]"));
    expect(muestras.map((m) => m.dataset.muestra)).toEqual(["lleno", "faltante", "vacio", "meta"]);
    for (const m of muestras) expect(m).toHaveAttribute("aria-hidden", "true");
    const clases = muestras.map((m) => m.className);
    expect(new Set(muestras.map((m) => `${m.className}|${m.querySelector("[data-marca-meta]") !== null}`)).size).toBe(4);
    expect(clases[0]).toMatch(/bg-dato/);
    expect(clases[1]).toMatch(/border-double/);
    expect(clases[2]).toMatch(/border-borde-campo/);
    // La muestra de la meta es un cuadrito vacío con su barra, y ninguna otra lleva barra.
    expect(muestras[3].className).toMatch(/border-borde-campo/);
    expect(muestras.map((m) => m.querySelector("[data-marca-meta]") !== null)).toEqual([false, false, false, true]);
  });

  const sinCifras = (datos: IndicadoresCarga): IndicadoresCarga => ({
    ...datos,
    indicadores: datos.indicadores.map(({ alumnos_para_la_meta: _quitada, ...resto }) => resto),
  });

  it.each([
    // Spec 020 (J-154): la fila de 61 calificados usa una sección que no llega, porque la que llega ya no lleva frase.
    {
      caso: "con 61 calificados, 40 logrados y la meta que pide 49",
      datos: { ...indicadores61Calificados, indicadores: [conCifras({ ...indicadores61Calificados.indicadores[0], logrados: 40 }, cifras(49, 9, 0))] },
      frase: "Le faltaron 9 alumnos para llegar a la meta.",
    },
    { caso: "sin calificaciones", datos: indicadores410SinNotasMeta, pi: "5.3", frase: "Sin calificaciones (11 alumnos sin evidencia)" },
    { caso: "sin la clave alumnos_para_la_meta", datos: sinCifras(indicadores412Meta), frase: null },
  ])("Sin cifras de la meta o con más de 60 calificados no hay dibujo y la frase sigue ($caso)", async ({ datos, pi, frase }) => {
    montarP4(constancia412, datos);
    const region = await comoVa();
    const tarjeta = tarjetaDe(region, pi ?? datos.indicadores[0].pi);
    expect(dibujoDe(tarjeta).total).toBe(0);
    expect(tarjeta.querySelector("[data-rejilla]")).toBeNull();
    if (frase !== null) expect(within(tarjeta).getByText(frase)).toBeInTheDocument();
    else for (const texto of ["Le faltaron", "Le faltó", "Pasó la meta", "Llegó justo", "la meta pedía"]) expect(tarjeta).not.toHaveTextContent(texto);
  });

  it("La rejilla llega hasta 60 calificados y desde 61 no se dibuja", async () => {
    montarP4(constancia412, indicadores60Calificados);
    const dibujo = dibujoDe(tarjetaDe(await comoVa(), "5.1"));
    expect(dibujo.total).toBe(60);
    expect(dibujo.filas).toEqual([10, 10, 10, 10, 10, 10]);
    expect([dibujo.llenos, dibujo.faltantes, dibujo.vacios]).toEqual([50, 0, 10]);
    expect(dibujo.metas).toEqual([48]);
  });

  it("Un conjunto sin meta definida no dibuja ni dice 0,0 %", async () => {
    // Lo que no debe pasar: sin meta o sin nivel esperado la tarjeta usa el texto de la tabla, sin frase ni dibujo.
    const sinMeta: IndicadoresCarga = {
      ...indicadores412Meta,
      meta_pct: null,
      indicadores: indicadores412Meta.indicadores.map((i) => ({
        ...i,
        meta_pct: null,
        en_meta: null,
        semaforo: "SIN_DATO",
        alumnos_para_la_meta: null,
        faltan_para_la_meta: null,
        pasa_la_meta_por: null,
      })),
    };
    montarP4(constancia412, sinMeta);
    const region = await comoVa();
    for (const t of tarjetasDe(region)) {
      expect(t).toHaveTextContent("Sin meta definida");
      expect(dibujoDe(t).total).toBe(0);
      expect(t.textContent).not.toMatch(/0(,0)? %|Llegó|Le falt/);
    }
    expect(document.body.textContent).not.toMatch(SIN_ROTOS);
  });
});
