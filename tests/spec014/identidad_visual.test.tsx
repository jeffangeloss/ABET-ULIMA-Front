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
import { ResumenCurso, TRAMOS } from "../../src/pantallas/ResumenCurso";
import {
  ROTULO_RESUMEN, esperaDeLogros, rotuloDeAvance, rotuloDeLogros, rotuloDeSecciones, sinSecciones, tituloDeLogros,
} from "../../src/servicios/rotulos";
import { leerTokensDeColor, razonDeContraste } from "../../src/servicios/contraste";
import { json, simularApi } from "../ayudas";
import indexCss from "../../src/index.css?raw";
import logoSvg from "../../public/logo-ulima.svg?raw";
import paqueteTexto from "../../package.json?raw";
import {
  constanciaConError,
  cursosDeQuimica,
  resultados410,
  resumen5643,
  seccion701,
  usuarioCoordinacionCarrera,
  usuarioCoordinacionCurso,
  usuarioDocente701,
  usuarioProfesor,
} from "../respuestas";
import { indicadores410 } from "../respuestas_mejora";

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
    expect(Object.keys(JSON.parse(paqueteTexto).dependencies).sort()).toEqual(["react", "react-dom"]);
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
    // La franja de «Cómo va su sección» y la tarjeta de estado de P4.
    render(<ComoVaSuSeccion datos={indicadores410} />);
    const franja = screen.getByText(/^Resultados provisionales/);
    expect(Array.from(franja.classList)).toEqual(expect.arrayContaining(["border", "border-aviso-borde", "rounded-sm"]));
    simularApi({ "GET /api/cargas/7": json(200, constanciaConError), "GET /api/cargas/7/indicadores": json(404, { detail: "Not Found" }) });
    render(<ResultadoCarga cargaId={7} rol="PROFESOR" alVolver={vi.fn()} />);
    const tarjetaDeEstado = (await screen.findByText(/Estado de la carga/)).parentElement!;
    expect(Array.from(tarjetaDeEstado.classList)).toEqual(expect.arrayContaining(["border", "border-hecho-texto"]));
    expect(tarjetaDeEstado.classList.contains("border-linea")).toBe(false);
    // Ninguna clase de src/componentes ni de src/pantallas pone un borde de color en un solo lado a izquierda o derecha.
    // Tampoco arriba ni abajo: un ancho de un solo lado distinto de 0, o un color de un solo lado que no sea la línea gris.
    const barra = /(^|[^\w-])(?:[a-z-]+:)*border-(?:[tblrxyse]-[1-9]\d*|[tblrse]-(?!linea(?![\w-]))[a-z][a-z-]*)(?![\w-])/;
    const conBarra = deLasPantallas().filter(([, fuente]) => barra.test(fuente)).map(([ruta]) => ruta);
    expect(conBarra, "archivos con una barra en un solo lado").toEqual([]);
    for (const clases of ['"border-l-4 border-l-hecho-texto"', '"border-t-4 border-t-institucional"', '"border-b-2"']) expect(barra.test(clases), clases).toBe(true);
    for (const clases of ['"border-b border-linea last:border-b-0"', '"border-t border-linea pt-4"']) expect(barra.test(clases), clases).toBe(false);
  });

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
    expect(TRAMOS).toEqual({ esperado: "#1e3a8a", debajo: "#64748b" });
    expect(COLORES.fondo).toBe("#e6e6e6");
    for (const color of [COLORES.enMeta, COLORES.debajo, COLORES.meta]) {
      expect(razonDeContraste(COLORES.fondo, color), `fondo contra ${color}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("La barra del logro de P4 usa el azul de los datos y no el naranja de la acción", () => {
    // Corrección del 2026-12-05: la 014 la pintaba con el token del botón, que pasó del azul al naranja (J-92).
    render(<ComoVaSuSeccion datos={indicadores410} />);
    const rellenos = Array.from(document.querySelectorAll<HTMLElement>("[data-barra] > span"));
    expect(rellenos.length).toBeGreaterThan(0);
    for (const relleno of rellenos) {
      expect(relleno.className.split(/\s+/)).toContain("bg-dato");
      expect(relleno.className).not.toMatch(/bg-(institucional|marca)\b/);
    }
    // El mismo azul del tramo del curso de P8, que contrasta al menos 3 a 1 con el fondo de la barra.
    expect(tokens.dato).toBe(TRAMOS.esperado);
    expect(paresDeComponente).toContainEqual(["dato", "linea"]);
    expect(razonDeContraste(tokens.dato, tokens.linea)).toBeGreaterThanOrEqual(3);
  });

  it("La línea de la meta se ve sobre cualquier tramo de la barra de P8", async () => {
    expect(razonDeContraste(COLORES.meta, TRAMOS.esperado)).toBeCloseTo(1.72, 1);
    simularApi({
      "GET /api/resumen-curso/cursos?periodo=2026-1": json(200, cursosDeQuimica),
      "GET /api/resumen-curso?periodo=2026-1&asignatura=5643": json(200, resumen5643),
    });
    render(<ResumenCurso periodo="2026-1" />);
    await screen.findByText("Nivel esperado o superior, 23 alumnos, 69,7 %");
    const lineas = Array.from(document.querySelectorAll("[data-meta]"));
    expect(lineas.length).toBeGreaterThan(1);
    for (const linea of lineas) expect(linea.className).toContain("shadow-[0_0_0_1px_var(--color-superficie)]");
    // El blanco del contorno contrasta al menos 3 a 1 con los dos tramos.
    for (const tramo of [TRAMOS.esperado, TRAMOS.debajo]) {
      expect(razonDeContraste(tokens.superficie, tramo), `blanco contra ${tramo}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("La línea de la meta de P6 lleva el mismo contorno blanco", async () => {
    simularApi({ "GET /api/resultados": json(200, resultados410) });
    render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
    await screen.findByRole("heading", { level: 1, name: "Mis logros por SO" });
    const lineas = await vi.waitFor(() => {
      const l = Array.from(document.querySelectorAll("[data-meta]"));
      expect(l.length).toBeGreaterThan(0);
      return l;
    });
    for (const linea of lineas) expect(linea.className).toContain("shadow-[0_0_0_1px_var(--color-superficie)]");
  });
});

describe("US-120 · Encabezado con el logo oficial de la universidad", () => {
  it.each([
    { pantalla: "Ingreso", sesion: "ninguna sesión abierta" },
    { pantalla: "P2", sesion: "una sesión de docente701 con rol PROFESOR" },
    { pantalla: "P8", sesion: "una sesión de coordinador.quimica con rol COORDINADOR" },
  ])("El encabezado muestra el logo oficial servido desde el mismo origen ($pantalla)", async ({ pantalla }) => {
    if (pantalla === "Ingreso") simularApi({ "GET /api/sesion": json(401, { detail: "Ingrese con su correo y contraseña." }) });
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
        "GET /api/resumen-curso/cursos?periodo=2026-1": json(200, cursosDeQuimica),
        "GET /api/resumen-curso?periodo=2026-1&asignatura=5643": json(200, resumen5643),
      });
    }
    render(<App />);
    const titulo = { Ingreso: "Ingreso", P2: "Mis secciones", P8: "Resumen del curso" }[pantalla]!;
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
    // El nombre del sistema sigue a su lado.
    expect(encabezado.getByText("ABET ULIMA, carga del R-17")).toBeInTheDocument();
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
});

describe("US-123 · Cada pantalla toma la identidad sin cambiar textos ni uso", () => {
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
    expect(tituloDeLogros(usuarioProfesor)).toBe("Mis logros por SO");
    expect(tituloDeLogros(usuarioCoordinacionCurso)).toBe("Logros por SO del curso");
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
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toHaveTextContent(/^Mis secciones$/);
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    expect(menu.getAllByRole("button").map((b) => b.textContent)).toEqual(["Mis secciones", "Cargas", "Ver mis logros por SO"]);
    expect(within(screen.getByRole("banner")).getByText("ABET ULIMA, carga del R-17")).toHaveTextContent(/^ABET ULIMA, carga del R-17$/);
    expect(screen.getByRole("button", { name: "Salir" })).toHaveTextContent(/^Salir$/);
    expect(document.body.innerHTML).not.toMatch(/MIS SECCIONES|ABET ULIMA, CARGA/);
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
