// conteo_del_menu.feature de la spec 025 (US-328), los escenarios @corte1 con @delegado_a_vitest. Solo datos inventados.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  abrir,
  ajena,
  analisisDe,
  constanciaDe,
  coordinacionCurso,
  cursoCon,
  declarada,
  entradaDelMenu,
  esperarP13,
  listaLa,
  pendiente,
  profesor901,
  profesor999002,
  publicada,
  respuestaJson,
  sinExport,
  conCambios,
  avanceConR17,
  cursoDeclarado,
  direccionAmb,
  R17_LISTO,
  sinDescargar,
  superaDeclarada,
  tarjeta,
  type Analisis,
} from "./comun";

/** El número del conteo dentro del botón, o null si no hay. */
const numero = () => entradaDelMenu().querySelector("[data-conteo]");

/** Las rutas de P4 de la carga 601: la constancia, la 13, la 14 y, si se da, la declaración. */
function rutasDeP4(a: Analisis, extra: Record<string, (url: URL, init: RequestInit | undefined) => Response> = {}) {
  return {
    "GET /api/cargas/601": respuestaJson(200, constanciaDe("999002/901")),
    "GET /api/cargas/601/indicadores": respuestaJson(200, a.datos),
    "GET /api/cargas/601/mejora": respuestaJson(200, a.mejora),
    ...extra,
  };
}

describe("El conteo del menú", () => {
  it("Dos secciones pendientes dan un conteo de 2", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901"), publicada("999002/901")], analisis: { 601: analisisDe("999002/901", ["1.1", "2.1"]) } });
    await esperarP13();
    await waitFor(() => expect(numero()?.textContent).toBe("2"));
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 2 pendientes");
  });

  it("Con un pendiente el nombre accesible va en singular", async () => {
    abrir({ usuario: profesor999002, secciones: [sinExport("999002/901")] });
    await esperarP13();
    await waitFor(() => expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 1 pendiente"));
    expect(numero()?.textContent).toBe("1");
  });

  it("Un R-17 declarado sin cambios y un R-18 que espera no suman", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(sinExport("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]) },
    });
    await screen.findByText("Por ahora no le toca nada.");
    expect(numero()).toBeNull();
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
  });

  it("Declarar en P4 baja el conteo sin recargar", async () => {
    let declarado = false;
    const completa = analisisDe("999002/901", ["1.1", "2.1"]);
    const { de } = abrir({
      usuario: profesor901,
      secciones: () => respuestaJson(200, [sinExport("999001/901"), declarado ? declarada("999002/901") : publicada("999002/901")]),
      analisis: { 601: completa },
      fragmento: "#/cargas/601",
      rutas: rutasDeP4(completa, {
        "POST /api/cargas/601/mejora/declaracion": () => {
          declarado = true;
          return respuestaJson(201, { declarada_en: "2026-12-17T10:00:00-05:00", indicadores: completa.mejora.borrador!.indicadores.map((r) => ({ ...r, estado: "PROPUESTA" })) });
        },
      }),
    });
    await waitFor(() => expect(numero()?.textContent).toBe("2"));
    await userEvent.click(await screen.findByRole("button", { name: "Guardar declaración" }));
    await waitFor(() => expect(numero()?.textContent).toBe("1"));
    expect(screen.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeInTheDocument();
    expect(de("GET", "/api/sesion")).toHaveLength(1);
  });

  it("El primer guardado que deja cambios sin declarar sube el conteo", async () => {
    let guardado = false;
    const declaradaSinCambios = analisisDe("999002/901", ["1.1", "2.1"], { declarada: true });
    abrir({
      usuario: profesor999002,
      secciones: () => respuestaJson(200, [guardado ? conCambios("999002/901") : declarada("999002/901")]),
      fragmento: "#/cargas/601",
      rutas: rutasDeP4(declaradaSinCambios, {
        "PUT /api/cargas/601/mejora/borrador": () => {
          guardado = true;
          return respuestaJson(200, { version: 4, actualizado_en: "2026-12-17T10:00:00-05:00" });
        },
      }),
    });
    const causa = (await screen.findAllByRole("textbox", { name: "Causa probable" }))[0];
    await waitFor(() => expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso"));
    fireEvent.change(causa, { target: { value: "Causa corregida e inventada." } });
    fireEvent.blur(causa);
    await waitFor(() => expect(numero()?.textContent).toBe("1"));
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
  });

  it("El conteo no es una región viva propia", async () => {
    abrir({ usuario: profesor901, secciones: [sinExport("999001/901")] });
    await esperarP13();
    await waitFor(() => expect(numero()).not.toBeNull());
    expect(numero()).toHaveAttribute("aria-hidden", "true");
    for (const nodo of [entradaDelMenu(), numero()!]) {
      expect(nodo).not.toHaveAttribute("role", "status");
      expect(nodo).not.toHaveAttribute("aria-live");
    }
    expect(within(entradaDelMenu()).queryAllByRole("status")).toHaveLength(0);
    // FR-289: ancho fijo, igual con 1 y con 2 cifras (el humo midió 184,95 y 188,03 px con min-w-6 y px-1).
    expect(numero()!.className).toMatch(/\bw-7\b/);
    expect(numero()!.className).not.toMatch(/\b(min-w-\S+|px-\S+)\b/);
    expect(numero()!.className).toMatch(/\btabular-nums\b/);
  });

  // AD-488. Los R-18 que la carrera solo ve y descarga no son órdenes y no suman.
  it("Un R-18 que la carrera solo ve y descarga no suma al conteo", async () => {
    abrir({
      usuario: direccionAmb,
      avance: avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["PUBLICADA", R17_LISTO], "999001/903": ["PUBLICADA", R17_LISTO] }),
      cursos: { "999001": cursoDeclarado(["901", "902", "903"], false) },
    });
    // La tarjeta de la carrera existe, así que el R-18 está declarado y sin descargar, y aun así el menú no cuenta nada.
    await tarjeta();
    await waitFor(() => expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso"));
    await new Promise((r) => setTimeout(r, 30));
    expect(numero()).toBeNull();
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
  });

  it("El paso 4 propio sin descargar suma al conteo, y la sección que supera la plantilla no", async () => {
    abrir({ usuario: profesor901, secciones: [sinDescargar("999001/901"), superaDeclarada("999002/901")] });
    await esperarP13();
    await waitFor(() => expect(numero()?.textContent).toBe("1"));
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso, 1 pendiente");
  });

  it("El R-18 propio declarado y sin descargar suma al conteo", async () => {
    abrir({
      usuario: coordinacionCurso(["999001"], false),
      secciones: [ajena(declarada("999001/901")), ajena(declarada("999001/902")), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoDeclarado(["901", "902", "903"], false) },
    });
    await esperarP13();
    await waitFor(() => expect(numero()?.textContent).toBe("1"));
  });
});
