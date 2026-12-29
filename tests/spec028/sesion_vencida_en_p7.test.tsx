// Defecto D-1 del humo de la spec 028 (ABET-17, T974). Un 401 de las rutas 36, 37 y 38 a mitad de «Avance del registro» lleva al ingreso
// como en el resto del sistema, con un solo aviso y sin ciclo de pedidos. Un 401 de una cuenta anterior no cierra la sesión de la actual.
// 403, 404, 409, 422 y 500 siguen como están. Las respuestas simuladas copian las secciones 26.4 a 26.6 del contrato. Solo datos inventados.
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { alSesionVencida, iniciarSesion } from "../../src/servicios/api";
import { enviarRecordatorios, fijarFechaDeLaCarrera, obtenerFechaDeLaCarrera, obtenerRecordatorios } from "../../src/servicios/recordatorios";
import type { Usuario } from "../../src/servicios/tipos";
import { errorJson } from "../spec022/comun";
import { abrirP7, avanceConR17, coordinacionCurso, direccionAmb, R17_LISTO, recordatorios36, respuestaJson, seccion36, tarjetaDelCurso } from "./comun";

const VENCIDA = "La sesión venció. Ingrese otra vez.";
const GET36 = "GET /api/recordatorios";
const POST37 = "POST /api/recordatorios";
const GET38 = "GET /api/fecha-limite";
const PUT38 = "PUT /api/fecha-limite";
const AVANCE = () => avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO] });
const LISTA = () => respuestaJson(200, recordatorios36([seccion36("999001/902")]));
const SIN_FECHA = () => respuestaJson(200, { fecha_limite: null });
const carreraYCurso: Usuario = { ...direccionAmb, coordina_en_periodo_vigente: ["999001"] };
const alIngreso = () => screen.findByRole("heading", { level: 1, name: "Ingreso" });

afterEach(() => vi.unstubAllGlobals());

describe("D-1 · La sesión vencida en «Avance del registro»", () => {
  it("Un 401 de la ruta 36 al leer lleva al ingreso", async () => {
    abrirP7({ usuario: coordinacionCurso(), avance: AVANCE(), rutas: { [GET36]: errorJson(401, VENCIDA) } });
    expect(await alIngreso()).toBeInTheDocument();
    expect(screen.queryByText(/No pudimos cargar el avance del curso/)).toBeNull();
  });

  it("Un 401 de la ruta 37 al enviar lleva al ingreso y no a «No pudimos cargar el avance del curso»", async () => {
    let enviado = false;
    const api = abrirP7({
      usuario: coordinacionCurso(),
      avance: AVANCE(),
      rutas: { [GET36]: () => (enviado ? errorJson(401, VENCIDA) : LISTA()), [POST37]: () => ((enviado = true), errorJson(401, VENCIDA)) },
    });
    const curso = await tarjetaDelCurso("999001");
    fireEvent.click(await within(curso).findByRole("button", { name: "Enviar recordatorio a 1 sección" }));
    expect(await alIngreso()).toBeInTheDocument();
    expect(screen.queryByText(/No pudimos cargar el avance del curso/)).toBeNull();
    expect(api.de("GET", "/api/recordatorios").length).toBeLessThanOrEqual(2);
  });

  it("Un 401 de la ruta 38 por GET al leer la fecha lleva al ingreso", async () => {
    abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: errorJson(401, VENCIDA) } });
    expect(await alIngreso()).toBeInTheDocument();
  });

  it("Un 401 de la ruta 38 por PUT al fijar la fecha lleva al ingreso", async () => {
    abrirP7({ usuario: direccionAmb, avance: AVANCE(), rutas: { [GET38]: SIN_FECHA(), [PUT38]: errorJson(401, VENCIDA) } });
    fireEvent.click(await screen.findByRole("button", { name: "Fijar fecha límite" }));
    fireEvent.change(screen.getByLabelText("Día"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Mes"), { target: { value: "12" } });
    fireEvent.change(screen.getByLabelText("Año"), { target: { value: String(new Date().getFullYear()) } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar fecha" }));
    expect(await alIngreso()).toBeInTheDocument();
  });

  it("Un 401 de la ruta 38 por PUT al quitar la fecha lleva al ingreso", async () => {
    abrirP7({
      usuario: direccionAmb,
      avance: AVANCE(),
      rutas: { [GET38]: respuestaJson(200, { fecha_limite: { fecha: "2026-12-30", estado: "EN_PLAZO", dias: 6 } }), [PUT38]: errorJson(401, VENCIDA) },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Quitar fecha" }));
    expect(await alIngreso()).toBeInTheDocument();
  });

  it("Varias rutas que fallan a la vez con 401 dan un solo aviso y no se piden en ciclo", async () => {
    const api = abrirP7({ usuario: carreraYCurso, avance: AVANCE(), rutas: { [GET36]: errorJson(401, VENCIDA), [GET38]: errorJson(401, VENCIDA) } });
    expect(await alIngreso()).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.getAllByText(VENCIDA)).toHaveLength(1);
    expect(api.de("GET", "/api/recordatorios").length).toBeLessThanOrEqual(2);
    expect(api.de("GET", "/api/fecha-limite").length).toBeLessThanOrEqual(2);
  });

  it.each([403, 404, 409, 422, 500])("Un %i de la ruta 36 no lleva al ingreso", async (estado) => {
    abrirP7({ usuario: coordinacionCurso(), avance: AVANCE(), rutas: { [GET36]: errorJson(estado, "Falla inventada.") } });
    await tarjetaDelCurso("999001");
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole("heading", { level: 1, name: "Ingreso" })).toBeNull();
  });
});

describe("D-1 · El 401 de una cuenta anterior", () => {
  /** Un fetch que responde 401 cuando se suelta, y 200 al ingreso. */
  function unaRespuestaTardia() {
    let soltar!: () => void;
    const espera = new Promise<void>((ok) => (soltar = ok));
    vi.stubGlobal("fetch", (ruta: string) => {
      if (ruta.startsWith("/api/sesion")) return Promise.resolve(new Response(JSON.stringify({ correo: "otra@example.invalid", rol: "PROFESOR" }), { status: 200, headers: { "Content-Type": "application/json" } }));
      return espera.then(() => new Response(JSON.stringify({ detail: VENCIDA }), { status: 401, headers: { "Content-Type": "application/json" } }));
    });
    return soltar;
  }

  it.each([
    ["36", () => obtenerRecordatorios("2026-2", "999001")],
    ["37", () => enviarRecordatorios("2026-2", "999001", [42])],
    ["38 por GET", () => obtenerFechaDeLaCarrera("2026-2", "AMB")],
    ["38 por PUT", () => fijarFechaDeLaCarrera("2026-2", "AMB", "2026-12-30")],
  ])("Un 401 tardío de la ruta %s de la cuenta anterior no cierra la sesión de la actual", async (_ruta, pedir) => {
    const soltar = unaRespuestaTardia();
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    const pendiente = pedir().catch(() => undefined);
    await iniciarSesion("otra@example.invalid", "clave-inventada");
    soltar();
    await pendiente;
    quitar();
    expect(oyente).not.toHaveBeenCalled();
  });

  it("Un 401 de la ruta 36 de la sesión actual sí avisa una vez", async () => {
    const soltar = unaRespuestaTardia();
    const oyente = vi.fn();
    const quitar = alSesionVencida(oyente);
    const pendiente = obtenerRecordatorios("2026-2", "999001").catch(() => undefined);
    soltar();
    await pendiente;
    quitar();
    expect(oyente).toHaveBeenCalledTimes(1);
  });
});
