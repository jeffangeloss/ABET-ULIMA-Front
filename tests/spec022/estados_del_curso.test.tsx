// Escenarios @delegado_a_vitest de US-280 y US-281 en specs/022-r18-oficial/aceptacion/p12_entrada_y_estados.feature del Back (T353).
// Cada «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. La lectura del PI
// del curso de una sección, con sus insignias, la prueba T354 al final de US-281. Solo datos
// inventados: ningún nombre ni correo de persona sale de la ruta 29, y la prueba lo comprueba con un campo de más.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AnalisisDelCurso } from "../../src/pantallas/AnalisisDelCurso";
import {
  abrirApp,
  abrirP12,
  cursoCon,
  cursoDeUnaSeccion,
  cursoDescargable,
  errorJson,
  listaLa,
  pendiente,
  respuestaJson,
  simularRutas,
  tardia,
  usuarioCoordinacionDelCurso,
} from "./comun";

const DESCARGA = "Descargar el R-18";
const DECLARAR = "Guardar declaración";

/** Lo que P12 no debe dibujar con el curso sin análisis: campos de texto, el botón de declarar y el de descargar. */
function sinAnalisisNiDescarga() {
  expect(screen.queryAllByRole("textbox")).toEqual([]);
  expect(screen.queryByRole("button", { name: DECLARAR })).toBeNull();
  expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
}

/** Las filas de la tabla de las secciones que faltan, como [sección, motivo]. */
function filasQueFaltan(): string[][] {
  return screen.queryAllByRole("row").slice(1).map((f) => [...f.querySelectorAll("th, td")].map((c) => c.textContent ?? ""));
}

const dosListasYUna = (motivo: "SIN_CARGA_PUBLICADA" | "SUPERA_PLANTILLA" | "DECLARACION_PENDIENTE") =>
  cursoCon([listaLa("901"), listaLa("902"), pendiente("903", motivo)]);

describe("US-280 · El curso listo o con R-17 pendientes", () => {
  it("Con un R-17 pendiente P12 dice cuántos están listos y cuál falta", async () => {
    abrirP12(dosListasYUna("DECLARACION_PENDIENTE"));
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    // Solo la que falta entra a la tabla, con su motivo escrito con palabras.
    expect(filasQueFaltan()).toEqual([["903", "Declaración pendiente."]]);
    expect(screen.getByRole("table", { name: "2 de 3 secciones con R-17 listo." })).toBeInTheDocument();
    // La plantilla de la ruta 22 con las cifras de la respuesta (decisión del 2026-12-10).
    expect(screen.getByText("Faltan R-17 del curso en el periodo (completos 2 de 3).")).toBeInTheDocument();
    sinAnalisisNiDescarga();
    expect(screen.queryByText(/Declarado el/)).toBeNull();
  });

  it("El aviso del curso pendiente usa las cifras de la respuesta y no un ejemplo fijo", async () => {
    abrirP12(cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), pendiente("903", "SIN_CARGA_PUBLICADA"), listaLa("904"), pendiente("905", "SUPERA_PLANTILLA")]));
    expect(await screen.findByText("2 de 5 secciones con R-17 listo.")).toBeInTheDocument();
    expect(screen.getByText("Faltan R-17 del curso en el periodo (completos 2 de 5).")).toBeInTheDocument();
    expect(screen.queryByText(/completos 2 de 3/)).toBeNull();
    expect(filasQueFaltan()).toEqual([
      ["902", "Sin carga publicada."],
      ["903", "Sin carga publicada."],
      ["905", "La sección supera las filas de la plantilla del R-17."],
    ]);
  });

  it("Con todo listo no hay aviso de pendientes ni tabla de secciones que faltan", async () => {
    abrirP12(cursoDescargable);
    expect(await screen.findByText("3 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    expect(screen.queryByText(/Faltan R-17/)).toBeNull();
    // La tabla de las secciones que faltan, que el conteo nombra; las tablas de los conteos de la ayuda son del análisis.
    expect(screen.queryByRole("table", { name: /secciones con R-17 listo/ })).toBeNull();
    expect(screen.queryByText("Ninguna sección del curso tiene R-17 listo.")).toBeNull();
  });

  it.each([
    { motivo: "SIN_CARGA_PUBLICADA" as const, texto: "Sin carga publicada." },
    { motivo: "SUPERA_PLANTILLA" as const, texto: "La sección supera las filas de la plantilla del R-17." },
    { motivo: "DECLARACION_PENDIENTE" as const, texto: "Declaración pendiente." },
  ])("Cada motivo de la sección que falta se escribe con palabras ($motivo)", async ({ texto, motivo }) => {
    abrirP12(dosListasYUna(motivo));
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    const fila = screen.getByRole("rowheader", { name: "903" }).closest("tr")!;
    expect(within(fila).getByText(texto)).toBeInTheDocument();
    // Ni el código del motivo ni otro texto de motivo se cuelan.
    expect(document.body.textContent).not.toContain(motivo);
    expect(filasQueFaltan()).toHaveLength(1);
  });

  it("un motivo que la API sume después se escribe tal cual", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902"), { numero: "903", listo: false, motivo: "MOTIVO_NUEVO" as never }]));
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    expect(filasQueFaltan()).toEqual([["903", "MOTIVO_NUEVO"]]);
  });

  it("Con ninguna sección lista P12 lo dice y nombra cada sección", async () => {
    abrirP12(cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), pendiente("902", "SIN_CARGA_PUBLICADA"), pendiente("903", "SIN_CARGA_PUBLICADA")]));
    expect(await screen.findByText("Ninguna sección del curso tiene R-17 listo.")).toBeInTheDocument();
    expect(filasQueFaltan()).toEqual([
      ["901", "Sin carga publicada."],
      ["902", "Sin carga publicada."],
      ["903", "Sin carga publicada."],
    ]);
    expect(screen.queryByText("0 de 3 secciones con R-17 listo.")).toBeNull();
    expect(document.body.textContent).not.toMatch(/\b0 de 3 secciones/);
    expect(screen.getByText("Faltan R-17 del curso en el periodo (completos 0 de 3).")).toBeInTheDocument();
    sinAnalisisNiDescarga();
  });

  it("Una sección sin profesor asignado bloquea el R-18 y lo dice con el motivo de P7", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902"), pendiente("903", "SIN_CARGA_PUBLICADA")]));
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    expect(filasQueFaltan()).toEqual([["903", "Sin carga publicada."]]);
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
    // Ni el rótulo de la etapa de P7 ni el nombre de una persona.
    expect(document.body.textContent).not.toMatch(/Sin profesor asignado/);
  });

  it("Un curso con reglas distintas entre sus secciones no ofrece formulario ni descarga", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { listo: false, bloqueo: "REGLAS_DISTINTAS" }));
    expect(
      await screen.findByText("Las secciones del curso tienen reglas distintas de meta o de nivel esperado. Iguálelas para armar el R-18."),
    ).toBeInTheDocument();
    expect(screen.getByText("3 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    sinAnalisisNiDescarga();
    // Con el bloqueo, ni la línea de lo declarado ni el aviso de pendientes ni la tabla de las que faltan.
    expect(screen.queryByText(/Faltan R-17/)).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("[data-componente='linea-declarada']")).toBeNull();
  });

  it("Un curso con más de 44 secciones no ofrece formulario ni descarga y dice el motivo", async () => {
    const numeros = Array.from({ length: 45 }, (_, i) => String(901 + i));
    abrirP12(cursoCon(numeros.map(listaLa), { listo: false, bloqueo: "MAS_DE_44_SECCIONES" }));
    const aviso = await screen.findByText("El curso tiene más de 44 secciones y el R-18 admite hasta 44.");
    expect(aviso.closest("[role='status']")).toBe(aviso);
    expect(screen.getByText("45 de 45 secciones con R-17 listo.")).toBeInTheDocument();
    sinAnalisisNiDescarga();
    // Las secciones listas no se repiten: 45 listas no dibujan 45 filas.
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryAllByRole("row")).toEqual([]);
  });

  it("un curso de varias carreras muestra el texto del Back y no ofrece formulario ni descarga", async () => {
    abrirP12(cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { listo: false, bloqueo: "CURSO_DE_VARIAS_CARRERAS" }));
    expect(
      await screen.findByText("El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("status").filter((r) => r.getAttribute("data-componente") === "aviso")).toHaveLength(1);
    sinAnalisisNiDescarga();
  });

  it("Un curso fuera del alcance de la cuenta no muestra cifras ni secciones", async () => {
    const detail = "Ninguna sección del curso está a su cargo en el periodo.";
    abrirP12(errorJson(409, detail));
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(detail);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/secciones con R-17/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/listo/i);
    expect(screen.queryByText(/Cargando el R-18 del curso/)).toBeNull();
    sinAnalisisNiDescarga();
  });

  it("Sin respuesta de la ruta 29 P12 dice que el servicio no respondió y no inventa cifras", async () => {
    abrirP12(() => {
      throw new TypeError("sin red");
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(document.body.textContent).not.toMatch(/undefined|NaN|null|listo/);
    sinAnalisisNiDescarga();
  });

  it("Mientras la ruta 29 no responde P12 espera con su texto y sin datos", async () => {
    const { promesa, soltar } = tardia<Response>();
    abrirP12(() => promesa);
    const espera = await screen.findByText("Cargando el R-18 del curso");
    expect(espera.closest("[role='status']")).toHaveAttribute("data-componente", "espera");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/secciones con R-17/)).toBeNull();
    sinAnalisisNiDescarga();
    // La región de la descarga ya existe, vacía y sin botón.
    expect(document.querySelector("[data-componente='estado-r18']")).toHaveTextContent("");
    soltar(respuestaJson(200, dosListasYUna("DECLARACION_PENDIENTE")));
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    expect(screen.queryByText("Cargando el R-18 del curso")).toBeNull();
  });

  it("Al cambiar el periodo de la cabecera P12 pide el periodo nuevo y no muestra el anterior", async () => {
    const segunda = tardia<Response>();
    const api = abrirApp({
      usuario: usuarioCoordinacionDelCurso,
      fragmento: "#/r18?asignatura=999001",
      periodos: ["2026-2", "2026-1"],
      r29: (url) => (url.searchParams.get("periodo") === "2026-2" ? respuestaJson(200, dosListasYUna("DECLARACION_PENDIENTE")) : segunda.promesa),
    });
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    expect(api.r29().map((l) => [l.periodo, l.asignatura])).toEqual([["2026-2", "999001"]]);
    await userEvent.selectOptions(screen.getByLabelText("Periodo"), "2026-1");
    // Mientras la respuesta no llega, ni las cifras ni la tabla del periodo anterior.
    await waitFor(() => expect(api.r29().map((l) => l.periodo)).toEqual(["2026-2", "2026-1"]));
    expect(screen.queryByText("2 de 3 secciones con R-17 listo.")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Cargando el R-18 del curso")).toBeInTheDocument();
    segunda.soltar(respuestaJson(200, cursoCon([listaLa("901")], { periodo: "2026-1" })));
    expect(await screen.findByText("1 de 1 sección con R-17 listo.")).toBeInTheDocument();
    expect(screen.queryByText("2 de 3 secciones con R-17 listo.")).toBeNull();
  });

  it("una respuesta tardía del periodo anterior no pisa la del periodo nuevo", async () => {
    const primera = tardia<Response>();
    const api = abrirApp({
      usuario: usuarioCoordinacionDelCurso,
      fragmento: "#/r18?asignatura=999001",
      periodos: ["2026-2", "2026-1"],
      r29: (url) => (url.searchParams.get("periodo") === "2026-2" ? primera.promesa : respuestaJson(200, cursoCon([listaLa("901")], { periodo: "2026-1" }))),
    });
    await screen.findByText("Cargando el R-18 del curso");
    await userEvent.selectOptions(screen.getByLabelText("Periodo"), "2026-1");
    expect(await screen.findByText("1 de 1 sección con R-17 listo.")).toBeInTheDocument();
    primera.soltar(respuestaJson(200, dosListasYUna("DECLARACION_PENDIENTE")));
    await waitFor(() => expect(api.r29()).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByText("1 de 1 sección con R-17 listo.")).toBeInTheDocument();
    expect(screen.queryByText("2 de 3 secciones con R-17 listo.")).toBeNull();
  });
});

describe("US-280 · Un periodo nuevo en la misma pantalla", () => {
  it("la misma P12 con otro periodo vuelve a la espera y no muestra las cifras del anterior", async () => {
    const nueva = tardia<Response>();
    simularRutas({ "GET /api/r18": (url) => (url.searchParams.get("periodo") === "2026-2" ? respuestaJson(200, dosListasYUna("DECLARACION_PENDIENTE")) : nueva.promesa) });
    const { rerender } = render(<AnalisisDelCurso periodo="2026-2" asignatura="999001" />);
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    rerender(<AnalisisDelCurso periodo="2026-1" asignatura="999001" />);
    expect(screen.queryByText("2 de 3 secciones con R-17 listo.")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Cargando el R-18 del curso")).toBeInTheDocument();
    nueva.soltar(respuestaJson(200, cursoCon([listaLa("901")], { periodo: "2026-1" })));
    expect(await screen.findByText("1 de 1 sección con R-17 listo.")).toBeInTheDocument();
  });

  it("la misma P12 con otro periodo no conserva el error de la descarga anterior", async () => {
    simularRutas({
      "GET /api/r18": (url) => respuestaJson(200, { ...cursoDescargable, periodo: url.searchParams.get("periodo") }),
      "GET /api/resumen-curso/r18.xlsx": () => errorJson(403, "Esta página es de la Coordinación."),
    });
    const { rerender } = render(<AnalisisDelCurso periodo="2026-2" asignatura="999001" />);
    await userEvent.click(await screen.findByRole("button", { name: DESCARGA }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Esta página es de la Coordinación.");
    rerender(<AnalisisDelCurso periodo="2026-1" asignatura="999001" />);
    expect(await screen.findByRole("button", { name: DESCARGA })).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("US-281 · El curso de una sección", () => {
  it("P12 permite declarar el análisis de un curso de una sección", async () => {
    const causa = "La práctica semanal cubre el instrumento del curso.";
    const accion = "Mantener una guía común para el siguiente periodo.";
    const api = simularRutas({
      "GET /api/r18": respuestaJson(200, cursoDeUnaSeccion),
      "PUT /api/r18/borrador": () => respuestaJson(200, { version: 1, actualizado_en: "2026-12-05T15:10:00Z" }),
      "POST /api/r18/declaracion": () => respuestaJson(201, {
        declarada_en: "2026-12-05T15:15:00Z",
        indicadores: [{ pi: "5.1", tipo: "BUENA_PRACTICA", causa, accion }],
      }),
    });
    render(<AnalisisDelCurso periodo="2026-2" asignatura="999002" />);
    const usuario = userEvent.setup();
    const campoCausa = await screen.findByRole("textbox", { name: /Causa del logro/ });
    const ayuda = screen.getByRole("list", { name: "Lo declarado por cada sección del PI 5.1" });
    expect(ayuda).toHaveTextContent("Las prácticas guiadas se hicieron cada semana.");
    expect(ayuda).toHaveTextContent("Mantener las prácticas guiadas.");
    expect(campoCausa).toHaveValue("");
    await usuario.type(campoCausa, causa);
    await usuario.type(screen.getByRole("textbox", { name: /Buena práctica que conviene/ }), accion);
    for (const campo of ["causa", "acción"]) {
      const grupo = screen.getByRole("group", { name: new RegExp(`Categorías de la ${campo} de 5.1`) });
      await usuario.click(within(grupo).getByRole("checkbox", { name: "Metodología" }));
    }
    await usuario.click(screen.getByRole("button", { name: DECLARAR }));
    expect(await screen.findByText("Declarado el 05/12/2026 10:15")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: DESCARGA })).toBeEnabled();
    expect(api.llamadas.map(({ metodo, ruta }) => [metodo, ruta])).toEqual(expect.arrayContaining([
      ["PUT", "/api/r18/borrador"], ["POST", "/api/r18/declaracion"],
    ]));
  });

  it("P12 de un curso de una sección espera el análisis del curso antes de ofrecer la descarga", async () => {
    abrirP12(cursoDeUnaSeccion, { asignatura: "999002" });
    expect(await screen.findByText("1 de 1 sección con R-17 listo.")).toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(screen.getByRole("button", { name: DECLARAR })).toBeDisabled();
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
    expect(screen.queryByText(/Declarado el/)).toBeNull();
  });

  it("Sin la declaración del profesor el curso de una sección no está completo", async () => {
    abrirP12(cursoCon([pendiente("901", "DECLARACION_PENDIENTE")], { declaracion: null, puede_editar: false }), { asignatura: "999002" });
    expect(await screen.findByText("Ninguna sección del curso tiene R-17 listo.")).toBeInTheDocument();
    expect(filasQueFaltan()).toEqual([["901", "Declaración pendiente."]]);
    sinAnalisisNiDescarga();
    expect(screen.queryByText(/Declarado el/)).toBeNull();
  });
});

describe("T353 · P12 monta el análisis por PI solo con el curso listo y sin bloqueo", () => {
  it("el análisis por PI convive con el estado del curso sin quitarle su conteo ni su título", async () => {
    abrirP12(cursoDescargable);
    expect(await screen.findByText("3 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
  });

  it("sin periodo P12 no pide la ruta 29 y lo dice sin cifras", async () => {
    const api = simularRutas({ "GET /api/r18": respuestaJson(200, cursoDescargable) });
    render(<AnalisisDelCurso periodo={undefined} asignatura="999001" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(api.llamadas).toEqual([]);
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
  });
});
