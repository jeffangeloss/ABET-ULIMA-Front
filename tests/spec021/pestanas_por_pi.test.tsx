import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import type { IndicadoresCarga } from "../../src/servicios/tipos";
import { json } from "../ayudas";
import { constancia412 } from "../respuestas_meta";
import { borradorDe, mejoraVacia } from "../respuestas_mejora";
import { indicadores31, constancia31 } from "../../e2e/api_simulada";
import { montarP4, vaAntes } from "../spec015/comun";
import { descripcion61, mejoraSeis, seisPI, sinNotas } from "./datos";

// Escenarios @delegado_a_vitest de US-243 y US-244 en specs/021-p4-tabla-y-pestanas/aceptacion/pestanas_por_pi.feature del Back.
// Cada «it» lleva el título exacto del escenario, y cada esquema suma entre paréntesis el valor de su fila de Ejemplos.
const pis = seisPI.indicadores.map((i) => i.pi);
const lista = () => screen.getByRole("tablist", { name: "Indicadores de Desempeño (PI) del análisis" });
const pestaña = (pi: string) => within(lista()).getByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
const elegir = (pi: string) => fireEvent.click(pestaña(pi));
const panel = (pi: string) => screen.getByRole("tabpanel", { name: pi });
const bloque = (pi: string) => document.getElementById(pestaña(pi).getAttribute("aria-controls")!)!;
const campo = (pi: string, tipo: RegExp) => within(panel(pi)).getByRole("textbox", { name: tipo });
const causa = (pi: string) => campo(pi, /Causa/);
const accion = (pi: string) => campo(pi, /Acción|Buena práctica que conviene/);
const boton = () => screen.getByRole("button", { name: "Guardar declaración" });
const guardar = `PUT /api/cargas/${seisPI.carga_id}/mejora/borrador`;
const exito = json(200, { version: 1, actualizado_en: "2026-12-10T15:10:00-05:00" });

async function abrir(datos: IndicadoresCarga = seisPI, mejora = mejoraSeis, respuesta = exito) {
  const vista = montarP4(constancia412, datos, { mejora, rutas: { [guardar]: respuesta } });
  await screen.findByRole("region", { name: "Análisis por indicador" });
  return vista;
}

function marcar(pi: string, tipo: "causa" | "acción") {
  const grupo = within(panel(pi)).getByRole("group", { name: `Categorías de la ${tipo} de ${pi}` });
  fireEvent.click(within(grupo).getByRole("checkbox", { name: "Contenido" }));
}

function completar(pi: string) {
  fireEvent.change(causa(pi), { target: { value: "Causa del grupo." } });
  fireEvent.change(accion(pi), { target: { value: "Acción para el grupo." } });
  marcar(pi, "causa");
  marcar(pi, "acción");
}

it("Con seis PI el análisis abre en la pestaña del primero", async () => {
  await abrir();
  const tabs = within(lista()).getAllByRole("tab");
  expect(tabs).toEqual(pis.map(pestaña));
  expect(pestaña("4.1")).toHaveAttribute("aria-selected", "true");
  expect(screen.getAllByRole("tabpanel")).toEqual([panel("4.1")]);
  expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(6);
  for (const pi of pis) {
    expect(bloque(pi)).toHaveAttribute("aria-labelledby");
    expect(document.getElementById(bloque(pi).getAttribute("aria-labelledby")!)).toHaveTextContent(pi);
    expect(bloque(pi).hidden).toBe(pi !== "4.1");
  }
});

it("Elegir otra pestaña muestra su panel y conserva lo escrito en la anterior", async () => {
  await abrir();
  const anterior = panel("4.1");
  fireEvent.change(causa("4.1"), { target: { value: "Texto de prueba de 4.1" } });
  marcar("4.1", "causa");
  const detalle = anterior.querySelector("details")!;
  detalle.open = true;
  elegir("4.3");
  expect(panel("4.3")).toBeVisible();
  expect(anterior).toHaveAttribute("hidden");
  elegir("4.1");
  expect(panel("4.1")).toBe(anterior);
  expect(causa("4.1")).toHaveValue("Texto de prueba de 4.1");
  expect(within(anterior).getAllByRole("checkbox", { name: "Contenido" })[0]).toBeChecked();
  expect(anterior.querySelector("details")).toBe(detalle);
  expect(detalle).toHaveAttribute("open");
});

it("Con un solo PI el análisis no muestra pestañas", async () => {
  const datos = { ...indicadores31, indicadores: [{ ...indicadores31.indicadores[0], descripcion_pi: descripcion61 }] };
  montarP4(constancia31, datos);
  const region = within(await screen.findByRole("region", { name: "Análisis por indicador" }));
  expect(region.queryByRole("tablist")).not.toBeInTheDocument();
  expect(region.getByRole("heading", { name: "6.1 · Oportunidad de mejora" })).toBeVisible();
  expect(region.getByText(descripcion61)).toBeVisible();
  expect(region.getByText("Nivel 1")).toBeVisible();
  expect(region.getByRole("textbox", { name: "Causa probable" })).toBeVisible();
});

it("Las flechas, Inicio y Fin recorren las pestañas y solo la elegida entra en el orden del tabulador", async () => {
  const usuario = userEvent.setup();
  await abrir();
  await usuario.click(pestaña("4.1"));
  for (const [tecla, pi] of [["ArrowRight", "4.2"], ["End", "5.3"], ["Home", "4.1"], ["ArrowLeft", "5.3"]]) {
    await usuario.keyboard(`{${tecla}}`);
    expect(pestaña(pi)).toHaveFocus();
    expect(pestaña(pi)).toHaveAttribute("aria-selected", "true");
    expect(pis.map((p) => pestaña(p).tabIndex)).toEqual(pis.map((p) => p === pi ? 0 : -1));
  }
});

it("El panel de un PI sin registro recibe el foco con el tabulador", async () => {
  const usuario = userEvent.setup();
  await abrir(sinNotas(seisPI, "4.3"));
  await usuario.click(pestaña("4.3"));
  await usuario.tab();
  expect(panel("4.3")).toHaveFocus();
  expect(within(panel("4.3")).queryByRole("textbox")).not.toBeInTheDocument();
});

it("Elegir otra pestaña guarda lo escrito sin esperar la pausa", async () => {
  const { llamadas } = await abrir();
  const campo = causa("4.1");
  campo.focus();
  fireEvent.change(campo, { target: { value: "Causa de 4.1" } });
  expect(campo).toHaveFocus();
  elegir("4.2");
  expect(pestaña("4.2")).toHaveFocus();
  const puts = llamadas.filter((l) => l.clave === guardar);
  expect(puts).toHaveLength(1);
  expect(JSON.parse(String(puts[0].init?.body)).indicadores[0]).toMatchObject({ pi: "4.1", causa: "Causa de 4.1" });
  await screen.findByText(/^Borrador guardado/);
});

it("Sin cambios pendientes, elegir otra pestaña no envía nada", async () => {
  const { llamadas } = await abrir(seisPI, { ...mejoraSeis, borrador: borradorDe(seisPI, {}) });
  for (const pi of ["4.2", "4.3", "4.1"]) elegir(pi);
  expect(panel("4.1")).toBeVisible();
  expect(llamadas.filter((l) => l.clave === guardar)).toHaveLength(0);
});

it("Los avisos, lo que falta y «Guardar declaración» se ven con cualquier pestaña", async () => {
  const borrador = borradorDe(seisPI, { "4.1": { causa: "Causa guardada de 4.1.", accion: "" } });
  await abrir(seisPI, mejoraSeis, json(409, { detail: "El borrador cambió.", borrador }));
  elegir("5.2");
  fireEvent.change(causa("5.2"), { target: { value: "Edición local" } });
  fireEvent.blur(causa("5.2"));
  const aviso = await screen.findByText("El borrador cambió.");
  const usar = screen.getByRole("button", { name: "Usar el texto guardado" });
  expect(vaAntes(aviso, lista())).toBe(true);
  expect(vaAntes(usar, lista())).toBe(true);
  fireEvent.click(usar);
  expect(bloque("4.1").querySelector("textarea")).toHaveValue("Causa guardada de 4.1.");
  for (const pi of pis) {
    elegir(pi);
    const falta = screen.getByText(/^Falta clasificar/);
    expect(falta).toBeVisible();
    expect(boton()).toBeVisible();
    expect(vaAntes(panel(pi), falta)).toBe(true);
    expect(vaAntes(falta, boton())).toBe(true);
  }
});

it("Un campo sobre el tope no corre las pestañas al elegir otra", async () => {
  const usuario = userEvent.setup();
  const { llamadas } = await abrir();
  await usuario.click(causa("4.1"));
  fireEvent.change(causa("4.1"), { target: { value: "x".repeat(mejoraSeis.tope_por_campo + 1) } });
  await usuario.click(pestaña("4.2"));
  expect(panel("4.2")).toBeVisible();
  expect(pestaña("4.1")).toHaveAccessibleName("4.1 Muy largo");
  expect(vaAntes(lista(), screen.getByText(/^Cada campo admite/))).toBe(true);
  expect(llamadas.filter((l) => l.clave === guardar)).toHaveLength(0);
});

it.each([
  { caso: "ambos textos y categorías", causa: "Causa", accion: "Acción", clasificada: true, estado: "Completo" },
  { caso: "acción vacía", causa: "Causa", accion: "", clasificada: true, estado: "Pendiente" },
  { caso: "causa sin categoría", causa: "Causa", accion: "Acción", clasificada: false, estado: "Pendiente" },
  { caso: "causa sobre el tope", causa: "x".repeat(mejoraSeis.tope_por_campo + 1), accion: "", clasificada: false, estado: "Muy largo" },
  { caso: "sin calificaciones", causa: "", accion: "", clasificada: false, estado: "Sin dato" },
])("Cada pestaña dice el estado de su PI ($caso)", async ({ causa: texto, accion: medida, clasificada, estado }) => {
  await abrir(estado === "Sin dato" ? sinNotas(seisPI, "4.2") : seisPI);
  elegir("4.2");
  if (estado !== "Sin dato") {
    fireEvent.change(causa("4.2"), { target: { value: texto } });
    fireEvent.change(accion("4.2"), { target: { value: medida } });
    if (clasificada) marcar("4.2", "causa");
    marcar("4.2", "acción");
  }
  expect(pestaña("4.2")).toHaveAccessibleName(`4.2 ${estado}`);
});

it("Sin catálogo de categorías basta el texto dentro del tope", async () => {
  await abrir(seisPI, { ...mejoraSeis, ...mejoraVacia, categorias: undefined });
  fireEvent.change(causa("4.1"), { target: { value: "Causa" } });
  fireEvent.change(accion("4.1"), { target: { value: "Acción" } });
  expect(pestaña("4.1")).toHaveAccessibleName("4.1 Completo");
  expect(within(panel("4.1")).queryByRole("checkbox")).not.toBeInTheDocument();
});

it("Las pestañas dicen «Completo» si y solo si «Guardar declaración» está habilitado", async () => {
  await abrir();
  for (const pi of pis) {
    elegir(pi);
    completar(pi);
  }
  expect(within(lista()).getAllByRole("tab", { name: /Completo$/ })).toHaveLength(6);
  expect(boton()).toBeEnabled();
  elegir("5.1");
  fireEvent.change(accion("5.1"), { target: { value: "" } });
  expect(pestaña("5.1")).toHaveAccessibleName("5.1 Pendiente");
  expect(boton()).toBeDisabled();
  fireEvent.change(accion("5.1"), { target: { value: "x".repeat(mejoraSeis.tope_por_campo + 1) } });
  expect(pestaña("5.1")).toHaveAccessibleName("5.1 Muy largo");
  expect(boton()).toBeDisabled();
});

it("El estado se lee en el nombre de la pestaña y no solo en un color", async () => {
  await abrir();
  for (const pi of pis) expect(pestaña(pi)).toHaveAccessibleName(`${pi} Pendiente`);
  expect(pestaña("4.1")).toHaveClass("underline");
  expect(pestaña("4.2")).not.toHaveClass("underline");
});
