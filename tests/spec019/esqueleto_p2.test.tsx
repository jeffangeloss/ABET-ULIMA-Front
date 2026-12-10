// Spec 019, US-195 (C-194), esqueleto_p2.feature. P2 espera con un esqueleto de sus tarjetas en lugar del recuadro «Cargando
// secciones», con role="status", aria-busy y el texto de espera oculto para el lector de pantalla. P4, P8 y P11 siguen con Espera.
// El alto reservado y el desborde a 375 y 1100 px los mide e2e/precarga.spec.ts. Solo datos inventados.
import { act, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { ActivarCuenta } from "../../src/pantallas/ActivarCuenta";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import indexCss from "../../src/index.css?raw";
import { json, simularApi, type Respuesta } from "../ayudas";
import { seccionPublicada, usuarioProfesor } from "../respuestas";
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
