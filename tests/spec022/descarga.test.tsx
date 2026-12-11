// Escenarios @delegado_a_vitest de US-286 en specs/022-r18-oficial/aceptacion/p12_entrada_y_estados.feature del Back (T353). Cada
// «it» lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. La ruta 22 es la simulada de
// siempre y responde un libro inventado. Las pruebas de foco siguen la lección del repositorio: el foco se comprueba con waitFor
// después de un findBy, y jsdom no quita el foco de un control deshabilitado, así que la prueba lo suelta a mano.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  abrirApp,
  abrirP12,
  cursoCon,
  cursoDescargable,
  DECLARACION_AL_DIA,
  errorJson,
  guardados,
  libro,
  listaLa,
  MSG_NO_RESPONDE,
  NOMBRE_OFICIAL,
  observarGuardado,
  pendiente,
  respuestaJson,
  RUTA_22,
  tardia,
  usuarioCoordinacionDelCurso,
} from "./comun";

const BOTON = "Descargar el R-18";
const PREPARANDO = "Preparando el R-18…";

observarGuardado();

const region = () => document.querySelector("[data-componente='estado-r18']") as HTMLElement | null;

/** P12 de 999001 con el análisis al día, y el botón ya a la vista. */
async function abrirDescargable(r22: Parameters<typeof abrirP12>[1] extends infer O ? (O extends { r22?: infer R } ? R : never) : never) {
  const api = abrirP12(cursoDescargable, { r22 });
  const boton = await screen.findByRole("button", { name: BOTON });
  return { ...api, boton };
}

describe("US-286 · Descargar el R-18 oficial desde P12", () => {
  it("La descarga prepara el libro y lo guarda con el nombre oficial", async () => {
    const { promesa, soltar } = tardia<Response>();
    const { boton, r22 } = await abrirDescargable(() => promesa);
    // La región de estado ya está dibujada y vacía antes de pulsar, para que el cambio llegue al lector de pantalla.
    const estado = region()!;
    expect(estado).toHaveAttribute("role", "status");
    expect(estado.textContent).toBe("");
    await userEvent.click(boton);
    await waitFor(() => expect(boton).toHaveTextContent(PREPARANDO));
    expect(boton).toBeDisabled();
    // Es la misma región de antes, no una nueva, y dice lo mismo que el botón.
    expect(region()).toBe(estado);
    expect(estado.textContent).toBe(PREPARANDO);
    // Un segundo clic no envía otra petición.
    await userEvent.click(boton);
    expect(r22()).toHaveLength(1);
    soltar(libro());
    await waitFor(() => expect(boton).toBeEnabled());
    expect(r22()).toHaveLength(1);
    expect(r22()[0]).toMatchObject({ periodo: "2026-2", asignatura: "999001", url: RUTA_22 });
    expect((r22()[0].init?.method ?? "GET").toUpperCase()).toBe("GET");
    expect(guardados.map((g) => g.nombre)).toEqual([NOMBRE_OFICIAL]);
    expect(boton).toHaveTextContent(BOTON);
    expect(estado.textContent).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Un nombre que no cumple el patrón se reemplaza por el nombre por defecto sin la marca de propuesta", async () => {
    const { boton } = await abrirDescargable(() => libro("../R018 raro.xlsx"));
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(guardados[0].nombre).toBe("R018_999001_2026-2.xlsx");
    expect(guardados[0].nombre).not.toMatch(/_PROPUESTA\.xlsx$/);
  });

  it("Sin Content-Disposition el archivo se guarda con el nombre por defecto", async () => {
    const { boton } = await abrirDescargable(() => libro(null));
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(guardados[0].nombre).toBe("R018_999001_2026-2.xlsx");
  });

  it("El nombre con el sufijo provisional del Back se guarda tal cual", async () => {
    const { boton } = await abrirDescargable(() => libro("R018_999001_2026-2_PROVISIONAL.xlsx"));
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(guardados[0].nombre).toBe("R018_999001_2026-2_PROVISIONAL.xlsx");
  });

  it.each([
    { estado: 409, detail: "Faltan R-17 del curso en el periodo (completos 2 de 3). El R-18 se arma cuando todos están completos." },
    { estado: 422, detail: "El curso mide 7 PI y el R-18 admite hasta 6." },
    { estado: 403, detail: "Esta página es de la Coordinación." },
  ])("Un error de la ruta 22 se escribe debajo del botón con el detail de la API ($estado)", async ({ estado, detail }) => {
    const { boton } = await abrirDescargable(() => errorJson(estado, detail));
    await userEvent.click(boton);
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(detail);
    // Debajo del botón, en el mismo bloque.
    expect(boton.compareDocumentPosition(alerta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(boton.parentElement).toContainElement(alerta);
    expect(boton).toBeEnabled();
    expect(boton).toHaveTextContent(BOTON);
    expect(region()!.textContent).toBe("");
    expect(guardados).toEqual([]);
  });

  it("Una respuesta que no es un libro de Excel no se entrega como archivo", async () => {
    const { boton } = await abrirDescargable(() => libro(NOMBRE_OFICIAL, "text/html"));
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_RESPONDE);
    expect(guardados).toEqual([]);
    expect(boton).toBeEnabled();
    expect(document.body.textContent).not.toMatch(/undefined|NaN|null/);
  });

  it("Sin respuesta de la ruta 22 P12 lo dice debajo del botón y no inventa un archivo", async () => {
    const { boton } = await abrirDescargable(() => {
      throw new TypeError("sin red");
    });
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toHaveTextContent(MSG_NO_RESPONDE);
    expect(boton).toBeEnabled();
    expect(guardados).toEqual([]);
  });

  it("un error anterior desaparece al pulsar otra vez y no deja un archivo a medias", async () => {
    let intento = 0;
    const { boton } = await abrirDescargable(() => (++intento === 1 ? errorJson(409, "Faltan R-17 del curso en el periodo (completos 2 de 3). El R-18 se arma cuando todos están completos.") : libro()));
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(guardados).toEqual([]);
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    {
      estado: "listo falso, con la sección 903 en DECLARACION_PENDIENTE",
      curso: cursoCon([listaLa("901"), listaLa("902"), pendiente("903", "DECLARACION_PENDIENTE")], { declaracion: DECLARACION_AL_DIA }),
    },
    {
      estado: "listo verdadero, sin declaración vigente y con solo un borrador del análisis del curso",
      curso: cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], {
        declaracion: null,
        borrador: { version: 2, actualizado_en: "2026-12-10T19:32:00Z", indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: "Un texto.", accion: null }] },
      }),
    },
    {
      estado: "listo verdadero, con declaración vigente y desactualizada verdadero",
      curso: cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { declaracion: DECLARACION_AL_DIA, desactualizada: true }),
    },
    {
      estado: "listo falso, con bloqueo REGLAS_DISTINTAS y las tres secciones con el R-17 listo",
      curso: cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { listo: false, bloqueo: "REGLAS_DISTINTAS", declaracion: DECLARACION_AL_DIA }),
    },
    {
      estado: "listo falso, con bloqueo MAS_DE_44_SECCIONES y las 45 secciones con el R-17 listo",
      curso: cursoCon(Array.from({ length: 45 }, (_, i) => listaLa(String(901 + i))), { listo: false, bloqueo: "MAS_DE_44_SECCIONES", declaracion: DECLARACION_AL_DIA }),
    },
  ])("P12 no ofrece la descarga cuando la ruta 22 no respondería 200 ($estado)", async ({ curso }) => {
    const { r22 } = abrirP12(curso, { r22: () => libro() });
    await screen.findByText(/secciones con R-17 listo\.$|^Ninguna sección/);
    expect(screen.queryByRole("button", { name: BOTON })).toBeNull();
    expect(screen.queryByRole("button", { name: /Descargar/ })).toBeNull();
    // La región de la descarga existe y está vacía.
    expect(region()).toHaveAttribute("role", "status");
    expect(region()!.textContent).toBe("");
    expect(r22()).toEqual([]);
  });

  it("el botón existe solo con el curso al día: listo, sin bloqueo y con la declaración vigente", async () => {
    // El contraste de las cinco filas anteriores: cambiar una sola condición quita o pone el botón.
    abrirP12(cursoDescargable, { r22: () => libro() });
    expect(await screen.findByRole("button", { name: BOTON })).toBeEnabled();
    expect(screen.getAllByRole("button", { name: /R-18/ })).toHaveLength(1);
    expect(screen.queryByText(/propuesta/i)).toBeNull();
  });

  it("El error de una descarga no pasa al periodo siguiente", async () => {
    const api = abrirApp({
      usuario: usuarioCoordinacionDelCurso,
      fragmento: "#/r18?asignatura=999001",
      periodos: ["2026-2", "2026-1"],
      r29: (url) => respuestaJson(200, { ...cursoDescargable, periodo: url.searchParams.get("periodo") }),
      r22: () => errorJson(409, "Faltan R-17 del curso en el periodo (completos 2 de 3). El R-18 se arma cuando todos están completos."),
    });
    const boton = await screen.findByRole("button", { name: BOTON });
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Periodo"), "2026-1");
    // El periodo nuevo muestra el análisis al día y el botón habilitado, sin el mensaje de la descarga anterior.
    await waitFor(() => expect(api.r29().map((l) => l.periodo)).toEqual(["2026-2", "2026-1"]));
    const nuevo = await screen.findByRole("button", { name: BOTON });
    expect(nuevo).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(api.r22()).toHaveLength(1);
  });
});

describe("US-286 · El foco de la descarga", () => {
  it("al terminar la petición el foco vuelve al botón si quedó en el cuerpo de la página", async () => {
    const { promesa, soltar } = tardia<Response>();
    const { boton } = await abrirDescargable(() => promesa);
    boton.focus();
    expect(boton).toHaveFocus();
    await userEvent.click(boton);
    await waitFor(() => expect(boton).toBeDisabled());
    // El navegador quita el foco de un botón que se deshabilita, y jsdom no lo hace ni deja que blur() lo haga: la prueba lo lleva
    // a un campo y lo quita, y el foco queda en el cuerpo de la página.
    const paso = document.createElement("input");
    document.body.append(paso);
    paso.focus();
    paso.remove();
    expect(document.body).toHaveFocus();
    soltar(libro());
    await waitFor(() => expect(boton).toBeEnabled());
    await waitFor(() => expect(boton).toHaveFocus());
  });

  it("al terminar la petición el foco no le gana a lo que la persona eligió mientras tanto", async () => {
    const { promesa, soltar } = tardia<Response>();
    const { boton } = await abrirDescargable(() => promesa);
    const otro = document.createElement("button");
    otro.textContent = "Otro";
    document.body.append(otro);
    await userEvent.click(boton);
    await waitFor(() => expect(boton).toBeDisabled());
    otro.focus();
    soltar(libro());
    await waitFor(() => expect(boton).toBeEnabled());
    expect(otro).toHaveFocus();
    otro.remove();
  });

  it("un error de la descarga no mueve el foco a otro lugar y conserva el botón enfocable", async () => {
    const { boton } = await abrirDescargable(() => errorJson(403, "Esta página es de la Coordinación."));
    boton.focus();
    await userEvent.click(boton);
    const alerta = await screen.findByRole("alert");
    await waitFor(() => expect(boton).toBeEnabled());
    expect(boton).toHaveFocus();
    expect(alerta).not.toHaveFocus();
  });
});

describe("US-286 · lo que la descarga no debe hacer", () => {
  it("no pide la ruta 22 hasta que se pulsa el botón", async () => {
    const { r22 } = await abrirDescargable(() => libro());
    expect(r22()).toEqual([]);
  });

  it("el bloque de la descarga y su error no traen correos, códigos de estudiante ni la palabra undefined", async () => {
    const { boton } = await abrirDescargable(() => errorJson(409, "Faltan R-17 del curso en el periodo (completos 2 de 3). El R-18 se arma cuando todos están completos."));
    await userEvent.click(boton);
    await screen.findByRole("alert");
    const cuerpo = document.body.textContent ?? "";
    expect(cuerpo).not.toMatch(/@/);
    expect(cuerpo).not.toMatch(/undefined|NaN|null/);
    expect(within(document.body).queryByText(/\b\d{8}\b/)).toBeNull();
  });

  it("el libro se pide con GET y solo con el periodo y la asignatura cerrados de la pantalla", async () => {
    const { boton, r22 } = await abrirDescargable(() => libro());
    await userEvent.click(boton);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(r22().map((l) => l.url)).toEqual([RUTA_22]);
    expect(r22()[0].init?.body).toBeUndefined();
  });

  it("sin la ruta 22 simulada y sin pulsar nada P12 no llama a nadie más que a la ruta 29", async () => {
    const api = abrirP12(cursoDescargable);
    await screen.findByText("3 de 3 secciones con R-17 listo.");
    expect(api.llamadas.map((l) => `${l.metodo} ${l.ruta}`)).toEqual(["GET /api/r18"]);
  });
});
