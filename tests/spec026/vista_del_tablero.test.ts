// Spec 026, T792 y US-345. `vistaDelTablero(usuario)` sobre `cuentaDe` y los rótulos del menú por vista (R26-001 a R26-003 y R26-028). Solo
// datos inventados. Los esperados están escritos a mano: ninguno sale de la función que se prueba.
import { describe, expect, it } from "vitest";
import {
  FRASE_COMPETENCIAS_DE_LA_CARRERA,
  puedeVerCompetencias,
  ROTULO_COMPETENCIAS_EN_EL_PLAN,
  rotuloDeHistorico,
  rotuloDeResumen,
  vistaDelTablero,
} from "../../src/servicios/rotulos";
import type { Usuario } from "../../src/servicios/tipos";

const profesor: Usuario = { correo: "profesor.701@example.invalid", rol: "PROFESOR", alcance: { tipo: "SECCIONES", carreras: ["IND"], asignaturas: ["999101"] } };
const profesorSinAlcance: Usuario = { correo: "profesor.703@example.invalid", rol: "PROFESOR" };
const cursoUsuario: Usuario = { correo: "coordinacion.quimica@example.invalid", rol: "COORDINADOR", alcance: { tipo: "CURSO", carreras: ["IND"], asignaturas: ["999101"] } };
const carreraUsuario: Usuario = { correo: "coordinacion.industrial@example.invalid", rol: "COORDINADOR", alcance: { tipo: "CARRERA", carreras: ["IND"], asignaturas: [] } };
const coordinadorSinAlcance: Usuario = { correo: "coordinacion.sin.alcance@example.invalid", rol: "COORDINADOR" };
const coordinadorQueDicta: Usuario = {
  correo: "coordinacion.quimica.dicta@example.invalid",
  rol: "COORDINADOR",
  alcance: { tipo: "CURSO", carreras: ["IND"], asignaturas: ["999101"] },
  dicta_en_periodo_vigente: true,
};

describe("US-345 · vistaDelTablero(usuario) separa PROFESOR, CURSO y CARRERA con la sesión", () => {
  it.each([
    { cuenta: "el profesor con su alcance de secciones", usuario: profesor, vista: "PROFESOR" },
    { cuenta: "un profesor sin el campo alcance de un Back anterior", usuario: profesorSinAlcance, vista: "PROFESOR" },
    { cuenta: "la coordinación de un curso", usuario: cursoUsuario, vista: "CURSO" },
    { cuenta: "la coordinación de la carrera", usuario: carreraUsuario, vista: "CARRERA" },
    { cuenta: "una coordinación sin alcance, que conserva los rótulos de la carrera", usuario: coordinadorSinAlcance, vista: "CARRERA" },
    { cuenta: "la coordinación del curso que también dicta: ve la vista de su alcance y no la del profesor", usuario: coordinadorQueDicta, vista: "CURSO" },
  ])("$cuenta da $vista", ({ usuario, vista }) => {
    expect(vistaDelTablero(usuario)).toBe(vista);
  });

  it("Una cuenta PROFESOR con alcance de carrera sigue siendo del profesor: el rol manda sobre el alcance", () => {
    const raro: Usuario = { correo: "profesor.raro@example.invalid", rol: "PROFESOR", alcance: { tipo: "CARRERA", carreras: ["IND"], asignaturas: [] } };
    expect(vistaDelTablero(raro)).toBe("PROFESOR");
    expect(puedeVerCompetencias(raro)).toBe(false);
  });
});

describe("US-345 · R26-001 y R26-002, los rótulos del menú de cada vista", () => {
  it("El profesor lee «Resumen de mis secciones» e «Histórico de mis secciones»", () => {
    expect(rotuloDeResumen(profesor)).toBe("Resumen de mis secciones");
    expect(rotuloDeHistorico(profesor)).toBe("Histórico de mis secciones");
    expect(rotuloDeResumen(profesorSinAlcance)).toBe("Resumen de mis secciones");
  });

  it("La coordinación del curso conserva «Resumen del curso» e «Histórico por profesor», y la de la carrera lee «Resumen de la carrera» e «Histórico por curso»", () => {
    // R26-060 y AD-453. La coordinación de un curso conserva sus rótulos de siempre; la de la carrera lee los del título que lleva sin curso elegido.
    for (const u of [cursoUsuario, coordinadorQueDicta]) {
      expect(rotuloDeResumen(u)).toBe("Resumen del curso");
      expect(rotuloDeHistorico(u)).toBe("Histórico por profesor");
    }
    for (const u of [carreraUsuario, coordinadorSinAlcance]) {
      expect(rotuloDeResumen(u)).toBe("Resumen de la carrera");
      expect(rotuloDeHistorico(u)).toBe("Histórico por curso");
      expect(rotuloDeResumen(u)).not.toBe("Resumen del curso");
      expect(rotuloDeHistorico(u)).not.toBe("Histórico por profesor");
    }
    for (const u of [cursoUsuario, carreraUsuario]) {
      expect(rotuloDeResumen(u)).not.toMatch(/mis secciones/);
      expect(rotuloDeHistorico(u)).not.toMatch(/mis secciones/);
    }
  });
});

describe("US-345 · R26-003 y R26-028, las competencias son de la carrera", () => {
  it("El rótulo de P10 de la carrera es «Competencias por nivel del curso en el plan» y la frase para los demás es la de R26-028", () => {
    expect(ROTULO_COMPETENCIAS_EN_EL_PLAN).toBe("Competencias por nivel del curso en el plan");
    expect(FRASE_COMPETENCIAS_DE_LA_CARRERA).toBe("Las competencias son de la coordinación de la carrera.");
  });

  it("Solo la coordinación de la carrera ve las competencias en el menú", () => {
    expect(puedeVerCompetencias(carreraUsuario)).toBe(true);
    expect(puedeVerCompetencias(coordinadorSinAlcance)).toBe(true);
    expect(puedeVerCompetencias(profesor)).toBe(false);
    expect(puedeVerCompetencias(cursoUsuario)).toBe(false);
    expect(puedeVerCompetencias(coordinadorQueDicta)).toBe(false);
  });
});
