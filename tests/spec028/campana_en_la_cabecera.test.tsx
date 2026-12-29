// campana_en_la_cabecera.feature de la spec 028 (US-384, FR-366 y FR-367), los escenarios @corte1 con @delegado_a_vitest. La ruta 34
// simulada copia la sección 26.2 del contrato. Solo datos inventados.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { quitarCookieCompanera } from "../ayudas";
import { errorJson, tardia } from "../spec022/comun";
import { abrirEnlace } from "../spec018/comun";
import { declaracionDe } from "../respuestas_mejora";
import {
  abrir,
  abrirP4,
  analisisDe,
  AVISOS_VACIOS,
  avisosCon,
  campana,
  campanas,
  coordinacionCurso,
  declarada,
  direccionAmb,
  entradaDelMenu,
  esperarP13,
  esperarTitulo,
  numeroDeLaCampana,
  profesor901,
  profesor902,
  publicada,
  recordatorioDe,
  respuestaJson,
  rutaDeAvisos,
  sinExport,
  textosDe,
} from "./comun";

const TRES_PENDIENTES = [sinExport("999001/901"), sinExport("999001/902"), sinExport("999001/903")];

afterEach(() => {
  vi.useRealTimers();
});

describe("US-384 · La campana con su contador en la cabecera", () => {
  it.each([
    ["profesor.902", profesor902, "#/siguiente", "Mi siguiente paso"],
    ["profesor.902", profesor902, "#/secciones", "Mis secciones"],
    ["coordinacion.curso", coordinacionCurso(["999001"], false), "#/avance", "Avance del registro del curso"],
    ["direccion.amb", direccionAmb, "#/resumen", "Resumen de la carrera"],
  ])("La campana está en cada pantalla con sesión", async (_cuenta, usuario, fragmento, titulo) => {
    abrir({ usuario, fragmento, secciones: [sinExport("999001/902")], rutas: { ...rutaDeAvisos(AVISOS_VACIOS), "GET /api/tablero": errorJson(500, "Falla inventada.") } });
    await esperarTitulo(titulo);
    expect(campanas()).toHaveLength(1);
    expect(campana().getAttribute("aria-expanded")).toBe("false");
    // Lo que no debe pasar: la campana fuera de la cabecera o repetida en el contenido.
    expect(within(screen.getByRole("main")).queryAllByRole("button", { name: /^Avisos/ })).toHaveLength(0);
  });

  it("Sin sesión no hay campana ni se pide la ruta 34", async () => {
    quitarCookieCompanera();
    const { de } = abrir({ usuario: profesor902, rutas: rutaDeAvisos(AVISOS_VACIOS) });
    expect(await screen.findByRole("button", { name: "Ingresar" })).toBeInTheDocument();
    expect(campanas()).toHaveLength(0);
    expect(de("GET", "/api/avisos")).toHaveLength(0);
  });

  it("Sin sesión no hay campana ni se pide la ruta 34", async () => {
    quitarCookieCompanera();
    const { llamadas, montar } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": { status: 200, cuerpo: { correo: "docente410@example.invalid" } },
      "GET /api/avisos": { status: 200, cuerpo: AVISOS_VACIOS },
    });
    montar();
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    await waitFor(() => expect(llamadas.some((l) => l.clave === "POST /api/activacion/consulta")).toBe(true));
    expect(campanas()).toHaveLength(0);
    expect(llamadas.filter((l) => l.clave === "GET /api/avisos")).toHaveLength(0);
  });

  it("El contador cuenta los recordatorios sin leer y no repite el conteo del menú", async () => {
    abrir({ usuario: profesor901, fragmento: "#/secciones", secciones: TRES_PENDIENTES, rutas: rutaDeAvisos(avisosCon({ recordatorios: [recordatorioDe("999001/902", 14)] })) });
    await waitFor(() => expect(numeroDeLaCampana()?.textContent).toBe("1"));
    expect(campana()).toHaveAccessibleName("Avisos, 1 sin leer");
    await waitFor(() => expect(entradaDelMenu().querySelector("[data-conteo]")?.textContent).toBe("3"));
    // Lo que no debe pasar: la campana suma los pasos del menú.
    expect(campana()).not.toHaveAccessibleName(/4/);
  });

  it("Sin novedades la campana no lleva número", async () => {
    const { de } = abrir({ usuario: profesor901, fragmento: "#/secciones", secciones: TRES_PENDIENTES, rutas: rutaDeAvisos(AVISOS_VACIOS) });
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(1));
    await waitFor(() => expect(entradaDelMenu().querySelector("[data-conteo]")?.textContent).toBe("3"));
    expect(numeroDeLaCampana()).toBeNull();
    expect(campana()).toHaveAccessibleName("Avisos");
    // Lo que no debe pasar: un cero a la vista.
    expect(campana().textContent).not.toMatch(/\d/);
  });

  it.each([404, 500])("Una falla de la ruta 34 no tapa la pantalla ni inventa un cero", async (estado) => {
    const { de } = abrir({ usuario: profesor902, fragmento: "#/secciones", secciones: [sinExport("999001/902")], rutas: rutaDeAvisos(errorJson(estado, "Falla inventada.")) });
    await esperarTitulo("Mis secciones");
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(1));
    expect(await screen.findByText(/sección 902/)).toBeInTheDocument();
    expect(numeroDeLaCampana()).toBeNull();
    expect(campana()).toHaveAccessibleName("Avisos");
    // Lo que no debe pasar: un mensaje de error en la cabecera o un cero.
    const cabecera = screen.getByRole("banner");
    expect(within(cabecera).queryByRole("alert")).toBeNull();
    expect(cabecera.textContent).not.toContain("Falla inventada.");
    expect(campana().textContent).not.toMatch(/\d/);
  });

  it("La ruta 34 se pide al llegar, al volver a la pestaña y al abrir el panel, y no por reloj", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const pis = ["1.1"];
    const analisis = analisisDe("999002/901", pis, { pis });
    let declaro = false;
    const { de } = abrirP4({
      usuario: profesor901,
      seccion: "999002/901",
      secciones: () => respuestaJson(200, [declaro ? declarada("999002/901") : publicada("999002/901")]),
      analisis: { 601: analisis },
      rutas: {
        ...rutaDeAvisos(AVISOS_VACIOS),
        "POST /api/cargas/601/mejora/declaracion": () => {
          declaro = true;
          return respuestaJson(201, declaracionDe(analisis.datos, textosDe(pis)));
        },
        "PUT /api/cargas/601/mejora/borrador": () => respuestaJson(200, analisis.mejora.borrador),
      },
    });
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(1));
    await act(async () => {
      vi.advanceTimersByTime(30 * 60 * 1000);
    });
    expect(de("GET", "/api/avisos")).toHaveLength(1);
    // Volver a ver la pestaña.
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(2));
    // Abrir el panel.
    fireEvent.click(campana());
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(3));
    fireEvent.keyDown(document, { key: "Escape" });
    // Declarar el R-17.
    const declarar = await screen.findByRole("button", { name: "Guardar declaración" });
    await waitFor(() => expect(declarar).toBeEnabled());
    fireEvent.click(declarar);
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(4));
    await act(async () => {
      vi.advanceTimersByTime(30 * 60 * 1000);
    });
    // Lo que no debe pasar: una consulta por reloj.
    expect(de("GET", "/api/avisos")).toHaveLength(4);
  });

  it("La respuesta tardía de otra sesión se descarta", async () => {
    const primera = tardia<Response>();
    let pedidos = 0;
    let sesion = profesor902;
    const { de } = abrir({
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
        "GET /api/avisos": () => {
          pedidos += 1;
          return pedidos === 1 ? primera.promesa : respuestaJson(200, AVISOS_VACIOS);
        },
      },
    });
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(1));
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: "Salir" }));
    fireEvent.change(await screen.findByLabelText(/correo/i, { selector: "input" }), { target: { value: profesor901.correo } });
    fireEvent.change(screen.getByLabelText(/^Contraseña/), { target: { value: "Frase-larga-de-ejemplo-2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    await esperarP13();
    await waitFor(() => expect(de("GET", "/api/avisos")).toHaveLength(2));
    await act(async () => {
      primera.soltar(respuestaJson(200, avisosCon({ recordatorios: [recordatorioDe("999001/902", 14), recordatorioDe("999001/903", 15)] })));
      await Promise.resolve();
    });
    expect(screen.getByRole("banner").textContent).toContain(profesor901.correo);
    // Lo que no debe pasar: la campana de profesor.901 cuenta los recordatorios de profesor.902.
    expect(numeroDeLaCampana()).toBeNull();
    expect(campana()).toHaveAccessibleName("Avisos");
  });
});
