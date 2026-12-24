// Cinco reglas de los avisos que el humo de QA ABET dañó a propósito sin que ninguna prueba lo notara (M06, M08, M09, M11 y M18 de
// `notas_gerente/revisiones/028/humo/mutaciones_t972.md`). Las rutas 34 y 35 simuladas copian la sección 26 del contrato. Solo datos inventados.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { unirLosAvisos } from "../../src/servicios/avisos";
import type { Documento } from "../../src/servicios/siguiente_paso";
import { errorJson, tardia } from "../spec022/comun";
import {
  abrir,
  AVISOS_VACIOS,
  avisosCon,
  campana,
  esperarP13,
  fechaDe,
  numeroDeLaCampana,
  profesor901,
  profesor902,
  recordatorioDe,
  respuestaJson,
  sinExport,
} from "./comun";

const LECTURA = "POST /api/avisos/lectura";
const OK_204 = () => new Response(null, { status: 204 });
/** Un recordatorio de la 903, que profesor.902 no dibuja en «Mi siguiente paso» y por eso se queda sin leer en la campana. */
const AJENO = (id: number) => recordatorioDe("999001/903", id);
const visibilidad = (valor: "visible" | "hidden") => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => valor });
  document.dispatchEvent(new Event("visibilitychange"));
};

afterEach(() => {
  Reflect.deleteProperty(document, "visibilityState");
});

describe("FR-367 · Una falla de la ruta 34 después de una lectura buena", () => {
  // M06. Quitar `actuales = null` de la falla deja el número viejo en la campana.
  it("Una falla de la ruta 34 deja la campana sin número aunque la lectura anterior fuera buena", async () => {
    let pedidos = 0;
    abrir({
      usuario: profesor902,
      secciones: [sinExport("999001/902")],
      rutas: { "GET /api/avisos": () => (++pedidos === 1 ? respuestaJson(200, avisosCon({ recordatorios: [AJENO(31)] })) : errorJson(500, "Falla inventada.")) },
    });
    await esperarP13();
    await waitFor(() => expect(numeroDeLaCampana()?.textContent).toBe("1"));
    fireEvent.click(campana());
    await waitFor(() => expect(pedidos).toBe(2));
    await waitFor(() => expect(numeroDeLaCampana()).toBeNull());
    expect(campana()).toHaveAccessibleName("Avisos");
  });
});

describe("FR-370 · La lectura se anota una sola vez por recordatorio", () => {
  // M08. Quitar `!anotados.has(id)` deja salir una segunda ruta 35 mientras la primera espera su 204.
  it("Un recordatorio dibujado dos veces antes del 204 sale una sola vez a la ruta 35", async () => {
    const espera = tardia<Response>();
    const api = abrir({
      usuario: profesor902,
      secciones: [sinExport("999001/902")],
      rutas: { "GET /api/avisos": respuestaJson(200, avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })), [LECTURA]: () => espera.promesa },
    });
    await esperarP13();
    await waitFor(() => expect(api.de("POST", "/api/avisos/lectura")).toHaveLength(1));
    fireEvent.click(campana());
    await screen.findByRole("region", { name: "Avisos" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(api.de("POST", "/api/avisos/lectura")).toHaveLength(1);
    await act(async () => espera.soltar(OK_204()));
  });
});

describe("FR-370 · La lectura espera a que la pestaña se vea", () => {
  // M09. `if (true)` anota la lectura aunque la pestaña esté oculta.
  it("Con la pestaña oculta no se anota la lectura y al volver a verse se anota una vez", async () => {
    visibilidad("hidden");
    const api = abrir({
      usuario: profesor902,
      secciones: [sinExport("999001/902")],
      rutas: { "GET /api/avisos": respuestaJson(200, avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })), [LECTURA]: OK_204 },
    });
    await esperarP13();
    await screen.findByText(/le recordó este paso/);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(api.de("POST", "/api/avisos/lectura")).toHaveLength(0);
    await act(async () => visibilidad("visible"));
    await waitFor(() => expect(api.de("POST", "/api/avisos/lectura")).toHaveLength(1));
    expect(JSON.parse(String(api.de("POST", "/api/avisos/lectura")[0].init?.body))).toEqual({ recordatorios: [14] });
  });
});

describe("FR-367 · La respuesta de otra sesión", () => {
  // M11. Sin el descarte, la respuesta vieja que llega después de la nueva la pisa.
  it("La respuesta vieja de otra sesión que llega después de la nueva no la pisa", async () => {
    const vieja = tardia<Response>();
    let pedidos = 0;
    let sesion = profesor902;
    const api = abrir({
      usuario: profesor902,
      fragmento: "#/secciones",
      secciones: [sinExport("999001/902")],
      rutas: {
        "GET /api/sesion": () => respuestaJson(200, sesion),
        "DELETE /api/sesion": () => new Response(null, { status: 204 }),
        "POST /api/sesion": () => {
          sesion = profesor901;
          return respuestaJson(200, profesor901);
        },
        "GET /api/avisos": () => (++pedidos === 1 ? vieja.promesa : respuestaJson(200, avisosCon({ recordatorios: [AJENO(41)] }))),
      },
    });
    await waitFor(() => expect(api.de("GET", "/api/avisos")).toHaveLength(1));
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: "Salir" }));
    fireEvent.change(await screen.findByLabelText(/correo/i, { selector: "input" }), { target: { value: profesor901.correo } });
    fireEvent.change(screen.getByLabelText(/^Contraseña/), { target: { value: "Frase-larga-de-ejemplo-2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    await esperarP13();
    await waitFor(() => expect(numeroDeLaCampana()?.textContent).toBe("1"));
    await act(async () => {
      vieja.soltar(respuestaJson(200, avisosCon({ recordatorios: [AJENO(51), AJENO(52)] })));
      await Promise.resolve();
    });
    expect(numeroDeLaCampana()?.textContent).toBe("1");
    expect(campana()).toHaveAccessibleName("Avisos, 1 sin leer");
  });
});

describe("FR-369 · La unión no cambia el orden de la llegada", () => {
  // M18. Ordenar por días a la fecha rompe «no cambia el orden de P13» solo con dos cursos de fechas distintas.
  it("Con dos cursos de fechas distintas los pasos salen en el orden de la llegada, el de la fecha más lejana primero", () => {
    const paso = (seccion_id: number, codigo: string) =>
      ({ tipo: "R17", paso: 1, seccion: { seccion_id, asignatura: { codigo } } }) as unknown as Documento;
    const llegada = [paso(1, "999001"), paso(2, "999002"), paso(3, "999001")];
    const avisos = avisosCon({ fechas: [fechaDe("999001", "EN_PLAZO", 20, "2027-01-13"), fechaDe("999002", "CERCA", 1, "2026-12-25")] });
    const unidos = unirLosAvisos(llegada, avisos);
    expect(unidos.map((u) => u.documento)).toEqual(llegada);
    expect(unidos.map((u) => u.fecha?.dias)).toEqual([20, 1, 20]);
    expect(unirLosAvisos(llegada, { ...AVISOS_VACIOS }).map((u) => u.documento)).toEqual(llegada);
  });
});
