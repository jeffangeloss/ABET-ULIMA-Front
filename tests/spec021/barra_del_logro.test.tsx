import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ComoVaSuSeccion } from "../../src/componentes/ComoVaSuSeccion";
import { TarjetaDelLogro } from "../../src/componentes/LogroDelPi";
import { MisLogros } from "../../src/pantallas/MisLogros";
import type { IndicadorDeCarga } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { usuarioProfesor } from "../respuestas";
import { indicadores410Ambar, indicadores412Meta, resultados412Meta } from "../respuestas_meta";

// Spec 021, J-181 (enmienda del 2026-12-11 de J-161). P4 vuelve a dibujar la tarjeta del logro de cada PI, la misma de P6
// «Ver los logros por SO», sin la sección en su línea, porque toda la página es de una sola. Solo datos inventados.
const [pi51, pi52] = indicadores412Meta.indicadores;
const FORZADOS = "forced-colors:forced-color-adjust-none";

const montarTarjeta = (i: IndicadorDeCarga, seccion?: string) =>
  render(<ul><TarjetaDelLogro indicador={i} seccion={seccion} /></ul>);

it("Un PI debajo de la meta dibuja la frase de los alumnos que faltaron, la barra con su meta y una línea sin «Sección»", () => {
  render(<ComoVaSuSeccion datos={indicadores412Meta} />);
  const tarjeta = screen.getByRole("list", { name: /^El logro de cada Indicador/ }).querySelector<HTMLElement>('[data-logro-pi="5.2"]')!;
  expect(tarjeta.querySelector("p")?.textContent).toBe("5.2 · 54,5 % (6 de 11) · Debajo de la meta");
  expect(within(tarjeta).getByText("Le faltaron 3 alumnos para llegar a la meta.")).toBeInTheDocument();
  expect(within(tarjeta).getByText("Meta 80 %")).toBeInTheDocument();
  expect(within(tarjeta).getByRole("img", { name: "Logro 54,5 %, meta 80 %, debajo de la meta" })).toBeInTheDocument();
  expect(tarjeta.querySelector<HTMLElement>("[data-lleno]")!.style.width).toBe("54.5%");
  expect(tarjeta.querySelector<HTMLElement>("[data-meta]")!.style.left).toBe("80%");
  // Colores escritos a mano: ámbar oscuro (#b45309) debajo de la meta, tinta (#0f172a) en la línea de la meta y verde (#047857) en la meta.
  expect(tarjeta.querySelector<HTMLElement>("[data-lleno]")!.style.backgroundColor).toBe("rgb(180, 83, 9)");
  expect(tarjeta.querySelector<HTMLElement>("[data-meta]")!.style.backgroundColor).toBe("rgb(15, 23, 42)");
  const tarjeta51 = screen.getByRole("list", { name: /^El logro de cada Indicador/ }).querySelector<HTMLElement>('[data-logro-pi="5.1"]')!;
  expect(tarjeta51.querySelector<HTMLElement>("[data-lleno]")!.style.backgroundColor).toBe("rgb(4, 120, 87)");
  // Lo que no debe pasar: la sección en la línea, otra frase en un PI que sí llega, o un reparto sin su barra.
  expect(tarjeta).not.toHaveTextContent("Sección");
  expect(screen.getByRole("list", { name: /^El logro de cada Indicador/ }).querySelector('[data-logro-pi="5.1"]')).not.toHaveTextContent(/Le faltó|Le faltaron/);
  expect(tarjeta.querySelectorAll('[data-barra="niveles"]')).toHaveLength(1);
});

it.each([
  {
    caso: "sin calificaciones",
    indicador: { ...pi51, estudiantes_por_nivel: [0, 0, 0, 0], logrados: null, calificados: 0, sin_evidencia: 11, pct_sobre_calificados: null, pct_sobre_total: 0, en_meta: null } as IndicadorDeCarga,
    texto: "5.1 · Sin calificaciones (11 alumnos sin evidencia)",
  },
  {
    caso: "sin meta",
    indicador: { ...pi52, meta_pct: null, en_meta: null, alumnos_para_la_meta: null, faltan_para_la_meta: null, pasa_la_meta_por: null } as IndicadorDeCarga,
    texto: "5.2 · 54,5 % (6 de 11) · Sin meta definida",
  },
])("Un PI $caso escribe su texto y no dibuja ninguna barra de 0 %", ({ indicador, texto }) => {
  const { container } = montarTarjeta(indicador);
  expect(container.querySelector("p")?.textContent).toBe(texto);
  expect(container.querySelector('[data-barra="logro"], [data-lleno], [data-meta], [role="img"]')).toBeNull();
  expect(container).not.toHaveTextContent(/Meta \d|0,0 %|\b0 %/);
});

it("Un PI sin meta y con alumnos sin evidencia escribe el mismo porcentaje sobre el total en su tarjeta y en la tabla", () => {
  // Datos inventados. Sin meta el semáforo sale SIN_DATO aunque haya calificados, y la tarjeta ya escribe el porcentaje real.
  const sinMeta = {
    ...pi52, meta_pct: null, en_meta: null, semaforo: "SIN_DATO", calificados: 11, logrados: 6, sin_evidencia: 1, total: 12,
    pct_sobre_calificados: 54.5, pct_sobre_total: 50, alumnos_para_la_meta: null, faltan_para_la_meta: null, pasa_la_meta_por: null,
  } as IndicadorDeCarga;
  const sinNotas = {
    ...pi51, estudiantes_por_nivel: [0, 0, 0, 0], logrados: null, calificados: 0, sin_evidencia: 11, total: 11,
    pct_sobre_calificados: null, pct_sobre_total: 0, en_meta: null, semaforo: "SIN_DATO",
  } as IndicadorDeCarga;
  render(<ComoVaSuSeccion datos={{ ...indicadores412Meta, indicadores: [sinNotas, sinMeta] }} />);
  const celdas = (pi: string) =>
    within(within(screen.getByRole("table")).getByRole("row", { name: new RegExp(`^${pi.replace(".", "\\.")} `) }))
      .getAllByRole("cell").map((c) => c.textContent);
  const tarjeta = screen.getByRole("list", { name: /^El logro de cada Indicador/ }).querySelector<HTMLElement>('[data-logro-pi="5.2"]')!;
  expect(celdas("5.2")[5]).toBe("50,0 %");
  expect(tarjeta).toHaveTextContent("50,0 % del total (6 de 12)");
  // Sin calificaciones sigue con «Sin dato» en esa celda y ningún 0,0 % en su fila ni en su tarjeta.
  expect(celdas("5.1")[5]).toBe("Sin dato");
  expect(celdas("5.1").join(" ")).not.toMatch(/(^| )0(,0)? %/);
  expect(screen.getByRole("list", { name: /^El logro de cada Indicador/ }).querySelector('[data-logro-pi="5.1"]')).not.toHaveTextContent(/(^|\s)0(,0)? %/);
});

it("Las dos barras llevan forced-colors:forced-color-adjust-none para que el alto contraste no las borre", () => {
  const { container } = montarTarjeta(pi52);
  const logro = container.querySelector('[data-barra="logro"]')!;
  const niveles = container.querySelector('[data-barra="niveles"]')!;
  expect(logro).toHaveClass(FORZADOS);
  expect(niveles).toHaveClass(FORZADOS);
  // La mini barra de la columna Logro de la tabla no es una de ellas y no cambia.
  render(<ComoVaSuSeccion datos={indicadores412Meta} />);
  for (const mini of screen.getByRole("table").querySelectorAll("[data-barra]")) expect(mini).not.toHaveClass(FORZADOS);
});

it("P6 conserva «Sección N de CÓDIGO» en la primera línea de cada PI con los mismos datos", async () => {
  simularApi({ "GET /api/resultados": json(200, resultados412Meta) });
  render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
  const so = await screen.findByRole("region", { name: "SO 5" });
  const lineas = Array.from(so.querySelectorAll<HTMLElement>("[data-logro-pi]"), (li) => li.querySelector("p")!.textContent);
  expect(lineas.length).toBeGreaterThan(0);
  for (const linea of lineas) expect(linea).toMatch(/^\d\.\d · Sección \d+ de \d+ · /);
  expect(lineas).toContain("5.2 · Sección 412 de 450002 · 54,5 % (6 de 11) · Debajo de la meta");
});

it("Un PI en ámbar dice «Cerca de la meta» en su tarjeta, en su barra y en su fila, y P6 sigue diciendo «Debajo de la meta»", () => {
  // Spec 021, J-181, revisión del 2026-12-11. 5.3 tiene 7 de 9 calificados (77,8 %), 2 sin evidencia, meta 80 y corte 75: ámbar.
  const ambar = indicadores410Ambar.indicadores.find((i) => i.pi === "5.3")!;
  expect(ambar.total).toBe(11);
  const { unmount } = render(<ComoVaSuSeccion datos={indicadores410Ambar} />);
  const lista = screen.getByRole("list", { name: /^El logro de cada Indicador/ });
  const tarjeta = lista.querySelector<HTMLElement>('[data-logro-pi="5.3"]')!;
  expect(tarjeta.querySelector("p")?.textContent).toBe(
    "5.3 · 77,8 % de los calificados (7 de 9) y 63,6 % del total (7 de 11), con 2 alumnos sin evidencia · Cerca de la meta",
  );
  expect(within(tarjeta).getByRole("img", { name: "Logro 77,8 %, meta 80 %, cerca de la meta" })).toBeInTheDocument();
  const estadoDeLaFila = (pi: string) => {
    const celdas = within(within(screen.getByRole("table")).getByRole("row", { name: new RegExp(`^${pi.replace(".", "\\.")} `) })).getAllByRole("cell");
    return celdas[celdas.length - 1].textContent!;
  };
  expect(estadoDeLaFila("5.3")).toBe("Cerca de la meta");
  // Para cada PI, el estado al final de su primera línea es el texto de la celda Estado de su fila.
  for (const i of indicadores410Ambar.indicadores) {
    const linea = lista.querySelector<HTMLElement>(`[data-logro-pi="${i.pi}"]`)!.querySelector("p")!.textContent!;
    expect(linea.endsWith(` · ${estadoDeLaFila(i.pi)}`)).toBe(true);
  }
  // Lo que no debe pasar: «Debajo de la meta» en la tarjeta ámbar de P4.
  expect(tarjeta).not.toHaveTextContent("Debajo de la meta");
  unmount();
  // P6 no tiene semáforo y sigue con el texto que sale de en_meta.
  const { container } = montarTarjeta(ambar, "Sección 410 de 450002");
  expect(container.querySelector("p")?.textContent).toMatch(/ · Debajo de la meta$/);
  expect(within(container).getByRole("img", { name: "Logro 77,8 %, meta 80 %, debajo de la meta" })).toBeInTheDocument();
  expect(container).not.toHaveTextContent("Cerca de la meta");
});
