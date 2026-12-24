// r18_desde_p7.feature de la enmienda del 2026-12-18 de la spec 025 (US-382, FR-347, AD-476 y AD-477). Cada tarjeta de curso de P7
// lleva un botón fijo «Ver el R-18 del curso», tercero del grupo de su cabecera, en todos los estados y sin pedir la ruta 29 hasta que
// se pulsa. El escenario de 375, 1100 y 1920 px es el humo de e2e/ancho_estable.spec.ts. Solo datos inventados.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { botonSecundario } from "../../src/componentes/estilos";
import type { Avance, SeccionDeAvance, Usuario } from "../../src/servicios/tipos";
import { cursoCon, direccionAmb, listaLa, marcasAhora, abrir, PERIODO, coordinacionCurso } from "./comun";

const VER_R18 = "Ver el R-18 del curso";
const LISTO = { listo: true, motivo: null, provisional: false } as const;
const PENDIENTE = { listo: false, motivo: "DECLARACION_PENDIENTE", provisional: false } as const;
const CURSOS = { "999001": "Curso de prueba R-18", "999002": "Curso de prueba de una sección" } as const;

/** Una sección de la ruta 17 del curso, publicada, con su R-17 y sus SO (spec 024). */
function fila(codigo: keyof typeof CURSOS, id: number, numero: string, r17: SeccionDeAvance["r17"], so: number[] = [1, 2]): SeccionDeAvance {
  return { seccion_id: id, asignatura: { codigo, nombre: CURSOS[codigo] }, numero, etapa: "PUBLICADA", carga_id: 500 + id, r17, so };
}

function avanceDe(secciones: SeccionDeAvance[]): Avance {
  const conteo = { secciones: secciones.length, PUBLICADA: secciones.length, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 };
  return { periodo: PERIODO, conteo, secciones };
}

/** En espera: ninguna sección tiene R-17 listo. Pendiente: todas listas y el R-18 por escribir. Declarado: todas listas, sin so. */
const ESTADOS = {
  "en espera": avanceDe([fila("999001", 1, "901", PENDIENTE), fila("999001", 2, "902", PENDIENTE)]),
  pendiente: avanceDe([fila("999001", 1, "901", LISTO), fila("999001", 2, "902", PENDIENTE)]),
  declarado: avanceDe([fila("999001", 1, "901", LISTO), fila("999001", 2, "902", LISTO)]),
};

const coordinacionQueNoDicta = coordinacionCurso(["999001"], false);
const tarjetaDe = async (codigo: keyof typeof CURSOS) => {
  const region = await screen.findByRole("region", { name: `${codigo} ${CURSOS[codigo]}` });
  // Spec 028. El esqueleto de las filas de la ruta 36 se espera: el .zip ya va después de él y pasa arriba solo con la tabla de hoy.
  await waitFor(() => expect(region.querySelector("[data-forma='p7-filas']")).toBeNull());
  return region;
};

function abrirP7(usuario: Usuario, avance: Avance, rutas: Parameters<typeof abrir>[0]["rutas"] = {}) {
  return abrir({ usuario, avance, fragmento: "#/avance", cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) }, rutas });
}

describe("US-382 · Un botón fijo al R-18 en cada tarjeta de curso de «Avance del registro»", () => {
  it.each(Object.keys(ESTADOS) as (keyof typeof ESTADOS)[])("La cabecera de cada tarjeta de P7 trae un solo botón al R-18 en cualquier estado del curso (%s)", async (estado) => {
    abrirP7(coordinacionQueNoDicta, ESTADOS[estado]);
    const tarjeta = await tarjetaDe("999001");
    const cabecera = within(tarjeta).getAllByRole("button").slice(0, 3);
    expect(cabecera.map((b) => b.textContent)).toEqual(["Ver el resumen del curso", "Ver el histórico por profesor", VER_R18]);
    const ver = within(tarjeta).getAllByRole("button", { name: VER_R18 });
    expect(ver).toHaveLength(1);
    // Misma clase que sus dos vecinos y descripción hacia el h2 del curso.
    expect(ver[0].className).toBe(botonSecundario);
    const h2 = within(tarjeta).getByRole("heading", { level: 2 });
    expect(ver[0]).toHaveAttribute("aria-describedby", h2.id);
    expect(ver[0]).toHaveAccessibleDescription("999001 Curso de prueba R-18");
  });

  it("El botón fijo de P7 no pide la ruta 29 hasta que se pulsa y abre P12 del curso", async () => {
    const api = abrirP7(coordinacionQueNoDicta, ESTADOS.pendiente);
    const tarjeta = await tarjetaDe("999001");
    const ver = within(tarjeta).getByRole("button", { name: VER_R18 });
    // Desde la entrega 2 el menú cuenta el R-18 propio sin descargar (AD-488), así que la ruta 29 del curso la pide el conteo del menú, una
    // sola vez, y no el botón: pulsarlo no suma un pedido hasta que P12 se abre.
    await waitFor(() => expect(api.r29().length).toBeLessThanOrEqual(1));
    expect(api.r29().filter((l) => l.asignatura !== "999001")).toHaveLength(0);
    await userEvent.click(ver);
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/r18?asignatura=999001");
    await waitFor(() => expect(api.r29().length).toBeGreaterThanOrEqual(1));
    expect(api.r29().every((l) => l.asignatura === "999001" && l.periodo === PERIODO)).toBe(true);
  });

  it("El botón fijo de P7 se alcanza con Tab y se pulsa con Enter", async () => {
    abrirP7(coordinacionQueNoDicta, ESTADOS["en espera"]);
    const tarjeta = await tarjetaDe("999001");
    // El foco recorre la cabecera en este orden: resumen, histórico y R-18.
    const resumen = within(tarjeta).getByRole("button", { name: "Ver el resumen del curso" });
    resumen.focus();
    await userEvent.tab();
    expect(within(tarjeta).getByRole("button", { name: "Ver el histórico por profesor" })).toHaveFocus();
    await userEvent.tab();
    expect(within(tarjeta).getByRole("button", { name: VER_R18 })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
  });

  it.each([
    ["SIN_DECLARAR", "El .zip del SO 1 necesita el R-18 del curso. Falta declarar el análisis del curso. Declárelo en la página del R-18 antes de descargar."],
    ["DESACTUALIZADO", "El .zip del SO 1 necesita el R-18 del curso. El análisis del curso quedó desactualizado. Declárelo de nuevo antes de descargar el R-18."],
  ])("Un rechazo del R-18 del .zip deja un solo botón al R-18 en la tarjeta (%s)", async (codigo, detalle) => {
    abrirP7(coordinacionQueNoDicta, ESTADOS.declarado, {
      "GET /api/resumen-curso/r17.zip": new Response(JSON.stringify({ detail: detalle }), {
        status: 409,
        headers: { "content-type": "application/json", "x-abet-r18": codigo },
      }),
    });
    const tarjeta = await tarjetaDe("999001");
    await userEvent.click(within(tarjeta).getByRole("button", { name: "Descargar el .zip del SO 1" }));
    expect(await within(tarjeta).findByRole("alert")).toHaveTextContent(detalle);
    expect(within(tarjeta).getAllByRole("button", { name: VER_R18 })).toHaveLength(1);
  });

  it("La coordinación de la carrera ve el botón fijo y abre P12 en lectura", async () => {
    const dosCursos = avanceDe([fila("999001", 1, "901", LISTO), fila("999002", 3, "901", LISTO)]);
    abrir({
      usuario: direccionAmb,
      avance: dosCursos,
      fragmento: "#/avance",
      cursos: { "999002": cursoCon([listaLa("901")], { asignatura: "999002", puede_editar: false }) },
    });
    for (const codigo of ["999001", "999002"] as const) {
      expect(within(await tarjetaDe(codigo)).getAllByRole("button", { name: VER_R18 })).toHaveLength(1);
    }
    await userEvent.click(within(await tarjetaDe("999002")).getByRole("button", { name: VER_R18 }));
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    await screen.findByText(/sección con R-17 listo\./);
    expect(marcasAhora()).toHaveLength(0);
    expect(screen.queryAllByRole("textbox", { hidden: true })).toHaveLength(0);
  });

  it("Avance del registro no muestra ninguna marca Ahora con el botón fijo", async () => {
    abrirP7(coordinacionQueNoDicta, ESTADOS.pendiente);
    await tarjetaDe("999001");
    expect(marcasAhora()).toHaveLength(0);
    expect(screen.getByRole("main").textContent).not.toMatch(/\bAhora\b/);
  });

  it("Límite escrito: con «Mostrar solo las secciones que faltan», el curso con todo listo y su botón se ocultan", async () => {
    abrirP7(coordinacionQueNoDicta, ESTADOS.declarado);
    await tarjetaDe("999001");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Mostrar solo las secciones que faltan" }));
    expect(screen.queryByRole("region", { name: "999001 Curso de prueba R-18" })).toBeNull();
    expect(screen.queryByRole("button", { name: VER_R18 })).toBeNull();
  });
});
