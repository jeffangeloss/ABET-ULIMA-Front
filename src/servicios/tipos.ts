// Tipos de las respuestas del contrato (docs/03-api/contrato.md). Ningún tipo trae el valor leído de
// una celda ni un nombre de estudiante, porque la API no los manda.

export type Rol = "PROFESOR" | "COORDINADOR";

/**
 * Spec 008. Tipo del alcance de la cuenta en la ruta 2 (contrato, sección 15.3). SECCIONES es el del PROFESOR, CARRERA el
 * de una coordinación con al menos una fila de carrera y CURSO el de una coordinación con solo filas de asignatura.
 */
export type TipoAlcance = "SECCIONES" | "CARRERA" | "CURSO";

/** Spec 008. Campo aditivo alcance de GET /api/sesion, con códigos de carrera y de asignatura y sin datos de personas. */
export interface Alcance {
  tipo: TipoAlcance;
  carreras: string[];
  asignaturas: string[];
}

export interface Usuario {
  correo: string;
  rol: Rol;
  /** Spec 008. Opcional, porque un Back anterior no lo manda y el Front sigue con los rótulos del rol. */
  alcance?: Alcance;
  /** J-46 de la spec 007. Opcional para conservar la llegada por rol con un Back anterior. */
  dicta_en_periodo_vigente?: boolean;
  /**
   * Spec 025, FR-276. Los cursos cuyo R-18 escribe la cuenta en el periodo vigente (contrato, sección 24.3). Opcional, porque un Back
   * anterior no lo manda, y sin él P13 no arma pasos del R-18 (FR-279).
   */
  coordina_en_periodo_vigente?: string[];
}

/** Spec 008. Cuerpo de GET /api/periodos, la ruta 18 (contrato, sección 15.2). */
export interface Periodos {
  /** El periodo de PERIODO_VIGENTE, AAAA-C. */
  vigente: string;
  /** Periodos con al menos una sección al alcance del usuario, del más reciente al más antiguo. */
  periodos: string[];
}

export type EstadoSeccion = "PUBLICADA" | "SIN_CARGA";

export interface Seccion {
  seccion_id: number;
  asignatura: { codigo: string; nombre: string };
  numero: string;
  periodo: string;
  pi: string[];
  tiene_plan: boolean;
  estado: EstadoSeccion;
  carga_id: number | null;
  filas_leidas: number | null;
  filas_aceptadas: number | null;
  /**
   * Spec 016, US-135. Si la cuenta puede subir un export en esta sección (contrato, sección 19.3). Es opcional para que
   * un Back anterior no rompa P2, que sin el campo decide con el rol, como hasta la spec 015.
   */
  puede_subir?: boolean;
  /**
   * Spec 025, FR-273. El R-17 de la sección con la forma de la ruta 17, solo donde la cuenta sube y null en las demás (contrato,
   * sección 24.2). Opcional, porque un Back anterior no lo manda, y sin él P13 pide la ruta 14 de cada sección publicada (FR-278).
   */
  r17?: R17DeSeccion | null;
  /** Spec 025, FR-274. La regla de `borrador_pendiente` de la ruta 14 sobre la carga PUBLICADA, null donde la cuenta no sube. */
  cambios_sin_declarar?: boolean | null;
}

export type EstadoCarga = "EN_CURSO" | "PUBLICADA" | "RECHAZADA" | "REEMPLAZADA";

export interface Rechazo {
  fila: number | null;
  pi: string | null;
  motivo: string;
  efecto: "RECHAZA_FILA" | "RECHAZA_CARGA";
  mensaje: string;
}

export interface Aviso {
  pi: string | null;
  motivo: string;
  efecto: "AVISO";
  mensaje: string;
}

export interface ColumnaDeclarada {
  pi: string;
  puntaje_maximo_declarado: number;
}

export interface Constancia {
  carga_id: number;
  estado: EstadoCarga;
  seccion: { seccion_id: number; asignatura: string; numero: string; periodo: string };
  nombre_archivo: string;
  /** Nula en un export de texto (.csv o .xls), que no tiene hoja (spec 003, US-34). */
  hoja: string | null;
  sha256: string;
  filas_de_datos: number;
  filas_leidas: number;
  filas_aceptadas: number;
  filas_rechazadas: number;
  mensaje: string | null;
  columnas: ColumnaDeclarada[];
  rechazos: Rechazo[];
  avisos: Aviso[];
  conjunto_reglas: string;
  conjunto_reglas_estado: string;
  parametros_pendientes: string[];
  provisional: boolean;
  programa_version: string;
  subida_por: string;
  iniciada_en: string;
  terminada_en: string;
  /** Corte 2. La carga que esta reemplaza, o null sin reemplazo (BR-CARGA-19). */
  reemplaza_carga_id: number | null;
  /** Corte 2. La carga que reemplaza a esta, o null sin reemplazo (BR-CARGA-20). */
  reemplazada_por: number | null;
}

export interface ResultadoSubida {
  /** Verdadero con el 200, cuando el mismo archivo ya estaba publicado en la sección. */
  yaCargada: boolean;
  constancia: Constancia;
  /** Texto del 200 de un reemplazo con el mismo archivo de la carga publicada, o null. */
  aviso: string | null;
}

/** Conteos de filas de una carga, comunes a la constancia y a la constancia resumida. */
export interface ConteoFilas {
  filas_leidas: number;
  filas_aceptadas: number;
  filas_rechazadas: number;
}

/** Corte 2. Elemento de GET /api/cargas (contrato, sección 7). */
export interface CargaResumida extends ConteoFilas {
  carga_id: number;
  estado: EstadoCarga;
  seccion: { seccion_id: number; asignatura: string; numero: string; periodo: string };
  nombre_archivo: string;
  /** Los primeros 12 caracteres de la huella SHA-256. */
  sha256_corto: string;
  /** Motivo del RECHAZA_CARGA de una carga RECHAZADA. P5 no lo muestra. */
  motivo: string | null;
  reemplaza_carga_id: number | null;
  reemplazada_por: number | null;
  subida_por: string | null;
  iniciada_en: string;
  terminada_en: string;
}

/** Spec 004. SO que mide el plan de alguna sección de GET /api/resultados (contrato, sección 12). */
export interface SoDelPlan {
  numero: number;
  descripcion: string;
}

/** Spec 004. Un PI de una sección con las cifras de abet.v_r17_por_pi, las del bloque II de su R-17. */
export interface Indicador {
  so: number;
  pi: string;
  instrumento: string | null;
  nivel_esperado: number | null;
  /** Estudiantes en los niveles 1, 2, 3 y 4. */
  estudiantes_por_nivel: [number, number, number, number];
  logrados: number | null;
  calificados: number;
  sin_evidencia: number;
  total: number;
  /** Porcentaje de un decimal, o null cuando el PI no tiene calificaciones o no hay nivel esperado. Nunca 0 por un nulo. */
  pct_sobre_calificados: number | null;
  pct_sobre_total: number | null;
  meta_pct: number | null;
  /** Lo decide el Back con la regla del R-17. P6 no compara cifras. */
  en_meta: boolean | null;
  /**
   * Spec 015, J-96. El menor número de alumnos con que la sección llega a la meta, lo que le faltó y por cuánto la pasó,
   * que el Back calcula con su función pura. Opcionales y con null, porque un Back anterior no los manda, y nulos si y solo
   * si en_meta lo es. El Front no los compara ni los redondea (BR-RESULTADOS-20).
   */
  alumnos_para_la_meta?: number | null;
  faltan_para_la_meta?: number | null;
  pasa_la_meta_por?: number | null;
}

/** Spec 004. Una sección de GET /api/resultados, con su carga PUBLICADA o en SIN_CARGA. */
export interface SeccionConLogros {
  seccion_id: number;
  asignatura: { codigo: string; nombre: string };
  numero: string;
  estado: EstadoSeccion;
  carga_id: number | null;
  pi: string[];
  conjunto_reglas: string | null;
  conjunto_reglas_estado: string | null;
  parametros_pendientes: string[] | null;
  provisional: boolean | null;
  indicadores: Indicador[];
}

/** Spec 004. Cuerpo de GET /api/resultados (contrato, sección 12). */
export interface Resultados {
  periodo: string;
  so: SoDelPlan[];
  secciones: SeccionConLogros[];
}

/**
 * Spec 007, J-48. Etapa de una sección en la ruta 17, que decide el Back en cada lectura. P7 la muestra y nunca la calcula.
 */
export type Etapa = "SIN_PLAN" | "SIN_PROFESOR" | "CON_RECHAZO" | "SIN_CARGA" | "PUBLICADA";

/** Spec 012, BR-AVANCE-06. Por qué el R-17 de una sección no está listo (contrato, sección 18.3). */
export type MotivoR17 = "SIN_CARGA_PUBLICADA" | "DECLARACION_PENDIENTE" | "SUPERA_PLANTILLA";

/** Spec 012, US-111. El campo aditivo r17 de cada sección de la ruta 17, con solo estas dos claves. `motivo` es null con `listo` verdadero. */
export interface R17DeSeccion {
  listo: boolean;
  motivo: MotivoR17 | null;
  /** FR-012 de la spec 012. Una respuesta anterior puede omitirlo. */
  provisional?: boolean | null;
  /**
   * Spec 025, entrega 2 (FR-351, contrato 24.7). Verdadero si la carga PUBLICADA tiene al menos una declaración. Sirve para la carga con
   * motivo SUPERA_PLANTILLA. Opcional: sin él, esa carga sigue la regla de AD-434.
   */
  declarada?: boolean;
  /**
   * Spec 025, entrega 2 (FR-304, contrato 24.7). Verdadero si la cuenta de la sesión descargó el R-17 con la declaración vigente de la
   * carga, con o sin SO. Opcional: sin él, el paso 4 sigue la regla de la entrega 1 (AD-492).
   */
  descargado?: boolean;
}

/** Spec 007, US-64. Una sección de GET /api/avance (contrato, secciones 14.2 y 15.5). */
export interface SeccionDeAvance {
  seccion_id: number;
  asignatura: { codigo: string; nombre: string };
  numero: string;
  etapa: Etapa;
  /** La carga PUBLICADA de la sección, o null sin ella. P7 abre con él P4. */
  carga_id: number | null;
  /** US-66 de la spec 007. Existe solo si D-47 (Ambiental) o D-51 (Industrial) dicen que sí, y P7 todavía no lo muestra. */
  profesores?: string[];
  /**
   * Spec 012, US-111. Si el R-17 de la sección está listo y, si no, por qué (contrato, sección 18.3). La API siempre lo
   * envía desde la spec 012. Es opcional para que un Back anterior no rompa P7, que sin él no ofrece el .zip.
   */
  r17?: R17DeSeccion;
  /**
   * Spec 024, US-317. Los SO que mide la asignatura de la sección en el periodo, en orden ascendente, o [] sin plan (contrato, sección
   * 23.6). Es opcional, porque un Back anterior no lo trae, y sin él P7 ofrece el botón de hoy (AD-403).
   */
  so?: number[];
  /**
   * Spec 027, FR-342. Los trabajos de los alumnos de la sección (contrato, sección 25.4): sus cuentas y su estado, sin códigos, o null
   * sin carga publicada. Es opcional, porque un Back anterior no lo manda, y sin él o con null P7 no dibuja la línea.
   */
  trabajos?: TrabajosDeAvance | null;
}

/** Spec 027, AD-465. Los cuatro estados de los trabajos de una sección en la ruta 17. */
export type EstadoDeTrabajos = "COMPLETO" | "INCOMPLETO" | "SIN_REVISAR" | "REVISAR_DE_NUEVO";

/** Spec 027, AD-465. El campo `trabajos` de cada sección de la ruta 17. `ligados` es null sin revisión vigente. */
export interface TrabajosDeAvance {
  estado: EstadoDeTrabajos;
  evaluados: number;
  ligados: number | null;
}

/** Spec 007, US-64. Cuerpo de GET /api/avance, la ruta 17, con el alcance de secciones_visibles() (spec 008, US-79). */
export interface Avance {
  periodo: string;
  conteo: { secciones: number } & Record<Etapa, number>;
  secciones: SeccionDeAvance[];
}

/** Spec 005, J-29. Color del semáforo de un PI, que decide el Back con en_meta y CORTE_ROJO. P4 lo muestra y nunca lo calcula. */
export type Semaforo = "VERDE" | "AMBAR" | "ROJO" | "SIN_DATO";

/** Spec 005, D-39. Tipo del registro de un PI, que fija el semáforo. Un PI SIN_DATO no lleva registro (D-40). */
export type TipoRegistro = "OPORTUNIDAD_MEJORA" | "BUENA_PRACTICA";

/** Spec 005, US-45. Un PI de la ruta 13, con las claves de la ruta 12 más el semáforo, el hallazgo y el tipo. */
export interface IndicadorDeCarga extends Indicador {
  descripcion_pi?: string | null;
  semaforo: Semaforo;
  /** Frase del Back, como «5.2: 54,5 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.». P4 la copia sin cambios. */
  hallazgo: string;
  tipo_registro: TipoRegistro | null;
}

/** Spec 005. Cuerpo de GET /api/cargas/{carga_id}/indicadores, la ruta 13 (contrato, sección 13.2). */
export interface IndicadoresCarga {
  carga_id: number;
  estado: EstadoCarga;
  provisional: boolean;
  conjunto_reglas: string;
  conjunto_reglas_estado: string;
  parametros_pendientes: string[];
  meta_pct: number | null;
  /** Nulo mientras CORTE_ROJO siga PENDIENTE, y entonces no hay banda ámbar (D-35). */
  corte_rojo_pct: number | null;
  /**
   * Spec 015, J-95. Alumnos cuya fila se rechazó por la nota (NIVEL_FUERA_DE_ESCALA, NIVEL_NO_NUMERICO o, desde la spec 023, NIVEL_VACIO) y filas rechazadas
   * por el código (CODIGO_VACIO, CODIGO_INVALIDO o CODIGO_DUPLICADO), una vez por carga. Opcionales, porque un Back anterior
   * no los manda.
   */
  alumnos_rechazados_por_nota?: number | null;
  filas_rechazadas_por_codigo?: number | null;
  indicadores: IndicadorDeCarga[];
}

/** Spec 017. Los cuatro códigos del catálogo de la ruta 14, que el Front lee y nunca escribe (contrato, sección 20.2). */
export type CodigoCategoria = "CONTENIDO" | "METODOLOGIA" | "ALUMNOS" | "ARTICULACION_CURRICULAR";

/** Spec 017. Una categoría del catálogo con su nombre escrito y su ayuda, en el orden fijo de la ruta 14. */
export interface Categoria {
  codigo: CodigoCategoria;
  nombre: string;
  ayuda: string;
}

/**
 * Spec 017. Las categorías de la causa y de la acción de un PI, en el orden del catálogo y sin repetir. Son opcionales
 * porque un Back anterior a la 017 no las manda y rechaza con 422 un PUT que las trae (contrato, sección 20.4). Con el
 * catálogo presente, una lista vacía significa «sin clasificar».
 */
export interface Clasificacion {
  categorias_causa?: CodigoCategoria[];
  categorias_accion?: CodigoCategoria[];
}

/** Spec 005. La causa y la acción de un PI en el borrador, nulas mientras el profesor no las escribe. */
export interface RegistroBorrador extends Clasificacion {
  pi: string;
  tipo: TipoRegistro;
  causa: string | null;
  accion: string | null;
}

/** Spec 005. Borrador de la ruta 14 y del 409 de la ruta 15, con una sola versión por carga (contrato, sección 13.3). */
export interface Borrador {
  version: number;
  actualizado_en: string | null;
  indicadores: RegistroBorrador[];
}

/** Spec 005, D-42. Un registro declarado, con el estado PROPUESTA que deriva la ruta 14 sin guardarlo. */
export interface RegistroDeclarado extends Clasificacion {
  pi: string;
  tipo: TipoRegistro;
  causa: string;
  accion: string;
  estado: "PROPUESTA";
}

/** Spec 005. La declaración vigente de la ruta 14 y el cuerpo del 201 de la ruta 16. */
export interface Declaracion {
  declarada_en: string;
  indicadores: RegistroDeclarado[];
}

/** Spec 005. Cuerpo de GET /api/cargas/{carga_id}/mejora, la ruta 14 (contrato, sección 13.3). */
export interface Mejora {
  declaracion: Declaracion | null;
  /** Nulo para el coordinador, que nunca recibe el texto del borrador. */
  borrador: Borrador | null;
  borrador_pendiente: boolean;
  /** US-54. La carga que esta reemplaza, si el borrador viene de ella, o null. */
  heredado_de: number | null;
  puede_editar: boolean;
  /** Spec 017. El catálogo de la ruta 14. Si falta, el Back es anterior a la 017 y P4 no muestra casillas (contrato, 20.3). */
  categorias?: Categoria[];
  /** Los caracteres por campo que siempre caben en el R-17 con los PI de la carga (561 con 6 PI, 748 con 5, 800 con 4 o menos). */
  tope_por_campo?: number;
}

/** Spec 005. Cuerpo del PUT de la ruta 15, que reemplaza el borrador entero (contrato, sección 13.4). */
export interface CuerpoBorrador {
  version: number;
  indicadores: RegistroBorrador[];
}

/** Spec 005. Respuesta 200 de la ruta 15. */
export interface BorradorGuardado {
  version: number;
  actualizado_en: string | null;
}

// --- Spec 027, P14 «Trabajos de los alumnos» (contrato, sección 25) ----------------------------------------------------------------

/** Spec 027, AD-457. Quién entrega cada pieza de la plantilla: un archivo por alumno, uno por grupo o sin regla. */
export type ModoDePieza = "ALUMNO" | "GRUPO" | "LIBRE";

/** Spec 027, AD-457. Una pieza que pide el curso. `pieza` va en ASCII y da el nombre del archivo, y `rotulo` es el texto de la pantalla. */
export interface PiezaDePlantilla {
  orden: number;
  pieza: string;
  rotulo: string;
  /** Extensiones en minúsculas y sin punto. */
  tipos: string[];
  obligatoria: boolean;
  modo: ModoDePieza;
  /** Nulo deja el tope general de 100 MB del Front (J-212). */
  tope_bytes: number | null;
}

/** Spec 027, AD-459. Un evaluado de la ruta 32 con un nivel por PI, en el orden de `pi`, y null donde no tiene medición CALIFICADO. */
export interface EvaluadoDeTrabajos {
  codigo: string;
  niveles: (number | null)[];
}

/** Spec 027, AD-459. La cuenta de una pieza: cuántos evaluados cubre un archivo de esa pieza. */
export interface CuentaDePieza {
  orden: number;
  cuenta: number;
}

/** Spec 027, AD-469. Un PI de la ruta 32 con los datos del R-17 de la carga (null si el plan no los tiene) y los descriptores de la rúbrica general. */
export interface PiDeTrabajos {
  so: number;
  pi: string;
  descripcion: string | null;
  instrumento: string | null;
  descripcion_instrumento: string | null;
  /** El estadío de la asignatura para el SO del PI, o null si no tiene o tiene más de uno (contrato, sección 25.2). */
  estadio: "INICIAL" | "REFUERZO" | "LOGRADO" | null;
  descriptores: { nivel: number; descriptor: string }[];
}

/** Spec 027. La revisión que guardó «Guardar el avance», solo con cuentas (rutas 32 y 33). */
export interface RevisionDeTrabajos {
  revision_id: number;
  carga_id: number;
  plantilla_id: number;
  evaluados: number;
  ligados: number;
  trabajos: number;
  completa: boolean;
  guardada_en: string;
  piezas: CuentaDePieza[];
}

/** Spec 027, AD-459. Cuerpo de GET /api/secciones/{seccion_id}/trabajos, la ruta 32. */
export interface TrabajosDeSeccion {
  seccion_id: number;
  periodo: string;
  asignatura: { codigo: string; nombre: string };
  numero: string;
  carga_id: number;
  pi: PiDeTrabajos[];
  evaluados: EvaluadoDeTrabajos[];
  plantilla: { plantilla_id: number; version: number; piezas: PiezaDePlantilla[] };
  revision: RevisionDeTrabajos | null;
}

/** Spec 027, AD-459. Cuerpo de POST /api/secciones/{seccion_id}/trabajos/revision, la ruta 33: solo enteros, ningún código ni nombre. */
export interface CuerpoDeRevision {
  carga_id: number;
  plantilla_id: number;
  ligados: number;
  trabajos: number;
  piezas: CuentaDePieza[];
}
