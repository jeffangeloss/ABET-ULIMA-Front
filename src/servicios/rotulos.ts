// Rótulos por cuenta (US-63 de la spec 007 del Back) y por alcance (US-71 de la spec 008). Los textos del profesor no
// cambian, porque los citan los .feature de las specs 001 y 004, los de la coordinación de la carrera hablan de la carrera
// y los de la coordinación del curso, del curso (propuestas). El alcance sale de alcance.tipo de la ruta 2 (contrato,
// sección 15.3), sin cambiar el tipo Rol, y una sesión sin ese campo conserva los rótulos de su rol.
import type { Usuario } from "./tipos";

type Cuenta = "PROFESOR" | "CARRERA" | "CURSO";

function cuentaDe(usuario: Usuario): Cuenta {
  if (usuario.rol !== "COORDINADOR") return "PROFESOR";
  return usuario.alcance?.tipo === "CURSO" ? "CURSO" : "CARRERA";
}

function segun(usuario: Usuario, textos: Record<Cuenta, string>): string {
  return textos[cuentaDe(usuario)];
}

/** Botón de la cabecera y título de P2. */
export function rotuloDeSecciones(usuario: Usuario): string {
  return segun(usuario, { PROFESOR: "Mis secciones", CARRERA: "Secciones de la carrera", CURSO: "Secciones del curso" });
}

/**
 * Botón de la cabecera y título de P7 (spec 007, US-65, y spec 008, US-79). El profesor no llega a P7, así que su texto no
 * se muestra nunca.
 */
export function rotuloDeAvance(usuario: Usuario): string {
  return segun(usuario, {
    PROFESOR: "Avance del registro",
    CARRERA: "Avance del registro",
    CURSO: "Avance del registro del curso",
  });
}

/** Botón del menú y título de P8, el mismo para la coordinación de la carrera y la del curso (spec 009, US-92). */
export const ROTULO_RESUMEN = "Resumen del curso";

/** Botón del menú y título de P9, solo de la coordinación (spec 011, enmienda del 2026-12-09, US-182). */
export const ROTULO_HISTORICO = "Histórico por profesor";

/** AD-453. Los títulos de P8 y de P9 de la coordinación de la carrera sin curso elegido, que también son los rótulos fijos de su menú. */
export const ROTULO_RESUMEN_DE_LA_CARRERA = "Resumen de la carrera";
export const ROTULO_HISTORICO_DE_LA_CARRERA = "Histórico por curso";

/**
 * Spec 026, AD-440 y FR-313. Qué tablero ve la cuenta: el del PROFESOR con sus secciones, el de la coordinación del CURSO y el de la
 * CARRERA. Sale de la sesión y no de un campo nuevo de la ruta 28, y el rol manda sobre el alcance.
 */
export type VistaDelTablero = Cuenta;

export function vistaDelTablero(usuario: Usuario): VistaDelTablero {
  return cuentaDe(usuario);
}

/**
 * R26-001 y AD-453. Rótulo de P8 de una vista, el del botón del menú y el del título mientras carga: el del profesor habla de sus secciones, el de la
 * coordinación de la carrera es «Resumen de la carrera», el título que lleva sin curso elegido, y el de la coordinación de un curso sigue con
 * ROTULO_RESUMEN. Con un curso elegido (`conCursoElegido`), la carrera cambia su título a «Resumen del curso» y el botón conserva su rótulo fijo.
 */
export function rotuloDeResumenDe(vista: VistaDelTablero, conCursoElegido = false): string {
  return ({ PROFESOR: "Resumen de mis secciones", CARRERA: conCursoElegido ? ROTULO_RESUMEN : ROTULO_RESUMEN_DE_LA_CARRERA, CURSO: ROTULO_RESUMEN })[vista];
}

/**
 * R26-002 y AD-453. Rótulo de P9 de una vista, con la misma regla: la carrera lee «Histórico por curso» y el curso sigue con ROTULO_HISTORICO. Con un
 * curso elegido, la carrera lee «Histórico por profesor».
 */
export function rotuloDeHistoricoDe(vista: VistaDelTablero, conCursoElegido = false): string {
  return ({ PROFESOR: "Histórico de mis secciones", CARRERA: conCursoElegido ? ROTULO_HISTORICO : ROTULO_HISTORICO_DE_LA_CARRERA, CURSO: ROTULO_HISTORICO })[vista];
}

/** R26-001. Botón del menú de P8. */
export function rotuloDeResumen(usuario: Usuario): string {
  return rotuloDeResumenDe(vistaDelTablero(usuario));
}

/** R26-002. Botón del menú de P9. */
export function rotuloDeHistorico(usuario: Usuario): string {
  return rotuloDeHistoricoDe(vistaDelTablero(usuario));
}

/** R26-003. El botón del menú y el título de P10 en la spec 026. */
export const ROTULO_COMPETENCIAS_EN_EL_PLAN = "Competencias por nivel del curso en el plan";

/** R26-028. Lo que leen el profesor y la coordinación del curso en la dirección de las competencias. */
export const FRASE_COMPETENCIAS_DE_LA_CARRERA = "Las competencias son de la coordinación de la carrera.";

/** P10 es de la coordinación de la carrera: la del curso y el profesor no la ven en el menú. */
export function puedeVerCompetencias(usuario: Usuario): boolean {
  return cuentaDe(usuario) === "CARRERA";
}

/** Enlace a P6, que no se parece a «Ver resultado», el de P4 (spec 004, AD-11). */
export function rotuloDeLogros(usuario: Usuario): string {
  return segun(usuario, {
    PROFESOR: "Ver mis logros por SO",
    CARRERA: "Ver los logros por SO de la carrera",
    CURSO: "Ver los logros por SO del curso",
  });
}

/** Título de P6. */
export function tituloDeLogros(usuario: Usuario): string {
  return segun(usuario, {
    PROFESOR: "Mis logros por Student Outcome (SO)",
    CARRERA: "Logros por Student Outcome (SO) de la carrera",
    CURSO: "Logros por Student Outcome (SO) del curso",
  });
}

/** Lista vacía de P2, P5 y P6. */
export function sinSecciones(usuario: Usuario): string {
  return segun(usuario, {
    PROFESOR: "No tiene secciones asignadas en este periodo.",
    CARRERA: "La carrera no tiene secciones en este periodo.",
    CURSO: "El curso no tiene secciones en este periodo.",
  });
}

/** Aviso de espera de P6. */
export function esperaDeLogros(usuario: Usuario): string {
  return segun(usuario, {
    PROFESOR: "Cargando sus logros…",
    CARRERA: "Cargando los logros de la carrera…",
    CURSO: "Cargando los logros del curso…",
  });
}
