import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { describe, expect, it } from "vitest";
import { App } from "../../src/App";
import { json, simularApi, type Respuesta } from "../ayudas";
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

  it("un cierre que termina después de un ingreso nuevo no devuelve a P1 la sesión nueva", async () => {
    let soltarCierre: (r: Respuesta) => void = () => undefined;
    let secciones = 0;
    let soltar401: (r: Respuesta) => void = () => undefined;
    simularApi({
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
    await u.type(screen.getByLabelText("Correo"), usuarioProfesor.correo);
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    soltarCierre(json(204));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole("heading", { level: 1, name: "Mis secciones" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salir" })).toBeInTheDocument();
  });
});
