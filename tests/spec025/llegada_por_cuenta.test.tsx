// llegada_por_cuenta.feature de la spec 025 (US-329, enmienda de J-46), los escenarios @corte1 con @delegado_a_vitest. Solo datos
// inventados.
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ponerCookieCompanera, quitarCookieCompanera } from "../ayudas";
import { activar, ingresar, pegarEnlace } from "../spec019/comun";
import {
  abrir,
  coordinacionCurso,
  direccionAmb,
  esperarP13,
  profesor901,
  profesor902,
  profesor999002,
  respuestaJson,
  sinExport,
  type Mundo,
} from "./comun";

const SIN_SESION = respuestaJson(401, { detail: "La sesión venció. Ingrese otra vez." });

/** Abre P1 sin sesión y entra con la cuenta del mundo por la ruta 1, que pone la cookie como el Back. */
async function ingresaCon(m: Mundo) {
  quitarCookieCompanera();
  const api = abrir({
    ...m,
    rutas: {
      "POST /api/sesion": () => {
        ponerCookieCompanera();
        return respuestaJson(200, m.usuario);
      },
      ...m.rutas,
    },
  });
  await ingresar(m.usuario.correo);
  return api;
}

describe("La llegada por cuenta", () => {
  it("El profesor llega a «Mi siguiente paso» al ingresar", async () => {
    await ingresaCon({ usuario: profesor901, secciones: [sinExport("999001/901")] });
    expect(await esperarP13()).toBeInTheDocument();
    expect(window.location.hash).toBe("#/siguiente");
    expect(screen.queryByRole("heading", { level: 1, name: "Mis secciones" })).toBeNull();
  });

  it("La coordinación que dicta llega a «Mi siguiente paso»", async () => {
    await ingresaCon({ usuario: coordinacionCurso(), secciones: [sinExport("999001/902")] });
    await esperarP13();
    expect(window.location.hash).toBe("#/siguiente");
  });

  // Cambio del 2026-12-19 (J-201, entrega 2, y AD-491). Toda cuenta COORDINADOR llega a P13.
  it("La coordinación que no dicta llega a Mi siguiente paso desde la entrega 2", async () => {
    await ingresaCon({ usuario: direccionAmb });
    expect(await esperarP13()).toBeInTheDocument();
    expect(window.location.hash).toBe("#/siguiente");
    expect(screen.queryByRole("heading", { level: 1, name: "Avance del registro" })).toBeNull();
  });

  it("Activar la cuenta lleva a la llegada del profesor", async () => {
    quitarCookieCompanera();
    abrir({
      usuario: profesor999002,
      secciones: [sinExport("999002/901")],
      rutas: {
        "GET /api/sesion": SIN_SESION,
        "POST /api/activacion/consulta": respuestaJson(200, { correo: profesor999002.correo }),
        "POST /api/activacion": () => {
          ponerCookieCompanera();
          return respuestaJson(200, profesor999002);
        },
      },
    });
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    pegarEnlace("#/activar/T1");
    await screen.findByText(profesor999002.correo);
    await activar();
    expect(await esperarP13()).toBeInTheDocument();
    expect(window.location.hash).toBe("#/siguiente");
  });

  it("Un fragmento desconocido con sesión cae en la llegada de la cuenta", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901")], fragmento: "#/no-existe" });
    await esperarP13();
    expect(window.location.hash).toBe("#/siguiente");
  });

  it("Sin secciones en el periodo vigente la llegada lo dice", async () => {
    abrir({ usuario: profesor902, secciones: [] });
    expect(await screen.findByText("No tiene secciones asignadas en el periodo 2026-2.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todas mis secciones" })).toHaveAttribute("href", "#/secciones");
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("Un 500 de la ruta 4 muestra el error de siempre con su reintento", async () => {
    let fallar = true;
    abrir({
      usuario: profesor901,
      secciones: () => (fallar ? respuestaJson(500, { detail: "Error inventado del servidor." }) : respuestaJson(200, [sinExport("999001/901")])),
    });
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Error inventado del servidor.");
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.queryByText(/Ya declaró/)).toBeNull();
    fallar = false;
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("article")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Un 401 en la llegada vuelve al ingreso", async () => {
    abrir({ usuario: profesor901, secciones: () => respuestaJson(401, { detail: "La sesión venció. Ingrese otra vez." }) });
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("La sesión venció. Ingrese otra vez.");
    expect(screen.queryByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeNull();
  });

  it("La llegada precarga los recursos de «Mi siguiente paso»", async () => {
    const titulos: Record<string, string | null> = {};
    const anotar = (clave: string, cuerpo: unknown) => () => {
      titulos[clave] ??= document.querySelector("h1")?.textContent ?? null;
      return respuestaJson(200, cuerpo);
    };
    await ingresaCon({
      usuario: profesor901,
      rutas: { "GET /api/secciones": anotar("4", [sinExport("999001/901")]), "GET /api/cargas": anotar("8", []) },
    });
    await esperarP13();
    await waitFor(() => expect(Object.keys(titulos).sort()).toEqual(["4", "8"]));
    expect(titulos["4"]).not.toBe("Mi siguiente paso");
    expect(titulos["8"]).not.toBe("Mi siguiente paso");
  });
});
