// falta_descargarlo.feature de la spec 025 (US-338, entrega 2), los escenarios @corte2 con @delegado_a_vitest. El paso 4 de un documento
// declarado y sin descargar es un pendiente que va después de los pasos 1 a 3. Cada escenario mide lo que debe pasar y lo que no.
// Solo datos inventados (999001 y 999002, cuentas @example.invalid).
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { botonSecundarioLegible } from "../../src/componentes/estilos";
import { R17_SUPERA_PLANTILLA_PROFESOR } from "../../src/servicios/ayudas";
import {
  abrir,
  analisisDe,
  botonesDe,
  constanciaDe,
  coordinacionCurso,
  cursoDeclarado,
  declarada,
  descargada,
  despues,
  entradaDelMenu,
  esperarP13,
  guardados,
  indicadoresDe,
  libro,
  marcasAhora,
  marcasDe,
  numeroDelConteo,
  observarGuardado,
  paresConElMismoInicio,
  principales,
  profesor901,
  profesor999002,
  respuestaJson,
  sinDescargar,
  sinExport,
  superaDeclarada,
  tarjeta,
} from "./comun";

observarGuardado();

const SALE_R17 = (carga: number) => `GET /api/cargas/${carga}/r17.xlsx`;
const SO_DE = (carga: number, pis: string[]) => ({ [`GET /api/cargas/${carga}/indicadores`]: respuestaJson(200, indicadoresDe(carga, pis)) });
const FALTA = "Declarado. Falta descargarlo.";
const FIN_UNO = "Ya declaró y descargó su R-17. No le falta nada.";
const enlacesDeDescarga = () => screen.queryAllByRole("link", { name: /^Descargar/ });

describe("«Declarado. Falta descargarlo.» y el paso 4", () => {
  it("Un R-17 declarado y sin descargar es el paso 4 de la llegada", async () => {
    const api = abrir({
      usuario: profesor999002,
      secciones: [sinDescargar("999002/901")],
      rutas: { ...SO_DE(601, ["1.1"]), [SALE_R17(601)]: libro("R017_carga_601.xlsx") },
    });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 · Paso 4 de 4")).toBeInTheDocument();
    expect(t.getByText(FALTA)).toBeInTheDocument();
    expect(t.getByRole("heading", { level: 2 })).toHaveTextContent("Descargar el R-17 de la sección 901");
    // El único botón principal es la descarga, con su dirección de siempre, y no descarga antes del clic.
    const [boton, ...otros] = principales();
    expect(otros).toHaveLength(0);
    expect(boton.textContent).toBe("Descargar el R-17 de la sección 901");
    expect(boton).toHaveAttribute("href", "/api/cargas/601/r17.xlsx");
    expect(api.de("GET", "/api/cargas/601/r17.xlsx")).toHaveLength(0);
    await userEvent.click(boton);
    await waitFor(() => expect(guardados.map((g) => g.nombre)).toEqual(["R017_carga_601.xlsx"]));
    expect(api.de("GET", "/api/cargas/601/r17.xlsx")).toHaveLength(1);
    // Lo que no debe pasar: ni la marca de otro paso, ni el fin, ni las rutas del análisis.
    expect(marcasAhora()).toHaveLength(1);
    expect(screen.queryByText(/Ya declaró/)).toBeNull();
    expect(api.de("GET", "/api/cargas/601/mejora")).toHaveLength(0);
  });

  it("El paso 4 va después de los pasos 1 a 3", async () => {
    abrir({ usuario: profesor901, secciones: [sinDescargar("999001/901"), sinExport("999002/901")] });
    const t = await tarjeta();
    expect(t.getByText("R-17 de la sección 901 del curso 999002 · Paso 1 de 4")).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Ir a subir el export de la sección 901 del curso 999002"]);
    // El paso 4 espera su turno en «Después le toca», sin la marca «Ahora» y sin descargar desde ahí.
    const item = within(despues()!).getByRole("listitem");
    expect(within(item).getByText("R-17 de la sección 901 del curso 999001 · Paso 4 de 4")).toBeInTheDocument();
    expect(within(item).getByRole("button").textContent).toBe("Ir a descargar el R-17 de la sección 901 del curso 999001");
    expect(marcasAhora()).toHaveLength(1);
    expect(enlacesDeDescarga()).toHaveLength(0);
  });

  it("Con dos SO el paso 4 trae un enlace por SO", async () => {
    abrir({ usuario: profesor901, secciones: [sinDescargar("999001/901")], rutas: SO_DE(501, ["1.1", "2.1"]) });
    const t = await tarjeta();
    const uno = await t.findByRole("link", { name: "Descargar el R-17 del SO 1" });
    const dos = t.getByRole("link", { name: "Descargar también el R-17 del SO 2" });
    expect(uno).toHaveAttribute("href", "/api/cargas/501/r17.xlsx?so=1");
    expect(dos).toHaveAttribute("href", "/api/cargas/501/r17.xlsx?so=2");
    // Con dos SO ningún enlace es el botón principal, y no queda el de la sección entera.
    expect(principales()).toHaveLength(0);
    expect(uno.className.startsWith(botonSecundarioLegible)).toBe(true);
    expect(dos.className.startsWith(botonSecundarioLegible)).toBe(true);
    expect(screen.queryByRole("link", { name: "Descargar el R-17 de la sección 901" })).toBeNull();
    expect(t.getByText(FALTA)).toBeInTheDocument();
  });

  it("Tras descargar la sección dice «Hecho» y el conteo baja", async () => {
    let yaDescargo = false;
    const api = abrir({
      usuario: profesor999002,
      secciones: () => respuestaJson(200, [yaDescargo ? descargada("999002/901") : sinDescargar("999002/901")]),
      rutas: {
        ...SO_DE(601, ["1.1"]),
        [SALE_R17(601)]: () => {
          yaDescargo = true;
          return libro("R017_carga_601.xlsx");
        },
      },
    });
    await tarjeta();
    await waitFor(() => expect(numeroDelConteo()?.textContent).toBe("1"));
    await userEvent.click(principales()[0]);
    // P13 cambia sin recargar: el fin ya no trae la descarga, y el foco pasa a su título porque el botón desapareció.
    const fin = await screen.findByRole("heading", { level: 2, name: FIN_UNO });
    expect(fin).toHaveFocus();
    expect(fin).toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("article")).toBeNull();
    await waitFor(() => expect(numeroDelConteo()).toBeNull());
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
    expect(api.de("GET", "/api/cargas/601/r17.xlsx")).toHaveLength(1);
    // P2 dice «Hecho» en sus cuatro pasos, con la ruta 4 nueva.
    await userEvent.click(screen.getByRole("link", { name: "Ver todas mis secciones" }));
    const camino = await screen.findByRole("group", { name: "Camino de la sección" });
    expect(marcasDe(camino)).toEqual(["Hecho", "Hecho", "Hecho", "Hecho"]);
  });

  it.each([
    { codigo: 409, detail: "El R-17 de esta sección ya no está vigente.", mensaje: "El R-17 de esta sección ya no está vigente." },
    { codigo: 422, detail: "La carga supera la plantilla.", mensaje: R17_SUPERA_PLANTILLA_PROFESOR },
  ])("Una descarga que falla no deja «Hecho»", async ({ codigo, detail, mensaje }) => {
    const api = abrir({
      usuario: profesor999002,
      secciones: [sinDescargar("999002/901")],
      rutas: { ...SO_DE(601, ["1.1"]), [SALE_R17(601)]: respuestaJson(codigo, { detail }) },
    });
    const t = await tarjeta();
    await waitFor(() => expect(numeroDelConteo()?.textContent).toBe("1"));
    const antes = api.de("GET", "/api/secciones").length;
    await userEvent.click(principales()[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent(mensaje);
    // El paso sigue como estaba: la misma razón, el mismo botón, el mismo conteo, sin rutas nuevas y sin fin.
    expect(t.getByText(FALTA)).toBeInTheDocument();
    expect(principales().map((b) => b.textContent)).toEqual(["Descargar el R-17 de la sección 901"]);
    expect(screen.queryByText(/Ya declaró/)).toBeNull();
    expect(numeroDelConteo()?.textContent).toBe("1");
    expect(api.de("GET", "/api/secciones")).toHaveLength(antes);
    expect(guardados).toHaveLength(0);
  });

  it("Con todo declarado y descargado el fin dice que no falta nada", async () => {
    abrir({ usuario: profesor901, secciones: [descargada("999001/901"), descargada("999002/901")] });
    const fin = await screen.findByRole("heading", { level: 2, name: "Ya declaró y descargó sus 2 R-17. No le falta nada." });
    expect(fin).toBeInTheDocument();
    await esperarP13();
    // El fin no trae controles de descarga: solo queda el enlace del pie.
    expect(enlacesDeDescarga()).toHaveLength(0);
    expect(principales()).toHaveLength(0);
    expect(botonesDe()).toEqual(["Ver todas mis secciones"]);
    expect(screen.queryByText(/Puede descargarlo/)).toBeNull();
    expect(marcasAhora()).toHaveLength(0);
    expect(numeroDelConteo()).toBeNull();
  });

  it("Con tres SO el tercer enlace suma «además»", async () => {
    abrir({ usuario: profesor901, secciones: [sinDescargar("999001/901")], rutas: SO_DE(501, ["1.1", "2.1", "3.1"]) });
    const t = await tarjeta();
    await t.findByRole("link", { name: "Descargar el R-17 del SO 1" });
    expect(enlacesDeDescarga().map((a) => a.textContent)).toEqual([
      "Descargar el R-17 del SO 1",
      "Descargar también el R-17 del SO 2",
      "Descargar además el R-17 del SO 3",
    ]);
    expect(paresConElMismoInicio()).toEqual([]);
  });

  it("Un paso 4 de «Después le toca» lleva a la descarga de su pantalla", async () => {
    abrir({
      usuario: profesor901,
      secciones: [sinDescargar("999001/901"), sinDescargar("999001/902"), sinDescargar("999001/903")],
      rutas: {
        ...SO_DE(501, ["1.1"]),
        "GET /api/cargas/502": respuestaJson(200, constanciaDe("999001/902")),
        "GET /api/cargas/502/indicadores": respuestaJson(200, analisisDe("999001/902", ["1.1", "1.2"], { declarada: true, so: 1 }).datos),
        "GET /api/cargas/502/mejora": respuestaJson(200, analisisDe("999001/902", ["1.1", "1.2"], { declarada: true, so: 1 }).mejora),
      },
    });
    await tarjeta();
    expect(principales().map((b) => b.textContent)).toEqual(["Descargar el R-17 de la sección 901"]);
    const botones = within(despues()!).getAllByRole("button");
    expect(botones.map((b) => b.textContent)).toEqual(["Ir a descargar el R-17 de la sección 902", "Ir a descargar también el R-17 de la sección 903"]);
    expect(paresConElMismoInicio()).toEqual([]);
    // Abre P4 de su carga con la descarga a la vista y con el foco, sin descargar desde P13.
    await userEvent.click(botones[0]);
    expect(await screen.findByRole("heading", { level: 1, name: "Resultado de la carga" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/cargas/502?paso=4");
    expect(await screen.findByRole("link", { name: "Descargar R-17" })).toHaveFocus();
    expect(guardados).toHaveLength(0);
  });

  it("Una carga con más PI que la plantilla y declarada no es un pendiente", async () => {
    abrir({ usuario: profesor999002, secciones: [superaDeclarada("999002/901")] });
    expect(await screen.findByRole("heading", { level: 2, name: "Ya declaró el R-17 de su sección." })).toBeInTheDocument();
    expect(screen.getByText(R17_SUPERA_PLANTILLA_PROFESOR)).toBeInTheDocument();
    await esperarP13();
    expect(marcasAhora()).toHaveLength(0);
    expect(screen.queryByRole("article")).toBeNull();
    expect(enlacesDeDescarga()).toHaveLength(0);
    expect(screen.queryByText(/Puede descargarlo/)).toBeNull();
    expect(numeroDelConteo()).toBeNull();
    expect(entradaDelMenu()).toHaveAccessibleName("Mi siguiente paso");
  });

  it("Una sección que supera la plantilla no entra en la cuenta del fin y conserva el mensaje de P4", async () => {
    abrir({ usuario: profesor901, secciones: [descargada("999001/901"), superaDeclarada("999002/901")] });
    expect(await screen.findByRole("heading", { level: 2, name: FIN_UNO })).toBeInTheDocument();
    expect(screen.getByText(R17_SUPERA_PLANTILLA_PROFESOR)).toBeInTheDocument();
    expect(screen.queryByText(/sus 2 R-17/)).toBeNull();
    expect(enlacesDeDescarga()).toHaveLength(0);
  });

  it("Con su R-17 y el R-18 de su curso descargados el fin habla del R-17 y suma el botón al R-18", async () => {
    abrir({
      usuario: coordinacionCurso(["999002"]),
      secciones: [descargada("999002/901")],
      cursos: { "999002": cursoDeclarado(["901"], true, { asignatura: "999002" }) },
    });
    expect(await screen.findByRole("heading", { level: 2, name: FIN_UNO })).toBeInTheDocument();
    const ver = await screen.findByRole("button", { name: "Ver el R-18 del curso 999002" });
    expect(ver.className).toBe(botonSecundarioLegible);
    expect(screen.queryAllByRole("button", { name: /R-18/ })).toHaveLength(1);
    expect(screen.queryByText(/Ya declaró y descargó el R-18/)).toBeNull();
    expect(enlacesDeDescarga()).toHaveLength(0);
  });
});

describe("Lo que el paso 4 no hace sin las claves de la entrega 2 (AD-492)", () => {
  it("Una sección declarada sin `r17.descargado` sigue siendo el fin de la entrega 1", async () => {
    abrir({ usuario: profesor999002, secciones: [declarada("999002/901")], rutas: SO_DE(601, ["1.1"]) });
    expect(await screen.findByRole("heading", { level: 2, name: "Ya declaró el R-17 de su sección." })).toBeInTheDocument();
    expect(screen.queryByText(FALTA)).toBeNull();
    expect(screen.queryByText(/No le falta nada/)).toBeNull();
  });

  it("?paso=4 deja con el foco la primera descarga por SO", async () => {
    abrir({
      usuario: profesor901,
      secciones: [sinDescargar("999001/901")],
      fragmento: "#/cargas/501?paso=4",
      rutas: {
        "GET /api/cargas/501": respuestaJson(200, constanciaDe("999001/901")),
        "GET /api/cargas/501/indicadores": respuestaJson(200, analisisDe("999001/901", ["1.1", "2.1"], { declarada: true }).datos),
        "GET /api/cargas/501/mejora": respuestaJson(200, analisisDe("999001/901", ["1.1", "2.1"], { declarada: true }).mejora),
      },
    });
    expect(await screen.findByRole("link", { name: "Descargar el R-17 del SO 1" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Descargar el R-17 del SO 2" })).not.toHaveFocus();
  });
});
