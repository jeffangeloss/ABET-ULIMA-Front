import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { json, simularApi } from "../ayudas";
import { constanciaLimpia, usuarioProfesor } from "../respuestas";
import { declaracionDe, indicadores410, mejoraVacia, textos410 } from "../respuestas_mejora";
import { constancia412, indicadores410Ambar, indicadores412Meta, resultados412Meta } from "../respuestas_meta";
import { indicadores31, constancia31 } from "../../e2e/api_simulada";
import { comoVa, montarP4, vaAntes } from "../spec015/comun";
import { conDescripciones, seisPI, sinNotas } from "./datos";

// Escenarios @delegado_a_vitest de US-240, US-242 y US-247 en descripcion_del_pi.feature, tabla_sola.feature y
// cifras_junto_a_la_escritura.feature del Back. Cada «it» lleva el título exacto y cada esquema suma su ejemplo.
const descripcion51 = "Contribuye al cumplimiento de tareas y metas del equipo";
const descripcion53 = "Favorece un entorno colaborativo e inclusivo y ejerce liderazgo compartido cuando corresponde";
const leyenda = "Verde: el logro llega a la meta de 80 %. Rojo: todavía no llega.";
const frase = "Le faltaron 3 alumnos para llegar a la meta.";
const sinEvidencia = "2 alumnos sin evidencia en este PI no han sido considerados en este porcentaje.";
const rubros = ["Nivel 1", "Nivel 2", "Nivel 3", "Nivel 4", "Alumnos que obtuvieron el nivel esperado o más, de los calificados", "Estado"];
const analisis = () => screen.findByRole("region", { name: "Análisis por indicador" });
const tabla = () => screen.getByRole("table", { name: "Niveles y semáforo por PI" });
const bloque = (region: HTMLElement, pi: string) => region.querySelector<HTMLElement>(`[data-pi="${pi}"]`)!;
const elegir = (pi: string) => fireEvent.click(screen.getByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) }));

const lectura = {
  ...mejoraVacia, puede_editar: false, declaracion: declaracionDe(indicadores410, textos410),
};

function resultadosP6() {
  simularApi({ "GET /api/resultados": json(200, resultados412Meta) });
  return render(<MisLogros usuario={usuarioProfesor} alVolver={vi.fn()} />);
}

async function filasP6() {
  const so = await screen.findByRole("region", { name: "SO 5" });
  return within(so).getAllByRole("listitem").filter((li) => li.textContent?.includes("Sección 412 de 450002"));
}

function compararCifras(pi: string, panel: HTMLElement, hallazgo: string) {
  const fila = within(tabla()).getByRole("row", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
  const valores = within(fila).getAllByRole("cell").map((celda) => celda.textContent);
  const lista = Array.from(panel.querySelectorAll("dl")).find((dl) => dl.querySelector("dt")?.textContent === "Nivel 1")!;
  expect(lista).toBeDefined();
  expect(vaAntes(within(panel).getByText(hallazgo), lista)).toBe(true);
  expect(Array.from(lista.querySelectorAll("dt"), (dt) => dt.textContent)).toEqual(rubros);
  expect(Array.from(lista.querySelectorAll("dd"), (dd) => dd.textContent)).toEqual([...valores.slice(0, 5), valores.at(-1)]);
  return lista;
}

it("Bajo el título de cada PI se lee qué mide, antes del hallazgo", async () => {
  const datos = conDescripciones(indicadores410);
  montarP4(constanciaLimpia, datos);
  const region = await analisis();
  const panel = within(bloque(region, "5.1"));
  const titulo = panel.getByRole("heading", { name: "5.1 · Oportunidad de mejora" });
  const rotulo = panel.getByText("Qué mide el PI 5.1", { selector: "p" });
  const descripcion = panel.getByText(descripcion51, { selector: "p" });
  const envoltorio = titulo.parentElement?.nextElementSibling as HTMLElement;
  expect(Array.from(envoltorio.children)).toEqual([rotulo, descripcion]);
  expect(envoltorio).toHaveClass("my-2");
  expect(envoltorio.nextElementSibling).toBe(panel.getByText(datos.indicadores[0].hallazgo));
  expect(descripcion).toHaveClass("text-base");
  expect(descripcion).not.toHaveClass("text-sm");
  expect(panel.getByText(datos.indicadores[0].hallazgo)).toHaveClass("text-sm");
  expect(rotulo).toHaveClass("text-tinta-suave");
  expect(panel.getAllByRole("heading")).toHaveLength(1);
});

it("Un PI sin dato también dice qué mide", async () => {
  montarP4(constanciaLimpia, conDescripciones(sinNotas(indicadores410, "5.3")));
  await analisis();
  elegir("5.3");
  const panel = within(screen.getByRole("tabpanel", { name: "5.3" }));
  expect(panel.getByText("Qué mide el PI 5.3")).toBeVisible();
  expect(panel.getByText(descripcion53)).toBeVisible();
});

it("La coordinación lee qué mide cada PI en lo declarado", async () => {
  const datos = conDescripciones(indicadores410);
  montarP4(constanciaLimpia, datos, { rol: "COORDINADOR", mejora: lectura });
  const panel = within(bloque(await analisis(), "5.1"));
  const titulo = panel.getByRole("heading", { name: "5.1 · Oportunidad de mejora" });
  const rotulo = panel.getByText("Qué mide el PI 5.1", { selector: "p" });
  const descripcion = panel.getByText(descripcion51, { selector: "p" });
  const hallazgo = panel.getByText(datos.indicadores[0].hallazgo);
  expect(vaAntes(titulo, rotulo)).toBe(true);
  expect(vaAntes(rotulo, descripcion)).toBe(true);
  expect(vaAntes(descripcion, hallazgo)).toBe(true);
  expect(descripcion.nextElementSibling).toBeNull();
  expect(rotulo.nextElementSibling).toBe(descripcion);
});

it.each([
  { caso: "sin la clave descripcion_pi", campos: {} },
  { caso: "con descripcion_pi nulo", campos: { descripcion_pi: null } },
  { caso: "con descripcion_pi vacío", campos: { descripcion_pi: "" } },
])("Con un Back anterior sin la descripción, el panel queda como hoy ($caso)", async ({ campos }) => {
  const datos = { ...indicadores410, indicadores: indicadores410.indicadores.map((i) => ({ ...i, ...campos })) };
  montarP4(constanciaLimpia, datos);
  const region = await analisis();
  const panel = within(bloque(region, "5.1"));
  expect(panel.getByRole("heading", { name: "5.1 · Oportunidad de mejora" }).parentElement?.nextElementSibling)
    .toBe(panel.getByText(datos.indicadores[0].hallazgo));
  expect(region).not.toHaveTextContent(/undefined|null/);
  expect(region).not.toHaveTextContent("Qué mide el PI");
});

it("«Cómo va su sección» muestra la barra del logro de cada PI y la tabla con sus leyendas", async () => {
  montarP4(constancia412, seisPI);
  const region = await comoVa();
  expect(region.querySelector("[data-tarjeta-pi], [data-rejilla], [data-cuadrito]")).toBeNull();
  const tarjetas = Array.from(region.querySelectorAll<HTMLElement>("[data-logro-pi]"));
  expect(tarjetas.map((t) => t.dataset.logroPi)).toEqual(seisPI.indicadores.map((i) => i.pi));
  for (const t of tarjetas) {
    expect(within(t).getByRole("img", { name: /^Logro / })).toBeInTheDocument();
    // La página es de una sola sección: la línea del PI no lleva «Sección N de CÓDIGO».
    expect(t.querySelector("p")?.textContent).not.toMatch(/Sección/);
  }
  const lista = within(region).getByRole("list", { name: "El logro de cada Indicador de Desempeño (PI) frente a la meta" });
  expect(within(region).getAllByRole("list")).toEqual([lista]);
  expect(vaAntes(lista, tabla())).toBe(true);
  const filas = within(tabla()).getAllByRole("rowheader");
  expect(filas.map((f) => f.textContent)).toEqual(seisPI.indicadores.map((i) => i.pi));
  expect(vaAntes(tabla(), within(region).getByText(leyenda))).toBe(true);
});

it.each([
  { caso: "borrador", conjunto_reglas_estado: "BORRADOR", provisional: true, texto: "Resultados provisionales. Las reglas de la carrera aún no están aprobadas." },
  { caso: "parámetro pendiente", conjunto_reglas_estado: "APROBADO", provisional: true, texto: "Resultados provisionales. Las reglas de la carrera están aprobadas, pero no definen todos los parámetros que usan estos resultados." },
  { caso: "aprobadas", conjunto_reglas_estado: "APROBADO", provisional: false, texto: null },
])("Lo provisional se dice en la leyenda de la tabla y no en un recuadro aparte ($caso)", async ({ texto, ...reglas }) => {
  montarP4(constanciaLimpia, { ...indicadores410, ...reglas, parametros_pendientes: reglas.provisional ? ["CORTE_ROJO"] : [] });
  const region = within(await comoVa());
  const nota = region.queryByText(/^Resultados provisionales/);
  if (texto) {
    expect(nota).toHaveTextContent(texto);
    expect(vaAntes(tabla(), nota!)).toBe(true);
    expect(vaAntes(nota!, region.getByText(leyenda))).toBe(true);
    expect(nota).not.toHaveClass("border-aviso-borde");
  } else {
    expect(nota).not.toBeInTheDocument();
  }
});

it("El aviso de rechazos va antes de la tabla de niveles", async () => {
  montarP4(constancia31, { ...indicadores31, alumnos_rechazados_por_nota: 12 });
  const region = within(await comoVa());
  expect(vaAntes(region.getByText("Faltan 12 alumnos en este resultado, porque sus filas se rechazaron por el nivel. Están en «Rechazos»."), tabla())).toBe(true);
});

it("Mientras la ruta 13 responde, el esqueleto reserva tres tarjetas del logro y la tabla", async () => {
  montarP4(constancia412, () => new Promise(() => {}));
  const aviso = await screen.findByText("Cargando cómo va su sección");
  expect(aviso).toHaveClass("sr-only");
  const esqueleto = aviso.closest("[aria-busy]")!;
  expect(esqueleto).toHaveAttribute("aria-busy", "true");
  expect(esqueleto).toHaveAttribute("aria-live", "polite");
  expect(esqueleto).not.toHaveAttribute("role");
  const cajas = Array.from(esqueleto.querySelectorAll<HTMLElement>("[data-caja]"));
  expect(cajas.map((c) => c.dataset.caja)).toEqual(["logro", "logro", "logro", "tabla"]);
  // Las tres del logro llevan las clases de la tarjeta real y todas quedan ocultas al lector de pantalla.
  for (const c of cajas.slice(0, 3)) expect(c).toHaveClass("rounded-tarjeta", "border", "border-linea", "bg-superficie", "p-tarjeta");
  for (const c of cajas) expect(c.closest('[aria-hidden="true"]')).not.toBeNull();
  expect(screen.queryByRole("table", { name: "Niveles y semáforo por PI" })).not.toBeInTheDocument();
  expect(document.querySelector("[data-logro-pi]")).toBeNull();
});

it("La barra del logro de P4 no cambia Mis logros", async () => {
  resultadosP6();
  const filas = await filasP6();
  expect(filas.map((li) => li.querySelector("[data-frase-alumnos]")?.textContent ?? null)).toEqual([null, frase, null]);
  for (const li of filas) expect(li.querySelector("p")?.textContent).toMatch(/^\d\.\d · Sección 412 de 450002 · /);
});

it("Cada panel muestra las cifras de su PI con el mismo texto que su fila de la tabla", async () => {
  montarP4(constancia412, seisPI);
  await analisis();
  for (const i of seisPI.indicadores) {
    elegir(i.pi);
    compararCifras(i.pi, screen.getByRole("tabpanel", { name: i.pi }), i.hallazgo);
  }
});

it("El estado del panel sale del semáforo de la ruta 13", async () => {
  const datos = { ...seisPI, indicadores: [{ ...seisPI.indicadores[0], semaforo: "AMBAR" as const }, ...seisPI.indicadores.slice(1)] };
  montarP4(constancia412, datos);
  await analisis();
  const panel = screen.getByRole("tabpanel", { name: "4.1" });
  compararCifras("4.1", panel, datos.indicadores[0].hallazgo);
  expect(within(panel).getByText("Cerca de la meta")).toBeVisible();
  expect(within(panel).queryByText("En la meta")).not.toBeInTheDocument();
});

it("La sección a la que le faltaron alumnos lo dice en el panel del PI", async () => {
  const p6 = resultadosP6();
  const fraseP6 = within((await filasP6())[1]).getByText(frase).textContent;
  p6.unmount();
  montarP4(constancia412, conDescripciones(indicadores412Meta));
  const region = await analisis();
  elegir("5.2");
  const panel = screen.getByRole("tabpanel", { name: "5.2" });
  const cifras = compararCifras("5.2", panel, indicadores412Meta.indicadores[1].hallazgo);
  const parrafo = within(panel).getByText(frase);
  expect(vaAntes(cifras, parrafo)).toBe(true);
  expect(parrafo.textContent).toBe(fraseP6);
  for (const pi of ["5.1", "5.3"]) expect(bloque(region, pi)).not.toHaveTextContent(/Le faltó|Le faltaron/);
});

it("Los alumnos sin evidencia se avisan en el panel de su PI", async () => {
  montarP4(constanciaLimpia, conDescripciones(indicadores410Ambar));
  const region = await analisis();
  elegir("5.3");
  const panel = within(screen.getByRole("tabpanel", { name: "5.3" }));
  expect(panel.getAllByText(sinEvidencia)).toHaveLength(1);
  expect(region).not.toHaveTextContent(/no cuentan/);
  for (const pi of ["5.1", "5.2"]) expect(bloque(region, pi)).not.toHaveTextContent(sinEvidencia);
});

it("Un PI sin dato no inventa cifras en su panel", async () => {
  montarP4(constanciaLimpia, conDescripciones(sinNotas(indicadores410, "5.3")));
  await analisis();
  elegir("5.3");
  const panel = screen.getByRole("tabpanel", { name: "5.3" });
  expect(within(panel).getByText("Sin calificaciones (11 alumnos sin evidencia)")).toBeVisible();
  expect(within(tabla()).getByText("Sin calificaciones (11 alumnos sin evidencia)")).toBeInTheDocument();
  expect(panel).not.toHaveTextContent(/0,0 %|0 de 0|Le faltó|Le faltaron/);
});

it.each([
  { caso: "borrador", conjunto_reglas_estado: "BORRADOR", provisional: true, texto: "Resultados provisionales. Las reglas de la carrera aún no están aprobadas." },
  { caso: "parámetro pendiente", conjunto_reglas_estado: "APROBADO", provisional: true, texto: "Resultados provisionales. Las reglas de la carrera están aprobadas, pero no definen todos los parámetros que usan estos resultados." },
  { caso: "aprobadas", conjunto_reglas_estado: "APROBADO", provisional: false, texto: null },
])("El bloque de cifras dice si los resultados son provisionales y por qué ($caso)", async ({ texto, ...reglas }) => {
  const datos = conDescripciones({ ...indicadores410, ...reglas, parametros_pendientes: reglas.provisional ? ["CORTE_ROJO"] : [] });
  const comprobar = (panel: HTMLElement) => {
    const cifras = compararCifras("5.1", panel, indicadores410.indicadores[0].hallazgo);
    if (texto) {
      expect(cifras.previousElementSibling?.textContent).toBe(texto);
    } else {
      expect(within(panel).queryByText(/^Resultados provisionales/)).not.toBeInTheDocument();
      expect(panel).not.toHaveTextContent("Resultados provisionales");
    }
  };
  const edicion = montarP4(constanciaLimpia, datos);
  await analisis();
  comprobar(screen.getByRole("tabpanel", { name: "5.1" }));
  edicion.unmount();
  montarP4(constanciaLimpia, datos, { rol: "COORDINADOR", mejora: lectura });
  comprobar(bloque(await analisis(), "5.1"));
});

it("La coordinación lee lo declarado junto a las cifras del PI", async () => {
  montarP4(constanciaLimpia, conDescripciones(indicadores410), { rol: "COORDINADOR", mejora: lectura });
  const region = await analisis();
  const panel = bloque(region, "5.1");
  const cifras = compararCifras("5.1", panel, indicadores410.indicadores[0].hallazgo);
  expect(vaAntes(cifras, within(panel).getByText(textos410["5.1"].causa))).toBe(true);
  expect(within(panel).getByText(textos410["5.1"].accion)).toBeVisible();
  expect(within(panel).queryByRole("textbox")).not.toBeInTheDocument();
  expect(within(panel).queryByRole("checkbox")).not.toBeInTheDocument();
  expect(within(region).queryByRole("tablist")).not.toBeInTheDocument();
});
