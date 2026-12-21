// Ayudas de las pruebas de la spec 025 «Mi siguiente paso». Solo datos inventados del mundo de mundo_022() de los .feature: los cursos
// 999001 (secciones 901, 902 y 903) y 999002 (sección 901), las cuentas @example.invalid y el periodo vigente 2026-2.
import { render, screen, within } from "@testing-library/react";
import { App } from "../../src/App";
import { botonLegible } from "../../src/componentes/estilos";
import type { R18DelCurso } from "../../src/servicios/r18";
import type { Avance, CargaResumida, Constancia, Etapa, IndicadoresCarga, Mejora, R17DeSeccion, Seccion, Usuario } from "../../src/servicios/tipos";
import { constanciaLimpia } from "../respuestas";
import { borradorDe, declaracionDe, indicadoresConPi, mejoraVacia } from "../respuestas_mejora";
import { cursoCon, DECLARACION_AL_DIA, guardados, libro, listaLa, observarGuardado, pendiente, respuestaJson, simularRutas, type Manejador } from "../spec022/comun";

export { cursoCon, DECLARACION_AL_DIA, guardados, libro, listaLa, observarGuardado, pendiente, respuestaJson };

export const PERIODO = "2026-2";

const conEntrada = { dicta_en_periodo_vigente: true, coordina_en_periodo_vigente: [] as string[] };
export const profesor901: Usuario = { correo: "profesor.901@example.invalid", rol: "PROFESOR", ...conEntrada };
export const profesor902: Usuario = { correo: "profesor.902@example.invalid", rol: "PROFESOR", ...conEntrada };
export const profesor999002: Usuario = { correo: "profesor.999002@example.invalid", rol: "PROFESOR", ...conEntrada };
/** La coordinación del curso 999001, que dicta la 999001/902 cuando el escenario lo dice. */
export const coordinacionCurso = (coordina: string[] = ["999001"], dicta = true): Usuario => ({
  correo: "coordinacion.curso@example.invalid",
  rol: "COORDINADOR",
  alcance: { tipo: "CURSO", carreras: [], asignaturas: ["999001"] },
  dicta_en_periodo_vigente: dicta,
  coordina_en_periodo_vigente: coordina,
});
export const direccionAmb: Usuario = {
  correo: "direccion.amb@example.invalid",
  rol: "COORDINADOR",
  alcance: { tipo: "CARRERA", carreras: ["AMB"], asignaturas: [] },
  dicta_en_periodo_vigente: false,
  coordina_en_periodo_vigente: [],
};

const CURSOS = { "999001": "Curso de prueba R-18", "999002": "Curso de prueba de una sección" } as const;
type Codigo = keyof typeof CURSOS;

/** Los seccion_id inventados de cada sección del mundo, y 45 para una cuarta sección de 999002. */
const IDS: Record<string, number> = { "999001/901": 41, "999001/902": 42, "999001/903": 43, "999002/901": 44, "999002/902": 45 };
/** Las cargas inventadas de cada sección: 501 de la 999001/901 y 601 de la 999002/901, como en los .feature. */
const CARGAS: Record<string, number> = { "999001/901": 501, "999001/902": 502, "999001/903": 503, "999002/901": 601, "999002/902": 602 };

export const idDe = (seccion: string) => IDS[seccion];
export const cargaDe = (seccion: string) => CARGAS[seccion];

/** Una sección de la ruta 4 sin carga, con plan y donde la cuenta sube, con los campos de la spec 025. */
export function sinExport(seccion: string, cambios: Partial<Seccion> = {}): Seccion {
  const [codigo, numero] = seccion.split("/") as [Codigo, string];
  return {
    seccion_id: IDS[seccion],
    asignatura: { codigo, nombre: CURSOS[codigo] },
    numero,
    periodo: PERIODO,
    pi: ["1.1", "2.1"],
    tiene_plan: true,
    estado: "SIN_CARGA",
    carga_id: null,
    filas_leidas: null,
    filas_aceptadas: null,
    puede_subir: true,
    r17: { listo: false, motivo: "SIN_CARGA_PUBLICADA", provisional: null },
    cambios_sin_declarar: false,
    ...cambios,
  };
}

/** La sección con su carga PUBLICADA. Sin `r17`, el R-17 no está listo por falta de declaración. */
export function publicada(seccion: string, cambios: Partial<Seccion> = {}): Seccion {
  return sinExport(seccion, {
    estado: "PUBLICADA",
    carga_id: CARGAS[seccion],
    filas_leidas: 20,
    filas_aceptadas: 20,
    r17: { listo: false, motivo: "DECLARACION_PENDIENTE", provisional: false },
    ...cambios,
  });
}

/** La sección declarada sin cambios, con el R-17 listo. */
export const declarada = (seccion: string, cambios: Partial<Seccion> = {}) =>
  publicada(seccion, { r17: { listo: true, motivo: null, provisional: false }, ...cambios });

// --- Entrega 2: lo que dice `r17.declarada` y `r17.descargado` de la ruta 4 (contrato, sección 24.7) ------------------------------

/** El campo `r17` de un R-17 declarado, con lo que dice la ruta 4 de su descarga. */
const r17Declarado = (descargado: boolean): R17DeSeccion => ({ listo: true, motivo: null, provisional: false, declarada: true, descargado });

/** La sección declarada sin cambios y sin descargar por la cuenta: el paso 4 pendiente de la entrega 2. */
export const sinDescargar = (seccion: string, cambios: Partial<Seccion> = {}) => publicada(seccion, { r17: r17Declarado(false), ...cambios });

/** La sección declarada sin cambios y descargada por la cuenta: «Hecho». */
export const descargada = (seccion: string, cambios: Partial<Seccion> = {}) => publicada(seccion, { r17: r17Declarado(true), ...cambios });

/** La sección con más PI que la plantilla, declarada y sin cambios: no tiene R-17 para descargar. */
export const superaDeclarada = (seccion: string, cambios: Partial<Seccion> = {}) =>
  publicada(seccion, { r17: { listo: false, motivo: "SUPERA_PLANTILLA", provisional: null, declarada: true, descargado: false }, ...cambios });

/** La sección declarada con un borrador posterior: `cambios_sin_declarar` verdadero y el R-17 todavía listo. */
export const conCambios = (seccion: string) => declarada(seccion, { cambios_sin_declarar: true });

/** La sección de otra persona, que la cuenta ve y no sube (los dos campos en null). */
export const ajena = (s: Seccion): Seccion => ({ ...s, puede_subir: false, r17: null, cambios_sin_declarar: null });

/** La última carga RECHAZADA de una sección en la ruta 8. */
export function rechazadaDe(seccion: string, cargaId = 700): CargaResumida {
  const s = sinExport(seccion);
  return {
    carga_id: cargaId,
    estado: "RECHAZADA",
    seccion: { seccion_id: s.seccion_id, asignatura: s.asignatura.codigo, numero: s.numero, periodo: PERIODO },
    nombre_archivo: "export_inventado_rechazado.xlsx",
    sha256_corto: "aaaaaaaaaaaa",
    motivo: "SECCION_NO_COINCIDE",
    reemplaza_carga_id: null,
    reemplazada_por: null,
    subida_por: null,
    iniciada_en: "2026-12-01T10:00:00-05:00",
    terminada_en: "2026-12-01T10:00:05-05:00",
    filas_leidas: 0,
    filas_aceptadas: 0,
    filas_rechazadas: 0,
  };
}

// --- Las rutas 13 y 14 de una carga --------------------------------------------------------------------------------------------

/** La ruta 13 de una carga con los PI dados. Cada PI mide el SO de su primera cifra, o todos `so` si se da. */
export function indicadoresDe(cargaId: number, pis: string[] = ["1.1", "2.1"], so?: number): IndicadoresCarga {
  const base = indicadoresConPi(pis, cargaId);
  return { ...base, indicadores: base.indicadores.map((i) => ({ ...i, so: so ?? Number(i.pi.split(".")[0]) })) };
}

const texto = (pi: string) => ({ causa: `Causa inventada del PI ${pi}.`, accion: `Acción inventada del PI ${pi}.` });
export const textosDe = (pis: string[]) => Object.fromEntries(pis.map((pi) => [pi, texto(pi)]));

/** La ruta 14 con los PI escritos (`escritos`), con o sin declaración y con o sin un cambio posterior, sin catálogo. */
export function mejoraDe(ind: IndicadoresCarga, escritos: string[], estado: { declarada?: boolean; cambios?: boolean } = {}): Mejora {
  const pis = ind.indicadores.map((i) => i.pi);
  const declaracion = estado.declarada ? declaracionDe(ind, textosDe(pis)) : null;
  const borradorTextos = textosDe(escritos);
  if (estado.cambios) borradorTextos[pis[0]] = { causa: "Causa corregida e inventada.", accion: texto(pis[0]).accion };
  const borrador = escritos.length > 0 || estado.declarada ? borradorDe(ind, borradorTextos) : null;
  return { ...mejoraVacia, declaracion, borrador, borrador_pendiente: estado.cambios === true || (declaracion === null && borrador !== null) };
}

/** Lo que P13 pide de una carga publicada: su ruta 13 y su ruta 14. */
export interface Analisis {
  datos: IndicadoresCarga;
  mejora: Mejora;
}

/** La carga de la sección con sus PI, escritos como se pida. */
export function analisisDe(seccion: string, escritos: string[], estado: { declarada?: boolean; cambios?: boolean; pis?: string[]; so?: number } = {}): Analisis {
  const datos = indicadoresDe(CARGAS[seccion], estado.pis, estado.so);
  return { datos, mejora: mejoraDe(datos, escritos, estado) };
}

/** La constancia de la ruta 9 de la carga de una sección, en el estado que se pida. */
export function constanciaDe(seccion: string, estado: Constancia["estado"] = "PUBLICADA"): Constancia {
  const s = sinExport(seccion);
  return {
    ...constanciaLimpia,
    carga_id: CARGAS[seccion],
    estado,
    seccion: { seccion_id: s.seccion_id, asignatura: s.asignatura.codigo, numero: s.numero, periodo: PERIODO },
    reemplazada_por: estado === "REEMPLAZADA" ? 900 : null,
    rechazos: [],
    avisos: [],
    mensaje: null,
  };
}

// --- La ruta 29 y la 17 --------------------------------------------------------------------------------------------------------

/** 999002 con su única sección lista. */
export const curso999002 = (cambios: Partial<R18DelCurso> = {}) => cursoCon([listaLa("901")], { asignatura: "999002", ...cambios });

/** El `r17` de una sección de la ruta 17 con su R-17 listo, y el de la que no lo tiene por falta de carga o de declaración. */
export const R17_LISTO: R17DeSeccion = { listo: true, motivo: null, provisional: false, declarada: true, descargado: false };
export const R17_SIN_CARGA: R17DeSeccion = { listo: false, motivo: "SIN_CARGA_PUBLICADA", provisional: null, declarada: false, descargado: false };
export const R17_SIN_DECLARAR: R17DeSeccion = { listo: false, motivo: "DECLARACION_PENDIENTE", provisional: false, declarada: false, descargado: false };

/** La ruta 17 con la etapa y el `r17` de cada sección dada, por «curso/número». Sin `r17`, la sección no trae el campo. */
export function avanceConR17(secciones: Record<string, [Etapa, R17DeSeccion | undefined]>): Avance {
  const base = avanceCon(Object.fromEntries(Object.entries(secciones).map(([k, [etapa]]) => [k, etapa])));
  return { ...base, secciones: base.secciones.map((fila, i) => ({ ...fila, r17: Object.values(secciones)[i][1] })) };
}

/** El curso declarado, al día y con lo que dice la ruta 29 de su descarga. */
export const cursoDeclarado = (numeros: string[], descargado: boolean | undefined, cambios: Partial<R18DelCurso> = {}) =>
  cursoCon(numeros.map(listaLa), { declaracion: DECLARACION_AL_DIA, ...(descargado === undefined ? {} : { descargado }), ...cambios });

/** La ruta 17 con la etapa de cada sección dada, por «curso/número». */
export function avanceCon(etapas: Record<string, Etapa>): Avance {
  const secciones = Object.entries(etapas).map(([seccion, etapa]) => {
    const s = sinExport(seccion);
    return { seccion_id: s.seccion_id, asignatura: s.asignatura, numero: s.numero, etapa, carga_id: etapa === "PUBLICADA" ? CARGAS[seccion] : null };
  });
  const conteo = { secciones: secciones.length, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 };
  for (const s of secciones) conteo[s.etapa] += 1;
  return { periodo: PERIODO, conteo, secciones };
}

// --- La aplicación entera ------------------------------------------------------------------------------------------------------

export interface Mundo {
  usuario: Usuario;
  /** La ruta 4. Una función responde según la llamada (por ejemplo, otra cosa después de declarar). */
  secciones?: Seccion[] | Manejador;
  cargas?: CargaResumida[];
  /** Las rutas 13 y 14 de cada carga, por carga_id. */
  analisis?: Record<number, Analisis>;
  /** La ruta 29 de cada curso, o la respuesta entera. Un curso que falta responde 409. */
  cursos?: Record<string, R18DelCurso | Response | Manejador>;
  avance?: Avance;
  fragmento?: string;
  /** Rutas de más o que reemplazan a las de arriba, por «MÉTODO /ruta» sin la consulta. */
  rutas?: Record<string, Manejador | Response>;
}

export const MSG_409 = "Ninguna sección del curso está a su cargo en el periodo.";

/** Pone la dirección, simula la sesión con cookie de la cuenta y las rutas del mundo, y monta App. */
export function abrir(m: Mundo) {
  window.history.replaceState(null, "", m.fragmento ?? "#/");
  const rutas: Record<string, Manejador | Response> = {
    "GET /api/sesion": respuestaJson(200, m.usuario),
    "GET /api/periodos": respuestaJson(200, { vigente: PERIODO, periodos: [PERIODO] }),
    "GET /api/secciones": typeof m.secciones === "function" ? m.secciones : respuestaJson(200, m.secciones ?? []),
    "GET /api/cargas": respuestaJson(200, m.cargas ?? []),
    "GET /api/resultados": respuestaJson(200, { periodo: PERIODO, so: [], secciones: [] }),
    "GET /api/avance": respuestaJson(200, m.avance ?? avanceCon({})),
    "GET /api/r18": (url, init) => {
      const c = m.cursos?.[url.searchParams.get("asignatura") ?? ""];
      if (c === undefined) return respuestaJson(409, { detail: MSG_409 });
      if (typeof c === "function") return c(url, init);
      return c instanceof Response ? c.clone() : respuestaJson(200, c);
    },
  };
  for (const [id, a] of Object.entries(m.analisis ?? {})) {
    rutas[`GET /api/cargas/${id}/indicadores`] = respuestaJson(200, a.datos);
    rutas[`GET /api/cargas/${id}/mejora`] = respuestaJson(200, a.mejora);
  }
  Object.assign(rutas, m.rutas ?? {});
  const api = simularRutas(rutas);
  return { ...api, ...render(<App />) };
}

// --- Lo que se mira en pantalla ------------------------------------------------------------------------------------------------

export const TITULO = "Mi siguiente paso";

/** Espera P13 con su título. */
export const esperarP13 = () => screen.findByRole("heading", { level: 1, name: TITULO });

/** La tarjeta «Ahora», una vez dibujada. */
export const tarjeta = async () => within(await screen.findByRole("article", { name: /./ }));

/** Los botones principales de la pantalla: los que llevan la clase `botonLegible` del Primary button de P13. */
export const principales = () =>
  Array.from(document.querySelectorAll<HTMLElement>("main button, main a")).filter((b) => b.className === botonLegible || b.className.startsWith(`${botonLegible} `));

/** Las marcas «Ahora» visibles de la pantalla. */
export const marcasAhora = () => Array.from(document.querySelectorAll("main [data-marca]")).filter((m) => m.textContent === "Ahora");

/** La lista «Después le toca», o null si no está. */
export const despues = () => screen.queryByRole("region", { name: "Después le toca" });

/** El botón del menú «Mi siguiente paso», con o sin conteo. */
export const entradaDelMenu = () => within(screen.getByRole("navigation", { name: "Menú principal" })).getByRole("button", { name: /^Mi siguiente paso/ });

/** Los botones visibles de main, en orden. */
export const botonesDe = (raiz: HTMLElement = screen.getByRole("main")) =>
  Array.from(raiz.querySelectorAll<HTMLElement>("button, a")).map((b) => b.textContent ?? "");

/** La línea del paso bajo el título de P3, P4 o P12, o null. */
export const lineaDelPaso = () => document.querySelector<HTMLElement>("[data-componente='linea-del-paso']");

/** Lo que dice cada paso de un camino: su marca, o «Puede descargarlo» en el paso 4 declarado. */
export const marcasDe = (camino: HTMLElement) =>
  Array.from(camino.querySelectorAll("[data-paso]")).map((p) => p.querySelector("[data-marca], [data-descargable]")?.textContent ?? "");

/** P4 de la carga de una sección por su fragmento, con la ruta 9 en el estado dado. */
export function abrirP4(m: Mundo & { seccion: string; estado?: Constancia["estado"]; paso?: 2 | 3 }) {
  const id = CARGAS[m.seccion];
  return abrir({
    ...m,
    fragmento: `#/cargas/${id}${m.paso === undefined ? "" : `?paso=${m.paso}`}`,
    rutas: { [`GET /api/cargas/${id}`]: respuestaJson(200, constanciaDe(m.seccion, m.estado)), ...m.rutas },
  });
}

/** P12 del curso por su fragmento. */
export const abrirP12DelCurso = (m: Mundo, asignatura = "999001") => abrir({ ...m, fragmento: `#/r18?asignatura=${asignatura}` });

/** Espera el h1 de una pantalla. */
export const esperarTitulo = (nombre: string) => screen.findByRole("heading", { level: 1, name: nombre });

/** El número del conteo dentro del botón del menú, o null si no hay. */
export const numeroDelConteo = () => entradaDelMenu().querySelector("[data-conteo]");

/** El texto de los controles de main que nombran una descarga o el R-18, en orden. */
export const textosDeLosControles = () => botonesDe().filter((t) => t !== "");

/** Un par de controles de main que empiezan con las mismas cuatro palabras (FR-284 y FR-350), o ninguno. */
export const paresConElMismoInicio = () => {
  const inicios = botonesDe().filter((t) => t !== "").map((t) => t.split(" ").slice(0, 4).join(" "));
  return inicios.filter((t, i) => inicios.indexOf(t) !== i);
};

/** El director de AMB que dicta la 999001/902, coordina 999001 y tiene la carrera: los tres papeles. */
export const directorDeTresPapeles: Usuario = {
  correo: "director.doble@example.invalid",
  rol: "COORDINADOR",
  alcance: { tipo: "CARRERA", carreras: ["AMB"], asignaturas: ["999001"] },
  dicta_en_periodo_vigente: true,
  coordina_en_periodo_vigente: ["999001"],
};
