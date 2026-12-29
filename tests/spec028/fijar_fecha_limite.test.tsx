// fijar_fecha_limite.feature de la spec 028 (US-389, FR-361, FR-363 y FR-371), los escenarios @corte1 con @delegado_a_vitest. La ruta 38
// simulada copia la forma de la sección 26.6 del contrato y de `app/rutas/avisos.py` del Back, con `null`, 404 y los 403, 409 y 422 con
// su detail. El día de hoy es el 2026-12-24 de Lima solo para las opciones del año del formulario. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { epocaDeLosDatos } from "../../src/servicios/api";
import type { Usuario } from "../../src/servicios/tipos";
import { errorJson } from "../spec022/comun";
import { abrirP7, avanceConR17, coordinacionCurso, direccionAmb, fecha36, R17_LISTO, recordatorios36, respuestaJson, seccion36, tarjetaDelCurso } from "./comun";

const GET38 = "GET /api/fecha-limite";
const PUT38 = "PUT /api/fecha-limite";
const AVANCE = () => avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO] });
const conCarreras = (carreras: string[]): Usuario => ({ ...direccionAmb, alcance: { tipo: "CARRERA", carreras, asignaturas: [] } });
const fecha38 = (fecha: string, estado: "EN_PLAZO" | "CERCA" | "VENCIDA" = "EN_PLAZO", dias = 6) => ({ fecha_limite: { fecha, estado, dias } });
const tarjetaDeLaFecha = async (nombre = "Fecha límite del registro") => within(await screen.findByRole("region", { name: nombre }));
const elegir = (raiz: ReturnType<typeof within>, dia: string, mes: string, anio: string) => {
  fireEvent.change(raiz.getByLabelText("Día"), { target: { value: dia } });
  fireEvent.change(raiz.getByLabelText("Mes"), { target: { value: mes } });
  fireEvent.change(raiz.getByLabelText("Año"), { target: { value: anio } });
};
const cuerpoDe = (init: RequestInit | undefined) => JSON.parse(String(init?.body));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-24T12:00:00-05:00"));
});
afterEach(() => vi.useRealTimers());

describe("US-389 · La coordinación de la carrera fija la fecha límite", () => {
  it.each([
    ["sin fecha límite", { fecha_limite: null }, "Fijar fecha límite"],
    ["con fecha límite", fecha38("2026-12-30"), "Cambiar fecha límite"],
  ] as const)("P7 ofrece fijar la fecha o cambiarla · %s", async (_situacion, cuerpo, boton) => {
    const api = abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: respuestaJson(200, cuerpo) } });
    const tarjeta = await tarjetaDeLaFecha();
    expect(await tarjeta.findByRole("button", { name: boton })).toBeInTheDocument();
    expect(tarjeta.getByText("La fecha límite solo recuerda. No bloquea ninguna carga ni declaración.")).toBeInTheDocument();
    expect(api.de("GET", "/api/fecha-limite")[0].url).toBe("/api/fecha-limite?periodo=2026-2&carrera=AMB");
    // Con una sola carrera el título no lleva el código.
    expect(screen.queryByRole("region", { name: /AMB/ })).toBeNull();
    expect(tarjeta.queryByRole("button", { name: /Enviar recordatorio/ })).toBeNull();
  });

  it("P7 trae una tarjeta de la fecha por cada carrera de la cuenta", async () => {
    const guardada: Record<string, string | null> = { AMB: "2026-12-30", IND: null };
    const api = abrirP7({
      usuario: conCarreras(["AMB", "IND"]),
      avance: AVANCE(),
      rutas: {
        [GET38]: (url) => respuestaJson(200, guardada[url.searchParams.get("carrera")!] ? fecha38(guardada[url.searchParams.get("carrera")!]!) : { fecha_limite: null }),
        [PUT38]: (url, init) => {
          guardada[url.searchParams.get("carrera")!] = cuerpoDe(init).fecha;
          return respuestaJson(200, fecha38(cuerpoDe(init).fecha));
        },
      },
    });
    const amb = await tarjetaDeLaFecha("Fecha límite del registro, AMB");
    const ind = await tarjetaDeLaFecha("Fecha límite del registro, IND");
    expect(await amb.findByRole("button", { name: "Cambiar fecha límite" })).toBeInTheDocument();
    fireEvent.click(await ind.findByRole("button", { name: "Fijar fecha límite" }));
    elegir(ind, "5", "1", "2027");
    fireEvent.click(ind.getByRole("button", { name: "Guardar fecha" }));
    expect(await ind.findByText("05/01/2027")).toBeInTheDocument();
    const puts = api.de("PUT", "/api/fecha-limite");
    expect(puts).toHaveLength(1);
    expect(puts[0].url).toBe("/api/fecha-limite?periodo=2026-2&carrera=IND");
    expect(cuerpoDe(puts[0].init)).toEqual({ fecha: "2027-01-05" });
    // Guardar la de IND no cambia la tarjeta de AMB.
    expect(amb.getByText("30/12/2026")).toBeInTheDocument();
    expect(amb.queryByText("05/01/2027")).toBeNull();
    await waitFor(() => expect(within(screen.getByRole("region", { name: "Fecha límite del registro, IND" })).getByRole("heading", { level: 3 })).toHaveFocus());
  });

  it("P7 del curso muestra la fecha sin poder cambiarla", async () => {
    const api = abrirP7({ usuario: coordinacionCurso(), avance: AVANCE(), rutas: { "GET /api/recordatorios": respuestaJson(200, recordatorios36([seccion36("999001/901", { pendiente: false })], fecha36("EN_PLAZO", 6))) } });
    await tarjetaDelCurso();
    const tarjeta = await tarjetaDeLaFecha();
    expect(tarjeta.getByText("30/12/2026")).toBeInTheDocument();
    expect(tarjeta.queryByRole("button")).toBeNull();
    for (const nombre of ["Fijar fecha límite", "Cambiar fecha límite", "Quitar fecha"]) expect(screen.queryByRole("button", { name: nombre })).toBeNull();
    expect(api.de("GET", "/api/fecha-limite")).toHaveLength(0);
    expect(api.de("PUT", "/api/fecha-limite")).toHaveLength(0);
  });

  it("Una coordinación sin filas de alcance no ve la tarjeta de la fecha", async () => {
    const api = abrirP7({ usuario: conCarreras([]), avance: AVANCE() });
    await tarjetaDelCurso();
    expect(screen.queryByText(/Fecha límite del registro/)).toBeNull();
    expect(screen.queryByRole("button", { name: /fecha límite/i })).toBeNull();
    expect(api.llamadas.filter((l) => l.ruta === "/api/fecha-limite")).toHaveLength(0);
  });

  it.each(["direccion.amb", "coordinacion.curso"] as const)("P7 le habla a la coordinación de la fecha vencida · %s", async (cuenta) => {
    if (cuenta === "direccion.amb") abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: respuestaJson(200, fecha38("2026-12-20", "VENCIDA", -4)) } });
    else abrirP7({ usuario: coordinacionCurso(), avance: AVANCE(), rutas: { "GET /api/recordatorios": respuestaJson(200, recordatorios36([seccion36("999001/901", { pendiente: false })], fecha36("VENCIDA", -4, "2026-12-20"))) } });
    const tarjeta = await tarjetaDeLaFecha();
    expect(await tarjeta.findByText("La fecha límite del registro venció. Los docentes todavía pueden registrar.")).toBeInTheDocument();
    expect(tarjeta.getByText("20/12/2026")).toBeInTheDocument();
    expect(screen.queryByText(/Todavía puede registrar\./)).toBeNull();
    // La fecha vencida no va en negrita.
    for (const el of [tarjeta.getByText("20/12/2026"), tarjeta.getByText("La fecha límite del registro venció. Los docentes todavía pueden registrar.")]) expect(el.closest("p")!.className).not.toMatch(/font-(bold|semibold)/);
  });

  // Lo que el contrato fija de la ruta 38 y los escenarios del Back prueban en la API.
  it("Quitar la fecha manda null y deja la tarjeta sin fecha", async () => {
    const api = abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: respuestaJson(200, fecha38("2026-12-30")), [PUT38]: respuestaJson(200, { fecha_limite: null }) } });
    const tarjeta = await tarjetaDeLaFecha();
    fireEvent.click(await tarjeta.findByRole("button", { name: "Quitar fecha" }));
    expect(await tarjeta.findByRole("button", { name: "Fijar fecha límite" })).toBeInTheDocument();
    expect(cuerpoDe(api.de("PUT", "/api/fecha-limite")[0].init)).toEqual({ fecha: null });
    expect(tarjeta.queryByText("30/12/2026")).toBeNull();
    expect(tarjeta.queryByRole("button", { name: "Quitar fecha" })).toBeNull();
  });

  it("Fijar la fecha no vacía la memoria de las otras pantallas", async () => {
    abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: respuestaJson(200, { fecha_limite: null }), [PUT38]: respuestaJson(200, fecha38("2026-12-30")) } });
    const tarjeta = await tarjetaDeLaFecha();
    fireEvent.click(await tarjeta.findByRole("button", { name: "Fijar fecha límite" }));
    elegir(tarjeta, "30", "12", "2026");
    const antes = epocaDeLosDatos();
    fireEvent.click(tarjeta.getByRole("button", { name: "Guardar fecha" }));
    await tarjeta.findByText("30/12/2026");
    expect(epocaDeLosDatos()).toBe(antes);
  });

  it.each([
    [422, "Elija una fecha desde hoy hasta dentro de 180 días."],
    [409, "Solo se fija la fecha del periodo vigente."],
    [403, "La carrera no está a su cargo."],
  ] as const)("Un rechazo de la ruta 38 dice su detail y conserva lo elegido · %i", async (estado, detalle) => {
    abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: respuestaJson(200, { fecha_limite: null }), [PUT38]: errorJson(estado, detalle) } });
    const tarjeta = await tarjetaDeLaFecha();
    fireEvent.click(await tarjeta.findByRole("button", { name: "Fijar fecha límite" }));
    elegir(tarjeta, "30", "12", "2026");
    fireEvent.click(tarjeta.getByRole("button", { name: "Guardar fecha" }));
    expect(await tarjeta.findByText(detalle)).toHaveAttribute("role", "alert");
    expect(tarjeta.getByLabelText("Día")).toHaveValue("30");
    expect(tarjeta.getByLabelText("Mes")).toHaveValue("12");
    expect(tarjeta.getByLabelText("Año")).toHaveValue("2026");
  });

  it("Guardar sin elegir los tres campos no sale a la ruta 38", async () => {
    const api = abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: respuestaJson(200, { fecha_limite: null }) } });
    const tarjeta = await tarjetaDeLaFecha();
    fireEvent.click(await tarjeta.findByRole("button", { name: "Fijar fecha límite" }));
    fireEvent.change(tarjeta.getByLabelText("Día"), { target: { value: "30" } });
    fireEvent.click(tarjeta.getByRole("button", { name: "Guardar fecha" }));
    expect(await tarjeta.findByText("Elija una fecha desde hoy hasta dentro de 180 días.")).toBeInTheDocument();
    expect(api.de("PUT", "/api/fecha-limite")).toHaveLength(0);
  });

  it("Con un Back sin la ruta 38, P7 de la carrera se ve como hoy", async () => {
    abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: errorJson(404, "Not Found") } });
    const curso = await tarjetaDelCurso();
    expect(within(curso).getByText("901 · Publicada")).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector("[aria-busy='true']")).toBeNull());
    expect(screen.queryByText(/Fecha límite del registro/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("El 403 de la ruta 38 se dice con su detail y sin tarjeta", async () => {
    abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: errorJson(403, "La carrera no está a su cargo.") } });
    expect(await screen.findByText("La carrera no está a su cargo.")).toHaveAttribute("role", "alert");
    expect(screen.queryByRole("button", { name: "Fijar fecha límite" })).toBeNull();
  });
});
