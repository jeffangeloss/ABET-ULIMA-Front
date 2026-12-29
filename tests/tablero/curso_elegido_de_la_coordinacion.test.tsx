// Spec 026, US-399 (ABET-15, enmienda del 2026-12-24). La coordinación con más de un curso en la respuesta de la ruta 28 elige el curso en P8 y en P9.
// Las 18 primeras pruebas llevan el título exacto de los escenarios de curso_elegido_de_la_coordinacion.feature del Back, que su matriz busca así.
// Solo datos inventados: 999201 «Física I» (18 de 25 en el PI 4.1) y 999202 «Química General» (35 de 45), 53 de 70 entre los dos.
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { HistoricoPorProfesor } from "../../src/pantallas/HistoricoPorProfesor";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import type { RespuestaTablero } from "../../src/servicios/tablero";
import type { Usuario } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { conIndicadores, fila, FISICA_999, PROF, QUIMICA_999, seccion } from "../respuestas_tablero";
import { lienzoDelTablero, lineaDeContexto, mosaico, mosaicos, mosaicosDelRiel, piezasDelLienzo, segmentador, tablaDeLaPieza, textoVisible } from "./ayuda_pantallas";

const TABLERO = "GET /api/tablero";
const P8 = /Tablero de Resumen Curso/;
const P9 = /Tablero de Histórico por Profesor/;
const R18 = "Ver el R-18 del curso";
const SIN_DATOS = "No hay datos para lo elegido.";
const JUNTOS = "Física I y Química General, periodo 2026-1, con 4 secciones y 3 profesores.";
const ALUMNOS = "Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";
const CALIFICACIONES = "Calificaciones con nivel 3 (Satisfactorio) o 4 (Sobresaliente)";

type Curso = "999201" | "999202";
interface Tramo {
  periodo: string;
  cursos?: Curso[];
  pis?: string[];
  /** Los cursos que traen sus filas sin calificados. */
  vacios?: Curso[];
}
const IND = { codigo: "IND", nombre: "Ingeniería Industrial" };
const AMB = { codigo: "AMB", nombre: "Ingeniería Ambiental" };
/** Logrados y calificados del PI de cada sección: 10 + 8 de 13 + 12, y 20 + 15 de 25 + 20. */
const SECCIONES: Record<Curso, { nombre: string; secciones: [string, string, number, number][] }> = {
  "999201": { nombre: FISICA_999, secciones: [["301", PROF.uno, 10, 13], ["302", PROF.uno, 8, 12]] },
  "999202": { nombre: QUIMICA_999, secciones: [["401", PROF.dos, 20, 25], ["402", PROF.tres, 15, 20]] },
};

function respuesta(tramos: Tramo[], carreraDe: Partial<Record<Curso, string>> = {}): RespuestaTablero {
  const secciones: RespuestaTablero["secciones"] = [];
  const filas: RespuestaTablero["filas"] = [];
  for (const { periodo, cursos = ["999201", "999202"] as Curso[], pis = ["4.1"], vacios = [] } of tramos) {
    for (const curso of cursos) {
      for (const [numero, profesor, logrados, calificados] of SECCIONES[curso].secciones) {
        secciones.push(seccion(periodo, curso, SECCIONES[curso].nombre, numero, [profesor]));
        for (const pi of pis) {
          filas.push(fila(secciones.length - 1, vacios.includes(curso) ? [0, 0, 0, 0] : [0, calificados - logrados, logrados, 0], { carrera: carreraDe[curso] ?? "IND", so: 4, pi }));
        }
      }
    }
  }
  const dos = Object.values(carreraDe).includes("AMB");
  // Con alcance CURSO o SECCIONES la ruta 28 responde `carrera` en null, también con `?carrera=` (FR-017 de la spec 011 y FR-309 de la 026).
  return conIndicadores({ carrera: { codigo: null, nombre: null }, carreras: dos ? [AMB, IND] : [IND], secciones, filas });
}

const DOS_CURSOS = respuesta([{ periodo: "2026-1" }]);
const DOS_PERIODOS = respuesta([{ periodo: "2025-2" }, { periodo: "2026-1" }]);
const CURSOS_EN_PERIODOS_DISTINTOS = respuesta([{ periodo: "2026-1", cursos: ["999201"] }, { periodo: "2026-2", cursos: ["999202"] }]);
const SOLO_FISICA = respuesta([{ periodo: "2026-1", cursos: ["999201"] }]);
const SOLO_QUIMICA = respuesta([{ periodo: "2026-1", cursos: ["999202"] }]);
const DOS_CARRERAS = respuesta([{ periodo: "2026-1" }], { "999201": "IND", "999202": "AMB" });
const SOLO_FISICA_DE_DOS_CARRERAS: RespuestaTablero = { ...SOLO_FISICA, carreras: [AMB, IND] };

async function abrirP8(datos = DOS_CURSOS, periodo = "2026-1") {
  const api = simularApi({ [TABLERO]: json(200, datos), "GET /api/tablero?carrera=IND": json(200, SOLO_FISICA_DE_DOS_CARRERAS) });
  const alVerR18 = vi.fn();
  const pantalla = (p: string) => <ResumenCurso vista="CURSO" periodo={p} alVerR18={alVerR18} />;
  const vista = render(pantalla(periodo));
  await screen.findByRole("group", { name: P8 });
  return { ...api, alVerR18, unmount: vista.unmount, cambiarPeriodo: (p: string) => vista.rerender(pantalla(p)) };
}
async function abrirP9(datos = DOS_CURSOS) {
  const api = simularApi({ [TABLERO]: json(200, datos) });
  const vista = render(<HistoricoPorProfesor vista="CURSO" />);
  await screen.findByRole("group", { name: P9 });
  return { ...api, unmount: vista.unmount };
}

const titulo = () => screen.getByRole("heading", { level: 1 }).textContent;
const tarjeta = () => textoVisible(piezasDelLienzo()[0]);
const botonesDelR18 = () => screen.queryAllByRole("button", { name: R18 });
const casilla = (periodo: string) => within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: periodo });
const porProfesorYSeccion = () => piezasDelLienzo().find((p) => /Por profesor y sección/.test(p.textContent ?? ""));
const elegidosDe = (grupo: string) => within(segmentador(grupo)).getAllByRole("button").filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent);

describe("US-399 · La coordinación con más de un curso elige el curso", () => {
  it("La coordinación con dos cursos en la respuesta ve el filtro de curso primero en el riel", async () => {
    await abrirP8();
    expect(mosaicosDelRiel()).toEqual(["CURSO", "AÑO, CICLO", "PI", "PROFESOR", "SECCIÓN"]);
    expect(mosaicos("CURSO")).toEqual([FISICA_999, QUIMICA_999]);
    expect(elegidosDe("CURSO")).toEqual([]);
  });

  it("Sin curso elegido la coordinación ve sus cursos juntos y sin el botón del R-18", async () => {
    await abrirP8();
    expect(titulo()).toBe("Resumen del curso");
    expect(lineaDeContexto()).toBe(JUNTOS);
    expect(tarjeta()).toContain("53 de 70");
    expect(botonesDelR18()).toHaveLength(0);
  });

  it("Elegir un curso deja el título, el contexto, las cifras, los profesores y las secciones solo de ese curso", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(titulo()).toBe("Resumen del curso");
    expect(lineaDeContexto()).toBe("Química General, periodo 2026-1, con 2 secciones y 2 profesores.");
    expect(tarjeta()).toContain("35 de 45");
    // 20 de 25 es 80,0 % y 15 de 20 es 75,0 %.
    expect(tablaDeLaPieza(porProfesorYSeccion()!).filas.map((f) => f.slice(0, 2))).toEqual([
      [`${PROF.tres}, sección 402`, "75,0 %"],
      [`${PROF.dos}, sección 401`, "80,0 %"],
    ]);
    expect(mosaicos("PROFESOR")).toEqual([PROF.dos, PROF.tres]);
    expect(mosaicos("SECCIÓN")).toEqual(["401", "402"]);
    expect(textoVisible(lienzoDelTablero())).not.toContain(PROF.uno);
  });

  it("Con un curso elegido aparece «Ver el R-18 del curso» para ese curso y el periodo a la vista", async () => {
    const usuario = userEvent.setup();
    const { llamadas } = await abrirApp();
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(botonesDelR18()).toHaveLength(1);
    await usuario.click(botonesDelR18()[0]);
    await waitFor(() => expect(window.location.hash).toBe("#/r18?asignatura=999202"));
    await waitFor(() => expect(llamadas.map((l) => l.clave)).toContain(RUTA_DEL_R18));
    expect(llamadas.filter((l) => l.clave.includes("999201"))).toEqual([]);
  });

  it("Quitar el curso elegido vuelve a ver los cursos juntos y limpia los filtros de profesor y de sección", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    await usuario.click(mosaico("PROFESOR", PROF.tres));
    await usuario.click(mosaico("SECCIÓN", "402"));
    expect(tarjeta()).toContain("15 de 20");
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(lineaDeContexto()).toBe(JUNTOS);
    expect(elegidosDe("PROFESOR")).toEqual([]);
    expect(elegidosDe("SECCIÓN")).toEqual([]);
    expect(botonesDelR18()).toHaveLength(0);
  });

  it("El histórico por profesor ofrece el mismo filtro de curso y lo aplica a sus gráficos", async () => {
    const usuario = userEvent.setup();
    await abrirP9(DOS_PERIODOS);
    expect(mosaicosDelRiel()).toEqual(["CURSO", "AÑO, CICLO", "PI", "PROFESOR"]);
    expect(textoVisible(lienzoDelTablero())).toContain(PROF.uno);
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(titulo()).toBe("Histórico por profesor");
    const graficos = textoVisible(piezasDelLienzo()[0]);
    expect(graficos).toContain(PROF.dos);
    expect(graficos).toContain(PROF.tres);
    expect(graficos).not.toContain(PROF.uno);
    expect(botonesDelR18()).toHaveLength(0);
  });

  it("Con un solo curso en la respuesta las pantallas quedan idénticas a hoy", async () => {
    const p8 = await abrirP8(SOLO_QUIMICA);
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "PROFESOR", "SECCIÓN"]);
    expect(botonesDelR18()).toHaveLength(1);
    p8.unmount();
    await abrirP9(SOLO_QUIMICA);
    expect(mosaicosDelRiel()).toEqual(["AÑO, CICLO", "PI", "PROFESOR"]);
  });

  it("El filtro ofrece solo los cursos de la respuesta y no pide otra ruta", async () => {
    const usuario = userEvent.setup();
    const { llamadas } = await abrirP8();
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(mosaicos("CURSO")).toEqual([FISICA_999, QUIMICA_999]);
    expect(llamadas.map((l) => l.clave)).toEqual([TABLERO]);
  });

  it("Un curso ajeno escrito en la dirección no revela nada y deja el texto de hoy", async () => {
    for (const [ruta, nombre] of [["#/resumen", P8], ["#/historico", P9]] as const) {
      const { unmount } = montarApp(`${ruta}?asignatura=999299`);
      expect(await screen.findByText("El curso 999299 no tiene cargas publicadas en las carreras a su cargo.")).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: nombre })).toBeNull();
      expect(mosaicosDelRiel()).toEqual([]);
      expect(document.querySelector('[data-componente="riel"], [data-componente="riel-plegado"]')).toBeNull();
      expect(document.body.textContent).not.toMatch(/Física I|Química General|\d %/);
      unmount();
    }
  });

  it("Los cursos coordinados en periodos distintos ofrecen el filtro según el periodo a la vista", async () => {
    const usuario = userEvent.setup();
    await abrirP8(CURSOS_EN_PERIODOS_DISTINTOS, "2026-2");
    expect(mosaicosDelRiel()[0]).toBe("CURSO");
    expect(mosaicos("CURSO")).toEqual([QUIMICA_999]);
    await usuario.click(casilla("2026-1"));
    expect(mosaicos("CURSO")).toEqual([FISICA_999, QUIMICA_999]);
  });

  it("Un curso elegido que no existe en el periodo que se elige después sigue elegido y la pantalla lo dice", async () => {
    const usuario = userEvent.setup();
    const { cambiarPeriodo } = await abrirP8(CURSOS_EN_PERIODOS_DISTINTOS);
    await usuario.click(mosaico("CURSO", FISICA_999));
    cambiarPeriodo("2026-2");
    await waitFor(() => expect(screen.getAllByText(SIN_DATOS)).toHaveLength(1));
    expect(elegidosDe("CURSO")).toEqual([FISICA_999]);
    expect(botonesDelR18()).toHaveLength(0);
    await usuario.click(mosaico("CURSO", FISICA_999));
    expect(screen.queryByText(SIN_DATOS)).toBeNull();
    expect(lineaDeContexto()).toBe("Química General, periodo 2026-2, con 2 secciones y 2 profesores.");
  });

  it("Con dos periodos a la vista el botón del R-18 no aparece aunque haya un curso elegido", async () => {
    const usuario = userEvent.setup();
    const { alVerR18 } = await abrirP8(DOS_PERIODOS);
    await usuario.click(casilla("2025-2"));
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(botonesDelR18()).toHaveLength(0);
    await usuario.click(casilla("2025-2"));
    expect(botonesDelR18()).toHaveLength(1);
    await usuario.click(botonesDelR18()[0]);
    expect(alVerR18.mock.calls).toEqual([["999202"]]);
  });

  it("Un curso con un solo profesor se ve como curso al elegirlo", async () => {
    const usuario = userEvent.setup();
    const p8 = await abrirP8();
    await usuario.click(mosaico("CURSO", FISICA_999));
    expect(lineaDeContexto()).toBe("Física I, periodo 2026-1, 2 secciones, las dos de Profesor Inventado Uno.");
    expect(tablaDeLaPieza(piezasDelLienzo()[1]).filas.map((f) => f[0])).toEqual(["Sección 302", "Sección 301"]);
    expect(porProfesorYSeccion()).toBeUndefined();
    expect(mosaicosDelRiel()).toEqual(["CURSO", "AÑO, CICLO", "PI", "SECCIÓN"]);
    p8.unmount();
    await abrirP9();
    await usuario.click(mosaico("CURSO", FISICA_999));
    expect(titulo()).toBe("Histórico del curso");
  });

  it("Sin curso elegido las cifras de dos cursos dicen calificaciones", async () => {
    const unPi = await abrirP8();
    expect(tarjeta()).toContain(CALIFICACIONES);
    expect(tarjeta()).toContain("53 de 70 calificaciones, cada alumno cuenta una vez por curso");
    expect(tarjeta()).toContain("Faltan 4,3 puntos para la meta.");
    expect(tarjeta()).not.toMatch(/alumnos? más/);
    unPi.unmount();
    await abrirP8(respuesta([{ periodo: "2026-1", pis: ["4.1", "4.2"] }]));
    expect(tarjeta()).toContain("cada alumno cuenta una vez por curso e indicador");
  });

  it("Con un curso elegido y un solo PI las cifras vuelven a decir alumnos", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(tarjeta()).toContain(ALUMNOS);
    expect(tarjeta()).toContain("35 de 45 alumnos");
    expect(tarjeta()).toContain("Faltan 2,2 puntos para la meta, 1 alumno más con nivel 3 o 4.");
  });

  it("Con un curso elegido y varios PI las cifras dicen calificaciones por indicador", async () => {
    const usuario = userEvent.setup();
    await abrirP8(respuesta([{ periodo: "2026-1", pis: ["4.1", "4.2"] }]));
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(tarjeta()).toContain(CALIFICACIONES);
    expect(tarjeta()).toContain("70 de 90 calificaciones, cada alumno cuenta una vez por indicador");
    expect(tarjeta()).not.toContain("una vez por curso");
    expect(tarjeta()).not.toMatch(/alumnos? más/);
  });

  it("Un curso sin calificaciones no cambia la unidad de las cifras de la coordinación", async () => {
    await abrirP8(respuesta([{ periodo: "2026-1", vacios: ["999202"] }]));
    expect(mosaicos("CURSO")).toEqual([FISICA_999, QUIMICA_999]);
    expect(tarjeta()).toContain(ALUMNOS);
    expect(tarjeta()).toContain("18 de 25 alumnos");
  });

  it("Con cursos de dos carreras el filtro depende de la respuesta de la carrera elegida", async () => {
    const usuario = userEvent.setup();
    await abrirP8(DOS_CARRERAS);
    const carrera = () => screen.getByRole("combobox", { name: "Carrera" }) as HTMLSelectElement;
    expect(carrera().selectedOptions[0].textContent).toBe("Todas");
    expect(mosaicos("CURSO")).toEqual([FISICA_999, QUIMICA_999]);
    await usuario.selectOptions(carrera(), "IND");
    await waitFor(() => expect(carrera()).toBeEnabled());
    await screen.findByRole("group", { name: P8 });
    expect(mosaicosDelRiel()).not.toContain("CURSO");
  });
});

const COORDINACION: Usuario = {
  correo: "coordinacion.dos.cursos@example.invalid",
  rol: "COORDINADOR",
  alcance: { tipo: "CURSO", carreras: ["IND"], asignaturas: ["999201", "999202"] },
};
const RUTA_DEL_R18 = "GET /api/r18?periodo=2026-1&asignatura=999202";
const menu = (nombre: string) => within(screen.getByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: nombre });

function montarApp(fragmento: string, rutas: Parameters<typeof simularApi>[0] = {}) {
  window.history.replaceState(null, "", fragmento);
  const api = simularApi({
    "GET /api/sesion": json(200, COORDINACION),
    "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
    [TABLERO]: json(200, DOS_CURSOS),
    [RUTA_DEL_R18]: json(500, { detail: "Sin análisis en esta prueba." }),
    ...rutas,
  });
  return { ...api, ...render(<App />) };
}
async function abrirApp(rutas: Parameters<typeof simularApi>[0] = {}) {
  const app = montarApp("#/resumen", rutas);
  await screen.findByRole("group", { name: P8 });
  return app;
}

describe("US-399 · La memoria del tablero y la carrera", () => {
  beforeEach(() => window.history.replaceState(null, "", "#/"));

  it("al ir a P9 y volver a P8 el curso sigue elegido, y P9 no lo recibe", async () => {
    const usuario = userEvent.setup();
    await abrirApp();
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    await usuario.click(menu("Histórico por profesor"));
    await screen.findByRole("group", { name: P9 });
    expect(elegidosDe("CURSO")).toEqual([]);
    await usuario.click(menu("Resumen del curso"));
    await screen.findByRole("group", { name: P8 });
    expect(elegidosDe("CURSO")).toEqual([QUIMICA_999]);
    expect(botonesDelR18()).toHaveLength(1);
  });

  it("al salir, otra cuenta con los mismos cursos empieza sin el curso elegido", async () => {
    const usuario = userEvent.setup();
    const otra: Usuario = { ...COORDINACION, correo: "coordinacion.otra@example.invalid" };
    await abrirApp({ "DELETE /api/sesion": json(204), "POST /api/sesion": json(200, otra) });
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    await usuario.click(screen.getByRole("button", { name: "Salir" }));
    await usuario.type(await screen.findByLabelText("Correo institucional"), otra.correo);
    await usuario.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await usuario.click(screen.getByRole("button", { name: /Ingresar/ }));
    await usuario.click(await waitFor(() => menu("Resumen del curso")));
    await screen.findByRole("group", { name: P8 });
    expect(elegidosDe("CURSO")).toEqual([]);
    expect(lineaDeContexto()).toBe(JUNTOS);
  });

  it("un profesor elegido sin curso se conserva, también al elegir después su curso (lo que no debe limpiarse)", async () => {
    const usuario = userEvent.setup();
    await abrirP8();
    await usuario.click(mosaico("PROFESOR", PROF.tres));
    expect(elegidosDe("PROFESOR")).toEqual([PROF.tres]);
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    expect(elegidosDe("PROFESOR")).toEqual([PROF.tres]);
    expect(tarjeta()).toContain("15 de 20 alumnos");
  });

  it("con un curso elegido, cambiar a la carrera que no lo trae empieza sin curso y con datos a la vista", async () => {
    const usuario = userEvent.setup();
    await abrirP8(DOS_CARRERAS);
    await usuario.click(mosaico("CURSO", QUIMICA_999));
    await usuario.selectOptions(screen.getByRole("combobox", { name: "Carrera" }), "IND");
    await waitFor(() => expect(lineaDeContexto()).toMatch(/^Física I, periodo 2026-1, /));
    expect(screen.queryByText(SIN_DATOS)).toBeNull();
    expect(mosaicosDelRiel()).not.toContain("CURSO");
  });
});

/** La carrera IND trae 999201 con dos profesores y no trae 999202. */
const IND_SIN_QUIMICA: RespuestaTablero = {
  ...SOLO_FISICA_DE_DOS_CARRERAS,
  secciones: [seccion("2026-1", "999201", FISICA_999, "301", [PROF.uno]), seccion("2026-1", "999201", FISICA_999, "302", [PROF.dos])],
};
const PANTALLAS = [
  { ruta: "#/resumen", lienzo: P8, titulo: "Resumen del curso", otra: "Histórico por profesor", otraRuta: "#/historico", otroLienzo: P9 },
  { ruta: "#/historico", lienzo: P9, titulo: "Histórico por profesor", otra: "Resumen del curso", otraRuta: "#/resumen", otroLienzo: P8 },
];
const TABLERO_IND = "GET /api/tablero?carrera=IND";
/** Los dos cursos son de Industrial y la 301 trae además una fila de Ambiental, así que `?carrera=IND` los conserva a los dos. */
const DOS_CURSOS_Y_AMB = conIndicadores({ ...DOS_CURSOS, carreras: [AMB, IND], filas: [...DOS_CURSOS.filas, { ...DOS_CURSOS.filas[0], carrera: "AMB" }] });
const DOS_CURSOS_EN_IND: RespuestaTablero = { ...DOS_CURSOS, carreras: [AMB, IND] };
/** La respuesta de IND, que se puede retener para mirar la pantalla mientras carga. */
function indConEspera() {
  let soltar = () => {};
  let espera = Promise.resolve();
  return {
    ruta: () => espera.then(() => json(200, IND_SIN_QUIMICA)),
    retener: () => void (espera = new Promise<void>((listo) => (soltar = listo))),
    soltar: () => soltar(),
  };
}
function irA(fragmento: string) {
  act(() => {
    window.history.pushState(window.history.state, "", fragmento);
    window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
  });
}
async function atras(fragmento: string) {
  act(() => window.history.back());
  await waitFor(() => expect(window.location.hash).toBe(fragmento));
}
async function elegirCarreraIND(usuario: ReturnType<typeof userEvent.setup>, lienzo: RegExp) {
  await usuario.selectOptions(screen.getByRole("combobox", { name: "Carrera" }), "IND");
  await waitFor(() => expect(screen.getByRole("combobox", { name: "Carrera" })).toBeEnabled());
  await screen.findByRole("group", { name: lienzo });
}

describe("US-399 · Un curso de la dirección con una carrera ya elegida", () => {
  beforeEach(() => window.history.replaceState(null, "", "#/"));

  it("Un curso de la dirección que la carrera elegida no trae abre sin curso elegido y con los datos de esa carrera", async () => {
    const usuario = userEvent.setup();
    for (const p of PANTALLAS) {
      const ind = indConEspera();
      const { unmount } = montarApp(`${p.ruta}?asignatura=999202`, { [TABLERO]: json(200, DOS_CARRERAS), [TABLERO_IND]: ind.ruta });
      await screen.findByRole("group", { name: p.lienzo });
      expect(elegidosDe("CURSO")).toEqual([QUIMICA_999]);
      await usuario.click(menu(p.otra));
      await screen.findByRole("group", { name: p.otroLienzo });
      await elegirCarreraIND(usuario, p.otroLienzo);

      ind.retener();
      await atras(`${p.ruta}?asignatura=999202`);
      await waitFor(() => expect(titulo()).toBe(p.titulo));
      expect(screen.queryByRole("group", { name: p.lienzo })).toBeNull();
      ind.soltar();
      await screen.findByRole("group", { name: p.lienzo });
      expect(titulo()).toBe(p.titulo);
      expect(screen.queryByText(SIN_DATOS)).toBeNull();
      expect(lineaDeContexto()).toMatch(/^Física I, /);
      expect(mosaicos("PROFESOR")).toEqual([PROF.dos, PROF.uno]);
      expect(mosaicosDelRiel()).not.toContain("CURSO");
      expect((screen.getByRole("combobox", { name: "Carrera" }) as HTMLSelectElement).value).toBe("IND");
      unmount();
    }
  });

  it("un curso ajeno en la dirección con una carrera ya recordada deja ver solo los datos propios", async () => {
    const usuario = userEvent.setup();
    for (const p of PANTALLAS) {
      // La carrera se elige en la otra pantalla, así que esta no tiene nada guardado que reponer.
      const { llamadas, unmount } = montarApp(p.otraRuta, { [TABLERO]: json(200, DOS_CARRERAS), [TABLERO_IND]: json(200, IND_SIN_QUIMICA) });
      await screen.findByRole("group", { name: p.otroLienzo });
      await elegirCarreraIND(usuario, p.otroLienzo);
      irA(`${p.ruta}?asignatura=999299`);
      await screen.findByRole("group", { name: p.lienzo });
      expect(screen.queryByText(SIN_DATOS)).toBeNull();
      expect(lineaDeContexto()).toMatch(/^Física I, /);
      expect(mosaicosDelRiel()).not.toContain("CURSO");
      expect(mosaicos("PROFESOR")).toEqual([PROF.dos, PROF.uno]);
      if (p.lienzo === P8) expect(tarjeta()).toContain("18 de 25");
      expect(document.body.textContent).not.toMatch(/999299|Química General/);
      expect(llamadas.filter((l) => l.clave.includes("999299"))).toEqual([]);
      unmount();
    }
  });

  it("un curso de la dirección que la carrera recordada sí trae nace elegido, y lo que repone la memoria manda sobre la dirección", async () => {
    const usuario = userEvent.setup();
    for (const p of PANTALLAS) {
      const { unmount } = montarApp(p.otraRuta, { [TABLERO]: json(200, DOS_CURSOS_Y_AMB), [TABLERO_IND]: json(200, DOS_CURSOS_EN_IND) });
      await screen.findByRole("group", { name: p.otroLienzo });
      await elegirCarreraIND(usuario, p.otroLienzo);
      irA(`${p.ruta}?asignatura=999202`);
      await screen.findByRole("group", { name: p.lienzo });
      expect(elegidosDe("CURSO")).toEqual([QUIMICA_999]);

      await usuario.click(mosaico("CURSO", FISICA_999));
      await usuario.click(menu(p.otra));
      await screen.findByRole("group", { name: p.otroLienzo });
      await atras(`${p.ruta}?asignatura=999202`);
      await screen.findByRole("group", { name: p.lienzo });
      expect(elegidosDe("CURSO")).toEqual([FISICA_999]);
      unmount();
    }
  });
});

/** La cuenta del profesor dicta los dos cursos: la ruta 28 no le manda ningún nombre de docente. */
const PROFESOR: Usuario = { correo: "profesor.dos.carreras@example.invalid", rol: "PROFESOR", alcance: { tipo: "SECCIONES", carreras: [], asignaturas: [] } };
const sinNombres = (r: RespuestaTablero): RespuestaTablero => ({ ...r, secciones: r.secciones.map((s) => ({ ...s, profesores: [] })) });
const RUTAS_DE_DOS_CARRERAS = { [TABLERO]: json(200, DOS_CARRERAS), [TABLERO_IND]: json(200, IND_SIN_QUIMICA) };
const selectorDeCarrera = () => screen.getByRole("combobox", { name: "Carrera" }) as HTMLSelectElement;
const carreraALaVista = () => selectorDeCarrera().selectedOptions[0].textContent;
const pedidas = (llamadas: { clave: string }[]) => llamadas.map((l) => l.clave).filter((c) => c.startsWith(TABLERO));

describe("ABET-15 · La carrera elegida se conserva aunque la ruta 28 responda `carrera` en null", () => {
  beforeEach(() => window.history.replaceState(null, "", "#/"));

  it.each([
    { cuenta: "la coordinación de cursos", rutas: RUTAS_DE_DOS_CARRERAS, historico: "Histórico por profesor" },
    {
      cuenta: "el profesor",
      rutas: { "GET /api/sesion": json(200, PROFESOR), [TABLERO]: json(200, sinNombres(DOS_CARRERAS)), [TABLERO_IND]: json(200, sinNombres(IND_SIN_QUIMICA)) },
      historico: "Histórico de mis secciones",
    },
  ])("$cuenta elige IND en P8, y P9 y la vuelta con Atrás piden y muestran IND", async ({ rutas, historico }) => {
    const usuario = userEvent.setup();
    const { llamadas } = await abrirApp(rutas);
    expect(carreraALaVista()).toBe("Todas");
    await elegirCarreraIND(usuario, P8);
    await usuario.click(menu(historico));
    await screen.findByRole("group", { name: P9 });
    expect(carreraALaVista()).toBe("IND Ingeniería Industrial");
    await atras("#/resumen");
    await screen.findByRole("group", { name: P8 });
    expect(carreraALaVista()).toBe("IND Ingeniería Industrial");
    expect(pedidas(llamadas)).toEqual([TABLERO, TABLERO_IND, TABLERO_IND, TABLERO_IND]);
    expect([...selectorDeCarrera().options].map((o) => o.textContent)).toEqual(["Todas", "AMB Ingeniería Ambiental", "IND Ingeniería Industrial"]);
  });

  it("lo elegido en P8 con IND se repone al volver", async () => {
    const usuario = userEvent.setup();
    const { llamadas } = await abrirApp(RUTAS_DE_DOS_CARRERAS);
    await elegirCarreraIND(usuario, P8);
    await usuario.click(mosaico("PROFESOR", PROF.dos));
    await usuario.click(menu("Histórico por profesor"));
    await screen.findByRole("group", { name: P9 });
    await atras("#/resumen");
    await screen.findByRole("group", { name: P8 });
    expect(pedidas(llamadas).at(-1)).toBe(TABLERO_IND);
    expect(elegidosDe("PROFESOR")).toEqual([PROF.dos]);
    expect(tarjeta()).toContain("8 de 12");
  });

  it("al volver a «Todas», la otra pantalla pide la ruta sin carrera, también si se cambia antes de que llegue la respuesta", async () => {
    const usuario = userEvent.setup();
    for (const conRespuesta of [true, false]) {
      let pedidasSinCarrera = 0;
      const { llamadas, unmount } = await abrirApp({
        ...RUTAS_DE_DOS_CARRERAS,
        [TABLERO]: () => (++pedidasSinCarrera === 2 && !conRespuesta ? new Promise<never>(() => {}) : json(200, DOS_CARRERAS)),
      });
      await elegirCarreraIND(usuario, P8);
      await usuario.selectOptions(selectorDeCarrera(), "Todas");
      if (conRespuesta) await screen.findByRole("group", { name: P8 });
      await usuario.click(menu("Histórico por profesor"));
      await screen.findByRole("group", { name: P9 });
      expect(carreraALaVista()).toBe("Todas");
      expect(mosaicos("CURSO")).toEqual([FISICA_999, QUIMICA_999]);
      expect(pedidas(llamadas)).toEqual([TABLERO, TABLERO_IND, TABLERO, TABLERO]);
      unmount();
    }
  });

  it("una carrera pedida que la respuesta no lista no queda elegida", async () => {
    const usuario = userEvent.setup();
    const sinInd = { ...IND_SIN_QUIMICA, carreras: [AMB], secciones: [], indicadores: [], filas: [] };
    const { llamadas } = await abrirApp({ ...RUTAS_DE_DOS_CARRERAS, [TABLERO_IND]: json(200, sinInd) });
    await usuario.selectOptions(selectorDeCarrera(), "IND");
    await waitFor(() => expect(pedidas(llamadas)).toEqual([TABLERO, TABLERO_IND]));
    await waitFor(() => expect(screen.queryByText("Cargando el tablero del curso…")).toBeNull());
    await usuario.click(menu("Histórico por profesor"));
    await screen.findByRole("group", { name: P9 });
    expect(pedidas(llamadas)).toEqual([TABLERO, TABLERO_IND, TABLERO]);
  });
});
