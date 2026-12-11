import { descripcion23, descripcion61, mejoraSeis, seisPI } from "../tests/spec021/datos";
import { constancia412 } from "../tests/respuestas_meta";
import type { Page, Route } from "@playwright/test";
import {
  avance5643,
  cargaRechazada701,
  constanciaPublicada701,
  indicador,
  seccion701,
  seccionConCarga,
  usuarioCoordinacionCurso,
  usuarioDocente701,
} from "../tests/respuestas";
import { tableroAmbiental, tableroQuimica } from "../tests/respuestas_tablero";
import { avanceVacio2026_2, seccion450002, seccion450004, usuarioDirector } from "../tests/respuestas_r18";
import { catalogo } from "../tests/respuestas_mejora";
import type {
  CargaResumida,
  Constancia,
  CuerpoBorrador,
  IndicadoresCarga,
  Mejora,
  Rechazo,
  Resultados,
  Seccion,
  Usuario,
} from "../src/servicios/tipos";
import type { RespuestaTablero } from "../src/servicios/tablero";
import type { BorradorR18, CuerpoBorradorR18, DeclaracionR18, R18DelCurso } from "../src/servicios/r18";

// API simulada de los escenarios @playwright de US-82 de la spec 008 (e2e/visual.spec.ts). El navegador nunca sale de
// la página: page.route responde cada /api con las respuestas del contrato y datos inventados de tests/respuestas.ts, la
// sección inventada 701 de 5643 en 2026-1, y una ruta que la prueba no simula responde 500 y queda anotada para que la
// prueba falle. Sin contraseñas, sin API local y sin base de datos.
// Spec 016, T040. La cuenta «director_ambiental» (COORDINADOR de la carrera AMB que dicta 450004 sección 410) recibe la ruta 4
// con puede_subir, las rutas 20 y 21 de 450002 en el 2026-2 y la ruta 22, el R-18 propuesto, con un libro inventado. Desde la spec 022 la ruta 22 es el R-18 oficial (sin _PROPUESTA) y se pide desde P12.
// Spec 011, enmienda del 2026-12-09. P8, P9 y P10 leen la ruta 28 una sola vez: la coordinación del curso recibe el tablero de Química
// y el Director el de Ambiental, ambos de tests/respuestas_tablero.ts, con datos inventados.

/** La 701 PUBLICADA con la carga 31, 34 filas leídas y 22 aceptadas por los 12 rechazos de fila. */
export const seccion701Publicada: Seccion = {
  ...seccion701,
  estado: "PUBLICADA",
  carga_id: 31,
  filas_leidas: 34,
  filas_aceptadas: 22,
};

/** 12 rechazos RECHAZA_FILA inventados, filas 3 a 14 del export, con el mensaje que arma la API. */
export const docePorFila: Rechazo[] = Array.from({ length: 12 }, (_, i) => ({
  fila: i + 3,
  pi: "6.1",
  motivo: "NIVEL_FUERA_DE_ESCALA",
  efecto: "RECHAZA_FILA",
  mensaje: `Fila ${i + 3}, PI 6.1, nivel fuera de la escala 1 a 4. La fila completa queda fuera.`,
}));

/** La carga 31 de la 701 en P4, PUBLICADA con los 12 rechazos de fila. */
export const constancia31: Constancia = {
  ...constanciaPublicada701,
  filas_de_datos: 34,
  filas_leidas: 34,
  filas_aceptadas: 22,
  filas_rechazadas: 12,
  rechazos: docePorFila,
};

/**
 * Spec 023, T432. La carga 31 PUBLICADA con una celda de PI vacía: 33 filas aceptadas y un rechazo NIVEL_VACIO en la fila 3 del
 * PI 6.1, con el mensaje de FR-194. La usa la prueba de Vitest de la spec 023 y no pasa por simularApi (el humo T464 va contra la vista previa).
 */
export const constancia31ConCeldaVacia: Constancia = {
  ...constanciaPublicada701,
  filas_de_datos: 34,
  filas_leidas: 34,
  filas_aceptadas: 33,
  filas_rechazadas: 1,
  rechazos: [
    {
      fila: 3,
      pi: "6.1",
      motivo: "NIVEL_VACIO",
      efecto: "RECHAZA_FILA",
      mensaje: "Fila 3, PI 6.1, celda sin nivel. La fila completa queda fuera.",
    },
  ],
};

/** La 31 vigente en P5, más reciente que la 8 rechazada. */
const carga31: CargaResumida = {
  ...cargaRechazada701,
  carga_id: 31,
  estado: "PUBLICADA",
  nombre_archivo: "sintetico_20261_5643_701.xlsx",
  sha256_corto: "9e8d7c6b5a40",
  filas_leidas: 34,
  filas_aceptadas: 22,
  filas_rechazadas: 12,
  motivo: null,
  iniciada_en: "2026-11-20T10:15:00.000000-05:00",
  terminada_en: "2026-11-20T10:15:01.000000-05:00",
};

/** P6 de la 701 con el PI 6.1, 22 calificados y 17 en el nivel 3 o 4. */
export const resultados701: Resultados = {
  periodo: "2026-1",
  so: [{ numero: 6, descripcion: "Texto inventado del SO 6 de IND-2026." }],
  secciones: [
    seccionConCarga(21, "5643", "Química General", "701", 31, [
      // Spec 015. La meta de 80 % pide 18 de 22 alumnos, y 17 le faltan 1 (contrato, sección 12.2).
      indicador(6, "6.1", [2, 3, 10, 7], 77.3, false, { alumnos_para_la_meta: 18, faltan_para_la_meta: 1, pasa_la_meta_por: 0 }),
    ]),
  ],
};

/**
 * Spec 005. La ruta 13 de la carga 31, con el 6.1 en ROJO y una oportunidad de mejora, para que P4 muestre «Cómo va su
 * sección» y «Análisis por indicador» a 375 px (contrato, sección 13.2).
 */
export const indicadores31: IndicadoresCarga = {
  carga_id: 31,
  estado: "PUBLICADA",
  provisional: true,
  conjunto_reglas: "R-IND-2026-BORRADOR",
  conjunto_reglas_estado: "BORRADOR",
  parametros_pendientes: ["CORTE_ROJO"],
  meta_pct: 80.0,
  corte_rojo_pct: null,
  // Spec 015. Los 12 rechazos por NIVEL_FUERA_DE_ESCALA son 12 alumnos que faltan, y ninguno es por el código (J-95).
  alumnos_rechazados_por_nota: 12,
  filas_rechazadas_por_codigo: 0,
  indicadores: [
    {
      ...resultados701.secciones[0].indicadores[0],
      semaforo: "ROJO",
      hallazgo: "6.1: 77,3 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.",
      tipo_registro: "OPORTUNIDAD_MEJORA",
    },
  ],
};

/** Spec 005. La ruta 14 de la carga 31 sin texto, para su profesor. */
const mejora31: Mejora = { declaracion: null, borrador: null, borrador_pendiente: false, heredado_de: null, puede_editar: true };

/** Spec 017, T050. El catálogo y las listas de la ruta 14 de la 31, con textos inventados. */
const TEXTO_CAUSA = "La entrega coincidió con la semana de parciales.";
const TEXTO_ACCION = "Mover la entrega a la semana 10 y revisar el avance en clase.";
const registro31 = (listas: { categorias_causa: ("ALUMNOS" | "CONTENIDO" | "METODOLOGIA")[]; categorias_accion: ("ALUMNOS" | "CONTENIDO" | "METODOLOGIA")[] }) => ({
  pi: "6.1",
  tipo: "OPORTUNIDAD_MEJORA" as const,
  causa: TEXTO_CAUSA,
  accion: TEXTO_ACCION,
  ...listas,
});
const declarada31 = (listas: Parameters<typeof registro31>[0]) => ({
  declarada_en: "2026-12-09T15:10:00-05:00",
  indicadores: [{ ...registro31(listas), estado: "PROPUESTA" as const }],
});

/**
 * Cómo responde la ruta 14 de la carga 31. «anterior» es un Back sin la 017, que no manda `categorias`. «vacia» trae el
 * catálogo y ningún texto. «borrador» trae un borrador clasificado. «declaracion_sin_clasificar» es la de antes de V1_17, con
 * las listas vacías, y «declaracion» una declarada con categorías. «coordinacion» es la lectura de la declaración sin clasificar.
 */
export type Clasificacion = "anterior" | "vacia" | "borrador" | "declaracion_sin_clasificar" | "declaracion" | "coordinacion";

const CLASIFICADA = { categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const, "METODOLOGIA" as const] };
const SIN_LISTAS = { categorias_causa: [], categorias_accion: [] };

export function mejora31Con(clasificacion: Clasificacion): Mejora {
  const con = { ...mejora31, categorias: catalogo };
  switch (clasificacion) {
    case "anterior":
      return mejora31;
    case "vacia":
      return con;
    case "borrador":
      return { ...con, borrador: { version: 3, actualizado_en: "2026-12-09T15:09:00-05:00", indicadores: [registro31(CLASIFICADA)] } };
    case "declaracion_sin_clasificar":
      return {
        ...con,
        declaracion: declarada31(SIN_LISTAS),
        borrador: { version: 3, actualizado_en: "2026-12-09T15:09:00-05:00", indicadores: [registro31(SIN_LISTAS)] },
      };
    case "declaracion":
      return {
        ...con,
        declaracion: declarada31(CLASIFICADA),
        borrador: { version: 3, actualizado_en: "2026-12-09T15:09:00-05:00", indicadores: [registro31(CLASIFICADA)] },
      };
    case "coordinacion":
      return { ...con, declaracion: declarada31(SIN_LISTAS), puede_editar: false };
  }
}

/** El 422 de la ruta 16 con la exigencia encendida (contrato, sección 20.5). */
export const MSG_422_CLASIFICACION = "Clasifique la causa y la acción de cada indicador con al menos una categoría.";

/** El 422 que la ruta 15 da a una clave fuera del contrato, como las categorías en un Back anterior a la 017 (sección 20.4). */
export const MSG_422_CLAVES = "El cuerpo trae claves que esta ruta no admite.";

/**
 * Spec 022, T352. El curso inventado 999001 del 2026-2 de la ruta 29, con tres secciones (901, 902 y 903) con el R-17 listo, el PI 5.1
 * con 78 de 100 calificados logrados (78,0 %) contra una meta de 80,0 %, y lo que declaró cada sección con sus categorías. Los
 * conteos siguen BR-R18-12: un texto cuenta una vez en cada categoría que marca (specs/022-r18-oficial/aceptacion/p12_ayuda_y_analisis.feature
 * del Back). Sin borrador ni declaración del curso, y con `puede_editar` verdadero.
 */
export const r18Curso999001: R18DelCurso = {
  periodo: "2026-2",
  asignatura: "999001",
  listo: true,
  faltan: 0,
  total: 3,
  una_seccion: false,
  bloqueo: null,
  secciones: [
    { numero: "901", listo: true, motivo: null },
    { numero: "902", listo: true, motivo: null },
    { numero: "903", listo: true, motivo: null },
  ],
  indicadores: [
    {
      pi: "5.1",
      tipo: "OPORTUNIDAD_MEJORA",
      calificados: 100,
      logrados: 78,
      logro_pct: 78.0,
      meta_pct: 80.0,
      semaforo: "ROJO",
      secciones: [
        {
          numero: "901",
          logro_pct: 83.7,
          tipo: "BUENA_PRACTICA",
          causa: "Las prácticas guiadas se hicieron cada semana.",
          accion: "Mantener las prácticas guiadas.",
          categorias_causa: ["METODOLOGIA"],
          categorias_accion: ["CONTENIDO", "METODOLOGIA"],
        },
        {
          numero: "902",
          logro_pct: 83.3,
          tipo: "BUENA_PRACTICA",
          causa: "Los alumnos asistieron a casi todas las clases.",
          accion: "Compartir la rúbrica con las otras secciones.",
          categorias_causa: ["ALUMNOS"],
          categorias_accion: ["METODOLOGIA"],
        },
        {
          numero: "903",
          logro_pct: 63.0,
          tipo: "OPORTUNIDAD_MEJORA",
          causa: "El tema se dictó con dos semanas de retraso y varios alumnos llegaron sin la base previa.",
          accion: "Adelantar el tema y repasar la base en la primera semana.",
          categorias_causa: ["CONTENIDO", "ALUMNOS"],
          categorias_accion: ["CONTENIDO"],
        },
      ],
      conteos: {
        OPORTUNIDAD_MEJORA: { causa: { CONTENIDO: 1, ALUMNOS: 1 }, accion: { CONTENIDO: 1 } },
        BUENA_PRACTICA: { causa: { METODOLOGIA: 1, ALUMNOS: 1 }, accion: { CONTENIDO: 1, METODOLOGIA: 2 } },
      },
    },
  ],
  categorias: catalogo,
  borrador: null,
  declaracion: null,
  desactualizada: false,
  puede_editar: true,
  tope_por_campo: 800,
};

/**
 * Spec 022, T352. El curso inventado 999002 del 2026-2, de una sola sección (901) con su R-17 declarado. En un curso de una sección
 * la declaración del curso es la vigente del R-17 de esa sección, no hay borrador y `puede_editar` es falso.
 */
export const r18Curso999002: R18DelCurso = {
  periodo: "2026-2",
  asignatura: "999002",
  listo: true,
  faltan: 0,
  total: 1,
  una_seccion: true,
  bloqueo: null,
  secciones: [{ numero: "901", listo: true, motivo: null }],
  indicadores: [
    {
      pi: "5.1",
      tipo: "BUENA_PRACTICA",
      calificados: 20,
      logrados: 17,
      logro_pct: 85.0,
      meta_pct: 80.0,
      semaforo: "VERDE",
      secciones: [
        {
          numero: "901",
          logro_pct: 85.0,
          tipo: "BUENA_PRACTICA",
          causa: "Las prácticas guiadas se hicieron cada semana.",
          accion: "Mantener las prácticas guiadas.",
          categorias_causa: ["METODOLOGIA"],
          categorias_accion: ["METODOLOGIA"],
        },
      ],
      conteos: {
        OPORTUNIDAD_MEJORA: { causa: {}, accion: {} },
        BUENA_PRACTICA: { causa: { METODOLOGIA: 1 }, accion: { METODOLOGIA: 1 } },
      },
    },
  ],
  categorias: catalogo,
  borrador: null,
  declaracion: {
    declarada_en: "2026-12-10T19:32:00Z",
    indicadores: [
      { pi: "5.1", tipo: "BUENA_PRACTICA", causa: "Las prácticas guiadas se hicieron cada semana.", accion: "Mantener las prácticas guiadas." },
    ],
  },
  desactualizada: false,
  puede_editar: false,
  tope_por_campo: 800,
};

/**
 * Spec 022, T355. 450002 del 2026-2 con su única sección (la 410) con el R-17 listo, como 999002: el curso de la dirección de las
 * pruebas de la spec 016, para que su «Ver el R-18 del curso» de P8 lleve a un P12 con la descarga a la vista.
 */
export const r18Curso450002: R18DelCurso = { ...r18Curso999002, asignatura: "450002", secciones: [{ numero: "410", listo: true, motivo: null }] };

/** Spec 022, T352. Los cursos que la ruta 29 simulada conoce, por código de asignatura. Otro código responde el 409 del curso ajeno. */
const CURSOS_R18: Record<string, R18DelCurso> = { "999001": r18Curso999001, "999002": r18Curso999002, "450002": r18Curso450002 };
export const MSG_409_CURSO_AJENO = "Ninguna sección del curso está a su cargo en el periodo.";
export const MSG_409_OTRA_PESTANA = "Otra pestaña guardó un texto más reciente.";
export const MSG_409_BORRADOR_CAMBIO = "El borrador cambió después de este guardado. Guarde otra vez antes de declarar.";
export const MSG_422_INCOMPLETO = "Complete la causa y la acción de cada indicador.";
const MSG_409_UNA_SECCION = "El curso tiene una sola sección y toma el análisis del R-17 de esa sección.";

export type Cuenta = "ninguna" | "docente701" | "coordinacion_curso" | "director_ambiental";

const USUARIOS: Record<Exclude<Cuenta, "ninguna">, Usuario> = {
  docente701: usuarioDocente701,
  coordinacion_curso: usuarioCoordinacionCurso,
  director_ambiental: usuarioDirector,
};

/** El tipo de un libro de Excel, el de la ruta 22 (contrato, sección 19.2). */
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Cómo responde la ruta 22: un libro inventado, un error con su detail o un libro que tarda hasta que la prueba lo suelta. */
export type RespuestaR18 = "libro" | { status: number; detail: string } | "lento";

export interface OpcionesDeLaApi {
  p4?: "ambiental" | "industrial";
  r18?: RespuestaR18;
  /** Spec 017. Qué trae la ruta 14 de la carga 31, y sin esta opción, la de un Back anterior. */
  clasificacion?: Clasificacion;
  /** Spec 017. Si la ruta 16 de la carga 31 responde el 422 de la clasificación en vez del 201. Por omisión, el 201. */
  declarar422?: boolean;
  /**
   * Spec 019. Rutas, como «GET /api/secciones», cuya respuesta espera hasta que la prueba la suelta con `soltar`, para mirar
   * qué pide el Front antes de que vuelva cualquiera y qué dibuja mientras espera. Sin esta opción, todo responde enseguida.
   */
  retener?: string[];
  /** Enmienda del 2026-12-10 (P8). Qué trae la ruta 28, y sin esta opción, el tablero de la cuenta (Ambiental o Química). */
  tablero?: RespuestaTablero;
}

/** Dos periodos, para que la cabecera muestre el selector «Periodo» (contrato, sección 15.2). */
const PERIODOS = { vigente: "2026-1", periodos: ["2026-1", "2025-2"] };

/**
 * Instala la API simulada para la cuenta dada. Devuelve las rutas pedidas y las que no tenían respuesta, que la prueba
 * exige vacías al final.
 */
export async function simularApi(page: Page, cuenta: Cuenta, opciones: OpcionesDeLaApi = {}) {
  const pedidas: string[] = [];
  const sinRespuesta: string[] = [];
  /** La ruta 22 en espera, para las pruebas que miran el botón mientras el libro se arma. */
  let soltarR18: () => void = () => undefined;
  const liberaR18 = new Promise<void>((resolver) => (soltarR18 = resolver));
  /** El último cuerpo que aceptó la ruta 15, de donde la ruta 16 copia el texto y las listas (contrato, sección 20.5). */
  let ultimoPut: CuerpoBorrador | null = null;
  /**
   * Spec 022, T352. El borrador y la declaración de cada curso de las rutas 30 y 31, para que la ruta 29 siguiente los devuelva. Cada
   * curso parte de lo que trae `CURSOS_R18`.
   */
  const analisisR18 = new Map<string, { borrador: BorradorR18 | null; declaracion: DeclaracionR18 | null }>();
  const estadoR18 = (asignatura: string) => {
    if (!analisisR18.has(asignatura)) {
      const base = CURSOS_R18[asignatura];
      analisisR18.set(asignatura, { borrador: base?.borrador ?? null, declaracion: base?.declaracion ?? null });
    }
    return analisisR18.get(asignatura)!;
  };
  /** Spec 019. Una compuerta por ruta retenida, que se abre una sola vez y deja pasar todas sus peticiones. */
  const compuertas = new Map<string, { abierta: Promise<void>; abrir: () => void }>();
  for (const clave of opciones.retener ?? []) {
    let abrir: () => void = () => undefined;
    const abierta = new Promise<void>((resolver) => (abrir = resolver));
    compuertas.set(clave, { abierta, abrir });
  }
  /** Las rutas que ya respondieron, en el orden en que salieron sus respuestas. */
  const respondidas: string[] = [];
  const responder = (ruta: Route, status: number, cuerpo: unknown) =>
    ruta.fulfill({ status, contentType: "application/json", body: JSON.stringify(cuerpo) });

  // ADR-004, enmienda del 2026-12-07. Sin la cookie compañera que el Back pone al ingresar, App muestra P1 sin pedir la
  // sesión, así que una cuenta simulada la trae, como el navegador de quien ya ingresó. Una cookie no distingue el puerto.
  if (cuenta !== "ninguna") {
    await page.context().addCookies([{ name: "abet_hay_sesion", value: "1", url: "http://localhost" }]);
  }

  const director = cuenta === "director_ambiental";
  const ambiental = opciones.p4 === "ambiental";
  const seccion412: Seccion = {
    ...seccion450002,
    ...constancia412.seccion,
    asignatura: seccion450002.asignatura,
    pi: seisPI.indicadores.map((i) => i.pi),
    carga_id: constancia412.carga_id,
    filas_leidas: constancia412.filas_leidas,
    filas_aceptadas: constancia412.filas_aceptadas,
  };
  const carga412: CargaResumida = {
    ...carga31,
    seccion: constancia412.seccion,
    carga_id: constancia412.carga_id,
    nombre_archivo: constancia412.nombre_archivo,
    subida_por: constancia412.subida_por,
    filas_leidas: constancia412.filas_leidas,
    filas_aceptadas: constancia412.filas_aceptadas,
    filas_rechazadas: constancia412.filas_rechazadas,
  };
  const ruta412 = `/api/cargas/${constancia412.carga_id}`;
  const rutaMejora = ambiental ? ruta412 : "/api/cargas/31";
  const indicadoresP4 = {
    ...indicadores31,
    indicadores: indicadores31.indicadores.map((i) => opciones.p4 === "industrial"
      ? { ...i, pi: "2.3", so: 2, descripcion_pi: descripcion23, hallazgo: i.hallazgo.replace("6.1", "2.3") }
      : { ...i, descripcion_pi: descripcion61 }),
  };
  const anterior = !ambiental && (opciones.clasificacion ?? "anterior") === "anterior";
  /** El 201 de la ruta 16 copia el borrador de esa versión, con las listas en el orden del catálogo, y sin ellas en un Back anterior. */
  const declaradaDelUltimoPut = () => {
    if (ultimoPut === null) {
      // Sin ningún guardado de la sesión, declara el borrador que trajo la ruta 14.
      const d = declarada31(CLASIFICADA);
      return anterior ? { ...d, indicadores: d.indicadores.map(({ categorias_causa: _c, categorias_accion: _a, ...sin }) => sin) } : d;
    }
    const orden = catalogo.map((c) => c.codigo);
    const enOrden = (l: string[] = []) => orden.filter((c) => l.includes(c));
    return {
      declarada_en: "2026-12-09T15:10:00-05:00",
      indicadores: ultimoPut.indicadores.map((r) => ({
        pi: r.pi,
        tipo: r.tipo,
        causa: r.causa,
        accion: r.accion,
        ...(anterior ? {} : { categorias_causa: enOrden(r.categorias_causa), categorias_accion: enOrden(r.categorias_accion) }),
        estado: "PROPUESTA" as const,
      })),
    };
  };

  await page.route(/\/api\//, async (ruta) => {
    const peticion = ruta.request();
    const url = new URL(peticion.url());
    const clave = `${peticion.method()} ${url.pathname}`;
    pedidas.push(`${clave}${url.search}`);
    const compuerta = compuertas.get(clave);
    if (compuerta) await compuerta.abierta;
    respondidas.push(clave);
    if (clave === "GET /api/sesion") {
      if (cuenta === "ninguna") return responder(ruta, 401, { detail: "Ingrese con su correo y contraseña." });
      const usuario = USUARIOS[cuenta];
      return responder(ruta, 200, ambiental ? { ...usuario, correo: constancia412.subida_por } : usuario);
    }
    if (cuenta === "ninguna") {
      sinRespuesta.push(clave);
      return responder(ruta, 500, { detail: "Ruta no simulada." });
    }
    if (clave === `PUT ${rutaMejora}/mejora/borrador`) {
      const cuerpo = peticion.postDataJSON() as CuerpoBorrador;
      // Un Back anterior a la 017 rechaza las claves que no conoce, como las categorías (sección 20.4).
      if (anterior && cuerpo.indicadores.some((r) => "categorias_causa" in r || "categorias_accion" in r)) {
        return responder(ruta, 422, { detail: MSG_422_CLAVES });
      }
      ultimoPut = cuerpo;
      return responder(ruta, 200, { version: cuerpo.version + 1, actualizado_en: "2026-12-09T15:10:00-05:00" });
    }
    if (clave === `POST ${rutaMejora}/mejora/declaracion`) {
      if (opciones.declarar422) return responder(ruta, 422, { detail: MSG_422_CLASIFICACION });
      return responder(ruta, 201, declaradaDelUltimoPut());
    }
    // Spec 022, T352. Las rutas 29, 30 y 31 del R-18 oficial, con datos inventados de 999001 (tres secciones) y 999002 (una).
    if (clave === "GET /api/r18" || clave === "PUT /api/r18/borrador" || clave === "POST /api/r18/declaracion") {
      const asignatura = url.searchParams.get("asignatura") ?? "";
      const curso = CURSOS_R18[asignatura];
      if (curso === undefined || url.searchParams.get("periodo") !== curso.periodo) return responder(ruta, 409, { detail: MSG_409_CURSO_AJENO });
      const estado = estadoR18(asignatura);
      if (clave === "GET /api/r18") {
        return responder(ruta, 200, { ...curso, borrador: estado.borrador, declaracion: estado.declaracion });
      }
      if (curso.una_seccion) return responder(ruta, 409, { detail: MSG_409_UNA_SECCION });
      const actual = estado.borrador?.version ?? 0;
      if (clave === "PUT /api/r18/borrador") {
        const cuerpo = peticion.postDataJSON() as CuerpoBorradorR18;
        if (cuerpo.version !== actual) return responder(ruta, 409, { detail: MSG_409_OTRA_PESTANA, borrador: estado.borrador });
        const version = actual + 1;
        const actualizado_en = "2026-12-10T19:32:00Z";
        // Spec 022, K2 y K4. El borrador guarda las dos listas en el orden del catálogo, vacías si el cuerpo no las trae.
        const orden = catalogo.map((c) => c.codigo);
        const enOrden = (l: string[] = []) => orden.filter((c) => l.includes(c));
        estado.borrador = {
          version,
          actualizado_en,
          indicadores: cuerpo.indicadores.map(({ pi, tipo, causa, accion, categorias_causa, categorias_accion }) => ({
            pi,
            tipo,
            causa,
            accion,
            categorias_causa: enOrden(categorias_causa),
            categorias_accion: enOrden(categorias_accion),
          })),
        };
        return responder(ruta, 200, { version, actualizado_en });
      }
      const { version } = peticion.postDataJSON() as { version: number };
      if (version !== actual || estado.borrador === null) return responder(ruta, 409, { detail: MSG_409_BORRADOR_CAMBIO, borrador: estado.borrador });
      const texto = (t: string | null) => (t ?? "").trim() !== "";
      const completo = curso.indicadores.every((i) =>
        estado.borrador!.indicadores.some((r) => r.pi === i.pi && texto(r.causa) && texto(r.accion)),
      );
      if (!completo) return responder(ruta, 422, { detail: MSG_422_INCOMPLETO });
      // Spec 022, K3. Con la exigencia encendida cada PI trae al menos una categoría en la causa y en la acción.
      const clasificado = curso.indicadores.every((i) => {
        const r = estado.borrador!.indicadores.find((x) => x.pi === i.pi)!;
        return (r.categorias_causa ?? []).length > 0 && (r.categorias_accion ?? []).length > 0;
      });
      if (!clasificado) return responder(ruta, 422, { detail: MSG_422_CLASIFICACION });
      const declaracion: DeclaracionR18 = {
        declarada_en: "2026-12-10T20:30:00Z",
        indicadores: curso.indicadores.map((i) => {
          const r = estado.borrador!.indicadores.find((x) => x.pi === i.pi)!;
          return { pi: i.pi, tipo: i.tipo, causa: r.causa!, accion: r.accion!, categorias_causa: r.categorias_causa ?? [], categorias_accion: r.categorias_accion ?? [] };
        }),
      };
      estado.declaracion = declaracion;
      return responder(ruta, 201, declaracion);
    }
    if (clave === "GET /api/resumen-curso/r18.xlsx") {
      const r18 = opciones.r18 ?? "libro";
      if (typeof r18 === "object") return responder(ruta, r18.status, { detail: r18.detail });
      if (r18 === "lento") await liberaR18;
      return ruta.fulfill({
        status: 200,
        headers: {
          "content-type": XLSX,
          "content-disposition": `attachment; filename="R018_${url.searchParams.get("asignatura")}_${url.searchParams.get("periodo")}.xlsx"`,
        },
        body: "PK-libro-inventado",
      });
    }
    const respuestas: Record<string, unknown> = {
      "GET /api/periodos": director || ambiental ? { vigente: "2026-2", periodos: ["2026-2", "2026-1"] } : PERIODOS,
      // La dirección conserva sus dos secciones de la spec 016 (e2e/r18_en_p8_y_p2.spec.ts cuenta dos), así que su carga 9
      // cuelga de la 410 de 450002, que ya lista, para que P5 muestre «Ver resultado» (e2e/ancho_estable.spec.ts).
      "GET /api/secciones": director ? [seccion450004, seccion450002] : [ambiental ? seccion412 : seccion701Publicada],
      "GET /api/cargas": director
        ? [{ ...carga412, seccion: { ...carga412.seccion, seccion_id: seccion450002.seccion_id, numero: seccion450002.numero } }]
        : ambiental ? [carga412] : [carga31, cargaRechazada701],
      [`GET ${ruta412}`]: constancia412,
      [`GET ${ruta412}/indicadores`]: seisPI,
      [`GET ${ruta412}/mejora`]: { ...mejoraSeis, puede_editar: !director },
      "GET /api/cargas/31": constancia31,
      "GET /api/cargas/31/indicadores": indicadoresP4,
      "GET /api/cargas/31/mejora": mejora31Con(opciones.clasificacion ?? "anterior"),
      "GET /api/resultados": resultados701,
      "GET /api/avance": director ? avanceVacio2026_2 : avance5643,
      // Spec 011, enmienda del 2026-12-09. La ruta 28, de donde salen P8, P9 y P10 (contrato, sección 17.3).
      "GET /api/tablero": opciones.tablero ?? (director ? tableroAmbiental : tableroQuimica),
    };
    if (clave in respuestas) return responder(ruta, 200, respuestas[clave]);
    sinRespuesta.push(clave);
    return responder(ruta, 500, { detail: "Ruta no simulada." });
  });
  /** Abre la compuerta de una ruta retenida, o de todas sin argumento. */
  const soltar = (clave?: string) => {
    for (const [nombre, compuerta] of compuertas) if (clave === undefined || nombre === clave) compuerta.abrir();
  };
  return { pedidas, sinRespuesta, respondidas, soltar, soltarR18: () => soltarR18() };
}
