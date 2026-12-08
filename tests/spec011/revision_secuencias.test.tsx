import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Competencias } from "../../src/pantallas/Competencias";
import { json, simularApi, type Respuesta } from "../ayudas";
import {
  competenciasAmb2026_2,
  competenciasAmbFiltradas,
  evolucionG4,
  evolucionG4Filtrada,
  PROFESOR_413,
  PROFESOR_UNO,
} from "../respuestas_competencias";

// Revisión final de la spec 011. P10 trabaja con tokens: cada cambio de periodo, de competencia o de filtro efectivo crea un
// token nuevo para la ruta que depende de él, retira en el mismo dibujo su resultado y su error, y una respuesta o un error de un
// token viejo no cambia nada. Estas pruebas recorren secuencias de cambios con respuestas diferidas que llegan en cualquier orden,
// con 200 o 500, y después de cada paso comprueban tres invariantes:
//   1. lo visible corresponde solo al token vigente;
//   2. no queda ningún error de un token viejo;
//   3. el éxito solo se anuncia cuando el token vigente terminó sin errores.

type Prof = "T" | "X"; // Todos o «Profesor Inventado Uno»
type Comp = "" | "G3" | "G4";
type Ruta = "24" | "25G3" | "25G4";
interface Llamada {
  n: number;
  ruta: Ruta;
  p: Prof;
  estado: "pendiente" | 200 | 500;
  soltar: (r: Respuesta) => void;
}
type Paso =
  | { k: "prof"; v: Prof }
  | { k: "comp"; v: Comp }
  | { k: "res"; ruta: Ruta; p: Prof; i: number; s: 200 | 500 };

const NOMBRE: Record<Prof, string> = { T: "Todos", X: PROFESOR_UNO };
const PROFESORES = [PROFESOR_413, PROFESOR_UNO];
const base = "GET /api/resumen-carrera/competencias";
const filtroX = "&profesor=Profesor+Inventado+Uno";

function cuerpo(ruta: Ruta, p: Prof) {
  if (ruta === "24") return p === "T" ? { ...competenciasAmb2026_2, profesores: PROFESORES } : { ...competenciasAmbFiltradas, profesores: PROFESORES };
  const codigo = ruta === "25G4" ? "G4" : "G3";
  const original = p === "T" ? evolucionG4 : evolucionG4Filtrada;
  return { ...original, competencia: { ...original.competencia, codigo }, profesores: PROFESORES };
}

function montar() {
  const llamadas: Llamada[] = [];
  const claves: Record<string, [Ruta, Prof]> = {
    [`${base}?periodo=2026-2`]: ["24", "T"],
    [`${base}?periodo=2026-2${filtroX}`]: ["24", "X"],
    [`${base}/evolucion?competencia=G4`]: ["25G4", "T"],
    [`${base}/evolucion?competencia=G4${filtroX}`]: ["25G4", "X"],
    [`${base}/evolucion?competencia=G3`]: ["25G3", "T"],
    [`${base}/evolucion?competencia=G3${filtroX}`]: ["25G3", "X"],
  };
  const rutas: Record<string, () => Promise<Respuesta>> = {};
  for (const [clave, [ruta, p]] of Object.entries(claves)) {
    rutas[clave] = () =>
      new Promise<Respuesta>((ok) => {
        const llamada: Llamada = { n: llamadas.length, ruta, p, estado: "pendiente", soltar: ok };
        llamadas.push(llamada);
      });
  }
  simularApi(rutas);
  return llamadas;
}

const pendiente = (l: Llamada | undefined) => l !== undefined && l.estado === "pendiente";

async function correr(pasos: Paso[]) {
  const llamadas = montar();
  const u = userEvent.setup();
  render(<Competencias periodo="2026-2" />);
  let p: Prof = "T";
  let c: Comp = "";
  let desde24 = 0;
  let desde25 = 0;
  let armado = false;
  // La sección «Evolución de una competencia» se ve mientras el selector tiene opciones: tras un 500 de la ruta 24 vigente se oculta.
  let seccion = false;
  const llamadaDe = (ruta: Ruta, prof: Prof, desde: number) => llamadas.find((l) => l.ruta === ruta && l.p === prof && l.n >= desde);
  const ruta25 = (): Ruta => (c === "G4" ? "25G4" : "25G3");

  async function comprobar(paso: string) {
    await waitFor(() => {
      expect(llamadaDe("24", p, desde24), `${paso}: la ruta 24 del token vigente sale`).toBeDefined();
      if (c !== "") expect(llamadaDe(ruta25(), p, desde25), `${paso}: la ruta 25 del token vigente sale`).toBeDefined();
    });
    await new Promise((r) => setTimeout(r, 25));
    const v24 = llamadaDe("24", p, desde24)!;
    const v25 = c === "" ? undefined : llamadaDe(ruta25(), p, desde25)!;
    const texto = document.body.textContent ?? "";
    const matriz = screen.queryByRole("region", { name: "Matriz de competencias" });
    // 1. Lo visible corresponde solo al token vigente: matriz y evolución solo con la respuesta 200 del token, del filtro vigente.
    expect(matriz !== null, `${paso}: matriz`).toBe(v24.estado === 200);
    if (matriz) {
      const g4 = within(matriz).getByRole("button", { name: /^Ver el detalle de G4 en REFUERZO/ });
      expect(g4.textContent, `${paso}: la matriz es la de ${NOMBRE[p]}`).toContain(p === "T" ? "12 de 15" : "4 de 5");
    }
    expect(texto.includes("Cargando las competencias por estadío…"), `${paso}: espera de la matriz`).toBe(v24.estado === "pendiente");
    const valores = screen.queryByRole("region", { name: /^Valores por periodo de / });
    expect(valores !== null, `${paso}: evolución`).toBe(seccion && v25?.estado === 200);
    if (valores) {
      expect(valores.getAttribute("aria-label"), `${paso}: evolución de la competencia vigente`).toBe(`Valores por periodo de ${c}`);
      expect(valores.textContent, `${paso}: la evolución es la de ${NOMBRE[p]}`).toContain(p === "T" ? "12 de 15" : "4 de 5");
      if (p === "X") expect(valores.textContent).not.toContain("12 de 15");
    }
    expect(texto.includes("Cargando la evolución de la competencia…"), `${paso}: espera de la evolución`).toBe(seccion && pendiente(v25));
    // 2. Ningún error de un token viejo: solo los 500 de las peticiones del token vigente, cada uno una vez.
    const visibles = (texto.match(/Falla simulada \d+/g) ?? []).sort();
    const esperados = [v24, seccion ? v25 : undefined].filter((l): l is Llamada => l !== undefined && l.estado === 500).map((l) => `Falla simulada ${l.n}`).sort();
    expect(visibles, `${paso}: errores visibles`).toEqual(esperados);
    // 3. El éxito solo se anuncia con el token vigente terminado sin errores.
    const aviso = document.querySelector("[data-componente='cifras-actualizadas']")?.textContent ?? "";
    if (aviso !== "") {
      expect(aviso, `${paso}: texto del aviso`).toBe(`Cifras actualizadas para ${NOMBRE[p]}.`);
      expect(v24.estado, `${paso}: aviso con la ruta 24 terminada`).toBe(200);
      if (v25) expect(v25.estado, `${paso}: aviso con la ruta 25 terminada`).toBe(200);
    }
    return { aviso, v24, v25 };
  }

  const filtro = () => screen.getByRole("combobox", { name: "Profesor" });
  const selector = () => screen.getByRole("combobox", { name: "Competencia" });
  await comprobar("arranque");
  const avisos: string[] = [];
  for (const [i, paso] of pasos.entries()) {
    const nombre = `paso ${i + 1} ${JSON.stringify(paso)}`;
    if (paso.k === "prof") {
      desde24 = llamadas.length;
      desde25 = llamadas.length;
      p = paso.v;
      armado = true;
      await u.selectOptions(filtro(), paso.v === "T" ? "" : PROFESOR_UNO);
    } else if (paso.k === "comp") {
      desde25 = llamadas.length;
      c = paso.v;
      await u.selectOptions(selector(), paso.v);
    } else {
      const l = llamadas.filter((x) => x.ruta === paso.ruta && x.p === paso.p)[paso.i];
      expect(l, `${nombre}: existe la llamada`).toBeDefined();
      l.estado = paso.s;
      if (paso.ruta === "24" && l === llamadaDe("24", p, desde24)) seccion = paso.s === 200;
      l.soltar(paso.s === 200 ? json(200, cuerpo(l.ruta, l.p)) : json(500, { detail: `Falla simulada ${l.n}` }));
    }
    const { aviso, v24, v25 } = await comprobar(nombre);
    avisos.push(aviso);
    // Completitud: con un filtro cambiado y las rutas del token vigente terminadas en 200, el aviso sí se anuncia.
    if (armado && v24.estado === 200 && (v25 === undefined || v25.estado === 200) && paso.k === "res") {
      expect(aviso, `${nombre}: se anuncia el éxito`).toBe(`Cifras actualizadas para ${NOMBRE[p]}.`);
      armado = false;
    }
    if (armado && ((v24.estado === 500 && v25?.estado !== "pendiente") || v25?.estado === 500)) armado = false;
  }
  return avisos;
}

const r = (ruta: Ruta, p: Prof, i: number, s: 200 | 500): Paso => ({ k: "res", ruta, p, i, s });
const prof = (v: Prof): Paso => ({ k: "prof", v });
const comp = (v: Comp): Paso => ({ k: "comp", v });

const SECUENCIAS: Array<[string, Paso[]]> = [
  ["Todos, Profesor pendiente, Todos: la matriz anterior no vuelve y no se anuncia antes de tiempo", [r("24", "T", 0, 200), prof("X"), prof("T"), r("24", "X", 0, 200), r("24", "T", 1, 200)]],
  [
    "G4, G3 pendiente, G4: la evolución vieja no vuelve ni junto al 500 nuevo",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), comp("G3"), comp("G4"), r("25G3", "T", 0, 500), r("25G4", "T", 1, 200)],
  ],
  ["Profesor con 500 y vuelta a Todos con 200: el error no se conserva", [r("24", "T", 0, 200), prof("X"), r("24", "X", 0, 500), prof("T"), r("24", "T", 1, 200)]],
  [
    "ruta 24 con 200 y ruta 25 con 500: no se anuncia éxito",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 200), r("25G4", "X", 0, 500)],
  ],
  [
    "respuestas viejas en desorden con 500 y 200",
    [
      r("24", "T", 0, 200), comp("G4"), prof("X"), comp("G3"), prof("T"),
      r("25G3", "X", 0, 500), r("24", "X", 0, 200), r("25G4", "X", 0, 200), r("25G3", "T", 0, 200), r("24", "T", 1, 200),
    ],
  ],
  [
    "quitar y volver a elegir la misma competencia",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), comp(""), comp("G4"), r("25G4", "T", 1, 500), comp("G3"), r("25G3", "T", 0, 200)],
  ],
  [
    "error en la 24 y recuperación al cambiar de filtro",
    [r("24", "T", 0, 200), prof("X"), comp("G4"), r("24", "X", 0, 500), r("25G4", "X", 0, 200), prof("T"), r("25G4", "T", 0, 200), r("24", "T", 1, 200)],
  ],
  [
    "todas las respuestas llegan al revés",
    [r("24", "T", 0, 200), comp("G3"), prof("X"), prof("T"), prof("X"), r("25G3", "X", 1, 200), r("24", "X", 1, 200), r("24", "T", 1, 500), r("25G3", "T", 1, 500)],
  ],
];

describe("P10 · secuencias de cambios con respuestas diferidas y tres invariantes", () => {
  it.each(SECUENCIAS)("%s", async (_nombre, pasos) => {
    await correr(pasos);
  });
});
