// Spec 011 (US-184, US-185 y US-188) y spec 026 (T795, T798 y T802). P8 con la API simulada: la barra sobre el lienzo con la franja y la entrada al R-18,
// los mosaicos del riel que se filtran entre sí, el periodo de la cabecera y las cifras que suman conteos. Qué dibuja cada vista está en
// vistas_del_tablero.test.tsx. Cambio del 2026-12-18 (T802): las pruebas de la tabla con fila Total, del gráfico de columnas, de la torta y de la barra
// al 100 % se retiraron con esas piezas (T799), y las de segmentadores pasaron de la tabla a la línea de contexto y a las piezas del modelo.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import {
  fila,
  PROF,
  PROFESOR_UNO,
  PROFESOR_VARIAS,
  seccion,
  tableroAmbiental,
  tableroCarrera,
  tableroConTrece,
  tableroConVarias,
  tableroCursoConSinProfesorYCompartida,
  tableroCursoVarios,
  tableroQuimica,
} from "../respuestas_tablero";
import { abrir, lienzoDelTablero, lineaDeContexto, mosaico, mosaicos, piezasDelLienzo, segmentador, tablaDeLaPieza, textoVisible } from "./ayuda_pantallas";

const LIENZO = /Tablero de Resumen Curso/;
type Props = { periodo?: string; asignaturaInicial?: string; vista?: "PROFESOR" | "CURSO" | "CARRERA" };
const abrirP8 = (respuesta: RespuestaTablero = tableroQuimica, props: Props = { periodo: "2026-1", asignaturaInicial: "5643" }) =>
  abrir(<ResumenCurso {...props} alVerR18={vi.fn()} />, respuesta, LIENZO);
const tarjeta = () => textoVisible(piezasDelLienzo()[0]);

describe("P8 · La franja provisional y la entrada al R-18 sobre el lienzo", () => {
  it("conserva la entrada al R-18 y la franja provisional, una sola vez y fuera del lienzo", async () => {
    const { lienzo } = await abrirP8();
    const franja = screen.getByText(/^Cifras provisionales\./);
    // Spec 022, T355. El botón «Descargar el R-18 del curso (propuesta)» pasó a «Ver el R-18 del curso», que lleva a P12.
    const boton = screen.getByRole("button", { name: "Ver el R-18 del curso" });
    expect(lienzo).not.toContainElement(franja);
    expect(lienzo).not.toContainElement(boton);
    expect(within(lienzo).queryByText(/Cifras provisionales/)).toBeNull();
    expect(screen.getAllByText(/Cifras provisionales/)).toHaveLength(1);
  });

  it("la barra sobre el lienzo existe siempre y la franja y la entrada al R-18 aparecen adentro sin mover el lienzo", async () => {
    const usuario = userEvent.setup();
    const { lienzo } = await abrirP8(tableroAmbiental, { periodo: "2026-2" });
    const barra = document.querySelector('[data-componente="barra-del-lienzo"]') as HTMLElement;
    const contenedor = lienzo.parentElement!;
    expect(barra).not.toBeNull();
    expect(barra.nextElementSibling).toBe(contenedor);
    expect(barra.dataset.reserva).toBe("franja-y-r18");
    expect(barra.className).toMatch(/(^| )min-h-\[/);
    // Sin un curso elegido no hay botón del R-18, pero la franja sí, y la barra no cambia de lugar ni de nodo al elegirlo.
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    await usuario.click(mosaico("CURSO", "Química Ambiental"));
    expect(screen.getByRole("button", { name: /R-18/ })).toBeInTheDocument();
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toBe(barra);
    expect(barra.contains(screen.getByRole("button", { name: /R-18/ }))).toBe(true);
    expect(barra.contains(screen.getByText(/^Cifras provisionales\./))).toBe(true);
    await usuario.click(mosaico("CURSO", "Química Ambiental"));
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    expect(document.querySelector('[data-componente="barra-del-lienzo"]')).toBe(barra);
    expect(barra.nextElementSibling).toBe(contenedor);
  });

  it("no ofrece el R-18 con más de un periodo a la vista y no muestra la franja sin cifras provisionales", async () => {
    const primera = await abrirP8(tableroQuimica, {});
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
    primera.unmount();
    const definitivo = { ...tableroQuimica, filas: tableroQuimica.filas.map((f) => ({ ...f, provisional: false })) };
    await abrirP8(definitivo);
    expect(screen.queryByText(/Cifras provisionales/)).toBeNull();
    expect(screen.getByRole("button", { name: /R-18/ })).toBeInTheDocument();
  });

  it("la cuenta del profesor no ofrece la entrada al R-18, que es de la coordinación (lo que no debe pasar)", async () => {
    await abrirP8(tableroQuimica, { vista: "PROFESOR" });
    expect(screen.queryByRole("button", { name: /R-18/ })).toBeNull();
  });
});

describe("US-184 · Los mosaicos del riel se filtran entre sí", () => {
  it("un mosaico muestra solo los valores que dejan los demás, y el de profesor sale del riel cuando queda uno solo (AD-441)", async () => {
    const usuario = userEvent.setup();
    await abrirP8(tableroCursoVarios, { vista: "CURSO" });
    expect(mosaicos("PROFESOR")).toEqual([PROF.cuatro, PROF.dos, PROF.tres, PROF.uno]);
    expect(mosaicos("SECCIÓN")).toEqual(["301", "302", "303", "304", "305", "306", "307", "308"]);
    await usuario.click(mosaico("PROFESOR", PROF.uno));
    // El Uno dicta la 301 y la 302: los demás profesores siguen a la vista porque el profesor elegido es el que filtra.
    expect(mosaicos("SECCIÓN")).toEqual(["301", "302"]);
    expect(mosaicos("PROFESOR")).toEqual([PROF.cuatro, PROF.dos, PROF.tres, PROF.uno]);
    await usuario.click(mosaico("PROFESOR", PROF.uno));
    await usuario.click(mosaico("SECCIÓN", "303"));
    // Con la 303 elegida queda un solo profesor y el mosaico PROFESOR sale del riel.
    expect(document.querySelector('[data-segmentador="PROFESOR"]')).toBeNull();
  });

  it("Ctrl con clic suma un mosaico y un clic en el único elegido vuelve a todos, y la tarjeta sigue lo elegido", async () => {
    const usuario = userEvent.setup();
    await abrirP8(tableroCursoVarios, { vista: "CURSO" });
    await usuario.click(mosaico("SECCIÓN", "301"));
    // La 301 tiene 136 de 200.
    expect(tarjeta()).toContain("136 de 200 calificaciones");
    await usuario.keyboard("{Control>}");
    await usuario.click(mosaico("SECCIÓN", "302"));
    await usuario.keyboard("{/Control}");
    expect(mosaico("SECCIÓN", "301")).toHaveAttribute("aria-pressed", "true");
    expect(mosaico("SECCIÓN", "302")).toHaveAttribute("aria-pressed", "true");
    expect(mosaico("SECCIÓN", "303")).toHaveAttribute("aria-pressed", "false");
    // 136 + 144 = 280 de 400.
    expect(tarjeta()).toContain("280 de 400 calificaciones");

    await usuario.keyboard("{Control>}");
    await usuario.click(mosaico("SECCIÓN", "301"));
    await usuario.keyboard("{/Control}");
    await usuario.click(mosaico("SECCIÓN", "302"));
    for (const numero of ["301", "302", "303"]) expect(mosaico("SECCIÓN", numero)).toHaveAttribute("aria-pressed", "false");
    expect(tarjeta()).toContain("1224 de 1600 calificaciones");
  });

  it("una sección sin profesor es el grupo «Sin profesor asignado» y la compartida cuenta con cada uno de sus dos profesores (AD-441)", async () => {
    await abrirP8(tableroCursoConSinProfesorYCompartida, { vista: "CURSO" });
    // El mosaico usa el texto que ya tenía el Front para un valor que falta; la pieza usa el grupo R26-024.
    expect(mosaicos("PROFESOR")).toContain("(En blanco)");
    // La 309 sin profesor: 80 de 100. La 310 de Uno y Cuatro: 60 de 100, que suma a cada uno. Uno: 136 + 144 + 60 = 340 de 500 (68,0 %) y Cuatro:
    // 168 + 168 + 160 + 144 + 60 = 700 de 900 (77,8 %). Cada profesor lleva su 310 debajo.
    const filas = tablaDeLaPieza(piezasDelLienzo().find((f) => /Por profesor y sección/.test(f.textContent ?? ""))!).filas;
    const cifra = (nombre: string) => filas.find((f) => f[0] === nombre)?.slice(1, 3);
    expect(cifra("Sin profesor asignado, sección 309")).toEqual(["80,0 %", "En la meta"]);
    expect(cifra(PROF.uno)).toEqual(["68,0 %", "Debajo de la meta"]);
    expect(cifra(PROF.cuatro)).toEqual(["77,8 %", "Debajo de la meta"]);
    expect(filas.filter((f) => f[0] === "Sección 310")).toHaveLength(2);
  });

  it("elegir una sección conserva el código del curso en los mosaicos mientras las opciones sean de varios cursos", async () => {
    const usuario = userEvent.setup();
    const dosCursos: RespuestaTablero = {
      carrera: { codigo: null, nombre: null },
      carreras: [{ codigo: "IND", nombre: "Industrial inventada" }],
      secciones: [
        seccion("2026-1", "99005674", "Curso Inventado A", "401", [PROFESOR_UNO]),
        seccion("2026-1", "99006511", "Curso Inventado B", "401", [PROFESOR_UNO]),
        seccion("2026-1", "99007000", "Curso Inventado C", "501", [PROFESOR_UNO]),
      ],
      filas: [fila(0, [0, 1, 2, 2]), fila(1, [0, 1, 2, 2]), fila(2, [0, 1, 2, 2])],
    };
    await abrirP8(dosCursos, { periodo: "2026-1", vista: "CURSO" });
    expect(mosaicos("SECCIÓN")).toEqual(["99005674 · 401", "99006511 · 401", "99007000 · 501"]);
    await usuario.click(mosaico("SECCIÓN", "99005674 · 401"));
    expect(mosaicos("SECCIÓN")).toEqual(["99005674 · 401", "99006511 · 401", "99007000 · 501"]);
    expect(mosaico("SECCIÓN", "99005674 · 401")).toHaveAttribute("aria-pressed", "true");
  });

  it("la carrera elige el curso en una lista con un botón por fila, y solo con un curso elegido ofrece profesor y sección", async () => {
    const usuario = userEvent.setup();
    await abrirP8(tableroCarrera, { vista: "CARRERA" });
    expect(mosaicos("CURSO")).toEqual(["Física I", "Mecánica Inventada", "Termodinámica Inventada"]);
    expect(document.querySelector('[data-segmentador="PROFESOR"]')).toBeNull();
    expect(document.querySelector('[data-segmentador="SECCIÓN"]')).toBeNull();
    await usuario.click(mosaico("CURSO", "Física I"));
    expect(mosaicos("SECCIÓN")).toEqual(["301", "302", "303", "304", "305"]);
    expect(lineaDeContexto()).toBe("Ingeniería Industrial, Física I, todos los periodos, con 5 secciones y 5 profesores.");
    await usuario.click(mosaico("SECCIÓN", "301"));
    await usuario.click(mosaico("CURSO", "Física I"));
    // US-353. Sin curso, la sección elegida del curso anterior se quita y no sigue filtrando a ciegas.
    expect(document.querySelector('[data-segmentador="SECCIÓN"]')).toBeNull();
    expect(lineaDeContexto()).toMatch(/^Ingeniería Industrial, todos los periodos\. Cubre los 3 cursos/);
    expect(tarjeta()).toContain("3390 de 4500 calificaciones");
  });
});

describe("US-185 · El periodo de la cabecera y el segmentador de año y ciclo", () => {
  it("P8 nace con el periodo de la cabecera elegido", async () => {
    await abrirP8(tableroQuimica, { periodo: "2026-1" });
    const grupo = within(segmentador("AÑO, CICLO"));
    expect(grupo.getByRole("checkbox", { name: "2026" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025" })).toHaveAttribute("aria-checked", "false");
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "false");
  });

  it("un periodo de la cabecera sin filas queda elegido y deja el vacío una sola vez, sin ninguna pieza vacía (AD-446)", async () => {
    await abrirP8(tableroQuimica, { periodo: "2027-1" });
    expect(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2027-1" })).toHaveAttribute("aria-checked", "true");
    expect(piezasDelLienzo()).toHaveLength(0);
    // R26-026. El texto sale una sola vez, dentro del lienzo, y ninguna pieza lo repite.
    expect(document.body.textContent!.match(/No hay datos para lo elegido\./g) ?? []).toHaveLength(1);
    expect(lienzoDelTablero()).toHaveTextContent("No hay datos para lo elegido.");
  });
});

describe("US-188 · Las cifras del tablero suman conteos con los redondeos de PostgreSQL", () => {
  it("el porcentaje sale de sumar logrados y calificados, no de promediar los porcentajes de las secciones", async () => {
    await abrirP8(tableroConTrece);
    // 2026-1 trae la 701 (3 + 2 de 5... ) y la 705 con 13 de 16: en total 25 de 31 alumnos, 80,6 %.
    expect(tarjeta()).toContain("25 de 31 alumnos");
    expect(tarjeta()).toContain("80,6 %");
  });

  it("una sección con 13 de 16 sale con 81,3 %, la mitad hacia arriba, y no con 81,2 %", async () => {
    await abrirP8(tableroConTrece);
    const filas = piezasDelLienzo().flatMap((f) => tablaDeLaPieza(f).filas);
    expect(filas.find((f) => f[0].includes("705"))?.[1]).toBe("81,3 %");
  });
});

describe("P8, estado y datos", () => {
  it("empieza con el curso de P7 elegido y no guarda nada en el navegador", async () => {
    const usuario = userEvent.setup();
    await abrirP8(tableroConVarias, { periodo: "2026-1", asignaturaInicial: "5643" });
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "true");
    await usuario.click(mosaico("PROFESOR", PROFESOR_VARIAS));
    await waitFor(() => expect(lineaDeContexto()).toMatch(/1 sección/));
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("pide la ruta 28 una sola vez y ningún mosaico pide otra respuesta", async () => {
    const usuario = userEvent.setup();
    const { api } = await abrirP8();
    await usuario.click(mosaico("SECCIÓN", "702"));
    await usuario.click(mosaico("PI", "6.1"));
    expect(api.llamadas.map((l) => l.clave)).toEqual(["GET /api/tablero"]);
  });
});

describe("T830 · P8 de la carrera, volver a «sin curso»", () => {
  it("Volver a «sin curso» limpia los filtros de profesor y de sección", async () => {
    const usuario = userEvent.setup();
    await abrirP8(tableroCarrera, { vista: "CARRERA" });
    // La 999103 es Física I; su profesor Uno dicta la 301 en 2026-1. Se eligen el curso, el profesor y la sección.
    await usuario.click(mosaico("CURSO", "Física I"));
    await usuario.click(mosaico("PROFESOR", PROF.uno));
    await usuario.click(mosaico("SECCIÓN", "301"));
    expect(mosaico("PROFESOR", PROF.uno)).toHaveAttribute("aria-pressed", "true");
    expect(mosaico("SECCIÓN", "301")).toHaveAttribute("aria-pressed", "true");
    // Vuelve a «sin curso» quitando el mosaico del curso: el riel ya no ofrece profesor ni sección.
    await usuario.click(mosaico("CURSO", "Física I"));
    expect(document.querySelector('[data-segmentador="PROFESOR"]')).toBeNull();
    expect(document.querySelector('[data-segmentador="SECCIÓN"]')).toBeNull();
    expect(mosaico("CURSO", "Física I")).toHaveAttribute("aria-pressed", "false");
    expect(lineaDeContexto()).toMatch(/^Ingeniería Industrial, todos los periodos\. Cubre los 3 cursos/);
    // Al elegir otra vez la 999103 no queda elegido ningún profesor ni ninguna sección: los cinco mosaicos de profesor y los cinco de sección salen sin elegir.
    await usuario.click(mosaico("CURSO", "Física I"));
    expect(mosaicos("SECCIÓN")).toEqual(["301", "302", "303", "304", "305"]);
    for (const grupo of ["PROFESOR", "SECCIÓN"]) {
      for (const boton of within(segmentador(grupo)).getAllByRole("button")) expect(boton, `${grupo} ${boton.textContent}`).toHaveAttribute("aria-pressed", "false");
    }
    expect(lineaDeContexto()).toBe("Ingeniería Industrial, Física I, todos los periodos, con 5 secciones y 5 profesores.");
    expect(tarjeta()).toContain("1230 de 1500 calificaciones");
  });
});
