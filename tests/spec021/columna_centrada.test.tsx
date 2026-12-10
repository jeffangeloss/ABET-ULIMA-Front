import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { App } from "../../src/App";
import { json, quitarCookieCompanera, simularApi } from "../ayudas";
import { abrirEnlace, CONSULTA_VIGENTE } from "../spec018/comun";
import { avanceVacio2026_2, usuarioDirector } from "../respuestas_r18";
import { tableroAmbiental } from "../respuestas_tablero";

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
  await screen.findByRole("heading", { level: 1, name: "Avance del registro" });
  expect(screen.getByRole("main")).toHaveClass("mx-auto", "max-w-3xl");

  const menu = screen.getByRole("navigation", { name: "Menú principal" });
  await userEvent.click(within(menu).getByRole("button", { name: "Resumen del curso" }));
  await screen.findByRole("heading", { level: 1, name: "Resumen del curso" });
  expect(screen.getByRole("main")).not.toHaveClass("max-w-3xl");

  cleanup();
  quitarCookieCompanera();
  const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
  montar();
  await screen.findByRole("heading", { level: 1, name: "Activar cuenta" });
  expect(screen.getByRole("main")).toHaveClass("mx-auto", "max-w-3xl");
});

it("Las tarjetas de ingreso y de activar la cuenta van centradas", async () => {
  quitarCookieCompanera();
  simularApi({});
  render(<App />);
  await screen.findByRole("heading", { level: 1, name: "Ingreso" });
  expect(screen.getByLabelText("Correo").closest("form")).toHaveClass("mx-auto", "max-w-sm");

  cleanup();
  const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
  montar();
  await screen.findByRole("heading", { level: 1, name: "Activar cuenta" });
  expect((await screen.findByLabelText("Contraseña nueva")).closest("form")).toHaveClass("mx-auto", "max-w-sm");
});
