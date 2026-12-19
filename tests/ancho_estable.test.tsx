import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { App } from "../src/App";
import { json, quitarCookieCompanera, simularApi } from "./ayudas";
import { abrirEnlace, CONSULTA_VIGENTE } from "./spec018/comun";
import { avanceVacio2026_2, usuarioDirector } from "./respuestas_r18";
import { tableroAmbiental } from "./respuestas_tablero";

it("Mantiene el ancho de la cabecera al abrir P8 y deja la columna centrada solo en las pantallas de lista", async () => {
  simularApi({
    "GET /api/sesion": json(200, usuarioDirector),
    "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2"] }),
    "GET /api/avance": json(200, avanceVacio2026_2),
    "GET /api/tablero": json(200, tableroAmbiental),
    "GET /api/secciones": json(200, []),
    "GET /api/cargas": json(200, []),
    "GET /api/resultados": json(200, { secciones: [] }),
  });
  render(<App />);
  // Cambio del 2026-12-19 (spec 025, entrega 2, AD-491): la coordinación llega a P13 y abre P7 desde el menú.
  await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" });
  await userEvent.click(within(await screen.findByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: "Avance del registro" }));
  await screen.findByRole("heading", { level: 1, name: "Avance del registro" });
  const marcoDeLaCabecera = () => screen.getByRole("banner").querySelector(":scope > div");
  const clasesEnAvance = marcoDeLaCabecera()?.className;
  const clasesDeMainEnAvance = screen.getByRole("main").className;

  const menu = screen.getByRole("navigation", { name: "Menú principal" });
  await userEvent.click(within(menu).getByRole("button", { name: "Resumen de la carrera" }));
  // Cambio del 2026-12-18 (spec 026, R26-004 y AD-453): la carrera sin curso elegido titula P8 «Resumen de la carrera»; desde la revisión del 2026-12-18 el botón del menú dice lo mismo (R26-060).
  await screen.findByRole("heading", { level: 1, name: "Resumen de la carrera" });

  expect(marcoDeLaCabecera()).toHaveClass("max-w-[1920px]");
  expect(marcoDeLaCabecera()?.className).toBe(clasesEnAvance);
  expect(clasesDeMainEnAvance.split(/\s+/)).toContain("max-w-3xl");
  expect(clasesDeMainEnAvance.split(/\s+/)).toContain("mx-auto");
  expect(screen.getByRole("main")).not.toHaveClass("max-w-3xl");
  expect(screen.getByRole("main")).not.toHaveClass("mx-auto");
});

// Spec 014, enmienda del 2026-12-10 (US-288). P1 sale del marco común: sin cabecera y con su tarjeta centrada de hasta 480 px.
it("Sin sesión, P1 no usa el marco de las pantallas con sesión y centra su tarjeta", async () => {
  quitarCookieCompanera();
  simularApi({});
  render(<App />);
  await screen.findByRole("heading", { level: 1, name: "Ingreso" });
  expect(screen.queryByRole("banner")).toBeNull();
  const main = screen.getByRole("main");
  expect(main).toHaveClass("w-full", "max-w-[30rem]");
  expect(main).not.toHaveClass("max-w-3xl");
  expect(main.parentElement).toHaveClass("flex", "min-h-screen", "items-center", "justify-center");
});

it("P11 usa el mismo marco que las demás pantallas y su contenido no pasa de la columna de lectura", async () => {
  quitarCookieCompanera();
  const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": CONSULTA_VIGENTE });
  montar();
  await screen.findByRole("heading", { level: 1, name: "Activar cuenta" });
  const marco = screen.getByRole("banner").querySelector(":scope > div");
  expect(marco).toHaveClass("max-w-[1920px]");
  expect(marco).not.toHaveClass("max-w-3xl");
  expect(screen.getByRole("main")).toHaveClass("mx-auto", "max-w-3xl");
});
