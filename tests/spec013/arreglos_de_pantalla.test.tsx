import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ingreso } from "../../src/pantallas/Ingreso";
import { Avance } from "../../src/pantallas/Avance";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import { descargarR17, ErrorApi } from "../../src/servicios/api";
import { CORREGIR_SIN_FILAS_ACEPTADAS, lineasAntesDeSubir, QUE_CORREGIR, QUE_CORREGIR_FILA, QUE_CORREGIR_AVISO } from "../../src/servicios/ayudas";
import type { Avance as RespuestaAvance, Rol, SeccionDeAvance } from "../../src/servicios/tipos";
import { json, simularApi } from "../ayudas";
import { constanciaLimpia, usuarioCoordinador } from "../respuestas";

// Arreglos de pantalla de la spec 013 para el profesor de la sección 410 de Ambiental con la versión 0.4.0. Solo datos
// inventados. La ruta 7 es GET /api/cargas/{id}/r17.xlsx (contrato, sección 9), y su 422 es «La sección supera las filas de
// la plantilla del R-17.» (abet_carga/r17.py del Back, que hoy lo da solo para un plan de más de seis PI).

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const RUTA_R17 = "/api/cargas/7/r17.xlsx";
const SUPERA = "El R-17 de esta sección no cabe en la plantilla.";
const ESCRIBA = "Escriba a la coordinación de su carrera.";

function libro(nombre = "R017_450002_410_2026-2_PROVISIONAL.xlsx"): Response {
  return new Response("PK-inventado", {
    status: 200,
    headers: { "content-type": XLSX, "content-disposition": `attachment; filename="${nombre}"` },
  });
}

function falla(status: number, detail: string): Response {
  return new Response(JSON.stringify({ detail }), { status, headers: { "content-type": "application/json" } });
}

/** fetch falso que responde lo dado a la ruta 7 y deja el registro de lo que recibió. */
function fetchDelR17(respuesta: () => Response | Promise<Response>) {
  const pedidos: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      pedidos.push({ url: String(entrada), init });
      return respuesta();
    }),
  );
  return pedidos;
}

let guardados: { nombre: string; href: string }[] = [];

beforeEach(() => {
  guardados = [];
  URL.createObjectURL = vi.fn(() => "blob:inventado");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    guardados.push({ nombre: this.download, href: this.href });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  // @ts-expect-error jsdom no trae estas funciones y la prueba las agrega.
  delete URL.createObjectURL;
  // @ts-expect-error igual que la anterior.
  delete URL.revokeObjectURL;
});

describe("descargarR17, la ruta 7 pedida con fetch", () => {
  it("pide el libro en el mismo origen, con credenciales, y devuelve el nombre de la cabecera y el blob", async () => {
    const pedidos = fetchDelR17(() => libro());
    const r = await descargarR17(7);
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].url).toBe(RUTA_R17);
    expect(pedidos[0].init?.credentials).toBe("same-origin");
    expect((pedidos[0].init?.method ?? "GET").toUpperCase()).toBe("GET");
    expect(r.nombre).toBe("R017_450002_410_2026-2_PROVISIONAL.xlsx");
    expect(await r.blob.text()).toBe("PK-inventado");
  });

  it.each([
    ["sin cabecera", null],
    ["con una ruta en el nombre", 'attachment; filename="../x.xlsx"'],
    ["con otra extensión", 'attachment; filename="R017.exe"'],
  ])("%s, usa el nombre de siempre", async (_caso, cabecera) => {
    const cabeceras: Record<string, string> = { "content-type": XLSX };
    if (cabecera !== null) cabeceras["content-disposition"] = cabecera;
    fetchDelR17(() => new Response("PK", { status: 200, headers: cabeceras }));
    expect((await descargarR17(7)).nombre).toBe("R017_carga_7.xlsx");
  });

  it("el 422 de la plantilla llega como ErrorApi con su código y su detail", async () => {
    fetchDelR17(() => falla(422, "La sección supera las filas de la plantilla del R-17."));
    const error = await descargarR17(7).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ status: 422, detail: "La sección supera las filas de la plantilla del R-17." });
  });

  it("un 200 que no es un libro de Excel no se entrega como archivo", async () => {
    fetchDelR17(() => new Response(JSON.stringify({ detail: "x" }), { status: 200, headers: { "content-type": "application/json" } }));
    await expect(descargarR17(7)).rejects.toMatchObject({ detail: "El servicio no respondió. Intente de nuevo." });
  });

  it.each([0, -1, 1.5, Number.NaN])("el carga_id %s no sale a la red", async (id) => {
    const pedidos = fetchDelR17(() => libro());
    await expect(descargarR17(id)).rejects.toBeInstanceOf(ErrorApi);
    expect(pedidos).toEqual([]);
  });
});

/** P4 con la ruta 13 en 404, como un Back anterior, que deja el enlace del R-17 de una carga PUBLICADA (AD-28). */
function montarP4(respuesta: () => Response | Promise<Response>, rol: Rol = "PROFESOR") {
  const { falso } = simularApi({ "GET /api/cargas/7/indicadores": json(404, { detail: "Not Found" }) });
  const base = falso.getMockImplementation()!;
  const pedidos: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (String(entrada) === RUTA_R17) {
        pedidos.push({ url: String(entrada), init });
        return respuesta();
      }
      return base(entrada, init);
    }),
  );
  render(<ResultadoCarga cargaId={7} rol={rol} constanciaInicial={constanciaLimpia} alVolver={vi.fn()} />);
  return pedidos;
}

describe("P4 · «Descargar R-17» no saca al profesor de la aplicación", () => {
  it("con el libro disponible, el clic lo guarda con el nombre de la API y no navega", async () => {
    const pedidos = montarP4(() => libro());
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(enlace).toHaveAttribute("href", RUTA_R17);
    // fireEvent devuelve false cuando el manejador cancela la navegación.
    expect(fireEvent.click(enlace)).toBe(false);
    await waitFor(() => expect(guardados).toEqual([{ nombre: "R017_450002_410_2026-2_PROVISIONAL.xlsx", href: "blob:inventado" }]));
    expect(pedidos).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("el 422 dice, sin cifras, que no cabe en la plantilla y a quién escribir, dentro de la pantalla", async () => {
    montarP4(() => falla(422, "La sección supera las filas de la plantilla del R-17."));
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(fireEvent.click(enlace)).toBe(false);
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(`${SUPERA} ${ESCRIBA}`);
    // Sigue en P4 y no guardó nada.
    expect(screen.getByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeInTheDocument();
    expect(guardados).toEqual([]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    // El texto crudo de la API no se muestra.
    expect(document.body).not.toHaveTextContent("La sección supera las filas");
    // Ya no rige el tope de 142 mediciones ni de 28 estudiantes: el texto no trae cifras ni nombra una sola causa.
    expect((alerta.textContent ?? "").replaceAll("R-17", "")).not.toMatch(/\d/);
    expect(alerta).not.toHaveTextContent(/mediciones|estudiantes|cinco PI|seis PI/);
  });

  it("la coordinación recibe el mismo motivo sin que se le mande a escribirse a sí misma", async () => {
    montarP4(() => falla(422, "La sección supera las filas de la plantilla del R-17."), "COORDINADOR");
    fireEvent.click(await screen.findByRole("link", { name: "Descargar R-17" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(SUPERA);
    expect(alerta).not.toHaveTextContent(ESCRIBA);
  });

  it("otro error de la API se muestra dentro de la pantalla con su detail y no navega", async () => {
    montarP4(() => falla(409, "Complete la causa y la acción de cada indicador en la página de la carga antes de descargar el R-17."));
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(fireEvent.click(enlace)).toBe(false);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Complete la causa y la acción de cada indicador en la página de la carga antes de descargar el R-17.",
    );
    expect(screen.getByRole("link", { name: "Descargar R-17" })).toBeInTheDocument();
    expect(guardados).toEqual([]);
  });

  it("una página HTML de Vercel dice que el servicio no respondió", async () => {
    montarP4(() => new Response("<html>Bad Gateway</html>", { status: 502, headers: { "content-type": "text/html" } }));
    fireEvent.click(await screen.findByRole("link", { name: "Descargar R-17" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(document.body).not.toHaveTextContent("Bad Gateway");
  });

  it("una caída de la red dice que el servicio no respondió y el enlace sigue", async () => {
    const { falso } = simularApi({ "GET /api/cargas/7/indicadores": json(404, { detail: "Not Found" }) });
    const base = falso.getMockImplementation()!;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
        if (String(entrada) === RUTA_R17) throw new TypeError("Failed to fetch");
        return base(entrada, init);
      }),
    );
    render(<ResultadoCarga cargaId={7} rol="PROFESOR" constanciaInicial={constanciaLimpia} alVolver={vi.fn()} />);
    fireEvent.click(await screen.findByRole("link", { name: "Descargar R-17" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.getByRole("link", { name: "Descargar R-17" })).toHaveAttribute("href", RUTA_R17);
    expect(guardados).toEqual([]);
  });

  it("mientras se arma el libro, el enlace avisa que trabaja y conserva su href, y al terminar vuelve a su texto", async () => {
    let entregar: (r: Response) => void = () => undefined;
    const pedidos = montarP4(() => new Promise<Response>((resolver) => (entregar = resolver)));
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    // La región que lee el lector de pantalla existe desde el comienzo y vacía, para que anuncie el cambio.
    const aviso = document.querySelector('[data-componente="aviso-r17"]');
    expect(aviso).toHaveAttribute("aria-live", "polite");
    expect(aviso).not.toHaveAttribute("role");
    expect(aviso).toHaveTextContent(/^$/);
    expect(enlace).not.toHaveAttribute("aria-disabled");
    expect(enlace.className).toContain("aria-disabled:bg-pendiente-fondo");
    fireEvent.click(enlace);
    const ocupado = await screen.findByRole("link", { name: "Preparando R-17…" });
    expect(aviso).toHaveTextContent("Preparando R-17…");
    // Sin aria-busy en el enlace, que le permitía al lector callar el cambio de texto.
    expect(ocupado).not.toHaveAttribute("aria-busy");
    expect(ocupado).toHaveAttribute("aria-disabled", "true");
    expect(ocupado).toHaveAttribute("href", RUTA_R17);
    expect(pedidos).toHaveLength(1);
    entregar(libro());
    const libre = await screen.findByRole("link", { name: "Descargar R-17" });
    expect(libre).not.toHaveAttribute("aria-busy");
    expect(libre).not.toHaveAttribute("aria-disabled");
    expect(aviso).toHaveTextContent(/^$/);
    expect(guardados).toHaveLength(1);
  });

  it("un segundo clic mientras el libro se arma no pide otro", async () => {
    let entregar: (r: Response) => void = () => undefined;
    const pedidos = montarP4(() => new Promise<Response>((resolver) => (entregar = resolver)));
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    // Los dos clics cancelan la navegación, y solo el primero pide el libro.
    expect(fireEvent.click(enlace)).toBe(false);
    expect(fireEvent.click(enlace)).toBe(false);
    expect(pedidos).toHaveLength(1);
    entregar(libro());
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(pedidos).toHaveLength(1);
  });

  it("un reintento con éxito quita el error anterior", async () => {
    let intento = 0;
    montarP4(() => (++intento === 1 ? falla(422, "La sección supera las filas de la plantilla del R-17.") : libro()));
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    fireEvent.click(enlace);
    await screen.findByRole("alert");
    fireEvent.click(enlace);
    await waitFor(() => expect(guardados).toHaveLength(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("un clic con Ctrl, Mayús, Meta o Alt, o con el botón central, conserva el comportamiento del enlace y no pide nada", async () => {
    const pedidos = montarP4(() => libro());
    const enlace = await screen.findByRole("link", { name: "Descargar R-17" });
    // Con un modificador, el navegador abre el enlace donde el usuario lo pide: la aplicación no lo cancela y no usa fetch.
    // Un oyente de documento, que corre después del de React, anota si llegó cancelado y lo cancela él para que jsdom no navegue.
    const llegaron: boolean[] = [];
    const anotar = (e: Event) => {
      llegaron.push(e.defaultPrevented);
      e.preventDefault();
    };
    document.addEventListener("click", anotar);
    fireEvent.click(enlace, { ctrlKey: true });
    fireEvent.click(enlace, { shiftKey: true });
    fireEvent.click(enlace, { metaKey: true });
    fireEvent.click(enlace, { altKey: true });
    fireEvent.click(enlace, { button: 1 });
    document.removeEventListener("click", anotar);
    expect(llegaron).toEqual([false, false, false, false, false]);
    expect(pedidos).toEqual([]);
  });
});

describe("«Antes de subir» de P3 trae las reglas del lector", () => {
  const lineas = lineasAntesDeSubir(["5.1", "5.2", "5.3"]);
  const texto = lineas.join("\n");

  it("dice el nombre exacto de la columna, sin guion ni palabras entre el código y el corchete", () => {
    expect(lineas[0]).toBe("En Blackboard, una columna por Indicador de Desempeño (PI), con los nombres ABET SO5.1, ABET SO5.2 y ABET SO5.3.");
    expect(texto).toMatch(/espacio y el corchete que agrega Blackboard/);
    expect(texto).toMatch(/No lleve guion ni palabras entre el código y el corchete/);
  });

  it("dice que la columna es de tipo puntos con 4 puntos y que la nota es un entero de 1 a 4", () => {
    expect(texto).toMatch(/tipo puntos, con 4 puntos/);
    expect(texto).toMatch(/nivel entero de 1 a 4/);
  });

  it("dice que cada PI lleva un nivel, que una celda vacía puede dejar fuera la fila y que un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo", () => {
    expect(texto).toMatch(/Cada estudiante lleva un nivel de 1 a 4 en cada PI\./);
    expect(texto).toMatch(/Una celda vacía puede dejar fuera la fila completa de ese estudiante\./);
    expect(texto).toMatch(/Un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo\./);
  });

  it("ya no dice que otro puntaje máximo solo deja un aviso", () => {
    expect(texto).not.toMatch(/otro puntaje máximo|solo deja un aviso/i);
  });
});

describe("El consejo de P4 no manda a Ambiental a la Oficina de Calidad", () => {
  const consejos = [
    CORREGIR_SIN_FILAS_ACEPTADAS,
    ...[...QUE_CORREGIR_FILA.values()],
    ...[...QUE_CORREGIR_AVISO.values()].map((f) => f("5.1") ?? ""),
    ...[...QUE_CORREGIR.values()].map((f) => f({ pi: "5.1", asignatura: "450002", numero: "410", periodo: "2026-2", rol: "PROFESOR" }) ?? ""),
  ];

  it("ningún consejo nombra la Oficina de Calidad", () => {
    expect(consejos.length).toBeGreaterThan(10);
    for (const consejo of consejos) expect(consejo).not.toMatch(/Oficina de Calidad/);
  });

  it("el de la carga sin filas aceptadas remite a quien prepara el export del curso", () => {
    expect(CORREGIR_SIN_FILAS_ACEPTADAS).toBe(
      "Corrija en el export cada fila de la tabla de rechazos y suba el export nuevo. " +
        "Si el export no lo armó usted, pida uno corregido a quien prepara el de su curso.",
    );
  });
});

describe("P1 · Ingreso dice a quién acudir sin contraseña", () => {
  // Spec 018 (D-85, T054). La línea nombra el enlace de activación y dice que la coordinación pedirá uno nuevo.
  const LINEA =
    "Si recibió un enlace para activar su cuenta, ábralo desde ese correo. " +
    "Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.";

  it("muestra la línea bajo el formulario, sin correos ni nombres", () => {
    render(<Ingreso alIngresar={vi.fn()} />);
    const formulario = screen.getByRole("button", { name: "Ingresar" }).closest("form")!;
    const linea = screen.getByText(LINEA);
    expect(linea).toAppearAfter(formulario);
    expect(linea.textContent).not.toMatch(/@|\d/);
  });

  it("la línea sigue visible después de un error de ingreso", async () => {
    simularApi({ "POST /api/sesion": json(401, { detail: "Correo o contraseña incorrectos." }) });
    render(<Ingreso alIngresar={vi.fn()} />);
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("Correo institucional"), "docente410@example.invalid");
    await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos.");
    expect(screen.getByText(LINEA)).toBeInTheDocument();
  });
});

describe("P7 · «Mostrar solo las secciones que faltan» no oculta las secciones sin R-17", () => {
  const AMBIENTAL = { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" };
  type R17 = NonNullable<SeccionDeAvance["r17"]>;
  const LISTO: R17 = { listo: true, motivo: null };
  const PENDIENTE: R17 = { listo: false, motivo: "DECLARACION_PENDIENTE" };
  const SUPERA_PLANTILLA: R17 = { listo: false, motivo: "SUPERA_PLANTILLA" };

  const fila = (id: number, numero: string, etapa: SeccionDeAvance["etapa"], cargaId: number | null, r17?: R17): SeccionDeAvance => ({
    seccion_id: id,
    asignatura: AMBIENTAL,
    numero,
    etapa,
    carga_id: cargaId,
    ...(r17 ? { r17 } : {}),
  });

  const avance = (secciones: SeccionDeAvance[]): RespuestaAvance => ({
    periodo: "2026-2",
    conteo: { secciones: secciones.length, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 },
    secciones,
  });

  const numeros = () => screen.getAllByRole("listitem").map((li) => within(li).getByText(/^\d{3} · /).textContent?.slice(0, 3));

  async function abrir(respuesta: RespuestaAvance) {
    simularApi({ "GET /api/avance?periodo=2026-2": json(200, respuesta) });
    render(<Avance usuario={usuarioCoordinador} periodo="2026-2" alVerCarga={vi.fn()} />);
    await screen.findByText(/con carga publicada/);
    const filtro = screen.getByRole("checkbox", { name: "Mostrar solo las secciones que faltan" });
    await userEvent.setup().click(filtro);
    return filtro;
  }

  it("conserva la sección publicada sin declaración y la que supera la plantilla, y quita la que ya tiene su R-17", async () => {
    await abrir(
      avance([
        fila(1, "410", "PUBLICADA", 7, LISTO),
        fila(2, "411", "PUBLICADA", 8, PENDIENTE),
        fila(3, "412", "SIN_CARGA", null),
        fila(4, "413", "PUBLICADA", 9, SUPERA_PLANTILLA),
      ]),
    );
    await waitFor(() => expect(numeros()).toEqual(["411", "412", "413"]));
    expect(screen.getByText("Declaración pendiente.")).toBeInTheDocument();
    expect(screen.getByText("La sección supera las filas de la plantilla del R-17.")).toBeInTheDocument();
    expect(screen.queryByText("No falta ninguna sección.")).toBeNull();
  });

  it("no dice «No falta ninguna sección.» mientras una publicada espera su declaración", async () => {
    await abrir(avance([fila(1, "410", "PUBLICADA", 7, PENDIENTE)]));
    await waitFor(() => expect(numeros()).toEqual(["410"]));
    expect(screen.queryByText("No falta ninguna sección.")).toBeNull();
  });

  it("dice «No falta ninguna sección.» solo cuando todas están publicadas y con su R-17 listo", async () => {
    await abrir(avance([fila(1, "410", "PUBLICADA", 7, LISTO), fila(2, "411", "PUBLICADA", 8, LISTO)]));
    expect(await screen.findByText("No falta ninguna sección.")).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toEqual([]);
  });

  it("con un Back anterior, sin el campo r17, el filtro sigue dejando las que no están publicadas", async () => {
    await abrir(avance([fila(1, "410", "PUBLICADA", 7), fila(2, "411", "SIN_CARGA", null)]));
    await waitFor(() => expect(numeros()).toEqual(["411"]));
  });
});
