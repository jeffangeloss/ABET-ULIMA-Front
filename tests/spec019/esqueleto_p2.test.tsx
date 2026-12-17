// Spec 019, US-195 (C-194), esqueleto_p2.feature. P2 espera con un esqueleto de sus tarjetas en lugar del recuadro «Cargando
// secciones», con role="status", aria-busy y el texto de espera oculto para el lector de pantalla. P4, P8 y P11 siguen con Espera.
// El alto reservado y el desborde a 375 y 1100 px los mide e2e/precarga.spec.ts. Solo datos inventados.
import { act, cleanup, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { ActivarCuenta } from "../../src/pantallas/ActivarCuenta";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import { olvidarPrecarga } from "../../src/servicios/precarga";
import indexCss from "../../src/index.css?raw";
import { json, simularApi, type Respuesta } from "../ayudas";
import { seccionPublicada, usuarioProfesor } from "../respuestas";
import { indicadores410, mejoraVacia } from "../respuestas_mejora";
import { cajasQueLaten, clasesDe, coloresFueraDelSistema, coordinacion, P2_410, tardia } from "./comun";

const acciones = () => ({ alSubir: vi.fn(), alVerResultado: vi.fn() });
const sostenida = () => new Promise<Respuesta>(() => undefined);

function p2EnEspera(usuario = usuarioProfesor as { correo: string; rol: "PROFESOR" | "COORDINADOR" }) {
  simularApi({ "GET /api/secciones": sostenida, "GET /api/cargas": sostenida });
  render(<MisSecciones usuario={usuario} {...acciones()} />);
  return screen.getByRole("status");
}

describe("US-195 · P2 espera con un esqueleto de sus tarjetas", () => {
  it("P2 del profesor espera con tarjetas que reservan el camino", () => {
    const esqueleto = p2EnEspera();
    expect(esqueleto).toHaveAttribute("data-componente", "esqueleto");
    expect(esqueleto).toHaveAttribute("data-forma", "p2-profesor");
    const tarjetas = esqueleto.querySelectorAll("[data-caja]");
    expect(tarjetas).toHaveLength(2);
    for (const t of tarjetas) {
      expect(t.querySelector('[data-reserva="camino"]')).not.toBeNull();
      expect(t.querySelector('[data-reserva="falta"]')).not.toBeNull();
    }
    expect(document.querySelector('[data-componente="espera"]')).toBeNull();
  });

  it("P2 de la coordinación espera con tarjetas simples", () => {
    const esqueleto = p2EnEspera(coordinacion);
    expect(esqueleto).toHaveAttribute("data-forma", "p2-coordinacion");
    expect(esqueleto.querySelectorAll("[data-caja]")).toHaveLength(2);
    expect(esqueleto.querySelector('[data-reserva="camino"]')).toBeNull();
    expect(esqueleto.querySelector('[data-reserva="falta"]')).toBeNull();
    expect(document.querySelector('[data-componente="espera"]')).toBeNull();
  });

  it("El lector de pantalla oye «Cargando secciones»", () => {
    p2EnEspera();
    const regiones = screen.getAllByRole("status");
    expect(regiones).toHaveLength(1);
    const [region] = regiones;
    // Enmienda del 2026-12-10 (revisión de la spec 019, AD-269 enmendado). aria-busy no va en la región que anuncia la espera,
    // porque un lector que lo respeta podría no anunciarla nunca; va en el contenedor de las cajas.
    expect(region).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando secciones");
    expect(region.querySelector('[aria-hidden="true"]')).toHaveAttribute("aria-busy", "true");
    // El único texto de la región es el oculto, y las cajas no dicen nada.
    expect(region).toHaveTextContent(/^Cargando secciones$/);
    expect(region.querySelector(".sr-only")).toHaveTextContent("Cargando secciones");
    const cajas = region.querySelectorAll("[data-caja]");
    expect(cajas.length).toBeGreaterThan(0);
    for (const caja of cajas) expect(caja.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(region.querySelector(".sr-only")!.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("Con movimiento reducido el esqueleto no late", () => {
    vi.stubGlobal("matchMedia", (consulta: string) => ({
      matches: consulta.includes("prefers-reduced-motion: reduce"),
      media: consulta,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const esqueleto = p2EnEspera();
    const animaciones = clasesDe(esqueleto).filter((c) => /(^|:)animate-/.test(c));
    expect(animaciones.length).toBeGreaterThan(0);
    // Toda animación va bajo motion-safe, que Tailwind no aplica con prefers-reduced-motion, y la única es el latido.
    expect(animaciones.filter((c) => !c.startsWith("motion-safe:"))).toEqual([]);
    expect(new Set(animaciones)).toEqual(new Set(["motion-safe:animate-pulse"]));
    // Y la hoja global apaga toda animación cuando el navegador lo pide.
    expect(indexCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*animation:\s*none\s*!important/);
  });

  it("El esqueleto usa solo las clases y los colores del sistema visual", () => {
    const esqueleto = p2EnEspera();
    // Las tarjetas son la superficie de siempre y las cajas que laten son papel.
    for (const t of esqueleto.querySelectorAll("[data-caja]")) expect(t).toHaveClass("bg-superficie", "border-linea", "rounded-tarjeta", "p-tarjeta");
    for (const c of cajasQueLaten(esqueleto)) expect(c).toHaveClass("bg-papel");
    const clases = clasesDe(esqueleto);
    expect(clases.filter((c) => c.includes("shadow"))).toEqual([]);
    // Enmienda del 2026-12-10 (revisión de la spec 019). Un valor arbitrario solo se admite bajo forced-colors, con un color del
    // sistema, y todo color, con número o sin él y con cualquier variante, es un token de src/index.css.
    expect(clases.filter((c) => (c.includes("[") || c.includes("#")) && !c.startsWith("forced-colors:"))).toEqual([]);
    expect(clases.some((c) => /^(?:bg|border)-/.test(c))).toBe(true);
    expect(coloresFueraDelSistema(clases, indexCss)).toEqual([]);
    // El control mismo ve los colores de la paleta de Tailwind y los valores arbitrarios.
    expect(coloresFueraDelSistema(["border-slate-200", "text-gray-500", "bg-[#f4f4f4]", "ring-red-600", "sm:bg-gray-200"], indexCss)).toHaveLength(5);
    expect(coloresFueraDelSistema(["border-t", "border-2", "text-sm", "text-seccion", "bg-papel", "forced-colors:bg-[GrayText]"], indexCss)).toEqual([]);
    // Con colores forzados las cajas toman GrayText y no desaparecen en el lienzo.
    for (const c of cajasQueLaten(esqueleto)) expect(c).toHaveClass("forced-colors:forced-color-adjust-none", "forced-colors:bg-[GrayText]");
  });

  // Arreglo del 2026-12-10 (hallazgo O2 de la spec 020). El esqueleto reserva el título, los dos pasos y lo que falta con el
  // texto de la tarjeta real como contenido generado desde data-texto, así que parte en los mismos anchos que ella. jsdom no
  // mide, de eso se encarga e2e/precarga.spec.ts, así que aquí se comprueba que cada reserva copie el texto y la tipografía de
  // la pieza real, que es lo que decide dónde parte, y la CI lo ve aunque no corra Playwright. También se comprueba lo que el
  // humo no ve o la CI no corre: que las barras queden recortadas a su reserva y que bajo cada paso quede el espacio del real.
  // Cambio del 2026-12-17 (spec 025, T648/FR-293): el camino de P2 es de 4 pasos y sale de las rutas 13 y 14, así que la tarjeta real las pide y el esqueleto reserva los cuatro pasos.
  it("Las reservas del profesor copian el texto y la tipografía de la tarjeta real, sin nodos de texto", async () => {
    const TIPOGRAFIA = /^(font-(titulo|sans|medium|semibold|bold)|text-(xs|sm|base|seccion|titulo)|rounded-full|p[xy]-[\d.]+)$/;
    const FLEXIBLE = /^(flex|flex-wrap|items-center|gap-[xy]-[\d.]+|pl-[\d.]+)$/;
    const ESPACIO = /^pb-[\d.]+$/;
    const de = (el: Element, regla: RegExp) => [...el.classList].filter((c) => regla.test(c)).sort();
    const tarjeta = p2EnEspera().querySelector("[data-caja]")!;
    const reservas = [...tarjeta.querySelectorAll("[data-texto]")].map((r) => {
      // La reserva no se ve ni tiene nodos: el texto lo pone el contenido generado de .esqueleto-texto.
      expect(r).toHaveClass("esqueleto-texto", "invisible");
      expect(r.childNodes).toHaveLength(0);
      expect(r.closest('[aria-hidden="true"]')).not.toBeNull();
      // Las barras van encima, recortadas al alto del texto. Sin `relative` o sin `overflow-hidden` se saldrían de su pieza sin
      // cambiar el alto de la tarjeta, así que el humo seguiría en verde.
      expect(r.closest(".relative")?.lastElementChild).toHaveClass("absolute", "inset-0", "overflow-hidden");
      return { texto: r.getAttribute("data-texto"), tipografia: de(r, TIPOGRAFIA) };
    });
    const filas = [...tarjeta.querySelectorAll('[data-reserva="camino"] [data-texto]')]
      .map((r) => r.parentElement!)
      .filter((fila, i, todas) => todas.indexOf(fila) === i);
    const filasDelEsqueleto = filas.map((f) => de(f, FLEXIBLE));
    // El espacio bajo un paso va fuera de su reserva, para que el recorte no deje media barra en él.
    const espaciosDelEsqueleto = filas.map((f) => de(f.closest(".relative")!.parentElement!, ESPACIO));
    cleanup();
    olvidarPrecarga();

    // La tarjeta real de una sección publicada, con «Hecho» y «Ahora», que es la que copia el esqueleto.
    simularApi({
      "GET /api/secciones": json(200, [seccionPublicada]),
      "GET /api/cargas": json(200, []),
      // El camino de 4 pasos de una sección publicada sale de las rutas 13 y 14 de su carga (FR-293).
      "GET /api/cargas/7/indicadores": json(200, indicadores410),
      "GET /api/cargas/7/mejora": json(200, mejoraVacia),
    });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    const real = (await screen.findByText(P2_410)).closest("li")!;
    await within(real).findByRole("group", { name: "Camino de la sección" });
    const pasos = [...real.querySelectorAll("[data-paso]")];
    const piezas = [
      real.querySelector("h2")!,
      ...pasos.flatMap((p) => [p.querySelector(":scope > span:not(.sr-only):not([data-marca]):not(:empty)")!, p.querySelector("[data-marca]")!]),
      real.querySelector('p[id*="-falta-"]')!,
    ];
    expect(reservas).toHaveLength(piezas.length);
    reservas.forEach((r, i) => {
      // El título depende de la asignatura y el esqueleto lo reserva con uno de muestra; el resto es el texto de la pieza real.
      if (i > 0) expect(r.texto, `texto de la reserva ${i}`).toBe(piezas[i].textContent);
      expect(r.tipografia, `tipografía de la reserva ${i}`).toEqual(de(piezas[i], TIPOGRAFIA));
    });
    // Cada paso del esqueleto parte su fila con las mismas clases de flex que el paso real y deja debajo el mismo espacio (pb-4 en
    // el que no es el último).
    expect(filasDelEsqueleto).toEqual(pasos.map((p) => de(p, FLEXIBLE)));
    expect(espaciosDelEsqueleto).toEqual(pasos.map((p) => de(p, ESPACIO)));
    expect(indexCss).toMatch(/\.esqueleto-texto::before\s*\{\s*content:\s*attr\(data-texto\);?\s*\}/);
  });

  it("La coordinación reserva solo el título, sin el camino ni lo que falta", () => {
    const esqueleto = p2EnEspera(coordinacion);
    for (const tarjeta of esqueleto.querySelectorAll("[data-caja]")) {
      const reservas = [...tarjeta.querySelectorAll("[data-texto]")];
      expect(reservas).toHaveLength(1);
      expect(reservas[0]).toHaveClass("font-titulo", "text-seccion", "font-semibold");
    }
  });

  it("Al llegar los datos no queda ninguna región de espera", async () => {
    const secciones = tardia();
    simularApi({ "GET /api/secciones": secciones.ruta, "GET /api/cargas": json(200, []) });
    render(<MisSecciones usuario={usuarioProfesor} {...acciones()} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-componente", "esqueleto");
    await act(async () => secciones.soltar(json(200, [seccionPublicada])));
    expect(await screen.findByText(P2_410)).toBeInTheDocument();
    expect(document.querySelector('[data-componente="esqueleto"]')).toBeNull();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each([
    {
      pantalla: "P4",
      texto: "Cargando la constancia",
      ruta: "GET /api/cargas/7",
      vista: () => <ResultadoCarga cargaId={7} rol="PROFESOR" alVolver={vi.fn()} />,
    },
    {
      pantalla: "P8",
      texto: "Cargando el tablero del curso…",
      ruta: "GET /api/tablero",
      vista: () => <ResumenCurso periodo="2026-2" />,
    },
    {
      pantalla: "P11",
      texto: "Comprobando el enlace",
      ruta: "POST /api/activacion/consulta",
      vista: () => <ActivarCuenta token="T1" alActivar={vi.fn()} alIrAIngresar={vi.fn()} />,
    },
  ])("Las pantallas que no son listas siguen con Espera ($pantalla)", async ({ texto, ruta, vista }) => {
    simularApi({ [ruta]: sostenida });
    render(vista() as ReactElement);
    const espera = await screen.findByRole("status");
    expect(espera).toHaveAttribute("data-componente", "espera");
    expect(espera).toHaveTextContent(texto);
    expect(document.querySelector('[data-componente="esqueleto"]')).toBeNull();
  });
});
