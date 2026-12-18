// Spec 011, enmienda del 2026-12-09. La carrera de P8, P9 y P10 (AD-240) y lo elegido en cada pantalla (AD-242): el selector de carrera
// no se pierde al cargar ni al fallar, un curso de P7 busca su carrera, y la carrera y los segmentadores viven en memoria en App
// (nunca en localStorage ni sessionStorage) y se reponen al volver a la pantalla.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { HistoricoPorProfesor } from "../../src/pantallas/HistoricoPorProfesor";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { json, simularApi, type Respuesta } from "../ayudas";
import { avance5643, avanceAmbiental, usuarioCoordinacionCurso } from "../respuestas";
import { usuarioDirector } from "../respuestas_r18";
import { conIndicadores, fila, PROF, PROFESOR_UNO, QUIMICA_999, seccion, tableroCarrera, tableroConDosCarreras, tableroConVarias, tableroQuimicaDeIndustrial } from "../respuestas_tablero";
import { memoriaVacia } from "../../src/servicios/memoria_tablero";
import { estadoInicial } from "../../src/servicios/segmentadores";
import type { Usuario } from "../../src/servicios/tipos";
import { lienzoDelTablero, lineaDeContexto, mosaico, piezasDelLienzo, segmentador, textoVisible } from "./ayuda_pantallas";

const TABLERO = "GET /api/tablero";
const TABLERO_IND = "GET /api/tablero?carrera=IND";
const TABLERO_AMB = "GET /api/tablero?carrera=AMB";
const LIENZO_P8 = /Tablero de Resumen Curso/;
const SIN_DATOS = "No hay datos para lo elegido.";

const rutasDeDosCarreras = { [TABLERO]: json(200, tableroConDosCarreras), [TABLERO_AMB]: json(200, tableroConDosCarreras), [TABLERO_IND]: json(200, tableroQuimicaDeIndustrial) };
const carrera = () => screen.getByRole("combobox", { name: "Carrera" }) as HTMLSelectElement;
const pedidasDelTablero = (llamadas: { clave: string }[]) => llamadas.map((l) => l.clave).filter((c) => c.startsWith(TABLERO));

describe("US-184 · P8 y P9 abiertos desde P7 con varias carreras", () => {
  it("cargan la carrera que tiene el curso aunque no sea la primera del alcance", async () => {
    const { llamadas } = simularApi(rutasDeDosCarreras);
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO, TABLERO_IND]);
    expect(carrera().value).toBe("IND");
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText(SIN_DATOS)).toBeNull();
  });

  it("P9 también busca la carrera del curso", async () => {
    const { llamadas } = simularApi(rutasDeDosCarreras);
    render(<HistoricoPorProfesor asignaturaInicial="5643" />);
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO, TABLERO_IND]);
    expect(carrera().value).toBe("IND");
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "true");
  });

  it("si ninguna carrera del alcance trae el curso, lo dice y no dibuja un tablero vacío", async () => {
    const { llamadas } = simularApi(rutasDeDosCarreras);
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="99999999" />);
    expect(await screen.findByText("El curso 99999999 no tiene cargas publicadas en las carreras a su cargo.")).toBeInTheDocument();
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO, TABLERO_IND]);
    expect(screen.queryByRole("group", { name: LIENZO_P8 })).toBeNull();
  });

  it("con una sola carrera que tiene el curso no pide otra", async () => {
    const { llamadas } = simularApi({ [TABLERO]: json(200, tableroQuimicaDeIndustrial) });
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO]);
  });

  it("tras cambiar la carrera a mano, los segmentadores empiezan de nuevo con el periodo de la cabecera y sin el curso", async () => {
    const usuario = userEvent.setup();
    simularApi(rutasDeDosCarreras);
    render(<ResumenCurso periodo="2026-2" asignaturaInicial="5643" />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    expect(carrera().value).toBe("IND");
    await usuario.selectOptions(carrera(), "AMB");
    await waitFor(() => expect(carrera().value).toBe("AMB"));
    await screen.findByRole("group", { name: LIENZO_P8 });
    for (const b of within(segmentador("CURSO")).getAllByRole("button")) expect(b).toHaveAttribute("aria-pressed", "false");
    expect(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2026-2" })).toHaveAttribute("aria-checked", "true");
    // Volver a Industrial tampoco repone el curso de P7: ese curso se aplica solo a la primera carga.
    await usuario.selectOptions(carrera(), "IND");
    await waitFor(() => expect(carrera().value).toBe("IND"));
    await screen.findByRole("group", { name: LIENZO_P8 });
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2026-2" }));
    expect(mosaico("CURSO", "Química General")).toHaveAttribute("aria-pressed", "false");
  });
});

describe("El selector de carrera de P8, P9 y P10", () => {
  it("sigue montado, deshabilitado y con aria-busy mientras carga la otra carrera, y el foco no se pierde", async () => {
    let soltar!: (r: Respuesta) => void;
    const tardia = new Promise<Respuesta>((ok) => (soltar = ok));
    simularApi({ ...rutasDeDosCarreras, [TABLERO_IND]: () => tardia });
    render(<HistoricoPorProfesor />);
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    carrera().focus();
    fireEvent.change(carrera(), { target: { value: "IND" } });
    // jsdom deja el foco en un <select> deshabilitado y los navegadores lo pasan al body, así que la prueba lo quita a mano
    // para comprobar que el selector lo recupera cuando termina la carga. jsdom ignora blur() en un campo deshabilitado y
    // body.focus() sin tabindex, por eso el body recibe un tabindex solo para tomar el foco.
    document.body.tabIndex = -1;
    document.body.focus();
    document.body.removeAttribute("tabindex");
    await screen.findByText("Cargando el histórico por profesor…");
    expect(carrera()).toBeDisabled();
    expect(carrera()).toHaveAttribute("aria-busy", "true");
    expect(carrera().value).toBe("IND");
    expect(document.activeElement).toBe(document.body);
    soltar(json(200, tableroQuimicaDeIndustrial));
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(carrera()).toBeEnabled();
    expect(carrera()).not.toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(document.activeElement).toBe(carrera()));
  });

  it("tras un error sigue montado con «Intentar de nuevo» y deja volver a la carrera anterior", async () => {
    const usuario = userEvent.setup();
    let intentos = 0;
    simularApi({
      ...rutasDeDosCarreras,
      [TABLERO_IND]: () => (++intentos === 1 ? json(500, { detail: "fallo" }) : json(200, tableroQuimicaDeIndustrial)),
    });
    render(<HistoricoPorProfesor />);
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    await usuario.selectOptions(carrera(), "IND");
    expect(await screen.findByText("fallo")).toBeInTheDocument();
    expect(carrera()).toBeEnabled();
    expect(carrera().value).toBe("IND");
    await usuario.click(screen.getByRole("button", { name: "Intentar de nuevo" }));
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(intentos).toBe(2);
    expect(screen.queryByText("fallo")).toBeNull();
    expect(screen.queryByRole("button", { name: "Intentar de nuevo" })).toBeNull();
  });

  it("tras un error se puede elegir otra carrera sin recargar", async () => {
    const usuario = userEvent.setup();
    simularApi({ ...rutasDeDosCarreras, [TABLERO_IND]: json(500, { detail: "fallo" }) });
    render(<HistoricoPorProfesor />);
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    await usuario.selectOptions(carrera(), "IND");
    await screen.findByText("fallo");
    await usuario.selectOptions(carrera(), "AMB");
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(screen.queryByText("fallo")).toBeNull();
    expect(carrera().value).toBe("AMB");
  });
});

describe("AD-242 · La carrera y lo elegido viven en memoria en App", () => {
  const COORDINACION = { ...usuarioDirector, alcance: { tipo: "CARRERA" as const, carreras: ["AMB", "IND"], asignaturas: [] } };
  const PERIODOS = { vigente: "2026-2", periodos: ["2026-2", "2026-1"] };
  const rutas = (usuario: object = COORDINACION) => ({
    "GET /api/sesion": json(200, usuario),
    "GET /api/periodos": json(200, PERIODOS),
    "GET /api/avance?periodo=2026-2": json(200, avanceAmbiental),
    ...rutasDeDosCarreras,
  });
  const menu = (nombre: string) => within(screen.getByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: nombre });
  const periodoDeLaCabecera = () => screen.getByRole("combobox", { name: "Periodo" });

  it("al cambiar el periodo de la cabecera P8 conserva la carrera, repone su periodo y no vuelve a pedir la ruta 28", async () => {
    const usuario = userEvent.setup();
    window.history.replaceState(null, "", "#/resumen");
    const { llamadas } = simularApi(rutas());
    render(<App />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    await usuario.selectOptions(carrera(), "IND");
    await waitFor(() => expect(carrera().value).toBe("IND"));
    await screen.findByRole("group", { name: LIENZO_P8 });
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2025-1" }));
    await usuario.selectOptions(periodoDeLaCabecera(), "2026-1");
    expect(carrera().value).toBe("IND");
    const grupo = within(segmentador("AÑO, CICLO"));
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025-1" })).toHaveAttribute("aria-checked", "false");
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO, TABLERO_IND]);
  });

  it("al pasar de P8 a P9 y a P10 la carrera elegida sigue siendo la misma", async () => {
    const usuario = userEvent.setup();
    window.history.replaceState(null, "", "#/resumen");
    const { llamadas } = simularApi(rutas());
    render(<App />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    await usuario.selectOptions(carrera(), "IND");
    await waitFor(() => expect(carrera().value).toBe("IND"));
    await usuario.click(menu("Histórico por curso"));
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(carrera().value).toBe("IND");
    await usuario.click(menu("Competencias por nivel del curso en el plan"));
    await screen.findByRole("group", { name: /Tablero de Resumen Competencias - Nivel/ });
    expect(carrera().value).toBe("IND");
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO, TABLERO_IND, TABLERO_IND, TABLERO_IND]);
  });

  it("al volver a P8, P9 o P10 se reponen los segmentadores que quedaron elegidos", async () => {
    const usuario = userEvent.setup();
    window.history.replaceState(null, "", "#/competencias");
    simularApi(rutas());
    render(<App />);
    await screen.findByRole("group", { name: /Tablero de Resumen Competencias - Nivel/ });
    // Cambio del 2026-12-18 (spec 026, AD-449): el periodo se elige en el segmentador jerárquico «AÑO, CICLO», con casillas.
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2024-2" }));
    await usuario.click(mosaico("Competencia", "G4"));
    await usuario.click(menu("Histórico por curso"));
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    await usuario.click(mosaico("CURSO", "Química Ambiental"));
    await usuario.click(menu("Competencias por nivel del curso en el plan"));
    await screen.findByRole("group", { name: /Tablero de Resumen Competencias - Nivel/ });
    expect(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2024-2" })).toHaveAttribute("aria-checked", "true");
    expect(mosaico("Competencia", "G4")).toHaveAttribute("aria-pressed", "true");
    await usuario.click(menu("Histórico por curso"));
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(mosaico("CURSO", "Química Ambiental")).toHaveAttribute("aria-pressed", "true");
    // Nada de esto va al almacenamiento del navegador.
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("al salir, el siguiente ingreso empieza sin lo elegido", async () => {
    const usuario = userEvent.setup();
    window.history.replaceState(null, "", "#/competencias");
    simularApi({ ...rutas(), "DELETE /api/sesion": json(204), "POST /api/sesion": json(200, COORDINACION) });
    render(<App />);
    await screen.findByRole("group", { name: /Tablero de Resumen Competencias - Nivel/ });
    await usuario.click(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2024-2" }));
    await usuario.click(screen.getByRole("button", { name: "Salir" }));
    await usuario.type(await screen.findByLabelText("Correo institucional"), COORDINACION.correo);
    await usuario.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await usuario.click(screen.getByRole("button", { name: /Ingresar/ }));
    await usuario.click(await waitFor(() => menu("Competencias por nivel del curso en el plan")));
    await screen.findByRole("group", { name: /Tablero de Resumen Competencias - Nivel/ });
    for (const c of within(segmentador("AÑO, CICLO")).getAllByRole("checkbox")) expect(c).toHaveAttribute("aria-checked", "false");
  });

  it("P8 nace con el periodo que la cabecera tiene elegido en App", async () => {
    window.history.replaceState(null, "", "#/resumen");
    simularApi({
      "GET /api/sesion": json(200, usuarioCoordinacionCurso),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1", "2025-2"] }),
      [TABLERO]: json(200, tableroQuimicaDeIndustrial),
    });
    const usuario = userEvent.setup();
    render(<App />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    const grupo = within(segmentador("AÑO, CICLO"));
    expect(grupo.getByRole("checkbox", { name: "2026" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "true");
    expect(grupo.getByRole("checkbox", { name: "2025-2" })).toHaveAttribute("aria-checked", "false");
    await usuario.selectOptions(periodoDeLaCabecera(), "2025-2");
    expect(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2025-2" })).toHaveAttribute("aria-checked", "true");
    expect(within(segmentador("AÑO, CICLO")).getByRole("checkbox", { name: "2026-1" })).toHaveAttribute("aria-checked", "false");
  });

  it("el curso del enlace de P7 empieza de cero aunque P8 ya tuviera la carrera y algo elegido", async () => {
    const usuario = userEvent.setup();
    window.history.replaceState(null, "", "#/resumen");
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioCoordinacionCurso),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
      "GET /api/avance?periodo=2026-1": json(200, avance5643),
      [TABLERO]: json(200, tableroConVarias),
    });
    render(<App />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    await usuario.click(mosaico("PROFESOR", PROFESOR_UNO));
    expect(mosaico("PROFESOR", PROFESOR_UNO)).toHaveAttribute("aria-pressed", "true");
    await usuario.click(menu("Avance del registro del curso"));
    await usuario.click(await screen.findByRole("button", { name: "Ver el resumen del curso" }));
    await screen.findByRole("group", { name: LIENZO_P8 });
    expect(mosaico("PROFESOR", PROFESOR_UNO)).toHaveAttribute("aria-pressed", "false");
    // Cambio del 2026-12-18 (spec 026, T795): la coordinación del curso no lleva el mosaico CURSO; el curso del enlace lo dice la línea de contexto.
    expect(document.querySelector('[data-segmentador="CURSO"]')).toBeNull();
    expect(document.querySelector('[data-componente="linea-de-contexto"]')).toHaveTextContent(/^Química General, /);
    expect(pedidasDelTablero(llamadas)).toEqual([TABLERO, TABLERO]);
  });
});

describe("El título de P8 y P9 mientras cargan o fallan", () => {
  const sinRespuesta = () => new Promise<Respuesta>(() => {});
  const titulo = () => screen.getByRole("heading", { level: 1 }).textContent;
  const esperando = () => simularApi({ [TABLERO]: sinRespuesta, [TABLERO_IND]: sinRespuesta });
  /** Una memoria que repone `estado` en la pantalla con la carrera IND. */
  const recordando = (pantalla: "resumen" | "historico", estado: ReturnType<typeof estadoInicial>) => {
    const m = memoriaVacia();
    m.carrera = "IND";
    m.pantallas[pantalla] = { carrera: "IND", estado };
    return m;
  };

  it("la coordinación de la carrera que entra sin curso ve «Resumen de la carrera» e «Histórico por curso»", () => {
    esperando();
    render(<ResumenCurso periodo="2026-1" vista="CARRERA" />);
    expect(titulo()).toBe("Resumen de la carrera");
    cleanup();
    render(<HistoricoPorProfesor vista="CARRERA" />);
    expect(titulo()).toBe("Histórico por curso");
  });

  it("la coordinación de la carrera que entra con un curso elegido ve «Resumen del curso» e «Histórico por profesor», y no los de la carrera", () => {
    esperando();
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" vista="CARRERA" />);
    expect(titulo()).toBe("Resumen del curso");
    cleanup();
    render(<HistoricoPorProfesor asignaturaInicial="5643" vista="CARRERA" />);
    expect(titulo()).toBe("Histórico por profesor");
    expect(titulo()).not.toBe("Histórico por curso");
  });

  it("con un curso elegido y un error de la API, el título sigue siendo el del curso", async () => {
    simularApi({ [TABLERO]: json(500, { detail: "Falló el servicio." }) });
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" vista="CARRERA" />);
    await screen.findByText("Falló el servicio.");
    expect(titulo()).toBe("Resumen del curso");
  });

  it("lo que repone la memoria manda: con un curso recordado sale el del curso, y sin curso recordado sale el de la carrera aunque venga un curso de P2", () => {
    esperando();
    render(<ResumenCurso periodo="2026-1" vista="CARRERA" memoria={recordando("resumen", estadoInicial({ curso: ["5643"] }))} />);
    expect(titulo()).toBe("Resumen del curso");
    cleanup();
    render(<HistoricoPorProfesor vista="CARRERA" memoria={recordando("historico", estadoInicial())} asignaturaInicial="5643" />);
    expect(titulo()).toBe("Histórico por curso");
  });

  it("La memoria manda sobre el curso de P2 y un cambio manual de carrera vuelve al título de la carrera", async () => {
    const usuario = userEvent.setup();
    // coordinacion.industrial coordina la carrera Industrial (999103 es Física I, de 2026-1) y la ruta 28 todavía no responde.
    esperando();
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="999103" vista="CARRERA" memoria={recordando("resumen", estadoInicial())} />);
    expect(titulo()).toBe("Resumen de la carrera");
    cleanup();
    // Con el mismo curso de P2 y sin nada que recuerde la memoria, el título sí es el del curso: el curso de P2 solo manda cuando no hay memoria.
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="999103" vista="CARRERA" memoria={memoriaVacia()} />);
    expect(titulo()).toBe("Resumen del curso");
    cleanup();
    // El cambio manual de carrera: con la ruta 28 de Industrial cargada y el curso 999103 elegido, la de Ambiental no responde.
    const dosCarreras = { ...tableroCarrera, carreras: [...tableroCarrera.carreras, { codigo: "AMB", nombre: "Ingeniería Ambiental" }] };
    simularApi({ [TABLERO]: json(200, dosCarreras), [TABLERO_AMB]: sinRespuesta });
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="999103" vista="CARRERA" />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    expect(titulo()).toBe("Resumen del curso");
    await usuario.selectOptions(carrera(), "AMB");
    await waitFor(() => expect(carrera().value).toBe("AMB"));
    expect(carrera()).toBeDisabled();
    expect(screen.queryByRole("group", { name: LIENZO_P8 })).toBeNull();
    expect(titulo()).toBe("Resumen de la carrera");
    expect(titulo()).not.toBe("Resumen del curso");
  });

  it("la coordinación de un curso y el profesor no cambian con el curso elegido", () => {
    esperando();
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="5643" vista="CURSO" />);
    expect(titulo()).toBe("Resumen del curso");
    cleanup();
    render(<HistoricoPorProfesor asignaturaInicial="5643" vista="PROFESOR" />);
    expect(titulo()).toBe("Histórico de mis secciones");
  });
});

describe("T830 · La coordinación del curso que también dicta ve la vista de su alcance", () => {
  /** coordinacion.quimica coordina 999101 y dicta la 999101/701 en 2026-1. */
  const coordinacionQueDicta: Usuario = {
    correo: "coordinacion.quimica@example.invalid",
    rol: "COORDINADOR",
    alcance: { tipo: "CURSO", carreras: ["IND"], asignaturas: ["999101"] },
    dicta_en_periodo_vigente: true,
    coordina_en_periodo_vigente: ["999101"],
  };
  /** 999101 en 2026-1: la 701 del Uno con 90 de 100, la 702 del Dos con 60 y la 703 del Tres con 70. Todo el curso es 220 de 300, y la 701 sola sería 90,0 %. */
  const curso999101 = conIndicadores({
    carrera: { codigo: "IND", nombre: "Ingeniería Industrial" },
    carreras: [{ codigo: "IND", nombre: "Ingeniería Industrial" }],
    secciones: [
      seccion("2026-1", "999101", QUIMICA_999, "701", [PROF.uno]),
      seccion("2026-1", "999101", QUIMICA_999, "702", [PROF.dos]),
      seccion("2026-1", "999101", QUIMICA_999, "703", [PROF.tres]),
    ],
    filas: [90, 60, 70].map((n, i) => fila(i, [0, 100 - n, n, 0], { carrera: "IND", so: 4, pi: "4.1" })),
  });
  const menu = () => within(screen.getByRole("navigation", { name: "Menú principal" }));

  it("La coordinación del curso que también dicta ve la vista de su alcance", async () => {
    const usuario = userEvent.setup();
    window.history.replaceState(null, "", "#/resumen");
    simularApi({
      "GET /api/sesion": json(200, coordinacionQueDicta),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
      [TABLERO]: json(200, curso999101),
      [TABLERO_IND]: json(200, curso999101),
    });
    render(<App />);
    await screen.findByRole("group", { name: LIENZO_P8 });
    // El menú ofrece los rótulos de la coordinación del curso, y no los de la carrera ni los del profesor.
    expect(menu().getByRole("button", { name: "Resumen del curso" })).toHaveAttribute("aria-current", "page");
    expect(menu().getByRole("button", { name: "Histórico por profesor" })).toBeInTheDocument();
    expect(menu().queryByRole("button", { name: /Resumen de mis secciones|Resumen de la carrera/ })).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Resumen del curso");
    // La pantalla trae los resultados de todo el curso y no solo los de la 701: 220 de 300 alumnos (73,3 %), y no 90 de 100 (90,0 %).
    expect(lineaDeContexto()).toBe("Química General, periodo 2026-1, con 3 secciones y 3 profesores.");
    expect(textoVisible(piezasDelLienzo()[0])).toContain("220 de 300 alumnos");
    expect(textoVisible(piezasDelLienzo()[0])).toContain("73,3 %");
    expect(textoVisible(piezasDelLienzo()[0])).not.toContain("90,0 %");
    const texto = textoVisible(lienzoDelTablero());
    for (const [nombre, numero] of [[PROF.uno, "701"], [PROF.dos, "702"], [PROF.tres, "703"]]) expect(texto).toContain(`${nombre}, sección ${numero}`);
    // Y el histórico de la misma cuenta es el del curso, no el del profesor.
    await usuario.click(menu().getByRole("button", { name: "Histórico por profesor" }));
    await screen.findByRole("group", { name: /Tablero de Histórico por Profesor/ });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Histórico por profesor");
  });
});
