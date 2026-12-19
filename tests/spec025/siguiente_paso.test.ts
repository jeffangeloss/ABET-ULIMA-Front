// Spec 025, T642. El módulo puro de los pasos, con una prueba por cada fila de la tabla «Textos de P13» de plan.md (R25-001 a
// R25-053). Las filas de la entrega 2 comprueban que la entrega 1 no las produce. Solo datos inventados.
import { describe, expect, it } from "vitest";
import fuenteDeP13 from "../../src/pantallas/MiSiguientePaso.tsx?raw";
import {
  A_LA_VISTA,
  adverbioDe,
  AHORA,
  ANTES_DE_DECLARAR_R17,
  ANTES_DE_DECLARAR_R18,
  avisoTrasDeclararR17,
  avisoTrasDeclararR18,
  botonesDe,
  conAdverbio,
  conteoR17,
  conteoDePendientes,
  cursosSinControl,
  DESPUES_LE_TOCA,
  descargaConTambien,
  esperaDelCurso,
  esperaDelPlan,
  estadoDeLaLlegada,
  finConDescarga,
  finDelR18,
  IR_A_MI_SIGUIENTE_PASO,
  lecturaDelPaso,
  lineaDelDocumento,
  lineaDelPaso,
  marcasDelCamino,
  MI_SIGUIENTE_PASO,
  NADA_POR_AHORA,
  nombreDelMenu,
  numerosRepetidos,
  necesitaAnalisis,
  ordenar,
  PASOS_R17,
  PASOS_R18,
  pasoDeLaSeccion,
  pasoDelCurso,
  PUEDE_DESCARGARLO,
  razonDelPaso,
  repartoDeLaCarrera,
  rotuloDeIr,
  sinSeccionesEnElPeriodo,
  SOMBRERO_CARRERA,
  SOMBRERO_CURSO,
  SOMBRERO_PROFESOR,
  sombreroDe,
  textosDelFin,
  tituloDelPaso,
  VER_TODAS,
  VER_Y_DESCARGAR,
  verElR18,
  verTambienElR18,
  verQueFalta,
  VOLVER_A_DESCARGAR,
  type Documento,
  type DocumentoR17,
  type DocumentoR18,
  type EstadoDeLaLlegada,
} from "../../src/servicios/siguiente_paso";
import {
  analisisDe,
  avanceCon,
  avanceConR17,
  conCambios,
  cursoCon,
  cursoDeclarado,
  curso999002,
  declarada,
  descargada,
  listaLa,
  pendiente,
  profesor901,
  publicada,
  R17_LISTO,
  R17_SIN_CARGA,
  R17_SIN_DECLARAR,
  sinDescargar,
  sinExport,
  superaDeclarada,
} from "./comun";

const r17 = (s = sinExport("999002/901"), rechazada = false, a?: Parameters<typeof pasoDeLaSeccion>[2]) => pasoDeLaSeccion(s, rechazada, a)!;
const conTodo = (seccion: string) => analisisDe(seccion, ["1.1", "2.1"]);
const r18 = (c = cursoCon([listaLa("901"), listaLa("902"), listaLa("903")])) => pasoDelCurso(c);
const TODOS_LISTOS = [listaLa("901"), listaLa("902"), listaLa("903")];
const borradorCompleto = { version: 2, actualizado_en: null, indicadores: [{ pi: "5.1", tipo: "OPORTUNIDAD_MEJORA" as const, causa: "C.", accion: "A.", categorias_causa: ["ALUMNOS" as const], categorias_accion: ["CONTENIDO" as const] }] };

describe("Textos de P13 (plan.md, R25-001 a R25-053)", () => {
  it("R25-001 título de P13 y entrada del menú", () => {
    expect(MI_SIGUIENTE_PASO).toBe("Mi siguiente paso");
  });

  it("R25-002 sombrero de una sección propia", () => {
    expect(SOMBRERO_PROFESOR).toBe("Profesor");
    expect(sombreroDe(r17())).toBe("Profesor");
  });

  it("R25-003 sombrero de un R-18 del curso", () => {
    expect(SOMBRERO_CURSO).toBe("Coordinación del curso");
    expect(sombreroDe(r18())).toBe("Coordinación del curso");
  });

  it("R25-004 la entrega 1 no usa el sombrero de la carrera", () => {
    expect([sombreroDe(r17()), sombreroDe(r18())]).not.toContain("Coordinación de la carrera");
  });

  it("R25-005 marca de la tarjeta", () => {
    expect(AHORA).toBe("Ahora");
  });

  it("R25-006 línea del documento del R-17", () => {
    expect(lineaDelDocumento(r17())).toBe("R-17 de la sección 901 · Paso 1 de 4");
  });

  it("R25-007 línea del documento del R-18", () => {
    expect(lineaDelDocumento({ ...r18(), paso: 2 })).toBe("R-18 del curso 999001 · Paso 2 de 4");
  });

  it("R25-008 dos secciones del mismo número suman el curso, y una sola no", () => {
    const repetidos = numerosRepetidos([sinExport("999001/901"), sinExport("999002/901")]);
    expect(lineaDelDocumento(r17(), repetidos)).toBe("R-17 de la sección 901 del curso 999002 · Paso 1 de 4");
    expect(rotuloDeIr(tituloDelPaso(r17(), repetidos))).toBe("Ir a subir el export de la sección 901 del curso 999002");
    expect(numerosRepetidos([sinExport("999001/901"), sinExport("999001/903")]).size).toBe(0);
  });

  it("R25-009 título del paso 1", () => {
    expect(tituloDelPaso(r17())).toBe("Subir el export de la sección 901");
  });

  it("R25-010 título del paso 1 con la última carga rechazada", () => {
    expect(tituloDelPaso(r17(sinExport("999002/901"), true))).toBe("Subir el export corregido de la sección 901");
  });

  it("R25-011 título del paso 2", () => {
    const d = r17(publicada("999002/901"), false, analisisDe("999002/901", ["2.1"]));
    expect(d.paso).toBe(2);
    expect(tituloDelPaso(d)).toBe("Escribir el análisis de la sección 901");
  });

  it("R25-012 título del paso 3", () => {
    const d = r17(publicada("999002/901"), false, conTodo("999002/901"));
    expect(d.paso).toBe(3);
    expect(tituloDelPaso(d)).toBe("Declarar el R-17 de la sección 901");
  });

  it("R25-013 título del paso 2 del R-18", () => {
    const d = r18();
    expect(d.paso).toBe(2);
    expect(tituloDelPaso(d)).toBe("Escribir el análisis del curso 999001");
  });

  it("R25-014 título del paso 3 del R-18", () => {
    const d = r18(cursoCon(TODOS_LISTOS, { borrador: borradorCompleto }));
    expect(d.paso).toBe(3);
    expect(tituloDelPaso(d)).toBe("Declarar el R-18 del curso 999001");
  });

  it("R25-015 el botón dice «Ir a» y el título con la primera letra en minúscula", () => {
    expect(rotuloDeIr("Subir el export de la sección 901")).toBe("Ir a subir el export de la sección 901");
    expect(rotuloDeIr("Declarar el R-17 de la sección 901")).toBe("Ir a declarar el R-17 de la sección 901");
  });

  it("R25-016 el segundo botón con el mismo verbo suma «también» y uno de otro verbo no", () => {
    const docs = [r17(sinExport("999001/901")), r17(sinExport("999001/903")), r18()];
    expect(botonesDe(docs)).toEqual([
      "Ir a subir el export de la sección 901",
      "Ir a subir también el export de la sección 903",
      "Ir a escribir el análisis del curso 999001",
    ]);
  });

  it("R25-017 razón del paso 1", () => {
    expect(razonDelPaso(r17())).toBe("Sin el export de Blackboard no hay resultados que analizar.");
  });

  it("R25-018 razón del paso 1 con la carga rechazada", () => {
    expect(razonDelPaso(r17(sinExport("999002/901"), true))).toBe(
      "La última carga se rechazó y no se publicó. Sin un export corregido no hay resultados que analizar.",
    );
  });

  it("R25-019 razón del paso 2 con cuántos PI faltan", () => {
    const d = r17(publicada("999002/901"), false, analisisDe("999002/901", ["2.1"]));
    expect(razonDelPaso(d)).toBe("El export ya está publicado. Falta escribir el análisis de 1 de 2 PI.");
  });

  it("R25-020 razón del paso 3, con el R-18 solo si la cuenta coordina el curso", () => {
    const d = r17(publicada("999001/902"), false, conTodo("999001/902"));
    expect(razonDelPaso(d)).toBe("El análisis está escrito. Al declararlo, la sección queda lista para descargar.");
    expect(razonDelPaso(d, ["999001"])).toBe(
      "El análisis está escrito. Al declararlo, la sección queda lista para descargar y suma al R-18 del curso 999001.",
    );
  });

  it("R25-021 razón del paso 3 con cambios sin declarar", () => {
    const d = r17(conCambios("999002/901"), false, analisisDe("999002/901", ["1.1", "2.1"], { declarada: true, cambios: true }));
    expect(d).toMatchObject({ paso: 3, cambios: true });
    expect(razonDelPaso(d)).toBe("Tiene cambios sin declarar. El R-17 sale con la declaración anterior hasta que pulse Guardar declaración.");
  });

  it("R25-022 razón del paso 2 del R-18", () => {
    expect(razonDelPaso(r18())).toBe("Las 3 secciones tienen su R-17 listo. Ya puede escribir el análisis del curso.");
  });

  it("R25-022 con una sola sección nombra su número en singular", () => {
    expect(razonDelPaso(r18(cursoCon([listaLa("901")], { asignatura: "999002" })))).toBe(
      "La sección 901 tiene su R-17 listo. Ya puede escribir el análisis del curso.",
    );
    expect(razonDelPaso(r18(cursoCon([listaLa("905")], { asignatura: "999002" })))).toContain("La sección 905 ");
    expect(razonDelPaso(r18(cursoCon([listaLa("901"), listaLa("902")])))).toBe("Las 2 secciones tienen su R-17 listo. Ya puede escribir el análisis del curso.");
  });

  it("conteoR17 usa «sección» solo con un total de 1", () => {
    expect(conteoR17(0, 1)).toBe("0 de 1 sección con R-17 listo.");
    expect(conteoR17(1, 1)).toBe("1 de 1 sección con R-17 listo.");
    expect(conteoR17(2, 4)).toBe("2 de 4 secciones con R-17 listo.");
    expect(conteoR17(0, 2)).toBe("0 de 2 secciones con R-17 listo.");
  });

  it("R25-028 con un total de 1 la espera dice «0 de 1 sección con R-17 listo.»", () => {
    const curso = cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA")], { asignatura: "999002" });
    expect(esperaDelCurso(curso, avanceCon({ "999002/901": "SIN_CARGA" }))).toBe(
      "El R-18 de 999002 espera el R-17 de la sección 901, que sube su profesor. 0 de 1 sección con R-17 listo.",
    );
  });

  it("R25-023 razón del paso 3 del R-18", () => {
    expect(razonDelPaso(r18(cursoCon(TODOS_LISTOS, { borrador: borradorCompleto })))).toBe("El análisis del curso está escrito. Falta declararlo.");
  });

  it("R25-024 razón del paso 3 del R-18 desactualizado", () => {
    const declaracion = { declarada_en: "2026-12-05T15:15:00Z", indicadores: borradorCompleto.indicadores };
    const d = r18(cursoCon(TODOS_LISTOS, { borrador: borradorCompleto, declaracion, desactualizada: true }));
    expect(d.paso).toBe(3);
    expect(razonDelPaso(d)).toBe("El análisis del curso quedó desactualizado. Revise los textos y declárelo de nuevo.");
  });

  it("R25-025 razón del paso 3 del R-18 con cambios sin declarar", () => {
    const declaracion = { declarada_en: "2026-12-05T15:15:00Z", indicadores: [{ ...borradorCompleto.indicadores[0], causa: "Otra." }] };
    const d = r18(cursoCon(TODOS_LISTOS, { borrador: borradorCompleto, declaracion }));
    expect(d).toMatchObject({ paso: 3, cambios: true });
    expect(razonDelPaso(d)).toBe("Tiene cambios sin declarar. El R-18 sale con la declaración anterior hasta que pulse Guardar declaración.");
  });

  it("R25-026 título de la sección que sigue", () => {
    expect(DESPUES_LE_TOCA).toBe("Después le toca");
  });

  it("R25-027 título del estado de espera", () => {
    expect(NADA_POR_AHORA).toBe("Por ahora no le toca nada.");
  });

  it("R25-028 espera de un R-18 por un R-17, con el verbo de cada etapa", () => {
    const curso = cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]);
    const frase = (etapa: "SIN_CARGA" | "CON_RECHAZO" | "PUBLICADA") => esperaDelCurso(curso, avanceCon({ "999001/901": etapa }));
    expect(frase("SIN_CARGA")).toBe("El R-18 de 999001 espera el R-17 de la sección 901, que sube su profesor. 2 de 3 secciones con R-17 listo.");
    expect(frase("CON_RECHAZO")).toContain("que corrige su profesor.");
    expect(frase("PUBLICADA")).toContain("que termina su profesor.");
  });

  it("R25-029 espera con varias secciones, con el verbo común o «terminan»", () => {
    const curso = cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), pendiente("903", "SIN_CARGA_PUBLICADA"), listaLa("902")]);
    expect(esperaDelCurso(curso, avanceCon({ "999001/901": "SIN_CARGA", "999001/903": "SIN_CARGA" }))).toBe(
      "El R-18 de 999001 espera los R-17 de las secciones 901 y 903, que suben sus profesores. 1 de 3 secciones con R-17 listo.",
    );
    expect(esperaDelCurso(curso, avanceCon({ "999001/901": "CON_RECHAZO", "999001/903": "CON_RECHAZO" }))).toContain("que corrigen sus profesores.");
    expect(esperaDelCurso(curso, avanceCon({ "999001/901": "SIN_CARGA", "999001/903": "CON_RECHAZO" }))).toContain("que terminan sus profesores.");
  });

  it("R25-030 espera por una sección sin profesor", () => {
    const curso = cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]);
    expect(esperaDelCurso(curso, avanceCon({ "999001/901": "SIN_PROFESOR" }))).toBe(
      "El R-18 de 999001 espera el R-17 de la sección 901, que todavía no tiene profesor asignado. 2 de 3 secciones con R-17 listo.",
    );
  });

  it("R25-031 espera por una sección sin plan", () => {
    expect(esperaDelPlan(sinExport("999002/901", { tiene_plan: false }))).toBe(
      "La sección 901 espera el plan de medición, que registra la Coordinación de la carrera.",
    );
  });

  it("R25-032 botón de la espera", () => {
    expect(verQueFalta("999001")).toBe("Ir a 999001 para ver qué falta");
  });

  it("R25-033 fin con varias secciones", () => {
    expect(textosDelFin(2)).toEqual({ titulo: "Ya declaró el R-17 de sus 2 secciones.", parrafo: "Puede descargarlos aquí o en Mis secciones." });
  });

  it("R25-034 fin con una sección", () => {
    expect(textosDelFin(1)).toEqual({ titulo: "Ya declaró el R-17 de su sección.", parrafo: "Puede descargarlo aquí o en Mis secciones." });
  });

  it("R25-035 la segunda descarga del fin suma «también»", () => {
    expect(descargaConTambien("Descargar el R-17 de la sección 901", false)).toBe("Descargar el R-17 de la sección 901");
    expect(descargaConTambien("Descargar el R-17 de la sección 903", true)).toBe("Descargar también el R-17 de la sección 903");
  });

  it("R25-036 pie de P13", () => {
    expect(VER_TODAS).toBe("Ver todas mis secciones");
  });

  it("R25-037 P13 sin secciones ni cursos", () => {
    expect(sinSeccionesEnElPeriodo("2026-2")).toBe("No tiene secciones asignadas en el periodo 2026-2.");
  });

  it("R25-038 nombre accesible del menú en singular, en plural y sin conteo", () => {
    expect(nombreDelMenu(1)).toBe("Mi siguiente paso, 1 pendiente");
    expect(nombreDelMenu(12)).toBe("Mi siguiente paso, 12 pendientes");
    expect(nombreDelMenu(0)).toBe("Mi siguiente paso");
  });

  it("R25-039 Camino de 4 pasos del R-17", () => {
    expect(PASOS_R17).toEqual(["Subir el export", "Escribir el análisis", "Declarar el R-17", "Descargar el R-17"]);
  });

  it("R25-040 Camino de 4 pasos del R-18", () => {
    expect(PASOS_R18).toEqual(["Reunir los R-17", "Escribir el análisis del curso", "Declarar el R-18", "Descargar el R-18"]);
  });

  it("R25-041 marcas del Camino, con «Ahora» solo en el primer pendiente", () => {
    expect(marcasDelCamino(2, true)).toEqual(["Hecho", "Ahora", "Pendiente", "Pendiente"]);
    expect(marcasDelCamino(1, false)).toEqual(["Pendiente", "Pendiente", "Pendiente", "Pendiente"]);
    expect(marcasDelCamino(1, true, true)).toEqual(["Corregir", "Pendiente", "Pendiente", "Pendiente"]);
  });

  it("R25-042 paso 4 de un documento declarado, sin marca", () => {
    expect(PUEDE_DESCARGARLO).toBe("Puede descargarlo");
    expect(marcasDelCamino(4, true)).toEqual(["Hecho", "Hecho", "Hecho", null]);
    expect(r17(declarada("999002/901")).paso).toBe(4);
  });

  it("R25-043 lo que oye el lector en cada paso", () => {
    expect(lecturaDelPaso(2, "Ahora", "Escribir el análisis")).toBe("Paso 2 de 4, ahora. Escribir el análisis");
    expect(lecturaDelPaso(4, null, "Descargar el R-17")).toBe("Paso 4 de 4, puede descargarlo. Descargar el R-17");
  });

  it("R25-044 línea del paso en P3 y P4", () => {
    expect(lineaDelPaso("R17", "901", 1)).toBe("R-17 de la sección 901 · Paso 1 de 4, subir el export");
    expect(lineaDelPaso("R17", "901", 4)).toBe("R-17 de la sección 901 · Paso 4 de 4, descargar el R-17");
  });

  it("R25-045 línea del paso en P12", () => {
    expect(lineaDelPaso("R18", "999001", 1)).toBe("R-18 del curso 999001 · Paso 1 de 4, reunir los R-17");
    expect(lineaDelPaso("R18", "999001", 2)).toBe("R-18 del curso 999001 · Paso 2 de 4, escribir el análisis del curso");
  });

  it("R25-046 sobre «Guardar declaración» de P4", () => {
    expect(ANTES_DE_DECLARAR_R17).toBe("Al declarar, el R-17 queda listo para descargar. Si después cambia un texto, declare de nuevo.");
  });

  it("R25-047 sobre «Guardar declaración» de P12", () => {
    expect(ANTES_DE_DECLARAR_R18).toBe("Al declarar, el R-18 queda listo para descargar. Si después cambia un texto, declare de nuevo.");
  });

  it("R25-048 aviso tras declarar el R-17", () => {
    expect(avisoTrasDeclararR17("901")).toBe("Declaró el R-17 de la sección 901. Ya puede descargarlo.");
    expect(VOLVER_A_DESCARGAR).toBe("Puede volver a descargarlo desde Mis secciones.");
  });

  it("R25-049 aviso tras declarar el R-18", () => {
    expect(avisoTrasDeclararR18("999001")).toBe("Declaró el R-18 del curso 999001. Ya puede descargarlo.");
  });

  it("R25-050 botón del aviso con otro pendiente", () => {
    expect(IR_A_MI_SIGUIENTE_PASO).toBe("Ir a Mi siguiente paso");
  });

  it("R25-051 en la entrega 1 un R-17 declarado no es un pendiente ni dice «Falta descargarlo»", () => {
    const d = r17(declarada("999002/901"));
    expect(ordenar([d])).toEqual([]);
    expect(razonDelPaso(d)).not.toContain("Falta descargarlo");
  });

  it("R25-052 la entrega 1 no arma motivos de la carrera", () => {
    const estado = estadoDeLaLlegada([r18(cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]))], []);
    expect(JSON.stringify(estado)).not.toContain("no puede cerrar su R-18");
  });

  it("R25-053 la entrega 1 no usa la marca «Ver y descargar»", () => {
    expect(marcasDelCamino(4, true)).not.toContain("Ver y descargar");
  });
});

describe("Pasos, orden y conteo (FR-278 a FR-290)", () => {
  it("una sección sin plan no tiene pasos y una publicada sin las rutas 13 y 14 todavía no se decide", () => {
    expect(pasoDeLaSeccion(sinExport("999002/901", { tiene_plan: false }), false)).toBeNull();
    expect(pasoDeLaSeccion(publicada("999002/901"), false)).toBeNull();
  });

  it("SUPERA_PLANTILLA declarada es el paso 4 sin descarga, y sin declarar sigue en el paso 2 o 3", () => {
    const supera = publicada("999002/901", { r17: { listo: false, motivo: "SUPERA_PLANTILLA", provisional: false } });
    expect(r17(supera, false, analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }))).toMatchObject({ paso: 4, superaPlantilla: true });
    expect(r17(supera, false, conTodo("999002/901"))).toMatchObject({ paso: 3, superaPlantilla: false });
  });

  it("sin el campo r17 decide con la declaración y borrador_pendiente de la ruta 14", () => {
    const { r17: _r17, cambios_sin_declarar: _c, ...sinCampos } = publicada("999002/901");
    void _r17;
    void _c;
    expect(r17(sinCampos, false, analisisDe("999002/901", ["1.1", "2.1"], { declarada: true })).paso).toBe(4);
    expect(r17(sinCampos, false, analisisDe("999002/901", ["1.1"])).paso).toBe(2);
  });

  it("el R-18 sin todos los R-17 o con bloqueo es el paso 1 y nunca un pendiente", () => {
    const espera = r18(cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902")]));
    const bloqueado = r18(cursoCon(TODOS_LISTOS, { bloqueo: "REGLAS_DISTINTAS" }));
    expect([espera.paso, bloqueado.paso]).toEqual([1, 1]);
    expect(ordenar([espera, bloqueado])).toEqual([]);
  });

  it("el orden pone primero las secciones con cambios, después las demás, después los R-18 con cambios y al final los demás", () => {
    const sinExport901 = r17(sinExport("999001/901"));
    const cambios = r17(conCambios("999002/901"), false, analisisDe("999002/901", ["1.1", "2.1"], { declarada: true, cambios: true }));
    const porEscribir = r18();
    const declaracion = { declarada_en: "2026-12-05T15:15:00Z", indicadores: [{ ...borradorCompleto.indicadores[0], causa: "Otra." }] };
    const r18Cambios = r18({ ...curso999002({ borrador: borradorCompleto, declaracion }) });
    const orden = ordenar([sinExport901, porEscribir, cambios, r18Cambios]);
    expect(orden).toEqual([cambios, sinExport901, r18Cambios, porEscribir]);
  });

  it("el conteo cuenta documentos en paso 1, 2 o 3 y no cuenta lo declarado, lo ajeno ni el R-18 que espera", () => {
    const secciones = [sinExport("999001/901"), publicada("999002/901"), declarada("999001/902"), { ...sinExport("999001/903"), puede_subir: false }];
    const espera = cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]);
    expect(conteoDePendientes(secciones, profesor901, [espera])).toBe(2);
    expect(conteoDePendientes([declarada("999001/902")], profesor901, [espera])).toBe(0);
    expect(conteoDePendientes([declarada("999001/902")], profesor901, [cursoCon(TODOS_LISTOS)])).toBe(1);
  });

  it("sin el campo r17 en una sección publicada no hay conteo", () => {
    const { r17: _r17, ...sinCampo } = publicada("999002/901");
    void _r17;
    expect(conteoDePendientes([sinCampo], profesor901, [])).toBeNull();
  });

  it("la llegada da la espera, el fin o el vacío cuando no hay pendientes", () => {
    const espera: Documento = r18(cursoCon([pendiente("901", "SIN_CARGA_PUBLICADA"), listaLa("902"), listaLa("903")]));
    const fin = r17(declarada("999002/901"));
    expect(estadoDeLaLlegada([fin, espera], []).tipo).toBe("espera");
    expect(estadoDeLaLlegada([fin], []).tipo).toBe("fin");
    expect(estadoDeLaLlegada([fin], [sinExport("999001/901", { tiene_plan: false })]).tipo).toBe("espera");
    expect(estadoDeLaLlegada([], []).tipo).toBe("vacio");
  });
});

// Enmienda del 2026-12-18 (US-381, FR-346, AD-475 y AD-482). cursosSinControl dice qué R-18 no tiene ya un control en P13. Cada caso
// arma el estado a mano y escribe el resultado a mano, con un curso distinto por fila (999001 a 999007).
describe("FR-346 · Los R-18 sin control en P13 (cursosSinControl)", () => {
  const curso = (asignatura: string, cambios: Parameters<typeof cursoCon>[1] = {}) => cursoCon(TODOS_LISTOS, { asignatura, ...cambios });
  const doc18 = (asignatura: string, paso: 1 | 2 | 3 | 4, cambios: Parameters<typeof cursoCon>[1] = {}): DocumentoR18 => ({
    tipo: "R18",
    curso: curso(asignatura, cambios),
    paso,
    cambios: false,
  });
  const doc17 = (seccion: string, paso: 1 | 2 | 3 | 4): DocumentoR17 => ({
    tipo: "R17",
    seccion: paso === 1 ? sinExport(seccion) : declarada(seccion),
    paso,
    corregir: false,
    cambios: false,
    faltan: 0,
    total: 0,
    superaPlantilla: false,
  });

  it("A_LA_VISTA es 3: la tarjeta y dos ítems de «Después le toca»", () => {
    expect(A_LA_VISTA).toBe(3);
  });

  it("AD-475 el corte de P13 usa A_LA_VISTA y no un 3 escrito aparte", () => {
    expect(fuenteDeP13).toContain("slice(0, A_LA_VISTA)");
    expect(fuenteDeP13).not.toMatch(/slice\(0, 3\)/);
  });

  it("el fin con un R-18 en el paso 4 da su curso", () => {
    const r17Fin = doc17("999002/901", 4);
    const estado: EstadoDeLaLlegada = { tipo: "fin", declarados: [r17Fin] };
    expect(cursosSinControl([r17Fin, doc18("999001", 4)], estado)).toEqual(["999001"]);
  });

  it("el vacío con un R-18 en el paso 4 y sin R-17 da su curso (AD-482, defensa)", () => {
    expect(cursosSinControl([doc18("999003", 4)], { tipo: "vacio" })).toEqual(["999003"]);
  });

  it("un R-18 en la tarjeta no da botón", () => {
    const enTarjeta = doc18("999001", 3);
    expect(cursosSinControl([enTarjeta], { tipo: "pasos", pendientes: [enTarjeta] })).toEqual([]);
  });

  it("un R-18 en «Después le toca» no da botón", () => {
    const propio = doc17("999002/901", 1);
    const despues = doc18("999002", 2);
    expect(cursosSinControl([propio, despues], { tipo: "pasos", pendientes: [propio, despues] })).toEqual([]);
  });

  it("un R-18 en el cuarto pendiente da su curso", () => {
    const a = doc17("999001/901", 1);
    const b = doc17("999001/902", 1);
    const c = doc17("999001/903", 1);
    const cuarto = doc18("999004", 2);
    expect(cursosSinControl([a, b, c, cuarto], { tipo: "pasos", pendientes: [a, b, c, cuarto] })).toEqual(["999004"]);
  });

  it("la espera con la frase del curso no da botón, porque ya tiene «Ir a … para ver qué falta»", () => {
    const espera = doc18("999001", 1);
    const estado: EstadoDeLaLlegada = { tipo: "espera", frases: [{ texto: "Frase inventada de la espera.", curso: "999001" }] };
    expect(cursosSinControl([espera], estado)).toEqual([]);
  });

  it("un R-18 en el paso 1 tapado por un R-17 propio da su curso", () => {
    const propio = doc17("999001/902", 1);
    expect(cursosSinControl([propio, doc18("999005", 1)], { tipo: "pasos", pendientes: [propio] })).toEqual(["999005"]);
  });

  it("un R-18 en el paso 1 por bloqueo, sin frase en la espera, da su curso", () => {
    const bloqueado = doc18("999006", 1, { bloqueo: "REGLAS_DISTINTAS" });
    const estado: EstadoDeLaLlegada = { tipo: "espera", frases: [{ texto: "Frase inventada del plan.", curso: null }] };
    expect(cursosSinControl([bloqueado], estado)).toEqual(["999006"]);
  });

  it("conserva el orden de los documentos, sin ordenar por código ni repetir un curso", () => {
    // cursosSinControl no ordena: devuelve los cursos en el orden en que llegan los documentos, que pendientes.ts arma con el orden de
    // coordina_en_periodo_vigente. Ese orden de punta a punta lo mide r18_desde_p13.test.tsx («Con dos cursos sin control…»).
    const estado: EstadoDeLaLlegada = { tipo: "fin", declarados: [] };
    expect(cursosSinControl([doc18("999007", 4), doc18("999002", 4), doc18("999007", 4)], estado)).toEqual(["999007", "999002"]);
    expect(cursosSinControl([doc18("999002", 4), doc18("999007", 4)], estado)).toEqual(["999002", "999007"]);
  });

  it("un R-18 en la tarjeta y otro declarado dan solo el declarado", () => {
    const enTarjeta = doc18("999001", 2);
    expect(cursosSinControl([enTarjeta, doc18("999003", 4)], { tipo: "pasos", pendientes: [enTarjeta] })).toEqual(["999003"]);
  });

  it("sin R-18, como el profesor, no da ningún curso", () => {
    const propio = doc17("999002/901", 4);
    expect(cursosSinControl([propio], { tipo: "fin", declarados: [propio] })).toEqual([]);
  });
});

describe("R25-054 y R25-055 · El botón al R-18 de P13 y su «también» (FR-284)", () => {
  it("R25-054 el primer botón nombra el documento y el curso", () => {
    expect(verElR18("999001")).toBe("Ver el R-18 del curso 999001");
  });

  it("R25-055 el segundo suma «también» después del verbo", () => {
    expect(verTambienElR18("999002")).toBe("Ver también el R-18 del curso 999002");
    expect(verTambienElR18("999003")).not.toBe(verElR18("999003"));
  });

  it("los dos botones no empiezan con las mismas cuatro palabras", () => {
    const primero = verElR18("999004");
    const segundo = verTambienElR18("999005");
    expect(primero.split(" ").slice(0, 4).join(" ")).toBe("Ver el R-18 del");
    expect(segundo.split(" ").slice(0, 4).join(" ")).toBe("Ver también el R-18");
  });
});


// Entrega 2 (T730 a T733). Cada caso arma su mundo y escribe el resultado a mano, con una sección o un curso distinto por fila.
describe("Entrega 2 · el paso 4 pendiente (FR-305, FR-350, FR-351 y AD-488)", () => {
  it("una sección declarada con r17.descargado falso es el paso 4 pendiente, y con verdadero es «Hecho»", () => {
    const sin = r17(sinDescargar("999001/901"));
    expect([sin.paso, sin.descargado, sin.superaPlantilla]).toEqual([4, false, false]);
    expect(ordenar([sin])).toEqual([sin]);
    const hecha = r17(descargada("999001/902"));
    expect([hecha.paso, hecha.descargado]).toEqual([4, true]);
    expect(ordenar([hecha])).toEqual([]);
  });

  it("sin r17.descargado el paso 4 sigue la regla de la entrega 1 y no es un pendiente (AD-492)", () => {
    const d = r17(declarada("999001/903"));
    expect([d.paso, d.descargado]).toEqual([4, undefined]);
    expect(ordenar([d])).toEqual([]);
  });

  it("una carga con más PI que la plantilla, declarada y sin cambios, es un paso 4 sin descarga que no pide las rutas 13 y 14", () => {
    const s = superaDeclarada("999002/901");
    expect(necesitaAnalisis(s)).toBe(false);
    const d = pasoDeLaSeccion(s, false)!;
    expect([d.paso, d.superaPlantilla, d.descargado]).toEqual([4, true, undefined]);
    expect(ordenar([d])).toEqual([]);
    // Con cambios sin declarar vuelve a pedir el análisis, y sin `declarada` sigue la regla de AD-434.
    expect(necesitaAnalisis(superaDeclarada("999002/901", { cambios_sin_declarar: true }))).toBe(true);
    const vieja = publicada("999002/901", { r17: { listo: false, motivo: "SUPERA_PLANTILLA", provisional: false } });
    expect(necesitaAnalisis(vieja)).toBe(true);
    expect(pasoDeLaSeccion(vieja, false, analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }))!.superaPlantilla).toBe(true);
  });

  it("el R-18 propio declarado con descargado falso es el paso 4 pendiente, y el desactualizado sigue en el paso 3", () => {
    const sin = pasoDelCurso(cursoDeclarado(["901", "902", "903"], false));
    expect([sin.paso, sin.descargado]).toEqual([4, false]);
    expect(ordenar([sin])).toEqual([sin]);
    expect(ordenar([pasoDelCurso(cursoDeclarado(["901", "902", "903"], true))])).toEqual([]);
    expect(ordenar([pasoDelCurso(cursoDeclarado(["901", "902", "903"], undefined))])).toEqual([]);
    expect(pasoDelCurso(cursoDeclarado(["901", "902", "903"], true, { desactualizada: true })).paso).not.toBe(4);
  });

  it("el paso 4 va después de los pasos 1 a 3, el R-17 antes que el R-18, y los pasos 1 a 3 conservan su orden", () => {
    const paso4 = r17(sinDescargar("999001/901"));
    const curso4 = pasoDelCurso(cursoDeclarado(["901", "902", "903"], false, { asignatura: "999003" }));
    const paso1 = r17(sinExport("999001/902"));
    const paso2 = r18(cursoCon(TODOS_LISTOS, { asignatura: "999004" }));
    const orden = ordenar([curso4, paso4, paso2, paso1]);
    expect(orden.map((d) => (d.tipo === "R17" ? `R17 ${d.seccion.numero} paso ${d.paso}` : `R18 ${d.curso.asignatura} paso ${d.paso}`))).toEqual([
      "R17 902 paso 1",
      "R18 999004 paso 2",
      "R17 901 paso 4",
      "R18 999003 paso 4",
    ]);
  });

  it("la razón del paso 4 es «Declarado. Falta descargarlo.», para el R-17 y para el R-18", () => {
    expect(razonDelPaso(r17(sinDescargar("999001/901")))).toBe("Declarado. Falta descargarlo.");
    expect(razonDelPaso(pasoDelCurso(cursoDeclarado(["901", "902", "903"], false)))).toBe("Declarado. Falta descargarlo.");
    expect(tituloDelPaso(r17(sinDescargar("999001/901")))).toBe("Descargar el R-17 de la sección 901");
  });

  it("el conteo suma el paso 4 propio sin descargar y no suma la sección que supera la plantilla ni lo descargado", () => {
    const secciones = [sinDescargar("999001/901"), descargada("999001/902"), superaDeclarada("999002/901")];
    expect(conteoDePendientes(secciones, profesor901, [])).toBe(1);
    expect(conteoDePendientes([...secciones, sinExport("999002/902")], profesor901, [])).toBe(2);
    // El R-18 propio sin descargar suma, y el ya descargado no.
    expect(conteoDePendientes([], profesor901, [cursoDeclarado(["901", "902", "903"], false)])).toBe(1);
    expect(conteoDePendientes([], profesor901, [cursoDeclarado(["901", "902", "903"], true)])).toBe(0);
    // Sin la clave de la entrega 2 el conteo es el de la entrega 1.
    expect(conteoDePendientes([declarada("999001/903")], profesor901, [cursoDeclarado(["901", "902", "903"], undefined)])).toBe(0);
  });
});

describe("Entrega 2 · «también» y «además» (FR-350 y R25-059)", () => {
  it("adverbioDe y conAdverbio: ninguno, «también» y «además», después del verbo con o sin «Ir a»", () => {
    expect([0, 1, 2, 3].map(adverbioDe)).toEqual([null, "también", "además", "además"]);
    expect(conAdverbio("Descargar el R-17 del SO 3", 2)).toBe("Descargar además el R-17 del SO 3");
    expect(conAdverbio("Ir a subir el export de la sección 903", 2)).toBe("Ir a subir además el export de la sección 903");
    expect(conAdverbio("Ver el R-18 del curso 999003", 1)).toBe("Ver también el R-18 del curso 999003");
    expect(conAdverbio("Descargar el R-17 del SO 1", 0)).toBe("Descargar el R-17 del SO 1");
  });

  it("tres botones con el mismo verbo: sin adverbio, «también» y «además»", () => {
    const tres = ["999001/901", "999001/902", "999001/903"].map((s) => r17(sinExport(s)));
    expect(botonesDe(tres)).toEqual([
      "Ir a subir el export de la sección 901",
      "Ir a subir también el export de la sección 902",
      "Ir a subir además el export de la sección 903",
    ]);
  });

  it("el paso 4 de la tarjeta dice «Descargar» y el de «Después le toca» dice «Ir a descargar», sin chocar entre sí", () => {
    const tres = ["999001/901", "999001/902", "999001/903"].map((s) => r17(sinDescargar(s)));
    expect(botonesDe(tres)).toEqual([
      "Descargar el R-17 de la sección 901",
      "Ir a descargar el R-17 de la sección 902",
      "Ir a descargar también el R-17 de la sección 903",
    ]);
    const mezcla = [tres[0], pasoDelCurso(cursoDeclarado(["901", "902", "903"], false))];
    expect(botonesDe(mezcla)).toEqual(["Descargar el R-17 de la sección 901", "Ir a descargar el R-18 del curso 999001"]);
  });
});

describe("Entrega 2 · el fin, la espera de la coordinación y la carrera (FR-352 y FR-353)", () => {
  it("R25-056 y R25-057 los textos del fin con la descarga hecha", () => {
    expect(finConDescarga(1)).toBe("Ya declaró y descargó su R-17. No le falta nada.");
    expect(finConDescarga(3)).toBe("Ya declaró y descargó sus 3 R-17. No le falta nada.");
    expect(finDelR18(1)).toBe("Ya declaró y descargó el R-18 de su curso. No le falta nada.");
    expect(finDelR18(2)).toBe("Ya declaró y descargó el R-18 de sus 2 cursos. No le falta nada.");
  });

  it("R25-053 y el sombrero de la carrera", () => {
    expect(SOMBRERO_CARRERA).toBe("Coordinación de la carrera");
    expect(VER_Y_DESCARGAR).toBe("Ver y descargar");
    const carrera: DocumentoR18 = { ...pasoDelCurso(cursoDeclarado(["901"], false, { asignatura: "999005" })), carrera: true };
    expect(sombreroDe(carrera)).toBe("Coordinación de la carrera");
    expect(sombreroDe(pasoDelCurso(cursoDeclarado(["901"], false)))).toBe("Coordinación del curso");
  });

  it("todo descargado da el estado «hecho», con la cuenta de los R-17 que se pueden descargar", () => {
    const docs = [r17(descargada("999001/901")), r17(descargada("999001/902")), pasoDeLaSeccion(superaDeclarada("999002/901"), false)!];
    const e = estadoDeLaLlegada(docs, []);
    expect(e.tipo).toBe("hecho");
    if (e.tipo !== "hecho") return;
    expect([e.r17, e.supera.length, e.r18]).toEqual([2, 1, 0]);
  });

  it("solo secciones que superan la plantilla, declaradas, dan «hecho» sin R-17 descargados; sin `declarada` queda el fin de la entrega 1", () => {
    const e = estadoDeLaLlegada([pasoDeLaSeccion(superaDeclarada("999002/901"), false)!], []);
    expect(e).toMatchObject({ tipo: "hecho", r17: 0, r18: 0 });
    const vieja = pasoDeLaSeccion(publicada("999002/901", { r17: { listo: false, motivo: "SUPERA_PLANTILLA", provisional: false } }), false, analisisDe("999002/901", ["1.1", "2.1"], { declarada: true }))!;
    expect(estadoDeLaLlegada([vieja], []).tipo).toBe("fin");
  });

  it("sin R-17 propios y con el R-18 descargado el estado es «hecho» con el R-18, y sin la clave sigue el vacío de la entrega 1", () => {
    const c = pasoDelCurso(cursoDeclarado(["901", "902", "903"], true));
    expect(estadoDeLaLlegada([c], [])).toMatchObject({ tipo: "hecho", r17: 0, r18: 1 });
    expect(estadoDeLaLlegada([pasoDelCurso(cursoDeclarado(["901", "902", "903"], undefined))], []).tipo).toBe("vacio");
  });

  it("una cuenta COORDINADOR sin nada que decir lee la espera sin frases, y el profesor conserva el vacío", () => {
    expect(estadoDeLaLlegada([], [], { coordinador: true })).toEqual({ tipo: "espera", frases: [] });
    expect(estadoDeLaLlegada([], []).tipo).toBe("vacio");
  });

  it("el R-18 de la carrera sin descargar es un pendiente al final, y no suma a los controles de FR-346", () => {
    const carrera: DocumentoR18 = { ...pasoDelCurso(cursoDeclarado(["901"], false, { asignatura: "999005" })), carrera: true };
    const propio = r17(sinExport("999001/901"));
    const e = estadoDeLaLlegada([carrera, propio], []);
    expect(e.tipo === "pasos" && e.pendientes.map((d) => d.tipo)).toEqual(["R17", "R18"]);
    expect(cursosSinControl([carrera, propio], e)).toEqual([]);
    expect(cursosSinControl([carrera], estadoDeLaLlegada([carrera], []))).toEqual([]);
  });

  it("repartoDeLaCarrera separa los cursos con un R-17 que falta, con su motivo, de los que tienen todos listos", () => {
    const avance = avanceConR17({
      "999001/901": ["SIN_CARGA", R17_SIN_CARGA],
      "999001/902": ["PUBLICADA", R17_LISTO],
      "999002/901": ["PUBLICADA", R17_LISTO],
      "999002/902": ["SIN_PROFESOR", R17_SIN_CARGA],
      "999002/903": ["CON_RECHAZO", R17_SIN_CARGA],
      "999002/904": ["PUBLICADA", R17_SIN_DECLARAR],
      "999003/901": ["PUBLICADA", R17_LISTO],
      "999004/901": ["SIN_PLAN", undefined],
      "999005/901": ["PUBLICADA", R17_LISTO],
    });
    const r = repartoDeLaCarrera(avance, ["999005"]);
    expect(r.faltan).toEqual([
      { curso: "999001", texto: "999001 no puede cerrar su R-18. Falta el R-17 de la sección 901, sin export." },
      {
        curso: "999002",
        texto:
          "999002 no puede cerrar su R-18. Falta el R-17 de la sección 902, sin profesor asignado. Falta el R-17 de la sección 903, con la carga rechazada. Falta el R-17 de la sección 904, sin declarar.",
      },
    ]);
    // Un curso que la cuenta coordina no entra, ni uno solo con secciones sin plan.
    expect(r.listos).toEqual(["999003"]);
  });

  it("marcasDelCamino: el paso 4 descargado es «Hecho», el pendiente es «Ahora» o «Pendiente», y sin la clave no lleva marca", () => {
    expect(marcasDelCamino(4, false, false, true)).toEqual(["Hecho", "Hecho", "Hecho", "Hecho"]);
    expect(marcasDelCamino(4, true, false, false)).toEqual(["Hecho", "Hecho", "Hecho", "Ahora"]);
    expect(marcasDelCamino(4, false, false, false)).toEqual(["Hecho", "Hecho", "Hecho", "Pendiente"]);
    expect(marcasDelCamino(4, false)).toEqual(["Hecho", "Hecho", "Hecho", null]);
  });
});
