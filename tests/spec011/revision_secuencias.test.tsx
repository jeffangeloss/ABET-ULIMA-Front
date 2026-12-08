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
/** Qué trae un 200 de la ruta 24: las competencias de siempre, solo G3 o ninguna (sin mapeo). */
type Variante = "normal" | "g3" | "vacio";
interface Llamada {
  n: number;
  ruta: Ruta;
  p: Prof;
  estado: "pendiente" | 200 | 500;
  v: Variante;
  /** La lista `profesores` de este 200 no trae al profesor «Profesor Inventado Uno». */
  sinX: boolean;
  soltar: (r: Respuesta) => void;
}
type Paso =
  | { k: "prof"; v: Prof }
  | { k: "comp"; v: Comp }
  | { k: "res"; ruta: Ruta; p: Prof; i: number; s: 200 | 500; v?: Variante; sinX?: boolean };

const NOMBRE: Record<Prof, string> = { T: "Todos", X: PROFESOR_UNO };
const PROFESORES = [PROFESOR_413, PROFESOR_UNO];
const base = "GET /api/resumen-carrera/competencias";
const filtroX = "&profesor=Profesor+Inventado+Uno";

const listaDe = (l: Llamada) => (l.sinX ? [PROFESOR_413] : PROFESORES);

/** Cada 200 lleva la marca de su llamada («‹n›») en el DOM: en la carrera de la ruta 24 y en los periodos de la 25. */
function cuerpo(l: Llamada) {
  const marca = `‹${l.n}›`;
  if (l.ruta === "24") {
    const original = l.p === "T" ? competenciasAmb2026_2 : competenciasAmbFiltradas;
    const competencias =
      l.v === "vacio" ? [] : l.v === "g3" ? original.competencias.filter((c) => c.codigo === "G3") : original.competencias;
    return { ...original, competencias, profesores: listaDe(l), carrera: { ...original.carrera, nombre: marca } };
  }
  const codigo = l.ruta === "25G4" ? "G4" : "G3";
  const original = l.p === "T" ? evolucionG4 : evolucionG4Filtrada;
  return {
    ...original,
    competencia: { ...original.competencia, codigo },
    profesores: listaDe(l),
    periodos: original.periodos.map((x) => ({ ...x, periodo: `${x.periodo} ${marca}` })),
  };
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
        const llamada: Llamada = { n: llamadas.length, ruta, p, estado: "pendiente", v: "normal", sinX: false, soltar: ok };
        llamadas.push(llamada);
      });
  }
  const api = simularApi(rutas);
  // `registro` es el registro completo de `fetch`: también cuenta las URL que nadie simuló, aunque su error se descarte.
  return { llamadas, registro: api.llamadas };
}

/** La URL que pide cada clave del modelo (`24|p` o `25|c|p`). */
function urlDe(clave: string): string {
  const [ruta, a, b] = clave.split("|");
  const filtro = (p: string) => (p === "X" ? filtroX : "");
  return ruta === "24" ? `${base}?periodo=2026-2${filtro(a)}` : `${base}/evolucion?competencia=${a}${filtro(b)}`;
}

const pendiente = (l: Llamada | undefined) => l !== undefined && l.estado === "pendiente";
const OPCIONES: Record<Variante, string[]> = { normal: ["G3", "G4"], g3: ["G3"], vacio: [] };

async function correr(pasos: Paso[]) {
  const { llamadas, registro } = montar();
  const u = userEvent.setup();
  render(<Competencias periodo="2026-2" />);
  // El modelo de lo que P10 debe mostrar, escrito a partir de las reglas y no del código. `p` y `c` son las elecciones: solo las
  // cambian el usuario o un 200 vigente de la ruta 24 que no trae la competencia. `opciones` son las del selector confirmado: solo
  // las cambia un 200 vigente de la ruta 24, y un 500 no las toca ni toca las elecciones, así que la ruta 25 de la elección vigente
  // sigue pidiéndose. La sección de la evolución se ve con selector confirmado y sin error de la ruta 24 vigente.
  let p: Prof = "T";
  let c: Comp = "";
  let opciones: string[] = [];
  // Las listas `profesores` confirmadas: la de la ruta 24 y la de la ruta 25 de una competencia. El profesor se normaliza a «Todos»
  // solo si están confirmadas todas las del contexto vigente y no lo traen; si falta alguna, decide el 200 de la que falta.
  let lista24: string[] | null = null;
  let lista25: { c: Comp; lista: string[] } | null = null;
  let desde24 = 0;
  let desde25 = 0;
  let armado = false;
  const unidas = () => [...(lista24 ?? []), ...(c !== "" && lista25?.c === c ? lista25.lista : [])];
  const normalizar = () => {
    const completas = lista24 !== null && (c === "" || lista25?.c === c);
    if (p === "X" && completas && !unidas().includes(PROFESOR_UNO)) {
      p = "T";
      armado = true;
    }
  };
  const claves = (): Array<string | null> => [`24|${p}`, c === "" ? null : `25|${c}|${p}`];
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
    const seccion = opciones.length > 0 && v24.estado !== 500;
    // Sin competencia efectiva, la ruta 25 no se pide: ninguna llamada de la 25 nace después del cambio.
    if (c === "") expect(llamadas.filter((l) => l.ruta !== "24" && l.n >= desde25), `${paso}: sin competencia no hay ruta 25`).toEqual([]);
    const texto = document.body.textContent ?? "";
    // El selector «Profesor» aparece cuando hay opciones; mientras no, el filtro solo puede ser «Todos».
    const elegido = (screen.queryByRole("combobox", { name: "Profesor" }) as HTMLSelectElement | null)?.value ?? "";
    expect(elegido, `${paso}: el filtro elegido`).toBe(p === "T" ? "" : PROFESOR_UNO);
    const matriz = screen.queryByRole("region", { name: "Matriz de competencias" });
    // 1. Lo visible corresponde solo a la llamada del token vigente, que cada 200 marca con su número.
    const veMatriz = v24.estado === 200 && v24.v !== "vacio";
    expect(matriz !== null, `${paso}: matriz`).toBe(veMatriz);
    expect(texto.includes("aún no tiene el mapeo de competencias por estadío"), `${paso}: sin mapeo`).toBe(v24.estado === 200 && v24.v === "vacio");
    if (matriz) {
      const g = v24.v === "g3" ? "G3" : "G4";
      const boton = within(matriz).getByRole("button", { name: new RegExp(`^Ver el detalle de ${g} en ${v24.v === "g3" ? "INICIAL" : "REFUERZO"}`) });
      if (v24.v === "normal") expect(boton.textContent, `${paso}: la matriz es la de ${NOMBRE[p]}`).toContain(p === "T" ? "12 de 15" : "4 de 5");
    }
    expect(texto.includes("Cargando las competencias por estadío…"), `${paso}: espera de la matriz`).toBe(v24.estado === "pendiente");
    const valores = screen.queryByRole("region", { name: /^Valores por periodo de / });
    expect(valores !== null, `${paso}: evolución`).toBe(seccion && v25?.estado === 200);
    if (valores) {
      expect(valores.getAttribute("aria-label"), `${paso}: evolución de la competencia efectiva`).toBe(`Valores por periodo de ${c}`);
      expect(valores.textContent, `${paso}: la evolución es la de ${NOMBRE[p]}`).toContain(p === "T" ? "12 de 15" : "4 de 5");
      if (p === "X") expect(valores.textContent).not.toContain("12 de 15");
    }
    expect(texto.includes("Cargando la evolución de la competencia…"), `${paso}: espera de la evolución`).toBe(seccion && pendiente(v25));
    if (seccion) expect((screen.getByRole("combobox", { name: "Competencia" }) as HTMLSelectElement).value, `${paso}: valor del selector`).toBe(c);
    else expect(screen.queryByRole("combobox", { name: "Competencia" }), `${paso}: sin selector`).toBeNull();
    const marcas = Array.from(new Set(texto.match(/‹\d+›/g) ?? [])).sort();
    const esperadasMarcas = [veMatriz ? v24 : undefined, seccion && v25?.estado === 200 ? v25 : undefined]
      .filter((l): l is Llamada => l !== undefined)
      .map((l) => `‹${l.n}›`)
      .sort();
    expect(marcas, `${paso}: solo se ven las marcas de las llamadas vigentes`).toEqual(esperadasMarcas);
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
  expect(registro.map((x) => x.clave), "arranque: la única petición es la 24 de Todos").toEqual([urlDe("24|T")]);
  const avisos: string[] = [];
  for (const [i, paso] of pasos.entries()) {
    const nombre = `paso ${i + 1} ${JSON.stringify(paso)}`;
    const antes = claves();
    const nAntes = llamadas.length;
    const rAntes = registro.length;
    let respuesta: (() => void) | undefined;
    if (paso.k === "prof") {
      expect(paso.v, `${nombre}: elegir el mismo profesor no es un paso`).not.toBe(p);
      p = paso.v;
      armado = true;
    } else if (paso.k === "comp") {
      c = paso.v;
      if (c === "") normalizar();
    } else {
      const l = llamadas.filter((x) => x.ruta === paso.ruta && x.p === paso.p)[paso.i];
      expect(l, `${nombre}: existe la llamada`).toBeDefined();
      const vigente24 = paso.ruta === "24" && l === llamadaDe("24", p, desde24);
      const vigente25 = c !== "" && paso.ruta === ruta25() && l === llamadaDe(ruta25(), p, desde25);
      l.estado = paso.s;
      l.v = paso.v ?? "normal";
      l.sinX = paso.sinX ?? false;
      if (vigente24 && paso.s === 200) {
        opciones = OPCIONES[l.v];
        lista24 = listaDe(l);
        if (c !== "" && !opciones.includes(c)) c = "";
        normalizar();
      } else if (vigente25 && paso.s === 200) {
        lista25 = { c, lista: listaDe(l) };
        normalizar();
      }
      respuesta = () => l.soltar(paso.s === 200 ? json(200, cuerpo(l)) : json(500, { detail: `Falla simulada ${l.n}` }));
    }
    // Cada clave que cambia pide exactamente una llamada nueva, y la clave que pasa a null no pide ninguna.
    const despues = claves();
    const esperadas = despues.filter((k, j) => k !== null && k !== antes[j]).length;
    if (despues[0] !== antes[0]) desde24 = nAntes;
    if (despues[1] !== antes[1]) desde25 = nAntes;
    if (paso.k === "prof") await u.selectOptions(filtro(), paso.v === "T" ? "" : PROFESOR_UNO);
    else if (paso.k === "comp") await u.selectOptions(selector(), paso.v);
    else respuesta!();
    const { aviso, v24, v25 } = await comprobar(nombre);
    expect(llamadas.length - nAntes, `${nombre}: llamadas nuevas exactas`).toBe(esperadas);
    // Y en el registro completo de `fetch`, las URL nuevas son exactamente las que el modelo espera: ninguna de más, simulada o no.
    const urlsEsperadas = despues.filter((k, j) => k !== null && k !== antes[j]).map((k) => urlDe(k!));
    expect(registro.slice(rAntes).map((x) => x.clave).sort(), `${nombre}: URL nuevas del registro completo`).toEqual(urlsEsperadas.sort());
    avisos.push(aviso);
    // Completitud: con un filtro cambiado y las rutas del token vigente terminadas en 200, el aviso sí se anuncia, en cualquier
    // paso (también al quitar la competencia con la ruta 24 ya lista).
    const termino = v24.estado !== "pendiente" && !pendiente(v25);
    if (armado && termino) {
      if (v24.estado === 200 && (v25 === undefined || v25.estado === 200)) {
        expect(aviso, `${nombre}: se anuncia el éxito`).toBe(`Cifras actualizadas para ${NOMBRE[p]}.`);
      }
      armado = false;
    }
  }
  return avisos;
}

const r = (ruta: Ruta, p: Prof, i: number, s: 200 | 500, v?: Variante, sinX?: boolean): Paso => ({ k: "res", ruta, p, i, s, v, sinX });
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
    "error en la 24 y recuperación al cambiar de filtro: la competencia vuelve cuando la 24 se recupera con esa opción",
    [r("24", "T", 0, 200), prof("X"), comp("G4"), r("24", "X", 0, 500), r("25G4", "X", 0, 200), prof("T"), r("24", "T", 1, 200), r("25G4", "T", 0, 200)],
  ],
  [
    "todas las respuestas llegan al revés",
    [r("24", "T", 0, 200), comp("G3"), prof("X"), prof("T"), prof("X"), r("25G3", "X", 1, 200), r("24", "X", 1, 200), r("24", "T", 1, 500), r("25G3", "T", 1, 500)],
  ],
  [
    "quitar la competencia con la ruta 24 ya lista y el filtro cambiado anuncia las cifras",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 200), comp(""), r("25G4", "X", 0, 200)],
  ],
  [
    "G4, un 500 de la 24 y después un 200 sin mapeo: se anuncia con la matriz y no se pide la 25 oculta",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 500), prof("T"), r("24", "T", 1, 200, "vacio")],
  ],
  [
    "un 200 que trae solo G3: el selector queda en blanco y la evolución de G4 se retira",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 200, "g3"), r("25G4", "X", 0, 200)],
  ],
  [
    "G4, G3 y G4 con dos peticiones diferidas de G4: la vieja se resuelve primero y se ignora, y después llega la nueva",
    [r("24", "T", 0, 200), comp("G4"), comp("G3"), comp("G4"), r("25G4", "T", 0, 200), r("25G4", "T", 1, 200)],
  ],
  [
    "listas sin el profesor: la 25 de G4 ya no lo trae y, con la 24 anterior sin él, pasa a Todos y pide las dos rutas de Todos",
    [r("24", "T", 0, 200, undefined, true), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 200, undefined, true), r("25G4", "X", 0, 200, undefined, true), r("24", "T", 1, 200), r("25G4", "T", 1, 200)],
  ],
  [
    "un 500 de la 24 del profesor y después la 25 de G3 sin él: pasa a Todos y retira el error",
    [r("24", "T", 0, 200, undefined, true), comp("G4"), r("25G4", "T", 0, 200), prof("X"), comp("G3"), r("24", "X", 0, 500), r("25G3", "X", 0, 200, undefined, true), r("24", "T", 1, 200), r("25G3", "T", 0, 200)],
  ],
  [
    "la 25 de G3 sin el profesor con la 24 pendiente: pasa a Todos y la 24 vieja que llega después se ignora",
    [r("24", "T", 0, 200, undefined, true), comp("G4"), r("25G4", "T", 0, 200), prof("X"), comp("G3"), r("25G3", "X", 0, 200, undefined, true), r("24", "X", 0, 200), r("24", "T", 1, 200), r("25G3", "T", 0, 200)],
  ],
  [
    "quitar la competencia normaliza el profesor contra la lista de la ruta 24",
    [r("24", "T", 0, 200, undefined, true), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 200, undefined, true), comp(""), r("24", "T", 1, 200)],
  ],
  [
    "G4, un 500 de la 24 y la recuperación con G4: la elección vuelve y la 25 se pide otra vez",
    [r("24", "T", 0, 200), comp("G4"), r("25G4", "T", 0, 200), prof("X"), r("24", "X", 0, 500), prof("T"), r("24", "T", 1, 200), r("25G4", "T", 1, 200)],
  ],
];

describe("P10 · secuencias de cambios con respuestas diferidas y tres invariantes", () => {
  it.each(SECUENCIAS)("%s", async (_nombre, pasos) => {
    await correr(pasos);
  });
});
