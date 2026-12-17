import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { abrirMisSecciones, json, type Respuesta, simularApi } from "../ayudas";
import { seccionPublicada, usuarioProfesor } from "../respuestas";

// Revisión de la spec 011, segunda vuelta. La generación de sesión solo avanza con ingresos reales, y un cierre tardío no toca la
// sesión que llegó después.

const VENCIDA = { detail: "La sesión venció. Ingrese otra vez." };

describe("revisión · sesión y StrictMode", () => {
  it("en StrictMode, un GET de arranque descartado que llega tarde no silencia un 401 vigente", async () => {
    let soltarArranque: (r: Respuesta) => void = () => undefined;
    let soltar401: (r: Respuesta) => void = () => undefined;
    let sesiones = 0;
    let pedidasSecciones = 0;
    simularApi({
      // Con el arranque doble de StrictMode salen dos GET /api/sesion: el primero queda descartado y llega tarde.
      "GET /api/sesion": () => (++sesiones === 1 ? new Promise<Respuesta>((ok) => (soltarArranque = ok)) : json(200, usuarioProfesor)),
      "GET /api/secciones": () => {
        pedidasSecciones++;
        return new Promise<Respuesta>((ok) => (soltar401 = ok));
      },
    });
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    await screen.findByRole("button", { name: "Salir" });
    expect(sesiones).toBe(2);
    // El 401 es de una petición iniciada con la sesión vigente, y el GET de arranque descartado llega después de iniciarla.
    await waitFor(() => expect(pedidasSecciones).toBeGreaterThan(0));
    soltarArranque(json(200, usuarioProfesor));
    await new Promise((r) => setTimeout(r, 0));
    soltar401(json(401, VENCIDA));
    expect(await screen.findByRole("heading", { level: 1, name: "Ingreso" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(VENCIDA.detail);
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("un cierre pendiente termina antes del POST del ingreso nuevo y no devuelve a P1 la sesión nueva", async () => {
    let soltarCierre: (r: Respuesta) => void = () => undefined;
    let secciones = 0;
    let soltar401: (r: Respuesta) => void = () => undefined;
    const { llamadas } = simularApi({
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": () => (++secciones === 1 ? new Promise<Respuesta>((ok) => (soltar401 = ok)) : json(200, [seccionPublicada])),
      "DELETE /api/sesion": () => new Promise<Respuesta>((ok) => (soltarCierre = ok)),
      "POST /api/sesion": json(200, usuarioProfesor),
    });
    const u = userEvent.setup();
    render(<App />);
    await u.click(await screen.findByRole("button", { name: "Salir" }));
    // Con «Salir» pendiente, un 401 abre el ingreso y la persona vuelve a ingresar.
    soltar401(json(401, VENCIDA));
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    await u.type(screen.getByLabelText("Correo institucional"), usuarioProfesor.correo);
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    // El ingreso espera al cierre: su POST sale después, y sus cookies quedan al final.
    expect(screen.getByRole("button", { name: "Ingresando" })).toBeDisabled();
    expect(llamadas.map((l) => l.clave)).not.toContain("POST /api/sesion");
    soltarCierre(json(204));
    expect(await abrirMisSecciones()).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salir" })).toBeInTheDocument();
    const claves = llamadas.map((l) => l.clave);
    expect(claves.indexOf("POST /api/sesion")).toBeGreaterThan(claves.indexOf("DELETE /api/sesion"));
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("con el GET de arranque en curso, «Ingresar» muestra «Ingresando» y espera antes de enviar el POST", async () => {
    let soltarArranque: (r: Respuesta) => void = () => undefined;
    let arranques = 0;
    const { llamadas } = simularApi({
      // Con el arranque doble de StrictMode, el primer GET queda en curso y el segundo muestra P1.
      "GET /api/sesion": () => (++arranques === 1 ? new Promise<Respuesta>((ok) => (soltarArranque = ok)) : json(401, VENCIDA)),
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/secciones": json(200, [seccionPublicada]),
    });
    const u = userEvent.setup();
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    await u.type(await screen.findByLabelText("Correo institucional"), usuarioProfesor.correo);
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    const boton = screen.getByRole("button", { name: "Ingresando" });
    expect(boton).toBeDisabled();
    expect(llamadas.map((l) => l.clave)).not.toContain("POST /api/sesion");
    soltarArranque(json(401, VENCIDA));
    expect(await abrirMisSecciones()).toBeInTheDocument();
    expect(llamadas.map((l) => l.clave)).toContain("POST /api/sesion");
  });
});
