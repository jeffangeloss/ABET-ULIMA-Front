// Pedido de Jefferson del 2026-12-11, con una captura de P4: «no quisiera que el profesor cuando escriba no sepa o no note que aún le
// falta». Cada pestaña lleva su estado en una insignia con el color de su marca de P2, y la región junto a «Guardar declaración» dice
// el texto que falta escribir, como P12. Solo datos inventados.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { Pestanas } from "../../../src/componentes/analisis/Pestanas";
import type { IndicadoresCarga, Mejora } from "../../../src/servicios/tipos";
import { json } from "../../ayudas";
import { constancia412 } from "../../respuestas_meta";
import { mejoraVacia } from "../../respuestas_mejora";
import { montarP4 } from "../../spec015/comun";
import { mejoraSeis, seisPI, sinNotas } from "../../spec021/datos";

const lista = () => screen.getByRole("tablist", { name: "Indicadores de Desempeño (PI) del análisis" });
const pestaña = (pi: string) => within(lista()).getByRole("tab", { name: new RegExp(`^${pi.replace(".", "\\.")} `) });
const insignia = (pi: string) => pestaña(pi).querySelector<HTMLElement>("[data-estado]")!;
const panel = (pi: string) => screen.getByRole("tabpanel", { name: pi });
const campo = (pi: string, tipo: RegExp) => within(panel(pi)).getByRole("textbox", { name: tipo });
const boton = () => screen.getByRole("button", { name: "Guardar declaración" });
const loQueFalta = () => document.getElementById(boton().getAttribute("aria-describedby") ?? "") ?? null;
const guardar = `PUT /api/cargas/${seisPI.carga_id}/mejora/borrador`;

async function abrir(datos: IndicadoresCarga = seisPI, mejora: Mejora = mejoraSeis) {
  montarP4(constancia412, datos, { mejora, rutas: { [guardar]: json(200, { version: 1, actualizado_en: "2026-12-11T16:30:00-05:00" }) } });
  await screen.findByRole("region", { name: "Análisis por indicador" });
}

function escribir(pi: string, causa: string, accion: string) {
  fireEvent.click(pestaña(pi));
  fireEvent.change(campo(pi, /Causa/), { target: { value: causa } });
  fireEvent.change(campo(pi, /Acción|Buena práctica que conviene/), { target: { value: accion } });
}

const sinCatalogo = { ...mejoraSeis, ...mejoraVacia, categorias: undefined };

it.each([
  { estado: "Pendiente", fondo: "bg-ahora-fondo", texto: "text-ahora-texto" },
  { estado: "Completo", fondo: "bg-hecho-fondo", texto: "text-hecho-texto" },
  { estado: "Muy largo", fondo: "bg-corregir-fondo", texto: "text-corregir-texto" },
  { estado: "Sin dato", fondo: "bg-pendiente-fondo", texto: "text-pendiente-texto" },
])("La insignia de «$estado» lleva los colores de su marca de P2 y la palabra escrita", ({ estado, fondo, texto }) => {
  render(<Pestanas base="p" pestanas={[{ pi: "4.1", estado }]} elegida="4.1" alElegir={() => {}} />);
  const marca = screen.getByRole("tab").querySelector<HTMLElement>("[data-estado]")!;
  expect(marca).toHaveTextContent(estado);
  expect(marca).toHaveClass(fondo, texto, "rounded-full", "w-18", "whitespace-nowrap");
  expect(screen.getByRole("tab")).toHaveAccessibleName(`4.1 ${estado}`);
});

it("Una pestaña pendiente y una completa no comparten el color, y en lectura no hay insignia", async () => {
  render(<Pestanas base="p" pestanas={[{ pi: "4.1", estado: "Pendiente" }, { pi: "4.2", estado: "Completo" }]} elegida="4.1" alElegir={() => {}} />);
  const [pendiente, completo] = screen.getAllByRole("tab").map((t) => t.querySelector<HTMLElement>("[data-estado]")!);
  expect(pendiente).not.toHaveClass("bg-hecho-fondo");
  expect(completo).not.toHaveClass("bg-ahora-fondo");
  render(<Pestanas base="q" pestanas={[{ pi: "5.1" }, { pi: "5.2" }]} elegida="5.1" alElegir={() => {}} />);
  expect(screen.getByRole("tab", { name: "5.1" }).querySelector("[data-estado]")).toBeNull();
});

it("En P4 la insignia cambia de ámbar a verde al completar el PI y vuelve a ámbar al borrar la acción", async () => {
  await abrir(seisPI, sinCatalogo);
  expect(insignia("4.1")).toHaveClass("bg-ahora-fondo");
  escribir("4.1", "Causa inventada.", "Acción inventada.");
  expect(insignia("4.1")).toHaveClass("bg-hecho-fondo");
  expect(insignia("4.1")).not.toHaveClass("bg-ahora-fondo");
  fireEvent.change(campo("4.1", /Acción|Buena práctica que conviene/), { target: { value: "  " } });
  expect(insignia("4.1")).toHaveClass("bg-ahora-fondo");
});

// Cambio del 2026-12-17 (spec 025, T648/FR-295): «Guardar declaración» ya no queda sin descripción cuando no falta nada, porque apunta con aria-describedby a la línea «Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.».
it("Sin catálogo, P4 dice qué texto falta escribir y nada cuando todo está escrito", async () => {
  await abrir(seisPI, sinCatalogo);
  expect(boton()).toBeDisabled();
  expect(loQueFalta()).toHaveTextContent(/^Falta escribir la causa de 4\.1, la acción de 4\.1, la causa de 4\.2 y 9 campos más\.$/);
  for (const { pi } of seisPI.indicadores) escribir(pi, `Causa de ${pi}.`, pi === "5.3" ? "" : `Acción de ${pi}.`);
  expect(loQueFalta()).toHaveTextContent(/^Falta escribir la acción de 5\.3\.$/);
  escribir("5.3", "Causa de 5.3.", "Acción de 5.3.");
  expect(boton()).toBeEnabled();
  expect(boton()).toHaveAccessibleDescription("Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.");
  expect(document.querySelector('[id$="-falta"]')).toHaveTextContent(/^$/);
});

it("Con catálogo, «Falta escribir» va antes de «Falta clasificar» y un PI sin calificaciones no entra en la lista", async () => {
  await abrir(sinNotas(seisPI, "4.2"));
  const texto = loQueFalta()!.textContent!;
  expect(texto).toMatch(/^Falta escribir la causa de 4\.1, la acción de 4\.1, la causa de 4\.3 y 7 campos más\. Falta clasificar /);
  expect(texto).not.toMatch(/de 4\.2\b/);
});
