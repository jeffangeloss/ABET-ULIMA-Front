// Datos inventados de la spec 016 (R-18 propuesto, «Subir export» según puede_subir y la coordinación que dicta), sin
// importar Vitest, para que los usen tanto tests/spec016/ como la API simulada de Playwright (e2e/api_simulada.ts).
// Cuentas @example.invalid y los cursos inventados de Ambiental del 2026-2 (contrato, secciones 19.2 y 19.3).
import type { Avance, ResumenCurso, Seccion } from "../src/servicios/tipos";
import { resumen5643, seccionPublicada } from "./respuestas";

export const usuarioDirector = {
  correo: "direccion.amb@example.invalid",
  rol: "COORDINADOR" as const,
  alcance: { tipo: "CARRERA" as const, carreras: ["AMB"], asignaturas: [] },
};

/** La respuesta de la ruta 20 para 450002 en el 2026-2, con las cifras inventadas de siempre. */
export const resumen450002: ResumenCurso = {
  ...resumen5643,
  periodo: "2026-2",
  asignatura: { codigo: "450002", nombre: "Principios de Ingeniería Sostenible" },
};

/** La 410 de 450004, que dicta la coordinación, sin carga y con `puede_subir` (contrato, sección 19.3). */
export const seccion450004: Seccion = {
  seccion_id: 41,
  asignatura: { codigo: "450004", nombre: "Curso Inventado de Prueba" },
  numero: "410",
  periodo: "2026-2",
  pi: ["6.2"],
  tiene_plan: true,
  estado: "SIN_CARGA",
  carga_id: null,
  filas_leidas: null,
  filas_aceptadas: null,
  puede_subir: true,
};

/** La 410 de 450002 que la coordinación solo lee, con `puede_subir` falso. */
export const seccion450002: Seccion = { ...seccionPublicada, seccion_id: 1, puede_subir: false };

/** La ruta 17 del Director en el 2026-2 sin secciones, porque la prueba no mira P7. */
export const avanceVacio2026_2: Avance = {
  periodo: "2026-2",
  conteo: { secciones: 0, PUBLICADA: 0, CON_RECHAZO: 0, SIN_CARGA: 0, SIN_PROFESOR: 0, SIN_PLAN: 0 },
  secciones: [],
};
