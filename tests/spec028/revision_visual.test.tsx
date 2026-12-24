// Revisión visual de UX/UI ABET del PR 209 (2026-12-24) y los cuatro cambios del Gerente sobre su parche: el casillero de P7 no parpadea,
// el .zip va después de las filas solo en la vista con recordatorios, el resultado de un envío cuya fila ya no se ve se dice bajo el botón
// del curso, y la tarjeta de la fecha dice sus errores con foco y con aria-invalid. Las rutas 36, 37 y 38 simuladas copian las secciones
// 26.4 a 26.6 del contrato. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Usuario } from "../../src/servicios/tipos";
import { errorJson, tardia } from "../spec022/comun";
import { abrirP7, avanceConR17, coordinacionCurso, direccionAmb, fecha36, filaDe, idDe, R17_LISTO, R17_SIN_CARGA, R17_SIN_DECLARAR, recordatorios36, respuestaJson, seccion36, tarjetaDelCurso, ultimo } from "./comun";

const GET36 = "GET /api/recordatorios";
const POST37 = "POST /api/recordatorios";
const GET38 = "GET /api/fecha-limite";
const PUT38 = "PUT /api/fecha-limite";
const CASILLERO = { name: "Mostrar solo las secciones que faltan" };
const ZIP = "Descargar los R-17 del curso (.zip)";
const DOS_CURSOS = () => avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["SIN_CARGA", R17_SIN_CARGA], "999002/901": ["PUBLICADA", R17_LISTO] });
const TRES = () => avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["SIN_CARGA", R17_SIN_CARGA], "999001/903": ["PUBLICADA", R17_SIN_DECLARAR] });
const LAS_TRES = (cambios: Record<string, Partial<ReturnType<typeof seccion36>>> = {}) =>
  recordatorios36([
    seccion36("999001/901", { pendiente: false, ultimo: ultimo(1, 1, "2026-12-20T09:00:00-05:00"), ...cambios["901"] }),
    seccion36("999001/902", cambios["902"]),
    seccion36("999001/903", { docentes: 2, ...cambios["903"] }),
  ], fecha36("EN_PLAZO", 6));
const dosCursos: Usuario = { ...coordinacionCurso(["999001", "999002"]), alcance: { tipo: "CURSO", carreras: [], asignaturas: ["999001", "999002"] } };
const delCurso = (url: URL) => url.searchParams.get("asignatura");
const antes = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("US-388 · El casillero de P7 no parpadea y actúa solo sobre las tablas de hoy", () => {
  it("La vista del curso no trae el casillero ni mientras responde la ruta 36 ni después", async () => {
    const espera = tardia<Response>();
    abrirP7({ usuario: coordinacionCurso(), avance: TRES(), rutas: { [GET36]: () => espera.promesa } });
    const curso = await tarjetaDelCurso("999001");
    expect(screen.queryByRole("checkbox", CASILLERO)).toBeNull();
    espera.soltar(respuestaJson(200, LAS_TRES()));
    expect(await within(curso).findByRole("button", { name: "Faltan (2)" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", CASILLERO)).toBeNull();
  });

  it("Un curso que terminó con la tabla de hoy trae el casillero, y el casillero no toca las filas de la vista con recordatorios", async () => {
    abrirP7({
      usuario: dosCursos,
      avance: DOS_CURSOS(),
      rutas: { [GET36]: (url) => (delCurso(url) === "999001" ? respuestaJson(200, LAS_TRES()) : errorJson(404, "No existe.")) },
    });
    const casillero = await screen.findByRole("checkbox", CASILLERO);
    fireEvent.click(casillero);
    // El curso 999002 conserva la tabla de hoy y su sección lista se oculta; el 999001 sigue con todas sus filas.
    await waitFor(() => expect(screen.queryByRole("heading", { level: 2, name: /^999002 / })).toBeNull());
    const curso = await tarjetaDelCurso("999001");
    expect(within(curso).getByRole("heading", { level: 3, name: "Sección 901" })).toBeInTheDocument();
    expect(within(curso).getByRole("heading", { level: 3, name: "Sección 902" })).toBeInTheDocument();
  });

  it("Con la ruta 36 caída el casillero sigue sobre ese curso", async () => {
    abrirP7({ usuario: coordinacionCurso(), avance: DOS_CURSOS(), rutas: { [GET36]: errorJson(500, "Falla inventada.") } });
    expect(await screen.findByRole("checkbox", CASILLERO)).toBeInTheDocument();
  });
});

describe("US-388 · El .zip va después de las filas solo en la vista con recordatorios", () => {
  it("En la vista con recordatorios el .zip sigue a las filas", async () => {
    abrirP7({ usuario: coordinacionCurso(), avance: TRES(), rutas: { [GET36]: respuestaJson(200, LAS_TRES()) } });
    const curso = await tarjetaDelCurso("999001");
    const fila = await within(curso).findByRole("heading", { level: 3, name: "Sección 903" });
    await waitFor(() => expect(antes(fila, within(curso).getByRole("button", { name: ZIP }))).toBe(true));
  });

  it("El .zip no salta al cargar: mientras responde la ruta 36 ya va después del esqueleto y sigue siendo el mismo botón con las filas", async () => {
    const espera = tardia<Response>();
    abrirP7({ usuario: coordinacionCurso(), avance: TRES(), rutas: { [GET36]: () => espera.promesa } });
    const curso = await tarjetaDelCurso("999001");
    const cargando = await within(curso).findByRole("status", { name: /./ }).catch(() => curso.querySelector("[aria-busy='true']")!);
    const zip = within(curso).getByRole("button", { name: ZIP });
    expect(antes(cargando, zip)).toBe(true);
    espera.soltar(respuestaJson(200, LAS_TRES()));
    const fila = await within(curso).findByRole("heading", { level: 3, name: "Sección 903" });
    await waitFor(() => expect(antes(fila, zip)).toBe(true));
    expect(within(curso).getByRole("button", { name: ZIP })).toBe(zip);
  });

  it("Un curso que conserva la tabla de hoy deja el .zip donde está hoy, antes de sus secciones", async () => {
    abrirP7({ usuario: coordinacionCurso(), avance: TRES(), rutas: { [GET36]: errorJson(404, "No existe.") } });
    const curso = await tarjetaDelCurso("999001");
    await waitFor(() => expect(curso.textContent).toContain("901 · Publicada"));
    const zip = within(curso).getByRole("button", { name: ZIP });
    const lista = curso.querySelector("ul")!;
    expect(antes(zip, lista)).toBe(true);
  });
});

describe("US-388 · Dónde se dice el resultado de un envío", () => {
  const p7 = (cuerpo37: unknown, segunda: ReturnType<typeof LAS_TRES>) => {
    let lecturas = 0;
    return abrirP7({
      usuario: coordinacionCurso(),
      avance: TRES(),
      rutas: { [GET36]: () => respuestaJson(200, lecturas++ === 0 ? LAS_TRES() : segunda), [POST37]: respuestaJson(201, cuerpo37) },
    });
  };

  it("El resultado de una sola sección se dice en su fila", async () => {
    p7({ enviados: [{ seccion_id: idDe("999001/902"), destinatarios: 1 }], omitidas: [] }, LAS_TRES({ "902": { recordada_hoy: true, ultimo: ultimo(1, 0, "2026-12-24T09:00:00-05:00") } }));
    const curso = await tarjetaDelCurso("999001");
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a la sección 902" }));
    const fila = filaDe(curso, "902");
    expect(await within(fila).findByText("Se envió un recordatorio al docente de la sección 902.")).toBeInTheDocument();
  });

  it("Si la fila ya no cumple el filtro el resultado se dice bajo el botón del curso y recibe el foco", async () => {
    // Tras el envío la 902 declaró su R-17 y la ruta 36 ya no la da con pasos pendientes: sale de «Faltan».
    p7({ enviados: [], omitidas: [{ seccion_id: idDe("999001/902"), motivo: "SIN_PENDIENTE" }] }, LAS_TRES({ "902": { pendiente: false } }));
    const curso = await tarjetaDelCurso("999001");
    fireEvent.click(await within(curso).findByRole("button", { name: "Faltan (2)" }));
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a la sección 902" }));
    await waitFor(() => expect(within(curso).queryByRole("heading", { level: 3, name: "Sección 902" })).toBeNull());
    const resultado = await waitFor(() => {
      const r = curso.querySelector<HTMLElement>("[data-componente='resultado-del-envio']");
      expect(r).not.toBeNull();
      return r!;
    });
    expect(resultado.closest("li")).toBeNull();
    expect(document.activeElement).toBe(resultado);
  });
});

describe("US-389 · La tarjeta de la fecha de la carrera dice sus errores", () => {
  const abrirFormulario = async (rutas: Record<string, unknown>) => {
    abrirP7({ usuario: direccionAmb, avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO] }), rutas: rutas as never });
    const tarjeta = within(await screen.findByRole("region", { name: "Fecha límite del registro" }));
    fireEvent.click(await tarjeta.findByRole("button", { name: "Fijar fecha límite" }));
    fireEvent.change(tarjeta.getByLabelText("Día"), { target: { value: "30" } });
    fireEvent.change(tarjeta.getByLabelText("Mes"), { target: { value: "12" } });
    fireEvent.change(tarjeta.getByLabelText("Año"), { target: { value: "2026" } });
    return tarjeta;
  };

  it("Tras un 422 el foco vuelve al día, los selectores quedan inválidos con su error y Cancelar lo quita", async () => {
    const detalle = "Elija una fecha desde hoy hasta dentro de 180 días.";
    const tarjeta = await abrirFormulario({ [GET38]: respuestaJson(200, { fecha_limite: null }), [PUT38]: errorJson(422, detalle) });
    fireEvent.click(tarjeta.getByRole("button", { name: "Guardar fecha" }));
    const error = await tarjeta.findByText(detalle);
    await waitFor(() => expect(document.activeElement).toBe(tarjeta.getByLabelText("Día")));
    for (const campo of ["Día", "Mes", "Año"]) {
      const selector = tarjeta.getByLabelText(campo);
      expect(selector).toHaveAttribute("aria-invalid", "true");
      const descrito = selector.getAttribute("aria-describedby");
      expect(descrito).not.toBeNull();
      expect(document.getElementById(descrito!)?.contains(error)).toBe(true);
    }
    fireEvent.click(tarjeta.getByRole("button", { name: "Cancelar" }));
    expect(tarjeta.queryByText(detalle)).toBeNull();
  });

  it("Si falla la ruta 38 al leer, el error sale dentro de la tarjeta con su título", async () => {
    abrirP7({ usuario: direccionAmb, avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO] }), rutas: { [GET38]: errorJson(403, "La carrera no está a su cargo.") } });
    const tarjeta = within(await screen.findByRole("region", { name: "Fecha límite del registro" }));
    expect(await tarjeta.findByText("La carrera no está a su cargo.")).toBeInTheDocument();
  });
});
