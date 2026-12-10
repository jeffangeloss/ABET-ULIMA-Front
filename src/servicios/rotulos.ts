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

/** Botón del menú y título de P10, solo de la coordinación de la carrera (spec 011, enmienda del 2026-12-09, US-183). */
export const ROTULO_COMPETENCIAS = "Competencias por nivel";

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
