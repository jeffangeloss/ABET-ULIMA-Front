// Escenarios @delegado_a_vitest de US-284 en specs/022-r18-oficial/aceptacion/p12_ayuda_y_analisis.feature del Back (T354). Cada «it»
// lleva el título exacto del escenario, y el esquema suma entre paréntesis el valor de su fila. Las pruebas de foco siguen la lección
// del repositorio: el foco se comprueba con waitFor después de un findBy, y jsdom no quita el foco de un control deshabilitado, así
// que la prueba lo suelta a mano. Solo datos inventados.
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  abrirAnalisis,
  accion,
  borradorClasificado,
  borradorDe,
  botonDeclarar,
  causa,
  clasificar,
  cuerpoDe,
  declaraEl,
  error409,
  errorJson,
  escribir,
  salirDe,
  esperarFormulario,
  guardaVersion,
  LISTAS,
  SIN_CAMBIOS,
  TRES_LISTAS,
} from "./analisis_comun";
import { DECLARACION_AL_DIA, respuestaJson, tardia } from "./comun";

const CAUSA = "Falta práctica guiada en clase.";
const ACCION = "Agregar dos talleres de práctica.";
const YA_DECLARADO = { declarada_en: "2026-12-10T20:30:00Z", indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: CAUSA, accion: ACCION, ...LISTAS }] };
const IGUAL_A_LO_DECLARADO = { ...TRES_LISTAS, declaracion: YA_DECLARADO, borrador: borradorClasificado(3, CAUSA, ACCION) };

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("US-284 · Declarar el análisis del curso", () => {
  const casos = [
    ["«Falta práctica guiada en clase.»", "vacía", CAUSA, "", "Falta escribir la acción de 5.1."],
    ["vacía", "«Agregar dos talleres de práctica.»", "", ACCION, "Falta escribir la causa de 5.1."],
    ["«   » con solo espacios", "«Agregar dos talleres de práctica.»", "   ", ACCION, "Falta escribir la causa de 5.1."],
  ] as const;
  // Cambio del 2026-12-17 (spec 025, T648/FR-295): «Guardar declaración» ya no queda sin descripción cuando no falta nada, porque apunta con aria-describedby a la línea «Al declarar, el R-18 queda listo para descargar. Si después cambia un texto, declare de nuevo.».
  it.each(casos)("Sin causa o sin acción el botón de declarar no se habilita (%s, %s)", async (_c, _a, textoCausa, textoAccion, falta) => {
    const api = abrirAnalisis(TRES_LISTAS, { put: guardaVersion(), post: declaraEl("2026-12-10T20:30:00Z") });
    await esperarFormulario();
    // Con las categorías marcadas, lo único que falta es el texto.
    clasificar();
    escribir(causa(), textoCausa);
    escribir(accion(), textoAccion);
    expect(botonDeclarar()).toBeDisabled();
    // La pantalla no marca nada como error antes de que la persona lo intente: lo que falta se dice sin la alerta de error.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.querySelector("[data-componente='error']")).toBeNull();
    const dicho = document.querySelector("[data-componente='lo-que-falta']")!;
    expect(dicho).toHaveAttribute("role", "status");
    expect(dicho.textContent).toBe(falta);
    expect(botonDeclarar()).toHaveAttribute("aria-describedby", dicho.id);
    expect(api.posts()).toHaveLength(0);
    // Con las dos completas el botón se habilita y el texto de lo que falta queda vacío.
    escribir(causa(), CAUSA);
    escribir(accion(), ACCION);
    expect(botonDeclarar()).toBeEnabled();
    expect(dicho.textContent).toBe("");
    expect(botonDeclarar()).toHaveAccessibleDescription("Al declarar, el R-18 queda listo para descargar. Si después cambia un texto, declare de nuevo.");
  });

  it("Con un campo por encima del tope el botón de declarar no se habilita", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    clasificar();
    escribir(causa(), "a".repeat(801));
    escribir(accion(), ACCION);
    expect(botonDeclarar()).toBeDisabled();
    escribir(causa(), "a".repeat(800));
    expect(botonDeclarar()).toBeEnabled();
  });

  it("Declarar guarda lo pendiente, envía la versión y muestra la hora sin nombres", async () => {
    const guardado = tardia<Response>();
    const declarada = tardia<Response>();
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorDe(1, null, null) }, { put: () => guardado.promesa, post: () => declarada.promesa });
    await esperarFormulario();
    // Un guardado pendiente: el texto está escrito y todavía no pasó la pausa.
    escribir(causa(), CAUSA);
    escribir(accion(), ACCION);
    clasificar();
    expect(api.puts()).toHaveLength(0);
    fireEvent.click(botonDeclarar());
    // La ruta 30 recibe primero el PUT pendiente, con la versión 1, y la ruta 31 todavía nada.
    await waitFor(() => expect(api.puts()).toHaveLength(1));
    expect(cuerpoDe(api.puts()[0])).toEqual({ version: 1, indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA", causa: CAUSA, accion: ACCION, ...LISTAS }] });
    expect(api.posts()).toHaveLength(0);
    // El botón queda deshabilitado y un segundo clic no envía nada.
    expect(botonDeclarar()).toBeDisabled();
    fireEvent.click(botonDeclarar());
    guardado.soltar(respuestaJson(200, { version: 2, actualizado_en: "2026-12-10T19:32:00Z" }));
    await waitFor(() => expect(api.posts()).toHaveLength(1));
    const [post] = api.posts();
    expect([post.periodo, post.asignatura]).toEqual(["2026-2", "999001"]);
    expect(cuerpoDe(post)).toEqual({ version: 2 });
    expect(api.llamadas.findIndex((l) => l.metodo === "PUT")).toBeLessThan(api.llamadas.findIndex((l) => l.metodo === "POST"));
    expect(botonDeclarar()).toBeDisabled();
    fireEvent.click(botonDeclarar());
    expect(screen.queryByText(/Declarado el/)).toBeNull();
    declarada.soltar(respuestaJson(201, { ...YA_DECLARADO, declarada_en: "2026-12-10T20:30:00Z" }));
    // declarada_en 20:30 UTC son las 15:30 en Lima.
    expect(await screen.findByText("Declarado el 10/12/2026 15:30")).toBeInTheDocument();
    // Un solo envío de cada ruta, y sin nombres ni «por».
    expect(api.puts()).toHaveLength(1);
    expect(api.posts()).toHaveLength(1);
    expect(screen.getByText("Declarado el 10/12/2026 15:30").textContent).toBe("Declarado el 10/12/2026 15:30");
    expect(document.body.textContent).not.toMatch(/Coordinador|@|Declarado el [^A-Z]*por/);
    // Los campos conservan la causa y la acción declaradas, y el botón vuelve a estar habilitado.
    expect(causa()).toHaveValue(CAUSA);
    expect(accion()).toHaveValue(ACCION);
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
    expect(screen.queryByText(SIN_CAMBIOS)).toBeNull();
  });

  it("Declarar sin cambios pendientes envía la versión leída sin guardar otra vez", async () => {
    const api = abrirAnalisis(IGUAL_A_LO_DECLARADO, { put: guardaVersion(), post: declaraEl("2026-12-10T21:00:00Z") });
    await esperarFormulario();
    fireEvent.click(botonDeclarar());
    await waitFor(() => expect(api.posts()).toHaveLength(1));
    expect(cuerpoDe(api.posts()[0])).toEqual({ version: 3 });
    expect(api.puts()).toHaveLength(0);
  });

  it("Si el guardado previo a declarar falla, no se declara y el texto sigue en pantalla", async () => {
    const api = abrirAnalisis(TRES_LISTAS, { put: () => errorJson(422, "No se pudo guardar el borrador."), post: declaraEl("2026-12-10T20:30:00Z") });
    await esperarFormulario();
    escribir(causa(), CAUSA);
    escribir(accion(), ACCION);
    clasificar();
    fireEvent.click(botonDeclarar());
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar el borrador.");
    expect(api.posts()).toHaveLength(0);
    expect(causa()).toHaveValue(CAUSA);
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
  });

  it("Corregir un texto después de declarar avisa que el R-18 sale con la declaración anterior", async () => {
    const api = abrirAnalisis(IGUAL_A_LO_DECLARADO, { put: guardaVersion() });
    expect(await screen.findByText("Declarado el 10/12/2026 15:30")).toBeInTheDocument();
    // Con el borrador igual a lo declarado no hay aviso.
    await esperarFormulario();
    expect(screen.queryByText(SIN_CAMBIOS)).toBeNull();
    escribir(accion(), "Agregar tres talleres de práctica.");
    await salirDe(accion());
    expect(api.puts()).toHaveLength(1);
    const aviso = await screen.findByText(SIN_CAMBIOS);
    expect(aviso.closest("[role='status']")).not.toBeNull();
    expect(screen.getByText("Declarado el 10/12/2026 15:30")).toBeInTheDocument();
  });

  it("Un cambio guardado mientras responde la ruta 31 deja el aviso de cambios sin declarar", async () => {
    const declarada = tardia<Response>();
    const api = abrirAnalisis({ ...TRES_LISTAS, declaracion: YA_DECLARADO, borrador: borradorClasificado(3, CAUSA, ACCION) }, { put: guardaVersion(), post: () => declarada.promesa });
    await esperarFormulario();
    fireEvent.click(botonDeclarar());
    await waitFor(() => expect(api.posts()).toHaveLength(1));
    // Con la ruta 31 sin responder, la persona edita la acción y sale del campo: el PUT sale y responde antes que el POST.
    escribir(accion(), ACCION + " Y una tutoría.");
    await salirDe(accion());
    await waitFor(() => expect(api.puts()).toHaveLength(1));
    await screen.findByText(/Borrador guardado a las/);
    declarada.soltar(respuestaJson(201, YA_DECLARADO));
    await screen.findByText("Declarado el 10/12/2026 15:30");
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
    expect(screen.getByText(SIN_CAMBIOS)).toBeInTheDocument();
  });

  it("Una declaración nueva reemplaza en pantalla la hora de la anterior", async () => {
    // El borrador difiere de lo declarado: hay un cambio sin declarar desde que se abre la pantalla.
    const api = abrirAnalisis(
      { ...TRES_LISTAS, declaracion: YA_DECLARADO, borrador: borradorClasificado(3, CAUSA, "Agregar tres talleres de práctica.") },
      { put: guardaVersion(), post: declaraEl("2026-12-10T21:00:00Z") },
    );
    expect(await screen.findByText("Declarado el 10/12/2026 15:30")).toBeInTheDocument();
    expect(await screen.findByText(SIN_CAMBIOS)).toBeInTheDocument();
    fireEvent.click(botonDeclarar());
    // declarada_en 21:00 UTC son las 16:00 en Lima.
    expect(await screen.findByText("Declarado el 10/12/2026 16:00")).toBeInTheDocument();
    expect(screen.queryByText("Declarado el 10/12/2026 15:30")).toBeNull();
    expect(screen.queryByText(/Tiene cambios sin declarar/)).toBeNull();
    expect(api.posts()).toHaveLength(1);
  });

  it("Un 422 por texto incompleto se muestra tal cual y no marca la declaración", async () => {
    abrirAnalisis(TRES_LISTAS, { put: guardaVersion(), post: () => errorJson(422, "Complete la causa y la acción de cada indicador.") });
    await esperarFormulario();
    escribir(causa(), CAUSA);
    escribir(accion(), ACCION);
    clasificar();
    fireEvent.click(botonDeclarar());
    expect(await screen.findByRole("alert")).toHaveTextContent("Complete la causa y la acción de cada indicador.");
    expect(screen.queryByText(/Declarado el/)).toBeNull();
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
    expect(causa()).toHaveValue(CAUSA);
  });

  it("Un 409 por versión al declarar ofrece las dos opciones y no declara", async () => {
    const detalle = "El borrador cambió después de este guardado. Guarde otra vez antes de declarar.";
    const vigente = borradorDe(4, "Causa guardada en otra pestaña.", "Acción guardada en otra pestaña.");
    const api = abrirAnalisis({ ...TRES_LISTAS, borrador: borradorClasificado(3, CAUSA, ACCION) }, { put: guardaVersion(), post: () => error409(detalle, vigente) });
    await esperarFormulario();
    fireEvent.click(botonDeclarar());
    expect(await screen.findByText(detalle)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Conservar el texto de esta pantalla" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usar el texto guardado" })).toBeInTheDocument();
    expect(screen.queryByText(/Declarado el/)).toBeNull();
    // Usar el texto guardado trae el borrador vigente a los campos.
    fireEvent.click(screen.getByRole("button", { name: "Usar el texto guardado" }));
    expect(causa()).toHaveValue("Causa guardada en otra pestaña.");
    expect(accion()).toHaveValue("Acción guardada en otra pestaña.");
    expect(screen.queryByText(detalle)).toBeNull();
    expect(api.puts()).toHaveLength(0);
  });

  it("Si la ruta 31 no responde la pantalla lo dice y no declara", async () => {
    abrirAnalisis(
      { ...TRES_LISTAS, borrador: borradorClasificado(3, CAUSA, ACCION) },
      {
        post: () => {
          throw new TypeError("sin red");
        },
      },
    );
    await esperarFormulario();
    fireEvent.click(botonDeclarar());
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.queryByText(/Declarado el/)).toBeNull();
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
  });

  it("El error de la declaración queda junto al botón y no mueve el foco", async () => {
    abrirAnalisis({ ...TRES_LISTAS, borrador: borradorClasificado(3, CAUSA, ACCION) }, { post: () => errorJson(422, "Complete la causa y la acción de cada indicador.") });
    await esperarFormulario();
    const otro = causa();
    otro.focus();
    fireEvent.click(botonDeclarar());
    await screen.findByRole("alert");
    expect(document.activeElement).toBe(otro);
  });
});

describe("US-284 · El foco de «Guardar declaración»", () => {
  it("al terminar la petición el foco vuelve al botón si quedó en el cuerpo de la página", async () => {
    const respuesta = tardia<Response>();
    abrirAnalisis({ ...TRES_LISTAS, borrador: borradorClasificado(3, CAUSA, ACCION) }, { post: () => respuesta.promesa });
    await esperarFormulario();
    const boton = botonDeclarar();
    boton.focus();
    fireEvent.click(boton);
    await waitFor(() => expect(botonDeclarar()).toBeDisabled());
    // El navegador quita el foco de un botón que se deshabilita, y jsdom no lo hace: la prueba lo lleva a un campo y lo quita.
    const paso = causa();
    paso.focus();
    paso.blur();
    expect(document.activeElement).toBe(document.body);
    respuesta.soltar(respuestaJson(201, DECLARACION_AL_DIA));
    await screen.findByText(/Declarado el/);
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
    await waitFor(() => expect(document.activeElement).toBe(botonDeclarar()));
  });

  it("al terminar la petición el foco vuelve al botón aunque el clic llegue antes de los efectos del montaje", async () => {
    const respuesta = tardia<Response>();
    abrirAnalisis({ ...TRES_LISTAS, borrador: borradorClasificado(3, CAUSA, ACCION) }, { post: () => respuesta.promesa });
    // Un MutationObserver corre como microtarea justo después de que React pinta el formulario, antes de que corran los efectos
    // pasivos del montaje: es la carrera que aparecía sola con la máquina cargada, ahora a la fuerza.
    let clic = false;
    const observador = new MutationObserver(() => {
      const boton = screen.queryByRole("button", { name: "Guardar declaración" });
      if (clic || boton === null) return;
      clic = true;
      boton.focus();
      fireEvent.click(boton);
    });
    observador.observe(document.body, { childList: true, subtree: true });
    await waitFor(() => expect(clic).toBe(true));
    observador.disconnect();
    await waitFor(() => expect(botonDeclarar()).toBeDisabled());
    const paso = causa();
    paso.focus();
    paso.blur();
    expect(document.activeElement).toBe(document.body);
    respuesta.soltar(respuestaJson(201, DECLARACION_AL_DIA));
    await screen.findByText(/Declarado el/);
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
    await waitFor(() => expect(document.activeElement).toBe(botonDeclarar()));
  });

  it("al terminar la petición el foco no le gana a lo que la persona eligió mientras tanto", async () => {
    const respuesta = tardia<Response>();
    abrirAnalisis({ ...TRES_LISTAS, borrador: borradorClasificado(3, CAUSA, ACCION) }, { post: () => respuesta.promesa });
    await esperarFormulario();
    fireEvent.click(botonDeclarar());
    await waitFor(() => expect(botonDeclarar()).toBeDisabled());
    const elegido = accion();
    elegido.focus();
    respuesta.soltar(respuestaJson(201, DECLARACION_AL_DIA));
    await screen.findByText(/Declarado el/);
    await waitFor(() => expect(botonDeclarar()).toBeEnabled());
    expect(document.activeElement).toBe(elegido);
  });

  it("sin haber declarado el foco no se mueve solo al botón", async () => {
    abrirAnalisis(TRES_LISTAS);
    await esperarFormulario();
    expect(document.activeElement).not.toBe(botonDeclarar());
  });
});
