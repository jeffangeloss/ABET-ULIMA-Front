// Contrato, sección 26.3: la ruta 35 recibe de 1 a 50 recordatorios por petición. Una cuenta con más de 50 recordatorios sin leer a la
// vista los anota en tandas, y no deja ninguno sin leer por un 422 de la petición entera. Solo datos inventados.
import { waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { anotarLosDibujados, avisosActuales, pedirAvisos } from "../../src/servicios/avisos";
import { avisosCon, respuestaJson } from "./comun";

describe("La ruta 35 anota la lectura en tandas de 50", () => {
  it("Con 55 recordatorios sin leer salen dos peticiones, de 50 y de 5, y la campana queda en 0", async () => {
    const ids = Array.from({ length: 55 }, (_, i) => 100 + i);
    const avisos = avisosCon({ recordatorios: ids.map((id) => ({ recordatorio_id: id, seccion_id: id + 1000, enviado_en: "2026-12-27T08:00:00-05:00", leido: false })) });
    const pedidos: number[][] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
        if (String(entrada) === "/api/avisos") return respuestaJson(200, avisos);
        pedidos.push(JSON.parse(String(init?.body)).recordatorios);
        return new Response(null, { status: 204 });
      }),
    );
    await pedirAvisos();
    expect(avisosActuales()?.sin_leer).toBe(55);
    anotarLosDibujados(ids);
    await waitFor(() => expect(avisosActuales()?.sin_leer).toBe(0));
    expect(pedidos.map((p) => p.length)).toEqual([50, 5]);
    expect(pedidos.flat()).toEqual(ids);
  });
});
