// Escenarios @delegado_a_vitest de US-285 en specs/022-r18-oficial/aceptacion/p12_ayuda_y_analisis.feature del Back (T354). Cada «it»
// lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. Solo datos inventados.
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrirAnalisis,
  accion,
  borradorClasificado,
  borradorDe,
  botonDeclarar,
  causa,
  declaraEl,
  DESACTUALIZADA,
  DESCARGA,
  DECLARAR,
  entradasDeLaAyuda,
  esperarFormulario,
  LISTAS,
  respuestaJson,
  TRES_LISTAS,
} from "./analisis_comun";
import { cursoCon, DECLARACION_AL_DIA, listaLa, pendiente } from "./comun";

const CAUSA = "El tema se dictó con retraso.";
const ACCION = "Adelantar el tema.";
const DECLARADO_1530 = { declarada_en: "2026-12-10T20:30:00Z", indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA, accion: ACCION, ...LISTAS }] };
const DESACTUALIZADO = { ...TRES_LISTAS, declaracion: DECLARADO_1530, desactualizada: true, borrador: borradorClasificado(2, CAUSA, ACCION) };
const libro = () => new Response("PK", { status: 200 });

describe("US-285 · El análisis desactualizado", () => {
  it("Un análisis desactualizado se avisa, conserva los textos y quita la descarga", async () => {
    abrirAnalisis(DESACTUALIZADO, { r22: libro });
    const aviso = await screen.findByText(DESACTUALIZADA);
    expect(aviso.closest("[role='status']")).not.toBeNull();
    await esperarFormulario();
    expect(causa()).toHaveValue(CAUSA);
    expect(accion()).toHaveValue(ACCION);
    // La ayuda muestra lo que declara hoy cada sección.
    expect(entradasDeLaAyuda().map((e) => e.getAttribute("data-seccion"))).toEqual(["901", "902", "903"]);
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
    expect(screen.getByRole("button", { name: DECLARAR })).toBeEnabled();
    // El aviso no nombra la causa: la ruta 29 trae un solo campo.
    expect(aviso.textContent).toBe(DESACTUALIZADA);
  });

  it("Declarar de nuevo quita el aviso y vuelve a ofrecer la descarga", async () => {
    // «La ruta 29 simulada responde después con desactualizada falso»: hasta el 201 trae el análisis desactualizado y desde entonces, al día.
    let declarado = false;
    const alDia = { ...DESACTUALIZADO, desactualizada: false, declaracion: { ...DECLARADO_1530, declarada_en: "2026-12-10T21:00:00Z" } };
    const declara = declaraEl("2026-12-10T21:00:00Z");
    const api = abrirAnalisis(
      () => respuestaJson(200, declarado ? alDia : DESACTUALIZADO),
      {
        post: (url, init) => {
          declarado = true;
          return declara(url, init);
        },
        r22: libro,
      },
    );
    await screen.findByText(DESACTUALIZADA);
    await esperarFormulario();
    fireEvent.click(botonDeclarar());
    expect(await screen.findByText("Declarado el 10/12/2026 16:00")).toBeInTheDocument();
    expect(declarado).toBe(true);
    expect(screen.queryByText(DESACTUALIZADA)).toBeNull();
    expect(await screen.findByRole("button", { name: DESCARGA })).toBeEnabled();
    // T353: P12 cambia su estado con el 201. El paso del .feature describe lo que responde la simulada, no una segunda petición; si
    // P12 la hiciera, la pantalla diría lo mismo, y la enmienda de ese paso es del líder.
    expect(api.r29()).toHaveLength(1);
  });

  it("Un R-17 que deja de estar listo vuelve a P12 al estado de pendientes", async () => {
    const curso = cursoCon([listaLa("901"), listaLa("902"), pendiente("903", "DECLARACION_PENDIENTE")], { declaracion: DECLARADO_1530, desactualizada: true });
    abrirAnalisis(curso, { r22: libro });
    expect(await screen.findByText("2 de 3 secciones con R-17 listo.")).toBeInTheDocument();
    const fila = screen.getAllByRole("row").find((f) => within(f).queryByText("903") !== null)!;
    expect(fila).toHaveTextContent("Declaración pendiente.");
    expect(screen.queryByRole("button", { name: DECLARAR })).toBeNull();
    expect(screen.queryByRole("button", { name: DESCARGA })).toBeNull();
    // El estado de pendientes manda sobre el aviso de desactualizado.
    expect(screen.queryByText(DESACTUALIZADA)).toBeNull();
    expect(screen.queryAllByRole("textbox")).toEqual([]);
  });

  const alDia = [
    ["el análisis declarado el 2026-12-10 a las 15:30", { ...TRES_LISTAS, declaracion: DECLARADO_1530, desactualizada: false, borrador: borradorClasificado(2, CAUSA, ACCION) }],
    ["el borrador del análisis y ninguna declaración", { ...TRES_LISTAS, declaracion: null, desactualizada: false, borrador: borradorDe(1, CAUSA, null) }],
  ] as const;
  it.each(alDia)("Con el análisis al día o sin declarar P12 no muestra el aviso (%s)", async (_estado, curso) => {
    abrirAnalisis(curso, { r22: libro });
    await esperarFormulario();
    expect(screen.queryByText(DESACTUALIZADA)).toBeNull();
    expect(screen.queryByText(/quedó desactualizado/)).toBeNull();
  });

  it("Una cuenta sin permiso no ve el aviso de desactualizado, que pide declarar de nuevo", async () => {
    abrirAnalisis({ ...DESACTUALIZADO, puede_editar: false, declaracion: DECLARACION_AL_DIA });
    await screen.findByRole("list", { name: "Lo declarado por cada sección del PI 5.1" });
    expect(screen.queryByText(DESACTUALIZADA)).toBeNull();
    expect(screen.queryByRole("button", { name: DECLARAR })).toBeNull();
  });
});
