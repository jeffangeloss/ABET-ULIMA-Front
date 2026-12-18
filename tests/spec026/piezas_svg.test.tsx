import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Visual } from "../../src/componentes/tablero/Visual";
import { BarrasConMeta } from "../../src/componentes/tablero/piezas/BarrasConMeta";
import { EstadoDeLaMeta, LeyendaDelEstado } from "../../src/componentes/tablero/piezas/EstadoDeLaMeta";
import { EtiquetaConGlobo } from "../../src/componentes/tablero/piezas/EtiquetaConGlobo";
import { GraficosPequenos } from "../../src/componentes/tablero/piezas/GraficosPequenos";
import { LineaConRotulos } from "../../src/componentes/tablero/piezas/LineaConRotulos";
import { ListaDeBarrasAnidada } from "../../src/componentes/tablero/piezas/ListaDeBarrasAnidada";
import { TarjetaDeLaMeta } from "../../src/componentes/tablero/piezas/TarjetaDeLaMeta";
import type {
  FilaCompacta,
  FilaDeBarra,
  GraficoPequeno,
  MarcaDeEje,
  MetaDeLaPieza,
  PuntoDeLinea,
} from "../../src/componentes/tablero/piezas/tipos";

// Spec 026, T794 (US-347, US-350, US-360 y US-361, AD-451). Las piezas SVG del tablero por rol. Los esperados están escritos a mano
// con las cifras de la prueba y con las posiciones que el propio DOM declara (el ancho de la pista, la escala del eje), sin llamar a
// las funciones del código. Datos inventados.

afterEach(() => {
  cleanup();
  delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
});

/** Simula el ancho de todo elemento, que jsdom deja en 0: así cada pieza dibuja a ese ancho. */
function simularAncho(ancho: number) {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => ancho });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 0 });
}

const META: MetaDeLaPieza = { decimas: 800, texto: "80 %" };
const DESCRIPCION_PI = "Descripción inventada del PI 4.1 para las pruebas";

const num = (el: Element | null, atributo: string): number => {
  expect(el, `elemento con ${atributo}`).not.toBeNull();
  return Number(el!.getAttribute(atributo));
};
const unico = (raiz: ParentNode, selector: string): Element => {
  const encontrados = raiz.querySelectorAll(selector);
  expect(encontrados.length, selector).toBe(1);
  return encontrados[0];
};
const textos = (raiz: ParentNode, selector: string): string[] => Array.from(raiz.querySelectorAll(selector)).map((e) => e.textContent ?? "");

function Marco({ titulo = "Título de prueba", children }: { titulo?: string; children: (id: string) => ReactNode }) {
  return <Visual titulo={titulo}>{children}</Visual>;
}

// --- Estado y leyenda ---

describe("Estado de la meta · el ícono y la palabra, con un contorno que no depende del color", () => {
  it("«En la meta» y «Debajo de la meta» llevan ícono, texto, su token y un contorno distinto", () => {
    const { container } = render(
      <>
        <EstadoDeLaMeta estado="en-meta" />
        <EstadoDeLaMeta estado="bajo-meta" />
      </>,
    );
    const [en, bajo] = Array.from(container.querySelectorAll("[data-estado]"));
    expect(en).toHaveTextContent("En la meta");
    expect(bajo).toHaveTextContent("Debajo de la meta");
    expect(en.getAttribute("data-estado")).toBe("en-meta");
    expect(bajo.getAttribute("data-estado")).toBe("bajo-meta");
    for (const e of [en, bajo]) {
      expect(e.querySelector("svg[aria-hidden='true']"), "ícono").not.toBeNull();
      expect(e.className).toContain("text-tablero-tinta");
    }
    expect(en.className).toContain("bg-tablero-en-meta");
    expect(bajo.className).toContain("bg-tablero-bajo-meta");
    // Debajo de la meta lleva un contorno más grueso y de la tinta, y con colores forzados discontinuo.
    expect(bajo.className).toContain("border-2");
    expect(bajo.className).toContain("border-tablero-tinta");
    expect(en.className).not.toContain("border-2");
    expect(bajo.className).toContain("forced-colors:border-dashed");
    // Los dos íconos son distintos: una marca de verificación y una equis.
    expect(en.querySelector("path")?.getAttribute("d")).not.toBe(bajo.querySelector("path")?.getAttribute("d"));
  });

  it("La leyenda escribe los dos textos que recibe y, con puntos, no usa la marca de las barras", () => {
    const { container, rerender } = render(<LeyendaDelEstado enMeta="En la meta, 80 % o más" bajoMeta="Debajo de la meta" />);
    expect(container.querySelectorAll("li")).toHaveLength(2);
    expect(container).toHaveTextContent("En la meta, 80 % o más");
    expect(container).toHaveTextContent("Debajo de la meta");
    expect(container.querySelectorAll("path").length, "marcas de las barras").toBe(2);
    expect(container.querySelector("[data-punto-de-leyenda]")).toBeNull();
    rerender(<LeyendaDelEstado enMeta="En la meta, 80 % o más" bajoMeta="Debajo de la meta" conPuntos />);
    expect(container.querySelectorAll("[data-punto-de-leyenda]")).toHaveLength(2);
    expect(container.querySelectorAll("path"), "sin marcas de barras con puntos").toHaveLength(0);
    expect(container).toHaveTextContent("En la meta, 80 % o más");
  });
});

// --- Globo de SO y PI ---

describe("Globo de SO y PI · puntero y foco, Escape, sin cifras (AD-451, WCAG 1.4.13)", () => {
  it("El puntero abre el globo con la descripción sin cambios, y al salir se cierra", async () => {
    const u = userEvent.setup();
    render(<EtiquetaConGlobo etiqueta="PI 4.1" descripcion={DESCRIPCION_PI} />);
    expect(screen.queryByRole("tooltip")).toBeNull();
    await u.hover(screen.getByText("PI 4.1"));
    expect(screen.getByRole("tooltip")).toHaveTextContent(new RegExp(`^${DESCRIPCION_PI}$`));
    await u.unhover(screen.getByText("PI 4.1"));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("El foco del teclado abre el mismo globo y la etiqueta lo declara con aria-describedby", async () => {
    const u = userEvent.setup();
    render(<EtiquetaConGlobo etiqueta="PI 4.1" descripcion={DESCRIPCION_PI} />);
    const etiqueta = screen.getByText("PI 4.1");
    expect(etiqueta).toHaveAttribute("tabindex", "0");
    await u.tab();
    expect(etiqueta).toHaveFocus();
    const globo = screen.getByRole("tooltip");
    expect(globo).toHaveTextContent(DESCRIPCION_PI);
    expect(etiqueta.getAttribute("aria-describedby")).toBe(globo.id);
    expect(etiqueta.className).toContain("focus-visible:outline-2");
    expect(etiqueta.className).toContain("focus-visible:outline-foco");
    await u.tab();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("Escape cierra el globo abierto por el foco sin quitar el foco, y el globo vuelve al enfocar de nuevo", async () => {
    const u = userEvent.setup();
    render(<EtiquetaConGlobo etiqueta="PI 4.1" descripcion={DESCRIPCION_PI} />);
    const etiqueta = screen.getByText("PI 4.1");
    await u.tab();
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(etiqueta).toHaveFocus();
    await u.tab();
    await u.tab({ shift: true });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("Escape también cierra el globo abierto solo por el puntero", async () => {
    const u = userEvent.setup();
    render(<EtiquetaConGlobo etiqueta="PI 4.1" descripcion={DESCRIPCION_PI} />);
    await u.hover(screen.getByText("PI 4.1"));
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("El puntero puede pasar de la etiqueta al globo sin que se cierre (1.4.13, se puede apuntar)", async () => {
    const u = userEvent.setup();
    render(<EtiquetaConGlobo etiqueta="PI 4.1" descripcion={DESCRIPCION_PI} />);
    const etiqueta = screen.getByText("PI 4.1");
    await u.hover(etiqueta);
    const globo = screen.getByRole("tooltip");
    // Los eventos de un navegador de verdad traen el elemento al que pasa el puntero (`relatedTarget`), que user-event no pone.
    fireEvent.mouseOut(etiqueta, { relatedTarget: globo });
    fireEvent.mouseOver(globo, { relatedTarget: etiqueta });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    // Al salir del globo hacia fuera, sí se cierra.
    fireEvent.mouseOut(globo, { relatedTarget: document.body });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it.each([{ descripcion: null }, { descripcion: undefined }, { descripcion: "" }, { descripcion: "   " }])(
    "Sin descripción ($descripcion) la etiqueta queda sola: ni se enfoca ni abre un globo vacío",
    async ({ descripcion }) => {
      const u = userEvent.setup();
      render(<EtiquetaConGlobo etiqueta="PI 4.2" descripcion={descripcion} />);
      const etiqueta = screen.getByText("PI 4.2");
      expect(etiqueta).not.toHaveAttribute("tabindex");
      expect(etiqueta).not.toHaveAttribute("aria-describedby");
      await u.hover(etiqueta);
      await u.tab();
      expect(screen.queryByRole("tooltip")).toBeNull();
    },
  );

  it("Sobre un control que ya se enfoca (el mosaico del PI) el globo sale con el foco del control y la etiqueta no suma otra parada", async () => {
    const u = userEvent.setup();
    render(
      <EtiquetaConGlobo etiqueta="PI 4.1" descripcion={DESCRIPCION_PI} focoPropio={false}>
        <button type="button">PI 4.1</button>
      </EtiquetaConGlobo>,
    );
    const boton = screen.getByRole("button", { name: "PI 4.1" });
    expect(boton.parentElement).not.toHaveAttribute("tabindex");
    await u.tab();
    expect(boton).toHaveFocus();
    expect(screen.getByRole("tooltip")).toHaveTextContent(DESCRIPCION_PI);
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});

// --- Tarjeta de la meta ---

const tarjeta = {
  nombre: "Alumnos con nivel 3 o 4",
  decimas: 784,
  cifra: "78,4 %",
  denominador: "47 de 60 alumnos",
  meta: META,
  estado: "bajo-meta" as const,
  distancia: "Faltan 1,6 puntos para la meta, 1 alumno más con nivel 3 o 4.",
  lineas: ["3 de 8 secciones llegaron a la meta."],
};

describe("Tarjeta de la meta (Bullet chart) · la cifra una vez, la marca de la meta y el estado", () => {
  it("Dibuja la barra a su porcentaje y la marca de la meta al 80 % de la misma pista", () => {
    simularAncho(600);
    const { container } = render(<Marco>{(id) => <TarjetaDeLaMeta idTitulo={id} {...tarjeta} />}</Marco>);
    const pista = unico(container, "svg [data-pista]");
    const barra = unico(container, "svg [data-barra]");
    const marca = unico(container, "svg line[data-marca-meta]");
    const anchoDePista = num(pista, "width");
    expect(anchoDePista).toBeGreaterThan(100);
    expect(num(barra, "x")).toBe(num(pista, "x"));
    // 78,4 % de la pista y la meta, 80 %, de la misma pista.
    expect(num(barra, "width")).toBeCloseTo(anchoDePista * 0.784, 1);
    expect(num(marca, "x1")).toBeCloseTo(num(pista, "x") + anchoDePista * 0.8, 1);
    expect(num(marca, "x2")).toBe(num(marca, "x1"));
    expect(marca.getAttribute("stroke-dasharray")).not.toBeNull();
    expect(marca.getAttribute("stroke-width")).toBe("2");
    expect(marca.getAttribute("class")).toContain("stroke-tablero-tinta");
    expect(marca.getAttribute("class")).toContain("forced-colors:stroke-[CanvasText]");
    expect(container.querySelector("svg")).toHaveTextContent("Meta 80 %");
  });

  it("La cifra se ve una sola vez, con el denominador, el estado y la distancia, y no en un tooltip", () => {
    simularAncho(600);
    const { container } = render(<Marco>{(id) => <TarjetaDeLaMeta idTitulo={id} {...tarjeta} />}</Marco>);
    const visible = (container.cloneNode(true) as HTMLElement);
    visible.querySelectorAll(".sr-only").forEach((e) => e.remove());
    expect(visible.textContent!.split("78,4 %").length - 1, "veces que se ve la cifra").toBe(1);
    expect(container).toHaveTextContent("47 de 60 alumnos");
    expect(container).toHaveTextContent("Faltan 1,6 puntos para la meta, 1 alumno más con nivel 3 o 4.");
    expect(container).toHaveTextContent("3 de 8 secciones llegaron a la meta.");
    const estado = unico(visible, "[data-estado]");
    expect(estado).toHaveTextContent("Debajo de la meta");
    expect(container.querySelector("title"), "ningún <title> nativo con cifras").toBeNull();
  });

  it("El svg es una imagen nombrada por el título de su visual y trae su tabla oculta con las mismas cifras y el estado", () => {
    simularAncho(600);
    const { container } = render(<Marco titulo="Alumnos con nivel 3 o 4">{(id) => <TarjetaDeLaMeta idTitulo={id} {...tarjeta} />}</Marco>);
    const svg = unico(container, "svg[role='img']");
    const idDelTitulo = svg.getAttribute("aria-labelledby")!;
    expect(container.querySelector(`#${CSS.escape(idDelTitulo)}`)).toHaveTextContent("Alumnos con nivel 3 o 4");
    expect(screen.getByRole("img", { name: /Alumnos con nivel 3 o 4/ })).toBe(svg);
    const tabla = unico(container, ".sr-only table");
    const celdas = textos(tabla, "th, td");
    expect(celdas).toEqual(expect.arrayContaining(["78,4 %", "47 de 60 alumnos", "80 %", "Debajo de la meta", tarjeta.distancia]));
  });

  it("Con metas distintas no hay marca ni estado, y el aviso dice por qué", () => {
    simularAncho(600);
    const aviso = "Los resultados elegidos tienen metas distintas. Elija un curso o un periodo.";
    const { container } = render(
      <Marco>
        {(id) => (
          <TarjetaDeLaMeta idTitulo={id} {...tarjeta} meta={null} estado={null} distancia={null} avisoDeMetas={aviso} lineas={[]} />
        )}
      </Marco>,
    );
    expect(container.querySelector("[data-marca-meta]")).toBeNull();
    expect(container.querySelector("[data-estado]")).toBeNull();
    expect(container).not.toHaveTextContent("Meta 80 %");
    expect(container).toHaveTextContent(aviso);
    expect(container).toHaveTextContent("78,4 %");
    expect(textos(container, ".sr-only th, .sr-only td")).not.toContain("Debajo de la meta");
  });

  it("Con meta, el aviso de metas distintas no se escribe", () => {
    simularAncho(600);
    const { container } = render(<Marco>{(id) => <TarjetaDeLaMeta idTitulo={id} {...tarjeta} avisoDeMetas="No debe verse" />}</Marco>);
    expect(container).not.toHaveTextContent("No debe verse");
  });
});

// --- Barras con la meta ---

const filasDePI: FilaDeBarra[] = [
  { clave: "pi-4-1", etiqueta: "PI 4.1 (SO 4)", decimas: 640, cifra: "64,0 %", estado: "bajo-meta", derecha: "faltan 4 alumnos", descripcion: DESCRIPCION_PI },
  { clave: "pi-5-1", etiqueta: "PI 5.1 (SO 5)", decimas: 800, cifra: "80,0 %", estado: "en-meta" },
  { clave: "pi-4-2", etiqueta: "PI 4.2 (SO 4)", decimas: 880, cifra: "88,0 %", estado: "en-meta" },
];

function barras(filas: readonly FilaDeBarra[], meta: MetaDeLaPieza | null = META) {
  return <Marco titulo="Barras de prueba">{(id) => <BarrasConMeta idTitulo={id} nombre="Alumnos con nivel 3 o 4 por PI" columna="PI" filas={filas} meta={meta} />}</Marco>;
}

describe("Barras con la meta (Horizontal bar chart with target line) · una fila por elemento", () => {
  it("Cada barra mide su porcentaje de la misma pista y la línea de la meta cae al 80 % de esa pista", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI));
    const filas = container.querySelectorAll("svg [data-fila]");
    expect(Array.from(filas).map((f) => f.getAttribute("data-fila"))).toEqual(["pi-4-1", "pi-5-1", "pi-4-2"]);
    const esperado: Record<string, number> = { "pi-4-1": 0.64, "pi-5-1": 0.8, "pi-4-2": 0.88 };
    let x0 = 0;
    let anchoDePista = 0;
    for (const fila of Array.from(filas)) {
      const pista = unico(fila, "[data-pista]");
      const barra = unico(fila, "[data-barra]");
      if (x0 === 0) {
        x0 = num(pista, "x");
        anchoDePista = num(pista, "width");
      }
      // Todas las pistas empiezan y terminan en el mismo lugar: la meta vale para todas.
      expect(num(pista, "x")).toBe(x0);
      expect(num(pista, "width")).toBe(anchoDePista);
      expect(num(barra, "width")).toBeCloseTo(anchoDePista * esperado[fila.getAttribute("data-fila")!], 1);
      expect(barra.getAttribute("class")).toContain("fill-tablero-serie-1");
      expect(pista.getAttribute("class")).toContain("fill-tablero-marco");
    }
    expect(anchoDePista).toBeGreaterThan(150);
    const marca = unico(container, "svg line[data-marca-meta]");
    expect(num(marca, "x1")).toBeCloseTo(x0 + anchoDePista * 0.8, 1);
    expect(marca.getAttribute("stroke-width")).toBe("2");
    expect(marca.getAttribute("stroke-dasharray")).not.toBeNull();
    expect(marca.getAttribute("class")).toContain("stroke-tablero-tinta");
    expect(marca.getAttribute("class")).toContain("forced-colors:stroke-[CanvasText]");
    expect(container.querySelector("svg")).toHaveTextContent("Meta 80 %");
  });

  it("Cada estado lleva ícono y texto dentro del dibujo, y su cifra a la derecha de la barra", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI));
    const porFila = (clave: string) => unico(container, `svg [data-fila="${clave}"]`);
    expect(unico(porFila("pi-4-1"), "[data-estado-texto]")).toHaveTextContent("Debajo de la meta");
    expect(unico(porFila("pi-5-1"), "[data-estado-texto]")).toHaveTextContent("En la meta");
    expect(unico(porFila("pi-4-2"), "[data-estado-texto]")).toHaveTextContent("En la meta");
    for (const clave of ["pi-4-1", "pi-5-1", "pi-4-2"]) {
      const fila = porFila(clave);
      expect(fila.querySelector("[data-estado-marca] path"), `ícono de ${clave}`).not.toBeNull();
      const pista = unico(fila, "[data-pista]");
      expect(num(unico(fila, "[data-cifra]"), "x"), `cifra de ${clave}`).toBeGreaterThanOrEqual(num(pista, "x") + num(pista, "width"));
    }
    expect(unico(porFila("pi-4-1"), "[data-cifra]")).toHaveTextContent("64,0 %");
    // Debajo de la meta se distingue por su contorno y por su ícono, no solo por el color.
    const marcaBaja = unico(porFila("pi-4-1"), "[data-estado-marca] rect");
    const marcaAlta = unico(porFila("pi-5-1"), "[data-estado-marca] rect");
    expect(marcaBaja.getAttribute("class")).toContain("fill-tablero-bajo-meta");
    expect(marcaAlta.getAttribute("class")).toContain("fill-tablero-en-meta");
    expect(marcaBaja.getAttribute("stroke-width")).not.toBe(marcaAlta.getAttribute("stroke-width"));
    expect(porFila("pi-4-1").querySelector("path")?.getAttribute("d")).not.toBe(porFila("pi-5-1").querySelector("path")?.getAttribute("d"));
  });

  it("«faltan N alumnos» va al final de la fila que lo trae y de ninguna otra", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI));
    expect(textos(container, "svg [data-derecha]")).toEqual(["faltan 4 alumnos"]);
    expect(unico(container, 'svg [data-fila="pi-4-1"] [data-derecha]')).toHaveTextContent("faltan 4 alumnos");
  });

  it("La tabla oculta trae las mismas cifras que el dibujo, el estado, los faltantes y la descripción", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI));
    const tabla = unico(container, ".sr-only table");
    expect(tabla.querySelector("caption")).toHaveTextContent("Alumnos con nivel 3 o 4 por PI");
    expect(textos(tabla, "thead th")).toEqual(["PI", "Con nivel 3 o 4", "Estado", "Faltan para la meta", "Descripción"]);
    const filas = Array.from(tabla.querySelectorAll("tbody tr")).map((tr) => textos(tr, "th, td"));
    expect(filas).toEqual([
      ["PI 4.1 (SO 4)", "64,0 %", "Debajo de la meta", "faltan 4 alumnos", DESCRIPCION_PI],
      ["PI 5.1 (SO 5)", "80,0 %", "En la meta", "Ninguno", ""],
      ["PI 4.2 (SO 4)", "88,0 %", "En la meta", "Ninguno", ""],
    ]);
    // Cada cifra del dibujo está en la tabla y la tabla no trae una que el dibujo no tenga.
    expect(textos(container, "svg [data-cifra]").sort()).toEqual(["64,0 %", "80,0 %", "88,0 %"]);
    expect(filas.map((f) => f[1]).sort()).toEqual(["64,0 %", "80,0 %", "88,0 %"]);
  });

  it("Sin fila con faltantes ni descripción, la tabla no trae esas columnas", () => {
    simularAncho(1000);
    const limpias = filasDePI.map((f) => ({ clave: f.clave, etiqueta: f.etiqueta, decimas: f.decimas, cifra: f.cifra, estado: f.estado }));
    const { container } = render(barras(limpias));
    expect(textos(container, ".sr-only thead th")).toEqual(["PI", "Con nivel 3 o 4", "Estado"]);
  });

  it("Una fila sin datos no dibuja barra, escribe su nota y la tabla dice «Sin datos»", () => {
    simularAncho(1000);
    const nota = "Ningún curso de ese nivel midió esta competencia";
    const filas: FilaDeBarra[] = [
      filasDePI[1],
      { clave: "vacia", etiqueta: "Nivel Inicial · Competencia 4", decimas: null, cifra: "", estado: null, nota },
    ];
    const { container } = render(barras(filas));
    const vacia = unico(container, 'svg [data-fila="vacia"]');
    expect(vacia.querySelector("[data-barra]")).toBeNull();
    expect(vacia.querySelector("[data-estado-marca]")).toBeNull();
    expect(vacia).toHaveTextContent(nota);
    const ultima = Array.from(container.querySelectorAll(".sr-only tbody tr")).pop()!;
    expect(textos(ultima, "th, td")).toEqual(["Nivel Inicial · Competencia 4", "Sin datos", "Sin datos"]);
  });

  it("Con metas distintas no hay línea ni rótulo de la meta", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI, null));
    expect(container.querySelector("[data-marca-meta]")).toBeNull();
    expect(container.querySelector("svg")).not.toHaveTextContent("Meta");
  });

  it("El svg es una imagen nombrada por el título de su visual", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI));
    const svg = unico(container, "svg");
    expect(svg).toHaveAttribute("role", "img");
    expect(svg.getAttribute("aria-labelledby")).toBe(container.querySelector("figcaption")!.id);
  });

  it("La etiqueta del PI abre su globo con el puntero y con el foco, y la que no tiene descripción queda sola", async () => {
    simularAncho(1000);
    const u = userEvent.setup();
    const { container } = render(barras(filasDePI));
    const conGlobo = within(unico(container, '[data-etiqueta-fila="pi-4-1"]') as HTMLElement).getByText("PI 4.1 (SO 4)");
    const sinGlobo = within(unico(container, '[data-etiqueta-fila="pi-5-1"]') as HTMLElement).getByText("PI 5.1 (SO 5)");
    expect(sinGlobo).not.toHaveAttribute("tabindex");
    await u.hover(sinGlobo);
    expect(screen.queryByRole("tooltip")).toBeNull();
    await u.hover(conGlobo);
    expect(screen.getByRole("tooltip")).toHaveTextContent(DESCRIPCION_PI);
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    await u.unhover(conGlobo);
    await u.tab();
    expect(conGlobo).toHaveFocus();
    expect(screen.getByRole("tooltip")).toHaveTextContent(DESCRIPCION_PI);
  });

  it("A 375 px el dibujo mide 375, las etiquetas caben y cada fila conserva su estado y su cifra", () => {
    simularAncho(375);
    const { container } = render(barras(filasDePI));
    const svg = unico(container, "svg");
    expect(svg.getAttribute("width")).toBe("375");
    expect(svg.getAttribute("viewBox")?.split(" ")[2]).toBe("375");
    for (const etiqueta of Array.from(container.querySelectorAll<HTMLElement>("[data-etiqueta-fila]"))) {
      const caja = etiqueta.style;
      expect(parseFloat(caja.left) + parseFloat(caja.width), etiqueta.getAttribute("data-etiqueta-fila")!).toBeLessThanOrEqual(375);
    }
    for (const x of Array.from(svg.querySelectorAll("[data-pista]"))) expect(num(x, "x") + num(x, "width")).toBeLessThanOrEqual(375);
    // Todo texto del dibujo empieza dentro del ancho.
    for (const t of Array.from(svg.querySelectorAll("text"))) expect(Number(t.getAttribute("x"))).toBeLessThan(375);
    expect(textos(container, "svg [data-estado-texto]")).toEqual(["Debajo de la meta", "En la meta", "En la meta"]);
    expect(textos(container, "svg [data-cifra]")).toEqual(["64,0 %", "80,0 %", "88,0 %"]);
    // La meta sigue al 80 % de la pista también en el diseño angosto, donde se marca en la zona de cada barra y no cruza el texto del estado.
    const pista = unico(container, 'svg [data-fila="pi-4-1"] [data-pista]');
    const marcas = Array.from(container.querySelectorAll("svg line[data-marca-meta]"));
    expect(marcas).toHaveLength(3);
    for (const marca of marcas) expect(num(marca, "x1")).toBeCloseTo(num(pista, "x") + num(pista, "width") * 0.8, 1);
    // Ninguna marca atraviesa una línea de texto del estado.
    const textosDeEstado = Array.from(container.querySelectorAll("svg [data-estado-texto]"));
    for (const t of textosDeEstado) {
      const arriba = num(t, "y") - 12;
      for (const marca of marcas) expect(num(marca, "y2") <= arriba || num(marca, "y1") >= num(t, "y") + 4, "la marca cruza el texto del estado").toBe(true);
    }
  });

  it("Ninguna barra ni línea se anima y cada marca conserva su contorno con colores forzados", () => {
    simularAncho(1000);
    const { container } = render(barras(filasDePI));
    expect(container.innerHTML).not.toMatch(/transition|animate|duration|<animate/);
    for (const barra of Array.from(container.querySelectorAll("svg [data-barra]"))) {
      expect(barra.getAttribute("class")).toContain("forced-colors:stroke-[CanvasText]");
    }
  });
});

describe("Lista de barras con filas hijas (Nested bar list) · la madre gruesa y sus hijas con sangría y barra fina", () => {
  const grupos = [
    {
      madre: { clave: "prof-uno", etiqueta: "Profesor Inventado Uno", decimas: 700, cifra: "70,0 %", estado: "bajo-meta" as const },
      hijas: [
        { clave: "sec-301", etiqueta: "Sección 301", decimas: 650, cifra: "65,0 %", estado: "bajo-meta" as const },
        { clave: "sec-302", etiqueta: "Sección 302", decimas: 750, cifra: "75,0 %", estado: "bajo-meta" as const },
      ],
    },
    { madre: { clave: "prof-dos", etiqueta: "Profesor Inventado Dos, sección 304", decimas: 900, cifra: "90,0 %", estado: "en-meta" as const }, hijas: [] },
  ];
  const lista = () => (
    <Marco>{(id) => <ListaDeBarrasAnidada idTitulo={id} nombre="Alumnos con nivel 3 o 4 por profesor y sección" columna="Profesor o sección" grupos={grupos} meta={META} />}</Marco>
  );

  it("Pone cada madre seguida de sus hijas, con la barra fina y la etiqueta con sangría, sobre la misma pista", () => {
    simularAncho(1000);
    const { container } = render(lista());
    const claves = Array.from(container.querySelectorAll("svg [data-fila]")).map((f) => f.getAttribute("data-fila"));
    expect(claves).toEqual(["prof-uno", "sec-301", "sec-302", "prof-dos"]);
    const alto = (clave: string) => num(unico(container, `svg [data-fila="${clave}"] [data-barra]`), "height");
    expect(alto("prof-uno")).toBe(16);
    expect(alto("sec-301")).toBe(8);
    expect(alto("sec-302")).toBe(8);
    expect(alto("prof-dos")).toBe(16);
    const izq = (clave: string) => parseFloat((unico(container, `[data-etiqueta-fila="${clave}"]`) as HTMLElement).style.left);
    expect(izq("prof-uno")).toBe(0);
    expect(izq("sec-301")).toBe(16);
    expect(izq("prof-dos")).toBe(0);
    const x = (clave: string) => num(unico(container, `svg [data-fila="${clave}"] [data-pista]`), "x");
    expect(x("sec-301")).toBe(x("prof-uno"));
    // Un profesor con una sola sección es una sola fila: no trae hijas.
    expect(container.querySelectorAll('svg [data-fila="prof-dos"]')).toHaveLength(1);
    expect(num(unico(container, 'svg [data-fila="sec-302"] [data-barra]'), "width")).toBeCloseTo(
      num(unico(container, 'svg [data-fila="prof-uno"] [data-pista]'), "width") * 0.75,
      1,
    );
  });

  it("La tabla oculta lista madre e hijas en su orden con su estado", () => {
    simularAncho(1000);
    const { container } = render(lista());
    const filas = Array.from(container.querySelectorAll(".sr-only tbody tr")).map((tr) => textos(tr, "th, td"));
    expect(filas).toEqual([
      ["Profesor Inventado Uno", "70,0 %", "Debajo de la meta"],
      ["Sección 301", "65,0 %", "Debajo de la meta"],
      ["Sección 302", "75,0 %", "Debajo de la meta"],
      ["Profesor Inventado Dos, sección 304", "90,0 %", "En la meta"],
    ]);
  });
});

// --- Línea con rótulos de dato ---

const marcasDeY: MarcaDeEje[] = [
  { decimas: 500, texto: "50 %" },
  { decimas: 750, texto: "75 %" },
  { decimas: 1000, texto: "100 %" },
];
const puntos: PuntoDeLinea[] = [
  { periodo: "2024-1", decimas: 763, cifra: "76,3 %", estado: "bajo-meta" },
  { periodo: "2025-1", decimas: 780, cifra: "78,0 %", estado: "bajo-meta" },
  { periodo: "2026-1", decimas: 850, cifra: "85,0 %", estado: "en-meta" },
];

function linea(p: readonly PuntoDeLinea[]) {
  return <Marco titulo="Su resultado subió">{(id) => <LineaConRotulos idTitulo={id} nombre="Alumnos con nivel 3 o 4 por periodo" puntos={p} meta={META} marcasDeY={marcasDeY} />}</Marco>;
}

describe("Línea con rótulos (Line chart with data labels) · marcadores, cifra sobre cada punto y la meta discontinua", () => {
  it("Cada punto cae en la escala del eje y la meta discontinua de 2 px cae en su 80 %", () => {
    simularAncho(700);
    const { container } = render(linea(puntos));
    const cincuenta = unico(container, "svg [data-marca-y='500']");
    const cien = unico(container, "svg [data-marca-y='1000']");
    const y50 = num(cincuenta, "y1");
    const y100 = num(cien, "y1");
    expect(y50).toBeGreaterThan(y100);
    // La altura de un valor sale de las dos marcas que el propio dibujo trae: 100 % arriba y 50 % abajo.
    const alturaDe = (decimas: number) => y100 + ((1000 - decimas) / (1000 - 500)) * (y50 - y100);
    const marcadores = Array.from(container.querySelectorAll("svg [data-punto]"));
    expect(marcadores.map((m) => m.getAttribute("data-periodo"))).toEqual(["2024-1", "2025-1", "2026-1"]);
    [763, 780, 850].forEach((d, i) => expect(num(marcadores[i], "cy")).toBeCloseTo(alturaDe(d), 1));
    const xs = marcadores.map((m) => num(m, "cx"));
    expect(xs[0]).toBeLessThan(xs[1]);
    expect(xs[1]).toBeLessThan(xs[2]);
    const marca = unico(container, "svg line[data-marca-meta]");
    expect(num(marca, "y1")).toBeCloseTo(alturaDe(800), 1);
    expect(num(marca, "y2")).toBe(num(marca, "y1"));
    expect(marca.getAttribute("stroke-width")).toBe("2");
    expect(marca.getAttribute("stroke-dasharray")).not.toBeNull();
    expect(marca.getAttribute("class")).toContain("stroke-tablero-tinta");
    expect(container.querySelector("svg")).toHaveTextContent("Meta 80 %");
    expect(textos(container, "svg [data-marca-y-texto]")).toEqual(["50 %", "75 %", "100 %"]);
  });

  it("La cifra va sobre cada punto: arriba si llega a la meta y abajo si no llega, para no cruzar la meta", () => {
    simularAncho(700);
    const { container } = render(linea(puntos));
    expect(textos(container, "svg [data-rotulo-dato]")).toEqual(["76,3 %", "78,0 %", "85,0 %"]);
    const marcadores = Array.from(container.querySelectorAll("svg [data-punto]"));
    const rotulos = Array.from(container.querySelectorAll("svg [data-rotulo-dato]"));
    expect(num(rotulos[0], "y")).toBeGreaterThan(num(marcadores[0], "cy"));
    expect(num(rotulos[1], "y")).toBeGreaterThan(num(marcadores[1], "cy"));
    expect(num(rotulos[2], "y")).toBeLessThan(num(marcadores[2], "cy"));
    rotulos.forEach((r, i) => expect(num(r, "x")).toBe(num(marcadores[i], "cx")));
  });

  it("El punto debajo de la meta se distingue por forma de relleno y contorno, no solo por color", () => {
    simularAncho(700);
    const { container } = render(linea(puntos));
    const [bajo, , en] = Array.from(container.querySelectorAll("svg [data-punto]"));
    expect(bajo.getAttribute("class")).toContain("fill-tablero-bajo-meta");
    expect(bajo.getAttribute("class")).toContain("stroke-tablero-tinta");
    expect(en.getAttribute("class")).toContain("fill-tablero-serie-1");
    expect(bajo.getAttribute("stroke-width")).not.toBe(en.getAttribute("stroke-width"));
  });

  it("Un periodo sin resultados no aparece en el eje ni en la tabla", () => {
    simularAncho(700);
    const conHueco: PuntoDeLinea[] = [puntos[0], { periodo: "2025-2", decimas: null, cifra: "", estado: null }, puntos[2]];
    const { container } = render(linea(conHueco));
    expect(textos(container, "svg [data-periodo-texto]")).toEqual(["2024-1", "2026-1"]);
    expect(container.querySelectorAll("svg [data-punto]")).toHaveLength(2);
    expect(textos(container, ".sr-only tbody th")).toEqual(["2024-1", "2026-1"]);
    expect(container).not.toHaveTextContent("2025-2");
  });

  it("La tabla oculta trae el periodo, la cifra y el estado de cada punto, las mismas cifras que el dibujo", () => {
    simularAncho(700);
    const { container } = render(linea(puntos));
    const tabla = unico(container, ".sr-only table");
    expect(textos(tabla, "thead th")).toEqual(["Periodo", "Con nivel 3 o 4", "Estado"]);
    const filas = Array.from(tabla.querySelectorAll("tbody tr")).map((tr) => textos(tr, "th, td"));
    expect(filas).toEqual([
      ["2024-1", "76,3 %", "Debajo de la meta"],
      ["2025-1", "78,0 %", "Debajo de la meta"],
      ["2026-1", "85,0 %", "En la meta"],
    ]);
    expect(filas.map((f) => f[1])).toEqual(textos(container, "svg [data-rotulo-dato]"));
    const svg = unico(container, "svg");
    expect(svg).toHaveAttribute("role", "img");
    expect(svg.getAttribute("aria-labelledby")).toBe(container.querySelector("figcaption")!.id);
  });

  it("A 375 px el dibujo mide 375 y cada periodo y cifra queda dentro", () => {
    simularAncho(375);
    const { container } = render(linea(puntos));
    expect(unico(container, "svg").getAttribute("width")).toBe("375");
    for (const m of Array.from(container.querySelectorAll("svg [data-punto]"))) {
      expect(num(m, "cx")).toBeGreaterThan(0);
      expect(num(m, "cx")).toBeLessThan(375);
    }
    expect(container.innerHTML).not.toMatch(/transition|animate|duration/);
  });
});

// --- Gráficos pequeños ---

const periodos = ["2024-1", "2025-1", "2026-1"];
const pequenos = (n: number): GraficoPequeno[] =>
  [
    {
      clave: "uno",
      nombre: "Profesor Inventado Uno",
      puntos: [
        { periodo: "2024-1", decimas: 700, cifra: "70,0 %", estado: "bajo-meta" as const },
        { periodo: "2025-1", decimas: 740, cifra: "74,0 %", estado: "bajo-meta" as const },
        { periodo: "2026-1", decimas: 760, cifra: "76,0 %", estado: "bajo-meta" as const },
      ],
    },
    {
      clave: "dos",
      nombre: "Profesor Inventado Dos",
      puntos: [
        { periodo: "2024-1", decimas: 820, cifra: "82,0 %", estado: "en-meta" as const },
        { periodo: "2025-1", decimas: 760, cifra: "76,0 %", estado: "bajo-meta" as const },
        { periodo: "2026-1", decimas: 850, cifra: "85,0 %", estado: "en-meta" as const },
      ],
    },
  ].slice(0, n);

/** Los elementos con un solo periodo, que van en filas compactas debajo de la grilla y no en una caja de ella. */
const DE_UN_PERIODO: FilaCompacta[] = [
  { clave: "tres", texto: "Profesor Inventado Tres solo tiene datos en 2026-1, con 78,0 %.", estado: "bajo-meta" },
  { clave: "cuatro", texto: "Profesor Inventado Cuatro solo tiene datos en 2026-1, con 82,0 %.", estado: "en-meta" },
  { clave: "cinco", texto: "Profesor Inventado Cinco · Sin datos", estado: null },
];

function multiples(graficos: readonly GraficoPequeno[], compactas: readonly FilaCompacta[] = []) {
  return (
    <Marco titulo="Cuatro de cinco subieron">
      {() => <GraficosPequenos nombre="Alumnos con nivel 3 o 4 por periodo" periodos={periodos} graficos={graficos} compactas={compactas} meta={META} marcasDeY={marcasDeY} />}
    </Marco>
  );
}

describe("Gráficos pequeños (Small multiples) · uno por elemento, con la misma escala y la meta", () => {
  it("Trae un gráfico por elemento con su nombre como título, nombrado por él, y la meta en cada uno", () => {
    simularAncho(900);
    const { container } = render(multiples(pequenos(2)));
    const tarjetas = container.querySelectorAll("[data-grafico-pequeno]");
    expect(tarjetas).toHaveLength(2);
    for (const [i, nombre] of ["Profesor Inventado Uno", "Profesor Inventado Dos"].entries()) {
      const tarjeta = tarjetas[i] as HTMLElement;
      const titulo = within(tarjeta).getByRole("heading", { name: nombre });
      const svg = unico(tarjeta, "svg");
      expect(svg).toHaveAttribute("role", "img");
      expect(svg.getAttribute("aria-labelledby")).toBe(titulo.id);
      const marca = unico(tarjeta, "svg line[data-marca-meta]");
      expect(marca.getAttribute("stroke-width")).toBe("2");
      expect(textos(tarjeta, "svg [data-marca-y-texto]")).toEqual(["50 %", "75 %", "100 %"]);
    }
  });

  it("Los gráficos comparten la escala: el mismo valor cae a la misma altura y el mismo periodo, en la misma x", () => {
    simularAncho(900);
    const { container } = render(multiples(pequenos(2)));
    const [uno, dos] = Array.from(container.querySelectorAll("[data-grafico-pequeno]"));
    const punto = (tarjeta: Element, periodo: string) => unico(tarjeta, `svg [data-punto][data-periodo="${periodo}"]`);
    // 76,0 % es el último valor del uno y el segundo del dos.
    expect(num(punto(uno, "2026-1"), "cy")).toBeCloseTo(num(punto(dos, "2025-1"), "cy"), 6);
    // Un valor más alto cae más arriba.
    expect(num(punto(dos, "2026-1"), "cy")).toBeLessThan(num(punto(uno, "2026-1"), "cy"));
    for (const periodo of periodos) expect(num(punto(uno, periodo), "cx")).toBeCloseTo(num(punto(dos, periodo), "cx"), 6);
    expect(num(unico(uno, "svg line[data-marca-meta]"), "y1")).toBeCloseTo(num(unico(dos, "svg line[data-marca-meta]"), "y1"), 6);
  });

  it("Con un número par o impar de gráficos todos tienen el mismo ancho", () => {
    simularAncho(900);
    const impares = render(multiples([...pequenos(2), { ...pequenos(1)[0], clave: "tres", nombre: "Profesor Inventado Tres" }]));
    const tarjetas = Array.from(impares.container.querySelectorAll("[data-grafico-pequeno]"));
    // Ningún gráfico pequeño ocupa todo el ancho: el último de un número impar mide una columna, como los demás, y todas las filas miden lo mismo.
    expect(tarjetas.map((t) => t.className.includes("col-span-full"))).toEqual([false, false, false]);
    expect(impares.container.querySelector("[data-graficos-pequenos]")?.className).toContain("auto-rows-fr");
    cleanup();
    const pares = render(multiples(pequenos(2)));
    expect(Array.from(pares.container.querySelectorAll("[data-grafico-pequeno]")).map((t) => t.className.includes("col-span-full"))).toEqual([false, false]);
    expect(pares.container.querySelector("[data-graficos-pequenos]")?.className).toContain("grid-cols-1");
    expect(pares.container.querySelector("[data-graficos-pequenos]")?.className).toContain("@min-[900px]:grid-cols-2");
  });

  it("Los elementos con un solo periodo van debajo de la grilla, en filas compactas de una línea, y no en una caja de la grilla", () => {
    simularAncho(900);
    const { container } = render(multiples(pequenos(2), DE_UN_PERIODO));
    const grilla = unico(container, "[data-graficos-pequenos]");
    const filas = Array.from(container.querySelectorAll("[data-fila-compacta]"));
    expect(filas).toHaveLength(3);
    // El texto exacto de cada fila, en el orden recibido, y el estado con su texto solo si hay estado.
    expect(filas.map((f) => unico(f, "[data-texto-compacto]").textContent)).toEqual(DE_UN_PERIODO.map((d) => d.texto));
    expect(filas.map((f) => f.querySelector("[data-estado]")?.getAttribute("data-estado") ?? null)).toEqual(["bajo-meta", "en-meta", null]);
    expect(filas.map((f) => f.querySelector("[data-estado]")?.textContent ?? null)).toEqual(["Debajo de la meta", "En la meta", null]);
    // Van después de la grilla y fuera de ella, y la grilla conserva solo los dos gráficos.
    for (const f of filas) {
      expect(grilla.contains(f)).toBe(false);
      expect(grilla.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(grilla.querySelectorAll("[data-grafico-pequeno]")).toHaveLength(2);
    // Lo que no debe pasar: una caja de la grilla con la frase, un dibujo en las filas o la frase vieja.
    for (const caja of Array.from(grilla.children)) expect(caja).not.toHaveTextContent(/solo tiene datos/i);
    for (const f of filas) expect(f.querySelector("svg:not([aria-hidden])")).toBeNull();
    expect(container).not.toHaveTextContent("Hace falta más de un periodo");
    expect(container.querySelectorAll("svg[role=img]")).toHaveLength(2);
  });

  it("Las filas compactas marcan su estado con el punto de la leyenda de P9 y su texto, no con el Status badge cuadrado de las barras", () => {
    simularAncho(900);
    const { container } = render(
      <>
        <LeyendaDelEstado enMeta="En la meta, 80 % o más" bajoMeta="Debajo de la meta" conPuntos />
        {multiples(pequenos(2), DE_UN_PERIODO)}
      </>,
    );
    const claseDeLeyenda = (estado: string) => unico(container, `[data-leyenda-del-estado] [data-punto-de-leyenda="${estado}"]`).className;
    const filas = Array.from(container.querySelectorAll("[data-fila-compacta]"));
    // La fila de 78,0 % va debajo de la meta, la de 82,0 % en la meta y la sin datos no lleva marcador.
    const marcadores = filas.map((f) => f.querySelector("[data-punto-de-estado]"));
    expect(marcadores.map((m) => m?.getAttribute("data-punto-de-estado") ?? null)).toEqual(["bajo-meta", "en-meta", null]);
    expect(marcadores[0]?.className).toBe(claseDeLeyenda("bajo-meta"));
    expect(marcadores[1]?.className).toBe(claseDeLeyenda("en-meta"));
    expect(marcadores[0]?.className).not.toBe(marcadores[1]?.className);
    for (const m of marcadores.filter((x) => x !== null)) expect(m?.getAttribute("aria-hidden")).toBe("true");
    // El texto del estado acompaña al punto, y la fila no usa el contorno ni el ícono del Status badge.
    expect(filas.map((f) => f.querySelector("[data-estado]")?.textContent ?? null)).toEqual(["Debajo de la meta", "En la meta", null]);
    for (const f of filas) {
      expect(f.querySelector("[data-estado] svg")).toBeNull();
      const estado = f.querySelector("[data-estado]");
      if (estado) expect(estado.className).not.toMatch(/border|bg-tablero-(en|bajo)-meta|px-2/);
    }
    // Un punto por fila con estado, y ninguna fila usa la marca de las barras.
    expect(container.querySelectorAll("[data-fila-compacta] [data-punto-de-estado]")).toHaveLength(2);
  });

  it("Cada fila compacta mide una línea de texto: sin título ni altura de gráfico", () => {
    simularAncho(900);
    const { container } = render(multiples(pequenos(2), DE_UN_PERIODO));
    for (const f of Array.from(container.querySelectorAll("[data-fila-compacta]"))) {
      expect(f.querySelector("h3")).toBeNull();
      expect(f.className).not.toMatch(/auto-rows-fr|min-h-|h-\[?\d{3}/);
    }
  });

  it("Sin ningún gráfico la pieza queda solo con las filas compactas, y sin filas compactas no dibuja ninguna", () => {
    simularAncho(900);
    const solo = render(multiples([], DE_UN_PERIODO));
    expect(solo.container.querySelector("[data-graficos-pequenos]")).toBeNull();
    expect(solo.container.querySelectorAll("[data-fila-compacta]")).toHaveLength(3);
    expect(solo.container.querySelectorAll("svg[role=img]")).toHaveLength(0);
    cleanup();
    const sin = render(multiples(pequenos(2)));
    expect(sin.container.querySelector("[data-fila-compacta]")).toBeNull();
    expect(sin.container.querySelectorAll("[data-grafico-pequeno]")).toHaveLength(2);
  });

  it("Cada gráfico trae su tabla oculta con las mismas cifras y el estado, y su nombre en el título de la tabla", () => {
    simularAncho(900);
    const { container } = render(multiples(pequenos(2)));
    const [uno, dos] = Array.from(container.querySelectorAll("[data-grafico-pequeno]"));
    const filas = (t: Element) => Array.from(t.querySelectorAll(".sr-only tbody tr")).map((tr) => textos(tr, "th, td"));
    expect(filas(uno)).toEqual([
      ["2024-1", "70,0 %", "Debajo de la meta"],
      ["2025-1", "74,0 %", "Debajo de la meta"],
      ["2026-1", "76,0 %", "Debajo de la meta"],
    ]);
    expect(filas(dos)[0]).toEqual(["2024-1", "82,0 %", "En la meta"]);
    expect(unico(dos, ".sr-only caption")).toHaveTextContent("Alumnos con nivel 3 o 4 por periodo, Profesor Inventado Dos");
    expect(textos(dos, "svg [data-rotulo-dato]")).toEqual(["82,0 %", "76,0 %", "85,0 %"]);
  });

  it("A 375 px los gráficos miden el ancho de su tarjeta y no desbordan, y nada se anima", () => {
    simularAncho(375);
    const { container } = render(multiples(pequenos(2)));
    for (const svg of Array.from(container.querySelectorAll("svg"))) expect(Number(svg.getAttribute("width"))).toBeLessThanOrEqual(375);
    expect(container.innerHTML).not.toMatch(/transition|animate|duration/);
  });
});
