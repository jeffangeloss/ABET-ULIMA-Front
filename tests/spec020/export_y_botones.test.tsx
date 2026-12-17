// Spec 020, US-226, US-227 (lista de Cargas), US-228, US-229 y US-230. Escenarios @delegado_a_vitest de siglas_y_export.feature,
// constancia_y_enlaces.feature y coordinacion.feature del Back. Cada «it» lleva el título exacto del escenario, y cada esquema
// suma entre paréntesis el valor de su fila.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { Avance } from "../../src/pantallas/Avance";
import { Cargas } from "../../src/pantallas/Cargas";
import { MisLogros } from "../../src/pantallas/MisLogros";
import { MisSecciones } from "../../src/pantallas/MisSecciones";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import { ResumenCurso } from "../../src/pantallas/ResumenCurso";
import type { Avance as RespuestaAvance, SeccionDeAvance } from "../../src/servicios/tipos";
import { abrirMisSecciones, json, simularApi } from "../ayudas";
import { abrirP12, cursoDescargable, errorJson, guardados, observarGuardado } from "../spec022/comun";
import { abrirEnlace, ENLACE_NO_SIRVE } from "../spec018/comun";
import {
  cargasDe410,
  constanciaSinFilasAceptadas,
  resultadosDeVarias,
  seccionPublicada,
  seccionSinCarga,
  usuarioCoordinacionCarrera,
  usuarioDocente701,
  usuarioProfesor,
} from "../respuestas";
import { tableroQuimica } from "../respuestas_tablero";

const QUIMICA = { codigo: "5643", nombre: "Química General" };
const AMBIENTAL = { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" };

function avance(secciones: SeccionDeAvance[], conteo: Partial<RespuestaAvance["conteo"]> = {}): RespuestaAvance {
  return {
    periodo: "2026-1",
    conteo: { secciones: secciones.length, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0, ...conteo },
    secciones,
  };
}

const fila = (id: number, numero: string, etapa: SeccionDeAvance["etapa"], cargaId: number | null, r17?: SeccionDeAvance["r17"]): SeccionDeAvance => ({
  seccion_id: id,
  asignatura: AMBIENTAL,
  numero,
  etapa,
  carga_id: cargaId,
  ...(r17 ? { r17 } : {}),
});

function abrirP7(respuesta: RespuestaAvance, periodo = "2026-1") {
  simularApi({ [`GET /api/avance?periodo=${periodo}`]: json(200, respuesta), "GET /api/avance": json(200, respuesta) });
  return render(<Avance usuario={usuarioCoordinacionCarrera} periodo={periodo} alVerCarga={vi.fn()} />);
}

afterEach(() => vi.restoreAllMocks());

describe("US-226 · El export lleva «de Blackboard» en su primera aparición y un solo nombre después", () => {
  // Cambio del 2026-12-17 (spec 025, T648/FR-293): el primer paso del camino de P2 se llama «Subir el export», sin «de Blackboard»; el nombre del origen queda en la línea de lo que falta (conflicto con US-226, señalado en el informe).
  it("El primer paso de P2 nombra el export de Blackboard", async () => {
    simularApi({ "GET /api/secciones": json(200, [{ ...seccionSinCarga, seccion_id: 1, asignatura: seccionPublicada.asignatura, numero: "410", pi: seccionPublicada.pi }]) });
    render(<MisSecciones usuario={usuarioProfesor} alSubir={vi.fn()} alVerResultado={vi.fn()} />);
    const tarjeta = (await screen.findAllByRole("listitem"))[0];
    // El paso se llama «Subir el export» (FR-293), así que el nombre de Blackboard queda en la línea de lo que falta de la misma tarjeta.
    expect(within(tarjeta).getByText("1. Subir el export")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Falta subir el export de Blackboard de esta sección.")).toBeInTheDocument();
  });

  it.each([
    { n: 1, aviso: "1 sección sin plan de medición, en la que su profesor no puede subir el export de Blackboard." },
    { n: 2, aviso: "2 secciones sin plan de medición, en las que sus profesores no pueden subir el export de Blackboard." },
  ])("El aviso de P7 sobre las secciones sin plan nombra el export de Blackboard ($n)", async ({ n, aviso }) => {
    const secciones = Array.from({ length: n }, (_, k) => fila(30 + k, String(410 + k), "SIN_PLAN", null));
    abrirP7(avance(secciones, { SIN_PLAN: n }));
    expect(await screen.findByText(aviso)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/subir el export\.|subir el export\s*$/);
  });

  it("La carga rechazada sin filas aceptadas ofrece otro export y dice qué corregir en el export", () => {
    simularApi({ "GET /api/cargas/9/indicadores": json(404, { detail: "Not Found" }) });
    render(<ResultadoCarga cargaId={constanciaSinFilasAceptadas.carga_id} rol="PROFESOR" constanciaInicial={constanciaSinFilasAceptadas} alVolver={vi.fn()} alSubirOtro={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Subir otro export" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Subir otro archivo" })).toBeNull();
    const consejo = screen.getByText(/^Qué corregir\. /, { selector: "p" });
    expect(consejo.textContent).toContain(
      "Corrija en el export cada fila de la tabla de rechazos y suba el export nuevo. Si el export no lo armó usted, pida uno corregido a quien prepara el de su curso.",
    );
    expect(consejo.textContent).not.toMatch(/el archivo/);
  });
});

describe("US-227 · La Constancia y el R-17 dicen de dónde salen sus datos sin jerga técnica", () => {
  it("La lista de «Cargas» dice la huella del archivo", async () => {
    simularApi({ "GET /api/secciones": json(200, [seccionPublicada]), "GET /api/cargas": json(200, cargasDe410) });
    render(<Cargas usuario={usuarioProfesor} alVerResultado={vi.fn()} alReemplazar={vi.fn()} />);
    const tarjeta = (await screen.findByText("Carga 11")).closest("li")!;
    expect(tarjeta).toHaveTextContent("Huella del archivo");
    expect(tarjeta.textContent).not.toMatch(/Huella [0-9a-f]{12}/);
  });
});

describe("US-228 · Los botones que abren P4 dicen «resultado»", () => {
  it.each([{ pantalla: "«Cargas» de la 410 de 450002" }, { pantalla: "«Avance del registro»" }])(
    "«Cargas» y «Avance del registro» abren P4 con «Ver resultado» ($pantalla)",
    async ({ pantalla }) => {
      if (pantalla.startsWith("«Cargas»")) {
        const alVer = vi.fn();
        simularApi({ "GET /api/secciones": json(200, [seccionPublicada]), "GET /api/cargas": json(200, cargasDe410) });
        render(<Cargas usuario={usuarioProfesor} alVerResultado={alVer} alReemplazar={vi.fn()} />);
        const li = (await screen.findByText("Carga 11")).closest("li")!;
        await userEvent.click(within(li).getByRole("button", { name: "Ver resultado" }));
        expect(alVer).toHaveBeenCalled();
      } else {
        const alVer = vi.fn();
        simularApi({ "GET /api/avance?periodo=2026-1": json(200, avance([fila(21, "410", "PUBLICADA", 7, { listo: true, motivo: null })], { PUBLICADA: 1 })) });
        render(<Avance usuario={usuarioCoordinacionCarrera} periodo="2026-1" alVerCarga={alVer} />);
        await userEvent.click(await screen.findByRole("button", { name: "Ver resultado" }));
        expect(alVer).toHaveBeenCalledWith(7);
      }
      expect(screen.queryByRole("button", { name: /Ver constancia|Ver la carga/ })).toBeNull();
    },
  );

  it("P6 abre P4 con un nombre único por sección", async () => {
    simularApi({ "GET /api/resultados": json(200, resultadosDeVarias) });
    const alVerCarga = vi.fn();
    render(<MisLogros usuario={{ correo: "docente.varias@example.invalid", rol: "PROFESOR" }} alVolver={vi.fn()} alVerCarga={alVerCarga} />);
    const boton = await screen.findByRole("button", { name: "Ver el resultado de la carga de la sección 412 de 450002" });
    await userEvent.click(boton);
    expect(alVerCarga).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Ver la carga de la sección 412 de 450002" })).toBeNull();
  });
});

describe("US-229 · Los avisos del enlace vencido, del periodo y del .zip dicen la acción con sus pasos", () => {
  it("«Activar cuenta» muestra el mismo aviso que la API", async () => {
    const { montar } = await abrirEnlace("#/activar/T1", { "POST /api/activacion/consulta": ENLACE_NO_SIRVE });
    montar();
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(
      "Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.",
    );
    expect(alerta.textContent).not.toMatch(/que lo trajo/);
    expect(screen.getByRole("button", { name: "Ir a ingresar" })).toBeInTheDocument();
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("La lista vacía de P2 dice primero la condición y después la acción", async () => {
    simularApi({
      "GET /api/sesion": json(200, usuarioDocente701),
      "GET /api/periodos": json(200, { vigente: "2026-2", periodos: ["2026-2", "2026-1"] }),
      "GET /api/secciones?periodo=2026-2": json(200, []),
    });
    render(<App />);
    await abrirMisSecciones();
    const condicion = await screen.findByText("Si dictó una sección con medición ABET en otro periodo, elíjalo en la cabecera.");
    expect(condicion.nextElementSibling).toHaveTextContent(
      "Si dicta una sección con medición ABET en este periodo, escriba a la Coordinación de la carrera.",
    );
    expect(document.body.textContent).not.toMatch(/otro ciclo/);
  });

  it("Las instrucciones del .zip de P7 dicen un paso por oración", async () => {
    abrirP7(avance([{ ...fila(21, "410", "PUBLICADA", 7, { listo: true, motivo: null }), asignatura: QUIMICA }], { PUBLICADA: 1 }));
    const texto = await screen.findByText(/^Suba el \.zip en el Portafolio/);
    expect(texto.textContent).toBe(
      "Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las secciones.",
    );
    expect(texto.textContent).not.toMatch(/elija Cargar paquete ZIP y marque/);
  });
});

describe("US-230 · El tablero, P7 y el R-18 dicen cada condición con palabras y no con códigos", () => {
  it("El tablero dice que el curso no tiene cargas publicadas en las carreras a cargo de la cuenta", async () => {
    simularApi({ "GET /api/tablero": json(200, { ...tableroQuimica, filas: [] }), "GET /api/tablero?asignatura=99999999": json(200, { ...tableroQuimica, filas: [] }) });
    render(<ResumenCurso periodo="2026-1" asignaturaInicial="99999999" />);
    const texto = await screen.findByText("El curso 99999999 no tiene cargas publicadas en las carreras a su cargo.");
    expect(texto).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/de su alcance/);
  });

  it.each([
    { caso: "porque la sección no tiene declaración" },
    { caso: "porque su declaración deja un PI sin tipo" },
  ])("P7 dice «Declaración pendiente.» con la declaración que falta y con la incompleta ($caso)", async () => {
    abrirP7(
      avance([{ ...fila(22, "412", "PUBLICADA", 8, { listo: false, motivo: "DECLARACION_PENDIENTE" }), asignatura: QUIMICA }], { PUBLICADA: 1 }),
    );
    const item = (await screen.findAllByRole("listitem")).find((li) => li.textContent?.includes("412"))!;
    expect(item).toHaveTextContent("Declaración pendiente.");
    expect(item.textContent).not.toMatch(/Falta la declaración del análisis/);
  });
});

describe("US-230 · P12 dice el 409 del R-18 con el texto de la API", () => {
  // Spec 022, T355. La descarga pasó de «Resumen del curso» a P12 (FR-174), así que el aviso del 409 de varias carreras sale debajo
  // de «Descargar el R-18», y el texto ya no dice «propuesto» (decisión del 2026-12-10, AD-355).
  observarGuardado();

  it("P12 muestra el aviso del 409 del R-18 con el texto de la API, que ya no dice «propuesto»", async () => {
    const detail = "El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18.";
    const { r22 } = abrirP12(cursoDescargable, { r22: () => errorJson(409, detail) });
    const boton = await screen.findByRole("button", { name: "Descargar el R-18" });
    await userEvent.click(boton);
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(document.body.textContent).not.toMatch(/propuesto/i);
    expect(r22()).toHaveLength(1);
    expect(guardados).toEqual([]);
    expect(boton).toBeEnabled();
  });
});
