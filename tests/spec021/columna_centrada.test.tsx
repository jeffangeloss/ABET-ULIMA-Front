import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { App } from "../../src/App";
import { json, quitarCookieCompanera, simularApi } from "../ayudas";
import { abrirEnlace, CONSULTA_VIGENTE } from "../spec018/comun";
import { avanceVacio2026_2, usuarioDirector } from "../respuestas_r18";
import { tableroAmbiental } from "../respuestas_tablero";

// Spec 021, US-246 (J-162). Escenarios @delegado_a_vitest de columna_centrada.feature del Back. La columna de lectura de
// las pantallas de lista y de P11 va centrada en el marco, y los tableros siguen con todo el ancho.

const apiDeLaCoordinacion = {
  "GET /api/sesion": json(200, usuarioDirector),
  "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2"] }),
  "GET /api/avance": json(200, avanceVacio2026_2),
  "GET /api/tablero": json(200, tableroAmbiental),
  "GET /api/secciones": json(200, []),
  "GET /api/cargas": json(200, []),
  "GET /api/resultados": json(200, { secciones: [] }),
};

it("El main de las pantallas de lista lleva el centrado y el de los tableros no", async () => {
  simularApi(apiDeLaCoordinacion);
  render(<App />);
  // Cambio del 2026-12-19 (spec 025, entrega 2, AD-491): la coordinación llega a P13 y abre P7 desde el menú.
  await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
  await userEvent.click(within(await screen.findByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: "Avance del registro" }));
  await screen.findByRole("heading", { level: 1, name: "Avance del registro" });
  expect(screen.getByRole("main")).toHaveClass("mx-auto", "max-w-3xl");

  const menu = screen.getByRole("navigation", { name: "Menú principal" });
  await userEvent.click(within(menu).getByRole("button", { name: "Resumen de la carrera" }));
  // Cambio del 2026-12-18 (spec 026, R26-004 y AD-453): la carrera sin curso elegido titula P8 «Resumen de la carrera»; desde la revisión del 2026-12-18 el botón del menú dice lo mismo (R26-060).
  await screen.findByRole("heading", { level: 1, name: "Resumen de la carrera" });
  expect(screen.getByRole("main")).not.toHaveClass("max-w-3xl");
  expect(screen.getByRole("main")).not.toHaveClass("mx-auto");

  cleanup();
  quitarCookieCompanera();
  const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
  montar();
  await screen.findByRole("heading", { level: 1, name: "Activar cuenta" });
  expect(screen.getByRole("main")).toHaveClass("mx-auto", "max-w-3xl");
});

// P1 centra su tarjeta desde la enmienda del 2026-12-10 de la spec 014 (US-288) con el contenedor flexible, no con mx-auto.
it("Las tarjetas de ingreso y de activar la cuenta van centradas", async () => {
  quitarCookieCompanera();
  simularApi({});
  render(<App />);
  await screen.findByRole("heading", { level: 1, name: "Ingreso" });
  expect(screen.getByRole("main").parentElement).toHaveClass("flex", "justify-center");

  cleanup();
  const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
  montar();
  await screen.findByRole("heading", { level: 1, name: "Activar cuenta" });
  const tarjeta = (await screen.findByLabelText("Contraseña nueva")).closest("form");
  expect(tarjeta).toHaveClass("mx-auto", "max-w-sm");
  expect(tarjeta).not.toHaveClass("max-w-3xl");
});
