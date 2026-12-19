// r18_desde_p13.feature de la enmienda del 2026-12-18 de la spec 025 (US-381, FR-346, AD-475 y AD-480). P13 suma, debajo de su
// estado y encima de «Ver todas mis secciones», un Secondary button «Ver el R-18 del curso {curso}» por cada curso que coordina sin
// otro control en pantalla. Cada escenario mide lo que debe pasar y lo que no. El escenario de 375x812 es el humo de humo_025.spec.ts.
// Solo datos inventados (999001 y 999002, cuentas @example.invalid).
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { botonSecundarioLegible } from "../../src/componentes/estilos";
import type { Usuario } from "../../src/servicios/tipos";
import { borradorClasificado, declaraEl, DECLARAR, RUTA_31, TRES_LISTAS } from "../spec022/analisis_comun";
import { DECLARACION_AL_DIA } from "../spec022/comun";
import {
  abrir,
  ajena,
  avanceCon,
  coordinacionCurso,
  curso999002,
  cursoCon,
  declarada,
  entradaDelMenu,
  esperarP13,
  indicadoresDe,
  listaLa,
  type Mundo,
  marcasAhora,
  pendiente,
  principales,
  profesor999002,
  respuestaJson,
  sinExport,
  tarjeta,
} from "./comun";

const VER_999001 = "Ver el R-18 del curso 999001";
const FIN_UNA = "Ya declaró el R-17 de su sección.";
/** 999001 con las tres secciones listas y su análisis declarado al día: el paso 4. */
const DECLARADO = cursoCon([listaLa("901"), listaLa("902"), listaLa("903")], { declaracion: DECLARACION_AL_DIA });

/** Los botones de main que nombran el R-18 con «Ver», en orden. */
const botonesAlR18 = () => screen.queryAllByRole("button", { name: /^Ver (también )?el R-18 del curso/ });
/** Cualquier control de main que nombre el R-18. */
const controlesDelR18 = () => within(screen.getByRole("main")).queryAllByRole("button", { name: /R-18/ });

/** La coordinación que dicta la 999001/902 con su R-17 declarado, y la 901 y la 903 de otros profesores, también declaradas. */
function dictaYDeclaro(usuario: Usuario = coordinacionCurso(), cursos: NonNullable<Mundo["cursos"]> = { "999001": DECLARADO }) {
  return abrir({
    usuario,
    secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
    cursos,
    rutas: { "GET /api/cargas/502/indicadores": respuestaJson(200, indicadoresDe(502, ["1.1"])) },
  });
}

describe("US-381 · El R-18 de cada curso que coordina, desde «Mi siguiente paso»", () => {
  it("Con el R-17 y el R-18 declarados el fin suma un solo botón al R-18 del curso", async () => {
    const api = dictaYDeclaro();
    expect(await screen.findByRole("heading", { level: 2, name: FIN_UNA })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Descargar el R-17 de la sección 902" })).toBeInTheDocument();
    const ver = await screen.findByRole("button", { name: VER_999001 });
    expect(botonesAlR18()).toHaveLength(1);
    // Secondary button de 16 px, sin sombrero ni marca, fuera de la tarjeta del fin y encima de «Ver todas mis secciones».
    expect(ver.className).toBe(botonSecundarioLegible);
    const fin = screen.getByRole("region", { name: FIN_UNA });
    expect(fin).not.toContainElement(ver);
    expect(fin.compareDocumentPosition(ver) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const pie = screen.getByRole("link", { name: "Ver todas mis secciones" });
    expect(ver.compareDocumentPosition(pie) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Abre P12 del curso con el periodo de la cabecera, el mismo camino que el botón de la espera.
    const antes = api.r29().length;
    await userEvent.click(ver);
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/r18?asignatura=999001");
    await waitFor(() => expect(api.r29().length).toBeGreaterThan(antes));
    expect(api.r29().at(-1)).toMatchObject({ asignatura: "999001", periodo: "2026-2" });
  });

  it("El botón al R-18 declarado no trae marca ni botón principal y no suma al conteo", async () => {
    dictaYDeclaro();
    await screen.findByRole("button", { name: VER_999001 });
    await esperarP13();
    expect(marcasAhora()).toHaveLength(0);
    expect(principales()).toHaveLength(0);
    expect(screen.getByRole("main").textContent).not.toMatch(/No le falta nada|Todo listo/);
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
    expect(within(entradaDelMenu()).queryByText(/^\d+$/)).toBeNull();
  });

  it("Con el R-17 propio pendiente y el R-18 en el paso 1 el botón al R-18 va fuera de la tarjeta", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), sinExport("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]) },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 902 · Paso 1 de 4")).toBeInTheDocument();
    const ver = await screen.findByRole("button", { name: VER_999001 });
    expect(screen.getByRole("article")).not.toContainElement(ver);
    expect(marcasAhora()).toHaveLength(1);
    expect(principales()).toHaveLength(1);
    expect(botonesAlR18()).toHaveLength(1);
  });

  it("Un R-18 que ya tiene control en P13 no repite su botón (en la tarjeta)", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) },
    });
    const t = await tarjeta();
    expect(t.getByRole("button", { name: "Ir a escribir el análisis del curso 999001" })).toBeInTheDocument();
    expect(botonesAlR18()).toHaveLength(0);
    // Un control por destino: el único botón que lleva a 999001 es el de la tarjeta.
    expect(within(screen.getByRole("main")).queryAllByRole("button", { name: /999001/ })).toHaveLength(1);
  });

  it("Un R-18 que ya tiene control en P13 no repite su botón (en Después le toca)", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903")), sinExport("999002/901")],
      cursos: { "999001": cursoCon([listaLa("901"), listaLa("902"), listaLa("903")]) },
    });
    await tarjeta();
    const despues = await screen.findByRole("region", { name: "Después le toca" });
    expect(within(despues).getByRole("button", { name: "Ir a escribir el análisis del curso 999001" })).toBeInTheDocument();
    expect(botonesAlR18()).toHaveLength(0);
  });

  it("Un R-18 que ya tiene control en P13 no repite su botón (en la espera)", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(sinExport("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]) },
      avance: avanceCon({ "999001/901": "SIN_CARGA", "999001/902": "PUBLICADA", "999001/903": "PUBLICADA" }),
    });
    expect(await screen.findByRole("button", { name: "Ir a 999001 para ver qué falta" })).toBeInTheDocument();
    expect(botonesAlR18()).toHaveLength(0);
  });

  it("El bloque de botones al R-18 va sin título, región, sombrero ni texto de estado", async () => {
    // AD-480 y FR-346. El fin trae un solo h2 (el suyo); el bloque nuevo no suma headings, no es una región ni lleva nombre
    // accesible, y su texto es solo el de sus botones, sin sombrero ni frase de estado.
    dictaYDeclaro(coordinacionCurso(["999001", "999002"]), {
      "999001": DECLARADO,
      "999002": curso999002({ declaracion: DECLARACION_AL_DIA }),
    });
    await screen.findByRole("button", { name: "Ver también el R-18 del curso 999002" });
    await esperarP13();
    const main = screen.getByRole("main");
    expect(within(main).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([FIN_UNA]);
    const botones = botonesAlR18();
    const bloque = botones[0].parentElement!;
    expect(botones.every((b) => b.parentElement === bloque)).toBe(true);
    expect(bloque.tagName).toBe("DIV");
    expect(bloque).not.toHaveAttribute("role");
    expect(bloque).not.toHaveAttribute("aria-label");
    expect(bloque).not.toHaveAttribute("aria-labelledby");
    expect(bloque.closest("section, [role='region'], article")).toBeNull();
    expect(within(bloque).queryAllByRole("heading")).toHaveLength(0);
    expect(bloque.children).toHaveLength(botones.length);
    expect(bloque.textContent).toBe(botones.map((b) => b.textContent).join(""));
  });

  it("Con dos cursos sin control el segundo botón al R-18 dice también", async () => {
    dictaYDeclaro(coordinacionCurso(["999001", "999002"]), {
      "999001": DECLARADO,
      "999002": curso999002({ declaracion: DECLARACION_AL_DIA }),
    });
    await screen.findByRole("button", { name: "Ver también el R-18 del curso 999002" });
    expect(botonesAlR18().map((b) => b.textContent)).toEqual([VER_999001, "Ver también el R-18 del curso 999002"]);
    const inicios = Array.from(screen.getByRole("main").querySelectorAll("button, a")).map((b) => (b.textContent ?? "").split(" ").slice(0, 4).join(" "));
    expect(new Set(inicios).size).toBe(inicios.length);
  });

  it("Los botones siguen el orden de coordina_en_periodo_vigente, no el de los códigos", async () => {
    dictaYDeclaro(coordinacionCurso(["999002", "999001"]), {
      "999001": DECLARADO,
      "999002": curso999002({ declaracion: DECLARACION_AL_DIA }),
    });
    await screen.findByRole("button", { name: "Ver también el R-18 del curso 999001" });
    expect(botonesAlR18().map((b) => b.textContent)).toEqual(["Ver el R-18 del curso 999002", "Ver también el R-18 del curso 999001"]);
  });

  it("El segundo botón abre P12 de su propio curso, no la del primero", async () => {
    // FR-346. Cada botón llama a alVerR18 con su curso.
    const api = dictaYDeclaro(coordinacionCurso(["999001", "999002"]), {
      "999001": DECLARADO,
      "999002": curso999002({ declaracion: DECLARACION_AL_DIA }),
    });
    const segundo = await screen.findByRole("button", { name: "Ver también el R-18 del curso 999002" });
    const antes = api.r29().length;
    await userEvent.click(segundo);
    expect(await screen.findByRole("heading", { level: 1, name: "R-18 del curso" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/r18?asignatura=999002");
    await waitFor(() => expect(api.r29().length).toBeGreaterThan(antes));
    expect(api.r29().slice(antes).map((l) => l.asignatura)).toContain("999002");
    expect(api.r29().at(-1)).toMatchObject({ asignatura: "999002", periodo: "2026-2" });
  });

  it.each([
    [409, undefined],
    [403, "Su cuenta no tiene acceso a ese curso."],
  ])("Un curso que la ruta 29 rechaza con %s no tiene botón ni mensaje", async (estado, detalle) => {
    // Con 409, 999002 no está en el mundo y su ruta 29 responde el 409 del curso ajeno; con 403, responde ese estado a propósito.
    const cursos: NonNullable<Mundo["cursos"]> = { "999001": DECLARADO };
    if (detalle !== undefined) cursos["999002"] = respuestaJson(estado, { detail: detalle });
    const api = dictaYDeclaro(coordinacionCurso(["999001", "999002"]), cursos);
    await screen.findByRole("button", { name: VER_999001 });
    expect(api.r29().map((l) => l.asignatura)).toContain("999002");
    expect(botonesAlR18()).toHaveLength(1);
    expect(screen.queryByText(/999002/)).toBeNull();
    expect(screen.queryByText("Ninguna sección del curso está a su cargo en el periodo.")).toBeNull();
    if (detalle !== undefined) expect(screen.queryByText(detalle)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("La coordinación de la carrera con fila de un curso ve solo el botón de su curso", async () => {
    const carreraConCurso: Usuario = {
      correo: "carrera.con.curso@example.invalid",
      rol: "COORDINADOR",
      alcance: { tipo: "CARRERA", carreras: ["AMB"], asignaturas: [] },
      dicta_en_periodo_vigente: true,
      coordina_en_periodo_vigente: ["999001"],
    };
    const api = dictaYDeclaro(carreraConCurso, { "999001": DECLARADO, "999002": curso999002({ declaracion: DECLARACION_AL_DIA }) });
    await screen.findByRole("button", { name: VER_999001 });
    expect(botonesAlR18()).toHaveLength(1);
    expect(api.r29().map((l) => l.asignatura)).not.toContain("999002");
  });

  it("Tras declarar el R-18 en P12 y volver a P13, el R-18 deja la tarjeta y aparece su botón", async () => {
    let declaro = false;
    const porDeclarar = { ...TRES_LISTAS, borrador: borradorClasificado(2, "El tema se dictó con retraso.", "Adelantar el tema.") };
    const despues = { ...porDeclarar, declaracion: { declarada_en: "2026-12-18T15:00:00Z", indicadores: porDeclarar.indicadores.map((i) => ({ pi: i.pi, tipo: i.tipo, causa: "El tema se dictó con retraso.", accion: "Adelantar el tema.", categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const] })) } };
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": () => respuestaJson(200, declaro ? despues : porDeclarar) },
      rutas: {
        "GET /api/cargas/502/indicadores": respuestaJson(200, indicadoresDe(502, ["1.1"])),
        [`POST ${RUTA_31}`]: (url, init) => {
          declaro = true;
          return declaraEl("2026-12-18T15:00:00Z")(url, init);
        },
      },
    });
    const t = await tarjeta();
    await userEvent.click(t.getByRole("button", { name: "Ir a declarar el R-18 del curso 999001" }));
    const declarar = await screen.findByRole("button", { name: DECLARAR });
    await waitFor(() => expect(declarar).toBeEnabled());
    fireEvent.click(declarar);
    expect(await screen.findByText("Declaró el R-18 del curso 999001. Ya puede descargarlo.")).toBeInTheDocument();
    await userEvent.click(entradaDelMenu());
    expect(await screen.findByRole("button", { name: VER_999001 })).toBeInTheDocument();
    expect(screen.queryByRole("article")).toBeNull();
    expect(marcasAhora().length).toBeLessThanOrEqual(1);
    expect(principales().length).toBeLessThanOrEqual(1);
    expect(botonesAlR18()).toHaveLength(1);
  });

  it("Un profesor no ve ningún botón que nombre el R-18 en Mi siguiente paso", async () => {
    const api = abrir({
      usuario: profesor999002,
      secciones: [declarada("999002/901")],
      rutas: { "GET /api/cargas/601/indicadores": respuestaJson(200, indicadoresDe(601, ["1.1"])) },
    });
    expect(await screen.findByRole("heading", { level: 2, name: FIN_UNA })).toBeInTheDocument();
    expect(controlesDelR18()).toHaveLength(0);
    // Ni siquiera pide la ruta 29: ningún curso que coordinar, ninguna llamada.
    await esperarP13();
    expect(api.r29()).toHaveLength(0);
  });

  it("El botón no sale mientras P13 espera sus rutas", async () => {
    let soltar!: () => void;
    const espera = new Promise<void>((ok) => (soltar = ok));
    // La ruta 29 de este caso tarda: hasta que llega, P13 dice su espera y no hay botón al R-18.
    dictaYDeclaro(coordinacionCurso(), {
      "999001": async () => {
        await espera;
        return respuestaJson(200, DECLARADO);
      },
    });
    expect(await screen.findByText("Cargando su siguiente paso")).toBeInTheDocument();
    expect(botonesAlR18()).toHaveLength(0);
    soltar();
    await screen.findByRole("button", { name: VER_999001 });
  });

  it("El botón no sale si P13 termina en error", async () => {
    abrir({
      usuario: coordinacionCurso(),
      secciones: [ajena(declarada("999001/901")), declarada("999001/902"), ajena(declarada("999001/903"))],
      cursos: { "999001": respuestaJson(500, { detail: "Error inventado del servicio." }) },
    });
    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(botonesAlR18()).toHaveLength(0);
  });
});
