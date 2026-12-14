// Spec 023, US-291 y US-292. Escenarios @delegado_a_vitest de consejo_y_antes_de_subir.feature del Back. Cada «it» lleva el título
// exacto del escenario, y las pruebas sin escenario propio cuidan lo que la spec dice que no cambia (AD-363 y AD-364).
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResultadoCarga } from "../../src/pantallas/ResultadoCarga";
import { SubirExport } from "../../src/pantallas/SubirExport";
import { CORREGIR_SIN_FILAS_ACEPTADAS, QUE_CORREGIR_FILA, queCorregir } from "../../src/servicios/ayudas";
import type { Constancia, Rechazo } from "../../src/servicios/tipos";
import { constancia31, constancia31ConCeldaVacia } from "../../e2e/api_simulada";
import { constanciaLimpia, seccionPublicada } from "../respuestas";

const CONSEJO_NIVEL_VACIO = "Algunas filas traen una celda de PI sin nivel. Escriba el nivel de 1 a 4 de cada estudiante en cada PI.";
const CONSEJO_NIVEL_NO_NUMERICO = "Algunas filas traen un nivel que no es un entero, como 3,5. Escriba un nivel entero de 1 a 4.";
const LINEA_NUEVA =
  "Cada estudiante lleva un nivel de 1 a 4 en cada PI. Una celda vacía puede dejar fuera la fila completa de ese estudiante. Un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo.";
// La frase vieja se arma por partes para que este archivo no la copie.
const FRASE_VIEJA = ["deje su", "celda vacía"].join(" ");

/** El plan de la 410 mide 5.1, 5.2 y 5.3; con FR-194 el Back agrega los otros PI del plan al mensaje de la fila. */
const PLAN_410 = ["5.1", "5.2", "5.3"];

function vacio(fila: number, pi: string): Rechazo {
  const otros = PLAN_410.filter((p) => p !== pi);
  const tambien = otros.length > 0 ? `, también de ${otros.join(" y ")}` : "";
  return { fila, pi, motivo: "NIVEL_VACIO", efecto: "RECHAZA_FILA", mensaje: `Fila ${fila}, PI ${pi}, celda sin nivel. La fila completa queda fuera${tambien}.` };
}

function noNumerico(fila: number, pi: string): Rechazo {
  return {
    fila,
    pi,
    motivo: "NIVEL_NO_NUMERICO",
    efecto: "RECHAZA_FILA",
    mensaje: `Fila ${fila}, PI ${pi}, valor que no es un nivel de 1 a 4. La fila completa queda fuera.`,
  };
}

/** La carga 7 de la 410 de 450002, con 11 filas leídas, a la que cada escenario suma lo suyo. */
function carga410(cambios: Partial<Constancia>): Constancia {
  return { ...constanciaLimpia, filas_de_datos: 11, filas_leidas: 11, ...cambios };
}

function abrirP4(constancia: Constancia) {
  return render(
    <ResultadoCarga cargaId={constancia.carga_id} rol="PROFESOR" constanciaInicial={constancia} alVolver={vi.fn()} />,
  );
}

function abrirP3() {
  render(<SubirExport seccion={seccionPublicada} alResultado={vi.fn()} alVolver={vi.fn()} alVerResultado={vi.fn()} />);
  return within(screen.getByRole("region", { name: "Antes de subir" })).getAllByRole("listitem");
}

const consejoDeP4 = () => screen.getByText(/^Qué corregir\. /, { selector: "p" }).textContent;

describe("US-291 · P4 da el consejo de la celda vacía", () => {
  it("Una carga publicada con una fila rechazada por la celda vacía muestra su consejo", () => {
    const rechazo = vacio(3, "5.2");
    abrirP4(carga410({ estado: "PUBLICADA", filas_aceptadas: 10, filas_rechazadas: 1, rechazos: [rechazo] }));
    expect(screen.getByText(`Qué corregir. ${CONSEJO_NIVEL_VACIO}`, { selector: "p" })).toBeInTheDocument();
    expect(screen.getAllByText(/^Qué corregir/)).toHaveLength(1);
    expect(QUE_CORREGIR_FILA.get("NIVEL_VACIO")).toBe(CONSEJO_NIVEL_VACIO);
    const tabla = screen.getByRole("table", { name: "Filas rechazadas" });
    expect(within(tabla).getByText(rechazo.mensaje)).toBeInTheDocument();
    expect(consejoDeP4()).not.toMatch(/Blackboard/);
  });

  it("Los consejos de la celda vacía y del nivel no numérico van en el orden en que aparece cada motivo", () => {
    abrirP4(
      carga410({
        estado: "PUBLICADA",
        filas_aceptadas: 8,
        filas_rechazadas: 3,
        rechazos: [noNumerico(3, "5.1"), vacio(5, "5.2"), vacio(6, "5.2")],
      }),
    );
    expect(consejoDeP4()).toBe(`Qué corregir. ${CONSEJO_NIVEL_NO_NUMERICO} ${CONSEJO_NIVEL_VACIO}`);
  });

  it("El orden de los consejos sigue a la carga y no a la tabla cuando la celda vacía aparece primero", () => {
    abrirP4(
      carga410({
        estado: "PUBLICADA",
        filas_aceptadas: 9,
        filas_rechazadas: 2,
        rechazos: [vacio(3, "5.2"), noNumerico(5, "5.1")],
      }),
    );
    expect(consejoDeP4()).toBe(`Qué corregir. ${CONSEJO_NIVEL_VACIO} ${CONSEJO_NIVEL_NO_NUMERICO}`);
  });

  it("Una carga sin filas aceptadas por celdas vacías muestra el consejo de la tabla de rechazos", () => {
    const rechazos = Array.from({ length: 11 }, (_, i) => vacio(i + 2, "5.3"));
    const constancia = carga410({
      estado: "RECHAZADA",
      filas_aceptadas: 0,
      filas_rechazadas: 11,
      mensaje: "Ninguna fila se pudo aceptar. La carga no se publicó.",
      rechazos,
    });
    const { container } = abrirP4(constancia);
    expect(screen.getByText(`Qué corregir. ${CORREGIR_SIN_FILAS_ACEPTADAS}`, { selector: "p" })).toBeInTheDocument();
    expect(CORREGIR_SIN_FILAS_ACEPTADAS).toBe(
      "Corrija en el export cada fila de la tabla de rechazos y suba el export nuevo. Si el export no lo armó usted, " +
        "pida uno corregido a quien prepara el de su curso.",
    );
    expect(container.textContent).not.toMatch(/Blackboard/);
  });

  it("Una carga rechazada con filas aceptadas y solo celdas vacías no da consejo de nivel, porque MOTIVOS_DE_NIVEL no cambia", () => {
    const constancia = carga410({ estado: "RECHAZADA", filas_aceptadas: 3, filas_rechazadas: 1, rechazos: [vacio(3, "5.2")] });
    expect(queCorregir(constancia, "PROFESOR")).toBeNull();
    // Con un motivo de nivel de los de siempre, el consejo sigue sin traer el de la celda vacía.
    const mezclada = carga410({
      estado: "RECHAZADA",
      filas_aceptadas: 3,
      filas_rechazadas: 2,
      rechazos: [noNumerico(2, "5.1"), vacio(3, "5.2")],
    });
    expect(queCorregir(mezclada, "PROFESOR")).toBe(CONSEJO_NIVEL_NO_NUMERICO);
  });
});

describe("US-292 · «Antes de subir» pide un nivel en cada PI", () => {
  it("«Antes de subir» pide un nivel en cada PI y no aconseja dejar una celda vacía", () => {
    const lineas = abrirP3().map((l) => l.textContent);
    expect(lineas).toContain(LINEA_NUEVA);
    // Tercera línea fija, después de la de las columnas, la del nombre y la del tipo puntos, y antes de la de Username.
    expect(lineas.indexOf(LINEA_NUEVA)).toBe(3);
    expect(lineas).toHaveLength(6);
    for (const linea of lineas) expect(linea).not.toContain(FRASE_VIEJA);
  });

  it("Ningún texto del Front ni prueba copia el consejo viejo de la celda vacía", () => {
    const fuentes = {
      ...import.meta.glob("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }),
      ...import.meta.glob("../**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }),
    } as Record<string, string>;
    expect(Object.keys(fuentes).length).toBeGreaterThan(50);
    const copias = Object.entries(fuentes)
      .filter(([, texto]) => texto.includes(FRASE_VIEJA))
      .map(([ruta]) => ruta);
    expect(copias).toEqual([]);
  });
});

describe("T432 · La API simulada de los humos trae una carga con NIVEL_VACIO", () => {
  it("La carga 31 con celda vacía trae un rechazo NIVEL_VACIO con consejo y concilia sus filas", () => {
    expect(constancia31ConCeldaVacia.rechazos.map((r) => r.motivo)).toEqual(["NIVEL_VACIO"]);
    expect(constancia31ConCeldaVacia.filas_aceptadas + constancia31ConCeldaVacia.filas_rechazadas).toBe(constancia31ConCeldaVacia.filas_leidas);
    expect(queCorregir(constancia31ConCeldaVacia, "PROFESOR")).toBe(CONSEJO_NIVEL_VACIO);
    // La carga de siempre no cambia de forma: sigue con sus 12 rechazos de fila. Desde el 2026-12-14 son NIVEL_NO_NUMERICO,
    // porque un nivel fuera de 1 a 4 ya no deja publicar la carga (hasta el 2026-12-13, NIVEL_FUERA_DE_ESCALA).
    expect(new Set(constancia31.rechazos.map((r) => r.motivo))).toEqual(new Set(["NIVEL_NO_NUMERICO"]));
  });
});
