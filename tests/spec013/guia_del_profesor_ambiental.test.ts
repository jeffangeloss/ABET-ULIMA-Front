import { describe, expect, it } from "vitest";
import contrato from "../../docs/03-api/contrato.md?raw";
import { nombreDeColumna } from "../../src/servicios/ayudas";
import { citasDeLaGuia, cotejar, piezasDeFuentes, seccion } from "../spec008/cotejo_guia";

// Escenarios @delegado_a_vitest de US-118 en specs/013-prueba-ambiental-2026-2/aceptacion/guia_del_profesor_ambiental.feature
// del Back (T040, FR-011). Cada «it» lleva el título exacto del escenario. La guía cita solo textos que existen hoy en
// src/ o en el contrato, con el cotejo de la guía de Química (tests/spec008/cotejo_guia.ts), que aquí no cambia.

const fuentes = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const archivos = import.meta.glob<string>("../../docs/capacitacion/guia_ambiental.md", { query: "?raw", import: "default", eager: true });
const guia = Object.values(archivos)[0] ?? "";
const piezas = piezasDeFuentes(fuentes);

// La regla del lector del Back (_ENCABEZADO_DE_PI de abet_carga/lector.py y V1_10, spec 003, J-19), con re.ASCII.
const ENCABEZADO_DE_PI = /^(?:abet {0,3})?(?:(?:so|pi) {0,3})?([0-9]+\.[0-9]+) {0,3}\[/i;
// Blackboard agrega al nombre de la columna sus puntos y su número, que el lector ignora después del «[».
const comoLoExporta = (nombre: string) => `${nombre} [Total Pts: 4 Score] |99000021`;

const delProfesor = seccion(guia, /pasos/i);
const posicion = (rotulo: string) => delProfesor.indexOf(`«${rotulo}»`);

describe("US-118, guía del profesor de Ambiental verificada contra el Front y el lector del Back", () => {
  it("El ejemplo de columna de la guía lo acepta el lector", () => {
    expect(guia, "falta docs/capacitacion/guia_ambiental.md").not.toBe("");
    // Los ejemplos de columna van entre comillas simples inversas, y los contraejemplos también, sin el prefijo ABET SO.
    const ejemplos = Array.from(guia.matchAll(/`([^`]+)`/g), (m) => m[1]).filter((r) => /^ABET SO\d/.test(r));
    expect(ejemplos.length).toBeGreaterThan(0);
    for (const ejemplo of ejemplos) {
      expect(ejemplo, "el nombre no lleva guiones").not.toContain("-");
      expect(comoLoExporta(ejemplo).match(ENCABEZADO_DE_PI), `el lector rechaza «${ejemplo}»`).not.toBeNull();
      // Es el nombre que P3 muestra hoy en «Antes de subir».
      expect(nombreDeColumna(ejemplo.replace(/^ABET SO/, ""))).toBe(ejemplo);
    }
    expect(guia).toMatch(/no lleva guiones|sin guiones/i);
    // Un texto entre el código y el corchete o un guion antes del código sí lo rechaza, y por eso la guía no los usa.
    expect(comoLoExporta("PI 2.1 Proyecto").match(ENCABEZADO_DE_PI)).toBeNull();
    expect(comoLoExporta("PI-2.1").match(ENCABEZADO_DE_PI)).toBeNull();
    expect(citasDeLaGuia(guia).filter((c) => /^PI[ -]?\d/.test(c.rotulo))).toEqual([]);
  });

  it("La guía trae la declaración y el aviso de provisional", () => {
    expect(delProfesor, "falta la sección de pasos").not.toBe("");
    const orden = [
      "Ingresar",
      "Mis secciones",
      "Subir export",
      "Antes de subir",
      "Resultado de la carga",
      "Análisis por indicador",
      "Guardar declaración",
      "Descargar R-17",
    ];
    const posiciones = orden.map(posicion);
    orden.forEach((rotulo, i) => expect(posiciones[i], `los pasos no citan «${rotulo}»`).toBeGreaterThanOrEqual(0));
    expect(posiciones, "declarar va antes de descargar el R-17").toEqual([...posiciones].sort((a, b) => a - b));
    expect(delProfesor).toContain("«El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.»");
    // Provisional, con el texto de la franja de P4 y la escala y el rechazo que D-69 y PI_DEL_PLAN_AUSENTE piden avisar.
    expect(guia).toMatch(/PROVISIONAL/);
    expect(guia).toContain("«Resultados provisionales.»");
    expect(guia).toContain("«No usar como evidencia oficial.»");
    expect(guia).toMatch(/4 puntos/);
    expect(guia).toMatch(/de 1 a 4/);
    expect(guia).toMatch(/escala de 20 o de 100, se rechaza en su fila/);
    expect(guia).toMatch(/Falta la columna del PI/);
    expect(guia).toMatch(/export completo se rechaza|export entero se rechaza/);
    // FR-011, cada texto entre comillas latinas existe hoy en src/ o en el contrato.
    expect(citasDeLaGuia(guia).length).toBeGreaterThanOrEqual(15);
    guia.split("\n").forEach((linea, i) => {
      expect((linea.match(/«/g) ?? []).length, `la línea ${i + 1} no cierra sus comillas`).toBe((linea.match(/»/g) ?? []).length);
    });
    expect(cotejar(guia, piezas, contrato)).toEqual([]);
  });

  it("La guía no trae datos reales", () => {
    expect(guia, "falta docs/capacitacion/guia_ambiental.md").not.toBe("");
    const correos = guia.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [];
    expect(correos.length).toBeGreaterThan(0);
    expect(correos.filter((c) => !c.toLowerCase().endsWith("@example.invalid"))).toEqual([]);
    const ocho = guia.match(/(?<!\d)\d{8}(?!\d)/g) ?? [];
    expect(ocho.length).toBeGreaterThan(0);
    expect(ocho.filter((n) => !n.startsWith("99"))).toEqual([]);
    const nombres = guia.match(/Profesor\s+[A-ZÁÉÍÓÚÑ]\p{L}+(?:\s+[A-ZÁÉÍÓÚÑ]\p{L}+)?/gu) ?? [];
    expect(nombres.filter((n) => !/^Profesor Inventado\b/.test(n))).toEqual([]);
    expect(guia.match(/(?:contraseña|clave|password)\b\s*(?:es\b|:|=)\s*\S+/gi) ?? []).toEqual([]);
    const parecenClaves = (guia.match(/\S{10,}/g) ?? []).filter(
      (t) => /[A-Za-z]/.test(t) && /\d/.test(t) && !/[@./«»`()]/.test(t),
    );
    expect(parecenClaves).toEqual([]);
  });
});
