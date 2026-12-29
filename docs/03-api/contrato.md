# Contrato de la API

> **Cambio del 2026-12-24 (spec 028 del Back, entrega 2, ABET-18, T982, propuesta hasta su código).** La sección 27 fija las rutas 39 a 42 de «Mensajes» entre la coordinación de un curso y cada uno de sus docentes. La 39 lista las conversaciones de la cuenta, la 40 lee los mensajes de una, la 41 envía un mensaje de solo texto con una `clave_envio` UUID y la 42 anota hasta qué mensaje leyó la cuenta. La ruta 34 suma el campo aditivo `conversaciones_sin_leer`, que entra en `sin_leer` (sección 27.2). Los campos que la spec no fijaba (`clave_envio`, `secciones`, `profesor`, `docente`, `ultimo_en`, el orden de la ruta 39 y la respuesta de la ruta 41) siguen la decisión del Gerente ABET del 2026-12-24. El Front tolera un Back sin estas rutas y una ruta 34 sin el campo nuevo (sección 27.7). Ninguna otra ruta, clave ni código de estado cambia. Las rutas 1 a 38 quedan como están.

> **Cambio del 2026-12-24 (spec 028 del Back, entrega 1, propuesta hasta su código).** La sección 26 fija las rutas 34 a 38 de «Avisos y recordatorios». La 34 entrega a toda cuenta sus recordatorios y las fechas límite de los cursos que dicta, la 35 anota la lectura de un recordatorio, la 36 y la 37 dejan a la coordinación del curso ver y enviar recordatorios por sección, y la 38 deja a la coordinación de la carrera fijar la fecha límite del registro, una por carrera y periodo (D-132, cerrada por Jefferson el 2026-12-24). Las cinco rutas responden `Cache-Control: no-store` y traen listas cerradas de claves, sin correos, códigos de estudiante ni nombres. La clave `conversaciones_sin_leer` de la ruta 34 y las rutas 39 a 42 son de la entrega 2 y entran con T982.

> **Cambio del 2026-12-19 (entrega 2 de la spec 025 del Back, propuesta hasta su código).** Las rutas 7 y 22 anotan cada descarga entregada en la tabla `abet.descarga` de V1_24, en la misma transacción en que arman el archivo, que pasa a `REPEATABLE READ` de lectura y escritura (sección 24.6). El campo `r17` de las rutas 4 y 17 suma `declarada` y `descargado`, y la ruta 29 suma `descargado` (sección 24.7). Con esas claves, P13 trata la descarga que falta como un paso propio y es la llegada de toda cuenta COORDINADOR (sección 24.8). Ninguna ruta nace, ningún código de error cambia y la ruta 19 (.zip) sigue sin escribir. Sin las claves nuevas, como frente a un Back anterior a la 0.23.0, el Front sigue la regla de la entrega 1 (AD-492).

> **Cambio del 2026-12-18 (spec 027 del Back, propuesta hasta su código).** Nacen la ruta 32 `GET /api/secciones/{seccion_id}/trabajos`, que entrega al profesor los evaluados de su sección con su nivel por PI y la plantilla del curso, y la ruta 33 `POST /api/secciones/{seccion_id}/trabajos/revision`, que guarda el avance de los trabajos como cuentas. La ruta 17 suma el campo aditivo `trabajos` por sección. La ruta 32 es la única que trae códigos de estudiante, con la excepción de la sección 25.5 a las reglas de las secciones 3.1 y 13.1. Todo está en la sección 25, y ninguna otra ruta, clave ni código de estado cambia.

> **Cambio del 2026-12-11 (enmienda de J-173 de la spec 022 del Back, pedido de Jefferson del mismo día, propuesta).** J-173 decía que el análisis del curso no se clasifica, y Jefferson pide el 2026-12-11 que la coordinación comente el análisis del curso «con la misma especificación que lo hizo el profesor». La sección 22 suma entonces las categorías de la causa y de la acción de cada indicador del análisis del curso, con el catálogo, las reglas y los mensajes de la sección 20. La ruta 30 admite las claves opcionales `categorias_causa` y `categorias_accion` por indicador, con los dos 422 de la ruta 15, la ruta 31 suma el 422 de la clasificación de la ruta 16 y copia las dos listas, la ruta 29 las devuelve en `borrador.indicadores[]` y `declaracion.indicadores[]`, y el libro de la ruta 22 suma las filas «Curso» a «Resumen por categorías» (secciones 22.2 a 22.5). Las claves son aditivas, y ninguna otra ruta, camino ni código de estado cambia.

> **Cambio del 2026-12-11 (spec 022 del Back, revisión del PR #129 del Back).** La ruta 31 suma un 422 cuando el renglón de un PI en los cuadros A y B del R-18 pasa de 409 puntos, como el 422 NO_CABE de la ruta 16, y las rutas 30 y 31 repiten dentro de la transacción que escribe el 403 «El curso no está a su cargo.» (secciones 22.3 y 22.4). Ninguna ruta, clave ni camino cambia, y P12 muestra el `detail` tal como llega.

> **Cambio del 2026-12-10 (spec 021 del Back, aprobada con el merge del PR #119).** La sección 13.2 suma a cada indicador de la ruta 13 la clave `descripcion_pi`, el texto de `abet.pi.descripcion` del catálogo de la carrera de la carga, para que P4 diga qué mide cada PI (BR-MEJORA-26). La ruta 12 no la suma, y ninguna ruta, camino ni código de error cambia.

> **Cambio del 2026-12-10 (spec 022 del Back, R-18 oficial y análisis del curso, aprobada con el merge del PR #123 del Back).** La sección 22 fija las rutas 29, 30 y 31, `GET /api/r18`, `PUT /api/r18/borrador` y `POST /api/r18/declaracion`, con las que la coordinación de un curso lee su estado, escribe el análisis del curso y lo declara en P12, y los cambios de la ruta 22, que pasa a entregar el R-18 oficial. La sección 19 recibe una nota que retira el R-18 propuesto. La tabla de la sección 2 suma las tres rutas, y la comprobación de la sección 10 suma `/api/r18`, `/api/r18/borrador` y `/api/r18/declaracion` y la carpeta de escenarios de la spec 022. Ninguna otra ruta cambia.

> **Cambio del 2026-12-10 (spec 020 del Back, textos sin señales de redacción generada, propuesta).** Seis textos que la API devuelve cambian y ninguna ruta, clave, código de estado ni cifra cambia. El 410 de la activación pasa de «Si no, responda al correo que lo trajo para pedir uno nuevo.» a «Si no, responda al correo con el enlace para pedir uno nuevo.». El 409 de la declaración pasa de «El conjunto de reglas no define la meta o el nivel esperado. La declaración espera a la Coordinación.» a «Las reglas de la carrera aún no definen la meta o el nivel esperado. La declaración queda pendiente hasta que la coordinación los defina.». El 409 del R-18 propuesto pasa de «El curso tiene cargas de más de una carrera en el periodo, y el R-18 propuesto no las mezcla.» a «El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18 propuesto.». El hallazgo de la ruta 13 pasa de «5.1: 81,8 % en Satisfactorio o más, meta 80,0 %» a «5.1: 81,8 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.». El aviso de puntaje pasa de «sus notas están entre 1 y 4» a «sus niveles están entre 1 y 4». La franja del R-17 pasa a «R-17 PROVISIONAL. Las reglas de la carrera aún no están aprobadas.» y pierde el código del conjunto y «No usar como evidencia oficial.». Los motivos de la hoja Constancia del R-18 pasan de `SIN_CARGA_PUBLICADA` y `DECLARACION_PENDIENTE` a «Sin carga publicada.» y «Declaración pendiente.», y las claves de la ruta 17 no cambian.

> **Nota del 2026-12-10 (spec 019 del Back, aprobada por Jefferson en el chat el mismo día).** Las rutas 1 a 28 no cambian, ni sus parámetros, sus cuerpos, sus códigos de error ni sus mensajes. Cambia solo el orden en que el Front las pide. Al arrancar con la cookie compañera, el Front pide la ruta 4 y la 8, la 12 o la 17, según el fragmento de la dirección, junto con la ruta 2 y la 18 y sin periodo. Al ingresar o activar, pide las rutas de la pantalla de llegada del rol junto con la ruta 18. Tras la llegada puede pedir en segundo plano las rutas 4, 8 y 12 de su menú, nunca la 28. El Front recuerda esas respuestas GET en la memoria de JavaScript de la pestaña (`docs/01-arquitectura/frontend.md`, sección 19), que no es una caché HTTP, no pasa al almacenamiento del navegador y se vacía con cada escritura, cada 401, la salida, el ingreso y la activación. `Cache-Control: no-store` sigue en toda respuesta de `/api` (sección 3.1).

> **Cambio del 2026-12-09 (spec 018 del Back, propuesta pendiente de la aprobación de Jefferson).** La sección 21 fija las rutas 26 y 27, `POST /api/activacion/consulta` y `POST /api/activacion`, con las que una persona autorizada activa su cuenta y escribe su propia contraseña desde un enlace personal de un solo uso, antes de su código en la rama de la spec 018 del Back y del Front. La tabla de la sección 2 suma las dos rutas, la sección 10 anota sus caminos y la lista cerrada de rutas públicas de BR-ACCESO-10 pasa de cuatro a seis rutas. Ninguna otra ruta, cuerpo ni código de error cambia. Los textos marcados «(propuesta)» siguen como propuestas.

> **Cambio del 2026-12-10 (enmienda de la spec 011, P8, propuesta, pedido de Jefferson del mismo día).** La sección 17.2 suma a cada competencia de una fila de la ruta 28 las claves opcionales `nombre` y `so`, y a cada fila la clave opcional `so_descripcion`, para que P8 escriba la leyenda de competencias y Student Outcomes debajo del lienzo. Las claves son aditivas y opcionales, así que un Back anterior sigue sirviendo: sin `nombre` ni `so` P8 no escribe la leyenda. Ninguna ruta, camino ni código de error cambia. Los textos marcados «(propuesta)» siguen como propuestas.

> **Cambio del 2026-12-08 (tope por campo del R-17, Back y Front de `fix/cabida-r17`).** La sección 13.3 suma a la ruta 14 el entero `tope_por_campo`, los caracteres por campo que siempre caben en el R-17 con los PI de la carga (561 con 6 PI con calificaciones, 748 con 5 y 800 con 4 o menos, y un escalón menos cuando un PI sin calificaciones ocupa su línea), y la sección 13.5 cambia el mensaje del 422 NO_CABE para que diga cuántos indicadores hay y cuántos caracteres admite cada campo. P4 cuenta contra ese tope y, si falta el campo, contra 800. Ninguna otra ruta, camino ni código de error cambia. Los textos marcados «(propuesta)» siguen como propuestas.
> **Cambio del 2026-12-08 (T013 de la spec 017 del Back, propuesta pendiente de la aprobación de Jefferson, T003).** La sección 20 suma a las rutas 14, 15 y 16 la clasificación de la causa y de la acción de cada indicador en cuatro categorías (Contenido, Metodología, Alumnos y Articulación curricular), con claves aditivas y con las decisiones D-77 a D-82, J-115 a J-120 y AD-194 a AD-203 de esa spec en su valor provisional, antes de su código en la rama `feat/017-clasificacion-y-sintesis` del Back y del Front. No nace ninguna ruta, y las secciones 13.3, 13.4 y 13.5 llevan su cambio fechado. La ruta 22 conserva su forma, pero su libro pasa a seis hojas (sección 20.6). La comprobación de la sección 10 suma los escenarios de la spec 017. Los textos marcados «(propuesta)» siguen como propuestas.

> **Cambio del 2026-12-09 (enmienda de la spec 011 del Back).** La sección 17 fija la ruta 28, `GET /api/tablero`, que entrega a la coordinación las filas del tablero para P8, P9 y P10, y reemplaza a las rutas 23 a 25 que fijó el cambio del 2026-12-07, retiradas antes de publicarse (AD-245). La tabla de la sección 2 marca esas tres rutas como retiradas y suma la ruta 28, y la comprobación de OpenAPI de la sección 10 suma el camino `/api/tablero`. Las rutas 20 y 21 siguen publicadas sin cambios. Los textos marcados «(propuesta)» siguen como propuestas.

> **Cambio del 2026-12-07 (T014 de la spec 016 del Back, propuesta pendiente de la aprobación de Jefferson, T003).** La sección 19 fija la ruta 22, `GET /api/resumen-curso/r18.xlsx`, que entrega a la coordinación el R-18 propuesto de un curso, y el campo aditivo `puede_subir` de la ruta 4, antes de su código en la rama `feat/016-r18-y-doble-rol` del Back y del Front. La tabla de la sección 2 suma la ruta 22 y la comprobación de la sección 10 suma los escenarios de la spec 016. Ninguna otra ruta cambia de forma, de código ni de mensajes, y la ruta 5 conserva su forma y sus mensajes, pero acepta desde la spec 016 a la coordinación que dicta la sección (sección 6, ruta 5). Los textos marcados «(propuesta)» siguen como propuestas.

> **Cambio del 2026-12-07.** La sección 4 suma la cookie compañera `abet_hay_sesion`, que fija la ruta 1 y borran la ruta 3 y el 401 de la ruta 2, para que el Front sepa al abrir la página si hay sesión sin pedir nada (ADR-004, enmienda del 2026-12-07). Ninguna ruta, cuerpo ni código de error cambia. **Cambio del 2026-12-06 (spec 015 del Back, aprobada por Jefferson el 2026-12-05, «Apruebo la spec 015»).** Las secciones 12.2 y 13.2 suman tres claves enteras por indicador, `alumnos_para_la_meta`, `faltan_para_la_meta` y `pasa_la_meta_por`, y la 13.2 suma dos conteos a la cabecera de la ruta 13, `alumnos_rechazados_por_nota` y `filas_rechazadas_por_codigo`, escritas antes de su código en la rama `feat/015-alumnos-para-la-meta` del Back y del Front. Ninguna ruta, camino ni código de error cambia. **Estado 2026-11-24.** La sección 13 fija la forma definitiva de las rutas 13 a 16 de la spec 005 del Back (T011), con el hallazgo y el tipo de registro de cada indicador, el arreglo `indicadores` y el estado PROPUESTA derivado, escrita antes de su código en la rama `feat/005-oportunidades-de-mejora`, y la tabla de la sección 2 y la comprobación de la sección 10 las suman. Los textos marcados «(propuesta)» siguen como propuestas. **Estado 2026-11-23.** La sección 15 fija la forma definitiva de las rutas de la spec 008 del Back (T011), con la ruta 18 de periodos, el campo `alcance` de la ruta 2, el parámetro `periodo` de la ruta 8 y la ruta 17 con el alcance de la coordinación del curso, escrita antes de su código en la rama `feat/008-ciclo-quimica-industrial` después de la aprobación de Jefferson del 2026-11-23. **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** La sección 13 cambia las rutas 13 a 16 de la spec 005 del Back. El profesor registra una causa y una acción por indicador de desempeño, rotuladas como oportunidad de mejora o buena práctica según el semáforo, en lugar de un texto por carga. **Estado 2026-11-18.** La sección 12 fija la forma definitiva de la ruta 12 de la spec 004 del Back (T011), los logros por resultado del estudiante (student outcome, SO) de las secciones al alcance del usuario, escrita antes de su código en la rama `feat/004-reportes-docente` después de la aprobación de Jefferson del 2026-11-18. **Estado 2026-11-17.** El Back implementa las rutas del corte 1 y `specs/001-mvp-carga-r17/audit.md` del Back cruza cada escenario con su prueba. La sección 7 fija la forma definitiva de las rutas del corte 2 (T080), con el reemplazo de la carga publicada, la lista de cargas y la confirmación de la sección, escrita antes de su código en la rama `feat/001-corte-2`. El código de acceso por correo (ruta 10) sigue en espera de T018, el dominio y la cuenta de Resend de Jefferson. Este contrato se escribió antes del código, como exige [`docs/specs/api-contracts.md`](../specs/api-contracts.md), y cada ruta cita las reglas `BR-` numeradas de las specs vivas del Back. Si el código y este documento discrepan, el documento dice cuál de los dos está mal.

> **Cambio del 2026-12-06 (spec 015 del Back, aprobada por Jefferson el 2026-12-05, «Apruebo la spec 015»).** Las secciones 12.2 y 13.2 suman tres claves enteras por indicador, `alumnos_para_la_meta`, `faltan_para_la_meta` y `pasa_la_meta_por`, y la 13.2 suma dos conteos a la cabecera de la ruta 13, `alumnos_rechazados_por_nota` y `filas_rechazadas_por_codigo`, escritas antes de su código en la rama `feat/015-alumnos-para-la-meta` del Back y del Front. Ninguna ruta, camino ni código de error cambia. **Estado 2026-11-24.** La sección 13 fija la forma definitiva de las rutas 13 a 16 de la spec 005 del Back (T011), con el hallazgo y el tipo de registro de cada indicador, el arreglo `indicadores` y el estado PROPUESTA derivado, escrita antes de su código en la rama `feat/005-oportunidades-de-mejora`, y la tabla de la sección 2 y la comprobación de la sección 10 las suman. Los textos marcados «(propuesta)» siguen como propuestas. **Estado 2026-11-23.** La sección 15 fija la forma definitiva de las rutas de la spec 008 del Back (T011), con la ruta 18 de periodos, el campo `alcance` de la ruta 2, el parámetro `periodo` de la ruta 8 y la ruta 17 con el alcance de la coordinación del curso, escrita antes de su código en la rama `feat/008-ciclo-quimica-industrial` después de la aprobación de Jefferson del 2026-11-23. **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** La sección 13 cambia las rutas 13 a 16 de la spec 005 del Back. El profesor registra una causa y una acción por indicador de desempeño, rotuladas como oportunidad de mejora o buena práctica según el semáforo, en lugar de un texto por carga. **Estado 2026-11-18.** La sección 12 fija la forma definitiva de la ruta 12 de la spec 004 del Back (T011), los logros por resultado del estudiante (student outcome, SO) de las secciones al alcance del usuario, escrita antes de su código en la rama `feat/004-reportes-docente` después de la aprobación de Jefferson del 2026-11-18. **Estado 2026-11-17.** El Back implementa las rutas del corte 1 y `specs/001-mvp-carga-r17/audit.md` del Back cruza cada escenario con su prueba. La sección 7 fija la forma definitiva de las rutas del corte 2 (T080), con el reemplazo de la carga publicada, la lista de cargas y la confirmación de la sección, escrita antes de su código en la rama `feat/001-corte-2`. El código de acceso por correo (ruta 10) sigue en espera de T018, el dominio y la cuenta de Resend de Jefferson. Este contrato se escribió antes del código, como exige [`docs/specs/api-contracts.md`](../specs/api-contracts.md), y cada ruta cita las reglas `BR-` numeradas de las specs vivas del Back. Si el código y este documento discrepan, el documento dice cuál de los dos está mal.

> **Estado 2026-12-02.** La sección 18 fija la ruta 19 de la spec 012 del Back (T011), el `.zip` con los R-17 listos de un curso para la coordinación, y el campo aditivo `r17` de la ruta 17, escritos antes de su código en la rama `feat/012-zip-r17-coordinacion` después de la aprobación de Jefferson del 2026-12-02 («Apruebo la 012»). La tabla de la sección 2 suma la ruta 19, que deja de estar reservada (J-55), y la comprobación de la sección 10 suma sus escenarios. Los textos marcados «(propuesta)» siguen como propuestas. **Estado 2026-11-24.** La sección 13 fija la forma definitiva de las rutas 13 a 16 de la spec 005 del Back (T011), con el hallazgo y el tipo de registro de cada indicador, el arreglo `indicadores` y el estado PROPUESTA derivado, escrita antes de su código en la rama `feat/005-oportunidades-de-mejora`, y la tabla de la sección 2 y la comprobación de la sección 10 las suman. Los textos marcados «(propuesta)» siguen como propuestas. **Estado 2026-11-23.** La sección 15 fija la forma definitiva de las rutas de la spec 008 del Back (T011), con la ruta 18 de periodos, el campo `alcance` de la ruta 2, el parámetro `periodo` de la ruta 8 y la ruta 17 con el alcance de la coordinación del curso, escrita antes de su código en la rama `feat/008-ciclo-quimica-industrial` después de la aprobación de Jefferson del 2026-11-23. **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** La sección 13 cambia las rutas 13 a 16 de la spec 005 del Back. El profesor registra una causa y una acción por indicador de desempeño, rotuladas como oportunidad de mejora o buena práctica según el semáforo, en lugar de un texto por carga. **Estado 2026-11-18.** La sección 12 fija la forma definitiva de la ruta 12 de la spec 004 del Back (T011), los logros por resultado del estudiante (student outcome, SO) de las secciones al alcance del usuario, escrita antes de su código en la rama `feat/004-reportes-docente` después de la aprobación de Jefferson del 2026-11-18. **Estado 2026-11-17.** El Back implementa las rutas del corte 1 y `specs/001-mvp-carga-r17/audit.md` del Back cruza cada escenario con su prueba. La sección 7 fija la forma definitiva de las rutas del corte 2 (T080), con el reemplazo de la carga publicada, la lista de cargas y la confirmación de la sección, escrita antes de su código en la rama `feat/001-corte-2`. El código de acceso por correo (ruta 10) sigue en espera de T018, el dominio y la cuenta de Resend de Jefferson. Este contrato se escribió antes del código, como exige [`docs/specs/api-contracts.md`](../specs/api-contracts.md), y cada ruta cita las reglas `BR-` numeradas de las specs vivas del Back. Si el código y este documento discrepan, el documento dice cuál de los dos está mal.

Este documento describe todas las rutas de ABET-ULIMA-Back con su cuerpo, su respuesta y sus errores. El índice corto vive en `docs/specs/api-contracts.md`, y las reglas viven en las specs vivas del Back. Son BR-ACCESO-01 a BR-ACCESO-10 (`specs/features/acceso/acceso.spec.md`), BR-PERIODO-01 a BR-PERIODO-04 (`specs/features/periodo/periodo.spec.md`), BR-CARGA-01 a BR-CARGA-20 (`specs/features/carga-export/carga-export.spec.md`), BR-R17-01 a BR-R17-10 (`specs/features/r17/r17.spec.md`) y BR-RESULTADOS-01 a BR-RESULTADOS-11 (`specs/features/resultados/resultados.spec.md`). Los mensajes literales y la forma de las respuestas salen de los escenarios de `specs/001-mvp-carga-r17/aceptacion/*.feature` del Back y de los de las specs 003, 004, 005 y 008. Si un ejemplo de aquí y un escenario discrepan, gana el escenario. Lleva la marca «(propuesta)» lo que ningún escenario fija y también lo que un escenario usa sin que las decisiones de la spec lo fijen, como lo marcan los `.feature`. Los ejemplos usan solo datos inventados.

## 1. Cómo está montada

La API es una aplicación FastAPI en Python 3.12 (ADR-003) con prefijo `/api`, desplegada como proyecto propio de Vercel en `iad1`, junto a Neon en us-east-1 (decisión J-17 del Back). El navegador nunca la llama por su dominio. El `vercel.json` del Front reescribe `/api/:path*` hacia el Back (una reescritura de rutas, rewrite en Vercel), así que para el navegador la API vive en el mismo origen que las pantallas y la cookie de sesión es de primera parte (ADR-004). En local, el proxy de Vite hace lo mismo hacia la API en la Mac.

La API lee y escribe en Neon con el rol `abet_app` por la cadena con pooler (el agrupador de conexiones de Neon). Toda carga ocurre en una sola transacción (ADR-001).

Al arrancar, la API comprueba contra la base el periodo de `PERIODO_VIGENTE` y el conjunto de reglas de `CONJUNTO_REGLAS`, porque la base no marca ninguno como vigente (BR-PERIODO-01 y BR-PERIODO-02). Si no los encuentra, se detiene con «PERIODO_VIGENTE 2027-1 no existe en abet.periodo» o «CONJUNTO_REGLAS R-NO-EXISTE no existe para la carrera AMB.», que nombra cada carrera con plan de medición que no tiene esa versión, o «CONJUNTO_REGLAS R-NO-EXISTE no existe en abet.conjunto_reglas.» (propuesta) cuando la base no tiene ningún plan (cambio del 2026-11-23, T033 del Back). También se detiene si `DATABASE_URL` entra con un rol de administración (superusuario, creación de roles o de bases, sin seguridad por filas o de replicación), con «DATABASE_URL entra con un rol de administración, y la API necesita el rol de la aplicación.» (propuesta), porque la aplicación trabaja solo con el rol `abet_app`. En Production y Preview de Vercel, la API también se detiene si la base no está marcada para ese entorno, con «La base de DATABASE_URL está marcada para production y el despliegue es de preview. Revise DATABASE_URL o marque la rama con db/plataforma/neon/marcar_entorno.sql.», y en Vercel se detiene si falta `VERCEL_ENV` (T077 del Back).

En local, `scripts/api_local.sh --sin-https` del Back define `ABET_COOKIE_SIN_SECURE=1`, que deja la cookie sin el atributo Secure para servir por http en 127.0.0.1 (propuesta). La API admite esa variable solo con una base local, por socket de Unix, localhost o 127.0.0.1, y fuera de Vercel, y en otro caso no arranca.

## 2. Tabla resumen de rutas

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Corte |
|---|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/sesion` | No | 200 | Valida el correo con la contraseña o con un código de acceso y fija las cookies `abet_sesion` y `abet_hay_sesion`. Desde la spec 025 incluye `coordina_en_periodo_vigente` (sección 24.3) | US-05 y US-20 | BR-ACCESO-02 a BR-ACCESO-05 y BR-ACCESO-09 | 1 y 2 |
| 2 | GET | `/api/sesion` | Sí | 200 | Devuelve el usuario actual (correo, rol y, desde la spec 008, `alcance`, sección 15.3; desde la spec 025, `coordina_en_periodo_vigente`, sección 24.3) | US-05 y US-71 (spec 008) | BR-ACCESO-06 y BR-ACCESO-13 | 1 |
| 3 | DELETE | `/api/sesion` | Opcional (propuesta) | 204 | Cierra la sesión y vence las dos cookies | US-05 | BR-ACCESO-06 | 1 |
| 4 | GET | `/api/secciones?periodo=2026-2` | Sí | 200 | Lista las secciones al alcance del usuario con el estado de su carga, desde la spec 016 el campo aditivo `puede_subir` (sección 19.3) y desde la spec 025 los campos aditivos `r17` y `cambios_sin_declarar` (sección 24.2), y desde la entrega 2 de la spec 025 `r17` suma `declarada` y `descargado` (sección 24.7) | US-06, US-320 (spec 025) y US-337 (spec 025) | BR-PERIODO-01, BR-PERIODO-04, BR-PERIODO-09, BR-ACCESO-07 y BR-R17-19 | 1 |
| 5 | POST | `/api/secciones/{seccion_id}/cargas` | Sí | 201 o 200 | Sube el export (.xlsx, .csv o .xls), lo carga en una transacción y devuelve la constancia | US-07 a US-14, US-21, US-27 a US-32 y US-36 (spec 003) | BR-CARGA-01 a BR-CARGA-17, BR-CARGA-18 (corte 2), BR-PERIODO-02 y BR-ACCESO-08 | 1 |
| 6 | GET | `/api/cargas/{carga_id}` | Sí | 200 | Devuelve la constancia de una carga, con `hoja` nula en un export de texto | US-16, US-19, US-34 (spec 003) | BR-R17-10 y BR-ACCESO-08 | 1 |
| 7 | GET | `/api/cargas/{carga_id}/r17.xlsx` | Sí | 200 | Entrega el R-17 con la hoja «Constancia», solo de cargas en estado PUBLICADA y, desde la spec 005, solo con la declaración vigente (sección 13.6). Desde la entrega 2 de la spec 025 anota la descarga en `abet.descarga`, en la misma transacción (sección 24.6) | US-15, US-16 y US-335 (spec 025) | BR-R17-01 a BR-R17-09, BR-ACCESO-08 y BR-R17-19 | 1 |
| 8 | GET | `/api/cargas?seccion_id={seccion_id}` | Sí | 200 | Lista las cargas al alcance del usuario, con `seccion_id` opcional y, sin él, `periodo` opcional desde la spec 008 (sección 15.4) | US-19 y US-73 (spec 008) | BR-CARGA-20 y BR-ACCESO-07 | 2 |
| 9 | POST | `/api/secciones/{seccion_id}/cargas?reemplaza={carga_id}` | Sí | 201 o 200 | Reemplaza la carga publicada en una transacción (profesor en su sección, coordinador en cualquiera) | US-18 | BR-CARGA-19 y BR-ACCESO-08 | 2 |
| 10 | POST | `/api/sesion/codigo` | No | 202 | Envía el código de acceso al correo, con la misma respuesta exista o no | US-20 | BR-ACCESO-09 | 2 |
| 12 | GET | `/api/resultados?periodo=2026-2` | Sí | 200 | Devuelve los logros por SO y PI de las secciones al alcance del usuario (sección 12) | US-37 a US-44 (spec 004) | BR-RESULTADOS-01 a BR-RESULTADOS-11, BR-ACCESO-07 y BR-ACCESO-10 | spec 004 |
| 13 | GET | `/api/cargas/{carga_id}/indicadores` | Sí | 200 | Devuelve, por PI de una carga publicada, los conteos por nivel, el logro, la meta, el semáforo, el hallazgo, el tipo de registro y qué mide el PI, sección 13.2 | US-45 y US-46 (spec 005) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |
| 14 | GET | `/api/cargas/{carga_id}/mejora` | Sí | 200 | Devuelve la declaración vigente y el borrador por PI, con el estado PROPUESTA derivado y `puede_editar`, sección 13.3 y, desde la spec 017, `categorias` y las listas por indicador (sección 20.3) | US-47, US-48 y US-54 (spec 005) | BR-MEJORA-NN (propuesta) y BR-ACCESO-07 | spec 005 |
| 15 | PUT | `/api/cargas/{carga_id}/mejora/borrador` | Sí | 200 | Guarda el borrador de la causa y la acción de cada PI, con una sola versión por carga, sección 13.4 y, desde la spec 017, las listas de categorías por indicador (sección 20.4) | US-47, US-48 y US-53 (spec 005) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |
| 16 | POST | `/api/cargas/{carga_id}/mejora/declaracion` | Sí | 201 | Declara una versión exacta y completa del borrador, que habilita el R-17, sección 13.5 y, desde la spec 017, las categorías y el 422 de clasificar (sección 20.5) | US-47 y US-49 a US-53 (spec 005) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |
| 17 | GET | `/api/avance?periodo=2026-2` | Sí | 200 | Devuelve a la coordinación la etapa de cada sección de su carrera o de su curso en el periodo y el conteo por etapa, secciones 14 y 15.5, y, desde la spec 012, el campo aditivo `r17` de cada sección, sección 18.3, y desde la spec 027 el campo aditivo `trabajos`, sección 25.4, y desde la entrega 2 de la spec 025 `r17` suma `declarada` y `descargado`, sección 24.7 | US-64 a US-66 (spec 007), US-79 (spec 008), US-111 (spec 012) y US-337 (spec 025) | Las reglas BR-AVANCE de la spec 007, BR-AVANCE-06 (propuesta), BR-R17-16 (propuesta), BR-ACCESO-07, BR-ACCESO-12, BR-ACCESO-13 y BR-R17-19 | specs 007, 008 y 012 |
| 18 | GET | `/api/periodos` | Sí | 200 | Periodo vigente y periodos con secciones al alcance, sección 15.2 | US-73 (spec 008) | BR-PERIODO-05 | spec 008 |
| 19 | GET | `/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643` | Sí | 200 | Entrega a la coordinación, en un solo .zip, el R-17 de cada sección del curso con su R-17 listo, sección 18 (propuesta hasta su código) | US-109 y US-110 (spec 012) | BR-R17-15 y BR-R17-16 (propuestas) | spec 012 |
| 20 | GET | `/api/resumen-curso?periodo=2026-1&asignatura=5643` | Sí | 200 | Devuelve a la coordinación las cifras del curso y de cada sección por PI, sección 16 (propuesta hasta su código) | US-91 (spec 009) | BR-RESULTADOS-12 a BR-RESULTADOS-14 y BR-ACCESO-13 | spec 009 |
| 21 | GET | `/api/resumen-curso/cursos?periodo=2026-1` | Sí | 200 | Devuelve a la coordinación los cursos con plan en el periodo dentro de su alcance, sección 16 (propuesta) | US-93 (spec 009) | BR-RESULTADOS-12 y BR-ACCESO-13 | spec 009 |
| 22 | GET | `/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002` | Sí | 200 | Entrega a la coordinación el R-18 propuesto de un curso en un libro de seis hojas desde la spec 017 (cinco en la spec 016), sección 19 (propuesta hasta su código). Desde la spec 022 entrega el R-18 oficial, sección 22.5. Desde la entrega 2 de la spec 025 anota la descarga en `abet.descarga`, en la misma transacción, sección 24.6 | US-129 a US-132, US-142 (spec 016) y US-336 (spec 025) | BR-R18-01 a BR-R18-07 (propuestas), BR-ACCESO-12 y BR-R18-38 | spec 016 |
| 23 | GET | `/api/resumen-curso/evolucion` | Sí | — | Retirada antes de publicarse el 2026-12-09, la ruta 28 la reemplaza (AD-245) | US-100 (spec 011, retirada) | BR-RESULTADOS-16 a BR-RESULTADOS-18 | spec 011, retirada |
| 24 | GET | `/api/resumen-carrera/competencias` | Sí | — | Retirada antes de publicarse el 2026-12-09, la ruta 28 la reemplaza (AD-245) | US-102 (spec 011, retirada) | BR-RESULTADOS-16 a BR-RESULTADOS-18 | spec 011, retirada |
| 25 | GET | `/api/resumen-carrera/competencias/evolucion` | Sí | — | Retirada antes de publicarse el 2026-12-09, la ruta 28 la reemplaza (AD-245) | US-104 (spec 011, retirada) | BR-RESULTADOS-16 a BR-RESULTADOS-18 | spec 011, retirada |
| 26 | POST | `/api/activacion/consulta` | No | 200 | Dice si un enlace de activación sirve y devuelve el correo de su cuenta, sin escribir nada, sección 21.2 (propuesta hasta su código) | US-158, US-161, US-162 y US-164 (spec 018) | BR-ACCESO-22 y BR-ACCESO-10 | spec 018 |
| 27 | POST | `/api/activacion` | No | 200 | Fija la contraseña que la persona escribe, gasta el enlace y abre la sesión en una sola transacción, sección 21.3 (propuesta hasta su código); desde la spec 025 suma `coordina_en_periodo_vigente` (sección 24.3) | US-159, US-161, US-163, US-164 y US-165 (spec 018) | BR-ACCESO-22 a BR-ACCESO-24 y BR-ACCESO-10 | spec 018 |
| 28 | GET | `/api/tablero` y `/api/tablero?carrera=AMB` | Sí | 200 | Devuelve a la coordinación las filas por PI de cada carga PUBLICADA de su alcance, con los profesores de cada sección, para P8, P9 y P10, sección 17 (propuesta) | US-187 a US-189 (spec 011) | BR-RESULTADOS-16 a BR-RESULTADOS-18 y BR-ACCESO-13 | spec 011 |
| 29 | GET | `/api/r18?periodo=2026-2&asignatura=999001` | Sí | 200 | Devuelve a la coordinación del curso el estado del curso y de su análisis para P12, sección 22.2 (propuesta hasta su código). Desde la entrega 2 de la spec 025 suma `descargado`, sección 24.7 | US-260, US-261, US-266, US-280 a US-285 (spec 022) y US-337 (spec 025) | BR-R18-16, BR-R18-17, BR-R18-21, BR-ACCESO-27 (propuestas) y BR-R18-38 | spec 022 |
| 30 | PUT | `/api/r18/borrador?periodo=2026-2&asignatura=999001` | Sí | 200 | Guarda el borrador del análisis del curso con una sola versión, sección 22.3 (propuesta hasta su código) | US-263 y US-283 (spec 022) | BR-R18-19 y BR-ACCESO-28 (propuestas) | spec 022 |
| 31 | POST | `/api/r18/declaracion?periodo=2026-2&asignatura=999001` | Sí | 201 | Declara la versión del borrador del análisis del curso, sección 22.4 (propuesta hasta su código) | US-264 y US-284 (spec 022) | BR-R18-20 y BR-ACCESO-28 (propuestas) | spec 022 |
| 32 | GET | `/api/secciones/{seccion_id}/trabajos` | Sí | 200 | Entrega al profesor de la sección, o a la coordinación que la dicta, los evaluados de la carga PUBLICADA con su nivel por PI, la plantilla del curso y la última revisión, sección 25.2 (propuesta hasta su código) | US-362 a US-364 (spec 027) | BR-TRABAJOS-01 a BR-TRABAJOS-04 y BR-TRABAJOS-08 (propuestas) | spec 027 |
| 33 | POST | `/api/secciones/{seccion_id}/trabajos/revision` | Sí | 201 | Guarda el avance de los trabajos de la sección como cuentas, sin códigos, sección 25.3 (propuesta hasta su código) | US-365 (spec 027) | BR-TRABAJOS-05 a BR-TRABAJOS-08 (propuestas) | spec 027 |
| 34 | GET | `/api/avisos` | Sí | 200 | Devuelve a toda cuenta, solo de lo suyo, los recordatorios que le enviaron, las fechas límite del registro de los cursos que dicta y cuántos recordatorios tiene sin leer, sección 26.2 | US-384, US-385, US-387 y US-390 (spec 028) | FR-356, FR-363 y FR-367 (propuestas) | spec 028 |
| 35 | POST | `/api/avisos/lectura` | Sí | 204 | Anota la primera lectura de los recordatorios que el panel o P13 dibuja, sección 26.3 | US-387 (spec 028) | FR-357 y FR-370 (propuestas) | spec 028 |
| 36 | GET | `/api/recordatorios?periodo=2026-2&asignatura=999001` | Sí | 200 | Entrega a la coordinación del curso, por sección, si espera al docente, a cuántos docentes llegaría el recordatorio, si ya se recordó hoy y cuántos leyeron el último, más la fecha límite que vale para el curso, sección 26.4 | US-388 (spec 028) | FR-358 y FR-371 (propuestas) | spec 028 |
| 37 | POST | `/api/recordatorios?periodo=2026-2&asignatura=999001` | Sí | 201 | Envía el recordatorio a las secciones pedidas, de 1 a 100, y dice cuáles se enviaron y cuáles se omitieron, sección 26.5 | US-386 (spec 028) | FR-359 y FR-360 (propuestas) | spec 028 |
| 38 | GET y PUT | `/api/fecha-limite?periodo=2026-2&carrera=AMB` | Sí | 200 | La coordinación de la carrera lee, fija, cambia o quita la fecha límite del registro de su carrera y periodo, sección 26.6 (D-132 cerrada por Jefferson el 2026-12-24) | US-389 (spec 028) | FR-361 y FR-363 (enmendadas, propuestas) | spec 028 |
| 39 | GET | `/api/conversaciones?periodo=2026-2` | Sí | 200 | Lista las conversaciones de la cuenta, con la contraparte, las secciones, los mensajes sin leer y si puede escribir, sección 27.3 | US-392, US-394, US-396 y US-397 (spec 028) | FR-374 y FR-387 (propuestas) | spec 028 |
| 40 | GET | `/api/conversaciones/mensajes?periodo=2026-2&asignatura=999001&profesor=41` | Sí | 200 | Lee hasta 50 mensajes de una conversación, los últimos, los siguientes a `desde` o los anteriores a `antes`, sección 27.4 | US-392, US-394 y US-395 (spec 028) | FR-375 y FR-382 (propuestas) | spec 028 |
| 41 | POST | `/api/conversaciones/mensajes?periodo=2026-2&asignatura=999001&profesor=41` | Sí | 201 o 200 | Guarda un mensaje de solo texto de 1 a 1000 caracteres con su `clave_envio` UUID, sección 27.5 | US-393 (spec 028) | FR-376 a FR-378 (propuestas) | spec 028 |
| 42 | POST | `/api/conversaciones/lectura?periodo=2026-2&asignatura=999001&profesor=41` | Sí | 204 | Anota hasta qué mensaje de la conversación leyó la cuenta, sin retroceder, sección 27.6 | US-396 (spec 028) | FR-379 (propuesta) | spec 028 |

## 3. Convenciones

### 3.1 Forma del error

Todo error de la API es un objeto JavaScript Object Notation (JSON) con el campo `detail`, en español y escrito para la persona que usa la pantalla. El Front lo muestra sin reescribirlo.

```jsonc
{ "detail": "La sección no está a su cargo." }
```

Dos errores del corte 2 suman un segundo campo, que la pantalla usa para ofrecer el paso siguiente sin leer el texto del `detail` (propuesta). El 422 de un archivo que no declara su sección trae `"requiere_confirmacion": true`, y el 409 de una sección con otra carga publicada trae `"carga_publicada"` con el `carga_id` de esa carga, que el profesor ya ve en su sección (sección 6).

Ningún `detail` lleva el valor leído de una celda, un código de estudiante, un nombre ni la ruta local del archivo. Desde el cambio del 2026-12-18 (spec 027), el cuerpo 200 de la ruta 32 trae los códigos de los evaluados de la sección, solo para la cuenta que la dicta, con la excepción de la sección 25.5, y sus errores siguen sin códigos. Los mensajes de interfaz pueden ir en pretérito («No se guardó nada.»), porque son textos para la pantalla y los escenarios los comparan tal cual.

FastAPI responde por omisión un cuerpo mal formado con una lista en `detail`, así que el Back reemplaza ese manejador para que el 422 de validación también traiga un texto, «La petición no tiene la forma esperada.» (propuesta).

Los demás errores genéricos también traen un texto. Una ruta que no existe responde 404 con «La ruta no existe.» (propuesta), un método que la ruta no admite responde 405 con «El método no se admite en esta ruta.» (propuesta) y un error no previsto responde 500 con «Ocurrió un error interno. Intente de nuevo.» (propuesta).

Toda respuesta de `/api`, de éxito o de error, lleva `Cache-Control: no-store`, para que ni una caché intermedia ni el historial de un equipo compartido retengan datos de una sesión (propuesta).

### 3.2 Códigos de estado

| Código | Cuándo | Qué hace la persona |
|---|---|---|
| 200 | Lectura correcta, o el mismo archivo ya está publicado en esa misma sección | Sigue |
| 201 | Se registra una carga nueva, PUBLICADA o RECHAZADA (el campo `estado` dice cuál) | Revisa la constancia en P4 |
| 202 | Pedido de código recibido (corte 2) | Revisa su correo |
| 204 | Sesión cerrada | Nada |
| 401 | Sin sesión, sesión vencida o credenciales que no coinciden | Ingresa otra vez |
| 403 | La sección o la carga no está a cargo del usuario | Elige una sección propia |
| 404 | La ruta no existe (propuesta). Una sección o una carga que no existe recibe por ahora el mismo 403 que una ajena (propuesta, sección 9) | Vuelve a P2 |
| 409 | La sección ya tiene otra carga publicada, el archivo ya está publicado en otra sección, se pide el R-17 de una carga que no está PUBLICADA o la coordinación pide el .zip de un curso sin R-17 listo (sección 18.2) | Lee el `detail` |
| 410 | El enlace de activación no sirve, sea por vencido, usado, anulado, desconocido o de una cuenta dada de baja (rutas 26 y 27, sección 21, propuesta) | Responde al correo que trajo el enlace para pedir uno nuevo, o ingresa con su contraseña si ya activó su cuenta |
| 413 | El .zip de los R-17 de un curso supera el tamaño que el servidor puede entregar (sección 18.2, propuesta) | Descarga los R-17 de cada sección en Cargas |
| 422 | El archivo no se puede cargar o espera la confirmación de su sección (corte 2), la sección no tiene plan de medición, el cuerpo o el periodo de la petición no tienen la forma esperada o el R-17 no cabe en la plantilla. No se guarda nada | Lee el `detail` y corrige el archivo o la petición |
| 429 | Demasiados intentos de ingreso, o desde el mensaje 11 de una cuenta en un minuto en la ruta 41 (sección 27.5, propuesta) | Espera y vuelve a intentar |
| 500 | Error interno, con la transacción deshecha | Intenta de nuevo |

### 3.3 Identificadores

`seccion_id` y `carga_id` son los enteros de `abet.seccion` y `abet.carga` que devuelven las rutas 4 y 5. El Front nunca los arma a mano. La API comprueba en cada petición que el identificador esté al alcance del usuario, así que conocer un número ajeno solo produce 403 (BR-ACCESO-08).

### 3.4 Horas y cifras

Las horas viajan en el formato de la norma ISO 8601 de la Organización Internacional de Normalización (International Organization for Standardization), con el desfase de Lima (`2026-10-28T10:15:00-05:00`) y el Front las muestra en hora de Lima. Las rutas 1 a 10 no llevan porcentajes, que viven en el R-17. La ruta 12 de la spec 004 lleva los logros de `abet.v_r17_por_pi` como números JSON con el decimal de la vista, junto a sus conteos y a `en_meta`, y el Front los muestra sin recalcularlos ni compararlos (ADR-008 y J-22). Un nulo de la vista viaja como `null`, nunca como 0.

## 4. Sesión

La sesión es una cookie `abet_sesion` de primera parte, sin atributo Domain, con HttpOnly, Secure, SameSite=Lax, 12 horas de vida (Max-Age 43200) y `Path=/` (propuesta). Su valor es un token aleatorio cuyo hash SHA-256 (Secure Hash Algorithm de 256 bits) vive en `acceso.sesion`, y en cada petición la API lee el rol y las secciones del usuario desde la base (BR-ACCESO-03 y BR-ACCESO-06). El cuerpo de ninguna respuesta trae el token, y el registro de la aplicación no guarda la contraseña ni el valor de la cookie, porque ninguna credencial entra a los registros (Principio II de la constitución del Back).

Desde el 2026-12-07 (ADR-004, enmienda del 2026-12-07), la API acompaña `abet_sesion` con la cookie compañera `abet_hay_sesion`, de valor `1`, sin HttpOnly y con los mismos Secure, SameSite=Lax, `Path=/` y Max-Age. No lleva el token ni datos personales y no da acceso a ninguna ruta, porque solo le dice al Front, al abrir la página, si hay una sesión que preguntar. El Front la lee y nunca la escribe.

#### `POST /api/sesion`: iniciar sesión con contraseña o código (BR-ACCESO-02 a BR-ACCESO-05 y BR-ACCESO-09)

La respuesta 200 incluye `dicta_en_periodo_vigente` según la sección 15.3 y, desde la spec 025, `coordina_en_periodo_vigente` según la sección 24.3.

Cuerpo `IngresoEntrada`. La petición incluye exactamente uno de los campos `contrasena` y `codigo`.

| Campo | Tipo | Obl. |
|---|---|---|
| `correo` | texto, se normaliza a minúsculas sin espacios | Sí |
| `contrasena` | texto | Si ingresa con contraseña |
| `codigo` | cadena de 6 dígitos | Si ingresa con el código de US-20 |

```jsonc
// Petición con contraseña
{ "correo": "docente410@example.invalid", "contrasena": "<la que asigna Jefferson>" }

// Petición con código
{ "correo": "docente410@example.invalid", "codigo": "012304" }

// Respuesta 200 de ambos métodos, con las cabeceras Set-Cookie de abet_sesion y de abet_hay_sesion
{ "correo": "docente410@example.invalid", "rol": "PROFESOR", "dicta_en_periodo_vigente": true }
```

Reglas y por qué existen.

- El mismo 401 con «Correo o contraseña incorrectos.» para un correo desconocido, un usuario sin contraseña, un usuario inactivo y una contraseña errada, sin cabecera Set-Cookie, para no revelar quién está autorizado (BR-ACCESO-04).
- El correo se compara sin espacios ni mayúsculas, así que « Docente410@EXAMPLE.invalid » entra como `docente410@example.invalid` (BR-ACCESO-03).
- La contraseña se compara contra el hash Argon2id de `acceso.credencial` y nunca aparece en el registro de la aplicación (BR-ACCESO-02).
- Cinco intentos fallidos seguidos de un mismo correo en 15 minutos hacen que el sexto responda 429 con «Demasiados intentos. Espere 15 minutos.», aunque traiga la contraseña correcta, y no bloquean a otro correo (valor provisional, BR-ACCESO-05). La cuenta vive en `acceso.intento_fallido`, que guarda de cada fallo el código de autenticación de mensajes basado en hash (hash-based message authentication code, HMAC) con SHA-256 del correo normalizado, exista o no el usuario. Así, un correo desconocido, un usuario sin contraseña, uno inactivo y una contraseña errada reciben el mismo 429 en el sexto intento, y un ingreso correcto deja fuera de la cuenta los fallos anteriores del mismo usuario sin UPDATE ni DELETE.
- Un usuario marcado inactivo en `acceso.usuario_autorizado` pierde sus sesiones abiertas, que responden 401 (BR-ACCESO-06).
- Un código incorrecto y un correo inexistente reciben el mismo 401 con «Correo o contraseña incorrectos.», sin cabecera Set-Cookie. Si el código venció, ya se usó o agotó sus 5 intentos fallidos, el 401 dice «El código venció. Pida uno nuevo.», «El código ya se usó. Pida uno nuevo.» o «El código ya no es válido. Pida uno nuevo.», respectivamente (BR-ACCESO-09).

Errores 401, 422 (cuerpo mal formado) y 429.

#### `GET /api/sesion`: usuario actual (BR-ACCESO-06)

Sin cuerpo. Responde 200 con el usuario de la sección 15.3, o 401 con «La sesión venció. Ingrese otra vez.» (propuesta) si no hay sesión vigente. Este 401 devuelve además `abet_hay_sesion` con Max-Age 0, para que el Front no vuelva a preguntar en la siguiente apertura.

#### `DELETE /api/sesion`: cerrar sesión (BR-ACCESO-06)

Sin cuerpo. Fija `expira_en` de la fila de `acceso.sesion` en `least(expira_en, clock_timestamp())`, que es la hora del cierre en una sesión vigente y deja igual una ya vencida, sin borrar la fila, responde 204 y devuelve las dos cookies, `abet_sesion` y `abet_hay_sesion`, con Max-Age 0. Después, la cookie anterior recibe 401. Sin sesión también responde 204, para que cerrar sesión nunca falle (propuesta).

## 5. Secciones

#### `GET /api/secciones?periodo=2026-2`: secciones al alcance del usuario (BR-PERIODO-01, BR-PERIODO-04 y BR-ACCESO-07)

El profesor recibe solo las secciones que `acceso.docente_seccion` le asigna y el coordinador recibe todas las de la carrera, sin necesitar filas en `acceso.docente_seccion`. Sin `periodo`, la API usa `PERIODO_VIGENTE`.

```jsonc
// Respuesta 200 para docente410@example.invalid con la carga publicada del export correcto
[
  {
    "seccion_id": 1,
    "asignatura": { "codigo": "450002", "nombre": "Principios de Ingeniería Sostenible" },
    "numero": "410",
    "periodo": "2026-2",
    "pi": ["5.1", "5.2", "5.3"],
    "tiene_plan": true,
    "estado": "PUBLICADA",
    "carga_id": 7,
    "filas_leidas": 11,
    "filas_aceptadas": 11
  }
]
```

Reglas y por qué existen.

- La regla de visibilidad («los de arriba pueden ver hacia abajo, pero no los de abajo hacia arriba») vive solo aquí y en `app/permisos.py`, y la usan las rutas 5 a 9 y la 12 (BR-ACCESO-07).
- `estado` vale «PUBLICADA» cuando la sección tiene una carga en ese estado, con su `carga_id`, `filas_leidas` y `filas_aceptadas`, y vale «SIN_CARGA» en otro caso, con esos tres campos en `null`. Una sección cuyas cargas están todas RECHAZADA o REEMPLAZADA sale también «SIN_CARGA» (propuesta).
- `tiene_plan` es falso cuando `abet.plan_medicion` no tiene filas para esa asignatura y periodo, y entonces `pi` viene vacío. P2 muestra «La carrera aún no registra el plan de medición de esta sección» y la ruta 5 rechaza la subida (BR-PERIODO-04).
- La respuesta del profesor no trae ningún dato de secciones ajenas.

Errores 401 y 422 con «El periodo no tiene la forma AAAA-C.» (propuesta), para un periodo con formato distinto de `AAAA-C`, con C de 0 a 2 como `ck_periodo_ciclo`.

**Cambio del 2026-12-07 (spec 016, propuesta).** Cada elemento suma el booleano `puede_subir`, que dice si la cuenta puede subir un export en esa sección. Para un PROFESOR vale `true` en sus secciones, y para una cuenta COORDINADOR vale `true` solo donde dicta la sección y la sección está en su alcance. Un Back anterior no manda el campo y P2 decide con el rol, como antes. La sección 19.3 lo describe.

**Cambio del 2026-12-17 (spec 025, propuesta).** Cada elemento suma `r17`, con la forma del campo de la ruta 17, y `cambios_sin_declarar`, que dice si la carga publicada tiene un borrador posterior a su declaración vigente. Los dos valen `null` donde la cuenta no sube, y la ruta lee en `REPEATABLE READ, READ ONLY`. La sección 24.2 los describe.

**Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código).** `r17` suma `declarada` y `descargado`, y la ruta sigue leyendo en `REPEATABLE READ, READ ONLY`. La sección 24.7 los describe.

## 6. Cargas

#### `POST /api/secciones/{seccion_id}/cargas`: subir el export y cargarlo (BR-CARGA-01 a BR-CARGA-17, BR-CARGA-18 del corte 2, BR-PERIODO-02 y BR-ACCESO-08)

Cuerpo multipart con el campo `archivo` (.xlsx, .csv o .xls de hasta 1 MB, y el contenido elige el lector, según la spec 003 del Back) y, en el corte 2, el campo opcional `confirmar_seccion` (US-21), que solo admite el texto `true`. La API guarda el nombre del archivo sin ruta en `abet.archivo_origen.nombre_archivo` y nunca guarda sus bytes. Ningún campo de la petición apaga la guardia de datos inventados, y la API lee solo `archivo`, `confirmar_seccion` y el parámetro `reemplaza` de la ruta 9.

En el corte 1 y en el corte 2 solo sube el profesor asignado a la sección en `acceso.docente_seccion`. El coordinador ve todas las secciones y descarga cualquier R-17. Desde la spec 016 (BR-ACCESO-17) sube una carga nueva solo en la sección donde tiene fila en `acceso.docente_seccion` y que está en su alcance (sección 19.3). Sin esa fila recibe el mismo 403. En el corte 2 el coordinador reemplaza la carga publicada de cualquier sección de la carrera con la ruta 9.

El orden del trabajo es fijo (BR-CARGA-03). Primero comprueba la sesión, el alcance, la forma de la petición y el plan de la sección, después calcula la huella SHA-256 de todo cuerpo recibido y comprueba el tamaño, el tipo por la extensión y el contenido, la revisión del zip o la lectura del texto, lee la columna Username y aplica la guardia de datos inventados. Luego busca la huella en `abet.archivo_origen`, comprueba si la sección ya tiene otra carga publicada y si el archivo declara su sección, y solo entonces cuenta las filas, las valida en memoria y escribe el resultado en una transacción. Los 409 y los 422 de este orden se responden antes de escribir. La huella va antes del tope de 1 MB porque el cuerpo ya está en memoria y Vercel detiene todo cuerpo de más de 4,5 MB antes de que llegue a FastAPI, así que el registro de la aplicación guarda la huella de cada rechazo por tamaño, por archivo ilegible o por la guardia (BR-CARGA-08).

```jsonc
// Respuesta 201 con el export que trae un 5 en la columna 5.2 de la fila 3
{
  "carga_id": 7,
  "estado": "PUBLICADA",
  "reemplaza_carga_id": null, // corte 2, la carga que esta reemplaza (ruta 9)
  "reemplazada_por": null,    // corte 2, la carga que reemplaza a esta
  "seccion": { "seccion_id": 1, "asignatura": "450002", "numero": "410", "periodo": "2026-2" },
  "nombre_archivo": "export_inventado_410_sin_nivel.xlsx",
  "hoja": "gc_SINTETICO_20262_450002_410_f", // null en un export de texto (.csv o .xls)
  "sha256": "<64 caracteres hexadecimales en minúscula>",
  "filas_de_datos": 11,
  "filas_leidas": 11,
  "filas_aceptadas": 10,
  "filas_rechazadas": 1,
  "mensaje": null,
  "columnas": [
    { "pi": "5.1", "puntaje_maximo_declarado": 4 },
    { "pi": "5.2", "puntaje_maximo_declarado": 4 },
    { "pi": "5.3", "puntaje_maximo_declarado": 20 }
  ],
  "rechazos": [
    { "fila": 3, "pi": "5.2", "motivo": "NIVEL_NO_NUMERICO", "efecto": "RECHAZA_FILA",
      "mensaje": "Fila 3, PI 5.2, valor que no es un nivel de 1 a 4. La fila completa queda fuera, también de 5.1 y 5.3." }
  ],
  "avisos": [
    { "pi": "5.3", "motivo": "PUNTAJE_MAXIMO_DISTINTO", "efecto": "AVISO",
      "mensaje": "PI 5.3. La columna declara 20 puntos y sus niveles están entre 1 y 4. Se cargó igual." }
  ],
  "conjunto_reglas": "R-2026-BORRADOR",
  "conjunto_reglas_estado": "BORRADOR",
  "parametros_pendientes": ["TRATO_SIN_EVIDENCIA", "CORTE_ROJO", "CONVERSION_NIVEL_0_1"],
  "provisional": true,
  "programa_version": "<versión de abet_carga>",
  "subida_por": "docente410@example.invalid",
  "iniciada_en": "2026-10-28T10:15:00-05:00",
  "terminada_en": "2026-10-28T10:15:02-05:00"
}
```

```jsonc
// Respuesta 201 con el export sin la columna 5.2, una carga RECHAZADA por su estructura (campos que cambian)
{
  "carga_id": 8,
  "estado": "RECHAZADA",
  "filas_de_datos": 11,
  "filas_leidas": 0,
  "filas_aceptadas": 0,
  "filas_rechazadas": 0,
  "mensaje": "Falta la columna del PI 5.2 que el plan de medición pide para esta sección.",
  "columnas": [],
  "rechazos": [
    { "fila": null, "pi": "5.2", "motivo": "PI_DEL_PLAN_AUSENTE", "efecto": "RECHAZA_CARGA",
      "mensaje": "Falta la columna del PI 5.2 que el plan de medición pide para esta sección." }
  ],
  "avisos": []
}
```

La constancia es plana. `nombre_archivo`, `hoja`, `sha256` y `filas_de_datos` van en el primer nivel, con los mismos nombres de las columnas de `abet.archivo_origen`. `hoja` es texto o `null`, y va en `null` en un export de texto, que no tiene hoja, sin que la API la reemplace por ningún texto (spec 003, US-34 y BR-R17-10). P4 y la hoja «Constancia» del R-17 muestran en ese caso «Sin hoja (export de texto)», un texto de presentación que no se guarda en la base. `rechazos` trae cada RECHAZA_FILA con su `fila` y su `pi`, que va en `null` en un rechazo por código (CODIGO_VACIO, CODIGO_DUPLICADO o CODIGO_INVALIDO). También trae el RECHAZA_CARGA de una carga rechazada por estructura, sección o periodo, con `fila` en `null`. Su `pi` es el PI que falta en PI_DEL_PLAN_AUSENTE o el que se repite en PI_REPETIDO, que la base guarda en `abet.rechazo_fila.pi_id`, y va en `null` en los demás motivos (BR-R17-10). `avisos` trae cada AVISO, con `pi` en `null` cuando la columna no entra a `carga_columna`, como en COLUMNA_PI_FUERA_DEL_PLAN (BR-R17-10). Ningún rechazo trae un campo `valor` ni `valor_leido`. `mensaje` resume el motivo de una carga RECHAZADA y es `null` en una PUBLICADA (propuesta). El texto de cada aviso y el `mensaje` dentro de un rechazo RECHAZA_CARGA son (propuesta). `conjunto_reglas_estado` y `parametros_pendientes` traen el estado del conjunto de reglas y sus parámetros en PENDIENTE, los mismos que muestra la hoja «Constancia» (requisito funcional FR-021 de la spec 001), y sus dos nombres son (propuesta). Desde el corte 2, `reemplaza_carga_id` trae el `carga_id` de la carga que esta reemplaza, el mismo de `abet.carga.reemplaza_carga_id`, y `reemplazada_por` el de la carga que la reemplaza, y los dos son `null` cuando no hay reemplazo (BR-CARGA-19 y BR-CARGA-20, propuesta de los nombres).

Reglas y por qué existen.

- **Una sola transacción (BR-CARGA-02).** El archivo, la carga, sus columnas, filas, estudiantes y mediciones entran juntos o no entra nada, y ninguna carga queda EN_CURSO al terminar la petición. Ante un fallo responde 500 con «La carga no se completó y no se guardó ningún dato. Intente de nuevo.». De un error de integridad, el registro de la aplicación guarda solo el código SQLSTATE y el nombre de la restricción, nunca el campo DETAIL de PostgreSQL, que repite los valores de la fila (BR-CARGA-08).
- **Tamaño y archivo ilegible (BR-CARGA-04 y BR-CARGA-05).** Un archivo de más de 1 MB, de otro tipo, protegido con contraseña, con macros o vínculos externos, que se infla al descomprimirse, que no abre, con el texto dañado o con más de 5 000 filas de datos responde 422 con el mensaje de su caso y no deja rastro en la base. El registro de la aplicación guarda de este rechazo la huella, la hora y el motivo, sin ningún nombre de hoja, celda ni código (BR-CARGA-08).
- **Huella (BR-CARGA-06).** La huella SHA-256 se calcula sobre los bytes recibidos y se guarda en minúscula, igual a `shasum -a 256`. Un export abierto y guardado otra vez en Excel es otro archivo.
- **Guardia de datos inventados (BR-CARGA-07 y BR-CARGA-08).** Con `GUARDIA_DATOS_INVENTADOS=1`, un solo Username fuera de 99000000 a 99999999, incluido uno mal formado como 9900001, responde 422 con «El piloto solo admite códigos inventados, de 99000000 a 99999999. Revise la fila 4. No se guardó nada.» (con la fila que corresponda), sin el código en el cuerpo y sin rastro en la base. El registro de la aplicación guarda de ese rechazo solo la huella y la hora. La respalda `ck_estudiante_codigo_inventado` en Neon (ADR-002).
- **Archivo ya cargado en esta sección (BR-CARGA-09).** Si la huella ya tiene una carga PUBLICADA en esta misma sección, responde 200 con la constancia existente, aunque el archivo llegue con otro nombre, y no escribe nada. `archivo_origen.nombre_archivo` conserva el primer nombre. La respalda `uq_archivo_origen_sha256`.
- **Archivo publicado en otra sección (BR-CARGA-09).** Si la huella ya tiene una carga PUBLICADA en otra sección, responde 409 con «Este archivo ya está publicado en otra sección. No se cargó.», antes de escribir y sin ningún dato de esa sección, porque el índice único parcial `uq_carga_archivo_util` lo impediría.
- **Archivo con cargas que no están publicadas (BR-CARGA-09).** Si la huella solo tiene cargas RECHAZADA o REEMPLAZADA, la carga nueva reutiliza ese `archivo_id`, lo que `uq_carga_archivo_util` permite porque solo limita las PUBLICADA.
- **Sección con otra carga publicada (BR-CARGA-10).** Si la sección ya tiene una carga PUBLICADA de otro archivo, responde 409 con «La sección 410 ya tiene una carga publicada. No se cargó el archivo.» y no escribe nada. En el corte 2 el cuerpo suma `"carga_publicada"` con el `carga_id` de esa carga (propuesta), y P3 pregunta «La sección 410 ya tiene una carga publicada. ¿Desea reemplazarla?» antes de ofrecer la ruta 9. La respalda el índice único parcial `uq_carga_publicada_por_seccion`.
- **Filas inválidas (BR-CARGA-15).** Cambio del 2026-12-14 (nivel fuera de escala, decisión de Jefferson): un 0 o un nivel fuera de 1 a 4 rechaza la carga entera y ya no solo la fila; el rechazo trae motivo NIVEL_FUERA_DE_ESCALA y mensaje «Fila 3, PI 5.2, nivel fuera de la escala 1 a 4. La carga no se publicó.». Una celda vacía o «Needs Grading» sigue sacando solo la fila (NIVEL_VACIO / NIVEL_NO_NUMERICO). Antes de este cambio, un nivel -1, 0 o 5 rechazaba la fila completa con NIVEL_FUERA_DE_ESCALA (valor provisional de D-06). El texto «3.00» vale 3, como «3,00» y «4.0» (spec 003, US-29), y un valor como «3.50», «3,5», «Needs Grading», «-» o «NP» la rechaza con NIVEL_NO_NUMERICO (valor provisional de D-03), con efecto RECHAZA_FILA (valor provisional de D-01). El estudiante de esa fila sale de todos los indicadores de desempeño (performance indicators, PI) de la carga. Una celda de PI vacía no rechaza la fila y se carga como SIN_EVIDENCIA, salvo en el caso del cambio del 2026-12-10 que sigue, que la rechaza con NIVEL_VACIO. Un Username vacío rechaza su fila con CODIGO_VACIO, y uno repetido rechaza la segunda aparición con CODIGO_DUPLICADO. La respalda `ck_medicion_nivel`.
- **Cambio del 2026-12-10 de BR-CARGA-15 (spec 023 del Back, US-289 y US-290, J-178 y J-179, propuesta).** Cuando el conjunto de reglas de la carga tiene TRATO_SIN_EVIDENCIA DEFINIDO en NO_SE_ADMITE, una celda de PI vacía rechaza la fila completa con NIVEL_VACIO, efecto RECHAZA_FILA y el PI de esa celda, igual que un nivel no numérico, y ninguna medición de esa carga nace como SIN_EVIDENCIA (BR-CARGA-21). Con el parámetro en PENDIENTE, en CUENTA_COMO_NO_LOGRADO o en SE_EXCLUYE_DEL_DENOMINADOR la celda vacía sigue cargándose como SIN_EVIDENCIA, como hoy. Entre una celda vacía y otra celda inválida de la misma fila manda la primera en el orden de los PI del plan. El mensaje es «Fila 3, PI 5.2, celda sin nivel. La fila completa queda fuera, también de 5.1 y 5.3.» (propuesta), sin el código del estudiante ni el valor leído (BR-CARGA-17). Una carga sin filas aceptadas por celdas vacías queda RECHAZADA por BR-CARGA-16, sin un motivo de carga nuevo, y P4 da el consejo de CORREGIR_SIN_FILAS_ACEPTADAS. La ruta 5 no cambia de forma: NIVEL_VACIO es un valor más de `motivo` en `rechazos`.
- **Columnas dudosas (BR-CARGA-14).** Un Total Pts distinto de 4 deja un aviso PUNTAJE_MAXIMO_DISTINTO y la carga sigue (valor provisional de D-04). Una columna de un PI que no está en el plan se ignora con el aviso COLUMNA_PI_FUERA_DEL_PLAN.
- **Rechazo por estructura (BR-CARGA-13).** La carga queda RECHAZADA con efecto RECHAZA_CARGA, `filas_leidas` 0 y 201 con esa constancia en cinco casos. Son el archivo sin filas de datos (ARCHIVO_SIN_FILAS, «El archivo no trae filas de estudiantes.»), la falta de la columna de un PI del plan (PI_DEL_PLAN_AUSENTE, «Falta la columna del PI 5.2 que el plan de medición pide para esta sección.»), la falta de Username y Student ID (COLUMNA_CODIGO_AUSENTE, «El archivo no tiene la columna Username ni Student ID (Nombre de usuario ni ID de estudiante si Blackboard está en español).»), un PI repetido (PI_REPETIDO, «El PI 5.1 aparece en dos columnas del archivo.») y el archivo cuyas filas aceptadas no traen ningún nivel en las columnas de los PI del plan (SIN_CALIFICACIONES, «El archivo no trae ningún nivel en las columnas de los PI del plan. La carga no se publicó.», spec 003, US-36 y BR-CARGA-16).
- **Otra sección o periodo (BR-CARGA-11 y BR-CARGA-12).** El sistema coteja la sección elegida con el nombre de la hoja y, si la hoja no la declara, con el nombre del archivo. Un export de texto no tiene hoja, así que su sección y su periodo salen solo del nombre (spec 003, US-30). Si declaran otra sección u otra asignatura (SECCION_NO_COINCIDE) u otro periodo (PERIODO_NO_COINCIDE), la carga queda RECHAZADA. Con otra sección de la misma asignatura, el mensaje nombra la sección que declara el archivo y la sección elegida, con la misma forma para cualquier par de secciones, las dicte o no el mismo profesor, como «El archivo corresponde a la sección 411 y usted eligió la 410. No se publicó.». Con la 410 y la 412 de 450010 de `varias_secciones.feature`, esa forma da «El archivo corresponde a la sección 410 y usted eligió la 412. No se publicó.» (propuesta). Para otra asignatura, aunque la sección tenga el mismo número, el texto es «El archivo corresponde a la asignatura 450010 y usted eligió la 450002. No se publicó.» (propuesta), y el de otro periodo es «El archivo corresponde al periodo 2026-1 y la sección elegida es de 2026-2. No se publicó.» (propuesta), que la spec 003 comprueba con un export de texto.
- **Archivo que no declara su sección (BR-CARGA-11 y BR-CARGA-18).** Si ni la hoja ni el nombre del archivo declaran la sección, la API responde 422 sin rastro con «El archivo no indica su sección. ¿Confirma que es de la sección 410 de 450002 en 2026-2?», que nombra la sección, la asignatura y el periodo elegidos, y `"requiere_confirmacion": true`, para los tres formatos (US-21 y valor del corte 2 de D-02). Esta pregunta reemplaza desde el corte 2 al 422 del corte 1, que detenía el archivo sin ofrecer la confirmación. Con `confirmar_seccion=true` la carga sigue en la sección elegida y registra en `abet.rechazo_fila` un AVISO con el motivo SECCION_SIN_DECLARAR, que V1_09 agrega junto con COLUMNA_CODIGO_AUSENTE, PI_REPETIDO y PERIODO_NO_COINCIDE, y la constancia lo trae entre sus avisos con «El archivo no indica su sección. Quien lo subió confirmó la sección elegida.» (propuesta). El campo solo admite «true», así que un número de sección, como 411, responde 422 con «La sección confirmada no es la sección elegida. No se guardó nada.», y cualquier otro valor recibe ese mismo 422 (propuesta), antes de leer el archivo. La confirmación no pasa por encima de una sección declarada distinta, que sigue en SECCION_NO_COINCIDE, y en un archivo que declara su sección no cambia nada. El 422 a la espera de la confirmación y el campo `requiere_confirmacion` son (propuesta).
- **Todas las filas rechazadas (BR-CARGA-16).** La carga queda RECHAZADA con «Ninguna fila se pudo aceptar. La carga no se publicó.» (propuesta), porque `ck_carga_publicable` impide publicar sin filas aceptadas.
- **Niveles calificados todos inválidos (BR-CARGA-16, spec 003, US-36).** Desde 2026-12-07 la carga cuyos niveles calificados son todos inválidos (NIVEL_FUERA_DE_ESCALA o NIVEL_NO_NUMERICO) y que además trae filas sin nota queda RECHAZADA sin motivo RECHAZA_CARGA y con `filas_aceptadas` mayor que 0. Llega con sus rechazos por fila, sus avisos y el mensaje «Ninguna fila se pudo aceptar. La carga no se publicó.». P4 da el consejo de nivel por fila de `QUE_CORREGIR_FILA` y no el de CORREGIR_SIN_FILAS_ACEPTADAS, que sigue solo para `filas_aceptadas` 0 (propuesta).
- **Conciliación (BR-CARGA-16).** Una carga publicada lee tantas filas como trae el archivo, y aceptadas más rechazadas suman las leídas. Lo respaldan `ck_carga_conciliada` y `ck_carga_filas`.
- **Descarte de datos personales (BR-CARGA-17).** La base guarda solo el código de 8 dígitos y las celdas de los PI del plan. Nombres, último acceso, disponibilidad, actividades y valores leídos se descartan, y Q04 lo vigila.
- **Quién sube (BR-CARGA-01).** `abet.carga.subida_por` guarda el usuario de la sesión, y la constancia muestra su correo (valor provisional de D-12). El conjunto de reglas de la carga sale de `CONJUNTO_REGLAS` (BR-PERIODO-02).

Errores, todos sin rastro en la base salvo el 201 de una carga RECHAZADA.

| Código | `detail` |
|---|---|
| 401 | «La sesión venció. Ingrese otra vez.» (propuesta) |
| 403 | «La sección no está a su cargo.» |
| 403 | Una sección que no existe recibe el mismo 403 que una ajena, sin un 404 propio (propuesta, sección 9) |
| 409 | «La sección 410 ya tiene una carga publicada. No se cargó el archivo.», con `carga_publicada` en el corte 2 |
| 409 | «Este archivo ya está publicado en otra sección. No se cargó.» |
| 422 | «No se pudo abrir el archivo. Descárguelo otra vez desde Blackboard.» |
| 422 | «El archivo está protegido con contraseña. Guárdelo sin contraseña y súbalo.» |
| 422 | «Solo se admiten exports de Blackboard en formato .xlsx, .csv o .xls.» |
| 422 | «El contenido del archivo no es un export de Blackboard aunque su nombre termine en .xlsx, .csv o .xls.» |
| 422 | «El archivo trae macros o vínculos externos y no se admite.» |
| 422 | «El contenido del archivo supera el tamaño admitido al descomprimirse.» (propuesta) |
| 422 | «El archivo supera el máximo de 1 MB.» |
| 422 | «El piloto solo admite códigos inventados, de 99000000 a 99999999. Revise la fila 4. No se guardó nada.» |
| 422 | «El archivo no indica su sección. ¿Confirma que es de la sección 410 de 450002 en 2026-2?» (corte 2, con `requiere_confirmacion`) |
| 422 | «La sección confirmada no es la sección elegida. No se guardó nada.» (corte 2) |
| 422 | «La petición no tiene la forma esperada.» (propuesta), sin el campo `archivo` o con un `reemplaza` que no es un entero positivo |
| 422 | «La carrera aún no registra el plan de medición de esta sección.» (propuesta) |
| 500 | «La carga no se completó y no se guardó ningún dato. Intente de nuevo.» |

#### `GET /api/cargas/{carga_id}`: constancia de una carga (BR-R17-10 y BR-ACCESO-08)

Sin cuerpo. Responde 200 con la constancia de la carga. Para una carga PUBLICADA el cuerpo es igual al de la respuesta 201 de la ruta 5, porque los dos salen de la base, y una carga RECHAZADA también tiene constancia, armada desde `abet.carga`, `abet.archivo_origen` y `abet.rechazo_fila`. En PI_DEL_PLAN_AUSENTE y PI_REPETIDO esta constancia nombra el mismo PI que la respuesta 201, en su `mensaje` y en el `pi` de su rechazo, porque `abet.rechazo_fila.pi_id` lo guarda (BR-R17-10). El coordinador la recibe de cualquier sección. Errores 401 y 403 («La sección no está a su cargo.»), también para una carga que no existe (propuesta, sección 9).

#### `GET /api/cargas/{carga_id}/r17.xlsx`: descargar el R-17 (BR-R17-01 a BR-R17-09 y BR-ACCESO-08)

Sin cuerpo. Responde 200 con el libro y estas cabeceras. El tipo y el nombre del archivo los fijan los escenarios, `attachment` y `Cache-Control` son (propuesta), y `X-Content-Type-Options: nosniff`, que impide que el navegador lea el libro como otro tipo, lo aprueba Jefferson el 2026-10-30 (BR-R17-06).

```
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="R017_450002_410_2026-2_PROVISIONAL.xlsx"
Cache-Control: no-store
X-Content-Type-Options: nosniff
```

Reglas y por qué existen.

- Los números salen de `v_r17_por_pi` (ADR-005, BR-R17-02). Con el export que trae el 5 en la fila 3, el bloque II muestra 60,0 % (6 de 10), 60,0 % (6 de 10) y 70,0 % (7 de 10). El denominador de calificados es `n_total - n_sin_evidencia`, que calcula `r17.py`, porque la vista no lo expone (BR-R17-03).
- La tabla de estudiantes sale de las mediciones de la carga, que son las filas de `v_tabla_maestra_pi` de esa sección, ordenadas por PI y fila de origen, y con el mismo export tiene 30 filas sin el código 99000002 (BR-R17-08).
- Solo una carga PUBLICADA produce R-17, porque la vista no ve las demás (BR-R17-01).
- El libro lleva la franja PROVISIONAL y el sufijo `_PROVISIONAL` si y solo si `v_r17_por_pi.provisional` es verdadero, es decir, mientras el conjunto de reglas de la carga no esté APROBADO o no tenga DEFINIDOS NIVEL_ESPERADO, META_LOGRO y TRATO_SIN_EVIDENCIA (BR-R17-05).
- La hoja «Constancia» va al final con los datos de la constancia, los avisos en la forma «PUNTAJE_MAXIMO_DISTINTO en el PI 5.3» y los rechazos en la forma «Fila 3, PI 5.2, NIVEL_FUERA_DE_ESCALA, RECHAZA_FILA», sin el valor leído (BR-R17-09).
- Ni el nombre del archivo ni sus propiedades llevan nombres de personas. El autor y el último autor del libro están vacíos o dicen «ABET_SIS_MED» (BR-R17-06 y BR-R17-07).
- El profesor descarga el R-17 de sus secciones y el coordinador el de cualquier sección (BR-ACCESO-08).
- **Cambio del 2026-11-25 (spec 010, propuesta).** D10 de la hoja «Cursos de Carrera» lleva los nombres de los profesores asignados a la sección, separados por comas, y queda vacía si ninguno tiene nombre. Ninguna ruta ni JSON cambia (AD-76), y el nombre no sale en la hoja «Constancia», en el nombre del archivo ni en las propiedades del libro (BR-R17-07 y BR-R17-14).

Errores 401, 403 («La sección no está a su cargo.», también para una carga que no existe, propuesta de la sección 9), 409 («La carga no está publicada y no tiene R-17.», con el código 409 como propuesta) y 422 («La sección supera las filas de la plantilla del R-17.», propuesta, para una carga de más de seis PI (BR-R17-08), porque la tabla de estudiantes se amplía y no tiene tope).

## 7. Rutas del corte 2

#### `GET /api/cargas?seccion_id={seccion_id}`: cargas al alcance del usuario (US-19, BR-CARGA-20)

Responde 200 con una lista de constancias resumidas, de la más reciente a la más antigua por `iniciada_en` y, a igual hora, por `carga_id`. Sin `seccion_id`, lista las cargas de las secciones que el usuario ve en el periodo vigente, las mismas de la ruta 4 (propuesta). Con `seccion_id`, lista solo las de esa sección, y una sección ajena, o que no existe, responde 403 con «La sección no está a su cargo.», sin ninguna carga. Un `seccion_id` que no es un entero responde 422 con el texto de la sección 3.1. La lista lee el alcance en `app/permisos.py` en cada petición, así que el profesor recibe solo las cargas de sus secciones, también las que reemplaza el coordinador, y el coordinador las de todas las secciones de la carrera.

```jsonc
// Respuesta 200 para coordinacion@example.invalid, con la 410 reemplazada y la 411 publicada (dos de las cargas)
[
  {
    "carga_id": 12,
    "estado": "PUBLICADA",
    "seccion": { "seccion_id": 2, "asignatura": "450002", "numero": "411", "periodo": "2026-2" },
    "nombre_archivo": "export_inventado_411.xlsx",
    "sha256_corto": "<los primeros 12 caracteres de la huella>",
    "filas_leidas": 11,
    "filas_aceptadas": 11,
    "filas_rechazadas": 0,
    "motivo": null,
    "reemplaza_carga_id": null,
    "reemplazada_por": null,
    "subida_por": "docente411@example.invalid",
    "iniciada_en": "2026-11-17T10:20:00.000000-05:00",
    "terminada_en": "2026-11-17T10:20:01.000000-05:00"
  },
  {
    "carga_id": 11,
    "estado": "PUBLICADA",
    "seccion": { "seccion_id": 1, "asignatura": "450002", "numero": "410", "periodo": "2026-2" },
    "nombre_archivo": "sintetico_20262_450002_410.xlsx",
    "sha256_corto": "<los primeros 12 caracteres de la huella>",
    "filas_leidas": 11,
    "filas_aceptadas": 11,
    "filas_rechazadas": 0,
    "motivo": null,
    "reemplaza_carga_id": 10,
    "reemplazada_por": null,
    "subida_por": "docente410@example.invalid",
    "iniciada_en": "2026-11-17T10:15:00.000000-05:00",
    "terminada_en": "2026-11-17T10:15:01.000000-05:00"
  }
]
```

Reglas y por qué existen.

- La lista no trae la huella completa, que vive en la constancia de la ruta 6, sino `sha256_corto`, con sus primeros 12 caracteres, que bastan para reconocer el archivo en P5 (propuesta del nombre).
- `motivo` trae el motivo del RECHAZA_CARGA de una carga RECHAZADA, como SECCION_NO_COINCIDE, y es `null` en las demás, también en la carga RECHAZADA porque ninguna fila se aceptó, que no tiene un motivo único (propuesta). El detalle de cada rechazo está en la constancia.
- `reemplaza_carga_id` y `reemplazada_por` tienen el sentido de la constancia (sección 6), así que P5 marca la carga vigente que reemplaza a otra y la carga REEMPLAZADA con su sucesora.
- Ningún elemento trae nombres de estudiantes, valores leídos ni la ruta local del archivo, porque la base no los guarda (BR-CARGA-17).

La constancia de una carga REEMPLAZADA sigue disponible en la ruta 6 y dice qué carga la reemplaza, pero su R-17 responde 409 con «La carga no está publicada y no tiene R-17.», porque solo una carga PUBLICADA produce R-17 (BR-R17-01).

Errores 401, 403 («La sección no está a su cargo.») y 422 («La petición no tiene la forma esperada.» (propuesta)).

#### `POST /api/secciones/{seccion_id}/cargas?reemplaza={carga_id}`: reemplazar la carga publicada (US-18, BR-CARGA-19)

El mismo cuerpo, el mismo orden y las mismas reglas de la ruta 5, con el parámetro `reemplaza`, que nombra la carga PUBLICADA vigente de la sección. Un `reemplaza` que no es un entero positivo responde 422 con «La petición no tiene la forma esperada.» (propuesta). En una sola transacción, la carga nueva entra EN_CURSO con `reemplaza_carga_id` igual a la anterior, la anterior pasa a REEMPLAZADA y la nueva pasa a PUBLICADA, sin borrar nada. Si la carga nueva queda RECHAZADA, por su estructura, su sección, su periodo o porque no acepta ninguna fila, su `reemplaza_carga_id` queda nulo desde el INSERT, sin un UPDATE de esa columna, y la anterior sigue PUBLICADA, porque `uq_carga_reemplaza` bloquearía el siguiente reemplazo válido. Volver a un export anterior reutiliza su `archivo_id` (BR-CARGA-09).

El profesor reemplaza en su sección y el coordinador en cualquiera de la carrera, sin fecha de cierre mientras D-11 siga abierta. Una sección ajena responde 403 antes de leer el cuerpo, y ninguna carga cambia.

| Caso | Respuesta |
|---|---|
| El archivo nuevo se publica | 201 con la constancia de la carga nueva, en PUBLICADA y con `reemplaza_carga_id` igual a la anterior, que queda REEMPLAZADA |
| El archivo nuevo queda RECHAZADA | 201 con su constancia, en RECHAZADA y con `reemplaza_carga_id` nulo, y la anterior sigue PUBLICADA |
| Es el mismo archivo de la carga publicada | 200 con la constancia de la carga publicada y el campo `"aviso"` con «Es el mismo archivo de la carga publicada. No se reemplazó.» (propuesta), sin escribir nada, también si `reemplaza` nombra otra carga, porque la huella se busca antes que la carga vigente (propuesta) |
| `reemplaza` no es la carga PUBLICADA de la sección, porque ya la reemplazó otra, porque la sección no tiene una carga publicada o porque la carga es de otra sección | 409 con «La carga que pide reemplazar no es la publicada de la sección 410. No se cargó el archivo.» (propuesta), sin escribir nada |
| El archivo nuevo no se abre | 422 con «No se pudo abrir el archivo. La carga publicada no cambió.», sin escribir nada |
| Cualquier otro 409 o 422 de la ruta 5 | El mismo `detail` de la ruta 5, sin escribir nada, y la carga publicada no cambia |

Dos reemplazos a la vez de la misma carga dejan una sola carga nueva PUBLICADA. La transacción que llega segunda choca con `uq_carga_reemplaza`, se deshace entera y responde el 409 de la carga que ya no es la publicada, o el 200 del mismo archivo si las dos subieron el mismo, como las subidas simultáneas de BR-CARGA-10.

#### `POST /api/sesion/codigo`: pedir el código de acceso (US-20, BR-ACCESO-09)

Cuerpo `{ "correo": "..." }`. Responde 202 con `{ "detail": "Si el correo está autorizado, recibirá un código en unos minutos." }` exista o no el correo, esté activo o no, y aunque no tenga forma de correo. Más de 3 pedidos de un mismo correo en 15 minutos reciben la misma respuesta y no envían otro mensaje. El código tiene 6 dígitos, vale 10 minutos, se usa una vez y admite 5 intentos, y la base guarda solo su hash en `acceso.codigo_acceso` (valores provisionales).

Para canjear el código se envía `{ "correo": "...", "codigo": "012304" }` a la ruta 1, `POST /api/sesion` (sección 4). La ruta 1 define la respuesta 200 y los mensajes 401 de ambas formas de ingreso.

## 8. Errores que no son JSON

| Origen | Cuándo | Qué hace el Front |
|---|---|---|
| Vercel, 413 | Cuerpo de más de 4,5 MB, antes de llegar a FastAPI | Muestra «El archivo supera el máximo de 1 MB.» |
| Vercel, 502 o 504 | La función no responde a tiempo | Muestra «El servicio no respondió. Intente de nuevo.» (propuesta) |
| Protección de despliegues | Página HTML de inicio de sesión de Vercel en Preview | Muestra «El servicio no está disponible. Intente de nuevo.» (propuesta, spec 013) |

## 9. Lo que el contrato no cubre todavía

1. **Los textos marcados «(propuesta)».** Ninguna decisión de la spec los fija todavía, aunque algunos ya figuran en un escenario, y las specs vivas los conservan con esa marca hasta que la revisión del contrato los confirme.
2. **Las respuestas de los códigos 403 y 404 para un recurso ajeno.** La propuesta es 403 para un recurso que existe fuera del alcance. El Back del corte 1 responde también el mismo 403 «La sección no está a su cargo.» a una sección o una carga que no existe, porque un 404 distinto revelaría qué identificadores existen y `app/permisos.py` ya responde el mismo no (propuesta). La decisión queda para Jefferson, y si la revierte, la API vuelve al 404 y P3 y P4 ofrecen volver a P2.
3. **Una ruta de salud** (`/api/salud`) para la prueba de humo y el monitoreo, que ninguna historia pide.
4. **Los nombres de los esquemas Pydantic**, que se fijan con el código.
5. **El plazo del reemplazo (D-11).** Quién reemplaza está decidido para el corte 2, y hasta cuándo sigue abierto.
6. **Lo que la ruta 12 deja para después**, en su sección 12.3, con las decisiones D-32 a D-34 de la spec 004.

## 10. Cómo verificar este documento

Cuando exista el Back, cada ruta de la tabla 2 debe aparecer en el esquema OpenAPI que publica FastAPI. Las rutas 17 y 18 entran en esta comprobación desde la fase de contrato de la spec 008 (T011, 2026-11-23), y cada una aparece en el esquema cuando llega su código (T038 y T033 del Back). Las rutas 20 y 21 de la spec 009 entran desde el 2026-11-24 (T011 de esa spec) y aparecen en el esquema con su código (T021 y T022 del Back), con 11 y 12 caminos. Las rutas 13 a 16 de la spec 005 entran el mismo día (T011 de la spec 005) y suman cuatro caminos, `/api/cargas/{carga_id}/indicadores`, `/api/cargas/{carga_id}/mejora`, `/api/cargas/{carga_id}/mejora/borrador` y `/api/cargas/{carga_id}/mejora/declaracion`, que aparecen en el esquema con su código (T031 y T032 del Back). La ruta 19 de la spec 012 entra el 2026-12-02 (T011 de esa spec), suma el camino `/api/resumen-curso/r17.zip` y aparece en el esquema con su código (T023 del Back). Las rutas 23 a 25 de la spec 011 entraron el 2026-12-07 (T011 de esa spec) y se retiran el 2026-12-09 antes de publicarse, sin llegar al esquema. La ruta 28 de la enmienda entra el 2026-12-09 y suma el camino `/api/tablero`, que aparece en el esquema con su código del Back. Las rutas 26 y 27 de la spec 018 entran el 2026-12-09 y suman los caminos `/api/activacion/consulta` y `/api/activacion`, que aparecen en el esquema con su código del Back. Los escenarios de la spec 018 entran a la tupla `carpetas` de la segunda comprobación cuando el Back cree su carpeta de aceptación, y mientras tanto los mensajes de la sección 21 llevan la marca «(propuesta)», que la comprobación no exige.

```bash
# Esperado: 5 caminos en el corte 1 (las 7 rutas, porque /api/sesion reúne tres métodos), 6 con el corte 2
# sin US-20 (suma /api/cargas, porque el reemplazo usa el camino de la ruta 5), 7 con la ruta 12 de la spec 004
# (suma /api/resultados), 8 con la ruta 18 de la spec 008 (suma /api/periodos), 9 con la ruta 17 de las
# specs 007 y 008 (suma /api/avance) y 10 cuando llegue /api/sesion/codigo, sin caminos que este documento
# no describa. Las rutas 13 a 16 de la spec 005 suman cuatro caminos con su código (T031 y T032 del Back).
# La ruta 19 de la spec 012 suma /api/resumen-curso/r17.zip con su código (T023 del Back).
# La ruta 22 de la spec 016 suma /api/resumen-curso/r18.xlsx con su código (T033 del Back).
# Las rutas 23 a 25 de la spec 011 se retiran antes de publicarse y no suman caminos.
# La ruta 28 de la spec 011 suma /api/tablero con su código del Back.
# La spec 017 no suma caminos, porque solo cambia las rutas 14 a 16.
# La spec 018 suma /api/activacion/consulta y /api/activacion con su código del Back, sin sesión.
# La spec 022 suma /api/r18, /api/r18/borrador y /api/r18/declaracion con su código del Back, con sesión.
# La spec 027 suma /api/secciones/{seccion_id}/trabajos y /api/secciones/{seccion_id}/trabajos/revision con su
# código del Back, con sesión.
curl -s "$URL_FRONT/api/openapi.json" | python -c "import json,sys; print('\n'.join(sorted(json.load(sys.stdin)['paths'])))"
```

Los mensajes literales de este contrato y los de los escenarios de las specs 001, 003, 004, 005, 008, 012, 016, 017, 022 y 027 coinciden en los dos sentidos. La comprobación corre desde la carpeta que contiene los dos repositorios, y las variables `BACK` y `FRONT` cambian sus rutas si viven en otro lugar.

```bash
# Esperado: «0 mensajes del contrato sin escenario» y «0 mensajes de los escenarios sin contrato».
# Un mensaje del contrato es un texto entre «» que termina en punto o en signo de pregunta y que no
# lleva «propuesta» justo después. Uno de los escenarios es el texto que sigue a detail, mensaje o
# aviso, el del cuerpo {"detail": ...} y la columna mensaje de las tablas de Ejemplos. Los mensajes
# del contrato salen solo de los textos entre «», así que la comprobación no lee los ejemplos JSON,
# cuyos textos van entre comillas rectas. En el otro sentido, cada texto de los escenarios se busca
# en el documento entero.
BACK="${BACK:-ABET-ULIMA-Back}" FRONT="${FRONT:-ABET-ULIMA-Front}" python3 -I - <<'PY'
import os
import pathlib
import re

contrato = pathlib.Path(os.environ["FRONT"], "docs/03-api/contrato.md").read_text(encoding="utf-8")
carpetas = [pathlib.Path(os.environ["BACK"], "specs", c, "aceptacion")
            for c in ("001-mvp-carga-r17", "003-exports-blackboard", "004-reportes-docente",
                      "005-oportunidades-de-mejora", "008-ciclo-quimica-industrial", "012-zip-r17-coordinacion",
                      "016-r18-y-doble-rol", "017-clasificacion-y-sintesis", "022-r18-oficial",
                      "027-trabajos-de-los-alumnos")]
escenarios = "\n".join(p.read_text(encoding="utf-8") for c in carpetas for p in sorted(c.glob("*.feature")))

del_contrato = {
    m.group(1)
    for m in re.finditer(r"«([^»]+?[.?])»(?=(.{0,14}))", contrato, flags=re.S)
    if "propuesta" not in m.group(2)
}
de_escenarios = set(re.findall(r'(?:detail|mensaje|aviso) "([^"<>]+?)"', escenarios))
de_escenarios |= set(re.findall(r'"detail": "([^"<>]+?)"', escenarios))
columna = None
for linea in escenarios.splitlines():
    limpia = linea.strip()
    if not limpia.startswith("|"):
        columna = None
        continue
    celdas = [c.strip() for c in limpia.strip("|").split("|")]
    if columna is None:
        columna = celdas.index("mensaje") if "mensaje" in celdas else -1
    elif columna >= 0:
        de_escenarios.add(celdas[columna])

faltan = sorted(t for t in del_contrato if t not in escenarios)
sobran = sorted(t for t in de_escenarios if t not in contrato)
print(f"{len(faltan)} mensajes del contrato sin escenario")
for texto in faltan:
    print("  -", texto)
print(f"{len(sobran)} mensajes de los escenarios sin contrato")
for texto in sobran:
    print("  -", texto)
PY
```

## 12. Rutas de la spec 004, logros por SO

> **Estado 2026-11-18.** Forma definitiva de la ruta 12 de la spec 004 del Back (`specs/004-reportes-docente/`), que Jefferson aprueba en el chat el 2026-11-18 con J-21 a J-28, escrita antes de su código en la rama `feat/004-reportes-docente` (T011). Sus reglas son BR-RESULTADOS-01 a BR-RESULTADOS-11 de `specs/features/resultados/resultados.spec.md` y BR-ACCESO-10. La sección 11 queda para las rutas de la spec 002 de Capstone, que esperan su aprobación en la rama `docs/002-capstone`, y por eso esta ruta lleva el número 12.

### 12.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Corte |
|---|---|---|---|---|---|---|---|---|
| 12 | GET | `/api/resultados?periodo=2026-2` | Sí | 200 | Devuelve los logros por resultado del estudiante (student outcome, SO) y por indicador de desempeño (performance indicator, PI) de las secciones al alcance del usuario | US-37 a US-44 (spec 004) | BR-RESULTADOS-01 a BR-RESULTADOS-11, BR-ACCESO-07 y BR-ACCESO-10 | spec 004 |

### 12.2 `GET /api/resultados?periodo=2026-2`: logros por SO de las secciones al alcance (BR-RESULTADOS-01 a BR-RESULTADOS-11)

Sin cuerpo y sin identificadores de sección ni de carga (J-23 de la spec 004). Sin `periodo`, la ruta usa `PERIODO_VIGENTE`, y un `seccion_id` u otro parámetro que la ruta no declara deja la respuesta igual. La pantalla P6 «Mis logros por Student Outcome (SO)» (propuesta) es la única que la consume.

```jsonc
// Respuesta 200 recortada para docente.varias@example.invalid, con la 412 de 450002 publicada y la 410 de
// 450010 sin carga. Los identificadores son de ejemplo y salen siempre de la API, y las descripciones del SO se
// recortan aquí con «…».
{
  "periodo": "2026-2",
  "so": [
    { "numero": 2, "descripcion": "Habilidad para aplicar diseños de ingeniería …" },
    { "numero": 5, "descripcion": "Habilidad para trabajar efectivamente en un equipo …" }
  ],
  "secciones": [
    {
      "seccion_id": 3,
      "asignatura": { "codigo": "450002", "nombre": "Principios de Ingeniería Sostenible" },
      "numero": "412",
      "estado": "PUBLICADA",
      "carga_id": 9,
      "pi": ["5.1", "5.2", "5.3"],
      "conjunto_reglas": "R-2026-BORRADOR",
      "conjunto_reglas_estado": "BORRADOR",
      "parametros_pendientes": ["TRATO_SIN_EVIDENCIA", "CORTE_ROJO", "CONVERSION_NIVEL_0_1"],
      "provisional": true,
      "indicadores": [
        {
          "so": 5, "pi": "5.1", "instrumento": "Trabajo Integrador", "nivel_esperado": 3,
          "estudiantes_por_nivel": [1, 1, 5, 4], "logrados": 9, "calificados": 11, "sin_evidencia": 0, "total": 11,
          "pct_sobre_calificados": 81.8, "pct_sobre_total": 81.8, "meta_pct": 80.0, "en_meta": true,
          "alumnos_para_la_meta": 9, "faltan_para_la_meta": 0, "pasa_la_meta_por": 0
        }
      ]
    },
    {
      "seccion_id": 4,
      "asignatura": { "codigo": "450010", "nombre": "Gestión Sostenible de Residuos" },
      "numero": "410",
      "estado": "SIN_CARGA",
      "carga_id": null,
      "pi": ["2.1", "2.2", "5.1"],
      "conjunto_reglas": null,
      "conjunto_reglas_estado": null,
      "parametros_pendientes": null,
      "provisional": null,
      "indicadores": []
    }
  ]
}
```

Reglas y por qué existen.

- El alcance sale solo de `app/permisos.secciones_visibles()`, el único dueño de la regla de visibilidad (BR-ACCESO-07). El profesor recibe las secciones de `acceso.docente_seccion` y el coordinador todas las de la carrera, sin filas propias. La ruta no recibe identificadores, así que no tiene un caso 403 propio (BR-RESULTADOS-02).
- Cada router con datos exige la sesión, y una prueba recorre las rutas registradas con una lista cerrada de rutas públicas (BR-ACCESO-10 y J-25).
- Las cifras salen de `abet.v_r17_por_pi` por el `carga_id` de la carga PUBLICADA de cada sección, en una sola instantánea, y son las del bloque II del R-17 de esa carga (ADR-008, invariante 1). `estudiantes_por_nivel` son `n_nivel_1` a `n_nivel_4`, `logrados` es `n_esperado_o_superior`, `calificados` es `n_total` menos `n_sin_evidencia`, `pct_sobre_calificados` es `pct_logro_sobre_calificados`, `pct_sobre_total` es `pct_logro_sobre_total_con_sin_evidencia` y `meta_pct` es `meta_logro_pct` (BR-RESULTADOS-03).
- El SO, su descripción, el PI y el instrumento salen del plan de la carga, y `instrumento` es `null` cuando el plan no lo define (BR-RESULTADOS-04).
- Los porcentajes y la meta viajan como números JSON de un decimal, y un nulo de la vista viaja como `null`, nunca como 0. Un PI sin calificaciones trae `pct_sobre_calificados` y `en_meta` en `null` aunque `pct_sobre_total` valga 0.0 (BR-RESULTADOS-05).
- `en_meta` es verdadero si `pct_sobre_calificados` es mayor o igual que `meta_pct`, falso si es menor y nulo si falta alguno, con la misma función del plan de acción del R-17. El Front no compara cifras (BR-RESULTADOS-06).
- Las secciones van por código de asignatura y número de sección, nunca por resultado, y los indicadores por número de SO y número de PI, así que el 5.10 va después del 5.2. `so` trae una vez cada SO que mide el plan de alguna sección de la respuesta.
- Una sección sin carga PUBLICADA llega con `estado` «SIN_CARGA», `carga_id` nulo, los PI de su plan en `pi` e `indicadores` vacío, también si sus cargas están todas RECHAZADAS (BR-RESULTADOS-07).
- La marca provisional va por sección, con los campos y el orden del conjunto de reglas de la constancia (BR-R17-10 y BR-RESULTADOS-08). Una sección sin carga los trae en `null`.
- Cambio del 2026-12-06 (spec 015, J-96). Cada indicador trae `alumnos_para_la_meta`, el menor número de alumnos cuyo `ROUND(100 × n / calificados, 1)` llega a `meta_pct`, `faltan_para_la_meta`, que es lo que le faltó a la sección o 0, y `pasa_la_meta_por`, que es por cuánto la pasó o 0. Las tres son enteros, las calcula una función pura del Back junto a la de `en_meta`, con el `Decimal` de la vista y el redondeo de `numeric`, y son `null` si y solo si `en_meta` es `null` (BR-RESULTADOS-20). El Front no las compara ni las redondea, y con ellas P4 y P6 escriben la misma frase de alumnos (BR-RESULTADOS-21).
- La respuesta trae solo las claves del ejemplo. Ninguna parte trae `subida_por`, `nombre_archivo`, `sha256`, `trato_sin_evidencia` ni `pct_logro_segun_regla`, ni un correo, un código o un nombre de estudiante (BR-RESULTADOS-09). Lleva `Cache-Control: no-store`, como toda `/api`.

Errores 401 con «La sesión venció. Ingrese otra vez.» (propuesta), sin cookie, con la sesión vencida o con el usuario dado de baja, y 422 con «El periodo no tiene la forma AAAA-C.» (propuesta). Un periodo bien formado sin secciones del usuario responde 200 con `so` y `secciones` vacíos.

### 12.3 Lo que esta sección no cubre

1. **El consolidado de varias secciones y una cifra por SO**, que esperan a D-32 de la spec 004.
2. **El agregado del curso o de la carrera junto al resultado del profesor**, que espera a D-33.
3. **La descripción del instrumento de medición**, que espera a D-34 y a J-27.
4. **La paginación.** La ruta no pagina, y la spec 004 fija un techo de prueba de 150 secciones para el coordinador, con respuesta en menos de 1 s sin el arranque en frío de Neon (SC-005 de la spec 004).

## 13. Rutas de la spec 005, oportunidades de mejora y buenas prácticas por indicador

> **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** Jefferson aprueba en el chat el 2026-11-21 el alcance del cambio de la spec 005 del Back (`specs/005-oportunidades-de-mejora/`, Clarification «Session 2026-11-21»), y esta sección lo traslada al contrato. El profesor ya no declara un par de textos por carga. Registra una causa y una acción en cada indicador de desempeño (performance indicator, PI) con calificaciones. El sistema rotula ese registro como oportunidad de mejora (OM) o como buena práctica (BP) según el semáforo, como piden la secretaría académica de Ingeniería Ambiental y el equipo del proyecto en sus correos del 19 y el 20 de noviembre. Las rutas 13 a 16 conservan su número y su camino, y cambian sus campos. La tarea T011 del 2026-11-24 deja definitivos sus caminos, sus campos y sus códigos, y el Back y el Front los construyen en sus ramas `feat/005-oportunidades-de-mejora`. **Estado 2026-11-18.** La spec 005 se aprueba con un texto por carga para cada recuadro, A y B, y la tabla resumen de la sección 2 y la sección 10 no cambian hasta su tarea T011.

### 13.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Corte |
|---|---|---|---|---|---|---|---|---|
| 13 | GET | `/api/cargas/{carga_id}/indicadores` | Sí | 200 | Devuelve, por PI de una carga publicada, los conteos por nivel, el logro, la meta, el semáforo, el hallazgo, el tipo de registro y qué mide el PI | US-45, US-46 y US-241 (spec 021) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |
| 14 | GET | `/api/cargas/{carga_id}/mejora` | Sí | 200 | Devuelve la declaración vigente y el borrador, con un elemento por PI, y quién puede editar | US-47, US-48 y US-54 | BR-MEJORA-NN (propuesta) y BR-ACCESO-07 | spec 005 |
| 15 | PUT | `/api/cargas/{carga_id}/mejora/borrador` | Sí | 200 | Guarda el borrador de la causa y la acción de cada PI, con una sola versión por carga | US-47, US-48 y US-53 | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |
| 16 | POST | `/api/cargas/{carga_id}/mejora/declaracion` | Sí | 201 | Declara una versión exacta del borrador, completa en cada PI con calificaciones, y esa declaración alimenta el R-17 | US-47 y US-49 a US-53 | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |

Los caminos, los campos y los códigos de esta sección son definitivos desde T011, y los textos marcados «(propuesta)» siguen como propuestas hasta que la revisión del contrato los confirme. Sus decisiones son J-29 a J-41 de Jefferson y D-35 a D-43 de la carrera. Las de la carrera que trae el cambio son D-39 (el semáforo fija el tipo de registro, uno por PI), D-40 (un PI sin dato no exige registro), D-41 (las OM y las BP van en los recuadros A y B del R-17, un párrafo por PI), D-42 (el responsable, el plazo y los estados Revisado y Aprobado quedan para el R-18) y D-43 (el nombre estándar de la actividad de Blackboard). Las de Jefferson son J-38 (cuatro tablas en V1_12), J-39 (tope de 800 caracteres por campo), J-40 (la declaración guarda la foto del logro, la meta y el semáforo) y J-41 (el orden de construcción).

Reglas comunes a las cuatro rutas.

- Cada ruta exige la sesión y responde con `Cache-Control: no-store`, como toda `/api`. Ninguna respuesta trae códigos, nombres ni correos de estudiantes (US-53). La regla vale para las rutas 13 a 16, y la única ruta que trae códigos es la 32 de la spec 027, con la excepción fechada del 2026-12-18 de la sección 25.5.
- El alcance de la lectura sale de `puede_leer()`, así que el profesor lo recibe de sus secciones y el coordinador de cualquiera. La escritura (rutas 15 y 16) sale de una función propia, `puede_declarar()` de `app/permisos.py`, que admite solo al profesor asignado a la sección (J-33).
- Las rutas con cuerpo (15 y 16) responden en el orden 401, 403, 422 y 409. El Back lee el cuerpo a mano después de comprobar el alcance y exige JSON, de modo que un usuario sin permiso recibe 403 aunque su cuerpo no sea JSON (AD-23). Un cuerpo que no es JSON recibe 422 con «La petición no tiene la forma esperada.» (propuesta).
- Un PI se nombra en todas las rutas por su código, como `"5.2"`, el mismo de la ruta 12. Los PI de una carga son los de `abet.carga_columna`, y los indicadores van siempre por número de SO y número de PI.
- `tipo` y `tipo_registro` valen OPORTUNIDAD_MEJORA o BUENA_PRACTICA, y nulo en un PI SIN_DATO. El Front los muestra y nunca los calcula. En la ruta 15 copia en `tipo` el `tipo_registro` de la ruta 13, y el Back rechaza un tipo distinto del que fija el semáforo (D-39).
- El cuerpo no lleva responsable, plazo ni estado, que quedan para el R-18 y los coordinadores de curso y de área (D-42). Las rutas 15 y 16 rechazan con 422 cualquier clave que esta sección no nombre.
- Una carga que no existe recibe el mismo 403 que una ajena, como en la sección 9. El 403 dice «La sección no está a su cargo.». El 401 dice «La sesión venció. Ingrese otra vez.» (propuesta), igual que en las demás rutas.
- Las cuatro rutas entran en la prueba que recorre las rutas registradas con su lista cerrada de rutas públicas (BR-ACCESO-10, propuesta).

### 13.2 `GET /api/cargas/{carga_id}/indicadores`: cifras, semáforo, hallazgo y tipo de registro de una carga

Sin cuerpo. Alcance de `puede_leer()`, una sola instantánea de `abet.v_r17_por_pi` y `Cache-Control: no-store`. La única pantalla que la consume es P4, solo para una carga PUBLICADA, y J-41 la pone primera en el orden de construcción, junto con P4 por indicador.

```jsonc
// Respuesta 200 recortada para docente.varias@example.invalid, con la 412 de 450002 publicada y el conjunto
// R-2026-BORRADOR (cambio del 2026-11-21; con las cifras de la meta y los conteos de rechazos, del 2026-12-06; y con
// descripcion_pi, del 2026-12-10).
// El carga_id es de ejemplo y sale siempre de la API.
// El instrumento de 5.2 y 5.3 se abrevia con «…».
{
  "carga_id": 9,
  "estado": "PUBLICADA",
  "provisional": true,
  "conjunto_reglas": "R-2026-BORRADOR",
  "conjunto_reglas_estado": "BORRADOR",
  "parametros_pendientes": ["CONVERSION_NIVEL_0_1", "CORTE_ROJO", "TRATO_SIN_EVIDENCIA"],
  "meta_pct": 80.0,
  "corte_rojo_pct": null,
  "alumnos_rechazados_por_nota": 0,
  "filas_rechazadas_por_codigo": 0,
  "indicadores": [
    {
      "so": 5, "pi": "5.1", "instrumento": "Trabajo Integrador", "nivel_esperado": 3,
      "estudiantes_por_nivel": [1, 1, 5, 4], "logrados": 9, "calificados": 11, "sin_evidencia": 0, "total": 11,
      "pct_sobre_calificados": 81.8, "pct_sobre_total": 81.8, "meta_pct": 80.0, "en_meta": true, "semaforo": "VERDE",
      "hallazgo": "5.1: 81,8 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.", "tipo_registro": "BUENA_PRACTICA",
      "alumnos_para_la_meta": 9, "faltan_para_la_meta": 0, "pasa_la_meta_por": 0,
      "descripcion_pi": "Contribuye al cumplimiento de tareas y metas del equipo"
    },
    {
      "so": 5, "pi": "5.2", "instrumento": "…", "nivel_esperado": 3,
      "estudiantes_por_nivel": [2, 3, 4, 2], "logrados": 6, "calificados": 11, "sin_evidencia": 0, "total": 11,
      "pct_sobre_calificados": 54.5, "pct_sobre_total": 54.5, "meta_pct": 80.0, "en_meta": false, "semaforo": "ROJO",
      "hallazgo": "5.2: 54,5 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.", "tipo_registro": "OPORTUNIDAD_MEJORA",
      "alumnos_para_la_meta": 9, "faltan_para_la_meta": 3, "pasa_la_meta_por": 0,
      "descripcion_pi": "Participa en la planificación y organización del trabajo para el logro de objetivos"
    },
    {
      "so": 5, "pi": "5.3", "instrumento": "…", "nivel_esperado": 3,
      "estudiantes_por_nivel": [0, 1, 4, 6], "logrados": 10, "calificados": 11, "sin_evidencia": 0, "total": 11,
      "pct_sobre_calificados": 90.9, "pct_sobre_total": 90.9, "meta_pct": 80.0, "en_meta": true, "semaforo": "VERDE",
      "hallazgo": "5.3: 90,9 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.", "tipo_registro": "BUENA_PRACTICA",
      "alumnos_para_la_meta": 9, "faltan_para_la_meta": 0, "pasa_la_meta_por": 1,
      "descripcion_pi": "Favorece un entorno colaborativo e inclusivo y ejerce liderazgo compartido cuando corresponde"
    }
  ]
}
```

Con la 410 de 450002 y el export correcto, la misma ruta trae los tres PI en ROJO, con 63,6 %, 63,6 % y 72,7 %, y los tres con `tipo_registro` OPORTUNIDAD_MEJORA. El hallazgo de 5.2 es entonces «5.2: 63,6 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.» (propuesta).

Reglas y por qué existen.

- Las claves de cada indicador son las de la ruta 12 (sección 12.2) más `semaforo`, `hallazgo`, `tipo_registro` y, desde el cambio del 2026-12-10, `descripcion_pi`, y las cifras son las del bloque II y de la tabla K28:Q31 del R-17 de la misma carga. El logro es `round(100 × E, 1)` de su fila, la meta es `round(100 × G, 1)` y el porcentaje sobre el total es `round(100 × Q, 1)`. La ruta lee una sola instantánea.
- `semaforo` lo decide una función pura del Back, junto a la función de la meta de la spec 004 (J-29). Vale SIN_DATO si falta el logro o la meta, VERDE si `en_meta` es verdadero, AMBAR si `corte_rojo_pct` está definido y el logro es mayor o igual que el corte y menor que la meta, y ROJO en los demás casos. Así VERDE coincide con «En la meta» de P6 y ROJO o AMBAR con «El indicador aún no alcanza …» de la hoja del R-17.
- `tipo_registro` lo decide `tipo_de_registro()`, otra función pura de `abet_carga/resultados.py`, junto a la del semáforo (D-39). VERDE da BUENA_PRACTICA, AMBAR y ROJO dan OPORTUNIDAD_MEJORA y SIN_DATO da nulo, porque un PI sin dato no exige registro (D-40). Un PI que alcanza o supera la meta también lleva su análisis, como pide la secretaría académica de Ingeniería Ambiental con la frase «incluso cuando se supera el valor de referencia, deberíamos hacer el análisis de causas hasta llegar a la BP», que propone cerrar D-36.
- `hallazgo` es una frase automática del Back, armada con el logro sobre calificados y la meta de la misma fila, con coma decimal y un decimal, como «5.2: 63,6 % de alumnos en nivel Satisfactorio o más. Meta 80,0 %.» (propuesta). Un PI SIN_DATO sin calificaciones trae un hallazgo sin cifras, «5.3: sin calificaciones en esta carga.» (propuesta), y un conjunto sin META_LOGRO o sin NIVEL_ESPERADO definido trae «5.1: el conjunto de reglas no define la meta o el nivel esperado.» (propuesta). El Front copia el hallazgo sin cambios.
- `corte_rojo_pct` es nulo mientras CORTE_ROJO siga PENDIENTE en R-2026-BORRADOR, y entonces el piloto muestra VERDE, ROJO o SIN_DATO. Con R-PRUEBA-SEMAFORO, un conjunto de prueba con CORTE_ROJO 0,75, la misma respuesta trae `corte_rojo_pct` igual a 75.0 y el ámbar aparece (D-35), con OPORTUNIDAD_MEJORA como tipo.
- Un PI sin ninguna calificación trae `pct_sobre_calificados` nulo, `pct_sobre_total` igual a 0.0, SIN_DATO y `tipo_registro` nulo, nunca ROJO. Con NIVEL_ESPERADO o META_LOGRO sin DEFINIR, cada indicador trae SIN_DATO y la ruta responde 200 y no 500.
- Cambio del 2026-12-06 (spec 015, J-96). Cada indicador trae además `alumnos_para_la_meta`, `faltan_para_la_meta` y `pasa_la_meta_por`, con los mismos valores que la ruta 12 (sección 12.2 y BR-RESULTADOS-20).
- Cambio del 2026-12-06 (spec 015, J-95). La cabecera trae `alumnos_rechazados_por_nota` y `filas_rechazadas_por_codigo`, dos enteros por carga y no por PI, contados con `COUNT(DISTINCT fila_origen)` sobre `abet.rechazo_fila` de la carga con efecto RECHAZA_FILA en la misma instantánea. La primera cuenta los motivos NIVEL_FUERA_DE_ESCALA y NIVEL_NO_NUMERICO, y desde el 2026-12-10 (spec 023, BR-MEJORA-15) también NIVEL_VACIO, cuyas filas tienen un código válido y único y son alumnos que faltan, y la segunda CODIGO_VACIO, CODIGO_INVALIDO y CODIGO_DUPLICADO, que P4 nombra como filas porque una fila vacía entre datos o la segunda aparición de un alumno también las dan (BR-MEJORA-15). Con `export_inventado_410_con_error.xlsx` publicado, la cabecera trae 1 y 0. La cabecera trae solo las once claves del ejemplo.
- Cambio del 2026-12-10 (spec 021, BR-MEJORA-26). Cada indicador trae además `descripcion_pi`, el texto de `abet.pi.descripcion` del PI en el catálogo de la carrera de la carga, leído en la misma instantánea con el plan de la carga. El código 6.1 tiene un texto en AMB-2026 y otro en IND-2026, así que la 701 de 5643 trae el de Industrial. P4 lo muestra bajo el título de cada PI y lo trata como opcional, porque un Back anterior no lo envía (FR-111 y FR-112 de la spec 021). Cada indicador trae entonces 20 claves.
- La respuesta no trae `subida_por`, `nombre_archivo`, `sha256` ni ningún código, nombre o correo de estudiante, y los conteos nuevos no traen números de fila.

Errores 401, 403 («La sección no está a su cargo.»), también para una carga que no existe, y 409 con «La carga no está publicada y no tiene semáforo.» (propuesta) para una carga RECHAZADA o REEMPLAZADA. La ruta no tiene cuerpo ni parámetros, así que no responde 422.

### 13.3 `GET /api/cargas/{carga_id}/mejora`: declaración y borrador por indicador

**Cambio del 2026-12-08 (spec 017, propuesta).** La respuesta suma la clave `categorias` con el catálogo de cuatro categorías y, en cada elemento de `borrador.indicadores` y de `declaracion.indicadores`, las listas `categorias_causa` y `categorias_accion`, vacías en toda declaración anterior a V1_17. Un Back anterior no manda `categorias`, y P4 no muestra casillas. La sección 20.3 lo describe.

Sin cuerpo. Alcance de `puede_leer()`, con `puede_editar` verdadero solo para el profesor asignado a la sección. P4 la pide al abrirse, para llenar la sección «Análisis por indicador» y para decidir si ofrece el R-17.

```jsonc
// Respuesta 200 para docente.varias@example.invalid con la 412 de 450002 declarada y sin cambios posteriores
// (cambio del 2026-11-21). Los textos son inventados y las fechas son de ejemplo.
{
  "declaracion": {
    "declarada_en": "2026-11-21T15:10:00-05:00",
    "indicadores": [
      {
        "pi": "5.1", "tipo": "BUENA_PRACTICA", "estado": "PROPUESTA",
        "causa": "Los equipos revisan un caso resuelto antes de la entrega.",
        "accion": "Mantener el caso resuelto y compartirlo con las otras secciones del curso."
      },
      {
        "pi": "5.2", "tipo": "OPORTUNIDAD_MEJORA", "estado": "PROPUESTA",
        "causa": "La entrega coincide con la semana de parciales.",
        "accion": "Mover la entrega a la semana 10 y revisar el avance en clase."
      },
      {
        "pi": "5.3", "tipo": "BUENA_PRACTICA", "estado": "PROPUESTA",
        "causa": "La rúbrica se explica con ejemplos en la semana 8.",
        "accion": "Repetir la explicación de la rúbrica con ejemplos en el ciclo siguiente."
      }
    ]
  },
  "borrador": {
    "version": 3,
    "actualizado_en": "2026-11-21T15:09:00-05:00",
    "indicadores": [
      { "pi": "5.1", "tipo": "BUENA_PRACTICA", "causa": "Los equipos revisan un caso resuelto antes de la entrega.", "accion": "Mantener el caso resuelto y compartirlo con las otras secciones del curso." },
      { "pi": "5.2", "tipo": "OPORTUNIDAD_MEJORA", "causa": "La entrega coincide con la semana de parciales.", "accion": "Mover la entrega a la semana 10 y revisar el avance en clase." },
      { "pi": "5.3", "tipo": "BUENA_PRACTICA", "causa": "La rúbrica se explica con ejemplos en la semana 8.", "accion": "Repetir la explicación de la rúbrica con ejemplos en el ciclo siguiente." }
    ]
  },
  "borrador_pendiente": false,
  "heredado_de": null,
  "puede_editar": true,
  "tope_por_campo": 800
}
```

Reglas y por qué existen.

- `tope_por_campo` (cambio del 2026-12-08) es un entero con los caracteres por campo, en puntos de código, que siempre caben en el R-17 con los PI de esa carga. Vale 561 con 6 PI con calificaciones, 748 con 5 y 800 con 4 o menos. Un PI sin calificaciones ocupa una línea en cada recuadro y puede bajar el tope un escalón, así que 5 PI con calificaciones y 1 sin ellas dan 561, y 4 con calificaciones y 2 sin ellas dan 748. El tope supone textos sin saltos de línea, y cada salto ocupa un renglón, de modo que un texto por debajo del tope con muchos saltos puede recibir el 422 NO_CABE de la sección 13.5. P4 lo usa para el contador de cada campo y para bloquear el guardado, y si la respuesta no lo trae cuenta contra 800. La ruta lo trae también para el coordinador.
- Una carga sin texto responde 200 con `declaracion` nulo, `borrador` nulo y `puede_editar` verdadero para su profesor. P4 arma entonces, con la respuesta de la ruta 13, un bloque vacío por cada PI que lleva registro y un bloque con solo el hallazgo por cada PI SIN_DATO.
- `borrador.indicadores` trae un elemento por cada PI que lleva registro, con `causa` o `accion` nulos si el profesor todavía no los escribe, y su `tipo` es el `tipo_registro` vigente de la ruta 13. Un PI SIN_DATO no lleva registro (D-40), así que no tiene elemento en el borrador.
- La declaración vigente de una carga es la última fila de `abet.mejora_declaracion`, que la aplicación solo inserta, con sus filas de `abet.mejora_declaracion_pi`, una por PI con calificaciones (J-30 y J-38). `declaracion.indicadores` trae el `tipo` guardado al declarar, que no cambia aunque cambie después la meta del conjunto de reglas (J-40). Un PI SIN_DATO no tiene fila ni elemento.
- `estado` vale PROPUESTA en cada indicador declarado. La ruta lo deriva de que exista la declaración vigente y no lo guarda, y el borrador no lo trae. Los estados Revisado y Aprobado, con su responsable y su plazo, quedan para el R-18 y los coordinadores de curso y de área (D-42).
- `borrador_pendiente` es verdadero si existe un borrador posterior a esa declaración. Mientras tanto la declaración anterior sigue vigente y el R-17 sigue saliendo con ella (D-37).
- El coordinador lee la declaración y nunca recibe el texto del borrador. Su respuesta trae `borrador` nulo y `puede_editar` falso, también si el profesor solo guardó un borrador.
- La herencia de US-54 ocurre al leer, sin escribir, y va por PI. Si la carga nueva no tiene borrador ni declaración, `borrador` trae la causa y la acción de la declaración vigente de la carga que reemplaza o, si esa carga no tiene declaración, las de su borrador. Solo las trae para los PI que la carga nueva también reconoce, con `version` igual a 0 y `heredado_de` igual al `carga_id` de origen. El `tipo` de cada PI sale del semáforo de la carga nueva. Sin texto anterior, `borrador` queda nulo y `heredado_de` nulo. El texto se guarda en la carga nueva con el primer PUT de la ruta 15, y el coordinador no ve el texto heredado.
- Una carga RECHAZADA o REEMPLAZADA se puede leer. Su escritura no se admite (rutas 15 y 16).

Errores 401 y 403 («La sección no está a su cargo.»), también para una carga que no existe.

### 13.4 `PUT /api/cargas/{carga_id}/mejora/borrador`: guardar el borrador por indicador

**Cambio del 2026-12-08 (spec 017, propuesta).** Cada elemento de `indicadores` admite las claves opcionales `categorias_causa` y `categorias_accion`, y la ruta suma dos 422, «La categoría no pertenece al catálogo.» y «Cada categoría va una sola vez en cada lista.», con su lugar en el orden de los errores. La sección 20.4 lo describe.

Cuerpo JSON con `version`, la que la persona leyó, e `indicadores`, un arreglo con un elemento por PI que lleva `pi`, `tipo`, `causa` y `accion`. `causa` y `accion` son opcionales para admitir un borrador parcial. `tipo` copia el `tipo_registro` de la ruta 13, porque lo fija el sistema con el semáforo, y el Back comprueba que coincida. Escribe solo el profesor asignado, por `puede_declarar()`.

```jsonc
// PUT con solo la causa de 5.2 y version 0 (cambio del 2026-11-21).
{
  "version": 0,
  "indicadores": [
    { "pi": "5.2", "tipo": "OPORTUNIDAD_MEJORA", "causa": "La entrega coincide con la semana de parciales." }
  ]
}
// Respuesta 200. La fecha es de ejemplo.
{ "version": 1, "actualizado_en": "2026-11-21T15:10:00-05:00" }
```

Reglas y por qué existen.

- El borrador tiene una sola versión por carga, que cubre todos sus PI (US-48 sigue igual por carga). Un PUT con la versión guardada reemplaza el borrador entero y suma 1 a `version`. Un PI que no viaja en el arreglo, o un campo que no viaja, queda nulo, así que P4 envía siempre todos los PI que llevan registro. Con solo la causa de 5.2, un GET posterior devuelve esa causa y los demás campos nulos. Un arreglo vacío es válido, y P4 lo envía antes de declarar una carga cuyos PI son todos SIN_DATO, porque la ruta 16 no acepta la versión 0 sin borrador.
- Un PUT con una versión distinta de la guardada no cambia nada y responde 409 con «Otra pestaña guardó un texto más reciente.» (propuesta), junto con el borrador guardado y su versión, para que P4 ofrezca elegir cuál conservar (AD-19).
- Cada `pi` debe ser un PI de la carga, que la base exige con la clave foránea de `abet.mejora_borrador_pi` hacia `abet.carga_columna`. Un PI ajeno, como 2.1 en la 410 de 450002, responde 422 «El indicador 2.1 no pertenece a esta carga.» (propuesta). Un PI repetido en el arreglo responde 422 «Cada indicador va una sola vez en el cuerpo.» (propuesta).
- Un PI SIN_DATO no lleva registro (D-40). Un elemento de ese PI en el arreglo responde 422 «El indicador 5.3 no lleva registro porque su semáforo no tiene dato.» (propuesta).
- El `tipo` de cada elemento debe ser el `tipo_registro` que la ruta 13 devuelve para ese PI. Un tipo distinto, como BUENA_PRACTICA en el 5.2 ROJO de la 412 de 450002, responde 422 «El tipo de registro de cada indicador lo fija su semáforo.» (propuesta), y la base lo impide además en la declaración con `ck_mejora_declaracion_pi_coherencia`.
- El Back normaliza cada campo a la forma NFC de Unicode, cambia `\r\n` por `\n`, rechaza los caracteres de control salvo `\n` y `\t` y cuenta puntos de código, hasta 800 por campo (AD-10 y J-39). El tope baja de 2000 a 800 para que el análisis de todos los PI quepa en los recuadros A y B del R-17, y con más de cuatro PI baja más, hasta `tope_por_campo` de la ruta 14 (cambio del 2026-12-08). El Front cuenta igual y no usa `maxLength`.
- La validación corre después del 403 y busca códigos de estudiante y correos en cada campo de cada PI, con el mismo patrón ASCII de la ruta 16 y de los CHECK de las tablas por PI. Ni la respuesta ni el registro de la aplicación repiten el texto (AD-11). La violación de un CHECK sale como 422 y nunca como 500.
- Un cuerpo con una clave que esta sección no nombra, como `responsable`, `plazo` o `estado`, en la raíz o dentro de un indicador, responde 422 «El cuerpo trae claves que esta ruta no admite.» (propuesta).
- Un borrador con 422 no se guarda, tampoco en parte.

```jsonc
// 409 por versión desactualizada (cambio del 2026-11-21). El borrador guardado viaja con la misma
// forma que en la ruta 14, para que P4 lo muestre junto al texto de la pantalla. La fecha es de ejemplo.
{
  "detail": "Otra pestaña guardó un texto más reciente.",
  "borrador": {
    "version": 3,
    "actualizado_en": "2026-11-21T15:12:00-05:00",
    "indicadores": [
      { "pi": "5.1", "tipo": "BUENA_PRACTICA", "causa": null, "accion": null },
      { "pi": "5.2", "tipo": "OPORTUNIDAD_MEJORA", "causa": "La entrega coincide con la semana de parciales.", "accion": null },
      { "pi": "5.3", "tipo": "BUENA_PRACTICA", "causa": null, "accion": null }
    ]
  }
}
```

Errores en este orden.

| Código | Cuándo | `detail` |
|---|---|---|
| 401 | Sin sesión o con la sesión vencida | «La sesión venció. Ingrese otra vez.» (propuesta) |
| 403 | Coordinador, profesor de otra sección o carga que no existe, aunque el cuerpo no sea JSON | «La sección no está a su cargo.» |
| 422 | Cuerpo que no es JSON | «La petición no tiene la forma esperada.» (propuesta) |
| 422 | Una clave fuera del contrato, como `responsable`, `plazo` o `estado` | «El cuerpo trae claves que esta ruta no admite.» (propuesta) |
| 422 | Un PI repetido en el arreglo | «Cada indicador va una sola vez en el cuerpo.» (propuesta) |
| 422 | Un PI que no es de la carga | «El indicador 2.1 no pertenece a esta carga.» (propuesta) |
| 422 | Un elemento de un PI SIN_DATO | «El indicador 5.3 no lleva registro porque su semáforo no tiene dato.» (propuesta) |
| 422 | Un `tipo` distinto del `tipo_registro` de la ruta 13 | «El tipo de registro de cada indicador lo fija su semáforo.» (propuesta) |
| 422 | Un campo de más de 800 puntos de código | «Cada campo admite hasta 800 caracteres.» (propuesta) |
| 422 | Un carácter de control, como U+0007 | «El texto trae caracteres que no se pueden guardar.» (propuesta) |
| 422 | Un código de estudiante de 8 dígitos o un correo | «La declaración no puede llevar códigos ni correos. Describa las causas y las acciones sin datos de estudiantes.» (propuesta) |
| 409 | Carga RECHAZADA o REEMPLAZADA, con `reemplazada_por` en la REEMPLAZADA (AD-27) | «La carga no está publicada y no admite causas ni acciones.» (propuesta) |
| 409 | `version` distinta de la guardada, con `borrador` | «Otra pestaña guardó un texto más reciente.» (propuesta) |

El 409 de la carga que no está PUBLICADA manda sobre el de la versión. Un número de 9 dígitos o una fecha como 21/11/2026 se aceptan. Un nombre de estudiante escrito en el texto no se detecta, y por eso P4 lo advierte con una nota (J-36).

### 13.5 `POST /api/cargas/{carga_id}/mejora/declaracion`: declarar una versión completa del borrador

**Cambio del 2026-12-08 (spec 017, propuesta).** Cada elemento de `indicadores` de la respuesta 201 suma `categorias_causa` y `categorias_accion`, y la ruta suma un 422, «Clasifique la causa y la acción de cada indicador con al menos una categoría.», que depende de la variable `EXIGIR_CLASIFICACION` del Back. La sección 20.5 lo describe.

Cuerpo JSON `{ "version": 3 }`, que declara esa versión exacta del borrador con todos sus PI. Escribe solo el profesor asignado, por `puede_declarar()`. La declaración no se edita, y una corrección es una declaración nueva que reemplaza a la anterior en el R-17 siguiente (D-37).

```jsonc
// Respuesta 201 (cambio del 2026-11-21), con la misma forma de «declaracion» de la ruta 14.
// Los textos se recortan aquí con «…» y la fecha es de ejemplo.
{
  "declarada_en": "2026-11-21T15:10:00-05:00",
  "indicadores": [
    { "pi": "5.1", "tipo": "BUENA_PRACTICA", "estado": "PROPUESTA", "causa": "…", "accion": "…" },
    { "pi": "5.2", "tipo": "OPORTUNIDAD_MEJORA", "estado": "PROPUESTA", "causa": "…", "accion": "…" },
    { "pi": "5.3", "tipo": "BUENA_PRACTICA", "estado": "PROPUESTA", "causa": "…", "accion": "…" }
  ]
}
```

Reglas y por qué existen.

- La declaración exige causa y acción, sin vacío ni espacios solos, en cada PI con calificaciones de la carga, y un PI SIN_DATO no las exige (D-40). Con un PI incompleto la ruta responde 422 «Complete la causa y la acción de cada indicador.» (propuesta) y no crea ninguna fila. La completitud se comprueba sobre el borrador guardado con esa versión.
- La declaración inserta, en una sola transacción, una fila en `abet.mejora_declaracion` y una fila por PI con calificaciones en `abet.mejora_declaracion_pi`, con su tipo, su causa, su acción y la foto de su logro, su meta y su semáforo, leídos de la misma instantánea de `abet.v_r17_por_pi` (J-38 y J-40). Una restricción de la base exige que el tipo y el semáforo de la foto coincidan. Las filas anteriores quedan guardadas, y un GET posterior de la ruta 14 devuelve la declaración nueva con `borrador_pendiente` falso.
- La ruta aplica a cada campo el mismo tope de 800 puntos de código y el mismo control de caracteres y de códigos que la ruta 15, y además comprueba que los recuadros A y B compuestos quepan en el alto de fila que calcula `r17.py`, con la misma función que escribe el R-17. Si no caben, responde 422 «El análisis no cabe en el R-17. Con {n} indicadores, cada campo admite hasta {tope} caracteres, y cada salto de línea ocupa un renglón. Acorte la causa o la acción de algún indicador.» (propuesta, cambio del 2026-12-08), con `{n}` los PI de la carga y `{tope}` el `tope_por_campo` de la ruta 14. P4 muestra ese `detail` tal como llega.
- Un cuerpo con otra clave que `version`, como `responsable`, `plazo` o `estado`, responde 422 «El cuerpo trae claves que esta ruta no admite.» (propuesta), el mismo texto de la ruta 15.
- Si un PI con calificaciones queda SIN_DATO porque el conjunto de reglas no define META_LOGRO o NIVEL_ESPERADO, la ruta responde 409 «Las reglas de la carrera aún no definen la meta o el nivel esperado. La declaración queda pendiente hasta que la coordinación los defina.» (propuesta) y no crea ninguna fila. Ese 409 manda sobre el 422 de la declaración incompleta, porque ningún texto del profesor lo resuelve.
- Una carga cuyos PI son todos SIN_DATO por falta de calificaciones se declara con un borrador guardado con el arreglo vacío (sección 13.4), y la declaración no tiene filas por PI.
- Declarar habilita el R-17 de la carga (ruta 7, sección 13.6), también para el coordinador.

Errores en este orden.

| Código | Cuándo | `detail` |
|---|---|---|
| 401 | Sin sesión o con la sesión vencida | «La sesión venció. Ingrese otra vez.» (propuesta) |
| 403 | Coordinador, profesor de otra sección o carga que no existe, aunque el cuerpo no sea JSON | «La sección no está a su cargo.» |
| 422 | Cuerpo que no es JSON | «La petición no tiene la forma esperada.» (propuesta) |
| 422 | Una clave distinta de `version`, como `responsable`, `plazo` o `estado` | «El cuerpo trae claves que esta ruta no admite.» (propuesta) |
| 422 | Un PI con calificaciones sin causa o sin acción, o `version` 0 sin ningún borrador guardado | «Complete la causa y la acción de cada indicador.» (propuesta) |
| 422 | Los recuadros A o B compuestos no caben en el alto de fila del R-17 | «El análisis no cabe en el R-17. Con {n} indicadores, cada campo admite hasta {tope} caracteres, y cada salto de línea ocupa un renglón. Acorte la causa o la acción de algún indicador.», con n igual a los PI de la ruta 13, con calificaciones o sin ellas, y tope igual al `tope_por_campo` de la ruta 14 (propuesta, cambio del 2026-12-08) |
| 422 | Los otros casos de la ruta 15 (largo, control, códigos y correos) | Los mismos textos de la ruta 15 |
| 409 | Carga RECHAZADA o REEMPLAZADA, con `reemplazada_por` en la REEMPLAZADA (AD-27) | «La carga no está publicada y no admite causas ni acciones.» (propuesta) |
| 409 | Un PI con calificaciones queda SIN_DATO porque el conjunto de reglas no define META_LOGRO o NIVEL_ESPERADO | «Las reglas de la carrera aún no definen la meta o el nivel esperado. La declaración queda pendiente hasta que la coordinación los defina.» (propuesta) |
| 409 | `version` distinta de la del borrador guardado, con `borrador` como en la ruta 15 | «El borrador cambió después de este guardado. Guarde otra vez antes de declarar.» (propuesta) |

El 409 de la carga que no está PUBLICADA manda sobre los demás 409, y el de la regla sin definir manda sobre el 422 «Complete la causa y la acción de cada indicador.» (propuesta). P4 muestra ese 409 con su `detail` junto al botón «Guardar declaración» y conserva el texto de los bloques (`docs/01-arquitectura/frontend.md`, sección 10.2). Con una declaración incompleta no se crea ninguna fila. P4 envía siempre el guardado pendiente antes de declarar, así que el 409 por versión aparece solo cuando otra pestaña guardó entre los dos pasos.

### 13.6 El cambio de la ruta 7 con la spec 005

`GET /api/cargas/{carga_id}/r17.xlsx` suma un 409 para una carga PUBLICADA sin declaración vigente, con el texto «Complete la causa y la acción de cada indicador en la página de la carga antes de descargar el R-17.» (propuesta). Como la ruta 16 acepta solo una declaración completa, la declaración vigente cubre siempre cada PI con calificaciones (US-49). Ese 409 vale también para el coordinador (J-33), que no escribe la declaración, y si el profesor no declara la salida es reasignar la sección en `acceso.docente_seccion`.

- El R-17 compone el recuadro A (B29:I31) con un bloque de causa por PI y el recuadro B (B34:I36) con un bloque de acción por PI, en el orden de los PI. Cada bloque lleva en su propia línea un rótulo sin cifras, como «PI 5.1 · Buena práctica» o «PI 5.2 · Oportunidad de mejora», y debajo el texto del profesor, y una línea vacía separa un bloque del siguiente (cambio del 2026-11-24, propuesta). Un PI SIN_DATO escribe la línea «PI 5.3 · Sin calificaciones en esta carga.» (propuesta) en los dos recuadros (D-41, provisional). Con menos de 3 PI, las filas de PI que sobran en los bloques I y II quedan ocultas, sin borrarse (BR-R17-02 del Back).
- La plantilla oficial no cambia, ni los enunciados de B28 y B33, que hablan de «no alcanzar el indicador» y cuyo ajuste es D-08, de la carrera. Una hoja aparte para las OM y las BP queda para después (D-41).
- **Cambio del 2026-11-25 (spec 010, propuesta).** D10 lleva los profesores asignados a la sección, en orden alfabético sin tildes ni mayúsculas y separados por «, », sin el correo de relleno cuando un profesor no tiene nombre (BR-R17-14). Ninguna ruta ni JSON cambia (AD-76), la hoja «Constancia» y la constancia en JSON siguen con el correo de quien sube la carga, y la fila 10 crece según el texto sin mover el resto de la cabecera.
- El 409 de una carga que no está PUBLICADA manda sobre el de la declaración, así que una carga RECHAZADA responde «La carga no está publicada y no tiene R-17.» aunque no tenga declaración.
- Con solo un borrador, la ruta sigue en 409. Con la declaración responde 200 con el archivo `R017_450002_412_2026-2_PROVISIONAL.xlsx`.
- Toda carga publicada antes de V1_12, como la 410 y la 411 de la vista previa y de Production, queda en 409 hasta declarar, sin excepción por fecha (J-37). Por eso el Front se despliega antes que el Back.
- La carga nueva de un reemplazo responde 409 hasta que el profesor declare, aunque traiga el texto anterior como borrador.
- El comando `python -m abet_carga r17` de una carga sin declaración termina con el mismo mensaje y sin escribir ningún archivo.

El Front no ofrece el enlace a la ruta 7 sin declaración, porque P4 es el único lugar que lo muestra y lo deshabilita antes (J-32), y así ningún enlace abre un 409 en JSON.

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). La ruta 7 lee y escribe en una sola transacción `REPEATABLE READ` de lectura y escritura y anota cada 200 en `abet.descarga`, con la declaración vigente que usó el libro (sección 24.6). Sus errores y sus mensajes no cambian.

### 13.7 Lo que esta sección no cubre

1. **El R-18, los roles de coordinador de curso y de área, los estados Revisado y Aprobado y el responsable y el plazo de cada acción** (D-42), que esperan la plantilla del R-18 y la definición del área. La ruta 14 deriva solo PROPUESTA.
2. **La ficha completa del R-17 en pantalla** (C-P04), la rúbrica de cada estadio en pantalla (C-P05) y el nombre del docente en la hoja «Constancia» (D-12 de la spec 001). Desde el cambio del 2026-11-25 (spec 010, propuesta), el nombre del docente sale solo en D10 del R-17.
3. **La muestra para el archivo ABET** (C-B04) y la observación del evaluador por estudiante, que no entra a la base.
4. **El aviso de una columna ABET mal nombrada en el export** (C-C04). Hasta entonces el lector acepta una actividad por PI con la forma «ABET SO4.1», y la carrera fija el nombre estándar con D-43 antes de capacitar a los profesores en la semana 14.
5. **Quién declaró, en la hoja «Constancia» del R-17 y en la constancia en JSON** (C-12). La base guarda `declarada_por` y `declarada_en`, pero ninguna respuesta muestra `declarada_por`.
6. **La marca «Declaración pendiente»** en P2 y en P5 (C-14, parte b), y la descripción del SO en B15 (C-08).
7. **Una OM además de la BP en un PI VERDE**, que D-39 deja abierta. Mientras no se decida, cada PI lleva un solo registro con el tipo que fija el semáforo.
8. **El resto de N6** (criterios con más dificultades, lista de estudiantes que necesitan apoyo y comparación con el promedio del curso), que espera a D-33.
9. **La edición de la descripción del instrumento desde una pantalla** (D-34) y la escritura de la declaración por el coordinador.

## 14. Ruta de la spec 007, avance del registro para la coordinación

> **Cambio del 2026-11-23 (corrección de la revisión del segundo bloque de la spec 008).** La ruta 17 está construida desde T038 de la spec 008 del Back (`app/rutas/avance.py` y `abet_carga/avance.py`), y la sección 10 la cuenta desde T011. La ruta no emite el campo `profesores`, que espera a D-47 en Ambiental y a D-51 en Industrial (sección 15.5), así que el ejemplo de 14.2 ya no lo trae. Los textos marcados «(propuesta)» siguen como propuestas. **Aprobada por Jefferson el 2026-11-22 («Sí, apruébala»).** Esta sección traslada la ruta 17 de la spec 007 del Back (`specs/007-experiencia-por-cuenta/`, US-64 a US-66, J-47 y J-48) y rige desde su fase de contrato (T011 de la spec 008) y su código (T038). Los nombres de la ruta, de los campos y los textos son propuestas. La etapa A de la spec 007 no agrega rutas ni cambia las rutas 4, 6, 8 y 9, que P2, P3 y P4 leen como hoy.

### 14.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Corte |
|---|---|---|---|---|---|---|---|---|
| 17 | GET | `/api/avance?periodo=2026-2` | Sí | 200 | Devuelve a la coordinación la etapa de cada sección de la carrera en el periodo, el conteo por etapa y, solo si D-47 y D-51 lo aprueban, los correos de los profesores de las secciones que faltan | US-64 a US-66 (spec 007) | BR-AVANCE-NN (propuesta), BR-ACCESO-07 y BR-ACCESO-12 (propuesta) | spec 007, etapa B |

El número 17 y la pantalla P7 son los que AD-47 de la revisión de la spec 005 nombra para una idea fuera de alcance, la rúbrica de la sección, que recibe otros números cuando entre (J-47).

### 14.2 `GET /api/avance?periodo=2026-2`: etapa de cada sección de la carrera

Solo un usuario activo con rol COORDINADOR la lee, por `puede_ver_avance()` de `app/permisos.py`, y su alcance sale de `secciones_visibles()`, el mismo de la ruta 4 para el coordinador. Sin `periodo`, la API usa `PERIODO_VIGENTE`.

```jsonc
// Respuesta 200 para coordinacion@example.invalid, con datos inventados
{
  "periodo": "2026-2",
  "conteo": { "secciones": 5, "PUBLICADA": 1, "CON_RECHAZO": 1, "SIN_CARGA": 1, "SIN_PROFESOR": 1, "SIN_PLAN": 1 },
  "secciones": [
    { "seccion_id": 1, "asignatura": { "codigo": "450002", "nombre": "Principios de Ingeniería Sostenible" },
      "numero": "410", "etapa": "PUBLICADA", "carga_id": 7 },
    { "seccion_id": 2, "asignatura": { "codigo": "450002", "nombre": "Principios de Ingeniería Sostenible" },
      "numero": "411", "etapa": "CON_RECHAZO", "carga_id": null },
    { "seccion_id": 3, "asignatura": { "codigo": "450010", "nombre": "Gestión Sostenible de Residuos" },
      "numero": "412", "etapa": "SIN_CARGA", "carga_id": null },
    { "seccion_id": 4, "asignatura": { "codigo": "450010", "nombre": "Gestión Sostenible de Residuos" },
      "numero": "413", "etapa": "SIN_PROFESOR", "carga_id": null },
    { "seccion_id": 5, "asignatura": { "codigo": "450020", "nombre": "Evaluación del Impacto Ambiental" },
      "numero": "414", "etapa": "SIN_PLAN", "carga_id": null }
  ]
}
```

Reglas y por qué existen.

- La etapa la decide el Back en cada lectura y no se guarda en ninguna tabla (J-48, valor provisional). Una sección es SIN_PLAN si `abet.plan_medicion` no tiene filas de su asignatura en el periodo, la misma condición de `tiene_plan` de la ruta 4. Si no, es PUBLICADA con una carga PUBLICADA, aunque ya no tenga un profesor activo. Si no, es SIN_PROFESOR si ningún usuario activo con rol PROFESOR la tiene en `acceso.docente_seccion`, la condición de `secciones_sin_docente.sql` de la spec 006. Si no, es CON_RECHAZO con al menos una carga RECHAZADA, y SIN_CARGA en otro caso, también con una carga EN_CURSO. El Front muestra la etapa y nunca la calcula.
- `carga_id` es el de la carga PUBLICADA de la sección, y `null` sin ella. Con la alternativa de J-48, que pone SIN_PROFESOR antes de PUBLICADA, también lo trae una sección SIN_PROFESOR. P7 abre con él P4, el único lugar del R-17 (J-32 de la spec 005).
- `profesores` es un campo condicional que la ruta construida no emite. Si D-47 y D-51 lo aprueban, trae, en orden alfabético, los correos de los usuarios activos con rol PROFESOR de `acceso.docente_seccion` solo en las secciones CON_RECHAZO y SIN_CARGA, y `[]` en las demás. Depende de D-47, y si la Coordinación responde que no, el campo no existe.
- La respuesta no trae porcentajes, niveles, cifras del R-17, códigos ni nombres de estudiantes, nombres de profesores ni datos de `acceso.credencial`.
- Las secciones van por código de asignatura y número, el orden de `secciones_visibles()`, sin un orden por resultado (J-28 de la spec 004).
- La ruta responde con `Cache-Control: no-store`, como toda `/api`, y entra en la prueba que recorre las rutas registradas (BR-ACCESO-10).
- Los campos que la spec 007 deja para después, el bloque de reglas pendientes (C-C04) y la división de PUBLICADA en POR_DECLARAR y DECLARADA (C-C06), llegan como campos o valores nuevos que no cambian los de esta sección.

Errores, en el orden 401, 403 y 422 y todos sin rastro en la base.

- 401 sin sesión, con el texto de las demás rutas.
- 403 con «Esta página es de la Coordinación.» (propuesta) para un usuario con rol PROFESOR, antes de revisar el periodo.
- 422 con «El periodo no tiene la forma AAAA-C.» (propuesta) para un periodo con otra forma, como en la ruta 4.

### 14.3 Lo que esta sección no cubre

1. **El campo condicional `profesores`**, que espera a D-47 y a D-51 (US-66 de la spec 007 y T034 de la spec 008). La sección 10 cuenta el camino `/api/avance` desde T011 de la spec 008, y la tabla de la sección 2 trae la ruta 17.
2. **El envío de correos desde la aplicación.** La coordinación copia la lista en P7 y escribe desde su propio correo.
3. **El campo aditivo `ultima_rechazada_id` de la ruta 4** (J-45), que reemplaza la combinación de las rutas 4 y 8 en P2 del profesor. La ruta 17 ya está construida (T038 de la spec 008), y el campo sigue sin fecha.

## 15. Rutas de la spec 008, ciclo de Química General en Ingeniería Industrial

> **Definitiva desde el 2026-11-23 (T011 de la spec 008, aprobada por Jefferson en el chat el mismo día, «Sí, apruébala»).** Esta sección traslada las rutas nuevas o cambiadas de la spec 008 del Back (`specs/008-ciclo-quimica-industrial/`, US-71, US-73, US-79 y US-80, con J-49 a J-59) y fija los nombres de las rutas y de los campos antes de su código. Las reglas BR-ACCESO-13, BR-PERIODO-05 y BR-R17-13 y los cambios fechados de BR-ACCESO-07, BR-ACCESO-08 y BR-CARGA-20 entran en las specs vivas del Back con T010. Siguen como propuestas los textos de pantalla que la spec marca así, como «Secciones del curso», y el campo condicional `agregados` de la sección 15.6, que depende de D-32 (J-54). Todas las rutas exigen la sesión, responden con `Cache-Control: no-store`, como toda `/api`, entran en la prueba que recorre las rutas registradas (BR-ACCESO-10) y siguen la forma de error `{ "detail": "mensaje" }`. Ninguna respuesta trae nombres de personas, códigos de estudiante, datos de `acceso.credencial` ni el valor de una celda. Los ejemplos usan solo datos inventados.

### 15.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 2 | GET | `/api/sesion` | Sí | 200 | Suma el campo aditivo `alcance` al usuario actual | US-71 (spec 008) | BR-ACCESO-06 y BR-ACCESO-13 | aditivo |
| 4 | GET | `/api/secciones?periodo=2026-1` | Sí | 200 | Sin cambio de forma. El alcance de la coordinación sale de `acceso.coordinacion_alcance` | US-70 y US-71 (spec 008) | BR-ACCESO-07 con un cambio fechado y BR-ACCESO-13 | de alcance |
| 8 | GET | `/api/cargas?periodo=2026-1` | Sí | 200 | Suma el parámetro aditivo `periodo` cuando no lleva `seccion_id` | US-73 (spec 008) | BR-CARGA-20 con un cambio fechado | aditivo |
| 12 | GET | `/api/resultados?periodo=2026-1` | Sí | 200 | Suma, solo si D-32 se responde (J-54), el campo `agregados` para el COORDINADOR | US-80 (spec 008) | BR-RESULTADOS-03, 05, 06 y 09 con un cambio fechado | aditivo y condicional |
| 17 | GET | `/api/avance?periodo=2026-1` | Sí | 200 | La ruta de la sección 14, con el alcance de la coordinación del curso | US-79 (spec 008) | Las reglas BR-AVANCE de la spec 007 y BR-ACCESO-13 | de alcance |
| 18 | GET | `/api/periodos` | Sí | 200 | Devuelve el periodo vigente y los periodos con secciones al alcance del usuario | US-73 (spec 008) | BR-PERIODO-05 | nueva |
| 19 | GET | reservada | Sí | 200 | Reservada para el archivo con los R-17 publicados del curso, fuera de alcance (J-55). La spec 012 la retoma en la sección 18 | ninguna | ninguna | reservada, sustituida por la sección 18 |

Las rutas 5, 6, 7 y 9 no cambian de forma. La 5 publica una carga de 5643 con la carrera y el conjunto de reglas de Industrial y responde el 500 de ERROR_INTERNO, «Ocurrió un error interno. Intente de nuevo.», si falta ese conjunto (US-68). La 7 escribe en B6 «Carrera de» más el nombre de la carrera de la carga (BR-R17-13). La 9 deja reemplazar a la coordinación del curso en su curso con el valor provisional de D-52.

### 15.2 `GET /api/periodos`: periodos al alcance del usuario (BR-PERIODO-05)

Sin parámetros. Responde los periodos en que el usuario tiene al menos una sección al alcance de `secciones_visibles()`, del más reciente al más antiguo, y el periodo de `PERIODO_VIGENTE` aparte.

```jsonc
// Respuesta 200 para docente701@example.invalid, con datos inventados
{ "vigente": "2026-2", "periodos": ["2026-1"] }

// Respuesta 200 para un profesor con secciones en los dos periodos
{ "vigente": "2026-2", "periodos": ["2026-2", "2026-1"] }

// Respuesta 200 para un usuario sin secciones
{ "vigente": "2026-2", "periodos": [] }
```

Reglas y por qué existen.

- Las claves son cerradas, `vigente` (texto AAAA-C) y `periodos` (lista de textos AAAA-C sin repetidos). La ruta no dice cuántas secciones hay en cada periodo ni de qué asignatura.
- El Front abre en `vigente` si está en `periodos`, y si no, en el primero de `periodos`. Muestra el selector «Periodo» solo con dos periodos o más, «Periodo 2026-1» sin selector con uno solo y nada con la lista vacía, y guarda el elegido en el estado de `App.tsx`, sin `localStorage` ni `sessionStorage`.
- Una respuesta 200 sin `vigente` de texto o sin `periodos` como lista de textos cuenta como falla.
- Si la ruta falla, el Front sigue como hoy, sin periodo en las rutas 4, 8, 12 y 17, y sin mostrar un error.

Errores.

- 401 sin sesión, con «La sesión venció. Ingrese otra vez.».

### 15.3 `GET /api/sesion`: el campo aditivo `alcance` (BR-ACCESO-13)

Desde la enmienda de J-46 del 2026-12-14, GET y POST de `/api/sesion` incluyen el booleano `dicta_en_periodo_vigente`. Vale verdadero si la cuenta tiene alguna sección asignada donde puede subir según BR-ACCESO-17 en `PERIODO_VIGENTE`. P2 conserva su comprobación de `puede_subir` por sección.

**Cambio del 2026-12-17 (spec 025, propuesta).** GET y POST de `/api/sesion` suman la lista `coordina_en_periodo_vigente`, descrita en la sección 24.3.

```jsonc
// Respuesta 200 para la coordinación del curso, con datos inventados
{ "correo": "coordinador.quimica@example.invalid", "rol": "COORDINADOR",
  "dicta_en_periodo_vigente": true,
  "alcance": { "tipo": "CURSO", "carreras": [], "asignaturas": ["5643"] } }

// Respuesta 200 para la coordinación de la carrera
{ "correo": "coordinacion@example.invalid", "rol": "COORDINADOR",
  "dicta_en_periodo_vigente": false,
  "alcance": { "tipo": "CARRERA", "carreras": ["AMB"], "asignaturas": [] } }

// Respuesta 200 para un profesor
{ "correo": "docente701@example.invalid", "rol": "PROFESOR",
  "dicta_en_periodo_vigente": true,
  "alcance": { "tipo": "SECCIONES", "carreras": [], "asignaturas": [] } }
```

Reglas y por qué existen.

- `rol` sigue siendo PROFESOR o COORDINADOR, porque `ck_usuario_autorizado_rol` no cambia. `alcance.tipo` es SECCIONES para el PROFESOR, CARRERA para una cuenta COORDINADOR con al menos una fila de carrera en `acceso.coordinacion_alcance` y CURSO para una cuenta COORDINADOR con solo filas de asignatura. `carreras` trae los códigos de carrera y `asignaturas` los códigos de asignatura de esas filas, sin repetidos.
- El Front elige sus rótulos por `alcance.tipo`, como «Secciones del curso» y «Avance del registro del curso» (propuestas), y un Front anterior que no lee el campo sigue funcionando con los rótulos de la carrera.
- Una cuenta COORDINADOR sin filas de alcance recibe el tipo CARRERA con las dos listas vacías y no ve ninguna sección.
- El campo no trae el periodo de las filas de asignatura, que la ruta 18 resume.

### 15.4 El parámetro `periodo` de la ruta 8 (cambio fechado de BR-CARGA-20)

`GET /api/cargas?periodo=2026-1` sin `seccion_id` lista las cargas al alcance del usuario en ese periodo, con la misma forma de la sección 7. Sin `periodo`, la ruta usa `PERIODO_VIGENTE`, como hoy. Con `seccion_id`, el periodo no se usa, porque la sección ya lo fija.

Errores, en el orden 401 y 422.

- 401 sin sesión.
- 422 con «El periodo no tiene la forma AAAA-C.» para un periodo con otra forma, como `2026-3`, `2026` o `26-1`, la misma validación de la ruta 4.
- Un periodo bien formado sin secciones del usuario responde 200 con una lista vacía, no 403.

### 15.5 La ruta 17 con el alcance de la coordinación del curso

La ruta 17 de la sección 14 conserva su forma, sus reglas y su orden de errores. Su alcance sale de `secciones_visibles()` con la tabla de alcance, así que la coordinación del curso recibe solo las secciones de su asignatura en el periodo de su fila, y la coordinación de una carrera, solo las de su carrera. El campo `profesores` espera a D-47 en Ambiental y a D-51 en Industrial.

```jsonc
// Respuesta 200 para coordinador.quimica@example.invalid, con datos inventados
{
  "periodo": "2026-1",
  "conteo": { "secciones": 4, "PUBLICADA": 1, "CON_RECHAZO": 1, "SIN_CARGA": 1, "SIN_PROFESOR": 1, "SIN_PLAN": 0 },
  "secciones": [
    { "seccion_id": 21, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "701", "etapa": "PUBLICADA", "carga_id": 31 },
    { "seccion_id": 22, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "702", "etapa": "CON_RECHAZO", "carga_id": null },
    { "seccion_id": 23, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "703", "etapa": "SIN_CARGA", "carga_id": null },
    { "seccion_id": 24, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "704", "etapa": "SIN_PROFESOR", "carga_id": null }
  ]
}
```

### 15.6 El campo condicional `agregados` de la ruta 12 (propuesta, J-54)

> **Sustituida el 2026-11-24 por la sección 16 (spec 009, J-61).** El agregado del curso sale de la ruta 20, solo para la coordinación, y la ruta 12 no suma el campo `agregados`. El texto de abajo queda como registro de la propuesta anterior.

Solo existe si D-32 se responde con la suma de estudiantes por PI y curso, y solo para el rol COORDINADOR. Las cifras salen de `abet.v_r17_por_pi` de las cargas PUBLICADA del alcance, con `calificados` igual a `n_total` menos `n_sin_evidencia`, y con la meta y el nivel esperado del conjunto de reglas de la carrera.

```jsonc
// Fragmento de la respuesta 200 para coordinador.quimica@example.invalid, con datos inventados
"agregados": [
  { "asignatura": "5643", "pi": "6.1", "logrados": 23, "calificados": 33,
    "pct_sobre_calificados": 69.7, "meta_pct": 80.0, "en_meta": false,
    "secciones": 4, "secciones_publicadas": 3 }
]
```

Reglas y por qué existen.

- El agregado suma estudiantes y no promedia porcentajes, así que tres secciones de 70,0, 90,0 y 53,8 dan 69,7 y no 71,3.
- Un curso sin cargas publicadas trae `calificados` 0 y `pct_sobre_calificados` y `en_meta` en `null`, nunca 0.
- La respuesta de un PROFESOR no trae el campo, como fija D-33 de la spec 004.

### 15.7 Lo que esta sección no cubre

1. **La ruta 19**, reservada para el archivo con los R-17 publicados del curso (J-55). La spec 012 la retoma el 2026-12-02 y la sección 18 la describe, sin cerrar D-53.
2. **El campo `profesores` de la ruta 17 en Industrial**, que espera a D-51.
3. **El código de las rutas 17 y 18 y del campo `alcance`**, que construyen T030, T031, T033 y T038 del Back. Hasta entonces el Front sigue como hoy, porque la falla de la ruta 18 lo deja sin periodo y la sesión sin `alcance` lo deja con los rótulos de su rol.
4. **Las rutas 13 a 16 de la spec 005**, que no entran antes de la capacitación (J-57).

## 16. Rutas de la spec 009, resumen del curso para la coordinación

> **Contrato del 2026-11-24 (T011 de la spec 009, aprobada por Jefferson en el chat el mismo día, «Sí, apruébala»).** Esta sección traslada las rutas nuevas de la spec 009 del Back (`specs/009-resumen-del-curso/`, US-91 y US-93, con J-60 a J-64) antes de su código. Sustituye la sección 15.6, US-80 y FR-016 de la spec 008, porque la ruta 12 es una por usuario, no recibe identificadores y también la usa el profesor (J-61).

### 16.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 20 | GET | `/api/resumen-curso?periodo=2026-1&asignatura=5643` | Sí | 200 | Devuelve a la coordinación las cifras del curso y de cada sección, un elemento por PI del plan | US-91 (spec 009) | BR-RESULTADOS-12 a BR-RESULTADOS-14 y BR-ACCESO-13 | nueva |
| 21 | GET | `/api/resumen-curso/cursos?periodo=2026-1` | Sí | 200 | Devuelve los cursos con plan en el periodo dentro del alcance de la coordinación | US-93 (spec 009) | BR-RESULTADOS-12 y BR-ACCESO-13 | nueva (propuesta) |

### 16.2 `GET /api/resumen-curso`: cifras del curso y de cada sección (BR-RESULTADOS-12 a BR-RESULTADOS-14)

La ruta atiende solo a la cuenta COORDINADOR, con el guardián de la ruta 17. El PROFESOR recibe 403 con el código `SOLO_COORDINACION` y el mensaje «Esta página es de la Coordinación.», una petición sin sesión recibe 401 y un periodo o una asignatura mal formados reciben 422 sin leer la base. Las secciones salen de `secciones_visibles()` filtradas por la asignatura y el periodo, así que fuera del alcance la respuesta es 200 con `indicadores` vacío.

```jsonc
// Respuesta 200 para coordinador.quimica@example.invalid, con datos inventados.
// Niveles por sección: 701 [1, 2, 4, 3], 702 [0, 1, 5, 4] y 703 [2, 4, 4, 3] con un alumno sin evidencia, y 704 sin carga.
{
  "periodo": "2026-1",
  "asignatura": { "codigo": "5643", "nombre": "Química General" },
  "indicadores": [
    { "so": 6, "pi": "6.1", "nivel_esperado": 3, "meta_pct": 80.0, "provisional": true,
      "curso": { "estudiantes_por_nivel": [3, 7, 13, 10], "logrados": 23, "calificados": 33,
                 "sin_evidencia": 1, "total": 34, "pct_sobre_calificados": 69.7,
                 "promedio_nivel": 2.91, "en_meta": false },
      "conteo_secciones": { "total": 4, "publicadas": 3, "en_meta": 1, "debajo_de_la_meta": 2, "sin_dato": 1 },
      "secciones": [
        { "seccion_id": 21, "numero": "701", "estado": "PUBLICADA", "carga_id": 31, "logrados": 7, "calificados": 10,
          "sin_evidencia": 0, "pct_sobre_calificados": 70.0, "promedio_nivel": 2.90, "en_meta": false },
        { "seccion_id": 22, "numero": "702", "estado": "PUBLICADA", "carga_id": 32, "logrados": 9, "calificados": 10,
          "sin_evidencia": 0, "pct_sobre_calificados": 90.0, "promedio_nivel": 3.30, "en_meta": true },
        { "seccion_id": 23, "numero": "703", "estado": "PUBLICADA", "carga_id": 33, "logrados": 7, "calificados": 13,
          "sin_evidencia": 1, "pct_sobre_calificados": 53.8, "promedio_nivel": 2.62, "en_meta": false },
        { "seccion_id": 24, "numero": "704", "estado": "SIN_CARGA", "carga_id": null, "logrados": null, "calificados": null,
          "sin_evidencia": null, "pct_sobre_calificados": null, "promedio_nivel": null, "en_meta": null }
      ] }
  ]
}
```

Reglas y por qué existen.

- El curso suma estudiantes y no promedia porcentajes, así que tres secciones de 70,0, 90,0 y 53,8 dan 69,7 y no 71,3. El promedio es la suma de cada nivel por su conteo entre la suma de los conteos, 96 entre 33, y da 2,91. Ambos se redondean en PostgreSQL con numeric (BR-RESULTADOS-13).
- `en_meta` sale de la función del plan de acción del R-17 sobre el porcentaje ya redondeado, y `conteo_secciones` cuenta la meta solo sobre las publicadas (BR-RESULTADOS-14).
- Un curso sin cargas publicadas trae `calificados` 0 y el porcentaje, el promedio y `en_meta` en `null`, y P8 dice «Todavía no hay cargas publicadas en este curso.».
- Si las secciones traen metas distintas, `meta_pct` y `en_meta` del curso quedan en `null`. `provisional` es verdadero si alguna sección lo es.
- La lista de claves es cerrada y la respuesta no trae correos, nombres, códigos de estudiantes, `subida_por`, `nombre_archivo` ni `sha256` (BR-RESULTADOS-12).

### 16.3 `GET /api/resumen-curso/cursos`: cursos del alcance (propuesta)

```jsonc
// Respuesta 200 para coordinacion@example.invalid en 2026-2, con datos inventados
{ "periodo": "2026-2", "cursos": [ { "codigo": "450002", "nombre": "..." }, { "codigo": "450010", "nombre": "..." } ] }
```

La lista sale de `secciones_visibles()` con plan de medición en el periodo, en orden de código. La coordinación del curso recibe solo su curso, y P8 no muestra el selector cuando la lista trae uno.

### 16.4 Lo que esta sección no cubre

1. Las vistas por profesor del tablero se documentan en la sección 17 y en ADR-011. La enmienda del 2026-12-09 de D-57 lleva los nombres de docentes a P8, P9 y P10, que leen la ruta 28. P8 muestra los nombres de los profesores y las rutas 20 y 21 conservan el orden por número de sección y la omisión de nombres. P6 conserva la omisión de nombres.
2. **La descarga del resumen.** La ruta 19 de la sección 18 entrega los R-17 del curso y no las cifras de la ruta 20.
3. **El código de las rutas 20 y 21**, que construyen T021 y T022 del Back después del ensayo de la capacitación (J-64).

## 17. Ruta de la spec 011, las filas del tablero para P8, P9 y P10

> **Contrato del 2026-12-09 (enmienda de la spec 011 del Back por el pedido de Jefferson del mismo día, «necesito que aparezca IDENTICO PARA AYUDAR AL PROFESOR»).** Reemplaza las rutas 23 a 25 del contrato del 2026-12-07, que se retiran antes de publicarse (AD-245). P8, P9 y P10 leen la ruta 28 una sola vez y filtran y suman en el navegador (AD-240 y AD-241), así que ningún segmentador pide otra respuesta. Las rutas 20 y 21 siguen publicadas sin cambios, aunque P8 ya no las consume. ADR-011 registra la decisión y `design-system/abet-ulima/pages/tableros.md` el diseño.

> **Cambio del 2026-12-17 (spec 026 del Back, propuesta).** Jefferson decide ese día que el profesor vea el tablero solo de sus secciones, que la coordinación del curso compare a sus profesores y que solo la coordinación de la carrera vea los SO y las competencias. La ruta 28 admite al PROFESOR con sus secciones y sin nombres, trae cada SO y cada PI una sola vez en `indicadores` y cambia su tope a 4,0 MB del cuerpo. La sección 17.5 lo detalla y manda sobre 17.2 y 17.3 donde difieren, ADR-015 registra la decisión y `pages/tableros.md` el diseño por cuenta.

### 17.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 28 | GET | `/api/tablero` y `/api/tablero?carrera=AMB` | Sí | 200 | Devuelve a la coordinación una fila por PI de cada carga PUBLICADA de su alcance, en todos sus periodos visibles, con los profesores de cada sección y la competencia y el estadío de cada fila | US-187 a US-189 (spec 011) | BR-RESULTADOS-16 a BR-RESULTADOS-18 y BR-ACCESO-13 | nueva (propuesta) |

### 17.2 `GET /api/tablero`: las filas del tablero (BR-RESULTADOS-16 a BR-RESULTADOS-18)

La ruta atiende solo a la cuenta COORDINADOR, con el guardián de la ruta 17. El PROFESOR recibe 403 con el código `SOLO_COORDINACION` y el mensaje «Esta página es de la Coordinación.», una petición sin sesión recibe 401, y una `carrera` que no es un código de 2 a 10 letras mayúsculas recibe 422 con «La carrera no tiene la forma de un código de 2 a 10 letras mayúsculas.», sin leer secciones ni cifras.

- **Alcance.** Las secciones salen de `secciones_visibles_en_periodos()` de `app/permisos.py`, que reúsa la consulta de alcance de `secciones_visibles()` sin filtrar el periodo (AD-250), y los periodos de `periodos_visibles()`. Con alcance CARRERA, la ruta toma la `carrera` pedida si está en su alcance y, sin ella, la primera de `carreras`. Una `carrera` fuera del alcance responde 200 con `carrera` en `null`, `secciones` y `filas` vacías y `carreras` con las carreras del alcance, igual que una carrera que no existe, así que no revela si existe. Con alcance CURSO, la ruta entrega las filas de todas las carreras de sus cursos, `carreras` trae las carreras de esas cargas, `carrera` vale `null` en sus dos claves, y el parámetro `carrera` solo filtra la carrera de la carga.
- **Filas.** Una por PI de cada carga PUBLICADA, desde `abet.v_r17_por_pi`, la vista del R-17. Una sección sin carga PUBLICADA no trae fila, como en el tablero. Todo se lee en una sola transacción READ ONLY con REPEATABLE READ.
- **Forma compacta.** Cada sección va una sola vez en `secciones`, con su periodo, su curso y sus profesores, y cada fila la nombra por su posición en esa lista (AD-249).
- **Tope.** Más de 10 000 filas responden 413 con «El tablero supera el tamaño que el servidor puede entregar.», por debajo de los 4,5 MB del cuerpo de una respuesta de Vercel.
- **Cabeceras y registro.** La respuesta lleva `Cache-Control: no-store`, y cada consulta que responde 200 deja una línea WARNING en `abet.api` con `evento=consulta_tablero`, el `usuario_id`, la carrera y el número de filas, sin nombres ni correos, con el nivel de `evento=descarga_r18` de la spec 016, porque el registro de la API no emite el nivel INFO (AD-251).

```jsonc
// Respuesta 200 para coordinador.quimica@example.invalid (alcance CURSO, sin ?carrera), con las semillas inventadas de la spec 011.
// 2026-1: 701 [0, 0, 3, 2], 702 [0, 1, 2, 2] y 703 [1, 1, 2, 1] en el PI 6.1, y la 704 sin carga, que no trae fila.
// Se recorta a 2026-1; la respuesta real trae también las filas de 2025-1 y 2025-2.
{
  "carrera": { "codigo": null, "nombre": null },
  "carreras": [ { "codigo": "IND", "nombre": "Ingeniería Industrial" } ],
  "secciones": [
    { "periodo": "2026-1", "asignatura": "5643", "asignatura_nombre": "Química General", "numero": "701",
      "profesores": ["Profesor Inventado Setecientos Uno"] },
    { "periodo": "2026-1", "asignatura": "5643", "asignatura_nombre": "Química General", "numero": "702",
      "profesores": ["Profesor Inventado Setecientos Dos"] },
    { "periodo": "2026-1", "asignatura": "5643", "asignatura_nombre": "Química General", "numero": "703",
      "profesores": ["Profesor Inventado Setecientos Tres"] }
  ],
  "filas": [
    { "seccion": 0, "carrera": "IND", "so": 6, "pi": "6.1", "estudiantes_por_nivel": [0, 0, 3, 2], "logrados": 5,
      "calificados": 5, "sin_evidencia": 0, "nivel_esperado": 3, "meta_pct": 80.0, "provisional": true, "competencias": [] },
    { "seccion": 1, "carrera": "IND", "so": 6, "pi": "6.1", "estudiantes_por_nivel": [0, 1, 2, 2], "logrados": 4,
      "calificados": 5, "sin_evidencia": 0, "nivel_esperado": 3, "meta_pct": 80.0, "provisional": true, "competencias": [] },
    { "seccion": 2, "carrera": "IND", "so": 6, "pi": "6.1", "estudiantes_por_nivel": [1, 1, 2, 1], "logrados": 3,
      "calificados": 5, "sin_evidencia": 0, "nivel_esperado": 3, "meta_pct": 80.0, "provisional": true, "competencias": [] }
  ]
}
```

| Clave | Tipo | Qué es |
| --- | --- | --- |
| `carrera` | objeto | `codigo` y `nombre` de la carrera elegida, o los dos en `null` con alcance CURSO sin `carrera` o fuera del alcance |
| `carreras` | lista | Las carreras del alcance con `codigo` y `nombre`, en orden de código, para el selector de carrera cuando hay más de una |
| `secciones[]` | lista | `periodo` («AAAA-C»), `asignatura` (código), `asignatura_nombre`, `numero` y `profesores`, la lista ordenada de los nombres de `acceso.usuario_autorizado` asignados en `acceso.docente_seccion`, vacía si nadie dicta la sección. En orden de periodo, código de asignatura y número |
| `filas[].seccion` | entero | Posición de su sección en `secciones`, desde 0 |
| `filas[].carrera` | texto | Código de la carrera de la carga |
| `filas[].so` y `filas[].pi` | entero y texto | El SO y el código del PI, como «6.1» |
| `filas[].estudiantes_por_nivel` | lista de 4 enteros | Calificados en los niveles 1 a 4 |
| `filas[].logrados` | entero o `null` | `n_esperado_o_superior` de la vista, `null` si la vista no lo da |
| `filas[].calificados` y `filas[].sin_evidencia` | enteros | `n_total` menos `n_sin_evidencia`, y `n_sin_evidencia` |
| `filas[].nivel_esperado` y `filas[].meta_pct` | entero o `null`, número o `null` | Los de su conjunto de reglas, con la meta en un decimal |
| `filas[].provisional` | booleano | Si su conjunto de reglas es provisional |
| `filas[].competencias` | lista | `codigo` y `estadio` (INICIAL, REFUERZO o LOGRADO) de cada competencia de la carrera de la carga cuyo SO incluye el de la fila, con el estadío de la asignatura en `abet.asignatura_competencia` del catálogo vigente. Vacía si la carrera no tiene ese mapeo, como IND-2026 (D-60) |
| `filas[].competencias[].nombre` y `filas[].competencias[].so` | texto y lista de enteros | Cambio del 2026-12-10 (propuesta). El nombre de la competencia, como «Trabajo colaborativo», y los números de los SO de la carrera a los que contribuye, en orden. Opcionales: un Back anterior no los manda, una competencia sin SO trae `so` vacío y P8 la escribe como «Sin Student Outcome asociado.» |
| `filas[].so_descripcion` | texto | Cambio del 2026-12-10 (propuesta). La descripción del SO de la fila, la misma de la ruta 12. Opcional: sin ella, P8 escribe solo «SO 5». Retirada el 2026-12-18 (spec 026, cuarto PR de AD-447). La descripción del SO viaja solo en `indicadores[].so_descripcion`. |

Cambio del 2026-12-10 (enmienda de la spec 011, propuesta). P8 escribe, debajo del lienzo, la leyenda «Competencias y Student Outcomes» con una definición por cada competencia que ofrece el segmentador «Competencia» en ese momento, con `nombre` y `so` de cada competencia y la descripción del SO que toma de `indicadores`. Si ninguna competencia de la respuesta trae `nombre` ni `so`, P8 no escribe la leyenda.

La lista de claves es cerrada, con las tres de la enmienda del 2026-12-10. La respuesta no trae correos, identificadores de cuenta, códigos ni nombres de estudiantes, `seccion_id`, `carga_id`, `subida_por`, `nombre_archivo` ni `sha256` (BR-RESULTADOS-18).

### 17.3 Cómo suma el Front (BR-RESULTADOS-19)

P8, P9 y P10 calculan cada medida sobre las filas que dejan los segmentadores con `src/servicios/tablero.ts`, con enteros y la mitad hacia arriba, que es lo que hace `ROUND(numeric)` de PostgreSQL con conteos no negativos (AD-241). Los vectores de `tests/tablero/vectores_redondeo.json` del Front corren en Vitest y, desde el Back con `ABET_FRONT_RAIZ`, contra PostgreSQL.

| Medida | Cálculo sobre las filas R | Redondeo |
| --- | --- | --- |
| Promedio Nota | S = suma de k por n_k, N = suma de n_k | `floor((200·S + N) / (2·N)) / 100`, nulo con N = 0 |
| % Alumnos 3-4 | L = suma de logrados, C = suma de calificados | `floor((2000·L + C) / (2·C)) / 10`, nulo con C = 0, con algún `logrados` nulo o con más de un nivel esperado |
| Meta | La `meta_pct` común de R | Nula si R trae metas distintas o alguna nula |
| En la meta | El porcentaje en décimos mayor o igual que la meta en décimos | Nulo si falta alguno de los dos, como `en_meta()` del Back |
| Alumnos Aprobados y Desaprobados | L, y C menos L | Enteros |
| Secciones Aprobadas y No Aprobadas | Cada sección suma sus filas visibles y está aprobada si está en la meta | Las secciones sin veredicto no cuentan |
| % Profesores Aprobados | A aprobadas entre A + B con veredicto | `floor((20000·A + T) / (2·T)) / 100`, con T = A + B |

### 17.4 Lo que esta sección no cubre

1. **Las rutas 23 a 25.** Se retiran antes de publicarse, con sus pruebas, y sus números quedan sin uso para no confundirlas con la 28.
2. **El clic en un visual.** Un clic en una columna, una tajada o una fila no filtra los demás visuales (AD-252). Los segmentadores son la única forma de filtrar.
3. **Las rutas 20 y 21**, que conservan su contrato de la sección 16.

### 17.5 Cambio del 2026-12-17, el tablero por rol (spec 026, propuesta)

La spec 026 del Back (`specs/026-tablero-por-rol/`, US-343 y US-344, FR-308 a FR-312, AD-436 a AD-439 y AD-442) abre la ruta 28 al profesor y cambia su forma sin quitar ninguna clave hasta el cuarto PR de AD-447. Las reglas son los cambios fechados del 2026-12-17 de BR-RESULTADOS-16, BR-RESULTADOS-18, BR-RESULTADOS-19 y BR-RESULTADOS-22, y BR-RESULTADOS-24. Esta sección manda sobre 17.2 y 17.3 donde difieren.

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 28 | GET | `/api/tablero` y `/api/tablero?carrera=AMB` | Sí | 200 | Devuelve al PROFESOR las filas de sus secciones y a la coordinación las de su alcance, con cada SO y cada PI una sola vez en `indicadores` | US-343 y US-344 (spec 026) | BR-RESULTADOS-16, BR-RESULTADOS-18, BR-RESULTADOS-22 y BR-RESULTADOS-24 | cambia (propuesta) |

- **Guardián.** La ruta usa `permisos.puede_ver_tablero()`, que deja pasar a una cuenta activa PROFESOR o COORDINADOR (AD-436). La cuenta inactiva sigue en 403 `SOLO_COORDINACION` con «Esta página es de la Coordinación.», y la petición sin sesión en 401. Cambio del 2026-12-18 (T787): por HTTP, la capa de sesión responde 401 a una cuenta dada de baja antes de llegar al guardián, porque la sesión vigente exige la cuenta activa, así que el 403 del guardián solo alcanza a la petición cuya sesión pasó un instante antes de la baja. `puede_ver_avance()` no cambia, así que el PROFESOR sigue en 403 en las rutas 17, 19 a 22 y 29.
- **Secciones del profesor.** Para el PROFESOR, `secciones` trae las de `acceso.docente_seccion` con carga PUBLICADA en todos sus periodos, como ya filtra `_ALCANCE` de `app/permisos.py`. `carrera` vale `null` en sus dos claves, `carreras` trae las carreras de sus cargas y el parámetro `carrera` solo filtra la carrera de la carga, como con el alcance CURSO.
- **Profesores vacía.** Para el PROFESOR, cada `secciones[].profesores` va vacía, también en la sección que comparte con otro docente, porque su vista no nombra profesores (AD-437). La coordinación sigue recibiendo los nombres de su alcance.
- **Indicadores.** La respuesta suma `indicadores`, una entrada por combinación de carrera de la carga, versión de catálogo, SO y PI presente en `filas`, y cada fila suma `indicador`, la posición de su entrada desde 0 (AD-438). El mismo código de PI en AMB y en IND da dos entradas, cada una con la descripción de su catálogo. `filas[].so_descripcion` se retiró el 2026-12-18 con el cuarto PR, cuando el Front ya lee `indicadores`.
- **Tope.** Un cuerpo serializado de más de 4,0 MB (4 000 000 bytes) responde 413 con «El tablero supera el tamaño que el servidor puede entregar.», en lugar del tope de 10 000 filas, porque con las descripciones reales 10 000 filas pesan unos 5,8 MB, por encima de los 4,5 MB de Vercel (AD-439). Las pruebas bajan el tope.
- **Filtro de curso de la coordinación (cambio del 2026-12-24, US-399).** P8 y P9 ofrecen el mosaico CURSO a la coordinación del curso cuando `secciones[]` trae más de una `asignatura`. El Front lo decide con la respuesta que ya lee, sin ruta, campo ni permiso nuevos (AD-510 y AD-511).
- **Lo que no cambia.** El alcance de la coordinación, la forma compacta, la transacción READ ONLY con REPEATABLE READ, el 422 de la carrera mal formada, `Cache-Control: no-store` y la línea `evento=consulta_tablero`, que suma la del PROFESOR sin nombres ni correos.

```jsonc
// Respuesta 200 para profesor.701@example.invalid, con datos inventados. Dicta la 701 de 2026-1, que comparte con otro docente.
// Se recorta a una fila; la respuesta real trae una por PI de cada carga PUBLICADA de sus secciones en todos sus periodos.
{
  "carrera": { "codigo": null, "nombre": null },
  "carreras": [ { "codigo": "IND", "nombre": "Ingeniería Industrial" } ],
  "secciones": [
    { "periodo": "2026-1", "asignatura": "5643", "asignatura_nombre": "Química General", "numero": "701", "profesores": [] }
  ],
  "indicadores": [
    { "carrera": "IND", "so": 6, "pi": "6.1", "so_descripcion": "Descripción inventada del SO 6.",
      "pi_descripcion": "Descripción inventada del PI 6.1." }
  ],
  "filas": [
    { "seccion": 0, "indicador": 0, "carrera": "IND", "so": 6, "pi": "6.1", "estudiantes_por_nivel": [0, 0, 3, 2], "logrados": 5,
      "calificados": 5, "sin_evidencia": 0, "nivel_esperado": 3, "meta_pct": 80.0, "provisional": true, "competencias": [] }
  ]
}
```

| Clave | Tipo | Qué es |
| --- | --- | --- |
| `indicadores[]` | lista | Una entrada por combinación de carrera de la carga, versión de catálogo, SO y PI presente en `filas`, en orden estable de carrera, SO y PI. Lista cerrada de cinco claves |
| `indicadores[].carrera`, `indicadores[].so` y `indicadores[].pi` | texto, entero y texto | La carrera de la carga, el número del SO y el código del PI, como «6.1» |
| `indicadores[].so_descripcion` y `indicadores[].pi_descripcion` | texto o `null` | Las descripciones de `abet.so` y `abet.pi` del catálogo de esa carrera y versión. Un Front que no las recibe escribe solo «SO 6» o «PI 6.1», sin globo vacío (FR-320) |
| `filas[].indicador` | entero | Posición de la entrada de la fila en `indicadores`, desde 0 |
| `secciones[].profesores` | lista | Vacía para el PROFESOR. Para la coordinación, la de 17.2 |

**Cómo suma el Front desde la spec 026.** Las medidas de 17.3 siguen para el porcentaje con nivel 3 o 4, la meta, el estado y las secciones aprobadas. Promedio Nota, % Profesores Aprobados y Alumnos Aprobados y Desaprobados salen del Front en el tercer PR de AD-447, con sus vectores `promedio` y `porcentaje_de_secciones`, y el paso del Back deja de exigirlos en el segundo PR, antes de que el Front los quite (FR-312 y AD-443). La spec 026 suma estas medidas, con los mismos enteros y la misma mitad hacia arriba.

| Medida | Cálculo sobre las filas R | Redondeo |
| --- | --- | --- |
| Distancia a la meta | La meta menos el porcentaje de R, los dos ya en décimos | Ninguno nuevo. Nula si falta el porcentaje o la meta |
| Faltan para la meta | Con L y C sumados de las filas de un PI, el menor n entre 0 y C cuyo porcentaje redondeado llega a la meta, menos L, y 0 si L ya llega | La regla de BR-RESULTADOS-20 y de `alumnos_para_la_meta()` del Back. Nulo con C = 0 o sin meta, y nunca la suma de los faltantes de cada sección (AD-442) |
| Cursos en la meta | Cada curso suma sus filas visibles y llega si su porcentaje alcanza la meta | Como las secciones aprobadas |
| SO | Cada SO suma las filas visibles de sus PI | Como el porcentaje |

**El vector `faltan_para_la_meta`.** `tests/tablero/vectores_redondeo.json` del Front suma la clave `faltan_para_la_meta`, una lista de casos con `logrados` y `calificados` enteros, `meta` como texto con punto, igual que en `en_meta`, y `esperado` entero o `null`. Vitest lo corre contra el Front, y el Back con `ABET_FRONT_RAIZ` contra el mayor entre 0 y `alumnos_para_la_meta(calificados, meta)` menos `logrados`, con `null` cuando no hay calificados o meta (FR-312). Entra en el primer PR de AD-447 sin quitar ningún vector.

| `logrados` | `calificados` | `meta` | `esperado` | Por qué |
| --- | --- | --- | --- | --- |
| 18 | 25 | «80.0» | 2 | 72,0 % pide 20 alumnos |
| 15 | 20 | «80.0» | 1 | 6 de 10 y 9 de 10 sumados dan 75,0 %, y no 2 como la suma de cada sección |
| 1599 | 2000 | «80.0» | 0 | 79,95 % se redondea a 80,0 % y llega |
| 12 | 16 | «81.3» | 1 | 13 de 16 da 81,25 %, que se redondea a 81,3 % y llega |
| 0 | 0 | «80.0» | `null` | Sin calificados no hay faltantes |
| 4 | 5 | `null` | `null` | Sin meta no hay faltantes |

**Lo que esta sección no cubre.** El clic en una barra sigue sin filtrar las demás piezas (AD-252). Las rutas 20 y 21 conservan su contrato de la sección 16, y P6 sigue sin nombres ni orden por resultado (BR-RESULTADOS-10).

## 18. Ruta de la spec 012, los R-17 del curso en un .zip para la coordinación

> **Contrato del 2026-12-02 (T011 de la spec 012, aprobada por Jefferson en el chat el mismo día, «Apruebo la 012»).** Esta sección traslada la ruta 19 y el campo `r17` de la ruta 17 de la spec 012 del Back (`specs/012-zip-r17-coordinacion/`, US-109 a US-112, con J-78 a J-81 y D-61 a D-65) antes de su código. Retoma la ruta 19 que la sección 15 reservó (J-55), sin cerrar D-53. Sus reglas son BR-R17-15 y BR-R17-16 de `specs/features/r17/r17.spec.md` y BR-AVANCE-06 de `specs/features/avance/avance.spec.md`, todas propuestas. D-61, D-63, D-64 y D-65 siguen con su valor provisional (D-62 se cierra el 2026-12-15, sección 18.5), y la construcción va en `feat/012-zip-r17-coordinacion` sin fusionarse a `develop` antes del 2026-12-12 (J-81). Los ejemplos usan solo datos inventados.

### 18.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 19 | GET | `/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643` | Sí | 200 | Entrega a la coordinación, en un solo .zip, el R-17 de cada sección del curso con su R-17 listo | US-109 y US-110 (spec 012) | BR-R17-15 y BR-R17-16 | nueva (propuesta) |
| 17 | GET | `/api/avance?periodo=2026-1` | Sí | 200 | Suma a cada sección el objeto `r17` con `listo`, `motivo` y `provisional` | US-111 (spec 012) | BR-AVANCE-06 y BR-R17-16 | aditivo (propuesta) |

La ruta 19 existe porque «Cargar paquete ZIP» de la Colección de contenido institucional de Blackboard es la única vía sin contraseñas para que los R-17 lleguen al Portafolio de Medición, ya que la API REST pública de Blackboard solo lee la Colección. La ruta 7 no cambia de forma, de código ni de mensajes.

### 18.2 `GET /api/resumen-curso/r17.zip`: R-17 listos del curso en un .zip (BR-R17-15)

La ruta atiende solo a la cuenta COORDINADOR, con el guardián de la ruta 20 (sección 16.2). El .zip es de un curso y un periodo, y `asignatura` es obligatoria mientras D-61 siga abierta. Sin `periodo`, la API usa `PERIODO_VIGENTE`, como las rutas 17 y 20. Las secciones salen de `secciones_visibles()` filtradas por la asignatura y el periodo, y cada una aporta como máximo el R-17 de su carga PUBLICADA.

```
GET /api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643
```

```text
// Respuesta 200 para coordinador.quimica@example.invalid, con datos inventados.
// La 701 y la 702 de 5643 tienen su R-17 listo, la 703 está publicada sin declaración y la 704 no tiene carga.
Content-Type: application/zip
Content-Disposition: attachment; filename="R017_5643_2026-1.zip"; filename*=UTF-8''5643%20QU%C3%8DMICA%20GENERAL.zip
Cache-Control: no-store
X-Content-Type-Options: nosniff

// Entradas del .zip, en orden de número de sección, sin carpeta de periodo ni de curso
701/R017_5643_701_2026-1_PROVISIONAL.xlsx
702/R017_5643_702_2026-1_PROVISIONAL.xlsx
```

Reglas y por qué existen.

- Entra al .zip la sección cuyo R-17 está listo, es decir, la que tiene carga PUBLICADA, cabe en la plantilla (BR-R17-08) y tiene la declaración vigente completa (BR-R17-12). Una sección cuya generación lanza una razón de `R17NoDisponible` (`DeclaracionPendiente`, `SeccionSuperaPlantilla` o `CargaNoPublicada`, que la ruta 17 llama `SIN_CARGA_PUBLICADA`) se omite sin fallar el .zip, y cualquier otro error, como una falla de la base, aborta toda la respuesta con el 500 de ERROR_INTERNO y sin un .zip parcial. Una carga REEMPLAZADA no entra, y su sucesora genera un R-17 con el mismo nombre.
- Cada entrada es el mismo archivo que la ruta 7 entrega a esa cuenta, y el nombre del archivo es el mismo que da la ruta 7, con el sufijo `_PROVISIONAL` mientras el conjunto de reglas no esté aprobado (BR-R17-05). Hoy todos los conjuntos están en BORRADOR, así que todos los R-17 entran como provisionales (D-64). Un R-17 definitivo se llama sin sufijo y no sobrescribe al provisional que ya está en Blackboard.
- La ruta de cada entrada es `NNN/` más el nombre del R-17, con el número de la sección y sin carpeta de periodo ni de curso, y la arma una sola función pura del Back (propuesta, `abet_carga/r17_zip.py`). El nombre del .zip es el código y el nombre de la asignatura en mayúsculas, como la carpeta del curso en el Portafolio, con la limpieza de caracteres de control y de «/», «\», «:», «*», «?», «"», «<», «>» y «|», NFC, `upper()` y un corte a 100 caracteres. Las entradas son solo ASCII, y el nombre con tildes viaja en `filename*` de la cabecera. La estructura es la de la captura 4 de Claudia León, que cierra D-62 el 2026-12-15, y no lleva nombres de profesores.
- Las entradas van en orden de número de sección, y dos descargas del mismo curso y periodo traen los mismos nombres en el mismo orden. Sus bytes difieren, porque openpyxl escribe la hora en cada libro, y Blackboard sobrescribe por nombre y no por bytes.
- Una sección con varios profesores lleva una sola carpeta, porque la carpeta se nombra por la sección. Los nombres de los profesores siguen solo en D10 del R-17 (BR-R17-14).
- La ruta abre una sola transacción de solo lectura con aislamiento REPEATABLE READ, no escribe en la base y no necesita migraciones. Cada descarga deja una línea en el registro `abet.api` con `evento=descarga_r17`, `usuario_id`, `periodo`, `asignatura` y las secciones incluidas y omitidas, sin correos, nombres ni códigos de estudiante.
- El .zip no suma datos de personas a los que la ruta 7 ya entrega a esa cuenta, y ningún nombre de carpeta o de archivo trae un correo, un nombre de persona ni un código de estudiante. Quién ve en la Colección los R-17 subidos, que traen códigos de estudiante, los nombres de los profesores en D10 y el correo de quien subió la carga en la hoja «Constancia», lo decide D-65.
- El .zip se arma en memoria y su tope es de 4 000 000 bytes, por debajo de los 4,5 MB que Vercel admite como cuerpo de una respuesta. Un curso como Química General, con unas 18 secciones de unos 30 KB, ronda los 0,55 MB. La API no fija `maxDuration` hasta que T060 mida el curso más grande (J-80). Si la función no responde a tiempo, rige la fila de 502 o 504 de la sección 8.
- El navegador la pide con `fetch` y credenciales y lee el nombre del archivo en `Content-Disposition`, porque una navegación directa no muestra el `detail` de un 409 o de un 413 (AD-130). Prefiere `filename*` si cumple la lista cerrada de la sección 18.5 y, si no, usa `filename` o `R017_CODIGO_AAAA-C.zip`.

Errores, en el orden 401, 403 y 422 con los dos 422 en el orden periodo y asignatura, todos sin rastro en la base, y después 409, 413 y 500.

| Código | Cuándo | `detail` |
|---|---|---|
| 401 | Sin sesión o con la sesión vencida | «La sesión venció. Ingrese otra vez.» |
| 403 | Una cuenta PROFESOR, con el código `SOLO_COORDINACION` | «Esta página es de la Coordinación.» |
| 422 | `periodo` con otra forma que AAAA-C | «El periodo no tiene la forma AAAA-C.» |
| 422 | `asignatura` ausente o sin la forma de un código de 4 o 6 cifras | «La asignatura no tiene la forma de un código de 4 o 6 cifras.» |
| 409 | Ninguna sección queda en el .zip | «Ninguna sección del curso tiene R-17 listo en el periodo.» (propuesta) |
| 413 | El .zip armado supera 4 000 000 bytes | «El .zip del curso supera el tamaño que el servidor puede entregar. Descargue los R-17 de cada sección en Cargas.» (propuesta) |
| 500 | Un error no previsto, con la transacción deshecha | «Ocurrió un error interno. Intente de nuevo.» |

- El 409 tiene un solo mensaje para tres casos, el curso fuera del alcance de la cuenta, el curso sin secciones en el periodo y el curso sin ningún R-17 listo, para no revelar si el curso existe, como hace la ruta 20 con su 200 vacío. La ruta nunca responde un .zip vacío.
- El 413 es de la API y sale antes que el tope de Vercel, así que no es el 413 de la sección 8. El mensaje manda a la persona a descargar cada R-17 en Cargas (P5), donde la ruta 7 los entrega uno por uno.
- La ruta entra en la prueba que recorre las rutas registradas (BR-ACCESO-10) y en la lista de rutas con sesión (J-25).

### 18.3 El campo aditivo `r17` de la ruta 17 (BR-AVANCE-06)

La ruta 17 conserva su forma, sus reglas y su orden de errores (secciones 14 y 15.5), y cada elemento de `secciones` suma el objeto `r17`, que dice si el R-17 de esa sección está listo y, si no, por qué.

```jsonc
// Respuesta 200 para coordinador.quimica@example.invalid en 2026-1, con datos inventados.
// La 701 tiene su R-17 listo, la 702 está publicada sin declaración, la 703 tiene solo una carga rechazada y la 704 no tiene profesor.
{
  "periodo": "2026-1",
  "conteo": { "secciones": 4, "PUBLICADA": 2, "CON_RECHAZO": 1, "SIN_CARGA": 0, "SIN_PROFESOR": 1, "SIN_PLAN": 0 },
  "secciones": [
    { "seccion_id": 21, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "701", "etapa": "PUBLICADA", "carga_id": 31,
      "r17": { "listo": true, "motivo": null, "provisional": true } },
    { "seccion_id": 22, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "702", "etapa": "PUBLICADA", "carga_id": 32,
      "r17": { "listo": false, "motivo": "DECLARACION_PENDIENTE", "provisional": null } },
    { "seccion_id": 23, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "703", "etapa": "CON_RECHAZO", "carga_id": null,
      "r17": { "listo": false, "motivo": "SIN_CARGA_PUBLICADA", "provisional": null } },
    { "seccion_id": 24, "asignatura": { "codigo": "5643", "nombre": "Química General" },
      "numero": "704", "etapa": "SIN_PROFESOR", "carga_id": null,
      "r17": { "listo": false, "motivo": "SIN_CARGA_PUBLICADA", "provisional": null } }
  ]
}
```

Reglas y por qué existen.

- `r17` trae las claves `listo` (booleano), `motivo` y `provisional`. Para un R-17 listo, `provisional` es verdadero si alguna fila de la carga en `abet.v_r17_por_pi` tiene esa marca. Para un R-17 pendiente, vale `null`. `motivo` es `null` cuando `listo` es verdadero, y `SIN_CARGA_PUBLICADA`, `SUPERA_PLANTILLA` o `DECLARACION_PENDIENTE` cuando es falso. Es un campo aditivo de BR-AVANCE-04, así que las demás claves, el orden y el conteo no cambian.
- `SIN_CARGA_PUBLICADA` significa que la sección no tiene carga PUBLICADA, también con una carga RECHAZADA, EN_CURSO o REEMPLAZADA y ninguna PUBLICADA. `SUPERA_PLANTILLA` significa que la carga PUBLICADA tiene más PI o más mediciones que las filas fijas de la plantilla (BR-R17-08). `DECLARACION_PENDIENTE` significa que la carga PUBLICADA no tiene la declaración vigente completa (BR-R17-12), aunque su etapa siga siendo PUBLICADA (BR-AVANCE-03).
- Si se dan dos motivos, manda el anterior en el orden de la lista, que es el orden en que `_generar()` comprueba. Una carga que no cabe en la plantilla y no tiene declaración trae `SUPERA_PLANTILLA`.
- El valor sale de `r17.disponibilidad()` (propuesta), la función que `_generar()` también llama antes de armar el libro, así que las rutas 17, 7 y 19 dicen lo mismo de cada sección. Las secciones con `listo` verdadero son exactamente las del .zip, y una sección con `listo` falso y una carga PUBLICADA recibe de la ruta 7 el 409 o el 422 de su motivo (sección 13.6 y sección 6).
- La comprobación no carga la plantilla ni arma ningún libro. La respuesta sigue sin cifras del R-17, porcentajes, niveles, correos, nombres de personas ni códigos de estudiante.
- El Front cuenta las secciones con R-17 listo con estas cifras y escribe el motivo de cada sección que no está lista, sin recalcular nada (US-112).

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). `r17` suma `declarada` y `descargado`, con la misma regla que la ruta 4 (sección 24.7). `descargado` habla de la cuenta de la sesión, no del profesor de la sección.

### 18.4 Lo que esta sección no cubre

1. **El .zip de toda la carrera** (C-02), que espera a D-61. La coordinación de la carrera elige un curso en P7 y descarga un .zip por curso, y la coordinación de un curso descarga solo el suyo.
2. **El .zip para el profesor** (C-07), porque el profesor ya descarga el R-17 de cada una de sus secciones en la ruta 7.
3. **Un .zip idéntico byte a byte entre descargas** (C-14), por la hora que escribe openpyxl en cada libro.
4. **La subida del .zip a la Colección** (C-23 y C-24). La API REST pública de Blackboard solo lee la Colección, y la coordinación sube el .zip a mano con «Cargar paquete ZIP».
5. **Las decisiones de la carrera.** D-63 (enlace de la carpeta), D-64 (los R-17 provisionales en el Portafolio) y D-65 (quién ve los R-17 subidos, que depende de que T005 compruebe en Staging los permisos que heredan las carpetas creadas por el .zip) siguen con su valor provisional. D-62 (nombres de las carpetas del Portafolio de Medición) se cierra el 2026-12-15 con el correo de Claudia León (sección 18.5).
6. **El código de la ruta 19 y del campo `r17`**, que construyen T020 a T024 del Back. Hasta entonces las pruebas del Front usan la API simulada.

### 18.5 Cambio del 2026-12-15, el nombre del .zip y su estructura (J-193)

> **Cambio del 2026-12-15 (spec 012, FR-004, FR-005, FR-010 y FR-011 enmendados).** Pedido de Jefferson a partir del correo «Zip R17 Prueba» de Claudia León del 2026-12-14 y de sus capturas del Portafolio de Medición. La enmienda cierra D-62, que estaba provisional hasta ese día. El texto de la sección 18.2 se ajusta a lo nuevo, y la forma anterior, con la ruta `AAAA-C/CODIGO Nombre de la asignatura/Sección NNN/` y el nombre `R017_CODIGO_AAAA-C.zip`, queda dicha aquí.

- **Cabecera.** `Content-Disposition: attachment; filename="R017_5643_2026-1.zip"; filename*=UTF-8''5643%20QU%C3%8DMICA%20GENERAL.zip`. `filename` sigue solo en ASCII y sirve de respaldo, porque Starlette escribe las cabeceras en latin-1. `filename*` lleva el nombre codificado según la RFC 5987 (Request for Comments 5987, la norma de los parámetros de cabecera con caracteres fuera de ASCII).
- **Entradas.** La raíz del .zip trae una carpeta por sección, nombrada con su número, con su R-17 dentro, por ejemplo `701/R017_5643_701_2026-1_PROVISIONAL.xlsx`. La coordinación entra a la carpeta del curso del periodo y lo sube ahí con «Cargar paquete ZIP», que en Learn 4001.9 es «Cargar» y luego «Cargar y descomprimir» (T080, 2026-12-15).
- **Lista cerrada del Front (J-193).** El Front lee primero `filename*` con `UTF-8''`, decodifica con `decodeURIComponent` dentro de un `try`, pasa el resultado a NFC y lo acepta solo si cumple `^[0-9]{4}(?:[0-9]{2})? [0-9A-ZÁÉÍÓÚÜÑ().,'-](?:[0-9A-ZÁÉÍÓÚÜÑ ().,'-]*[0-9A-ZÁÉÍÓÚÜÑ(),'-])?\.zip$`, no trae «..» y no pasa de 100 caracteres antes de «.zip», el tope de FR-005. Los parámetros se leen enteros, así que un `filename*` escrito dentro del valor de otro parámetro entre comillas no cuenta. Si no cumple, usa `filename` cuando coincide con el patrón ASCII de siempre y, si no, `R017_{asignatura}_{periodo}.zip`.
- **Curso con dos SO.** El mismo .zip sirve en la carpeta del curso de cada SO, valor provisional de D-117 hasta que la coordinación diga si necesita un .zip por SO. **Cambio del 2026-12-15 (spec 024).** D-117 se cierra con un .zip por SO, pedido con el parámetro `so` (sección 23.4).
- **Pendiente.** La prueba en Staging de un .zip sin carpeta raíz subido dentro de una carpeta de curso que ya trae la carpeta de la sección (T080, de Jefferson) sigue abierta.

## 19. Ruta de la spec 016, el R-18 propuesto de un curso para la coordinación

> **Contrato del 2026-12-07 (T014 de la spec 016, propuesta pendiente de la aprobación de Jefferson).** Esta sección traslada la ruta 22 y el campo `puede_subir` de la ruta 4 de la spec 016 del Back (`specs/016-r18-y-doble-rol/`, US-129, US-132, US-135 y US-142, con D-72 a D-76 y J-101 a J-113 en su valor provisional) antes de su código. Sus reglas serán BR-R18-01 a BR-R18-07 de `specs/features/r18/r18.spec.md` y BR-ACCESO-17 de `specs/features/acceso/acceso.spec.md`, todas propuestas. Mientras no llegue la plantilla oficial de la carrera (D-72), el R-18 es una propuesta armada desde las cifras del R-17, y cada hoja lo dice. Los ejemplos usan solo datos inventados.

> **Cambio del 2026-12-10 (spec 022 del Back, propuesta).** El R-18 propuesto que describe esta sección se retira. La ruta 22 entrega el R-18 oficial, con las hojas «I_y_II», «III_y_IV», «Resumen por categorías» y «Constancia», el nombre `R018_{codigo}_{periodo}.xlsx` o `R018_{codigo}_{periodo}_PROVISIONAL.xlsx` y los 409 del análisis del curso, y la sección 22.5 fija sus cambios. Este texto queda como antecedente y la sección 22 manda sobre él. Las hojas «Curso», «Por sección», «Acciones de mejora» y «Síntesis por PI» de 19.2 y 20.6 dejan de existir.

### 19.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 22 | GET | `/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002` | Sí | 200 | Entrega a la coordinación el R-18 propuesto de un curso en un libro de seis hojas desde la spec 017 (cinco en la spec 016) | US-129 a US-132 y US-142 | BR-R18-01 a BR-R18-07 | nueva (propuesta) |
| 4 | GET | `/api/secciones?periodo=2026-2` | Sí | 200 | Suma a cada sección el booleano `puede_subir` | US-135 | BR-ACCESO-17 | aditivo (propuesta) |

La ruta 22 existe porque la coordinación necesita llevar a la reunión de mejora las cifras de todas las secciones de un curso sin armarlas a mano, y porque «Solo coordinación» fue la respuesta de Jefferson a quién la descarga. Las rutas 7, 19 y 20 no cambian de forma, de código ni de mensajes.

### 19.2 `GET /api/resumen-curso/r18.xlsx`: R-18 propuesto de un curso (BR-R18-01)

La ruta atiende solo a la cuenta COORDINADOR, con el guardián de las rutas 19 y 20 (secciones 16.2 y 18.2). El libro es de un curso y un periodo, y `asignatura` es obligatoria. Sin `periodo`, la API usa `PERIODO_VIGENTE`, como las rutas 17, 19 y 20. Las secciones salen de `secciones_visibles()` filtradas por la asignatura, y las cifras salen de la misma función interna que la ruta 20, así que las dos rutas dicen lo mismo de cada PI.

```
GET /api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002
```

```text
// Respuesta 200 para direccion.amb@example.invalid, con datos inventados.
// La 410 y la 411 de 450002 tienen carga publicada y declaración vigente.
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="R018_450002_2026-2_PROPUESTA.xlsx"
Cache-Control: no-store
X-Content-Type-Options: nosniff

// Hojas del libro, en orden
Curso · Indicadores del curso · Por sección · Acciones de mejora · Síntesis por PI · Constancia
```

Reglas y por qué existen.

- La celda A1 de cada hoja dice «PROPUESTA. Este formato no es la plantilla oficial del R-18 de la carrera.», las cabeceras de cada tabla empiezan en la fila 2 o más abajo, y el título y el asunto del libro dicen «R-18 propuesto». El nombre del archivo termina en `_PROPUESTA` para que nadie lo confunda con el formato oficial.
- «Curso» trae el documento, la carrera, el periodo, el código y el nombre de la asignatura, las secciones del curso y las que tienen carga publicada, si los indicadores son provisionales y la hora de generación en Lima. «Indicadores del curso» trae una fila por PI con los niveles 1 a 4, los sin evidencia, el total, los calificados, los logrados, el logro sobre calificados, si está en la meta y los conteos de secciones en la meta, debajo de la meta y sin dato. «Por sección» trae lo mismo por PI y sección, con la sección sin carga publicada y sus cifras vacías. Una cifra nula queda como celda vacía y nunca como 0.
- «Acciones de mejora» copia, de la declaración vigente de cada carga, el tipo, la causa, la acción, el logro y la meta declarados, el semáforo y la fecha. No lee el borrador y no trae quién declaró ni responsable, plazo o estado. «Constancia» dice de qué carga sale cada sección incluida, su carrera y su conjunto de reglas, y el motivo de cada sección omitida, `SIN_CARGA_PUBLICADA` o `DECLARACION_PENDIENTE`.
- Cambio del 2026-12-08 (spec 017, propuesta). El libro pasa a seis hojas, con «Síntesis por PI» entre «Acciones de mejora» y «Constancia», y «Acciones de mejora» pasa a trece columnas con «Categorías de la causa» y «Categorías de la acción» al final. La enmienda fechada de la spec 016 del Back llega con su tarea T012, antes del primer código de la 017, y mientras tanto las reglas del libro son BR-R18-02, BR-R18-04 y BR-R18-08 a BR-R18-15 de `specs/features/r18/r18.spec.md`. Donde esta sección dice cinco hojas o once columnas, rige la cifra de la 017.
- El libro no lleva códigos de estudiante, correos ni nombres de profesores. La causa y la acción se copian tal como las declara el profesor, bajo BR-MEJORA-10.
- La ruta lee en una sola transacción de solo lectura con aislamiento REPEATABLE READ, no escribe en la base y no necesita migraciones. Cada descarga deja una línea de registro `abet.api` con `evento=descarga_r18`, `usuario_id`, `periodo`, `asignatura` y las secciones incluidas y omitidas, sin correos ni nombres. Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). La ruta lee y escribe en una sola transacción `REPEATABLE READ` de lectura y escritura, anota cada 200 en `abet.descarga` de V1_24 y conserva su línea `evento=descarga_r18` (sección 24.6).
- El navegador la pide con `fetch` y credenciales y lee el nombre del archivo en `Content-Disposition` solo si cumple el patrón `[A-Za-z0-9][A-Za-z0-9._-]{0,120}.xlsx`. Si no lo cumple, guarda el archivo como `R018_{asignatura}_{periodo}_PROPUESTA.xlsx`. Una navegación directa no muestra el `detail` de un 409, por eso P8 no usa un enlace. Un 200 cuyo tipo no sea un libro de Excel no se guarda como archivo.

Errores, en el orden 401, 403 y 422 con los dos 422 en el orden periodo y asignatura, todos sin lectura de secciones, y después los dos 409.

| Código | Cuándo | `detail` |
|---|---|---|
| 401 | Sin sesión o con la sesión vencida | «La sesión venció. Ingrese otra vez.» |
| 403 | Una cuenta PROFESOR, con el código `SOLO_COORDINACION` | «Esta página es de la Coordinación.» |
| 422 | `periodo` con otra forma que AAAA-C, con el código `PERIODO_MAL_FORMADO` | «El periodo no tiene la forma AAAA-C.» |
| 422 | `asignatura` ausente o sin la forma de un código de 4 o 6 cifras, con el código `ASIGNATURA_MAL_FORMADA` | «La asignatura no tiene la forma de un código de 4 o 6 cifras.» |
| 409 | Las cargas publicadas del curso en el periodo son de más de una carrera, con el código `CURSO_DE_VARIAS_CARRERAS` | «El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18 propuesto.» (propuesta) |
| 409 | Ninguna sección del curso, dentro del alcance de la cuenta, tiene una carga publicada, con el código `SIN_R18_LISTO` | «Ninguna sección del curso tiene una carga publicada para el R-18.» (propuesta) |

- El 409 `SIN_R18_LISTO` tiene un solo mensaje para el curso fuera del alcance de la cuenta, el curso sin secciones en el periodo y el curso sin ninguna carga publicada, para no revelar si el curso existe (J-106). La ruta nunca responde un libro vacío.
- La ruta entra en la prueba que recorre las rutas registradas (BR-ACCESO-10) y en la lista de rutas con sesión (J-25).

### 19.3 El campo aditivo `puede_subir` de la ruta 4 (BR-ACCESO-17)

La ruta 4 conserva su forma, sus reglas y su orden de errores (sección 5), y cada sección suma el booleano `puede_subir`, que la API calcula con la misma regla de `puede_subir()` de `app/permisos.py`.

```jsonc
// Respuesta 200 para direccion.amb@example.invalid, cuenta COORDINADOR con alcance de la carrera AMB que dicta 450004 sección 410, con datos inventados.
[
  {
    "seccion_id": 41,
    "asignatura": { "codigo": "450004", "nombre": "Curso Inventado de Prueba" },
    "numero": "410",
    "periodo": "2026-2",
    "pi": ["6.2"],
    "tiene_plan": true,
    "estado": "SIN_CARGA",
    "carga_id": null,
    "filas_leidas": null,
    "filas_aceptadas": null,
    "puede_subir": true
  },
  {
    "seccion_id": 1,
    "asignatura": { "codigo": "450002", "nombre": "Principios de Ingeniería Sostenible" },
    "numero": "410",
    "periodo": "2026-2",
    "pi": ["5.1", "5.2", "5.3"],
    "tiene_plan": true,
    "estado": "PUBLICADA",
    "carga_id": 7,
    "filas_leidas": 11,
    "filas_aceptadas": 11,
    "puede_subir": false
  }
]
```

Reglas y por qué existen.

- Para un PROFESOR vale `true` en cada una de sus secciones. Para una cuenta COORDINADOR vale `true` solo en la sección donde tiene fila de docente y que está dentro de su alcance, y `false` en las demás, que ve para leer. La lectura y el reemplazo de la coordinación no cambian.
- Un valor `true` no dice que la subida vaya a aceptarse. Dice dónde ofrecer «Subir export», y la ruta 5 sigue decidiendo con sus reglas y sus errores (BR-CARGA y BR-PERIODO-04). Una sección sin plan sigue sin poder subir.
- Es un campo aditivo, y las demás claves de la ruta 4 no cambian. Si la respuesta no trae el campo, que es un Back anterior, P2 decide con el rol como hasta ahora, y el PROFESOR ve «Subir export» y la coordinación no.

### 19.4 Lo que esta sección no cubre

1. **La plantilla oficial del R-18** (D-72). Mientras no llegue, el libro es una propuesta marcada como tal en cada hoja.
2. **Los alumnos que faltan para la meta y el promedio de nivel.** Jefferson pide el porcentaje que llega a la meta, y esas columnas quedan fuera de alcance.
3. **Un R-18 de toda la carrera o de varios cursos.** La ruta entrega un curso por pedido.
4. **El código de la ruta 22 y del campo `puede_subir`**, que construyen T030 a T037 del Back. Hasta entonces las pruebas del Front usan la API simulada.

## 20. Rutas de la spec 017, clasificación de causas y acciones por categoría

> **Contrato del 2026-12-08 (T013 de la spec 017 del Back, propuesta pendiente de la aprobación de Jefferson).** Esta sección traslada los cambios aditivos de las rutas 14 a 16 de la spec 017 del Back (`specs/017-clasificacion-y-sintesis/`, US-143 a US-147, con AD-194 a AD-203, D-77 a D-82 y J-115 a J-120 en su valor provisional) antes de su código. Las rutas 14 a 16 dependen de J-119 (la variable `EXIGIR_CLASIFICACION` en dos pasos) y de J-120 (la herencia del reemplazo con cambio de tipo). Sus reglas serán BR-MEJORA-17 a BR-MEJORA-21, BR-MEJORA-23 y BR-MEJORA-24 de `specs/features/mejora/mejora.spec.md`, todas propuestas. Los ejemplos usan solo datos inventados.

### 20.1 Resumen

No nace ninguna ruta. Las rutas 14, 15 y 16 de la sección 13 suman las categorías de la causa y de la acción de cada indicador de desempeño (performance indicator, PI), y todas las claves nuevas son aditivas. Un cliente que no las conoce sigue funcionando mientras la variable `EXIGIR_CLASIFICACION` del Back valga 0. Las rutas 7 y 22 no cambian de forma, y el libro de la ruta 22 pasa a seis hojas (sección 20.6).

| # | Ruta | Cambio | Historia | Reglas | Estado |
|---|---|---|---|---|---|
| 14 | `GET /api/cargas/{carga_id}/mejora` | Clave `categorias` con el catálogo, y `categorias_causa` y `categorias_accion` en cada elemento de `borrador.indicadores` y de `declaracion.indicadores` | US-144, US-145 y US-147 | BR-MEJORA-17, BR-MEJORA-18 y BR-MEJORA-21 | aditivo (propuesta) |
| 15 | `PUT /api/cargas/{carga_id}/mejora/borrador` | Las claves opcionales `categorias_causa` y `categorias_accion` en cada elemento de `indicadores`, y dos 422 nuevos | US-145 | BR-MEJORA-19 | aditivo (propuesta) |
| 16 | `POST /api/cargas/{carga_id}/mejora/declaracion` | Las dos listas en cada elemento de la respuesta 201, y un 422 nuevo que depende de `EXIGIR_CLASIFICACION` | US-146 | BR-MEJORA-20 y BR-MEJORA-23 | aditivo (propuesta) |

La clasificación existe porque la coordinación necesita contar cuántas causas y acciones de un curso son de contenido, de metodología, de los alumnos o de articulación curricular sin leer cada texto. El profesor la marca en la misma pantalla donde escribe la causa y la acción, la pantalla P4, «Análisis por indicador».

### 20.2 El catálogo

Cuatro categorías, en este orden fijo, iguales para toda carga y para todo rol. El Front no escribe la lista ni la ayuda, las lee de la clave `categorias` de la ruta 14. Los textos de ayuda son una propuesta que la Coordinación confirma (D-78).

| `codigo` | `nombre` | `ayuda` |
|---|---|---|
| `CONTENIDO` | Contenido | Secuencia, distribución, alcance y pertinencia de los contenidos del curso. Por ejemplo, un tema que se desarrolla tarde o un trabajo final demasiado amplio. Describa el grupo, sin nombres, códigos ni correos de estudiantes. |
| `METODOLOGIA` | Metodología | Estrategias pedagógicas, actividades prácticas y dinámicas de aprendizaje, y criterios, rúbricas e instrumentos de evaluación. Por ejemplo, talleres, exposiciones, coevaluación o la mejora de una rúbrica. Describa el grupo, sin nombres, códigos ni correos de estudiantes. |
| `ALUMNOS` | Alumnos | Asistencia, motivación, involucramiento y responsabilidad, y dificultades para aplicar conocimientos y habilidades cognitivas, técnicas y comunicativas. Por ejemplo, inasistencia, baja motivación, comprensión lectora o capacidad de análisis. Describa el grupo, sin nombres, códigos ni correos de estudiantes. |
| `ARTICULACION_CURRICULAR` | Articulación curricular | Alineamiento entre asignaturas y dominio de las competencias que el curso supone aprendidas antes. Por ejemplo, el manejo de un software o de una técnica que el curso da por sabida. Describa el grupo, sin nombres, códigos ni correos de estudiantes. |

### 20.3 `GET /api/cargas/{carga_id}/mejora`, las categorías de la declaración y del borrador

Sin cuerpo y con el mismo alcance de la sección 13.3. La respuesta suma `categorias` al nivel superior y las dos listas a cada indicador.

```jsonc
// Respuesta 200 para docente410@example.invalid con la 410 de 450002 declarada y clasificada. Los textos son inventados.
{
  "categorias": [
    { "codigo": "CONTENIDO", "nombre": "Contenido", "ayuda": "..." },
    { "codigo": "METODOLOGIA", "nombre": "Metodología", "ayuda": "..." },
    { "codigo": "ALUMNOS", "nombre": "Alumnos", "ayuda": "..." },
    { "codigo": "ARTICULACION_CURRICULAR", "nombre": "Articulación curricular", "ayuda": "..." }
  ],
  "declaracion": {
    "declarada_en": "2026-12-09T15:10:00-05:00",
    "indicadores": [
      {
        "pi": "5.1", "tipo": "OPORTUNIDAD_MEJORA", "estado": "PROPUESTA",
        "causa": "La entrega coincidió con la semana de parciales.",
        "accion": "Mover la entrega a la semana 10 y revisar el avance en clase.",
        "categorias_causa": ["ALUMNOS"],
        "categorias_accion": ["CONTENIDO", "METODOLOGIA"]
      }
    ]
  },
  "borrador": {
    "version": 3,
    "actualizado_en": "2026-12-09T15:09:00-05:00",
    "indicadores": [
      {
        "pi": "5.1", "tipo": "OPORTUNIDAD_MEJORA",
        "causa": "La entrega coincidió con la semana de parciales.",
        "accion": "Mover la entrega a la semana 10 y revisar el avance en clase.",
        "categorias_causa": ["ALUMNOS"],
        "categorias_accion": ["CONTENIDO", "METODOLOGIA"]
      }
    ]
  },
  "borrador_pendiente": false,
  "heredado_de": null,
  "puede_editar": true
}
```

Reglas y por qué existen.

- `categorias` está siempre, también con `declaracion` y `borrador` nulos y también para la coordinación. Tiene cuatro elementos con `codigo`, `nombre` y `ayuda`, en el orden del catálogo, y cada `ayuda` cierra con «Describa el grupo, sin nombres, códigos ni correos de estudiantes.».
- `categorias_causa` y `categorias_accion` son arreglos de códigos, nunca nulos. Van sin repetir y en el orden del catálogo, no en el orden en que el profesor las marcó. Una categoría pertenece al campo que clasifica.
- Una lista vacía significa «sin clasificar». Es el valor de toda declaración hecha antes de la migración V1_17, que el Back no reescribe porque la declaración es de solo INSERT (BR-MEJORA-09). Esa declaración se sigue leyendo, se sigue descargando en el R-17 y se corrige declarando otra vez desde un borrador clasificado. Un borrador anterior a V1_17 también trae las listas vacías.
- La herencia del reemplazo (`heredado_de` distinto de nulo) copia las categorías de un campo solo si copia su texto, y las copia aunque el tipo del indicador cambie.
- La coordinación que no dicta la sección recibe `borrador` nulo y, por tanto, ninguna categoría del borrador. Sí recibe las de `declaracion`.
- Un cliente que no encuentra la clave `categorias` trata el Back como anterior a la 017 y no muestra casillas. P4 queda entonces como en la spec 016.
- Errores 401 y 403 como en la sección 13.3.

### 20.4 `PUT /api/cargas/{carga_id}/mejora/borrador`, guardar las categorías con el texto

El cuerpo sigue cerrado. Cada elemento de `indicadores` admite ahora estas claves, `pi`, `tipo`, `causa`, `accion`, `categorias_causa` y `categorias_accion`. Las dos últimas son opcionales, y una clave ausente deja la lista vacía. Un indicador que falta en el cuerpo queda con su causa, su acción y sus dos listas vacías. Una categoría sin texto es válida en el borrador (J-117).

```jsonc
{
  "version": 3,
  "indicadores": [
    {
      "pi": "5.1", "tipo": "OPORTUNIDAD_MEJORA",
      "causa": "La entrega coincidió con la semana de parciales.",
      "accion": "Mover la entrega a la semana 10 y revisar el avance en clase.",
      "categorias_causa": ["ALUMNOS"],
      "categorias_accion": ["METODOLOGIA", "CONTENIDO"]
    }
  ]
}
```

Respuesta 200 sin cambios, `{ "version": 4, "actualizado_en": "..." }`. Las categorías se guardan con el texto bajo la misma versión, y el 409 de otra pestaña devuelve el borrador con sus categorías. Un cliente que no encuentra la clave `categorias` en la ruta 14 no envía `categorias_causa` ni `categorias_accion`, ni siquiera como arreglos vacíos, porque un Back anterior rechaza esas claves con 422 «El cuerpo trae claves que esta ruta no admite.».

Errores, en el orden en que se evalúan. Los marcados con «nuevo» son de la spec 017.

| Orden | Código | Cuándo | `detail` |
|---|---|---|---|
| 1 | 401 y 403 | Sin sesión, o una sección que no está a su cargo | Los de la sección 13.4 |
| 2 | 422 | El cuerpo no es un objeto JSON | «La petición no tiene la forma esperada.» (propuesta) |
| 3 | 422 | Una clave ajena en el cuerpo o dentro de un indicador | «El cuerpo trae claves que esta ruta no admite.» (propuesta) |
| 4 | 422 | La versión, `indicadores` o un elemento están mal formados, o una clave de categorías está presente y no es un arreglo de textos, también con el valor nulo (nuevo para esas claves) | «La petición no tiene la forma esperada.» (propuesta) |
| 5 | 422 | Un PI repetido en el arreglo | «Cada indicador va una sola vez en el cuerpo.» (propuesta) |
| 6 | 422 | Un código que no es uno de los cuatro, con las mayúsculas exactas (nuevo) | «La categoría no pertenece al catálogo.» (propuesta) |
| 7 | 422 | Una lista repite un código, lo que incluye toda lista de más de cuatro elementos (nuevo) | «Cada categoría va una sola vez en cada lista.» (propuesta) |
| 8 | 409 | Carga RECHAZADA o REEMPLAZADA, con `reemplazada_por` en la REEMPLAZADA | «La carga no está publicada y no admite causas ni acciones.» (propuesta) |
| 9 | 422 | Un PI ajeno a la carga, un PI sin dato o un `tipo` que no es el que fija el semáforo | Los tres mensajes de la sección 13.4 |
| 10 | 422 | Una causa o una acción de más de 800 caracteres, con un carácter de control o con códigos o correos, evaluadas en ese orden y después de normalizar el texto | Los tres mensajes de la sección 13.4 |
| 11 | 409 | `version` distinta de la guardada, con `borrador` | «Otra pestaña guardó un texto más reciente.» (propuesta) |
| 12 | 422 | La base rechaza el texto (códigos o correos) o una lista que la API dejó pasar | «La declaración no puede llevar códigos ni correos. Describa las causas y las acciones sin datos de estudiantes.» (propuesta) o «La categoría no pertenece al catálogo.» (propuesta) |

Los 422 de las categorías no repiten el valor recibido, y el registro del servidor guarda solo el SQLSTATE y la restricción. Ningún CHECK de la base sale como 500. Los 422 de la fila 10 son los de la sección 13.4 y conservan su lugar y su mensaje, después de los de las categorías y antes del 409 de la versión.

### 20.5 `POST /api/cargas/{carga_id}/mejora/declaracion`, declarar con categorías

El cuerpo no cambia, `{ "version": N }`. La respuesta 201 suma a cada elemento de `indicadores` las claves `categorias_causa` y `categorias_accion`, copiadas del borrador de esa versión.

```jsonc
{
  "declarada_en": "2026-12-09T15:10:00-05:00",
  "indicadores": [
    {
      "pi": "5.1", "tipo": "OPORTUNIDAD_MEJORA", "estado": "PROPUESTA",
      "causa": "La entrega coincidió con la semana de parciales.",
      "accion": "Mover la entrega a la semana 10 y revisar el avance en clase.",
      "categorias_causa": ["ALUMNOS"],
      "categorias_accion": ["CONTENIDO", "METODOLOGIA"]
    }
  ]
}
```

La variable de entorno `EXIGIR_CLASIFICACION` del Back vale 0 por defecto, 1 enciende la exigencia y cualquier otro valor impide el arranque. El Back la lee y la valida una sola vez, al construir sus ajustes, y en Vercel un cambio rige solo después de un despliegue nuevo. El orden de despliegue es V1_17 en Neon, el Back con 0, el Front con las casillas y, con el Front publicado y su humo pasado, 1 en Production (AD-195). Con el Back en 1 y un Front anterior, la declaración recibe el 422 de la clasificación sin poder resolverlo, y por eso el orden importa.

Errores, en el orden en que se evalúan.

| Orden | Código | Cuándo | `detail` |
|---|---|---|---|
| 1 | 401 y 403 | Sin sesión, o una sección que no está a su cargo | Los de la sección 13.5 |
| 2 | 422 | Cuerpo mal formado o con claves ajenas | Los dos mensajes de la sección 13.5 |
| 3 | 409 | La carga no está publicada | «La carga no está publicada y no admite causas ni acciones.» (propuesta) |
| 4 | 409 | El conjunto de reglas no define la meta o el nivel esperado | «Las reglas de la carrera aún no definen la meta o el nivel esperado. La declaración queda pendiente hasta que la coordinación los defina.» (propuesta) |
| 5 | 422 | No existe borrador | «Complete la causa y la acción de cada indicador.» (propuesta) |
| 6 | 409 | El borrador cambió después de este guardado | «El borrador cambió después de este guardado. Guarde otra vez antes de declarar.» (propuesta) |
| 7 | 422 | Un indicador con calificados trae la causa o la acción ausente o en blanco | «Complete la causa y la acción de cada indicador.» (propuesta) |
| 8 | 422 | Con `EXIGIR_CLASIFICACION` igual a 1, algún indicador con calificados trae una de las dos listas vacías. Con la variable en 0, un indicador trae una lista llena y la otra vacía, y los dos campos vacíos se aceptan (nuevo, sin código) | «Clasifique la causa y la acción de cada indicador con al menos una categoría.» (propuesta) |
| 9 | 422 | Una causa o una acción de más de 800 caracteres, con un carácter de control o con códigos o correos, evaluadas en ese orden | Los tres mensajes de la sección 13.5 |
| 10 | 422 | El análisis no cabe en las celdas del R-17 | «El análisis no cabe en el R-17. Acorte la causa o la acción de algún indicador.» (propuesta) |
| 11 | 422 | La base rechaza el texto o la clasificación que la API dejó pasar | «La declaración no puede llevar códigos ni correos. Describa las causas y las acciones sin datos de estudiantes.» (propuesta) o el mensaje de la fila 8 |

Reglas y por qué existen.

- El 422 de la fila 8 va después de los dos «Complete…» y antes de los de la fila 9, que normalizan el texto, y del de cabida, y no inserta filas. No repite textos ni categorías, y el CHECK de la base responde el mismo 422 y nunca 500. Los errores nuevos llevan solo `detail`, como los de la sección 13.
- Reclasificar es declarar otra vez desde un borrador clasificado. La declaración anterior sigue guardada sin cambios, y la nueva pasa a ser la vigente.
- El R-17 no lleva las categorías y sale igual celda por celda con o sin ellas. El mensaje `NO_LOGRADO` del R-17 no cambia.
- La declaración guarda las categorías de cada PI, también las de una buena práctica.

### 20.6 Lo que esta sección no cubre

1. **El libro de la ruta 22.** Su forma de respuesta no cambia, pero el libro pasa a 6 hojas, con «Síntesis por PI» entre «Acciones de mejora» y «Constancia», y «Acciones de mejora» suma al final las columnas «Categorías de la causa» y «Categorías de la acción». El cambio fechado a seis hojas y trece columnas está en las filas de la ruta 22 y en la sección 19. Su contrato de archivo vive en la spec viva `r18` del Back (BR-R18-08 a BR-R18-15) y la sección 19.2 no lo describe todavía.
2. **Un detalle escrito por categoría, el rechazo de textos de relleno y una causa opcional en la buena práctica** (D-81 y D-82).
3. **Guardar la síntesis del coordinador en la aplicación** (D-80).
4. **El código de las tres rutas**, que construyen T030 a T035 del Back y T050 a T055 del Front. Hasta entonces las pruebas del Front usan la API simulada.

## 21. Activación de la cuenta por enlace (spec 018)

> **Contrato del 2026-12-09 (spec 018 del Back, propuesta pendiente de la aprobación de Jefferson).** Esta sección traslada las rutas 26 y 27 de la spec 018 del Back (US-157 a US-174, con D-83 a D-87, J-121 a J-125 y AD-204 a AD-235 en su valor provisional) antes de su código. Sus reglas serán BR-ACCESO-21 a BR-ACCESO-26 de `specs/features/acceso/acceso.spec.md`, con cambios fechados de BR-ACCESO-10, BR-ACCESO-16 y BR-ACCESO-19, todas propuestas. Los ejemplos usan solo datos inventados y ningún ejemplo trae un token real.

### 21.1 Resumen

| # | Método | Ruta | Sesión | Éxito | Qué hace | Historia | Reglas | Cambio |
|---|---|---|---|---|---|---|---|---|
| 26 | POST | `/api/activacion/consulta` | No | 200 | Dice si un enlace de activación sirve y devuelve el correo de su cuenta, sin escribir nada | US-158, US-161, US-162 y US-164 | BR-ACCESO-22 y BR-ACCESO-10 | nueva (propuesta) |
| 27 | POST | `/api/activacion` | No | 200 | Fija la contraseña que la persona escribe, gasta el enlace y abre la sesión en una sola transacción | US-159, US-161, US-163, US-164 y US-165 | BR-ACCESO-22 a BR-ACCESO-24 y BR-ACCESO-10 | nueva (propuesta) |

Las dos rutas existen porque hoy Jefferson asigna cada contraseña con `asignar_claves.py` y, por tanto, conoce la contraseña de cada persona real. Con la spec 018, la persona abre un enlace personal de un solo uso que Jefferson le envía, escribe su propia contraseña y entra, y Jefferson deja de conocerla (D-83). La spec 011 dejó sin uso las rutas 23 a 25, retiradas antes de publicarse, y las nuevas empiezan en la 26. El sistema no envía correos, y la herramienta que genera los enlaces, `generar_enlaces.py`, no es una ruta de la API y queda fuera de este contrato (sección 21.5).

### 21.2 `POST /api/activacion/consulta`, comprobar el enlace (BR-ACCESO-22)

Cuerpo JSON con un campo.

| Campo | Tipo | Obl. |
|---|---|---|
| `token` | texto de hasta 128 caracteres | Sí |

```jsonc
// Petición, con un token inventado
{ "token": "<token del enlace>" }

// Respuesta 200 para un enlace vigente de docente410@example.invalid, sin Set-Cookie
{ "correo": "docente410@example.invalid" }

// Respuesta 410 para un enlace vencido, usado, anulado, desconocido o de una cuenta dada de baja
{ "detail": "Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo." }
```

Reglas y por qué existen.

- La ruta es pública. No pide la cookie `abet_sesion`, no fija ninguna cookie y no lee ni escribe `acceso.intento_fallido`, así que ningún token falso suma intentos fallidos ni bloquea una cuenta (BR-ACCESO-22).
- La API llama a `acceso.consultar_enlace(p_token)`, una función de la base que corre con los privilegios de su dueño (SECURITY DEFINER) y no escribe. Calcula adentro el SHA-256 del token, de modo que la API nunca lee la tabla de enlaces ni el hash. Abrir el enlace no lo gasta (BR-ACCESO-22).
- Responde 200 con el correo solo si el token tiene de 1 a 128 caracteres, su SHA-256 coincide con un enlace sin uso y sin anulación, el enlace no venció según la hora de la base y la cuenta está activa. El correo se devuelve a quien tiene el token para que la pantalla muestre de qué cuenta se trata.
- En cualquier otro caso responde el mismo 410 con el mismo texto, sin distinguir entre un enlace vencido, usado, anulado, desconocido o de una cuenta dada de baja, y también para un token vacío (J-125). El texto cubre a quien ya activó su cuenta y manda a pedir un enlace nuevo respondiendo al correo que trajo el enlace. La alternativa de distinguir un 404 de un 410 con textos propios queda descartada y registrada en J-125.
- Un cuerpo mal formado, sin `token` o con un token de más de 128 caracteres recibe el 422 genérico de la sección 3.1, antes de tocar la base.
- La respuesta, de éxito o de error, lleva `Cache-Control: no-store`.

Errores.

| Código | Cuándo | `detail` |
|---|---|---|
| 410 | El enlace no sirve, por cualquiera de los motivos de arriba | «Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.» (propuesta) |
| 422 | El cuerpo no es un objeto JSON, falta `token` o el token pasa de 128 caracteres | «La petición no tiene la forma esperada.» (propuesta) |
| 500 | Error no previsto | «Ocurrió un error interno. Intente de nuevo.» (propuesta) |

### 21.3 `POST /api/activacion`, activar la cuenta (BR-ACCESO-22 a BR-ACCESO-24)

Cuerpo JSON con dos campos.

| Campo | Tipo | Obl. |
|---|---|---|
| `token` | texto de hasta 128 caracteres | Sí |
| `contrasena` | texto de hasta 1024 caracteres, como en la ruta 1 | Sí |

```jsonc
// Petición, con un token inventado
{ "token": "<token del enlace>", "contrasena": "<la que escribe la persona>" }

// Respuesta 200 para docente410@example.invalid, con las cabeceras Set-Cookie de abet_sesion y de abet_hay_sesion
{ "correo": "docente410@example.invalid", "rol": "PROFESOR", "dicta_en_periodo_vigente": true }

// Respuesta 422 para una contraseña de menos de 15 caracteres
{ "detail": "La contraseña debe tener entre 15 y 128 caracteres." }
```

`dicta_en_periodo_vigente` es el mismo booleano que devuelven las rutas 1 y 2. Indica si la cuenta tiene asignación docente en alguna sección a su alcance del periodo vigente (J-46). Desde la spec 025 la respuesta suma `coordina_en_periodo_vigente` (sección 24.3, propuesta).

El orden de las comprobaciones es fijo (AD-224).

| Orden | Qué hace la API | Si falla |
|---|---|---|
| 1 | Valida la forma del cuerpo y los topes de 128 caracteres del token y de 1024 de la contraseña | 422 «La petición no tiene la forma esperada.» (propuesta) |
| 2 | Llama a `acceso.consultar_enlace(p_token)`, la misma función de la ruta 26 | 410 con el texto de la sección 21.2, sin calcular ningún hash |
| 3 | Comprueba que la contraseña tenga de 15 a 128 caracteres | 422 con el texto de la fila siguiente |
| 4 | Comprueba que la contraseña no sea el correo del enlace, sin distinguir mayúsculas y después de recortar espacios | 422 con el texto de la fila siguiente |
| 5 | Calcula el hash Argon2id (la función de hash de contraseñas de la ruta 1) con `PasswordHasher()` | No falla por la contraseña |
| 6 | En una sola transacción llama a `acceso.activar_cuenta(p_token, p_hash_clave)`, vence la sesión de la cookie `abet_sesion` que traiga la petición y abre la sesión nueva | 410 si la función devuelve NULL, o 500 sin gastar el enlace |
| 7 | Responde 200 con el correo, el rol y `dicta_en_periodo_vigente`, y fija las dos cookies | |

Errores, en el orden en que se evalúan.

| Orden | Código | Cuándo | `detail` |
|---|---|---|---|
| 1 | 422 | El cuerpo no es un objeto JSON, falta un campo, el token pasa de 128 caracteres o la contraseña pasa de 1024 | «La petición no tiene la forma esperada.» (propuesta) |
| 2 | 410 | El enlace no sirve, o lo gastó otra petición entre la consulta y la activación | «Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.» (propuesta) |
| 3 | 422 | La contraseña tiene menos de 15 o más de 128 caracteres | «La contraseña debe tener entre 15 y 128 caracteres.» (propuesta) |
| 4 | 422 | La contraseña es el correo del enlace | «La contraseña no puede ser su correo.» (propuesta) |
| 5 | 500 | Un fallo al abrir la sesión deshace la transacción y deja el enlace sin usar | «Ocurrió un error interno. Intente de nuevo.» (propuesta) |

Reglas y por qué existen.

- La ruta es pública. La cookie `abet_sesion` no se exige, y si la petición la trae, la API la trata como una sesión previa del mismo navegador y la vence con `sesion.cerrar` dentro de la misma transacción. Esa sesión puede ser de otra cuenta, y por eso la ruta la cierra además de lo que hace la función.
- El Argon2id corre solo con un enlace vigente. Una ruta pública sin sesión costaría un hash por petición de cualquiera si se calculara antes de comprobar el enlace, y por eso la consulta va primero (AD-224).
- `acceso.activar_cuenta` bloquea con `FOR UPDATE` la fila del enlace pendiente de una cuenta activa, toma una sola hora de la base, guarda o reemplaza el hash en `acceso.credencial`, marca el enlace como usado y vence todas las sesiones abiertas de esa cuenta. Si dos peticiones llegan a la vez con el mismo token, una recibe 200 y la otra 410 (US-159).
- Una cuenta que ya tenía contraseña recibe un reemplazo. La contraseña vieja deja de valer en el mismo instante, y las sesiones que abrió con ella se vencen (BR-ACCESO-24 y US-165). D-84 deja sin borrar la contraseña de quien nunca usa su enlace, y esa contraseña vale hasta que el enlace se use.
- Los dos 422 de la contraseña se responden antes de gastar el enlace, así que la persona corrige el texto y reenvía con el mismo enlace. El largo de 15 a 128 caracteres es el valor provisional de D-86 (BR-ACCESO-23). El valor viene de la recomendación del Instituto Nacional de Estándares y Tecnología de Estados Unidos (National Institute of Standards and Technology, NIST) en su publicación SP 800-63B-4, que pide 15 caracteres cuando la contraseña es el único factor, y el cliente puede bajarlo a 10 o a 12 sin cambiar la forma de la ruta.
- La respuesta 200 abre una sesión igual a la de la ruta 1, con `abet_sesion` (HttpOnly, Secure, SameSite=Lax, `Path=/` y Max-Age 43200) y `abet_hay_sesion=1` (sección 4). Reinicia la serie de intentos de BR-ACCESO-05 por la misma regla de la ruta 1, que cuenta solo los fallos posteriores a la última sesión creada. El cuerpo trae solo `correo` y `rol`, sin el campo `alcance` de la ruta 2 (sección 15.3).
- Ni la consulta ni la activación leen o escriben `acceso.intento_fallido`. Un 410 o un 422 no suma intentos ni deja filas, y no fija ninguna cookie.
- Ningún registro de la aplicación guarda el token ni la contraseña (Principio II de la constitución del Back).

### 21.4 Lo que comparten las dos rutas

- Las dos rutas son públicas. Entran a la lista cerrada de rutas públicas que recorre `tests/rutas_registradas.py` (`PUBLICAS`), que pasa de cuatro a seis rutas, y BR-ACCESO-10 recibe un cambio fechado del 2026-12-09 que suma las rutas 26 y 27. Ningún otro router cambia, y `tests/test_rutas_protegidas.py` sigue recorriendo las rutas con sesión.
- Toda respuesta lleva `Cache-Control: no-store` por el middleware de `app/main.py`, también el 410 y el 422 (sección 3.1).
- El token viaja solo en el cuerpo de un POST, nunca en la ruta ni en la consulta de la dirección. En el navegador nace en el fragmento `#/activar/<token>`, que no viaja al servidor y no queda en los registros de Vercel ni en la cabecera Referer (`docs/01-arquitectura/frontend.md`, sección 18).
- La base guarda solo el SHA-256 del token en hexadecimal (J-122). Las funciones reciben el token y calculan el hash adentro, porque un hash recibido se volvería una credencial al portador para quien lea una copia de la tabla.
- Un enlace vale 7 días por defecto y 14 como tope, sirve una sola vez y cada cuenta tiene un solo enlace pendiente. Un enlace nuevo anula los pendientes de la cuenta en la misma transacción de la herramienta (J-121).
- Las rutas no tienen límite de peticiones. La consulta cuesta una búsqueda por índice y el Argon2id corre solo con un enlace vigente.
- Los lectores de correo que revisan enlaces, como Safe Links de Microsoft, pueden abrir el enlace antes que la persona. La consulta no escribe, así que esa apertura no lo gasta, aunque Microsoft vea la dirección con su fragmento.

### 21.5 Lo que esta sección no cubre

1. La generación de los enlaces. La hace Jefferson con `db/herramientas/generar_enlaces.py`, desde su Windows, con el token nacido en la Mac y solo el SHA-256 en la base, y deja un archivo por persona fuera de git con el texto del mensaje. Ninguna ruta de la API crea, lista o anula enlaces (D-83 y AD-204).
2. El reenvío de un enlace vencido o perdido. Jefferson vuelve a correr la herramienta con ese correo, que anula el pendiente y crea otro (J-124). La ruta de reenvío en la app queda diferida.
3. La emisión por la coordinación. Las historias C-139 a C-144 de la auditoría quedan diferidas, porque exigirían una función emisora propia con su rastro `generado_por` y una ampliación de los privilegios de `abet_app`.
4. El envío de correos. El sistema no envía correos. Jefferson envía cada enlace.
5. El código. Lo construyen las tareas de la spec 018 en el Back y en el Front. Hasta entonces las pruebas del Front usan la API simulada.

## 22. R-18 oficial y análisis del curso (spec 022)

> **Contrato del 2026-12-10 (spec 022 del Back, propuesta pendiente de la aprobación de Jefferson).** Esta sección traslada las rutas 29, 30 y 31 de la spec 022 del Back (`specs/022-r18-oficial/`, US-260 a US-267 y US-279 a US-287, con BR-R18-16 a BR-R18-36 y BR-ACCESO-27 y BR-ACCESO-28 propuestas) y los cambios de la ruta 22 antes de su código, con la sección 22 de su `plan.md` como texto de origen. Los ejemplos usan solo datos inventados (cursos 999001 y 999002).

**Enmienda del 2026-12-14 (J-170 y J-172).** La coordinación declara el análisis del curso con cualquier número de secciones. La ruta 29 conserva `una_seccion` como dato y la ruta 22 exige una declaración vigente del curso.

### 22.1 Resumen

| Ruta | Método y camino | Quién | Respuesta correcta |
| --- | --- | --- | --- |
| 29 | `GET /api/r18?periodo=AAAA-C&asignatura=NNNNNN` | COORDINADOR con el curso en su alcance | 200 con el estado del curso y del análisis |
| 30 | `PUT /api/r18/borrador?periodo=…&asignatura=…` | COORDINADOR que puede escribir el curso | 200 con `{version, actualizado_en}` |
| 31 | `POST /api/r18/declaracion?periodo=…&asignatura=…` | COORDINADOR que puede escribir el curso | 201 con `{declarada_en, indicadores}` |
| 22 | `GET /api/resumen-curso/r18.xlsx` | Como en la sección 19 | El R-18 oficial |

Las cuatro rutas responden 401 «La sesión venció. Ingrese otra vez.» sin sesión, y 422 «El periodo no tiene la forma AAAA-C.» o «La asignatura no tiene la forma de un código de 4 o 6 cifras.» con una consulta mal formada (`app/configuracion.py:27-30`). Toda respuesta de error trae solo `detail` (`app/configuracion.py:187-189`).

### 22.2 `GET /api/r18`

Errores en orden. 401, 403 con `SOLO_COORDINACION` al profesor sin llamar a `secciones_visibles`, 422 de la consulta y 409 «Ninguna sección del curso está a su cargo en el periodo.» para un curso ajeno o vacío (J-106).

```json
{
  "periodo": "2026-2",
  "asignatura": "999001",
  "listo": true,
  "faltan": 0,
  "total": 3,
  "una_seccion": false,
  "bloqueo": null,
  "secciones": [
    {"numero": "901", "listo": true, "motivo": null}
  ],
  "indicadores": [
    {
      "pi": "1.1", "tipo": "BUENA_PRACTICA", "calificados": 40, "logrados": 30,
      "logro_pct": 75.0, "meta_pct": 70.0, "semaforo": "VERDE",
      "secciones": [
        {"numero": "901", "logro_pct": 75.0, "tipo": "BUENA_PRACTICA", "causa": "…", "accion": "…",
         "categorias_causa": ["METODOLOGIA"], "categorias_accion": []}
      ],
      "conteos": {"OPORTUNIDAD_MEJORA": {"causa": {}, "accion": {}}, "BUENA_PRACTICA": {"causa": {}, "accion": {}}}
    }
  ],
  "categorias": [{"codigo": "CONTENIDO", "nombre": "Contenido", "ayuda": "…"}],
  "borrador": {"version": 3, "actualizado_en": "2026-12-10T19:32:00Z",
               "indicadores": [{"pi": "1.1", "tipo": "BUENA_PRACTICA", "causa": "…", "accion": null,
                                "categorias_causa": ["METODOLOGIA"], "categorias_accion": []}]},
  "declaracion": {"declarada_en": "2026-12-10T20:05:00Z",
                  "indicadores": [{"pi": "1.1", "tipo": "BUENA_PRACTICA", "causa": "…", "accion": "…",
                                "categorias_causa": ["METODOLOGIA"], "categorias_accion": ["CONTENIDO", "METODOLOGIA"]}]},
  "desactualizada": false,
  "puede_editar": true,
  "tope_por_campo": 800
}
```

| Clave | Regla |
| --- | --- |
| `listo`, `faltan`, `total` | El curso está listo cuando todas sus secciones tienen el R-17 completo de `r17.disponibilidad()` (`abet_carga/r17.py:277-297`) y `bloqueo` es nulo. Con `faltan` mayor que 0, P12 escribe el aviso con la plantilla «Faltan R-17 del curso en el periodo (completos {n} de {m}).», con `{n}` igual a `total` menos `faltan` y `{m}` igual a `total` de la respuesta, nunca un ejemplo fijo |
| `bloqueo` | Nulo, CURSO_DE_VARIAS_CARRERAS, REGLAS_DISTINTAS o MAS_DE_44_SECCIONES (AD-351). P12 escribe con CURSO_DE_VARIAS_CARRERAS el texto del Back, «El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18.» (AD-355), el mismo `detail` del 409 de las rutas 22, 30 y 31 |
| `secciones[].motivo` | Nulo, SIN_CARGA_PUBLICADA, SUPERA_PLANTILLA o DECLARACION_PENDIENTE. Una sección sin profesor cuenta como SIN_CARGA_PUBLICADA (D-110) |
| `indicadores` | Solo los PI con calificados en el curso, con el tipo de AD-344. Sin plan de acción (AD-352) |
| `indicadores[].secciones` | Lo declarado en la declaración vigente del R-17 de cada sección, con sus categorías, para la ayuda (J-173, enmendada el 2026-12-11 en las filas siguientes) |
| `categorias` | El catálogo de la ruta 14. El Front lo tolera ausente, y entonces P12 no muestra casillas de categoría |
| `borrador` | Nulo sin borrador. Cada indicador trae su `tipo`, el que guardó la ruta 30 (FR-146), igual que el borrador del 409 de versión. Cada indicador suma `categorias_causa` y `categorias_accion`, arreglos de códigos nunca nulos, sin repetir y en el orden del catálogo, como en la ruta 14 (sección 20.3), vacíos si el guardado no los trajo (enmienda del 2026-12-11) |
| `declaracion` | Nula sin declaración. Cada indicador suma `categorias_causa` y `categorias_accion` (enmienda del 2026-12-11), vacías en toda declaración anterior a la migración que las crea. Nunca trae nombre ni correo |
| `desactualizada` | Resultado de la función de vigencia de AD-341, falso sin declaración. Las categorías no entran en la foto ni en la vigencia (BR-R18-21 no cambia) |
| `puede_editar` | Verdadero solo con `puede_analizar_curso()` (AD-343), con `listo` verdadero y sin bloqueo |

### 22.3 `PUT /api/r18/borrador`

Cuerpo `{"version": 3, "indicadores": [{"pi": "1.1", "tipo": "BUENA_PRACTICA", "causa": "…", "accion": "…", "categorias_causa": ["METODOLOGIA"], "categorias_accion": ["CONTENIDO", "METODOLOGIA"]}]}`, con `version` 0 para el primer guardado (FR-148) y nunca nula. Cada indicador trae su `tipo`, el `tipo` de la ruta 29 para ese PI, que la pantalla copia sin calcularlo, y el Back rechaza con 422 uno distinto («El tipo de registro de cada indicador lo fija su semáforo.»).

Errores en orden.

1. 401.
2. 403 con `SOLO_COORDINACION` si la cuenta no es COORDINADOR.
3. 422 de la consulta.
4. 403 «El curso no está a su cargo.». La transacción que escribe lo repite, así que una cuenta que pierde la coordinación del curso mientras llega el cuerpo recibe el mismo 403 y no se guarda nada (enmienda del 2026-12-11).
5. 422 del cuerpo, «El cuerpo trae claves que esta ruta no admite.» (`mejora.py:61`), también ante `carga_id`, «La petición no tiene la forma esperada.» (también cuando `categorias_causa` o `categorias_accion` está presente y no es un arreglo de textos, con el valor nulo incluido), «Cada indicador va una sola vez en el cuerpo.» (`:62`), «La categoría no pertenece al catálogo.» (un código que no es uno de los cuatro, con las mayúsculas exactas) y «Cada categoría va una sola vez en cada lista.» (una lista que repite un código, lo que incluye toda lista de más de cuatro elementos), en ese orden y con los mismos mensajes de la ruta 15 (sección 20.4; enmienda del 2026-12-11).
6. 409 «Faltan R-17 del curso en el periodo (completos {n} de {m}). El R-18 se arma cuando todos están completos.», con las cifras de ese curso. En los `.feature` aparece con «completos 2 de 3», «0 de 3», «0 de 1» y «1 de 2».
7. 409 «Las secciones del curso usan reglas distintas de meta o de nivel esperado. El R-18 espera a que todas usen las mismas.».
8. 409 «El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18.».
9. 422 del contenido, «El indicador 3.1 no pertenece a este curso.», «El indicador 2.1 no lleva registro porque su semáforo no tiene dato.», «El tipo de registro de cada indicador lo fija su semáforo.» (`:71`) y los textos de tope, de caracteres de control y de códigos (`:72-75`).
10. 409 de versión, «Otra pestaña guardó un texto más reciente.» (`:64`), con el borrador vigente.

Cada indicador admite las claves opcionales `categorias_causa` y `categorias_accion`, y una clave ausente deja la lista vacía. La ruta las valida, las ordena en el orden del catálogo y las guarda con el texto bajo la misma versión, con las funciones de la ruta 15, y el 409 de versión devuelve el borrador con sus categorías. Un borrador admite una sola lista llena y texto sin categoría (J-117). Un cliente que no encuentra la clave `categorias` en la ruta 29 no envía ninguna de las dos claves, ni siquiera como arreglos vacíos, porque un Back anterior las rechaza con 422 «El cuerpo trae claves que esta ruta no admite.». La respuesta 200 no cambia.

La línea de registro de un rechazo es `evento=borrador_r18_rechazado`, como `mejora.py:520`.

### 22.4 `POST /api/r18/declaracion`

Cuerpo `{"version": 3}`. Los errores siguen el orden de 22.3 con cinco cambios. El primero es que el 409 de versión va entre los dos 422 de «Complete la causa y la acción de cada indicador.», como en la ruta 16 (`app/rutas/mejora.py:565-572` del Back): un borrador que no existe da 422, una versión vieja da 409 y un borrador con campos en blanco da 422 (enmienda del 2026-12-11, plan.md 22.4 de la spec 022; el orden de 22.3, con el 422 del contenido antes del 409, vale para la ruta 30). El segundo es que el 422 de contenido suma «Complete la causa y la acción de cada indicador.» (`mejora.py:68`), y el tercero es que el 409 de versión es «El borrador cambió después de este guardado…» (`:65`). El cuarto es el 422 «Clasifique la causa y la acción de cada indicador con al menos una categoría.», el de la ruta 16 (sección 20.5), que el Back llama SIN_CLASIFICAR y que, como los demás errores de esa sección, trae solo `detail`. Con `EXIGIR_CLASIFICACION` igual a 1, algún indicador declarado trae una de las dos listas vacías. Con la variable en 0, un indicador trae una lista llena y la otra vacía, y los dos campos vacíos se aceptan. Va después de los dos «Complete la causa y la acción de cada indicador.» y antes de los 422 de contenido y de cabida, con la misma función de la ruta 16 (enmienda del 2026-12-11). El quinto es el 422 «El análisis del PI {pi} no cabe en su renglón del R-18, porque cada salto de línea ocupa un renglón. Acorte su causa o su acción.», que sigue al 422 de los campos en blanco cuando el renglón de un PI en los cuadros A y B pasa de 409 puntos, con el rótulo incluido y la misma medida que escribe el libro, como el 422 NO_CABE de la ruta 16 (enmienda del 2026-12-11, revisión del PR #129 del Back). `{pi}` es el primer PI que no cabe en el orden del plan, y no se guarda nada. La foto se toma con el borrador bloqueado (AD-342) y la respuesta es 201 con `{declarada_en, indicadores}`, y cada elemento de `indicadores` suma `categorias_causa` y `categorias_accion`, copiadas del borrador de esa versión. La línea de registro de un rechazo es `evento=declaracion_r18_rechazada`, como `mejora.py:595`.

### 22.5 Cambios de `GET /api/resumen-curso/r18.xlsx`

Errores en orden. 401, 403, 422 del periodo, 422 de la asignatura, 409 «Ninguna sección del curso está a su cargo en el periodo.», 409 de varias carreras, 409 de reglas distintas, 409 de R-17 pendientes, 409 «Falta declarar el análisis del curso. Declárelo en la página del R-18 antes de descargar.» y 409 «El análisis del curso quedó desactualizado. Declárelo de nuevo antes de descargar el R-18.». Un curso de más de 44 secciones responde 422 «El curso tiene 45 secciones y el R-18 admite hasta 44.», y uno de más de seis PI 422 «El curso mide 7 PI y el R-18 admite hasta 6.».

La cabecera de «I_y_II» identifica a la cuenta que declara el análisis del curso y el día de esa declaración. Los cuadros A y B de «III_y_IV» llevan la causa y la acción del análisis del curso. «Resumen por categorías» suma, en cada bloque de PI, las filas del análisis del curso después de las de las secciones, con «Curso» en la columna Sección, su tipo, su campo, sus categorías y su texto (enmienda del 2026-12-11). La tabla de conteo sigue contando solo lo que declaró cada sección (BR-R18-12), porque el análisis del curso sintetiza esas mismas secciones y sumarlo las contaría dos veces.

El 200 trae `R018_{codigo}_{periodo}.xlsx` o `R018_{codigo}_{periodo}_PROVISIONAL.xlsx`, con `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`. La línea `evento=descarga_r18` suma `analisis=curso` y conserva las claves de BR-R18-01.

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). El 200 deja además una fila R18 en `abet.descarga` con la declaración vigente del análisis del curso, y un 409 no la deja (sección 24.6).

### 22.6 Lo que esta sección no cubre

La entrada a P12 desde P7 y un registro `declaracion_r18` aparte (C-287) quedan para después (cambio de diseño 13). C-295 queda refutada. La clasificación del análisis del curso, que J-173 dejaba fuera, entra con la enmienda del 2026-12-11 de las secciones 22.2 a 22.5.

## 23. Entregables por SO para el Portafolio de Medición (spec 024)

> **Contrato del 2026-12-15 (spec 024 del Back, propuesta hasta su código).** Esta sección traslada la spec 024 del Back (`specs/024-entregables-por-so/`, US-311 a US-319, con BR-R17-18, BR-R18-37 y BR-AVANCE-07 y los cambios fechados de BR-R17-06, BR-R17-08, BR-R17-09, BR-R17-15, BR-R18-22, BR-R18-29, BR-R18-30, BR-R18-31 y BR-AVANCE-04) antes de su código. Responde al pedido de Claudia León del 2026-12-15: el Portafolio de Medición se guarda como Ciclo / SO / Curso, y un curso que mide dos SO lleva dos versiones del R-17 y del R-18, cada una con solo los PI de su SO. Los ejemplos usan solo datos inventados (450010 con los SO 2 y 5, y 999001 con los SO 4 y 5).

### 23.1 Resumen

| # | Método | Ruta | Cambio | Historia | Reglas |
|---|---|---|---|---|---|
| 7 | GET | `/api/cargas/{carga_id}/r17.xlsx?so=2` | Parámetro opcional `so`: el R-17 con solo los PI del SO | US-311 y US-312 | BR-R17-18, BR-R17-06, BR-R17-08 y BR-R17-09 |
| 19 | GET | `/api/resumen-curso/r17.zip?periodo=2026-2&asignatura=999001&so=4` | Parámetro opcional `so`: el .zip del SO con sus secciones, el R-18 del SO, la rúbrica y las carpetas de la encuesta y del plan de mejora | US-311, US-313, US-315 y US-316 | BR-R17-15 |
| 22 | GET | `/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=999001&so=4` | Parámetro opcional `so`: el R-18 con solo los PI del SO | US-311 y US-314 | BR-R18-37, BR-R18-22, BR-R18-29, BR-R18-30 y BR-R18-31 |
| 17 | GET | `/api/avance?periodo=2026-2` | Campo aditivo `so` en cada sección | US-317 | BR-AVANCE-07 y BR-AVANCE-04 |

Sin `so`, las rutas 7, 19 y 22 responden con los mismos códigos, cabeceras, nombres y contenidos que la 0.17.0 (FR-230), así que el Front publicado sigue funcionando contra el Back nuevo, y un Back anterior ignora `so` y entrega el archivo completo.

### 23.2 El parámetro `so` y sus errores

`so` llega como texto y se valida a mano con el patrón `[1-9]|1[0-9]|20`, el rango de `ck_so_numero`, porque un `so` entero de FastAPI respondería su 422 genérico antes del 403.

| Código | Ruta | Cuándo | `detail` |
|---|---|---|---|
| 422 | 7, 19 y 22 | `so` con otra forma, como `abc`, `0`, `21`, `04` o vacío | «El SO debe ser un número entero de 1 a 20.» (propuesta) |
| 422 | 19 y 22 | El curso tiene secciones visibles para la cuenta y no mide ese SO en el periodo | «El curso no mide el SO {n} en el periodo.» (propuesta) |
| 422 | 7 | La carga no tiene filas de ese SO | «La carga no mide el SO {n}.» (propuesta) |
| 413 | 19 | El .zip del SO supera 4 000 000 bytes, con el R-18, la rúbrica y los avisos dentro | «El .zip del SO {n} supera el tamaño que el servidor puede entregar. Descargue los R-17 de cada sección en Cargas.» (propuesta) |

- En las rutas 19 y 22 el orden es 401, 403, 422 del periodo, 422 de la asignatura y 422 de la forma del SO, sin leer la base. Después, sin secciones visibles, responden el 409 de hoy con cualquier `so`, para no revelar el plan de un curso ajeno, y con secciones visibles y un SO que el curso no mide, el 422 del SO no medido.
- En la ruta 7 la forma se valida después de comprobar la sección, así que una sección ajena sigue con su 403 con cualquier `so`.
- Los demás 409 y 422 de la ruta 22, y la disponibilidad de cada R-17 en las rutas 7 y 19, se evalúan sobre la carga o el curso entero, igual que sin `so`.
- **Cambio del 2026-12-15 (enmienda de J-196).** La ruta 19 con `so` suma los rechazos del R-18 de la sección 23.8, con el estado HTTP de la ruta 22 y la cabecera `X-ABET-R18`.

### 23.3 La ruta 7 con `so`

```text
// Respuesta 200 para docente.varias@example.invalid, con datos inventados
Content-Disposition: attachment; filename="R017_450010_410_2026-2_SO2_PROVISIONAL.xlsx"
```

El libro trae solo los PI del SO en sus bloques, frecuencias, recuadros y matriz, con las mismas cifras que el R-17 sin `so`, y un estudiante sin mediciones del SO no tiene fila. La hoja «Constancia» describe la carga entera y empieza con «Este R-17 muestra solo los PI del SO {n}. La constancia describe la carga completa.» (propuesta). El nombre lleva `_SO{n}` antes de `_PROVISIONAL`, también en una carga de un solo SO.

### 23.4 La ruta 19 con `so`

```text
// Respuesta 200 para coordinacion.curso@example.invalid, con datos inventados
Content-Type: application/zip
Content-Disposition: attachment; filename="R017_999001_2026-2_SO4.zip"; filename*=UTF-8''999001%20CURSO%20DE%20PRUEBA%20R-18%20%28SO%204%29.zip
X-ABET-R18: INCLUIDO
Cache-Control: no-store
X-Content-Type-Options: nosniff

// Entradas, en este orden
901/R017_999001_901_2026-2_SO4.xlsx
902/R017_999001_902_2026-2_SO4.xlsx
903/R017_999001_903_2026-2_SO4.xlsx
Reporte de Nivel de Cumplimiento del SO (R18)/R018_999001_2026-2_SO4.xlsx
Rúbricas/RUBRICA_999001_2026-2_SO4.xlsx
Encuesta de Percepción del SO de la Asignatura/LEAME.txt
Plan de Mejora (si se requiere)/LEAME.txt
```

- La coordinación sube cada .zip dentro de la carpeta del curso, que está en la carpeta de su SO, con «Cargar paquete ZIP» o, en Learn 4001.9, «Cargar» y luego «Cargar y descomprimir». Blackboard no crea carpetas vacías, por eso la encuesta y el plan de mejora llevan un `LEAME.txt` en UTF-8 con BOM que dice «Esta carpeta es para {uso}. Blackboard no crea carpetas vacías, por eso viene con este archivo. Puede borrarlo.» (propuesta). Los nombres de las cuatro carpetas quedan fijos desde el cierre de D-118 del 2026-12-15 (decisión de Jefferson).
- Una sección cuya carga no trae PI del SO se omite como una sin R-17 listo. Si ninguna queda, la respuesta es el 409 de hoy.
- `Rúbricas/` trae el libro de la rúbrica general del SO o, si la carrera no tiene rúbrica en el sistema, un `LEAME.txt` con «Las rúbricas de este SO todavía no están en el sistema. Suba aquí la rúbrica general y las específicas del curso.» (propuesta, D-119).
- `X-ABET-R18` dice `INCLUIDO` cuando el .zip trae el R-18 del SO. Si la ruta 22 no lo entregaría, el .zip sale con los R-17 y sin la carpeta del R-18, sin 409 por esa razón, y la cabecera dice el código del rechazo, que es uno de `R17_PENDIENTES`, `SIN_DECLARAR`, `DESACTUALIZADO`, `VARIAS_CARRERAS`, `REGLAS_DISTINTAS`, `MAS_DE_44` o `MAS_DE_SEIS_PI`. El Front la lee sin `Access-Control-Expose-Headers`, porque la API y el Front comparten origen por el rewrite. Sin `so`, la respuesta no trae la cabecera. **Cambio del 2026-12-15 (enmienda de J-196).** Desde el Back 0.19.0 el .zip ya no sale sin el R-18, un 200 trae siempre `X-ABET-R18: INCLUIDO` y el código del rechazo viaja en la respuesta de error de la sección 23.8.
- `filename` es `R017_{asignatura}_{periodo}_SO{n}.zip`, solo ASCII. `filename*` es el nombre de la carpeta del curso con « (SO N)» antes de «.zip», con la base cortada para que el sufijo quepa en los 100 caracteres. Ese nombre ya cumple la lista cerrada de la sección 18.5, que admite paréntesis y espacios, así que la lista no cambia. Si `filename*` no cumple, el Front usa `filename` si coincide con su patrón ASCII y, si no, `R017_{asignatura}_{periodo}_SO{n}.zip`.

### 23.5 La ruta 22 con `so`

El 200 trae `R018_{asignatura}_{periodo}_SO{n}[_PROVISIONAL].xlsx` con las hojas I a IV, «Resumen por categorías» y la Constancia solo con los PI del SO, con las mismas cifras, causas y acciones que el R-18 sin `so`. La Constancia suma la fila «Student Outcome (SO)» con el número. El análisis del curso es uno por curso, así que un cambio en un PI de otro SO deja desactualizado también el R-18 de este SO. La línea `evento=descarga_r18` suma `so=N`.

### 23.6 El campo `so` de la ruta 17

```jsonc
// Fragmento de una sección de la respuesta 200, con datos inventados
{ "seccion_id": 41, "asignatura": { "codigo": "450010", "nombre": "Gestión Sostenible de Residuos" },
  "numero": "410", "etapa": "PUBLICADA", "carga_id": 51,
  "r17": { "listo": true, "motivo": null, "provisional": true },
  "so": [2, 5] }
```

- `so` es la lista de los SO que mide la asignatura de la sección en el periodo, en orden ascendente, unidos entre las carreras del plan, y `[]` para una asignatura sin plan. Es la misma lista con la que las rutas 19 y 22 aceptan o rechazan un SO.
- P7 muestra un botón «Descargar el .zip del SO {n}» por cada SO del curso, también en un curso de un SO, y sin el campo, frente a un Back anterior, el botón «Descargar los R-17 del curso (.zip)» de hoy. Junto al botón, cuando `X-ABET-R18` no es `INCLUIDO`, dice «Este .zip no trae el R-18 del SO {n}, porque el R-18 del curso todavía no se puede descargar. Vea el motivo en «Ver el resumen del curso» y luego en «Ver el R-18 del curso».» (propuesta). **Cambio del 2026-12-15 (enmienda de J-196).** Ese aviso se retira, y P7 sigue la sección 23.8.
- P4 muestra un enlace «Descargar el R-17 del SO {n}» por SO cuando los indicadores de la ruta 13 traen dos SO o más, y el enlace de hoy con un SO, con el respaldo de nombre `R017_carga_{id}_SO{n}.xlsx`.

### 23.8 El .zip por SO exige el R-18 (enmienda del 2026-12-15 de J-196)

Jefferson decidió el 2026-12-15 que el .zip por SO no sale solo con los R-17 («No, es necesario declarar»). Desde el Back 0.19.0, con `so`, la ruta 19 entrega el .zip solo si la ruta 22 entregaría el R-18 del SO. Si no, responde el estado HTTP de la ruta 22 para ese código, con su motivo sin cambios después del prefijo «El .zip del SO {n} necesita el R-18 del curso. » (propuesta), y el código en `X-ABET-R18`. Sin `so`, la ruta 19 no cambia, aunque el análisis del curso no esté declarado.

```text
// Respuesta 409 para coordinacion.curso@example.invalid, con datos inventados
Content-Type: application/json
X-ABET-R18: SIN_DECLARAR

{"detail": "El .zip del SO 4 necesita el R-18 del curso. Falta declarar el análisis del curso. Declárelo en la página del R-18 antes de descargar."}
```

| Código | `X-ABET-R18` | Motivo después del prefijo |
|---|---|---|
| 409 | `VARIAS_CARRERAS` | «El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18.» |
| 409 | `REGLAS_DISTINTAS` | «Las secciones del curso usan reglas distintas de meta o de nivel esperado. El R-18 espera a que todas usen las mismas.» |
| 409 | `R17_PENDIENTES` | «Faltan R-17 del curso en el periodo (completos {listos} de {total}). El R-18 se arma cuando todos están completos.» |
| 422 | `MAS_DE_44` | «El curso tiene {total} secciones y el R-18 admite hasta 44.» |
| 422 | `MAS_DE_SEIS_PI` | «El curso mide {total} PI y el R-18 admite hasta 6.» |
| 409 | `SIN_DECLARAR` | «Falta declarar el análisis del curso. Declárelo en la página del R-18 antes de descargar.» |
| 409 | `DESACTUALIZADO` | «El análisis del curso quedó desactualizado. Declárelo de nuevo antes de descargar el R-18.» |

- El orden es 401, 403, 422 de periodo, asignatura o `so` mal formados, 422 del SO fuera del plan con secciones visibles, 409 de ninguna sección lista sin `X-ABET-R18`, el primer rechazo de la tabla en ese orden y, al final, el 413 del tope. Un rechazo sale antes de armar el .zip y no deja la línea `evento=descarga_r17`.
- Si el R-18 del SO quedaría sin PI, la respuesta es el 422 «El curso no mide el SO {n} en el periodo.», sin prefijo y sin `X-ABET-R18`.
- Un 200 con `so` trae siempre `X-ABET-R18: INCLUIDO`, y su línea del registro dice `r18=INCLUIDO`.
- El rechazo detiene solo el paquete del SO. La ruta 7 sigue entregando el R-17 de cada sección, con `so` y sin él, así que P4 sigue siendo el camino cuando el curso no puede tener R-18.
- El Front lee `X-ABET-R18` en `aErrorApi()` y la guarda en el campo `r18` de `ErrorApi`, porque `pedir()` lanza antes de devolver la respuesta de error. P7 muestra el `detail` junto al botón del SO, sin reescribirlo, y no guarda ningún archivo. Cambio del 2026-12-18 (spec 025, FR-347, AD-476 y J-215). Ningún código de `X-ABET-R18` suma un botón bajo el error. La salida es el botón secundario «Ver el R-18 del curso» de la cabecera de la tarjeta del curso, que está en todos los estados del curso y abre P12 con el periodo de la cabecera. El campo `r18` de `ErrorApi` queda sin lector en el Front.
- Con `so`, el Front guarda solo un 200 con `X-ABET-R18: INCLUIDO`. Un 200 con otro valor o sin la cabecera, que solo da un Back 0.18.x en una vuelta atrás, se muestra como error con «El .zip del SO {n} llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.» (propuesta), y no guarda nada. Una vuelta atrás del Back a la 0.18.x va con la del Front a la 0.18.0.
- La ayuda de los .zip por SO empieza con «Cada .zip trae el R-18 de su SO, así que el análisis del curso debe estar declarado antes de descargarlo.» (propuesta).

### 23.7 Lo que esta sección no cubre

Los botones del R-18 por SO en P12, porque la coordinación recibe el R-18 de cada SO dentro del .zip; un análisis del R-18 por SO, porque el análisis sigue siendo uno por curso; la subida automática a Blackboard; y Learn 4001.7 del Blackboard oficial, que no tiene un entorno de prueba. Hasta que el Back publique la versión con `so`, las pruebas del Front usan la API simulada.

## 24. Mi siguiente paso (spec 025)

### 24.1 Resumen

La spec 025 del Back suma la pantalla P13 «Mi siguiente paso» (`#/siguiente`), la llegada del profesor y de la coordinación que dicta, que dice qué toca hacer ahora y en qué paso del R-17 o del R-18 va cada documento. En su entrega 1 ninguna ruta nueva nace y ninguna tabla cambia. La ruta 4 suma dos campos aditivos por sección, `r17` y `cambios_sin_declarar`, para que P13, P2 y el conteo del menú sepan el paso de cada sección sin pedir la ruta 14 de todas (sección 24.2). Las rutas 1, 2 y 27 suman `coordina_en_periodo_vigente`, los cursos cuyo R-18 escribe la cuenta en el periodo vigente, y P13 pide la ruta 29 solo de esos cursos (sección 24.3).

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). La entrega 2 suma la tabla `abet.descarga` de V1_24, que escriben las rutas 7 y 22 (sección 24.6), y las claves `declarada` y `descargado` de las rutas 4, 17 y 29 (sección 24.7). Ninguna ruta nace. Con esas claves, P13 lleva la descarga que falta como un paso propio y es la llegada de toda cuenta COORDINADOR (sección 24.8).

### 24.2 Los campos aditivos `r17` y `cambios_sin_declarar` de la ruta 4 (BR-PERIODO-09)

```jsonc
// Respuesta 200 para profesor.901@example.invalid en 2026-2, con datos inventados.
// La 901 de 999001 tiene su R-17 declarado y un borrador guardado después; la 901 de 999002 no tiene carga publicada.
[
  { "seccion_id": 41, "asignatura": { "codigo": "999001", "nombre": "Curso de prueba R-18" },
    "numero": "901", "periodo": "2026-2", "pi": ["1.1", "2.1"], "tiene_plan": true,
    "estado": "PUBLICADA", "carga_id": 501, "filas_leidas": 20, "filas_aceptadas": 20, "puede_subir": true,
    "r17": { "listo": true, "motivo": null, "provisional": false },
    "cambios_sin_declarar": true },
  { "seccion_id": 44, "asignatura": { "codigo": "999002", "nombre": "Curso de prueba de una sección" },
    "numero": "901", "periodo": "2026-2", "pi": ["1.1", "2.1"], "tiene_plan": true,
    "estado": "SIN_CARGA", "carga_id": null, "filas_leidas": null, "filas_aceptadas": null, "puede_subir": true,
    "r17": { "listo": false, "motivo": "SIN_CARGA_PUBLICADA", "provisional": null },
    "cambios_sin_declarar": false }
]

// La misma ruta para una cuenta de la coordinación de la carrera, que ve las secciones y no sube en ellas
[
  { "seccion_id": 41, "asignatura": { "codigo": "999001", "nombre": "Curso de prueba R-18" },
    "numero": "901", "periodo": "2026-2", "pi": ["1.1", "2.1"], "tiene_plan": true,
    "estado": "PUBLICADA", "carga_id": 501, "filas_leidas": 20, "filas_aceptadas": 20, "puede_subir": false,
    "r17": null, "cambios_sin_declarar": null }
]
```

Reglas y por qué existen.

- Los dos campos llevan valor solo en las secciones con `puede_subir` verdadero y valen `null` en las demás. La ruta 17 responde 403 al profesor, así que la ruta 4 es la única que le dice su R-17, y `cambios_sin_declarar` en una sección ajena delataría un borrador que BR-MEJORA-05 oculta (AD-416).
- `r17` tiene la forma y el valor del campo `r17` de la ruta 17 (sección 18.3), con `listo`, `motivo` y `provisional`, y sale de las mismas funciones, `avance.disponibilidades()` y `avance.cargas_provisionales()`. Así la ruta 4, la ruta 17 y la ruta 7 dicen lo mismo de cada sección. Una sección sin carga PUBLICADA trae `{"listo": false, "motivo": "SIN_CARGA_PUBLICADA", "provisional": null}`.
- `cambios_sin_declarar` es verdadero cuando la carga PUBLICADA de la sección tiene una cabecera de borrador sin declaración o con una versión mayor que la de su declaración vigente. Es la regla de `borrador_pendiente` de la ruta 14 (sección 13.3), sobre la misma carga, calculada en una sola consulta para todas las secciones. Sin carga PUBLICADA vale falso.
- La ruta lee en una transacción `REPEATABLE READ, READ ONLY`, como la 17, para que `estado`, `carga_id`, `r17` y `cambios_sin_declarar` salgan de la misma instantánea.
- La ruta 4 sigue sin cifras, textos del análisis, nombres, correos ni códigos de estudiante. Los dos campos dicen solo estados.
- Las demás claves, el orden de las secciones, los errores y la regla de visibilidad no cambian (BR-ACCESO-07).
- El Front los trata como opcionales. Sin ellos, P13 y P2 piden la ruta 14 de cada sección publicada y deciden con `declaracion` y `borrador_pendiente`, como hace P4.
- Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). `r17` suma `declarada` y `descargado` con las reglas de la sección 24.7, y la ruta sigue en `REPEATABLE READ, READ ONLY`, porque solo lee la tabla de descargas.

### 24.3 El campo aditivo `coordina_en_periodo_vigente` de las rutas 1, 2 y 27 (BR-ACCESO-29)

```jsonc
// Respuesta 200 de POST /api/sesion para la coordinación del curso que también dicta, con datos inventados
{ "correo": "coordinacion.curso@example.invalid", "rol": "COORDINADOR", "dicta_en_periodo_vigente": true,
  "coordina_en_periodo_vigente": ["999001"] }

// Respuesta 200 de GET /api/sesion para un profesor
{ "correo": "profesor.901@example.invalid", "rol": "PROFESOR", "dicta_en_periodo_vigente": true,
  "coordina_en_periodo_vigente": [],
  "alcance": { "tipo": "SECCIONES", "carreras": [], "asignaturas": [] } }
```

Reglas y por qué existen.

- La lista trae, ordenados y sin repetidos, los códigos de asignatura en los que la cuenta cumple la condición de escritura del curso (`_ESCRIBE_EL_CURSO`) con `PERIODO_VIGENTE`. Una cuenta PROFESOR, o COORDINADOR sin filas de asignatura en ese periodo, recibe una lista vacía, y una fila de carrera o de otro periodo no suma ningún curso.
- `alcance.asignaturas` de la ruta 2 no sirve para esto, porque junta las filas de todos los periodos, y la respuesta de POST no trae `alcance` (AD-417).
- La ruta 27 `POST /api/activacion` trae la misma lista, porque la llegada tras activar la cuenta también es P13.
- Ninguna de las tres rutas escribe en la base para armarla, y sus errores no cambian.

### 24.4 Cómo arma P13 los pasos (sin rutas nuevas)

| Documento | Paso | De dónde sale |
| --- | --- | --- |
| R-17 de una sección | 1, subir el export | La ruta 4 con `estado` SIN_CARGA, y la ruta 8 para saber si la última carga se rechazó |
| R-17 de una sección | 2, escribir el análisis, o 3, declarar el R-17 | La ruta 4 con `r17.motivo` DECLARACION_PENDIENTE o SUPERA_PLANTILLA, o con `cambios_sin_declarar` verdadero, y las rutas 13 y 14 de su carga con la regla de lo completo de P4 |
| R-17 de una sección | 4, descargar el R-17 | La ruta 4 con `r17.listo` verdadero y `cambios_sin_declarar` falso. En la entrega 1 no es un pendiente, porque ninguna ruta guarda las descargas |
| R-18 de un curso de `coordina_en_periodo_vigente` | 1 a 4 | La ruta 29 del curso en el periodo vigente (sección 22.2), con `listo`, `faltan`, `secciones[].motivo`, `borrador`, `declaracion`, `desactualizada` y `puede_editar`. Un 409 o un 403 deja el curso fuera de P13 |
| Conteo del menú | Documentos en paso 1, 2 o 3 | La ruta 4 del periodo vigente de la memoria de la precarga y la ruta 29 de cada curso de `coordina_en_periodo_vigente`, sin las rutas 13 y 14. El primer guardado del borrador con cambios olvida la ruta 4 recordada |

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). Con `r17.descargado` en la ruta 4 y `descargado` en la ruta 29, el paso 4 y el conteo siguen la sección 24.8. Esta tabla rige sin esas claves, como frente a un Back anterior a la 0.23.0 (AD-492).

### 24.5 Lo que esta sección no cubre

El registro de las descargas y el campo `descargado`, que llegan con la entrega 2 de la spec 025 y su migración; la llegada de la coordinación que no dicta, de la carrera y del Director, también de la entrega 2; y la lectura y la escritura de la coordinación en una sección que dicta fuera de su alcance, que queda para después (J-200, BR-ACCESO-17 no cambia). Hasta que el Back publique los campos, las pruebas del Front usan la API simulada.

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). El registro de las descargas y `descargado` entran con las secciones 24.6 y 24.7, y la llegada de la coordinación que no dicta, de la carrera y del Director con la sección 24.8. La lectura y la escritura de la coordinación en una sección que dicta fuera de su alcance siguen para después (J-200).

### 24.6 El registro de las descargas de las rutas 7 y 22 (BR-R17-19 y BR-R18-38)

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). Las rutas 7 y 22 conservan sus parámetros, sus cuerpos, sus cabeceras, sus códigos de error y sus mensajes. Cada 200 deja además una fila en `abet.descarga`, la tabla de V1_24, que ninguna ruta devuelve tal cual.

| Columna | Qué guarda |
| --- | --- |
| `descarga_id` | El identificador, que pone la base |
| `usuario_id` | La cuenta de la sesión, con clave foránea a `acceso.usuario_autorizado` |
| `documento` | `R17` o `R18` |
| `declaracion_r17_id` | La declaración vigente del R-17 que usó el libro, la de mayor `declaracion_id` de la carga, con clave foránea a `abet.mejora_declaracion`, y nula en un R18 |
| `declaracion_r18_id` | La declaración vigente del análisis del curso que usó el libro, con clave foránea a `abet.r18_declaracion`, y nula en un R17 |
| `so` | El SO pedido con `so`, de 1 a 20, o nulo sin `so` |
| `descargada_en` | La hora de la base al guardar la fila |

Reglas y por qué existen.

- La ruta lee y escribe en una sola transacción `REPEATABLE READ` de lectura y escritura, así que la fila apunta a la misma declaración con la que se armó el libro. El INSERT va en la ruta, después de armar el archivo y antes de responder 200, y no en `r17.generar()` ni en `r18.armar()`, porque la ruta 19 (.zip) usa las mismas funciones y sigue sin escribir (AD-493).
- Si el INSERT falla, la ruta responde el 500 de ERROR_INTERNO de la sección 8 y no entrega el libro, así que ningún archivo sale sin su fila. Un 401, 403, 409, 413 o 422 sale antes del INSERT y no deja fila.
- La fila no guarda el archivo, datos de estudiantes, correos, nombres, textos del análisis ni cifras. Un CHECK exige que un R17 apunte solo a una declaración del R-17 y un R18 solo a una del análisis del curso, y la consulta de control Q28 vigila lo mismo en Neon.
- `abet_app` tiene SELECT e INSERT por columnas, sin UPDATE, DELETE ni TRUNCATE. La tabla no se borra, porque «Declarado. Falta descargarlo.» depende de su historia, y una declaración nueva apaga `descargado` sin borrar filas.
- Dos descargas del mismo documento dejan dos filas, y la lectura de `descargado` solo pregunta si existe alguna.
- La ruta 22 conserva su línea `evento=descarga_r18` del registro `abet.api`, con las mismas claves.
- Sin la tabla, toda descarga del R-17 y del R-18 responde 500. Por eso V1_24 corre en cada base antes que el Back que escribe en ella (FR-307), sin una guardia que salte el INSERT y deje archivos sin fila.

### 24.7 Los campos `declarada` y `descargado` de las rutas 4, 17 y 29 (BR-R17-19, BR-R18-38 y BR-PERIODO-09)

```jsonc
// El campo r17 de la ruta 4 y de la ruta 17, con datos inventados.
// R-17 declarado y descargado por la cuenta de la sesión con su declaración vigente
"r17": { "listo": true, "motivo": null, "provisional": true, "declarada": true, "descargado": true }
// R-17 declarado y sin descargar, que P13 lleva al paso 4 como un pendiente
"r17": { "listo": true, "motivo": null, "provisional": true, "declarada": true, "descargado": false }
// Carga con más PI que la plantilla y declarada, que no tiene R-17 para descargar
"r17": { "listo": false, "motivo": "SUPERA_PLANTILLA", "provisional": null, "declarada": true, "descargado": false }
// Sección sin carga PUBLICADA
"r17": { "listo": false, "motivo": "SIN_CARGA_PUBLICADA", "provisional": null, "declarada": false, "descargado": false }

// La raíz de la ruta 29 suma descargado, entre desactualizada y puede_editar, con las demás claves de la sección 22.2
{ "periodo": "2026-2", "asignatura": "999001", "listo": true, "desactualizada": false, "descargado": false, "puede_editar": true }
```

Reglas y por qué existen.

- `declarada` es verdadero si la carga PUBLICADA de la sección tiene al menos una declaración en `abet.mejora_declaracion`, y falso sin carga PUBLICADA. Sirve para la carga con `motivo` SUPERA_PLANTILLA, porque la disponibilidad del R-17 revisa la plantilla antes que la declaración y el motivo no dice si se declaró (FR-351).
- `descargado` del R-17 es verdadero solo si la cuenta de la sesión tiene una fila R17 de `abet.descarga` con la declaración vigente de esa carga, con `so` o sin él (J-205). La descarga de otra cuenta no cuenta, y una declaración nueva lo vuelve falso.
- `descargado` de la ruta 29 es verdadero solo si la cuenta tiene una fila R18 con la declaración vigente del análisis del curso, y falso sin declaración. `desactualizada` no lo cambia, y P13 lleva un análisis desactualizado como pendiente de declarar aunque `descargado` sea verdadero, porque la ruta 22 lo rechaza con 409 hasta declararlo de nuevo (FR-280).
- Las rutas 4 y 17 arman las dos claves con la misma función, `campo_r17`, y una sola consulta para todas las cargas, así que dicen lo mismo de la misma sección (AD-484). La ruta 4 sigue con `r17` en `null` donde `puede_subir` es falso. Las tres rutas solo leen la tabla y no cambian su transacción.
- Ninguna de las dos claves trae fechas, cuentas ni cantidades de descargas.
- El Front las trata como opcionales. Sin `r17.descargado` en una sección, o sin `descargado` en la ruta 29, ese documento sigue la regla de la entrega 1 de la sección 24.4 (AD-492), y sin `r17.declarada` la carga SUPERA_PLANTILLA sigue la regla de AD-434.

### 24.8 Cómo arma P13 los pasos en la entrega 2 (sin rutas nuevas)

Cambio del 2026-12-19 (entrega 2 de la spec 025, propuesta hasta su código). Con las claves de la sección 24.7, P13 arma sus pasos así. Los bloques van en el orden de FR-353, que es el estado (la tarjeta con «Después le toca», la espera, el fin o el vacío), los botones al R-18 de FR-346, «La carrera» y el pie.

| Documento | Paso | De dónde sale |
| --- | --- | --- |
| R-17 de una sección | 4, descargar el R-17, como pendiente | La ruta 4 con `r17.listo` verdadero, `cambios_sin_declarar` falso y `r17.descargado` falso. Va después de todos los pasos 1 a 3, dice «Declarado. Falta descargarlo.» y suma al conteo. El botón de la tarjeta pide la ruta 7 en ese clic, y en «Después le toca» el botón «Ir a descargar el R-17 de la sección {n}» abre `#/cargas/{carga_id}?paso=4` |
| R-17 de una sección | Hecho | La ruta 4 con `r17.descargado` verdadero y `cambios_sin_declarar` falso. No es un pendiente |
| R-17 de una sección con más PI que la plantilla | Sin paso | La ruta 4 con `r17.motivo` SUPERA_PLANTILLA, `r17.declarada` verdadero y `cambios_sin_declarar` falso. No es un pendiente, no suma al conteo y repite el mensaje de P4 |
| R-18 de un curso de `coordina_en_periodo_vigente` | 4, descargar el R-18, como pendiente | La ruta 29 con `declaracion` vigente, `desactualizada` falso y `descargado` falso. El botón de la tarjeta pide la ruta 22, y en «Después le toca» el botón «Ir a descargar el R-18 del curso {curso}» abre P12 |
| R-18 de un curso de la carrera que la cuenta no coordina | Tarjeta con la insignia «Ver y descargar» | La ruta 17 del periodo vigente da los cursos de la carrera con todos sus R-17 listos, y la ruta 29 de cada uno de ellos da su declaración y `descargado`. Un R-18 declarado y sin descargar es la tarjeta. No suma al conteo, porque es un documento para ver y descargar (US-340) |
| «La carrera» | Lista de cursos | La ruta 17 del periodo vigente, con los cursos que tienen un R-17 que falta y el motivo de cada sección. Un curso con todos sus R-17 listos y el R-18 en el paso 2 o 3, o con bloqueo, no aparece (AD-489) |
| Conteo del menú | Pasos 1, 2 y 3 y el paso 4 propio sin descargar | La ruta 4 y la ruta 29 de los cursos de `coordina_en_periodo_vigente`. Una descarga entregada por las rutas 7 o 22 olvida la ruta 4 recordada y vuelve a pedir la ruta 29 del curso, sin subir la época, así que «Hecho» y el conteo cambian sin recargar (FR-290) |

Reglas y por qué existen.

- P13 es la llegada de toda cuenta COORDINADOR, al ingresar, al activar la cuenta y ante un fragmento desconocido, y el menú suma «Mi siguiente paso» para toda cuenta COORDINADOR (FR-353 y AD-491). `recursosDeLlegada` y `recursosDelMenu` suman la ruta 17 del periodo vigente para la cuenta con alcance de carrera.
- El fin de la entrega 2 no trae controles de descarga, porque todo lo del fin está descargado y P2, P4 y P12 conservan la descarga (AD-486).
- Ninguna ruta nueva nace. La ruta 29 se pide solo de los cursos de `coordina_en_periodo_vigente` y de los cursos de la carrera con todos sus R-17 listos que la cuenta no coordina, para no sumar una petición por curso en cada llegada (AD-489).
- Un 409 o un 403 de la ruta 29 deja el curso fuera de P13, como en la entrega 1.

## 25. Trabajos de los alumnos (spec 027, propuesta hasta su código)

### 25.1 Resumen

La spec 027 del Back suma la pantalla P14 «Trabajos de los alumnos» (`#/secciones/{seccion_id}/trabajos`), donde el profesor junta en su navegador los trabajos de sus alumnos evaluados, dice de quién es cada archivo y descarga un paquete ordenado con su índice. Los archivos no viajan al servidor. La ruta 32 entrega a la pantalla los evaluados de la carga PUBLICADA con su nivel por PI y la plantilla del curso, la ruta 33 guarda el avance como cuentas, sin códigos, y la ruta 17 suma el campo `trabajos` para el avance de la coordinación (sección 25.4). La decisión de armar el paquete en el navegador está en ADR-016.

| # | Método | Ruta | Quién | Éxito | Reglas |
| --- | --- | --- | --- | --- | --- |
| 32 | GET | `/api/secciones/{seccion_id}/trabajos` | El profesor asignado y la coordinación que dicta la sección | 200 | BR-TRABAJOS-01 a BR-TRABAJOS-04 y BR-TRABAJOS-08 |
| 33 | POST | `/api/secciones/{seccion_id}/trabajos/revision` | Las mismas cuentas | 201 | BR-TRABAJOS-01, BR-TRABAJOS-02 y BR-TRABAJOS-05 a BR-TRABAJOS-08 |

Un evaluado es un alumno aceptado en la carga PUBLICADA de la sección con al menos una medición CALIFICADO en sus PI (AD-456 del Back). Las dos rutas exigen la sesión, responden con `Cache-Control: no-store` y anotan una línea de registro con `usuario_id`, `seccion_id`, `carga_id` y cuentas, sin ningún código.

### 25.2 `GET /api/secciones/{seccion_id}/trabajos`, los evaluados y la plantilla de una sección (BR-TRABAJOS-01 a BR-TRABAJOS-04)

```jsonc
// Respuesta 200 para docente410@example.invalid, con datos inventados.
// La 410 de 450002 en 2026-2 tiene 13 filas, 2 rechazadas y 11 evaluados; aquí van tres de ellos.
// Sin plantilla propia del curso, la sección usa la general, versión 1. La revisión es la última de esta carga.
// Los textos de los PI, del instrumento y de los descriptores son inventados.
{
  "seccion_id": 11, "periodo": "2026-2",
  "asignatura": { "codigo": "450002", "nombre": "Principios de Ingeniería Sostenible" },
  "numero": "410", "carga_id": 31,
  "pi": [
    { "so": 5, "pi": "5.1", "descripcion": "Texto inventado del PI 5.1", "instrumento": "Proyecto",
      "descripcion_instrumento": "Texto inventado del instrumento", "estadio": "REFUERZO",
      "descriptores": [ { "nivel": 1, "descriptor": "Descriptor inventado del nivel 1" },
                        { "nivel": 2, "descriptor": "Descriptor inventado del nivel 2" },
                        { "nivel": 3, "descriptor": "Descriptor inventado del nivel 3" },
                        { "nivel": 4, "descriptor": "Descriptor inventado del nivel 4" } ] },
    { "so": 5, "pi": "5.2", "descripcion": "Texto inventado del PI 5.2", "instrumento": "Proyecto",
      "descripcion_instrumento": "Texto inventado del instrumento", "estadio": "REFUERZO", "descriptores": [] },
    { "so": 5, "pi": "5.3", "descripcion": "Texto inventado del PI 5.3", "instrumento": "Proyecto",
      "descripcion_instrumento": null, "estadio": "REFUERZO", "descriptores": [] }
  ],
  "evaluados": [
    { "codigo": "99000001", "niveles": [3, 4, 3] },
    { "codigo": "99000002", "niveles": [2, 3, 3] },
    { "codigo": "99000011", "niveles": [4, 4, null] }
  ],
  "plantilla": { "plantilla_id": 1, "version": 1,
    "piezas": [
      { "orden": 1, "pieza": "Trabajo", "rotulo": "Trabajo", "tipos": ["pdf", "doc", "docx"],
        "obligatoria": true, "modo": "LIBRE", "tope_bytes": null }
    ] },
  "revision": { "revision_id": 5, "carga_id": 31, "plantilla_id": 1, "evaluados": 11, "ligados": 11,
    "trabajos": 3, "completa": true, "guardada_en": "2026-12-18T10:15:00-05:00",
    "piezas": [ { "orden": 1, "cuenta": 11 } ] }
}
```

Errores.

| Código | Cuándo | `detail` | Otro campo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | Ninguno |
| 403 | La cuenta no es el profesor asignado ni una coordinación con fila en `acceso.docente_seccion` para esa sección, o la sección no existe | «La sección no está a su cargo.» | Ninguno |
| 409 | La sección no tiene carga PUBLICADA | «La sección todavía no tiene un export publicado.» | `"codigo": "SIN_CARGA_PUBLICADA"` |

Reglas y por qué existen.

- El guardián es `puede_ver_evaluados()` de `app/permisos.py`, con la semántica de `puede_subir()`. La coordinación de la carrera o del curso sin fila en la sección recibe 403, aunque la ruta 17 le muestre la sección, porque su avance trae solo cuentas (AD-455).
- `pi` va en el orden de las columnas del R-17 de la carga, y `niveles` de cada evaluado trae un nivel por cada elemento de `pi`, en el mismo orden. Desde la enmienda del 2026-12-18, cada elemento de `pi` trae además `descripcion`, `instrumento` y `descripcion_instrumento`, los mismos del R-17 de la carga y en `null` si el plan no los tiene, y `descriptores`, la lista de `{nivel, descriptor}` de la rúbrica general de ese PI del catálogo de la carga, en orden de nivel, vacía si el PI no tiene filas. Un PI de otra carrera con el mismo código no aporta descriptores. `estadio` es INICIAL, REFUERZO o LOGRADO, el de la asignatura para el SO del PI en la malla del catálogo vigente de la carrera de la carga, y `null` si no tiene estadío o tiene más de uno. P14 arma con estos datos la rúbrica de medición de cada trabajo (sección 25.7), y ninguno de ellos trae códigos (AD-469). Un PI sin medición CALIFICADO del alumno vale `null`, como el tercero de 99000011, que en una carga anterior a la regla 3 puede ser SIN_EVIDENCIA, y nunca 0 (AD-456).
- `evaluados` va en el orden de las filas del R-17 de la carga, sin los rechazados y sin quien no tiene ningún CALIFICADO, y sus niveles son los del R-17 de la misma carga. Una sección con dos SO lleva los PI de los dos en la misma lista.
- La plantilla vigente es, por orden, la del curso en el periodo, la del curso sin periodo y la general, y dentro de cada una la de versión más alta. `pieza` va en ASCII y da el nombre del archivo, y `rotulo` es el texto de la pantalla. `tipos` sale de una lista cerrada de diez extensiones, `modo` vale ALUMNO, GRUPO o LIBRE y `tope_bytes` en `null` deja el tope general de 100 MB del Front (J-212) (AD-457). La plantilla general trae una sola pieza, «Trabajo», y ninguna `pieza` empieza con «Rubrica», nombre que reservan las rúbricas que arma P14 (AD-471 y AD-472).
- `revision` es la última revisión guardada sobre esta carga, o `null`. Una revisión de una carga anterior no se devuelve, porque sus cuentas no valen para el export de hoy (AD-458).
- La lista de claves es cerrada. La respuesta no trae nombres, correos, `filas_leidas`, la ruta local de ningún archivo ni `guardada_por`.
- La ruta lee en una transacción `REPEATABLE READ, READ ONLY`, como la 17, para que la carga, los evaluados y la revisión salgan de la misma instantánea.

### 25.3 `POST /api/secciones/{seccion_id}/trabajos/revision`, guardar el avance como cuentas (BR-TRABAJOS-05 a BR-TRABAJOS-07)

```jsonc
// Cuerpo de la petición de P14 con 11 de 11 evaluados ligados en 3 trabajos de grupo, con datos inventados.
// Cada cuenta va de 0 a 5000, así que en ellas no cabe un código de ocho cifras; carga_id y plantilla_id deben ser los vigentes.
{ "carga_id": 31, "plantilla_id": 1, "ligados": 11, "trabajos": 3,
  "piezas": [ { "orden": 1, "cuenta": 11 } ] }
```

```jsonc
// Respuesta 201, con la revisión que guardó el servidor
{ "revision_id": 6, "carga_id": 31, "plantilla_id": 1, "evaluados": 11, "ligados": 11,
  "trabajos": 3, "completa": true, "guardada_en": "2026-12-18T10:40:00-05:00",
  "piezas": [ { "orden": 1, "cuenta": 11 } ] }
```

Errores, en el orden 401, 403, 422 y 409.

| Código | Cuándo | `detail` | Otro campo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | Ninguno |
| 403 | La cuenta no pasa `puede_ver_evaluados()` | «La sección no está a su cargo.» | Ninguno |
| 422 | El cuerpo no es JSON, le falta una clave o trae una de más, una cuenta (`ligados`, `trabajos` o la de una pieza) sale de 0 a 5000, `carga_id` o `plantilla_id` no es un entero positivo, `ligados` pasa de los evaluados que cuenta el servidor, `trabajos` pasa de `ligados` o vale más de 0 con `ligados` en 0, una cuenta pasa de `ligados`, o `piezas` no trae una sola cuenta por cada pieza de la plantilla | «La petición no tiene la forma esperada.» | Ninguno |
| 409 | `carga_id` no es la carga PUBLICADA de la sección, también cuando la repetición de un conflicto de serialización ve el reemplazo (un segundo conflicto seguido responde 500, como en BR-CARGA-03) | «El export de la sección cambió. Vuelva a abrir la pantalla.» | `"codigo": "CARGA_REEMPLAZADA"` y `"reemplazada_por"` con el `carga_id` publicado, o `null` si la sección quedó sin carga publicada |
| 409 | `plantilla_id` no es la plantilla vigente de la sección | «La plantilla del curso cambió. Vuelva a abrir la pantalla.» | `"codigo": "PLANTILLA_CAMBIADA"` |
| 409 | La carga PUBLICADA no tiene ningún evaluado | «La sección no tiene alumnos evaluados.» | `"codigo": "SIN_EVALUADOS"` |

Reglas y por qué existen.

- El servidor no recibe los evaluados. Los cuenta con la misma consulta de la ruta 32 y guarda esa cifra en `evaluados`, así que el Front no puede declarar más alumnos de los que tiene la carga (AD-459).
- La cuenta de una pieza es cuántos evaluados cubre un archivo de esa pieza. `completa` es verdadera cuando todos los evaluados están ligados y cada pieza obligatoria los cubre a todos, y el Front la calcula con la misma regla y la misma prueba antes de enviar (AD-459).
- Cada guardado es una fila nueva de `abet.revision_trabajos` con sus filas de `abet.revision_trabajos_pieza`. Nada se actualiza ni se borra, y la última revisión de la carga es la que vale (AD-458).
- La transacción va en `REPEATABLE READ` y bloquea la carga con `SELECT estado FROM abet.carga WHERE carga_id = %s FOR SHARE` antes de insertar, para que una revisión no quede atada a una carga reemplazada en el mismo instante (AD-460).
- La respuesta y la línea `evento=revision_trabajos` traen solo cuentas. El 409 de `CARGA_REEMPLAZADA` trae `reemplazada_por` para que P14 vuelva a pedir la ruta 32 sin leer el `detail`.

### 25.4 El campo aditivo `trabajos` de la ruta 17 (BR-AVANCE-04, cambio del 2026-12-18)

```jsonc
// Campo `trabajos` de cuatro secciones de la respuesta 200, con las demás claves de cada sección omitidas
// y datos inventados. La 412 reemplazó su carga después de revisar, y la 413 no tiene carga publicada.
[
  { "seccion_id": 11, "numero": "410", "trabajos": { "estado": "COMPLETO", "evaluados": 11, "ligados": 11 } },
  { "seccion_id": 12, "numero": "411", "trabajos": { "estado": "SIN_REVISAR", "evaluados": 9, "ligados": null } },
  { "seccion_id": 13, "numero": "412", "trabajos": { "estado": "REVISAR_DE_NUEVO", "evaluados": 10, "ligados": null } },
  { "seccion_id": 14, "numero": "413", "trabajos": null }
]
```

- Sin carga PUBLICADA, `trabajos` vale `null`.
- Con carga PUBLICADA y sin ninguna revisión de ninguna carga de la sección, el estado es SIN_REVISAR y `ligados` vale `null`.
- Con la última revisión sobre la carga PUBLICADA y la plantilla vigente, el estado es COMPLETO o INCOMPLETO según su `completa`, y `ligados` es el de esa revisión.
- Con revisiones solo de cargas anteriores o de otra plantilla, el estado es REVISAR_DE_NUEVO y `ligados` vale `null`, porque el índice que descargó el profesor ya no corresponde al export de hoy (AD-458).
- `evaluados` es siempre la cuenta de evaluados de la carga PUBLICADA.
- El campo trae solo cuentas y estados, y la ruta 17 sigue sin códigos de estudiante (BR-AVANCE-04).
- P7 escribe una línea de texto por sección dentro de su lista, sin columna, con «Trabajos de los alumnos, {l} de {e} evaluados, completo.» (propuesta), «Trabajos de los alumnos, {l} de {e} evaluados.» (propuesta), «Trabajos de los alumnos sin revisar.» (propuesta) o «Trabajos de los alumnos por revisar de nuevo, el export o la plantilla cambió.» (propuesta), según el estado, y la omite cuando el campo vale `null` o no llega (R27-018 a R27-021 de `specs/020-textos-sin-ia/textos.md` del Back).

### 25.5 La excepción a la regla de los códigos

Las secciones 3.1 y 13.1 dicen que ningún `detail` y ninguna respuesta traen códigos de estudiante. La ruta 32 es la excepción, y solo para la cuenta que pasa `puede_ver_evaluados()`, porque el profesor necesita los códigos de sus evaluados para decir de quién es cada archivo y escribir el índice. La excepción vale solo para el cuerpo 200 de la ruta 32. Sus errores, la ruta 33, la ruta 17 y las prohibiciones de cada ruta (BR-AVANCE-04, BR-CARGA-07, BR-CARGA-08, BR-RESULTADOS-18, BR-MEJORA-10 y BR-MEJORA-26) no cambian (AD-467).

### 25.6 Lo que esta sección no cubre

Las plantillas de cada curso, que entran como datos desde el Windows cuando la coordinación las defina; la marca de que un paquete llegó al Portafolio de Medición y el paquete por SO, que esperan a D-126; el tipo del instrumento, que espera a D-129; y el tope propio de una pieza (`tope_bytes`), que ninguna plantilla trae, así que P14 aplica a todo archivo el de J-212. Los criterios con peso no van: Claudia León cerró D-128 el 2026-12-18 con las rúbricas de cada SO según el estadío. Hasta que el Back publique las rutas, las pruebas del Front usan la API simulada.

### 25.7 Las rúbricas que arma P14 (enmienda del 2026-12-18)

La coordinación de Ambiental se inclinó el 2026-12-18 por que el sistema arme la rúbrica de medición (D-123, provisional). P14 la arma en el navegador con los datos de la ruta 32, sin ninguna ruta nueva, y la suma al paquete.

- Una rúbrica de medición por trabajo, `NNN/<sección>_G<n>_Rubrica_de_medicion.xlsx` para un grupo y `NNN/<sección>_<código>_Rubrica_de_medicion.xlsx` para un alumno, con la hoja «Rúbrica de medición»: la asignatura, el semestre y la sección; una tabla de PI con SO, PI, descripción, estadío, instrumento y descripción del instrumento; y una tabla de alumnos con el código y, por PI, el nivel del export publicado y su descriptor. No lleva nombres ni tipo del instrumento (AD-470).
- El descriptor de cada nivel es el del nivel base que le corresponde en la hoja del estadío del PI, con INICIAL 1→-1, 2→1, 3→2 y 4→3, REFUERZO n→n y LOGRADO n→n+1, tomado de `descriptores`. Queda vacío si el nivel o `estadio` es `null` o si no hay descriptor de ese nivel base (AD-473). Las rúbricas oficiales por estadío SO1 a SO7 y la guía de Ambiental (`docs/capacitacion/guia_ambiental.md`) fijan esa equivalencia, así que D-130 quedó cerrada.
- Una sola rúbrica general por paquete, `NNN/<sección>_Rubrica_general.xlsx`, con la hoja «Rúbrica general» y las columnas de `abet_carga/rubrica.py` del Back más el estadío: SO, PI, Descripción del PI, Estadío, Nivel y Descriptor. Desde que Claudia León cerró D-128 el 2026-12-18 («Bastan las rúbricas de cada SO… El SO según el estadío asignado»), un PI con estadío trae sus cuatro niveles, del 1 al 4, con el descriptor de la hoja de su estadío según la equivalencia de AD-473, y un PI con `estadio` en `null` trae los niveles de la Base (-1 y 1 a 5) con el estadío vacío (AD-474). Un PI sin descriptores lleva una fila con el nivel vacío y «Sin rúbrica en el sistema».
- Cada libro es un .xlsx mínimo escrito con zip.js, con `[Content_Types].xml`, `_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels` y su hoja, y los códigos como texto.
- `indice.csv` suma la columna `rubricas` con la rúbrica de medición de cada trabajo del evaluado, sin huella, porque se vuelve a armar en cada descarga. Las rúbricas no cuentan en la ruta 33 ni en «completa», y un archivo con su nombre se rechaza al leerlo con «La arma el sistema al descargar.» (AD-471).

## 26. Avisos y recordatorios (spec 028, entrega 1)

### 26.1 Resumen

La spec 028 del Back suma una campana en la cabecera de toda pantalla con sesión, con su contador y su panel de avisos, el recordatorio que la coordinación del curso envía desde P7 y la fecha límite del registro. Su entrega 1 fija cinco rutas, de la 34 a la 38, publicadas en 0.24.0. Las rutas 39 a 42, la pantalla P15 y la clave `conversaciones_sin_leer` son de la entrega 2 (ABET-18) y están en la sección 27.

| # | Método y camino | Quién | Éxito | Respaldo |
| --- | --- | --- | --- | --- |
| 34 | `GET /api/avisos` | Toda cuenta con sesión, solo lo suyo | 200 | FR-356 y US-384, US-387 y US-390 |
| 35 | `POST /api/avisos/lectura` | El destinatario que sigue dictando la sección | 204 | FR-357 y US-387 |
| 36 | `GET /api/recordatorios?periodo=2026-2&asignatura=999001` | La coordinación del curso | 200 | FR-358 y US-388 |
| 37 | `POST /api/recordatorios?periodo=2026-2&asignatura=999001` | La coordinación del curso | 201 | FR-359, FR-360 y US-386 |
| 38 | `GET` y `PUT /api/fecha-limite?periodo=2026-2&carrera=AMB` | La coordinación de la carrera | 200 | FR-361, FR-363 y US-389, con la respuesta de Jefferson del 2026-12-24 (sección 26.6) |

Lo que comparten las cinco rutas.

- Exigen sesión y responden 401 «La sesión venció. Ingrese otra vez.» sin ella. Toda respuesta, también el 204 de la ruta 35, lleva `Cache-Control: no-store` (FR-364 y T966).
- Las listas de claves de cada respuesta son cerradas. Ninguna trae correos, códigos de estudiante ni nombres de personas (FR-364, SC-181 y escenario «Las respuestas de los avisos traen solo sus claves»). El periodo, el curso y la carrera van en la consulta y no en el cuerpo, y se declaran opcionales para que el 422 lo dé la ruta después del 401 y del 403 de rol (plan, «Rutas y errores»).
- El orden de los errores es 401, 403 de rol, 422 de la dirección, 403 del curso o de la carrera, 422 del cuerpo, 403 de la sección en la ruta 37, 409 y 429. La ruta 35, que no tiene consulta, da el 422 del cuerpo antes del 403 (FR-364).
- Un cuerpo de otra forma recibe el 422 genérico de la sección 3.1, «La petición no tiene la forma esperada.», sin repetir la entrada.
- Cada ruta anota una línea de registro con `usuario_id`, el curso o la carrera y conteos o motivo, sin nombres, correos ni textos. Los nombres de las líneas son `aviso_leido` (ruta 35), `recordatorio_enviado` (ruta 37) y `fecha_limite_fijada` (ruta 38). Un 500 deja solo `error_interno` (FR-364).
- El Front no calcula ningún plazo con el reloj del navegador. El estado de la fecha lo dice el Back con el día de Lima (FR-363 y AD-498).

### 26.2 `GET /api/avisos`, lo guardado que la campana y el panel unen a los pasos (FR-356)

```jsonc
// Respuesta 200 para profesor.902@example.invalid el 2026-12-27, con datos inventados.
// El curso 999001 tiene la fecha límite 2026-12-30, que el 27 ya está CERCA, y la sección 902 tiene un recordatorio sin leer.
{
  "periodo": "2026-2",
  "sin_leer": 1,
  "fechas_limite": [
    { "asignatura": "999001", "fecha": "2026-12-30", "estado": "CERCA", "dias": 3 }
  ],
  "recordatorios": [
    { "recordatorio_id": 14, "seccion_id": 12, "enviado_en": "2026-12-27T08:00:00-05:00", "leido": false }
  ]
}
```

| Clave | Qué trae | Respaldo |
| --- | --- | --- |
| `periodo` | El periodo vigente, como texto `AAAA-C` | FR-356 |
| `sin_leer` | Entero. Cuenta los elementos de `recordatorios` con `leido` en `false` y, desde la entrega 2, suma `conversaciones_sin_leer` (sección 27.2). No suma los pasos pendientes, que el menú ya cuenta | FR-356, J-218 y escenario «El contador cuenta los recordatorios sin leer y no repite el conteo del menú» |
| `fechas_limite[]` | Una fecha por cada curso que la cuenta dicta y que tiene fecha. Un curso sin fecha no sale | FR-356 y escenarios de `fijar_fecha_limite` |
| `fechas_limite[].asignatura` | El código del curso, como texto. El Front une la fecha a cada sección por ese código | FR-369 |
| `fechas_limite[].fecha` | La fecha del registro que vale para ese curso, en `AAAA-MM-DD`. El Front la escribe como 30/12/2026 | FR-356 y plan, «Pantallas que tocan» |
| `fechas_limite[].estado` | `EN_PLAZO`, `CERCA` desde 3 días antes o `VENCIDA` desde el día siguiente a la fecha | FR-363, J-220 y escenario «La ruta 34 dice el estado de la fecha con el día de Lima» |
| `fechas_limite[].dias` | Entero con los días que faltan desde hoy en Lima hasta `fecha`, 0 el último día y negativo cuando venció | FR-363 y escenario «El aviso escribe la fecha según su estado» (7, 2, 1, 0 y -1) |
| `recordatorios[]` | Solo los recordatorios de la cuenta, de secciones que todavía esperan al docente y que la cuenta sigue dictando, el último de cada sección | FR-356 y escenario «La ruta 34 trae solo los recordatorios de la cuenta» |
| `recordatorios[].recordatorio_id` | Entero, el que la ruta 35 recibe | FR-357 |
| `recordatorios[].seccion_id` | Entero. El Front une el recordatorio a su documento por esta clave | FR-369 |
| `recordatorios[].enviado_en` | Hora ISO 8601 con el desfase de Lima (sección 3.4). El Front la escribe como fecha, 27/12/2026 | FR-356 y R28-003 |
| `recordatorios[].leido` | Booleano. Dice si la cuenta ya anotó la lectura con la ruta 35 | FR-356, FR-357 y escenario «Leer dos veces conserva la primera hora» |

Reglas y por qué existen.

- Una cuenta sin nada que mostrar recibe 200 con las dos listas vacías y `sin_leer` en 0 (FR-356). La coordinación de la carrera que no dicta y cualquier otra cuenta sin fila docente reciben lo mismo (plan, «Quién puede qué»).
- Una cuenta COORDINADOR con una fila docente fuera de su alcance no es docente de ese curso, así que su respuesta no trae el recordatorio ni la fecha del curso (escenario «Una fila docente fuera del alcance de la coordinación no da avisos»).
- La respuesta no dice quién envió el recordatorio ni trae texto, porque el recordatorio lleva un texto fijo (J-226 y escenario «La ruta 34 trae solo los recordatorios de la cuenta»).
- Una sección recordada en dos días distintos sale una sola vez, con la fecha del último recordatorio. El anterior queda sin leer en la base y no cuenta en `sin_leer` (Edge Cases de la spec).
- El recordatorio sale de la lista cuando la sección deja de esperar al docente, y también cuando la cuenta deja de dictarla (escenarios «El recordatorio se retira cuando la sección ya no lo necesita» y «Quien deja la sección deja de recibir y de anotar su recordatorio»).
- La ruta no trae los pasos pendientes. Los calcula el Front con `cargarLaLlegada`, la misma función de P13, porque el Back no distingue los pasos 2 y 3 (AD-494 y AD-415 de la spec 025).
- El orden de las listas no es parte del contrato. El Front une por `asignatura` y por `seccion_id` (AD-508).
- El Front pide la ruta una vez al iniciar la sesión, al volver a ver la pestaña, al abrir el panel y después de una escritura que cambia los pasos. No hay consulta por reloj y una respuesta de otra sesión se descarta (FR-367, AD-495 y escenarios de `campana_en_la_cabecera`).
- Con un 404, como el de un Back anterior a la spec 028, o con un 500, la campana sale sin número, la cabecera no muestra un mensaje de error y el panel y P13 dibujan solo los pasos (Edge Cases y escenario «Una falla de la ruta 34 no tapa la pantalla ni inventa un cero»).

Errores. Solo el 401 de la sección 4, porque la ruta no recibe consulta ni cuerpo y siempre responde sobre la cuenta de la sesión (SC-179).

### 26.3 `POST /api/avisos/lectura`, anotar la primera lectura (FR-357)

```jsonc
// Cuerpo de la petición de profesor.902@example.invalid, de 1 a 50 `recordatorio_id` enteros sin repetir.
{ "recordatorios": [14, 15] }
// Respuesta 204, sin cuerpo y con Cache-Control: no-store.
```

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | Escenario «Sin sesión no se leen ni se anotan avisos» |
| 422 | La lista está vacía, trae más de 50, repite un `recordatorio_id`, trae algo que no es un entero o el cuerpo tiene otra forma | «La petición no tiene la forma esperada.» | FR-364 y plan, «Rutas y errores» |
| 403 | Alguno no es de la cuenta, no existe o es de una sección que ya no dicta. No se anota ninguno | «El aviso no está a su cargo.» | FR-357 y escenarios «Nadie anota la lectura de otra persona» y «Un pedido con un aviso ajeno no anota ninguno» |

Reglas y por qué existen.

- Anota solo la primera lectura. Una segunda llamada responde 204 y conserva la hora de la primera (escenario «Leer dos veces conserva la primera hora»).
- Responde 204 también si la sección ya se resolvió entre las dos peticiones o si hay un recordatorio más nuevo, para que la pantalla no repita la petición (FR-357 y escenario «Un aviso resuelto entre las dos peticiones se anota igual»).
- Una coordinación del curso o de la carrera que no es destinataria recibe el mismo 403 que el profesor de otra sección (escenario «Nadie anota la lectura de otra persona»).
- El Front la pide una sola vez, cuando el panel o P13 dibuja el recordatorio con la pestaña a la vista, sin exigir que la persona desplace la página, y no vacía la memoria de las otras pantallas (`invalida: false` de `src/servicios/api.ts`, FR-370 y AD-503). Si la ruta falla, el recordatorio queda sin leer y el panel sigue a la vista (escenario «Una lectura que falla deja el recordatorio sin leer»).
- La base guarda cuándo se dibujó el recordatorio a cada persona, y por eso el docente lee «La coordinación del curso ve si abrió este recordatorio.» (J-227 y R28-004).

### 26.4 `GET /api/recordatorios`, lo que la coordinación del curso ve de sus secciones (FR-358)

```jsonc
// Respuesta 200 para coordinacion.curso@example.invalid el 2026-12-27, con datos inventados.
// La 901 ya declaró, la 902 espera su carga y se recordó hoy, y la 903 espera su declaración y tiene dos docentes.
{
  "fecha_limite": { "fecha": "2026-12-30", "estado": "CERCA", "dias": 3 },
  "secciones": [
    { "seccion_id": 11, "numero": "901", "pendiente": false, "docentes": 1, "recordada_hoy": false,
      "ultimo": { "enviado_en": "2026-12-20T09:00:00-05:00", "destinatarios": 1, "leidos": 1 } },
    { "seccion_id": 12, "numero": "902", "pendiente": true, "docentes": 1, "recordada_hoy": true,
      "ultimo": { "enviado_en": "2026-12-27T08:00:00-05:00", "destinatarios": 1, "leidos": 0 } },
    { "seccion_id": 13, "numero": "903", "pendiente": true, "docentes": 2, "recordada_hoy": false,
      "ultimo": { "enviado_en": "2026-12-26T09:00:00-05:00", "destinatarios": 2, "leidos": 1 } }
  ]
}
```

| Clave | Qué trae | Respaldo |
| --- | --- | --- |
| `fecha_limite` | La fecha del registro que vale para el curso, con `fecha`, `estado` y `dias` como en la ruta 34, o `null` si ninguna carrera con el curso tiene fecha. La clave va siempre. La coordinación del curso la lee en P7 y no la cambia (sección 26.6) | FR-358, FR-363 y respuesta de Jefferson del 2026-12-24 |
| `secciones[]` | Una entrada por sección del curso en el periodo vigente | FR-358 |
| `seccion_id` y `numero` | El entero de la sección y su número como texto. El Front ordena por `numero` | FR-358 y FR-371 |
| `pendiente` | Booleano. Es verdadero si la sección está sin carga, con la carga rechazada o con una carga publicada sin declarar. Una sección sin plan o sin profesor no lo es, y un borrador posterior a la declaración tampoco | AD-496, FR-355 y escenarios «Los cambios sin declarar no se revelan a la coordinación» y «Una sección que no espera al profesor no recibe recordatorio» |
| `docentes` | Entero con los docentes activos que recibirían el recordatorio, sin contar a quien lo envía | FR-358 y escenarios «Quien envía no se recuerda a sí mismo» y «Una sección compartida llega a cada docente activo» |
| `recordada_hoy` | Booleano. Es verdadero si la sección tiene un recordatorio del día de Lima de hoy | FR-358 y FR-360 |
| `ultimo` | El último recordatorio de la sección, con `enviado_en`, `destinatarios` y `leidos`. `null` en una sección que nunca se recordó. La clave va siempre | FR-358 y escenario «P7 dice si se leyó el último recordatorio» |
| `ultimo.destinatarios` y `ultimo.leidos` | Enteros del envío, no de las cuentas de hoy. Son los mismos para una coordinación nueva | FR-358 |

Reglas y por qué existen.

- Una sección es enviable cuando `pendiente` es verdadero, `docentes` es mayor que 0 y `recordada_hoy` es falso (AD-496 y FR-371). P7 manda a la ruta 37 solo las enviables, hasta 100 por número de sección, y el botón cuenta las que manda (R28-008 y escenario «Con más de 100 secciones enviables P7 envía las 100 primeras»).
- La descarga no cuenta como pendiente, porque `descargado` de la ruta 17 habla de la cuenta de la sesión y no del docente (spec 028, «Clarifications»).
- La respuesta no trae nombres, correos, `usuario_id` ni datos de estudiantes. La coordinación recibe cuántos docentes leyeron, no quiénes (escenario «La ruta 36 no nombra a los docentes ni trae correos»).
- La coordinación de la carrera no pide esta ruta. Su vista de P7 no trae el recordatorio (escenario «La carrera ve P7 sin los controles del recordatorio»).

Errores, en el orden 401, 403 de rol, 422 de la consulta y 403 del curso.

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | Escenario «El estado de los recordatorios es solo de la coordinación del curso» |
| 403 | La cuenta no es COORDINADOR | «Esta página es de la Coordinación.» | FR-364, plan y el mismo escenario |
| 422 | Falta el periodo o el curso, o no tienen la forma esperada | «El periodo no tiene la forma AAAA-C.» o «La asignatura no tiene la forma de un código de 4 o 6 cifras.», como en la sección 22.1 | FR-364, que remite al orden de las rutas 29 a 31 |
| 403 | El curso no está a cargo de la cuenta, como la coordinación de la carrera o la de otro curso | «El curso no está a su cargo.» | FR-362 y el mismo escenario |

### 26.5 `POST /api/recordatorios`, enviar el recordatorio a una o a varias secciones (FR-359 y FR-360)

```jsonc
// Cuerpo de la petición de coordinacion.curso@example.invalid, con las secciones enviables que dio la ruta 36.
{ "secciones": [12, 13] }
// Respuesta 201. La 903 se envió a sus dos docentes y la 902 ya se había recordado hoy. Las dos listas van por número de sección.
{
  "enviados": [ { "seccion_id": 13, "destinatarios": 2 } ],
  "omitidas": [ { "seccion_id": 12, "motivo": "RECIENTE" } ]
}
```

| Clave | Qué trae | Respaldo |
| --- | --- | --- |
| `secciones[]` del cuerpo | De 1 a 100 `seccion_id` sin repetir | FR-359 y escenario «Una lista de secciones mal formada no envía nada» |
| `enviados[]` | Cada sección que guardó recordatorio, con `seccion_id` y `destinatarios`, el número de filas que ese envío guarda. De ahí salen el singular y el plural de R28-024 | FR-359 y escenarios «El recordatorio de una sección llega a quien la dicta» y «Una sección compartida llega a cada docente activo» |
| `omitidas[]` | Cada sección que no guardó, con `seccion_id` y `motivo`, el primero que se cumple de `SIN_PENDIENTE`, `SIN_DESTINATARIO` y `RECIENTE` | FR-359, AD-496 y escenarios «El envío a todas alcanza solo a las secciones con pasos pendientes» y «Quien envía no se recuerda a sí mismo» |

Errores, en el orden 401, 403 de rol, 422 de la consulta, 403 del curso, 422 del cuerpo, 403 de la sección y 409. El 422 del cuerpo va antes del 403 de la sección porque sin un cuerpo válido no hay sección que comprobar.

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | Escenario «Solo la coordinación del curso envía recordatorios» |
| 403 | La cuenta no es COORDINADOR | «Esta página es de la Coordinación.» | El mismo escenario |
| 422 | Falta el periodo o el curso, o no tienen la forma esperada | Los de la sección 22.1 | FR-364 |
| 403 | El curso no está a cargo de la cuenta, o es la coordinación anterior de un curso que pasó a otra cuenta | «El curso no está a su cargo.» | FR-362 y escenarios «Solo la coordinación del curso envía recordatorios» y «La coordinación anterior pierde el envío en su petición siguiente» |
| 422 | La lista está vacía, repite una sección o trae más de 100 | «La petición no tiene la forma esperada.» | FR-359 y escenario «Una lista de secciones mal formada no envía nada» |
| 403 | Alguna sección no es del curso. No se envía ninguna | «La sección no está a su cargo.» | FR-359 y escenario «Una sección de otro curso rechaza el envío entero» |
| 409 | El periodo no es el vigente | «Solo se envían recordatorios del periodo vigente.» | Escenario «Un periodo que no es el vigente no recibe recordatorios» |
| 409 | Ninguna sección se envía. El texto es el de la sección de menor número, `SIN_PENDIENTE` «La sección no tiene pasos pendientes que recordar.», `SIN_DESTINATARIO` «La sección no tiene otro docente a quien recordar.» o `RECIENTE` «Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.» | Ese texto. El cuerpo trae solo `detail` | FR-359, R28-011, R28-012 y escenarios «Una sección recibe un recordatorio por día como máximo» y «Dos envíos a la vez dejan un solo recordatorio» |
| 500 | Falla a mitad del envío. No queda ningún recordatorio ni destinatario | «Ocurrió un error interno. Intente de nuevo.» | FR-359 y escenario «Una falla a mitad del envío no deja nada guardado» |

Reglas y por qué existen.

- Todo el envío va en una transacción, con sus destinatarios. Una sola sección que no es del curso rechaza el pedido entero, y una que no se puede enviar sale en `omitidas` sin detener las demás (FR-359).
- El límite es un recordatorio por sección y día de Lima, garantizado por un índice único y no solo por la API. De dos envíos a la vez de la misma sección, uno responde 201 y el otro 409 (FR-360, J-219, AD-497 y escenario «Dos envíos a la vez dejan un solo recordatorio»). Al día siguiente se puede recordar otra vez (escenario «Al día siguiente se puede recordar otra vez»).
- Un envío puede omitir una sección que la ruta 36 dio como enviable, porque algo cambió entre la lectura y el envío. P7 lo dice con «Se envió a {e} de {n} secciones.» y vuelve a pedir la ruta 36 (FR-371, R28-024 y escenario «P7 dice qué secciones no recibieron el recordatorio»).
- Quien envía no es destinatario de su propio recordatorio (escenario «Quien envía no se recuerda a sí mismo»). La respuesta no trae el texto del recordatorio, que es fijo (J-226).
- El 409 de una sola sección enviada y los textos de P7 son los mismos R28-011 y R28-012 (spec 028, «Textos»).

### 26.6 `GET` y `PUT /api/fecha-limite`, la fecha límite del registro de una carrera (FR-361 y FR-363)

Jefferson cierra D-132 el 2026-12-24 con «La carrera una sola para todos». La fecha límite es entonces una por carrera y periodo, y la coordinación del curso ya no la fija. La spec lo recoge en FR-361 y FR-362 (`8bd2229`).

```jsonc
// PUT /api/fecha-limite?periodo=2026-2&carrera=AMB, de una cuenta COORDINADOR de la carrera, con datos inventados.
// Cuerpo, para fijarla o cambiarla.
{ "fecha": "2026-12-30" }
// Cuerpo, para quitarla.
{ "fecha": null }
// Respuesta 200, con la única clave fecha_limite, igual que en la ruta 36. Quitarla da "fecha_limite": null.
{ "fecha_limite": { "fecha": "2026-12-30", "estado": "CERCA", "dias": 3 } }
```

| Parte | Qué fija | Respaldo |
| --- | --- | --- |
| Alcance | Una fecha por carrera y periodo, en la tabla `abet.fecha_limite_carrera` de V1_25, con clave `periodo_id` y `carrera_id` y las columnas `fecha`, `fijada_por` y `fijada_en` | Respuesta de Jefferson del 2026-12-24 |
| Quién la fija, la cambia o la quita | Una cuenta COORDINADOR activa con la fila de esa carrera en `acceso.coordinacion_alcance`. El profesor, la coordinación del curso, la coordinación de otra carrera y una cuenta COORDINADOR sin filas reciben 403 | Respuesta de Jefferson del 2026-12-24 |
| Quién la lee | La coordinación de la carrera, con `GET` en la misma dirección, para P7. El `GET` responde 200 con lo mismo que el `PUT`, `{ "fecha_limite": { … } }` o `{ "fecha_limite": null }`. P7 lee las carreras de la cuenta de `alcance.carreras` de `GET /api/sesion`, sin rutas ni claves nuevas, y con la lista vacía no dibuja la tarjeta | FR-361 y plan, «Notas» |
| Rango y día | De hoy a 180 días después, con el día de Lima. El último día permitido se acepta | FR-361 y escenarios «Una fecha que no sirve se rechaza sin guardar nada», «Hoy es el día de Lima y no el del servidor» y «El último día permitido se acepta» |
| Periodo | Solo el vigente. Otro periodo responde 409 | FR-361 y escenario «Un periodo que no es el vigente no admite fecha» |
| Dos cambios a la vez | Las dos responden 200, la base conserva una sola fila y queda el último confirmado | FR-361 y escenario «Dos cambios a la vez dejan el último confirmado» |
| Quitar la fecha | `fecha` en `null`. La fila se conserva sin fecha y no queda historial | FR-361, AD-498 y escenario «La coordinación fija, cambia y quita la fecha de su carrera» |
| Cómo llega a un curso | La fecha de una sección es la de la carrera cuyo plan de estudios vigente en el periodo trae su curso, con la relación de BR-ACCESO-13. Si el curso está en más de una carrera con fecha, vale la menor, la más temprana, aunque ya esté vencida. Si ninguna tiene fecha, `fecha_limite` es `null` | Respuesta de Jefferson del 2026-12-24 |
| Lo que ven las demás rutas | Las rutas 34 y 36 siguen dando `fecha_limite` por curso, ya resuelta. El Back calcula `estado` y `dias`, y el Front no los recalcula | FR-356, FR-358 y FR-363 |
| Qué no hace | La fecha vencida no bloquea ninguna carga ni declaración, y ninguna ruta de carga ni de declaración la lee | FR-363 y escenario «La fecha vencida no bloquea ninguna carga ni declaración» |

Errores.

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | FR-364 y escenario «Solo la coordinación de la carrera fija y lee su fecha» |
| 403 | La cuenta es un profesor | «Esta página es de la Coordinación.» | FR-362 y plan, «Notas» |
| 403 | La cuenta no coordina esa carrera, como la coordinación del curso, la de otra carrera o una cuenta COORDINADOR sin filas, también si la carrera no existe | «La carrera no está a su cargo.» | FR-362 y plan, «Notas» |
| 422 | Falta el periodo o la carrera, o no tienen la forma esperada | «El periodo no tiene la forma AAAA-C.» y, para la carrera ausente o mal formada, el de la ruta 28, «La carrera no tiene la forma de un código de 2 a 10 letras mayúsculas.» | FR-364 y cierre del Gerente ABET del 2026-12-24 |
| 422 | La fecha es anterior a hoy, pasa de hoy más 180 días, no existe o no es una fecha | «Elija una fecha desde hoy hasta dentro de 180 días.» | R28-014 y escenario «Una fecha que no sirve se rechaza sin guardar nada» |
| 409 | El periodo no es el vigente | «Solo se fija la fecha del periodo vigente.» | R28-014 y escenario «Un periodo que no es el vigente no admite fecha» |

### 26.7 Lo que esta sección no cubre

La entrega 2 de la spec 028 (ABET-18), que suma `conversaciones_sin_leer` a la ruta 34, las rutas 39 a 42 y P15, y que está en la sección 27. Mientras un Back no la traiga, la ruta 34 no trae esa clave y `sin_leer` cuenta solo recordatorios. El correo del recordatorio, que queda como entrega 3 sin historias, y el índice corto de `docs/specs/api-contracts.md`, que se actualiza con el código de las rutas.

## 27. Mensajes entre la coordinación del curso y sus docentes (spec 028, entrega 2)

### 27.1 Resumen

La entrega 2 de la spec 028 del Back (ABET-18) abre una conversación de solo texto entre la coordinación de un curso y cada docente de ese curso. Fija cuatro rutas, de la 39 a la 42, y suma el campo `conversaciones_sin_leer` a la ruta 34. La pantalla P15 «Mensajes» y la misma conversación en P3, P4 y P7 las consumen sin rutas ni claves nuevas (FR-386). La entrega 2 se publicó en 0.24.0 por pedido de Jefferson (SC-186).

La forma de los campos que la spec no fija sale de la decisión del Gerente ABET del 2026-12-24 sobre `clave_envio`, `secciones`, `profesor`, `docente`, `ultimo_en`, el orden de la ruta 39 y la respuesta de la ruta 41, que Backend ABET pasa a `plan.md`. Cada fila que depende de esa decisión lleva «Decisión del Gerente ABET, 2026-12-24» en su respaldo.

| # | Método y camino | Quién | Éxito | Respaldo |
| --- | --- | --- | --- | --- |
| 39 | `GET /api/conversaciones?periodo=2026-2` | Toda cuenta, solo las suyas | 200 | FR-374 y US-392, US-394, US-396 y US-397 |
| 40 | `GET /api/conversaciones/mensajes?periodo=2026-2&asignatura=999001&profesor=41` | Las dos partes | 200 | FR-375 y US-392, US-395 |
| 41 | `POST /api/conversaciones/mensajes?periodo=2026-2&asignatura=999001&profesor=41` | Las dos partes | 201 o 200 | FR-376 a FR-378 y US-393 |
| 42 | `POST /api/conversaciones/lectura?periodo=2026-2&asignatura=999001&profesor=41` | Las dos partes | 204 | FR-379 y US-396 |

Lo que comparten las cuatro rutas.

- Exigen sesión y responden 401 «La sesión venció. Ingrese otra vez.» sin ella. Toda respuesta, también el 204 de la ruta 42, lleva `Cache-Control: no-store` (FR-364).
- El orden de los errores es 401, 422 de la dirección, 403 de la conversación, 422 del cuerpo, 409 y 429, el de las rutas 29 a 31 (FR-364). Ninguna ruta tiene 403 de rol, porque el papel de la cuenta en el curso lo decide `parte_de_la_conversacion()` en cada petición (FR-373 y AD-505).
- El periodo, el curso y el docente van en la consulta y no en el cuerpo, y se declaran opcionales en FastAPI para que el 422 lo dé la ruta después del 401. `periodo` es opcional solo en la ruta 39, donde vale el vigente. En las rutas 40 a 42 es obligatorio, y su ausencia da el 422 del periodo, como en la ruta 36 (decisión del Gerente ABET, 2026-12-24). Los textos de un `periodo` o una `asignatura` mal formados son los de la sección 22.1, «El periodo no tiene la forma AAAA-C.» y «La asignatura no tiene la forma de un código de 4 o 6 cifras.».
- `profesor` es el identificador entero de la cuenta del docente, que solo la coordinación manda y solo la ruta 39 entrega (AD-500). Una cuenta que es docente en un curso y coordinación en otro elige el lado por ese campo, y sin él actúa como docente. El número no da ningún permiso por sí solo.
- Un cuerpo de otra forma recibe el 422 genérico de la sección 3.1, «La petición no tiene la forma esperada.», sin repetir la entrada.
- El 403 de las rutas 40 a 42 es uno solo, «La conversación no está a su cargo.». Lo reciben quien no es parte, el Director que no dicta, la coordinación de otro curso, la coordinación de una carrera, un docente retirado que nunca conversó y una conversación que no existe, sin distinguir cuál (FR-375 y escenarios «Una conversación ajena y una que no existe responden lo mismo» y «Un docente retirado que nunca conversó responde como una conversación ajena»).
- El texto de un mensaje sale solo en las respuestas correctas de las rutas 40 y 41, para sus dos partes. Ningún error, línea de registro ni 500 lo lleva (FR-377 y SC-181). `clave_envio` no sale en ninguna respuesta ni línea de registro.
- Las líneas de registro nuevas son `mensaje_enviado`, `mensaje_rechazado` y `conversacion_leida`, con `usuario_id`, el curso y conteos o motivo, sin textos (plan, «Rutas y errores»).
- El navegador no guarda mensajes. Ninguno se escribe en `localStorage` ni en `sessionStorage`, y viven solo en la memoria de la pantalla (FR-381 y escenario «El navegador no guarda los mensajes durante la sesión ni al cerrarla»).

### 27.2 El campo `conversaciones_sin_leer` de la ruta 34 (FR-379)

```jsonc
// Respuesta 200 de la ruta 34 para coordinacion.curso@example.invalid, con datos inventados.
// Hay dos mensajes de profesor.902 y uno de profesor.903 sin leer, y un recordatorio sin leer.
{
  "periodo": "2026-2",
  "sin_leer": 3,
  "conversaciones_sin_leer": 2,
  "fechas_limite": [],
  "recordatorios": [
    { "recordatorio_id": 14, "seccion_id": 12, "enviado_en": "2026-12-27T08:00:00-05:00", "leido": false }
  ]
}
```

| Clave | Qué trae | Respaldo |
| --- | --- | --- |
| `conversaciones_sin_leer` | Entero desde 0. Cuenta las conversaciones con al menos un mensaje sin leer, y no los mensajes. Un mensaje del propio lado nunca cuenta, y para la coordinación tampoco los anteriores a su asignación (`coordinacion_alcance.asignado_en`). No dice con quién es cada una | FR-379 y escenarios «La campana suma conversaciones y no mensajes» y «El mensaje propio no cuenta como sin leer» |
| `sin_leer` | Pasa a ser `conversaciones_sin_leer` más los recordatorios con `leido` en `false`. La campana dibuja este número | FR-379 y escenario «La campana suma conversaciones y no mensajes» |

Reglas y por qué existen.

- La clave es aditiva. Un Back anterior a la entrega 2 no la trae, y el Front la lee como 0, de modo que `sin_leer` sigue contando solo recordatorios y no sale ninguna petición a la ruta 39 (escenario «Sin conversaciones sin leer no se pide la lista ni sale la tarjeta»).
- La respuesta no trae nombres, identificadores de cuenta ni textos, ni siquiera para decir con quién es la conversación (escenarios «Ninguna ruta del chat dice al docente quién es la coordinación» y «La campana suma conversaciones y no mensajes»). La contraparte sale de la ruta 39 (AD-509).
- Con `conversaciones_sin_leer` en 0 el Front no pide la ruta 39. Con la clave mayor que 0, el panel al abrirse y P13 al dibujarse la piden y no guardan su respuesta en la memoria del Front, porque una lista guardada mostraría mensajes ya leídos (FR-387 y AD-509).
- Un conteo viejo se corrige con una sola petición. Si la ruta 39 responde sin mensajes sin leer, el Front quita la línea o la tarjeta y pide la ruta 34 una sola vez más (escenario «Un conteo viejo se corrige con una sola petición»).
- Al abrir una conversación y responder 204 la ruta 42, el Front pide la ruta 34 y la campana baja sin esperar otra carga (escenario «Leer la conversación baja la campana sin esperar otra carga»).

### 27.3 `GET /api/conversaciones`, las conversaciones de la cuenta (FR-374)

```jsonc
// Respuesta 200 para coordinacion.curso@example.invalid, con datos inventados.
// profesor 41 dicta las secciones 901 y 903 y tiene nombre. profesor 42 dicta la 902 y no tiene nombre.
// profesor 43 dejó el curso, y la coordinación conserva su conversación sin secciones.
{
  "conversaciones": [
    { "asignatura": "999001", "lado": "COORDINACION", "secciones": ["901", "903"], "sin_leer": 2,
      "ultimo_en": "2026-12-27T09:40:00-05:00", "puede_escribir": true, "profesor": 41, "docente": "Docente Inventado Uno" },
    { "asignatura": "999001", "lado": "COORDINACION", "secciones": ["902"], "sin_leer": 0,
      "ultimo_en": null, "puede_escribir": true, "profesor": 42, "docente": null },
    { "asignatura": "999001", "lado": "COORDINACION", "secciones": [], "sin_leer": 0,
      "ultimo_en": "2026-12-20T16:05:00-05:00", "puede_escribir": false, "profesor": 43, "docente": null }
  ]
}
// Respuesta 200 para profesor.902@example.invalid. No trae `profesor` ni `docente`.
{
  "conversaciones": [
    { "asignatura": "999001", "lado": "PROFESOR", "secciones": ["902"], "sin_leer": 1,
      "ultimo_en": "2026-12-27T09:40:00-05:00", "puede_escribir": true }
  ]
}
```

| Clave | Qué trae | Respaldo |
| --- | --- | --- |
| `conversaciones[]` | Las parejas posibles de la cuenta en el periodo, con mensajes o sin ellos. A la coordinación, además, las conversaciones que existen con docentes que dejaron el curso. Una cuenta sin parejas recibe `[]` | FR-374 y escenarios «La lista de la coordinación trae a cada docente de su curso una vez» y «Una cuenta que dicta o coordina sin ninguna pareja posible ve «Mensajes» en el menú y la lista vacía con su texto» |
| `asignatura` | El código del curso, como texto | FR-374 |
| `lado` | `PROFESOR` o `COORDINACION`, el lado que la cuenta ocupa en esa conversación | FR-374 y plan, «Quién puede qué» |
| `secciones` | Lista de `numero` como texto, en orden ascendente, por ejemplo `["901", "903"]`. Una sección donde dicta ese docente sale una sola vez. Vacía si el docente ya no dicta el curso. Decisión del Gerente ABET, 2026-12-24 | FR-374 y escenario «La lista de la coordinación trae a cada docente de su curso una vez» |
| `sin_leer` | Entero desde 0. Los mensajes de la otra parte posteriores a su lectura, sin contar los del propio lado ni, para la coordinación, los anteriores a su asignación. Decisión del Gerente ABET, 2026-12-24 | FR-379 |
| `ultimo_en` | Hora ISO 8601 con el desfase de Lima, como `enviado_en`, o `null` si la pareja no tiene mensajes. Decisión del Gerente ABET, 2026-12-24 | FR-374 |
| `puede_escribir` | Booleano. Es `false` cuando el periodo no es el vigente, el curso no tiene coordinación activa o el docente ya no dicta el curso | FR-374, FR-378 y escenarios de `cambio_de_personas` |
| `profesor` | Entero con el identificador de la cuenta del docente. Solo con `lado` en `COORDINACION`, y solo en esta ruta. Decisión del Gerente ABET, 2026-12-24 | FR-374 y AD-500 |
| `docente` | El nombre del docente como texto, o `null` si no existe. Solo con `lado` en `COORDINACION`. Nunca trae correos. Decisión del Gerente ABET, 2026-12-24 | FR-374, J-224 y escenario «La lista nombra al docente solo ante la coordinación y nunca con su correo» |

Orden de la lista. Por `asignatura`, después por la menor de las secciones de la conversación, con las conversaciones sin secciones al final del curso, y por último por `profesor`. El orden no cambia cuando llega un mensaje, y de él depende «Docente {k} de la sección {numero}» (R28-016). Decisión del Gerente ABET, 2026-12-24.

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | SC-179 |
| 422 | `periodo` con otra forma que AAAA-C | «El periodo no tiene la forma AAAA-C.» | FR-364 y plan, «Rutas y errores» |

Reglas y por qué existen.

- La ruta responde siempre sobre la cuenta de la sesión y no tiene 403. La coordinación de la carrera, el Director que no dicta y cualquier cuenta sin pareja reciben `conversaciones` vacía (plan, «Quién puede qué», y escenario «El Director que dicta una sección lee solo su propia conversación»).
- El Director o la coordinación que dicta una sección entra por el lado `PROFESOR` de su propia conversación, y la coordinación que dicta en su curso no recibe una conversación consigo misma (escenarios «La coordinación que dicta en su curso no conversa consigo misma» y «El docente que pasa a coordinar el curso no conserva una conversación consigo mismo»).
- El docente conserva su conversación existente aunque el curso quede sin coordinación, con `puede_escribir` en `false` (FR-374 y escenario «El docente conserva su conversación en la lista cuando el curso queda sin coordinación»).
- En un curso con dos coordinaciones activas en el que una también dicta una sección, esa cuenta es coordinación y no sale como pareja de la otra. Si conversó antes como docente, la otra ve ese hilo como el de quien dejó el curso, con `secciones` vacía y `puede_escribir` en `false` (decisión del Gerente ABET, 2026-12-24).
- El docente de un curso sin coordinación activa y sin mensajes no recibe ese curso en la lista. La ruta 40 le responde 200 con `mensajes` vacía y `puede_escribir` en `false`, y la 41 le responde 409 «El curso no tiene coordinación en este periodo.» (decisión del Gerente ABET, 2026-12-24).
- Una cuenta COORDINADOR con una fila docente fuera de su alcance no recibe ese curso (escenario «Una fila docente fuera del alcance de la coordinación no abre conversaciones»).
- Ni esta ruta ni ninguna del chat trae al docente el nombre, el correo o el identificador de la coordinación. El Front le escribe siempre «Coordinación del curso {codigo}» y no lee otro dato de la respuesta (FR-387 y escenario «El docente no ve el nombre de la coordinación en ningún lugar»).
- Una conversación de un periodo anterior se lee con `periodo` y las filas de ese periodo. P15 muestra solo el vigente en esta entrega (Edge Cases de la spec).
- El Front pide la ruta al abrir P15, al abrir P3, P4 o P7 para decidir si ofrece el botón «Escribir», y con mensajes sin leer en el panel y en P13. No la pide por reloj (FR-386, FR-387 y plan, «Costo de la consulta periódica»).

### 27.4 `GET /api/conversaciones/mensajes`, leer una conversación (FR-375)

```jsonc
// Respuesta 200 de la coordinación de 999001 con profesor=41, sin `desde` ni `antes`. Trae los últimos, en orden.
{
  "mensajes": [
    { "mensaje_id": 201, "lado": "COORDINACION", "texto": "¿Puede revisar la sección 901?", "enviado_en": "2026-12-27T09:30:00-05:00" },
    { "mensaje_id": 202, "lado": "PROFESOR", "texto": "Sí, la reviso hoy.", "enviado_en": "2026-12-27T09:40:00-05:00" }
  ],
  "hay_mas": false,
  "puede_escribir": true
}
// Una pareja posible sin mensajes. La lectura no crea la conversación.
{ "mensajes": [], "hay_mas": false, "puede_escribir": true }
```

| Consulta | Qué hace | Respaldo |
| --- | --- | --- |
| `periodo`, `asignatura` | El periodo y el curso de la conversación, como en la ruta 36 | FR-364 |
| `profesor` | Entero con el identificador de la ruta 39. Solo lo manda la coordinación. El docente no lo manda | FR-375 y AD-500 |
| Sin `desde` ni `antes` | Los últimos 50 mensajes, en orden ascendente | FR-375 y escenario «Los mensajes llegan de 50 en 50» |
| `desde` | Hasta 50 mensajes posteriores a ese `mensaje_id`, en orden ascendente. Es la consulta periódica y trae solo lo nuevo | FR-375, FR-382 y escenario «La consulta trae solo lo nuevo» |
| `antes` | Hasta 50 mensajes anteriores a ese `mensaje_id`, en orden ascendente. Es «Ver mensajes anteriores» | FR-375 y escenario ««Ver mensajes anteriores» suma los que faltan sin perder el lugar» |
| `desde` y `antes` a la vez | 422 | FR-375 y plan, «Rutas y errores» |

| Clave | Qué trae | Respaldo |
| --- | --- | --- |
| `mensajes[]` | Hasta 50 mensajes, en orden ascendente por `mensaje_id`, que es el de llegada. Una consulta con `desde` o `antes` filtra dentro de la conversación pedida, así que un identificador de otra no muestra nada ajeno | FR-375 y plan, «Rutas y errores» |
| `mensajes[].mensaje_id` | Entero. El Front lo manda como `desde`, `antes` y `hasta` | FR-375, FR-379 |
| `mensajes[].lado` | `PROFESOR` o `COORDINACION`, el lado del autor. No dice quién escribió dentro del lado ni si la otra parte lo leyó | FR-375 y escenario «La otra parte no ve si su mensaje se leyó» |
| `mensajes[].texto` | El texto ya normalizado (NFC y saltos de línea `\n`). El Front lo dibuja como texto, sin HTML ni enlaces | FR-377, FR-381 y escenario «El texto se muestra como texto» |
| `mensajes[].enviado_en` | Hora ISO 8601 con el desfase de Lima (sección 3.4) | FR-375 |
| `hay_mas` | Booleano. Con `desde`, dice que hay posteriores más allá de los 50. Con `antes` o sin ellos, que hay anteriores. Con `hay_mas` y `desde`, el Front pide el resto enseguida | FR-375 y plan, «Notas» |
| `puede_escribir` | Booleano, el mismo de la ruta 39 | FR-378 |

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | SC-179 |
| 422 | `periodo` o `asignatura` mal formados o ausentes | Los de la sección 27.1 | FR-364 |
| 422 | `profesor`, `desde` o `antes` que no son enteros positivos, o `desde` y `antes` a la vez | «La petición no tiene la forma esperada.» | Plan, «Rutas y errores», y decisión del Gerente ABET, 2026-12-24 |
| 403 | La cuenta no es parte de la conversación, o la conversación no existe | «La conversación no está a su cargo.» | FR-375 y escenarios de `leer_la_conversacion` |

Reglas y por qué existen.

- Leer nunca crea la conversación. Una pareja posible sin mensajes recibe 200 con `mensajes` vacía, y la base no gana ninguna fila (escenario «Una pareja sin mensajes abre una conversación vacía»).
- Un docente retirado que nunca conversó recibe de la coordinación el mismo 403 que una conversación ajena. Si conversó, la coordinación sigue leyendo el hilo (FR-375 y escenario «El docente que deja el curso pierde el acceso y la coordinación conserva el hilo»).
- La coordinación nueva del curso lee el hilo que se escribió a la anterior, que empieza para ella como leído. La coordinación anterior recibe 403 en su petición siguiente, también con la sesión que ya tenía abierta (J-223, AD-507 y escenarios de `cambio_de_personas`). El docente nuevo de la sección empieza con su conversación vacía.
- Con dos mensajes a la vez ningún mensaje guardado queda sin aparecer en las consultas siguientes, porque el orden de los identificadores es el de confirmación (AD-501 y escenario «Dos mensajes a la vez no dejan un hueco»).
- La respuesta no dice al docente quién es la coordinación (escenario «Ninguna ruta del chat dice al docente quién es la coordinación»).

### 27.5 `POST /api/conversaciones/mensajes`, enviar un mensaje (FR-376 a FR-378)

```jsonc
// Cuerpo de la petición de profesor.902@example.invalid, con datos inventados.
// `clave_envio` es un UUID en su forma canónica de 36 caracteres, generado por el Front con crypto.randomUUID().
{ "texto": "Sí, la reviso hoy.", "clave_envio": "3f2b8c1e-5d4a-4e9b-9a77-0c1d2e3f4a5b" }
// Respuesta 201 al primer envío y 200 a un reintento idéntico. Los dos traen el mismo objeto,
// con las claves de un elemento de `mensajes[]` de la ruta 40, y `texto` ya normalizado.
{ "mensaje_id": 202, "lado": "PROFESOR", "texto": "Sí, la reviso hoy.", "enviado_en": "2026-12-27T09:40:00-05:00" }
```

| Clave del cuerpo | Qué lleva | Respaldo |
| --- | --- | --- |
| `texto` | Cadena de 1 a 1000 caracteres después de normalizar (NFC, saltos de línea `\n`, largo en puntos de código). Acepta el salto de línea y la tabulación y rechaza otro carácter de control y medio carácter Unicode suelto | FR-376, J-221 y plan, «Qué texto se acepta» |
| `clave_envio` | UUID en su forma canónica de 36 caracteres y en minúsculas, como lo da `crypto.randomUUID()`, uno por mensaje, que el Front genera y repite solo al reintentar ese mismo mensaje. En la base es de tipo `uuid`. Una cadena libre dejaría entrar un código de estudiante por un campo que ni el filtro ni Q30 miran. Si falta, está mal formada o lleva mayúsculas, 422 genérico. Decisión del Gerente ABET, 2026-12-24 | FR-376, AD-501 y escenario «Un reintento no duplica el mensaje» |

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | SC-179 |
| 422 | `periodo` o `asignatura` mal formados o ausentes, o `profesor` que no es un entero positivo | Los de la sección 27.1 y, para `profesor`, «La petición no tiene la forma esperada.» | FR-364 |
| 403 | La cuenta no es parte de la conversación, o la conversación no existe, o es un docente retirado que nunca conversó | «La conversación no está a su cargo.» | FR-373, FR-375 y escenario «Nadie escribe en una conversación ajena» |
| 422 | El cuerpo no es JSON, le falta `texto` o `clave_envio`, o `clave_envio` no es un UUID en minúsculas | «La petición no tiene la forma esperada.» | Decisión del Gerente ABET, 2026-12-24, y plan, «Rutas y errores» |
| 422 | `texto` vacío, sin ningún carácter visible (solo blancos, los 29 de `str.isspace()`, o caracteres invisibles como U+200B, U+FEFF, U+2060, U+3164 o U+2800, desde el Back `e300a8b`) o de más de 1000 caracteres | «Escriba un mensaje de 1 a 1000 caracteres.» | R28-019 y escenario «El largo del mensaje tiene límites» |
| 422 | `texto` con 8 cifras ASCII seguidas, también pegadas a letras, o con forma de correo. No repite el valor | «El mensaje no puede llevar códigos ni correos. Escríbalo sin datos de estudiantes.» | FR-377, R28-019 y escenario «Un código o un correo rechaza el mensaje sin repetir el valor» |
| 422 | `texto` con un carácter de control distinto del salto de línea y la tabulación, o con medio carácter Unicode suelto, como `\ud800` | «El texto trae caracteres que no se pueden guardar.», el de la ruta 15 | R28-019 y decisión del Gerente ABET, 2026-12-24 |
| 409 | Con `clave_envio` ya usada por la cuenta con otro destino u otro texto normalizado. No devuelve ningún mensaje | «Ese envío ya se usó con otro mensaje. Escriba el mensaje otra vez.» | FR-376, R28-020 y escenario «Una clave ya usada con otro envío se rechaza sin devolver el mensaje» |
| 409 | El periodo no es el vigente | «La conversación es de un periodo anterior y solo se puede leer.» | FR-378, R28-020 |
| 409 | El docente ya no dicta el curso en el periodo | «El docente ya no dicta este curso en el periodo.» | FR-378, R28-020 |
| 409 | El curso no tiene coordinación activa en el periodo | «El curso no tiene coordinación en este periodo.» | FR-378, R28-020 |
| 429 | Desde el mensaje 11 de la cuenta en un minuto, contado entre todas sus conversaciones | «Envió muchos mensajes seguidos. Espere un minuto.» | FR-378, J-225, R28-021 y escenario «Demasiados mensajes seguidos esperan» |
| 500 | Falla del servidor. El detalle no lleva el texto | «Ocurrió un error interno. Intente de nuevo.» | FR-377 y SC-181 |

Reglas y por qué existen.

- El orden es 401, 422 de la dirección, 403 de la conversación, 422 del cuerpo, 409 y 429 (plan, «Cómo se escribe sin choques»). Entre los 409 sale el primero que se cumpla de esta lista, `clave_envio` ya usada, periodo que no es el vigente, docente que ya no dicta el curso y curso sin coordinación (decisión del Gerente ABET, 2026-12-24).
- El mismo autor con la misma `clave_envio`, el mismo destino y el mismo texto normalizado recibe 200 con el mensaje ya guardado, también con el cupo del minuto agotado, y no gasta cupo ni duplica (FR-376 y escenario «Un reintento no duplica el mensaje»).
- El primer mensaje abre la conversación. Dos primeros mensajes a la vez abren una sola (escenarios «El primer mensaje abre la conversación» y «Dos primeros mensajes a la vez abren una sola conversación»).
- La API y la base juzgan igual cada texto. Un CHECK con el mismo patrón rechaza en la base un texto con código o correo aunque la API se salte la validación (FR-377 y escenarios «La API y la base juzgan igual cada texto» y «La base rechaza un código aunque la API se salte la validación»).
- El filtro reconoce solo 8 cifras seguidas y formas de correo. Un nombre, una nota o un código partido con espacios se guardan, y por eso el campo lleva siempre el aviso fijo R28-017. Jefferson acepta ese riesgo (D-131, 2026-12-24 y escenario «Lo que el filtro no reconoce se guarda»).
- Un mensaje enviado no se edita ni se borra. El rol de la aplicación recibe 42501 al intentarlo y la API no tiene una ruta para hacerlo (AD-506 y escenario «Un mensaje enviado no se edita ni se borra»).
- Una falla o un rechazo deja el texto en el campo y el mensaje no aparece como enviado. El Front conserva la misma `clave_envio` solo si reintenta ese mismo texto sin cambios, y genera otra si la persona lo edita (escenario «Un mensaje rechazado conserva el texto en el campo»).
- Después de enviar, el Front pone al día la conversación con una consulta a la ruta 40 (FR-382, decisión 028 sin reloj).

### 27.6 `POST /api/conversaciones/lectura`, marcar la conversación como leída (FR-379)

```jsonc
// Cuerpo de la petición de la coordinación, con el identificador del último mensaje que vio.
{ "hasta": 202 }
// Respuesta 204, sin cuerpo y con Cache-Control: no-store.
```

| Código | Cuándo | `detail` | Respaldo |
| --- | --- | --- | --- |
| 401 | Sin sesión o con la sesión vencida | El de la sección 4 | SC-179 |
| 422 | `periodo` o `asignatura` mal formados o ausentes, o `profesor` que no es un entero positivo | Los de la sección 27.1 | FR-364 |
| 403 | La cuenta no es parte de la conversación | «La conversación no está a su cargo.» | FR-373 y escenario «Nadie marca leída una conversación ajena» |
| 422 | `hasta` no es un entero, falta, es de otra conversación o no existe. El mismo 422 para los dos últimos casos | «La petición no tiene la forma esperada.» | Plan, «Notas» y escenario «Un mensaje de otra conversación no sirve para marcar la lectura» |

Reglas y por qué existen.

- Anota hasta qué mensaje de esa conversación leyó la cuenta, sin retroceder, y los anteriores cuentan como leídos. Una lectura hasta un mensaje anterior responde 204 y no aumenta los sin leer, y dos lecturas a la vez conservan la más avanzada (FR-379 y escenarios «Abrir la conversación la marca leída hasta el último mensaje visto» y «Dos lecturas a la vez conservan la más avanzada»).
- Los mensajes del propio lado nunca cuentan como sin leer. La otra parte no ve si su mensaje se leyó, y ninguna respuesta de las rutas 39 y 40 lo dice (escenario «La otra parte no ve si su mensaje se leyó»).
- La coordinación nueva empieza con el historial como leído (J-223 y escenario «La coordinación nueva empieza con el historial leído»).
- Marcar leído no sube la época de la memoria del Front, así que se pide con `invalida: false` de `src/servicios/api.ts`. Vaciarla en cada apertura deshace la precarga de la spec 019 (AD-503).
- Con la respuesta 204 el Front pide la ruta 34 para bajar la campana (sección 27.2).

### 27.7 Cómo las usa el Front

| Regla | Dónde se dice | Respaldo |
| --- | --- | --- |
| Con la conversación abierta consulta la ruta 40 con `desde` al abrirla, al volver a la pestaña, después de enviar y al pulsar «Actualizar», una a la vez: la consulta nueva cancela la que seguía en curso. Ninguna consulta sale por reloj. Dice la hora de la última revisión con «Pulse «Actualizar» para ver si hay mensajes nuevos.» | P15, P3, P4 y P7 | FR-382, J-222, decisión 028 sin reloj y `consulta_periodica.feature` |
| «Actualizar» está siempre a la vista en la conversación cargada, como botón secundario. «Enviar mensaje» sigue siendo el principal | La conversación | Decisión 028 sin reloj y R28-022 |
| Ante una falla de la ruta 40 conserva lo ya leído, dice la falla y no reintenta sola | La conversación | Escenario «Una falla conserva lo leído y no se reintenta sola» |
| No consulta en otra pantalla, con la conversación cerrada ni tras un 401. Al desmontarla cancela su consulta pendiente | La conversación | Decisión 028 sin reloj |
| Una pestaña tiene como máximo una conversación abierta. Abrir otra, ocultar su fila o ir a otra pantalla cierra la anterior y cancela su consulta pendiente de la ruta 40 antes de pedir la nueva | P7, P3 y P4 | FR-386 y escenario «Solo una conversación está abierta a la vez» |
| Descarta la respuesta de otra conversación o de otra sesión | La conversación | FR-381 y escenario «Una respuesta tardía de otra conversación se descarta» |
| Un 403 de la ruta 40 o de la 41 quita los mensajes y el texto a medio escribir, detiene la consulta y dice «La conversación no está a su cargo.» | La conversación | FR-381 y escenario «Perder el acceso limpia la conversación» |
| El botón «Escribir» de P3, P4 y P7 sale solo si la ruta 39 trae esa pareja en el periodo vigente. Si la ruta falla, no sale y la pantalla sigue igual. Antes de pulsarlo no sale ninguna petición a la ruta 40 | P3, P4 y P7 | FR-386 y escenarios de `pantalla_mensajes.feature` |
| El menú trae «Mensajes» solo si la cuenta dicta o coordina un curso en el periodo vigente, y no si la ruta 34 respondió 200 sin `conversaciones_sin_leer` o 404, porque ese Back no tiene chat. Ante otra falla de la ruta 34 la entrada se queda. Los botones «Escribir» siguen la misma condición | Menú, P3, P4 y P7 | FR-383 y decisión del Gerente ABET, 2026-12-24 |

Tolerancia a un Back sin estas rutas (Edge Cases de la spec, «Un Back anterior a la 028 responde 404 a la ruta 34», y AD-504).

- Una ruta 34 sin `conversaciones_sin_leer` se lee con ese campo en 0. La campana sigue con `sin_leer` y el Front no pide la ruta 39. Como ese Back no tiene chat, el menú no trae «Mensajes» y las pantallas no ofrecen «Escribir». Lo mismo con un 404 de la ruta 34. Con un 500 u otra falla de la ruta 34 la entrada se queda, porque no se sabe si el Back tiene chat.
- Una ruta 39 con 404 o con otra falla deja las pantallas completas y sin el botón «Escribir». En el panel y en P13 queda R28-023 con su «Abrir Mensajes», sin mensaje de error (FR-387 y escenario «Si la lista de conversaciones falla se dice solo cuántas son»).
- Las rutas 40 a 42 con 404, que un Back con la ruta 34 completa no da, se tratan como una falla de la conversación. Se dice la falla, se conserva el texto escrito y no se reintenta por reloj.
- P15 con la ruta 39 en 404 o en falla no inventa conversaciones ni un cero. Dice la falla de su lista y permite pedirla otra vez (propuesta, sin texto fijado por la spec).
- Ningún dato de estas rutas se guarda en `localStorage` ni en `sessionStorage`, ni antes ni después de cerrar la sesión (FR-381).

### 27.8 Lo que esta sección no cubre

Los textos de pantalla de P15 y de la conversación, que están en `design-system/abet-ulima/pages/mensajes.md` con sus ID R28-015 a R28-023 y R28-028 a R28-044. El correo, el borrado por antigüedad y la lectura de conversaciones por el Director, que son del alcance excluido de la spec. El índice corto de `docs/specs/api-contracts.md`, que se actualiza con el código de las rutas.

### 27.9 Hilo con la carrera (spec 028, entrega 4, ABET-23)

La enmienda del Back `9fe67fa` (PR 241) amplía las rutas 34 y 39 a 42. Las secciones 27.1 a 27.8 siguen vigentes para las conversaciones con docentes.

| Ruta | Cambio | Respaldo |
| --- | --- | --- |
| 34 | `sin_leer_con_la_carrera` es un entero desde 0 que cuenta hilos con algún mensaje sin leer. `sin_leer` conserva el conteo de recordatorios y conversaciones con docentes. La campana suma ambos campos, y el panel y P13 consultan la ruta 39 si `conversaciones_sin_leer` o `sin_leer_con_la_carrera` es positivo | FR-396, FR-401 |
| 39 | `con_la_carrera` es una lista ordenada por asignatura y carrera, aparte de `conversaciones`. Incluye los hilos disponibles aunque tengan `ultimo_en: null`. Si deja de haber otra cuenta activa, incluye solo los hilos que tienen mensajes, con `puede_escribir: false` | FR-392 a FR-394, FR-399 |
| 40 a 42 | El hilo se dirige por `periodo`, `asignatura` y `carrera` en la consulta. El campo `carrera` reemplaza a `profesor`. Los cuerpos conservan su forma y el lado de los mensajes del hilo es `COORDINACION` o `CARRERA` | FR-392 a FR-396 |

Ejemplo de la ruta 34 para una coordinación con un hilo y una conversación con un docente sin leer.

```json
{
  "periodo": "2026-2",
  "sin_leer": 1,
  "conversaciones_sin_leer": 1,
  "sin_leer_con_la_carrera": 1,
  "fechas_limite": [],
  "recordatorios": []
}
```

Ejemplo de la ruta 39 para la coordinación de un curso con un hilo que aún no tiene mensajes.

```json
{
  "conversaciones": [],
  "con_la_carrera": [
    {
      "asignatura": "999001",
      "carrera": "AMB",
      "carrera_nombre": "Ingeniería Inventada",
      "lado": "COORDINACION",
      "sin_leer": 0,
      "ultimo_en": null,
      "puede_escribir": true
    }
  ]
}
```

- En las rutas 40 a 42, enviar `carrera` y `profesor` juntos da 422 «La petición no tiene la forma esperada.». Una carrera mal formada da 422 «La carrera no tiene la forma de un código de 2 a 10 letras mayúsculas.». El 403 sigue siendo «La conversación no está a su cargo.», también para una carrera que no existe, un curso fuera de su plan vigente o un hilo sin mensajes al que le falta la otra parte.
- La ruta 40 devuelve `{"mensajes":[],"hay_mas":false,"puede_escribir":true}` para un hilo disponible sin mensajes. La 41 devuelve el mensaje guardado con 201, o el mismo objeto con 200 al reintentar el mismo envío. El cupo y la clave de envío se comparten con las conversaciones con docentes.
- La ruta 41 evalúa los 409 en orden de clave ya usada, periodo anterior y falta de la otra parte. En el último caso, para el lado del curso dice «La carrera no tiene otra coordinación activa.» y para el de la carrera «El curso no tiene coordinación en este periodo.». El 429 y el 500 conservan los detalles de 27.5.
- La ruta 42 devuelve 204 sin cuerpo. Un `hasta` inexistente o de otro hilo o conversación da 422 genérico. Cada cuenta guarda su propia lectura y los mensajes de su lado no cuentan como sin leer.
- Las claves nuevas siempre salen en el Back de la entrega 4. Para un PROFESOR valen 0 y `[]`. Si el Back anterior las omite, el Front conserva el conteo, el menú y las ayudas de la entrega anterior. Para una cuenta que solo coordina carrera, un 200 de la ruta 34 con la nueva clave habilita «Mensajes», incluso con cero. Un 200 sin la clave o un 404 la ocultan. Otras fallas siguen FR-383.
- Un 401 de la ruta 34 o de las rutas 39 a 42 lleva al ingreso con un solo aviso. Al quedar sin sesión termina la consulta de avisos y se cierra el hilo.
- El hilo se abre solo en P15. La elección del panel y P13 llega por memoria y los textos de los mensajes viven únicamente en la pantalla que los lee.
