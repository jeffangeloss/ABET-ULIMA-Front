// Spec 019, US-196 (C-195), esqueleto_p5_p6_p7.feature. P5, P6 y P7 esperan con su propio esqueleto, con su texto de espera de
// antes oculto para el lector de pantalla y sin Espera. Al cargar P7 queda solo la región de estado del conteo. Solo datos
// inventados.
import { act, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { Avance } from "../../src/pantallas/Avance";
import { Cargas } from "../../src/pantallas/Cargas";
import { MisLogros } from "../../src/pantallas/MisLogros";
import type { Usuario } from "../../src/servicios/tipos";
import { json, simularApi, type Respuesta } from "../ayudas";
import { avanceAmbiental, usuarioProfesor } from "../respuestas";
import indexCss from "../../src/index.css?raw";
import { cajasQueLaten, clasesDe, coloresFueraDelSistema, coordinacion, coordinacionCurso, tardia } from "./comun";

const sostenida = () => new Promise<Respuesta>(() => undefined);

/** La pantalla con sus rutas sostenidas, y su única región de estado, que debe ser el esqueleto. */
function enEspera(vista: ReactElement, rutas: string[]) {
  simularApi(Object.fromEntries(rutas.map((r) => [r, sostenida])));
  render(vista);
  const regiones = screen.getAllByRole("status");
  expect(regiones).toHaveLength(1);
  const [esqueleto] = regiones;
  expect(esqueleto).toHaveAttribute("data-componente", "esqueleto");
  // Enmienda del 2026-12-10 (revisión de la spec 019, AD-269 enmendado). aria-busy va en el contenedor de las cajas y no en la
  // región que anuncia la espera.
  expect(esqueleto).not.toHaveAttribute("aria-busy");
  expect(esqueleto.querySelector('[aria-hidden="true"]')).toHaveAttribute("aria-busy", "true");
  expect(document.querySelector('[data-componente="espera"]')).toBeNull();
  // Las cajas que laten dentro de una tarjeta son papel sobre la superficie, y las de fuera son línea, que sí se ve sobre el papel
  // de la página. Todas toman GrayText con colores forzados, y ningún color sale del sistema visual.
  const cajas = cajasQueLaten(esqueleto);
  expect(cajas.length).toBeGreaterThan(0);
  for (const c of cajas) {
    expect(c).toHaveClass(c.closest("[data-caja]") ? "bg-papel" : "bg-linea");
    expect(c).toHaveClass("forced-colors:forced-color-adjust-none", "forced-colors:bg-[GrayText]");
  }
  expect(coloresFueraDelSistema(clasesDe(esqueleto), indexCss)).toEqual([]);
  return esqueleto;
}

/** El avance de la carrera con el campo r17 de la spec 012: listo en las secciones publicadas y sin carga en las demás. */
const avanceConR17 = {
  ...avanceAmbiental,
  secciones: avanceAmbiental.secciones.map((s) => ({
    ...s,
    r17: s.etapa === "PUBLICADA" ? { listo: true, motivo: null, provisional: true } : { listo: false, motivo: "SIN_CARGA_PUBLICADA" as const },
  })),
};

const p5 = (usuario: Usuario) => <Cargas usuario={usuario} alVerResultado={vi.fn()} alReemplazar={vi.fn()} />;
const p6 = (usuario: Usuario) => <MisLogros usuario={usuario} alVolver={vi.fn()} />;
const p7 = (usuario: Usuario) => <Avance usuario={usuario} alVerCarga={vi.fn()} />;

describe("US-196 · P5, P6 y P7 esperan con su propio esqueleto", () => {
  it.each([
    { cuenta: usuarioProfesor.correo, rol: "PROFESOR", usuario: usuarioProfesor as Usuario },
    { cuenta: coordinacion.correo, rol: "COORDINADOR", usuario: coordinacion as Usuario },
  ])("P5 espera con tarjetas de carga por sección ($rol)", ({ usuario }) => {
    const esqueleto = enEspera(p5(usuario), ["GET /api/secciones", "GET /api/cargas"]);
    expect(esqueleto).toHaveAttribute("data-forma", "p5");
    const seccion = esqueleto.querySelectorAll('[data-reserva="seccion"]');
    expect(seccion).toHaveLength(1);
    expect(seccion[0].querySelectorAll('[data-reserva="carga"]').length).toBeGreaterThanOrEqual(1);
    expect(esqueleto).toHaveTextContent(/^Cargando las cargas$/);
  });

  it.each([
    { cuenta: usuarioProfesor.correo, rol: "PROFESOR", usuario: usuarioProfesor as Usuario, texto: "Cargando sus logros…" },
    { cuenta: coordinacion.correo, rol: "COORDINADOR", usuario: coordinacion as Usuario, texto: "Cargando los logros de la carrera…" },
    { cuenta: coordinacionCurso.correo, rol: "COORDINADOR", usuario: coordinacionCurso as Usuario, texto: "Cargando los logros del curso…" },
  ])("P6 espera con tarjetas de SO y el texto de su rol ($cuenta)", ({ usuario, texto }) => {
    const esqueleto = enEspera(p6(usuario), ["GET /api/resultados"]);
    expect(esqueleto).toHaveAttribute("data-forma", "p6");
    expect(esqueleto.querySelectorAll('[data-caja][data-reserva="seccion"]')).toHaveLength(1);
    expect(esqueleto.querySelectorAll('[data-caja][data-reserva="so"]')).toHaveLength(1);
    expect(esqueleto).toHaveTextContent(new RegExp(`^${texto}$`));
  });

  it.each([
    { cuenta: coordinacion.correo, usuario: coordinacion as Usuario },
    { cuenta: coordinacionCurso.correo, usuario: coordinacionCurso as Usuario },
  ])("P7 espera con el resumen y las secciones por curso ($cuenta)", ({ usuario }) => {
    const esqueleto = enEspera(p7(usuario), ["GET /api/avance"]);
    expect(esqueleto).toHaveAttribute("data-forma", "p7");
    expect(esqueleto.querySelectorAll('[data-caja][data-reserva="resumen"]')).toHaveLength(1);
    const curso = esqueleto.querySelectorAll('[data-caja][data-reserva="curso"]');
    expect(curso).toHaveLength(1);
    expect(curso[0].querySelectorAll('[data-reserva="seccion"]').length).toBeGreaterThanOrEqual(1);
    expect(esqueleto).toHaveTextContent(/^Cargando el avance del registro$/);
  });

  it("Al cargar P7 queda solo el status del conteo", async () => {
    const avance = tardia();
    simularApi({ "GET /api/avance": avance.ruta });
    render(p7(coordinacion));
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    // Enmienda del 2026-12-10 (revisión de la spec 019). La ruta 17 trae el campo r17 que la API envía desde la spec 012, así que
    // P7 ofrece el .zip de cada curso con su región de estado vacía.
    await act(async () => avance.soltar(json(200, avanceConR17)));
    expect(await screen.findByRole("heading", { level: 2, name: "450002 Principios de Ingeniería Sostenible" })).toBeInTheDocument();
    expect(document.querySelector('[data-componente="esqueleto"]')).toBeNull();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    // Las regiones de estado que quedan son el párrafo del conteo y, vacías, las del .zip de cada curso.
    const regiones = screen.getAllByRole("status");
    const conTexto = regiones.filter((r) => (r.textContent ?? "").trim() !== "" && r.getAttribute("data-componente") !== "aviso");
    expect(conTexto).toHaveLength(1);
    expect(conTexto[0].tagName).toBe("P");
    expect(conTexto[0]).toHaveTextContent(/5 secciones/);
    // Enmienda del 2026-12-10 (revisión de la spec 019). Las demás se cuentan en lugar de descartarlas. Cada curso que ofrece el
    // .zip tiene, desde la spec 012, su región vacía y oculta para «Preparando el .zip…» y el aviso del R-17 provisional, y nada más
    // tiene role="status".
    const botonesDelZip = screen.getAllByRole("button", { name: "Descargar los R-17 del curso (.zip)" });
    expect(botonesDelZip.length).toBeGreaterThan(0);
    const vacias = regiones.filter((r) => (r.textContent ?? "").trim() === "");
    const avisos = regiones.filter((r) => r.getAttribute("data-componente") === "aviso");
    expect(vacias).toHaveLength(botonesDelZip.length);
    expect(avisos).toHaveLength(botonesDelZip.length);
    expect(regiones).toHaveLength(1 + vacias.length + avisos.length);
    for (const region of [...vacias, ...avisos]) {
      const curso = region.closest("section");
      expect(curso).not.toBeNull();
      expect(within(curso as HTMLElement).getByRole("button", { name: "Descargar los R-17 del curso (.zip)" })).toBeInTheDocument();
    }
    for (const vacia of vacias) expect(vacia).toHaveClass("sr-only");
  });

  it.each([
    { pantalla: "P5", cuenta: usuarioProfesor.correo, vista: () => p5(usuarioProfesor), rutas: ["GET /api/secciones", "GET /api/cargas"] },
    { pantalla: "P6", cuenta: usuarioProfesor.correo, vista: () => p6(usuarioProfesor), rutas: ["GET /api/resultados"] },
    { pantalla: "P7", cuenta: coordinacion.correo, vista: () => p7(coordinacion), rutas: ["GET /api/avance"] },
  ])("Con movimiento reducido ningún esqueleto late ($pantalla)", ({ vista, rutas }) => {
    vi.stubGlobal("matchMedia", (consulta: string) => ({
      matches: consulta.includes("prefers-reduced-motion: reduce"),
      media: consulta,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const esqueleto = enEspera(vista(), rutas);
    const animaciones = clasesDe(esqueleto).filter((c) => /(^|:)animate-/.test(c));
    expect(animaciones.length).toBeGreaterThan(0);
    expect(animaciones.filter((c) => !c.startsWith("motion-safe:"))).toEqual([]);
    expect(new Set(animaciones)).toEqual(new Set(["motion-safe:animate-pulse"]));
  });
});
