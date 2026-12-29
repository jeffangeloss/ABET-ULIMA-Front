import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Avance } from "../../src/pantallas/Avance";
import type { Avance as RespuestaAvance, SeccionDeAvance } from "../../src/servicios/tipos";
import { json, quitarGuardado, simularApi, simularGuardado, type Guardado } from "../ayudas";
import { usuarioCoordinacionCurso } from "../respuestas";

// Escenarios @delegado_a_vitest de US-318 enmendados el 2026-12-15 (FR-269 a FR-271, AD-412 y AD-413) y el 2026-12-18 (spec 025,
// AD-476 y J-215: se retira el botón bajo el error y la salida es el botón fijo de la cabecera de la tarjeta, FR-347) en
// specs/024-entregables-por-so/aceptacion/pantalla_zip_por_so_en_p7.feature del Back: el .zip por SO no se guarda sin el R-18 del
// curso. Cada «it» lleva el título del escenario. Datos inventados; los textos esperados están escritos a mano.

const RESIDUOS = { codigo: "450010", nombre: "Gestión Sostenible de Residuos" };
const LISTO = { listo: true, motivo: null, provisional: false } as const;
const BLOQUE = "450010 Gestión Sostenible de Residuos";
const VER_R18 = "Ver el R-18 del curso";
const AYUDA_INICIAL = "Cada .zip trae el R-18 de su SO, así que el análisis del curso debe estar declarado antes de descargarlo. ";

const SIN_R18 = (so: number) =>
  `El .zip del SO ${so} llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.`;

function seccion(id: number, numero: string, cargaId: number): SeccionDeAvance {
  return { seccion_id: id, asignatura: RESIDUOS, numero, etapa: "PUBLICADA", carga_id: cargaId, r17: LISTO, so: [2, 5] };
}

const AVANCE: RespuestaAvance = {
  periodo: "2026-2",
  conteo: { secciones: 2, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 },
  secciones: [seccion(41, "410", 51), seccion(42, "412", 52)],
};

function respuesta(estado: number, detalle: string, r18: string | null): Response {
  const cabeceras: Record<string, string> = { "content-type": "application/json" };
  if (r18 !== null) cabeceras["x-abet-r18"] = r18;
  return new Response(JSON.stringify({ detail: detalle }), { status: estado, headers: cabeceras });
}

function zip(r18: string | null): Response {
  const cabeceras: Record<string, string> = {
    "content-type": "application/zip",
    "content-disposition": 'attachment; filename="R017_450010_2026-2_SO2.zip"',
  };
  if (r18 !== null) cabeceras["x-abet-r18"] = r18;
  return new Response("PK-inventado", { status: 200, headers: cabeceras });
}

function simular(zipDe: () => Response) {
  const { falso } = simularApi({ "GET /api/avance?periodo=2026-2": json(200, AVANCE) });
  const base = falso.getMockImplementation()!;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
      String(entrada).startsWith("/api/resumen-curso/r17.zip") ? zipDe() : base(entrada, init),
    ),
  );
}

let guardados: Guardado[] = [];

beforeEach(() => {
  guardados = [];
  simularGuardado(guardados);
});

afterEach(() => {
  quitarGuardado();
});

async function abrir(alVerR18 = vi.fn()) {
  render(<Avance usuario={usuarioCoordinacionCurso} periodo="2026-2" alVerCarga={vi.fn()} alVerR18={alVerR18} />);
  const region = await screen.findByRole("region", { name: BLOQUE });
  // Spec 028. El .zip ya va después del esqueleto de la ruta 36 y pasa arriba solo con la tabla de hoy: se espera a que termine.
  await waitFor(() => expect(region.querySelector("[data-forma='p7-filas']")).toBeNull());
  const curso = within(region);
  return { curso, alVerR18, u: userEvent.setup() };
}

const boton = (curso: ReturnType<typeof within>, so: number) => curso.getByRole("button", { name: `Descargar el .zip del SO ${so}` });
/** Cambio del 2026-12-18 (AD-476): la tarjeta trae exactamente un «Ver el R-18 del curso», el de su cabecera (FR-347). */
const unoEnLaCabecera = (curso: ReturnType<typeof within>) => {
  const ver = curso.getAllByRole("button", { name: VER_R18 });
  expect(ver).toHaveLength(1);
  // Es el de la cabecera: su descripción es el h2 del curso, como sus vecinos (FR-347).
  expect(ver[0]).toHaveAccessibleDescription(BLOQUE);
  return ver[0];
};

const SIN_DECLARAR = "El .zip del SO 2 necesita el R-18 del curso. Falta declarar el análisis del curso. Declárelo en la página del R-18 antes de descargar.";
const DESACTUALIZADO = "El .zip del SO 5 necesita el R-18 del curso. El análisis del curso quedó desactualizado. Declárelo de nuevo antes de descargar el R-18.";
const PENDIENTES =
  "El .zip del SO 2 necesita el R-18 del curso. Faltan R-17 del curso en el periodo (completos 1 de 2). El R-18 se arma cuando todos están completos.";
const MAS_DE_SEIS = "El .zip del SO 2 necesita el R-18 del curso. El curso mide 7 PI y el R-18 admite hasta 6.";

describe("US-318 · P7 no guarda un .zip por SO sin el R-18", () => {
  // Cambio del 2026-12-18 (spec 025, AD-476 y J-215). Antes el título era «Un rechazo del R-18 muestra su motivo y, si falta declarar,
  // ofrece ver el R-18 del curso», con un botón bajo el error. Ahora ningún código suma ese botón y la tarjeta conserva el de su cabecera.
  it.each([
    [2, 409, "SIN_DECLARAR", SIN_DECLARAR],
    [5, 409, "DESACTUALIZADO", DESACTUALIZADO],
    [2, 409, "R17_PENDIENTES", PENDIENTES],
    [2, 422, "MAS_DE_SEIS_PI", MAS_DE_SEIS],
  ])("Con so el rechazo del R-18 muestra su motivo y la tarjeta conserva un solo botón al R-18 del curso", async (so, estado, codigo, detalle) => {
    simular(() => respuesta(estado, detalle, codigo));
    const { curso, u } = await abrir();
    unoEnLaCabecera(curso);
    await u.click(boton(curso, so));
    const alerta = await curso.findByRole("alert");
    expect(alerta).toHaveTextContent(detalle);
    expect(guardados).toEqual([]);
    const contenedor = boton(curso, so).parentElement!;
    expect(contenedor).toContainElement(alerta);
    expect(within(contenedor).queryByRole("button", { name: VER_R18 })).toBeNull();
    unoEnLaCabecera(curso);
  });

  // Cambio del 2026-12-18 (AD-476). Antes «"Ver el R-18 del curso" abre P12 del curso con el periodo de P7 y se usa con el teclado», con
  // el botón bajo el error. Ahora la salida del error es el botón de la cabecera de la misma tarjeta.
  it("Tras un rechazo sin declarar la salida al R-18 es el botón de la cabecera de la tarjeta y se usa con el teclado", async () => {
    simular(() => respuesta(409, SIN_DECLARAR, "SIN_DECLARAR"));
    const { curso, u, alVerR18 } = await abrir();
    await u.click(boton(curso, 2));
    expect(await curso.findByRole("alert")).toHaveTextContent(SIN_DECLARAR);
    // El error es del SO 2, y el SO 5 no muestra nada.
    expect(within(boton(curso, 5).parentElement!).queryByRole("alert")).toBeNull();
    const ver = unoEnLaCabecera(curso);
    expect(boton(curso, 2).parentElement!).not.toContainElement(ver);
    ver.focus();
    await u.keyboard("{Enter}");
    expect(alVerR18).toHaveBeenCalledExactlyOnceWith("450010");
  });

  // Cambio del 2026-12-18 (AD-476). Antes «Un 413 sin cabecera X-ABET-R18 no ofrece ver el R-18 del curso» y «Un 413 con X-ABET-R18 en
  // SIN_DECLARAR tampoco ofrece…». Ahora ningún código suma el botón bajo el error, y el de la cabecera sigue en su lugar.
  it.each([
    ["sin cabecera", null],
    ["con SIN_DECLARAR", "SIN_DECLARAR"],
  ])("Un 413 o un .zip con INCLUIDO conservan el botón fijo de la cabecera sin duplicarlo (413 %s)", async (_caso, cabecera) => {
    simular(() => respuesta(413, "El .zip del SO 2 supera el tamaño que el servidor puede entregar.", cabecera));
    const { curso, u } = await abrir();
    await u.click(boton(curso, 2));
    expect(await curso.findByRole("alert")).toHaveTextContent("El .zip del SO 2 supera el tamaño que el servidor puede entregar.");
    expect(within(boton(curso, 2).parentElement!).queryByRole("button", { name: VER_R18 })).toBeNull();
    unoEnLaCabecera(curso);
  });

  it("El error se limpia al pedir el .zip otra vez y el botón de la cabecera sigue", async () => {
    const pasos = [() => respuesta(409, SIN_DECLARAR, "SIN_DECLARAR"), () => zip("INCLUIDO")];
    simular(() => pasos.shift()!());
    const { curso, u } = await abrir();
    await u.click(boton(curso, 2));
    await curso.findByRole("alert");
    await u.click(boton(curso, 2));
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(curso.queryByRole("alert")).toBeNull();
    unoEnLaCabecera(curso);
  });

  // Cambio del 2026-12-18 (AD-476). Antes «Con so P7 guarda solo un 200 con la cabecera X-ABET-R18 en INCLUIDO», con la fila
  // SIN_DECLARAR que ofrecía el botón bajo el error. Ahora ninguna fila suma un segundo botón al R-18.
  it.each([["SIN_DECLARAR"], [null], ["R17_PENDIENTES"]])(
    "Con so P7 guarda solo un 200 con INCLUIDO y no suma un segundo botón al R-18 del curso (%s)",
    async (cabecera) => {
      simular(() => zip(cabecera));
      const { curso, u } = await abrir();
      await u.click(boton(curso, 2));
      expect(await curso.findByRole("alert")).toHaveTextContent(SIN_R18(2));
      expect(guardados).toEqual([]);
      expect(URL.createObjectURL).not.toHaveBeenCalled();
      unoEnLaCabecera(curso);
    },
  );

  it("Un 413 o un .zip con INCLUIDO conservan el botón fijo de la cabecera sin duplicarlo (INCLUIDO)", async () => {
    simular(() => zip("INCLUIDO"));
    const { curso, u } = await abrir();
    await u.click(boton(curso, 2));
    await waitFor(() => expect(guardados).toEqual([{ nombre: "R017_450010_2026-2_SO2.zip", href: "blob:inventado" }]));
    expect(curso.queryByRole("alert")).toBeNull();
    unoEnLaCabecera(curso);
  });

  it("La ayuda empieza con la condición del R-18", async () => {
    simular(() => zip("INCLUIDO"));
    const { curso } = await abrir();
    const ayuda = curso.getByText(/^Cada \.zip trae el R-18 de su SO/);
    expect(ayuda.textContent!.startsWith(AYUDA_INICIAL + "Suba cada .zip en el Portafolio de Medición")).toBe(true);
  });
});
