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
  semaforo: Semaforo;
  /** Frase del Back, como «5.2: 54,5 % en Satisfactorio o más, meta 80,0 %». P4 la copia sin cambios. */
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
   * Spec 015, J-95. Alumnos cuya fila se rechazó por la nota (NIVEL_FUERA_DE_ESCALA o NIVEL_NO_NUMERICO) y filas rechazadas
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

/**
 * Spec 009, US-91. El curso o una sección en la ruta 20 (contrato, sección 16.2). Las cifras llegan redondeadas desde
 * PostgreSQL y P8 las escribe tal cual. Un curso sin cargas publicadas trae calificados 0 y el resto en null.
 */
export interface CifrasDelCurso {
  estudiantes_por_nivel: number[];
  logrados: number;
  calificados: number;
  sin_evidencia: number;
  total: number;
  pct_sobre_calificados: number | null;
  promedio_nivel: number | null;
  en_meta: boolean | null;
}

/** Spec 009, US-91. Una sección del curso. Sin carga publicada, las cifras llegan en null. */
export interface SeccionDelResumen {
  seccion_id: number;
  numero: string;
  estado: EstadoSeccion;
  carga_id: number | null;
  logrados: number | null;
  calificados: number | null;
  sin_evidencia: number | null;
  pct_sobre_calificados: number | null;
  promedio_nivel: number | null;
  en_meta: boolean | null;
}

/** Spec 009, FR-006. El conteo de secciones cuenta la meta solo sobre las publicadas. */
export interface ConteoDeSecciones {
  total: number;
  publicadas: number;
  en_meta: number;
  debajo_de_la_meta: number;
  sin_dato: number;
}

/** Spec 009, FR-003. Un PI del plan con las cifras del curso y de cada sección, en orden de número. */
export interface IndicadorDelResumen {
  so: number;
  pi: string;
  nivel_esperado: number | null;
  meta_pct: number | null;
  provisional: boolean;
  curso: CifrasDelCurso;
  conteo_secciones: ConteoDeSecciones;
  secciones: SeccionDelResumen[];
}

/** Spec 009, US-91. Cuerpo de GET /api/resumen-curso, la ruta 20. Fuera del alcance, indicadores llega vacío. */
export interface ResumenCurso {
  periodo: string;
  /** nombre llega en null cuando el curso no tiene secciones al alcance de la cuenta. */
  asignatura: { codigo: string; nombre: string | null };
  indicadores: IndicadorDelResumen[];
}

/** Spec 009, US-93. Cuerpo de GET /api/resumen-curso/cursos, la ruta 21. */
export interface CursosDelResumen {
  periodo: string;
  cursos: { codigo: string; nombre: string }[];
}

/**
 * Spec 011, US-100. El curso de un periodo en la ruta 23 (contrato, sección 17.3). Suma `desaprobados`, que la API resta
 * (calificados menos logrados) y el Front escribe sin volver a restar. Con un periodo sin cargas publicadas, `logrados` y
 * `desaprobados` pueden llegar nulos y el resto, en cero o en null.
 */
export interface CifrasDeLaEvolucion extends Omit<CifrasDelCurso, "logrados"> {
  logrados: number | null;
  desaprobados: number | null;
}

/** Spec 011, US-100. Una sección de un periodo de la ruta 23, con todos sus profesores en orden alfabético (FR-010). */
export interface SeccionDeLaEvolucion extends SeccionDelResumen {
  profesores: string[];
}

/** Spec 011, US-100. Un periodo de un PI, en porcentaje descendente con nulos al final y el año y el ciclo como desempate. */
export interface PeriodoDeLaEvolucion {
  /** AAAA-C. */
  periodo: string;
  nivel_esperado: number | null;
  meta_pct: number | null;
  provisional: boolean;
  curso: CifrasDeLaEvolucion;
  conteo_secciones: ConteoDeSecciones;
  secciones: SeccionDeLaEvolucion[];
}

/** Spec 011, US-100. Un PI con sus periodos, en el orden de la respuesta. */
export interface IndicadorDeLaEvolucion {
  so: number;
  pi: string;
  periodos: PeriodoDeLaEvolucion[];
}

/**
 * Spec 011, US-100. Cuerpo de GET /api/resumen-curso/evolucion, la ruta 23. `profesores` reúne las opciones del filtro antes de
 * filtrar, en orden alfabético. Un curso fuera del alcance trae `indicadores` y `profesores` vacíos y el nombre en null.
 */
export interface EvolucionCurso {
  asignatura: { codigo: string; nombre: string | null };
  profesores: string[];
  indicadores: IndicadorDeLaEvolucion[];
}

/** Spec 011, US-102. Un PI de una celda de la ruta 24, con sus mediciones logradas y calificadas (contrato, sección 17.4). */
export interface PiDelEstadio {
  pi: string;
  /** Null cuando el PI tiene calificados pero el estadío no tiene un solo nivel esperado (abet_carga/resultados.py). */
  logrados: number | null;
  calificados: number;
  /** Null cuando el PI no tiene mediciones calificadas. */
  pct_sobre_calificados: number | null;
}

/** Spec 011, US-102. Una sección de una celda, sin `seccion_id`: la ruta 24 la identifica por su asignatura y su número. */
export interface SeccionDeLaCelda {
  numero: string;
  estado: EstadoSeccion;
  /** Todos los profesores de la sección, en orden alfabético y vacía si no tiene ninguno. */
  profesores: string[];
  /** Los cinco valores de logro llegan en null con `SIN_CARGA`. */
  logrados: number | null;
  calificados: number | null;
  promedio_nivel: number | null;
  pct_sobre_calificados: number | null;
  en_meta: boolean | null;
}

/** Spec 011, US-102. Una asignatura de una celda con sus secciones, por porcentaje descendente. */
export interface AsignaturaDeLaCelda {
  codigo: string;
  nombre: string;
  secciones: SeccionDeLaCelda[];
}

/**
 * Spec 011, US-102 y US-104. Las cifras de una competencia en un estadío, con la unidad «medición» (un estudiante en un PI).
 * Las comparten las rutas 24 y 25. Sin mediciones, `calificados` es 0 y el porcentaje, el promedio y `en_meta` llegan en null.
 */
export interface CifrasDelEstadio {
  /** INICIAL, REFUERZO o LOGRADO, tal como llega. */
  estadio: string;
  nivel_esperado: number | null;
  meta_pct: number | null;
  provisional: boolean;
  mediciones_por_nivel: number[];
  logrados: number | null;
  desaprobados: number | null;
  calificados: number;
  sin_evidencia: number;
  pct_sobre_calificados: number | null;
  promedio_nivel: number | null;
  en_meta: boolean | null;
  conteo_secciones: ConteoDeSecciones;
  pis: PiDelEstadio[];
}

/** Spec 011, US-102. Una celda de la matriz de la ruta 24: las cifras del estadío y las asignaturas que las aportan. */
export interface EstadioDeLaCompetencia extends CifrasDelEstadio {
  asignaturas: AsignaturaDeLaCelda[];
}

/** Spec 011, US-102. Una competencia G1 a G8 o E1 a E3. Sin SO trae `so` y `estadios` vacíos, y con varios SO, `so` nulo con estadíos. */
export interface CompetenciaDeLaMatriz {
  codigo: string;
  nombre: string | null;
  so: number | null;
  /** Los PI del plan que aportan a sus celdas, por código. */
  pis: string[];
  estadios: EstadioDeLaCompetencia[];
}

/**
 * Spec 011, US-102. Cuerpo de GET /api/resumen-carrera/competencias, la ruta 24. Una cuenta con alcance CURSO, una carrera fuera
 * del alcance o sin mapeo trae `competencias` y `profesores` vacíos, y la carrera fuera del alcance trae `codigo` y `nombre` nulos.
 */
export interface CompetenciasDeLaCarrera {
  periodo: string;
  carrera: { codigo: string | null; nombre: string | null };
  /** Las opciones del filtro «Profesor» antes de filtrar, en orden alfabético. */
  profesores: string[];
  competencias: CompetenciaDeLaMatriz[];
}

/** Spec 011, US-104. Un periodo de la ruta 25 con los tres estadíos de la competencia, sin las asignaturas de la ruta 24. */
export interface PeriodoDeLaCompetencia {
  /** AAAA-C. */
  periodo: string;
  estadios: CifrasDelEstadio[];
}

/**
 * Spec 011, US-104. Cuerpo de GET /api/resumen-carrera/competencias/evolucion, la ruta 25 (contrato, secciones 17.5 y 17.6). Los
 * periodos van en orden cronológico ascendente. `profesores` reúne los nombres visibles de la competencia en todos sus periodos
 * antes del filtro. Sin periodos visibles, `carrera.nombre` y la competencia, salvo su código, llegan en null.
 */
export interface EvolucionDeCompetencia {
  carrera: { codigo: string | null; nombre: string | null };
  profesores: string[];
  competencia: { codigo: string; nombre: string | null; so: number | null };
  periodos: PeriodoDeLaCompetencia[];
}
