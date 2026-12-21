import { describe, expect, it } from "vitest";
import contrato from "../../docs/03-api/contrato.md?raw";
import { lineasAntesDeSubir, nombreDeColumna } from "../../src/servicios/ayudas";
import { citasDeLaGuia, cotejar, piezasDeFuentes, seccion } from "../spec008/cotejo_guia";

// Escenarios @delegado_a_vitest de US-118 en specs/013-prueba-ambiental-2026-2/aceptacion/guia_del_profesor_ambiental.feature
// del Back (T040, FR-011). Cada escenario conserva su título. La guía usa el cotejo de la guía de Química
// (tests/spec008/cotejo_guia.ts) y T942 exige que las citas entre comillas latinas salgan de src/.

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
    expect(guia).toContain("«Resultados provisionales. Las reglas de la carrera aún no están aprobadas.»");
    expect(guia).not.toContain("No usar como evidencia oficial.");
    expect(guia).toMatch(/4 puntos/);
    expect(guia).toMatch(/de 1 a 4/);
    expect(guia).toMatch(/escala de 20 o de 100, rechaza el archivo completo/);
    expect(guia).toMatch(/Falta la columna del PI/);
    expect(guia).toMatch(/export completo se rechaza|export entero se rechaza/);
    // FR-011. Se comprueban los delimitadores y los ejemplos de mensajes de la API, escritos como código en línea.
    expect(citasDeLaGuia(guia).length).toBeGreaterThanOrEqual(15);
    guia.split("\n").forEach((linea, i) => {
      expect((linea.match(/«/g) ?? []).length, `la línea ${i + 1} no cierra sus comillas`).toBe((linea.match(/»/g) ?? []).length);
    });
    const mensajesApi = Array.from(guia.matchAll(/`([^`\n]+[.?])`/g), ([, mensaje]) => `«${mensaje}»`);
    expect(mensajesApi.length).toBeGreaterThan(0);
    expect(cotejar(mensajesApi.join("\n"), [], contrato)).toEqual([]);
  });

  it("La guía trae las reglas del lector y el flujo de 0.4.0, y coinciden con «Antes de subir»", () => {
    expect(guia, "falta docs/capacitacion/guia_ambiental.md").not.toBe("");
    // El nombre exacto, el tipo puntos con 4 puntos, la nota entera y un nivel en cada PI, sin celdas vacías ni 0 (el lector del Back, specs 003 y 023).
    expect(guia).toMatch(/exactamente `ABET SO` seguido del código del PI/);
    expect(guia).toMatch(/un espacio y el corchete que Blackboard agrega/);
    expect(guia).toMatch(/no lleva guiones ni palabras entre el código y el corchete/);
    expect(guia).toMatch(/tipo puntos, con 4 puntos/);
    expect(guia).toMatch(/un entero por estudiante/);
    expect(guia).toMatch(/Cada estudiante lleva un nivel de 1 a 4 en cada PI, sin celdas vacías y nunca con 0/);
    expect(guia).not.toMatch(/su celda va vacía/);
    expect(guia).toMatch(/Una celda vacía puede dejar fuera la fila completa del estudiante/);
    // Cambio del 2026-12-14 (decisión de Jefferson). Un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo.
    expect(guia).toMatch(/Un 0 o un nivel fuera de 1 a 4, como una nota de una escala de 20 o de 100, rechaza el archivo completo/);
    expect(guia).not.toMatch(/un 0 o un nivel fuera de 1 a 4 puede dejar fuera la fila/i);
    expect(guia).toMatch(/Cuando el rechazo empieza con esas palabras, se revisa primero el nombre de la columna/);
    // El plan de la 410 tiene seis PI desde esta versión (el R-17 llega a seis PI, BR-R17-08 del Back), y la guía ya no cita un tope de mediciones ni de estudiantes.
    expect(guia).toContain("tiene seis: 4.1, 4.2, 4.3, 5.1, 5.2 y 5.3");
    expect(guia).not.toMatch(/tiene cinco|cinco PI/);
    expect(guia).not.toMatch(/142|28 estudiantes|29 estudiantes|tope de mediciones/);
    expect(guia).toContain("«El R-17 de esta sección no cabe en la plantilla.»");
    expect(guia).toMatch(/se escribe a la coordinación de su carrera/);
    expect(guia).toContain("«Preparando R-17…»");
    // Declarar va antes de descargar, y el botón aparece deshabilitado hasta declarar. P2 no ofrece la descarga.
    expect(guia).toMatch(/botón de descarga aparece deshabilitado/);
    expect(guia).toMatch(/«Mis secciones» no ofrece la descarga del R-17/);
    // Cambio del 2026-12-10 (spec 021 del Back, US-245). «Cómo va su sección» muestra solo la tabla de niveles, y el
    // análisis tiene una pestaña por PI. Antes decía «una tarjeta por cada PI del plan».
    expect(guia).toContain("la tabla «Niveles y semáforo por PI», con una fila por cada PI del plan");
    // Cambio del 2026-12-11 (spec 021, J-181). Antes de la tabla va la barra del logro de cada PI, la de P6, y no la rejilla.
    expect(guia).toContain("muestra la barra del logro de cada PI del plan y, debajo, la tabla «Niveles y semáforo por PI»");
    expect(guia).not.toMatch(/cuadrito|rejilla/i);
    expect(guia).not.toMatch(/una tarjeta por cada PI/);
    expect(guia).not.toContain("«La meta de cada PI»");
    expect(guia).toContain("«Cómo va su sección»");
    // Lo que la guía dice del nombre y de la celda es lo mismo que dice P3 en «Antes de subir».
    const antes = lineasAntesDeSubir(["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"]).join("\n");
    expect(antes).toContain("ABET SO4.1, ABET SO4.2, ABET SO4.3, ABET SO5.1, ABET SO5.2 y ABET SO5.3");
    expect(antes).toMatch(/tipo puntos, con 4 puntos/);
    expect(antes).toMatch(/Cada estudiante lleva un nivel de 1 a 4 en cada PI\./);
    expect(antes).toMatch(/Un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo\./);
    expect(antes).toMatch(/No lleve guion ni palabras entre el código y el corchete/);
    // La primera línea de «Antes de subir» de la 410 lista todos los PI del plan, y la guía la cita completa y no con un solo PI.
    expect(guia).toContain(`«${lineasAntesDeSubir(["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"])[0]}»`);
    // En la declaración, la guía dice los rótulos de un PI que no llegó a la meta, los de uno que llegó y el PI sin notas.
    expect(guia).toContain("«Causa probable»");
    expect(guia).toContain("«Acción de mejora»");
    expect(guia).toContain("«Causa del logro»");
    expect(guia).toContain("«Buena práctica que conviene mantener o compartir»");
    expect(guia).toMatch(/un PI sin notas no pide texto/i);
    // Lo que la guía ya no dice.
    expect(guia).not.toMatch(/versión de prueba/i);
    expect(antes).not.toMatch(/otro puntaje máximo/);
  });

  it("La guía explica de la rúbrica a las columnas, con el nivel como número y las columnas de cada curso", () => {
    const seccionRubrica = seccion(guia, /rúbrica a las columnas/i);
    expect(seccionRubrica, "falta la sección «De la rúbrica a las columnas»").not.toBe("");
    // Los cuatro niveles de la hoja y el número que se escribe, en ese orden.
    const niveles = [["No Satisfactorio", 1], ["En Proceso", 2], ["Satisfactorio", 3], ["Sobresaliente", 4]] as const;
    for (const [nivel, numero] of niveles) {
      expect(seccionRubrica, `falta el nivel ${nivel}`).toMatch(new RegExp(`\\| ${nivel} \\| ${numero} \\|`));
    }
    // La tabla por curso de la sección 5 de columnas_blackboard_2026_2.md, con el PI de cada rúbrica en la columna que ya valida el lector.
    const porCurso: Record<string, string[]> = {
      "450001": ["2.1", "2.2", "7.1", "7.2"],
      "450002": ["4.1", "4.2", "4.3", "5.1", "5.2", "5.3"],
      "450003": ["1.1", "1.2", "1.3"],
      "450004": ["6.1", "6.2"],
      "450046": ["1.1", "1.2", "1.3"],
    };
    for (const [curso, pis] of Object.entries(porCurso)) {
      const fila = seccionRubrica.split("\n").find((l) => l.startsWith(`| ${curso} |`)) ?? "";
      expect(fila, `falta la fila del curso ${curso}`).not.toBe("");
      const columnas = Array.from(fila.matchAll(/`(ABET SO[^`]+)`/g), (m) => m[1]);
      expect(columnas).toEqual(pis.map((pi) => `ABET SO${pi}`));
      for (const columna of columnas) expect(comoLoExporta(columna).match(ENCABEZADO_DE_PI), `el lector rechaza «${columna}»`).not.toBeNull();
    }
    // El 4.3 ya no es algo aparte: entra por el plan de medición de 450002 en 2026-2, no por la versión, y la 410 mide los seis PI de los SO 4 y 5.
    expect(seccionRubrica).toContain("La columna `ABET SO4.3` corresponde al PI 4.3 del plan de medición registrado en la base para el curso 450002 en 2026-2.");
    expect(seccionRubrica).not.toMatch(/cuando el R-17 de seis PI esté en Production/);
    // El nombre en español del export, y los tres de «Antes de subir» dicen lo mismo que esta guía.
    expect(guia).toContain("`Nombre de usuario`");
    expect(guia).toContain("`[Puntos totales: 4 Puntuación]`");
    expect(guia).toContain("Username (Nombre de usuario si Blackboard está en español)");
    // Sin datos de personas: la sección no trae un código de estudiante ni un correo.
    expect(seccionRubrica.match(/(?<!\d)\d{8}(?!\d)/g) ?? []).toEqual([]);
    expect(seccionRubrica).not.toMatch(/@/);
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

  it("T942 documenta la asignación, la descarga y el registro del avance de los trabajos", () => {
    const trabajos = seccion(guia, /Trabajos de los alumnos \(P14\)/);
    const rotulos = citasDeLaGuia(trabajos).map(({ rotulo }) => rotulo);
    expect(rotulos).toEqual(expect.arrayContaining([
      "Qué pide su curso",
      "Elegir archivos",
      "Evaluados de este archivo",
      "Cómo va",
      "Descargar los trabajos ordenados",
      "Guardar el avance",
      "Recuperar con el índice",
      "Rúbrica de medición",
      "Rúbrica general",
    ]));
    expect(trabajos).toContain("`indice.csv`");
    expect(trabajos).not.toMatch(/\bTipo\b/u);
  });

  it("T942 documenta los cuatro estados de los trabajos para la coordinación del curso", () => {
    const coordinacion = seccion(guia, /Coordinación del curso/);
    expect(citasDeLaGuia(coordinacion).map(({ rotulo }) => rotulo)).toEqual(expect.arrayContaining([
      "Avance del registro del curso",
      "Trabajos de los alumnos sin revisar.",
      "Trabajos de los alumnos, 10 de 11 evaluados.",
      "Trabajos de los alumnos, 11 de 11 evaluados, completo.",
      "Trabajos de los alumnos por revisar de nuevo, el export o la plantilla cambió.",
    ]));
  });

  it("T942 coteja cada cita de la guía con src/", () => {
    expect(cotejar(guia, piezas, "")).toEqual([]);
    const rotulo = "Guardar el avance de los archivos";
    expect(cotejar(`«${rotulo}»`, piezas, "")).toEqual([{ rotulo, linea: 1 }]);
  });
});
