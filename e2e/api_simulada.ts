import type { Page, Route } from "@playwright/test";
import {
  avance5643,
  cargaRechazada701,
  constanciaPublicada701,
  cursosDeAmbiental,
  cursosDeQuimica,
  indicador,
  resumen5643,
  seccion701,
  seccionConCarga,
  usuarioCoordinacionCurso,
  usuarioDocente701,
} from "../tests/respuestas";
import { competenciasAmb2026_2, competenciasAmbFiltradas, evolucionG4, evolucionG4Filtrada, PROFESOR_UNO } from "../tests/respuestas_competencias";
import { evolucion5643, evolucion5643Filtrada, PROFESOR_701 } from "../tests/respuestas_evolucion";
import { avanceVacio2026_2, resumen450002, seccion450002, seccion450004, usuarioDirector } from "../tests/respuestas_r18";
import type { CargaResumida, Constancia, IndicadoresCarga, Mejora, Rechazo, Resultados, Seccion, Usuario } from "../src/servicios/tipos";

// API simulada de los escenarios @playwright de US-82 de la spec 008 (e2e/visual.spec.ts). El navegador nunca sale de
// la página: page.route responde cada /api con las respuestas del contrato y datos inventados de tests/respuestas.ts, la
// sección inventada 701 de 5643 en 2026-1, y una ruta que la prueba no simula responde 500 y queda anotada para que la
// prueba falle. Sin contraseñas, sin API local y sin base de datos.
// Spec 016, T040. La cuenta «director_ambiental» (COORDINADOR de la carrera AMB que dicta 450004 sección 410) recibe la ruta 4
// con puede_subir, las rutas 20 y 21 de 450002 en el 2026-2 y la ruta 22, el R-18 propuesto, con un libro inventado.
// Spec 011, T044. La coordinación del curso recibe la ruta 23 de 5643 y el Director las rutas 24 y 25 de AMB, con las respuestas de
// tests/respuestas_evolucion.ts y tests/respuestas_competencias.ts. Un filtro de profesor distinto de «Profesor Inventado Setecientos Uno»
// (ruta 23) o de «Profesor Inventado Uno» (rutas 24 y 25) responde sin cifras, como la API con un nombre que no coincide.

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
      hallazgo: "6.1: 77,3 % en Satisfactorio o más, meta 80,0 %",
      tipo_registro: "OPORTUNIDAD_MEJORA",
    },
  ],
};

/** Spec 005. La ruta 14 de la carga 31 sin texto, para su profesor. */
const mejora31: Mejora = { declaracion: null, borrador: null, borrador_pendiente: false, heredado_de: null, puede_editar: true };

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
  r18?: RespuestaR18;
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
  const responder = (ruta: Route, status: number, cuerpo: unknown) =>
    ruta.fulfill({ status, contentType: "application/json", body: JSON.stringify(cuerpo) });

  // ADR-004, enmienda del 2026-12-07. Sin la cookie compañera que el Back pone al ingresar, App muestra P1 sin pedir la
  // sesión, así que una cuenta simulada la trae, como el navegador de quien ya ingresó. Una cookie no distingue el puerto.
  if (cuenta !== "ninguna") {
    await page.context().addCookies([{ name: "abet_hay_sesion", value: "1", url: "http://localhost" }]);
  }

  await page.route(/\/api\//, async (ruta) => {
    const peticion = ruta.request();
    const url = new URL(peticion.url());
    const clave = `${peticion.method()} ${url.pathname}`;
    pedidas.push(`${clave}${url.search}`);
    if (clave === "GET /api/sesion") {
      if (cuenta === "ninguna") return responder(ruta, 401, { detail: "Ingrese con su correo y contraseña." });
      return responder(ruta, 200, USUARIOS[cuenta]);
    }
    if (cuenta === "ninguna") {
      sinRespuesta.push(clave);
      return responder(ruta, 500, { detail: "Ruta no simulada." });
    }
    if (clave === "GET /api/resumen-curso/r18.xlsx") {
      const r18 = opciones.r18 ?? "libro";
      if (typeof r18 === "object") return responder(ruta, r18.status, { detail: r18.detail });
      if (r18 === "lento") await liberaR18;
      return ruta.fulfill({
        status: 200,
        headers: {
          "content-type": XLSX,
          "content-disposition": `attachment; filename="R018_${url.searchParams.get("asignatura")}_${url.searchParams.get("periodo")}_PROPUESTA.xlsx"`,
        },
        body: "PK-libro-inventado",
      });
    }
    const director = cuenta === "director_ambiental";
    const profesor = url.searchParams.get("profesor");
    const respuestas: Record<string, unknown> = {
      "GET /api/periodos": director ? { vigente: "2026-2", periodos: ["2026-2", "2026-1"] } : PERIODOS,
      "GET /api/secciones": director ? [seccion450004, seccion450002] : [seccion701Publicada],
      "GET /api/cargas": [carga31, cargaRechazada701],
      "GET /api/cargas/31": constancia31,
      "GET /api/cargas/31/indicadores": indicadores31,
      "GET /api/cargas/31/mejora": mejora31,
      "GET /api/resultados": resultados701,
      "GET /api/avance": director ? avanceVacio2026_2 : avance5643,
      // Spec 009, T032. Las rutas 20 y 21 de la coordinación del curso (contrato, sección 16).
      "GET /api/resumen-curso": director ? resumen450002 : resumen5643,
      "GET /api/resumen-curso/cursos": director ? cursosDeAmbiental : cursosDeQuimica,
      // Spec 011, T044. Las rutas 23 a 25 con el filtro «Profesor» de P9 y P10 (contrato, sección 17).
      "GET /api/resumen-curso/evolucion": profesor === null ? evolucion5643 : profesor === PROFESOR_701 ? evolucion5643Filtrada : { ...evolucion5643, indicadores: [] },
      "GET /api/resumen-carrera/competencias":
        profesor === null ? competenciasAmb2026_2 : profesor === PROFESOR_UNO ? competenciasAmbFiltradas : { ...competenciasAmb2026_2, competencias: [] },
      "GET /api/resumen-carrera/competencias/evolucion":
        profesor === null ? evolucionG4 : profesor === PROFESOR_UNO ? evolucionG4Filtrada : { ...evolucionG4, periodos: [] },
    };
    if (clave in respuestas) return responder(ruta, 200, respuestas[clave]);
    sinRespuesta.push(clave);
    return responder(ruta, 500, { detail: "Ruta no simulada." });
  });
  return { pedidas, sinRespuesta, soltarR18: () => soltarR18() };
}
