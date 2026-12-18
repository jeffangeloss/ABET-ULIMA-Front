import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { ComoVaSuSeccion } from "../../src/componentes/ComoVaSuSeccion";
import { Espera } from "../../src/componentes/Espera";
import { Mensaje } from "../../src/componentes/Mensaje";
import { boton, botonSecundario, campo, paresDeComponente, paresDeTexto } from "../../src/componentes/estilos";
import { COLORES, MisLogros } from "../../src/pantallas/MisLogros";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import {
  ROTULO_RESUMEN, esperaDeLogros, rotuloDeAvance, rotuloDeLogros, rotuloDeSecciones, sinSecciones, tituloDeLogros,
} from "../../src/servicios/rotulos";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import { abrirMisSecciones, json, simularApi } from "../ayudas";
import indexCss from "../../src/index.css?raw";
import indexHtml from "../../index.html?raw";
import logoSvg from "../../public/logo-ulima.svg?raw";
import iconoSvg from "../../public/icono-abet.svg?raw";
import paqueteTexto from "../../package.json?raw";
import {
  constanciaConError,
  resultados410,
  seccion701,
  usuarioCoordinacionCarrera,
  usuarioCoordinacionCurso,
  usuarioDocente701,
  usuarioProfesor,
} from "../respuestas";
import { indicadores410 } from "../respuestas_mejora";
import { tableroQuimica } from "../respuestas_tablero";

// Escenarios @delegado_a_vitest de la spec 014 en specs/014-identidad-visual-ulima/aceptacion/ del Back (identidad_visual,
// encabezado_ulima y pantallas_ulima .feature). Cada «it» lleva el título de su escenario, y el esquema suma el valor de
// su fila de Ejemplos. Los escenarios @playwright viven en e2e/identidad_ulima.spec.ts.

const fuentesDeSrc = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const construidos = import.meta.glob<string>("../../dist/**/*", { query: "?raw", import: "default" });
const construidosCss = import.meta.glob<string>("../../dist/assets/*.css", { query: "?raw", import: "default", eager: true });

/** El código de src/componentes y de src/pantallas, sin P7, que cambia la rama 012 (FR-009). */
const deLasPantallas = () =>
  Object.entries(fuentesDeSrc).filter(([ruta]) => /\/src\/(componentes|pantallas)\//.test(ruta) && !ruta.endsWith("/Avance.tsx"));

/** Clases de color de cada literal, por variante, como en tests/spec008/sistema_visual.test.tsx. */
function coloresDeLiterales(fuente: string) {
  const unida = fuente.replace(/["'`]\s*\+\s*["'`]/g, " ");
  return Array.from(unida.matchAll(/["'`]([^"'`]*)["'`]/g), (m) =>
    m[1].split(/\s+/).flatMap((clase) => {
      const c = /^((?:[a-z-]+:)*)(text|bg|border|outline|ring)-([a-z0-9-]+)$/.exec(clase);
      return c ? [{ clase, prefijo: c[1], propiedad: c[2], color: c[3] }] : [];
    }),
  );
}

function paresEnUso(literal: ReturnType<typeof coloresDeLiterales>[number], tokens: Record<string, string>) {
  const porPrefijo = new Map<string, { text?: string; bg?: string }>();
  for (const { prefijo, propiedad, color } of literal) {
    if (!(color in tokens) || (propiedad !== "text" && propiedad !== "bg")) continue;
    porPrefijo.set(prefijo, { ...porPrefijo.get(prefijo), [propiedad]: color });
  }
  const base = porPrefijo.get("") ?? {};
  return Array.from(porPrefijo.values(), (v) => [v.text ?? base.text, v.bg ?? base.bg] as const).filter(
    (par): par is readonly [string, string] => par[0] !== undefined && par[1] !== undefined,
  );
}

const tokens = leerTokensDeColor(indexCss);
const UN_PERIODO = { vigente: "2026-1", periodos: ["2026-1"] };

describe("US-119 · Paleta y tipografía de la universidad con contraste AA", () => {
  it("Los colores de la universidad cumplen el contraste AA en cada par que usan las pantallas", () => {
    // Los valores de la tabla de Key Entities, y ninguno de los de antes.
    expect(tokens).toMatchObject({
      papel: "#f4f4f4", superficie: "#ffffff", tinta: "#1d1d1b", "tinta-suave": "#595959", linea: "#dedede",
      "borde-campo": "#767676", institucional: "#c93c0c", "institucional-hondo": "#a8350a", marca: "#ff5117",
      ocre: "#b26a00", "pendiente-texto": "#595959", "pendiente-fondo": "#ededed", "espera-fondo": "#f4f4f4", foco: "#1a5fd0",
    });
    expect(indexCss).toMatch(/--radius-tarjeta:\s*0\.125rem/);
    expect(Object.values(tokens)).not.toContain("#1f3b5c");
    expect(indexCss).not.toMatch(/azul/i);
    for (const [texto, fondo] of paresDeTexto) {
      expect(razonDeContraste(tokens[texto], tokens[fondo]), `${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(razonDeContraste(tokens["sobre-institucional"], tokens.institucional)).toBeGreaterThanOrEqual(5);
    for (const [marca, fondo] of paresDeComponente) {
      expect(razonDeContraste(tokens[marca], tokens[fondo]), `${marca} contra ${fondo}`).toBeGreaterThanOrEqual(3);
    }
    // Un par flojo sí se detecta: el naranja de la marca con texto blanco no llega a 4,5 a 1.
    expect(razonDeContraste(tokens.marca, "#ffffff")).toBeLessThan(4.5);
  });

  it("El naranja de la marca solo decora sobre blanco", () => {
    expect(tokens.marca).toBe("#ff5117");
    for (const [ruta, fuente] of Object.entries(fuentesDeSrc)) {
      const clases = fuente.match(/["'`][^"'`]*["'`]/g) ?? [];
      for (const literal of clases) {
        expect(literal, `texto en el color marca en ${ruta}`).not.toMatch(/(^|[\s"'`:])(?:[a-z-]+:)*text-marca(?=[\s"'`/]|$)/);
      }
    }
    expect(paresDeComponente.filter(([m]) => m === "marca")).toEqual([["marca", "superficie"]]);
    expect(razonDeContraste(tokens.marca, tokens.superficie)).toBeCloseTo(3.26, 1);
    // Pero no contra el papel, donde da 2,96 a 1.
    expect(razonDeContraste(tokens.marca, tokens.papel)).toBeCloseTo(2.96, 1);
    expect(razonDeContraste(tokens.marca, tokens.papel)).toBeLessThan(3);
  });

  it("Ningún par de color que usan las pantallas queda fuera de la lista revisada", () => {
    const listados = new Set(paresDeTexto.map(([t, f]) => `${t} sobre ${f}`));
    const enUso = new Set<string>();
    for (const [, fuente] of Object.entries(fuentesDeSrc)) {
      for (const literal of coloresDeLiterales(fuente)) for (const [t, f] of paresEnUso(literal, tokens)) enUso.add(`${t} sobre ${f}`);
    }
    expect(enUso.size).toBeGreaterThan(5);
    expect([...enUso].filter((par) => !listados.has(par)), "pares en uso fuera de paresDeTexto").toEqual([]);
    // Ningún elemento pone texto institucional sobre pendiente-fondo, donde da 4,34 a 1.
    expect(enUso.has("institucional sobre pendiente-fondo")).toBe(false);
    expect(listados.has("institucional sobre pendiente-fondo")).toBe(false);
    expect(razonDeContraste(tokens.institucional, tokens["pendiente-fondo"])).toBeCloseTo(4.34, 1);
    expect(razonDeContraste(tokens.institucional, tokens["pendiente-fondo"])).toBeLessThan(4.5);
    // El lector de pares sí ve un par fuera de la lista.
    expect(paresEnUso(coloresDeLiterales('"bg-pendiente-fondo text-institucional"')[0], tokens)).toEqual([["institucional", "pendiente-fondo"]]);
  });

  it("La letra DIN sale de las fuentes del sistema sin descargar nada", async () => {
    const fuente = (nombre: string) => new RegExp(`--font-${nombre}:\\s*([^;]+);`).exec(indexCss)?.[1];
    expect(fuente("sans")).toBe(
      '"DIN Next LT Pro", Bahnschrift, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    );
    expect(fuente("titulo")).toBe(
      '"DIN Next LT Pro", Bahnschrift, "DIN Alternate", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    );
    // Solo --font-titulo nombra «DIN Alternate».
    expect(fuente("sans")).not.toContain("DIN Alternate");
    expect(indexCss.match(/DIN Alternate/g)).toHaveLength(1);
    // La cabecera de tabla en mayúsculas de 12 px vive en la capa base.
    const base = /@layer base\s*\{([\s\S]*?)\n\}\n/.exec(indexCss)?.[1] ?? "";
    expect(base).toMatch(/thead th\s*\{[^}]*font-size:\s*0\.75rem;[^}]*letter-spacing:\s*0\.04em;[^}]*text-transform:\s*uppercase;/);
    // Ni la hoja ni la construcción declaran fuentes ni traen archivos de fuentes.
    expect(indexCss).not.toMatch(/@font-face/);
    const hojas = Object.values(construidosCss);
    expect(hojas.length, "falta dist/, corra npm run build antes de npm test").toBeGreaterThan(0);
    for (const css of hojas) expect(css).not.toMatch(/@font-face/);
    const archivos = Object.keys(construidos);
    expect(archivos.length).toBeGreaterThan(1);
    expect(archivos.filter((a) => /\.(woff2?|ttf|otf)$/i.test(a))).toEqual([]);
    // Spec 027, AD-461. La única dependencia de ejecución nueva es @zip.js/zip.js, que P14 carga solo cuando se abre.
    expect(Object.keys(JSON.parse(paqueteTexto).dependencies).sort()).toEqual(["@zip.js/zip.js", "react", "react-dom"]);
  });

  it("El anillo de foco se ve junto al botón naranja", () => {
    expect(tokens.foco).toBe("#1a5fd0");
    expect(razonDeContraste(tokens.foco, tokens.papel)).toBeGreaterThanOrEqual(3);
    expect(razonDeContraste(tokens.foco, tokens.superficie)).toBeGreaterThanOrEqual(3);
    expect(paresDeComponente).toEqual(expect.arrayContaining([["foco", "superficie"], ["foco", "papel"]]));
    expect(boton).toContain("focus-visible:outline-2");
    expect(boton).toContain("focus-visible:outline-offset-2");
    expect(boton).toContain("focus-visible:outline-foco");
  });
});

describe("US-121 · Botones, campos y mensajes con la identidad de la universidad", () => {
  it("El botón principal es naranja y el secundario blanco, los dos en minúscula normal", () => {
    const de = (clases: string) => clases.split(/\s+/);
    expect(de(boton)).toEqual(
      expect.arrayContaining(["bg-institucional", "text-sobre-institucional", "font-bold", "rounded", "hover:bg-institucional-hondo"]),
    );
    expect(de(botonSecundario)).toEqual(
      expect.arrayContaining(["bg-superficie", "border", "border-tinta", "text-tinta", "font-bold", "rounded", "hover:bg-papel"]),
    );
    for (const clases of [boton, botonSecundario]) {
      expect(de(clases)).not.toContain("uppercase");
      expect(de(clases)).toContain("disabled:cursor-not-allowed");
      expect(clases).toContain("focus-visible:outline-offset-2");
    }
    expect(boton).not.toMatch(/rounded-md|font-semibold/);
    expect(botonSecundario).not.toMatch(/border-institucional|text-institucional/);
    expect(de(campo)).toContain("rounded-sm");
  });

  it("Mensajes, espera y tarjetas de estado llevan un borde completo y no una barra lateral", async () => {
    const tonos = { error: "border-error-borde", aviso: "border-aviso-borde", confirmacion: "border-confirmacion-borde" } as const;
    for (const [tipo, borde] of Object.entries(tonos) as [keyof typeof tonos, string][]) {
      const { container, unmount } = render(<Mensaje tipo={tipo}>Texto de la API</Mensaje>);
      const el = container.firstElementChild!;
      expect(Array.from(el.classList)).toEqual(expect.arrayContaining(["border", borde, "rounded-sm"]));
      expect(el.className).not.toMatch(/border-l/);
      unmount();
    }
    render(<Espera>Cargando</Espera>);
    const espera = screen.getByRole("status");
    expect(Array.from(espera.classList)).toEqual(expect.arrayContaining(["border", "border-institucional", "rounded-sm"]));
    expect(espera.className).not.toMatch(/border-l/);
    render(<ResultadoCarga cargaId={7} rol="PROFESOR" constanciaInicial={constanciaConError} alVolver={vi.fn()} />);
    const tarjetaDeEstado = (await screen.findByText(/Estado de la carga/)).parentElement!;
    expect(Array.from(tarjetaDeEstado.classList)).toEqual(expect.arrayContaining(["border", "border-hecho-texto"]));
    expect(tarjetaDeEstado.classList.contains("border-linea")).toBe(false);
    // Ninguna clase de src/componentes ni de src/pantallas pone un borde de color en un solo lado a izquierda o derecha.
    // Tampoco arriba ni abajo: un ancho de un solo lado distinto de 0, o un color de un solo lado que no sea la línea gris.
    const barra = /(^|[^\w-])(?:[a-z-]+:)*border-(?:[tblrxyse]-[1-9]\d*|[tblrse]-(?!linea(?![\w-]))[a-z][a-z-]*)(?![\w-])/;
    // Única excepción: la tabla del tablero (P8 y P10) marca con un borde izquierdo de 3 px en tinta las celdas debajo de la meta y del
    // tramo bajo, para que el significado no dependa solo del color (WCAG 1.4.1; design-system/abet-ulima/pages/tableros.md, sección 6).
    // No es una barra de estado de un mensaje, y aquí se comprueba que ese sea el único borde de un lado que escribe.
    const TABLA_DEL_TABLERO = "/src/componentes/tablero/TablaDelTablero.tsx";
    const conBarra = deLasPantallas()
      .filter(([ruta, fuente]) => !ruta.endsWith(TABLA_DEL_TABLERO) && barra.test(fuente))
      .map(([ruta]) => ruta);
    expect(conBarra, "archivos con una barra en un solo lado").toEqual([]);
    const tabla = deLasPantallas().find(([ruta]) => ruta.endsWith(TABLA_DEL_TABLERO))![1];
    const lados = tabla.match(/border-(?:[tblrxyse]-[1-9]\d*|[tblrse]-(?!linea(?![\w-]))[a-z][a-z-]*)(?![\w-])/g) ?? [];
    expect([...new Set(lados)], "bordes de un lado de la tabla del tablero").toEqual(["border-l-tablero-tinta"]);
    for (const clases of ['"border-l-4 border-l-hecho-texto"', '"border-t-4 border-t-institucional"', '"border-b-2"']) expect(barra.test(clases), clases).toBe(true);
    for (const clases of ['"border-b border-linea last:border-b-0"', '"border-t border-linea pt-4"']) expect(barra.test(clases), clases).toBe(false);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("Los campos conservan la etiqueta, el orden y el error de hoy", async () => {
    const pdf = new File(["contenido inventado"], "export_701.pdf", { type: "application/pdf" });
    const detail = "Solo se admiten exports de Blackboard en formato .xlsx, .csv o .xls.";
    simularApi({
      "GET /api/sesion": json(200, usuarioDocente701),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1", "2025-2"] }),
      "GET /api/secciones?periodo=2026-1": json(200, [seccion701]),
      "GET /api/cargas?periodo=2026-1": json(200, []),
      "POST /api/secciones/21/cargas": json(422, { detail }),
    });
    const u = userEvent.setup({ applyAccept: false });
    render(<App />);
    await abrirMisSecciones();
    await u.click(await screen.findByRole("button", { name: "Subir export" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Subir export" })).toBeInTheDocument();
    const periodo = screen.getByLabelText("Periodo");
    const archivo = screen.getByLabelText("Export de Blackboard (.xlsx, .csv o .xls, hasta 1 MB)");
    expect(periodo).toAppearBefore(archivo);
    expect(periodo.className).toContain("border-borde-campo");
    expect(campo).toContain("border-borde-campo");
    expect(razonDeContraste(tokens["borde-campo"], tokens.superficie)).toBeGreaterThanOrEqual(3);
    await u.upload(archivo, pdf);
    await u.click(screen.getByRole("button", { name: "Subir" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    // Los radios son de 2 px: ni src/componentes, ni src/pantallas (sin P7), ni App.tsx quedan con rounded-md o rounded-lg.
    const conRadioGrande = [...deLasPantallas(), ...Object.entries(fuentesDeSrc).filter(([ruta]) => ruta.endsWith("/src/App.tsx"))]
      .filter(([, fuente]) => /(^|[^\w-])(?:[a-z-]+:)*rounded-(?:md|lg)(?![\w-])/.test(fuente))
      .map(([ruta]) => ruta);
    expect(conRadioGrande, "archivos con rounded-md o rounded-lg").toEqual([]);
  });
});

describe("US-122 · Tablas y gráficos que conservan su significado", () => {
  it("Los colores de los gráficos conservan su significado", () => {
    expect(COLORES.enMeta).toBe("#047857");
    expect(COLORES.debajo).toBe("#b45309");
    expect(COLORES.meta).toBe("#0f172a");
    expect(COLORES.niveles).toEqual(["#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a"]);
    expect(COLORES.fondo).toBe("#e6e6e6");
    for (const color of [COLORES.enMeta, COLORES.debajo, COLORES.meta]) {
      expect(razonDeContraste(COLORES.fondo, color), `fondo contra ${color}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("La barra del logro de P4 usa el azul de los datos y no el naranja de la acción", () => {
    // Desde J-181 (2026-12-11) mira la barra de la columna «Logro» de la tabla; la barra de la tarjeta del logro usa COLORES,
    // en verde o ámbar, y la prueban tests/spec021/barra_del_logro.test.tsx y «Los colores de los gráficos conservan su significado».
    // Corrección del 2026-12-05: la 014 la pintaba con el token del botón, que pasó del azul al naranja (J-92).
    render(<ComoVaSuSeccion datos={indicadores410} />);
    const rellenos = Array.from(screen.getByRole("table").querySelectorAll<HTMLElement>("[data-barra] > span"));
    expect(rellenos.length).toBeGreaterThan(0);
    for (const relleno of rellenos) {
      expect(relleno.className.split(/\s+/)).toContain("bg-dato");
      expect(relleno.className).not.toMatch(/bg-(institucional|marca)\b/);
    }
    // El azul de los datos, que contrasta al menos 3 a 1 con el fondo de la barra.
    expect(tokens.dato).toBe("#1e3a8a");
    expect(paresDeComponente).toContainEqual(["dato", "linea"]);
    expect(razonDeContraste(tokens.dato, tokens.linea)).toBeGreaterThanOrEqual(3);
  });

  it("La línea de la meta de P6 lleva el mismo contorno blanco", async () => {
    simularApi({ "GET /api/resultados": json(200, resultados410) });
    render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
    await screen.findByRole("heading", { level: 1, name: "Mis logros por Student Outcome (SO)" });
    const lineas = await vi.waitFor(() => {
      const l = Array.from(document.querySelectorAll("[data-meta]"));
      expect(l.length).toBeGreaterThan(0);
      return l;
    });
    for (const linea of lineas) expect(linea.className).toContain("shadow-[0_0_0_1px_var(--color-superficie)]");
  });
});

/**
 * Lo que no cumple el ícono de la pestaña de FR-015 (J-184), con los colores leídos de los tokens: un cuadrado
 * institucional de 16 por 16, tres barras de la superficie que suben desde la misma base y la línea de la meta en tinta,
 * dibujada al final, que la tercera barra cruza y a la que la segunda no llega.
 */
function faltasDelIcono(texto: string): string[] {
  const t = leerTokensDeColor(indexCss);
  const [institucional, superficie, tinta] = [t.institucional, t.superficie, t.tinta].map((c) => c.toUpperCase());
  const faltas: string[] = [];
  if (/<script|\son[a-z]+\s*=|href|url\(|<image|<foreignObject/i.test(texto)) faltas.push("trae código o un recurso");
  if (/#FF5117/i.test(texto)) faltas.push("usa el naranja de la marca");
  const raiz = new DOMParser().parseFromString(texto, "image/svg+xml").documentElement;
  if (raiz.getAttribute("viewBox") !== "0 0 16 16") faltas.push("el lienzo no es de 16 por 16");
  if (Array.from(raiz.children).some((h) => h.tagName !== "rect")) faltas.push("trae una forma que no es un rectángulo");
  const rects = Array.from(raiz.querySelectorAll("rect"), (r) => ({
    x: Number(r.getAttribute("x") ?? 0), y: Number(r.getAttribute("y") ?? 0),
    ancho: Number(r.getAttribute("width")), alto: Number(r.getAttribute("height")),
    relleno: (r.getAttribute("fill") ?? "").toUpperCase(),
  }));
  const [fondo, ...resto] = rects;
  if (!fondo || fondo.relleno !== institucional || fondo.ancho !== 16 || fondo.alto !== 16) faltas.push("el cuadrado no es institucional");
  const barras = resto.filter((r) => r.relleno === superficie).sort((a, b) => a.x - b.x);
  const meta = resto.at(-1);
  if (barras.length !== 3 || resto.length !== 4 || meta?.relleno !== tinta) return [...faltas, "no son tres barras y una meta"];
  if (!(barras[0].alto < barras[1].alto && barras[1].alto < barras[2].alto)) faltas.push("las barras no suben");
  if (new Set(barras.map((b) => b.y + b.alto)).size !== 1) faltas.push("las barras no salen de la misma base");
  if (!(barras[2].y < meta.y)) faltas.push("la tercera barra no cruza la meta");
  if (!(barras[1].y >= meta.y + meta.alto)) faltas.push("la segunda barra llega a la meta");
  if (meta.x > barras[0].x || meta.x + meta.ancho < barras[2].x + barras[2].ancho) faltas.push("la meta no pasa sobre las tres barras");
  if (razonDeContraste(superficie, institucional) < 3 || razonDeContraste(tinta, institucional) < 3) faltas.push("no llega a 3 a 1");
  return faltas;
}

describe("US-120 · Encabezado con el logo oficial de la universidad", () => {
  // Enmienda del 2026-12-10 (US-288). Ingreso ya no lleva el encabezado común, y su logo lo prueba tests/spec014/tarjeta_de_ingreso.test.tsx.
  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); el caso de P2 la abre desde el menú antes de mirar el encabezado.
  it.each([
    { pantalla: "P2", sesion: "una sesión de docente701 con rol PROFESOR" },
    { pantalla: "P8", sesion: "una sesión de coordinador.quimica con rol COORDINADOR" },
  ])("El encabezado muestra el logo oficial servido desde el mismo origen ($pantalla)", async ({ pantalla }) => {
    if (pantalla === "P2") {
      simularApi({
        "GET /api/sesion": json(200, usuarioDocente701),
        "GET /api/periodos": json(200, UN_PERIODO),
        "GET /api/secciones?periodo=2026-1": json(200, [seccion701]),
        "GET /api/cargas?periodo=2026-1": json(200, []),
      });
    }
    if (pantalla === "P8") {
      window.history.replaceState(null, "", "#/resumen");
      simularApi({
        "GET /api/sesion": json(200, usuarioCoordinacionCurso),
        "GET /api/periodos": json(200, UN_PERIODO),
        "GET /api/tablero": json(200, tableroQuimica),
      });
    }
    render(<App />);
    const titulo = { P2: "Mis secciones", P8: "Resumen del curso" }[pantalla]!;
    if (pantalla === "P2") await abrirMisSecciones();
    await screen.findByRole("heading", { level: 1, name: titulo });
    const encabezado = within(screen.getByRole("banner"));
    const logo = encabezado.getByRole("img", { name: "Universidad de Lima" });
    expect(logo.tagName).toBe("IMG");
    expect(logo).toHaveAttribute("src", "/logo-ulima.svg");
    expect(logo.getAttribute("src")).not.toMatch(/^http/);
    expect(Number(logo.getAttribute("width"))).toBeGreaterThan(0);
    expect(Number(logo.getAttribute("height"))).toBeGreaterThan(0);
    // No es un enlace ni toma el foco.
    expect(logo.closest("a")).toBeNull();
    expect(logo).not.toHaveAttribute("tabindex");
    expect(encabezado.queryAllByRole("link")).toEqual([]);
    // El nombre del sistema sigue a su lado, sin «carga del R-17» desde J-183.
    expect(encabezado.getByText("ABET ULIMA")).toHaveTextContent(/^ABET ULIMA$/);
    expect(screen.getByRole("banner")).not.toHaveTextContent(/carga del R-17/i);
  });

  it("El logo es un SVG saneado y sin código", () => {
    expect(logoSvg).not.toMatch(/<script/i);
    expect(logoSvg).not.toMatch(/\son[a-z]+\s*=/i);
    expect(logoSvg).not.toMatch(/href/i);
    expect(logoSvg).not.toMatch(/url\(/i);
    expect(logoSvg).not.toMatch(/<image/i);
    expect(logoSvg).not.toMatch(/inkscape|sodipodi/i);
    const raiz = /^\s*<svg\b[^>]*>/.exec(logoSvg)?.[0] ?? "";
    expect(raiz).toMatch(/role="img"/);
    expect(raiz).toMatch(/aria-label="Universidad de Lima"/);
    expect(new Blob([logoSvg]).size).toBeLessThan(12 * 1024);
  });

  it("La pestaña del navegador lleva el mismo nombre que el encabezado, sin «carga del R-17» (J-183)", () => {
    expect(/<title>([^<]*)<\/title>/.exec(indexHtml)?.[1]).toBe("ABET ULIMA");
    // Lo que no debe pasar: que la pestaña conserve el nombre anterior.
    expect(indexHtml).not.toMatch(/carga del R-17/i);
  });

  it("La pestaña muestra el ícono de barras con la meta servido desde el mismo origen", () => {
    // index.html enlaza un solo ícono, en SVG y del mismo origen (FR-015 y J-184).
    const enlaces = Array.from(indexHtml.matchAll(/<link\b[^>]*>/g), (m) => m[0]).filter((l) => /\brel="[^"]*icon/i.test(l));
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0]).toMatch(/\brel="icon"/);
    expect(enlaces[0]).toMatch(/\btype="image\/svg\+xml"/);
    const href = /\bhref="([^"]*)"/.exec(enlaces[0])?.[1];
    expect(href).toBe("/icono-abet.svg");
    expect(href).not.toMatch(/^(https?:)?\/\//);
    // El dibujo cumple, y cada falla simulada se detecta.
    expect(faltasDelIcono(iconoSvg)).toEqual([]);
    expect(new Blob([iconoSvg]).size).toBeLessThan(1024);
    const conLaSegundaEnLaMeta = iconoSvg.replace('x="7" y="7" width="2" height="6"', 'x="7" y="5" width="2" height="8"');
    expect(conLaSegundaEnLaMeta).not.toBe(iconoSvg);
    expect(faltasDelIcono(conLaSegundaEnLaMeta)).toContain("la segunda barra llega a la meta");
    const sinCruzar = iconoSvg.replace('x="11" y="3" width="2" height="10"', 'x="11" y="7" width="2" height="6"');
    expect(sinCruzar).not.toBe(iconoSvg);
    expect(faltasDelIcono(sinCruzar)).toContain("la tercera barra no cruza la meta");
    expect(faltasDelIcono(iconoSvg.replace('rx="2" fill="#C93C0C"', 'rx="2" fill="#FF5117"'))).toContain("el cuadrado no es institucional");
    expect(faltasDelIcono(iconoSvg.replace("</svg>", '<polygon points="8,0 9,7 8,8"/></svg>'))).toContain("trae una forma que no es un rectángulo");
    expect(faltasDelIcono(iconoSvg.replace("</svg>", "<script>alert(1)</script></svg>"))).toContain("trae código o un recurso");
  });
});

describe("US-123 · Cada pantalla toma la identidad sin cambiar textos ni uso", () => {
  // Cambio del 2026-12-17 (spec 025, T648/FR-288 y FR-301): la prueba abre P2 desde el menú, y el menú del profesor suma «Mi siguiente paso» primero sin quitar ninguna entrada.
  it("Los rótulos y los textos fijados no cambian con la identidad de la universidad", async () => {
    expect(rotuloDeSecciones(usuarioProfesor)).toBe("Mis secciones");
    expect(rotuloDeSecciones(usuarioCoordinacionCarrera)).toBe("Secciones de la carrera");
    expect(rotuloDeSecciones(usuarioCoordinacionCurso)).toBe("Secciones del curso");
    expect(rotuloDeAvance(usuarioProfesor)).toBe("Avance del registro");
    expect(rotuloDeAvance(usuarioCoordinacionCurso)).toBe("Avance del registro del curso");
    expect(ROTULO_RESUMEN).toBe("Resumen del curso");
    expect(rotuloDeLogros(usuarioProfesor)).toBe("Ver mis logros por SO");
    expect(rotuloDeLogros(usuarioCoordinacionCarrera)).toBe("Ver los logros por SO de la carrera");
    expect(rotuloDeLogros(usuarioCoordinacionCurso)).toBe("Ver los logros por SO del curso");
    expect(tituloDeLogros(usuarioProfesor)).toBe("Mis logros por Student Outcome (SO)");
    expect(tituloDeLogros(usuarioCoordinacionCurso)).toBe("Logros por Student Outcome (SO) del curso");
    expect(sinSecciones(usuarioProfesor)).toBe("No tiene secciones asignadas en este periodo.");
    expect(esperaDeLogros(usuarioProfesor)).toBe("Cargando sus logros…");
    // El encabezado, el menú y el título de P2 conservan su texto, y las mayúsculas son de CSS, no del DOM.
    simularApi({
      "GET /api/sesion": json(200, usuarioDocente701),
      "GET /api/periodos": json(200, UN_PERIODO),
      "GET /api/secciones?periodo=2026-1": json(200, [seccion701]),
      "GET /api/cargas?periodo=2026-1": json(200, []),
    });
    render(<App />);
    expect(await abrirMisSecciones()).toHaveTextContent(/^Mis secciones$/);
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    // El menú suma «Mi siguiente paso» primero (FR-288) y su rótulo visible va en un span con aria-hidden junto al nombre para el lector.
    expect(menu.getAllByRole("button").map((b) => b.querySelector("[data-rotulo]")?.textContent ?? b.textContent)).toEqual([
      "Mi siguiente paso",
      "Mis secciones",
      "Cargas",
      "Ver mis logros por SO",
    ]);
    expect(within(screen.getByRole("banner")).getByText("ABET ULIMA")).toHaveTextContent(/^ABET ULIMA$/);
    expect(screen.getByRole("button", { name: "Salir" })).toHaveTextContent(/^Salir$/);
    expect(document.body.innerHTML).not.toMatch(/MIS SECCIONES/);
  });

  it("La identidad de la universidad no suma movimiento", () => {
    // Las clases de animación y de transición de develop (b0fa302): solo el latido del indicador de Espera, bajo motion-safe.
    const DE_DEVELOP = ["motion-safe:animate-pulse"];
    const encontradas = new Set<string>();
    for (const [, fuente] of Object.entries(fuentesDeSrc)) {
      for (const literal of fuente.match(/["'`][^"'`]*["'`]/g) ?? []) {
        for (const clase of literal.slice(1, -1).split(/\s+/)) {
          if (/(^|:)(animate|transition|duration|delay|ease)(-|$)/.test(clase)) encontradas.add(clase);
        }
      }
    }
    expect([...encontradas].sort(), "clases de animación o transición nuevas").toEqual(DE_DEVELOP);
    expect(indexCss).not.toMatch(/@keyframes/);
    const bloque = indexCss.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/);
    expect(bloque?.[1]).toMatch(/animation:\s*none\s*!important/);
    expect(bloque?.[1]).toMatch(/transition:\s*none\s*!important/);
    // Fuera de ese bloque la hoja no declara transiciones.
    expect(indexCss.replace(bloque?.[0] ?? "", "")).not.toMatch(/transition\s*:/);
  });
});
