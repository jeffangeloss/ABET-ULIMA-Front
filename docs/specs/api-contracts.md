# Contratos de la API (índice)

> **Regla de oro.** `src/servicios/api.ts` del Front llama solo a estas rutas. Cualquier cambio de una ruta se refleja aquí y en [`docs/03-api/contrato.md`](../03-api/contrato.md) antes de implementarse, en una solicitud de integración (pull request, PR) del Front que cita el PR de la spec viva del Back que la cambia.

> **Estado 2026-12-10.** La sección 13.2 de `docs/03-api/contrato.md` suma a cada indicador de la ruta 13 la clave aditiva `descripcion_pi` (spec 021 del Back, BR-MEJORA-26 y PR #121 del Back). No nace ninguna ruta, y un Front anterior ignora la clave. Las tres claves aditivas de la meta de la spec 015 (`alumnos_para_la_meta`, `faltan_para_la_meta` y `pasa_la_meta_por`, del 2026-12-06) tampoco se habían anotado en este índice, y quedan anotadas con esta nota.

> **Estado 2026-12-09.** La sección 21 de `docs/03-api/contrato.md` fija las rutas 26 y 27 de la spec 018 del Back, la consulta y la activación de una cuenta por enlace personal, antes de su código. Son rutas públicas, sin sesión, y la lista cerrada de rutas públicas de BR-ACCESO-10 pasa de cuatro a seis. Es una propuesta pendiente de la aprobación de Jefferson, y el sistema sigue sin enviar correos.

> **Estado 2026-12-08.** La sección 20 de `docs/03-api/contrato.md` fija los cambios aditivos de las rutas 14, 15 y 16 de la spec 017 del Back (T013), la clasificación de la causa y de la acción de cada indicador en cuatro categorías, antes de su código. No nace ninguna ruta. Es una propuesta pendiente de la aprobación de Jefferson (T003), y la variable `EXIGIR_CLASIFICACION` del Back, en 0 por defecto, mantiene compatible a un Front anterior.

> **Estado 2026-12-07.** La sección 19 de `docs/03-api/contrato.md` fija la ruta 22 de la spec 016 del Back (T014), el R-18 propuesto de un curso para la coordinación, y el campo aditivo `puede_subir` de la ruta 4, antes de su código. Es una propuesta pendiente de la aprobación de Jefferson (T003) y la plantilla oficial del R-18 sigue en D-72.

> **Estado 2026-12-02.** La sección 18 de `docs/03-api/contrato.md` fija la ruta 19 de la spec 012 del Back (T011), el .zip con los R-17 listos de un curso para la coordinación, y el campo aditivo `r17` de la ruta 17, antes de su código. La ruta 19 deja de estar reservada (J-55), y ADR-012 registra que el .zip se arma en el Back.

> **Estado 2026-11-24.** La sección 16 de `docs/03-api/contrato.md` fija las rutas 20 y 21 de la spec 009 del Back (T011), antes de su código, y sustituye la sección 15.6.

> **Estado 2026-11-24.** Las rutas 13 a 16 de la spec 005 del Back pasan a definitivas con T011, y la tabla de la sección 2 de `docs/03-api/contrato.md` y su comprobación de la sección 10 las suman. **Estado 2026-11-23.** La sección 15 de `docs/03-api/contrato.md` fija la forma definitiva de las rutas 17 y 18, del campo `alcance` de la ruta 2 y del parámetro `periodo` de la ruta 8 de la spec 008 del Back (T011), antes de su código. **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** Las rutas 13 a 16 de la spec 005 pasan a trabajar por indicador de desempeño (performance indicator, PI). La ruta 13 suma el hallazgo y el tipo de registro de cada PI, y las rutas 14 a 16 llevan el arreglo `indicadores`, con la causa y la acción de cada PI rotuladas como oportunidad de mejora o buena práctica según el semáforo (sección 13 de `docs/03-api/contrato.md`). La spec 006 de la programación docente no agrega rutas. **Estado 2026-11-18.** La sección 12 de `docs/03-api/contrato.md` fija la forma definitiva de la ruta 12 de la spec 004 del Back (T011), antes de su código. **Estado 2026-11-17.** Las siete rutas del corte 1 existen en el Back desde el 2026-10-30. La sección 7 de `docs/03-api/contrato.md` fija la forma definitiva del reemplazo, la lista de cargas y la confirmación de la sección del corte 2 (T080), antes de su código, y el código de acceso por correo espera a T018. **Estado 2026-10-28.** Contrato escrito antes del código, con las reglas `BR-` numeradas en las specs vivas del Back (fase 1, tareas T011 a T015).

Este archivo es el índice corto del contrato de la API, que sigue el estilo de transferencia de estado representacional (representational state transfer, REST). Los cuerpos, las respuestas, las reglas y los errores de cada ruta están en [`docs/03-api/contrato.md`](../03-api/contrato.md), y las reglas `BR-` numeradas, en la spec viva de cada funcionalidad del Back. Esas specs son `specs/features/acceso/acceso.spec.md` (BR-ACCESO-01 a BR-ACCESO-10), `specs/features/periodo/periodo.spec.md` (BR-PERIODO-01 a BR-PERIODO-04), `specs/features/carga-export/carga-export.spec.md` (BR-CARGA-01 a BR-CARGA-20), `specs/features/r17/r17.spec.md` (BR-R17-01 a BR-R17-10) y `specs/features/resultados/resultados.spec.md` (BR-RESULTADOS-01 a BR-RESULTADOS-15).

La spec 011 del Back añade las propuestas BR-RESULTADOS-16 a BR-RESULTADOS-19 a `specs/features/resultados/resultados.spec.md`.

## Principios globales

- La base de las rutas es `/api`, y el Front la llama siempre por ruta relativa, gracias a la reescritura de rutas al mismo origen de su `vercel.json` (ADR-004).
- La sesión viaja en la cookie `abet_sesion` (HttpOnly, Secure, SameSite=Lax, 12 horas). No hay cabecera `Authorization` ni token en el cuerpo.
- El rol (PROFESOR o COORDINADOR) y las secciones al alcance del usuario se leen de la base en cada petición.
- Todo error tiene la forma `{ "detail": "mensaje" }`, en español para la persona que usa la pantalla, sin valores leídos, códigos de estudiante ni nombres. Una ruta de sección o de carga fuera del alcance del usuario responde 403 con «La sección no está a su cargo.».
- Las secciones y las cargas se identifican por los enteros `seccion_id` y `carga_id` que devuelve la propia API.
- Solo datos inventados mientras `GUARDIA_DATOS_INVENTADOS=1`.
- Las rutas públicas, las que no piden la cookie `abet_sesion`, son una lista cerrada que recorre `tests/rutas_registradas.py` del Back (BR-ACCESO-10). Desde la spec 018 la lista pasa de cuatro a seis rutas, con `POST /api/activacion/consulta` y `POST /api/activacion` (cambio fechado del 2026-12-09, propuesta).

## Rutas

| Método | Ruta | Sesión | Descripción | Historia | Reglas | Corte |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/sesion` | No | Iniciar sesión con contraseña asignada | US-05 | BR-ACCESO-02 a BR-ACCESO-05 | 1 |
| GET | `/api/sesion` | Sí | Usuario actual | US-05 | BR-ACCESO-06 | 1 |
| DELETE | `/api/sesion` | Opcional (propuesta) | Cerrar sesión | US-05 | BR-ACCESO-06 | 1 |
| GET | `/api/secciones?periodo=2026-2` | Sí | Secciones al alcance del usuario, cada una con su campo `estado` y, desde la spec 016, el campo aditivo `puede_subir` (sección 19.3, propuesta) | US-06 | BR-PERIODO-01, BR-PERIODO-04 y BR-ACCESO-07 | 1 |
| POST | `/api/secciones/{seccion_id}/cargas` | Sí | Subir el export (.xlsx, .csv o .xls) y cargarlo en una transacción (solo el profesor asignado en el corte 1) | US-07 a US-14, US-21, US-27 a US-32 y US-36 (spec 003) | BR-CARGA-01 a BR-CARGA-17, BR-CARGA-18 (corte 2), BR-PERIODO-02 y BR-ACCESO-08 | 1 |
| GET | `/api/cargas/{carga_id}` | Sí | Constancia de una carga, con `hoja` nula en un export de texto | US-16, US-19, US-34 (spec 003) | BR-R17-10 y BR-ACCESO-08 | 1 |
| GET | `/api/cargas/{carga_id}/r17.xlsx` | Sí | R-17 con la hoja «Constancia», solo de cargas en estado PUBLICADA | US-15, US-16 | BR-R17-01 a BR-R17-09 y BR-ACCESO-08 | 1 |
| GET | `/api/cargas?seccion_id={seccion_id}` | Sí | Cargas al alcance del usuario, con `seccion_id` opcional | US-19 | BR-CARGA-20 y BR-ACCESO-07 | 2 |
| POST | `/api/secciones/{seccion_id}/cargas?reemplaza={carga_id}` | Sí | Reemplazar la carga publicada (profesor en su sección, coordinador en cualquiera) | US-18 | BR-CARGA-19 y BR-ACCESO-08 | 2 |
| POST | `/api/sesion/codigo` | No | Pedir el código de acceso al correo | US-20 | BR-ACCESO-09 | 2 |
| GET | `/api/resultados?periodo=2026-2` | Sí | Logros por resultado del estudiante (student outcome, SO) de las secciones al alcance, ruta 12 del contrato | US-37 a US-44 (spec 004) | BR-RESULTADOS-01 a BR-RESULTADOS-11, BR-ACCESO-07 y BR-ACCESO-10 | spec 004 |
| GET | `/api/cargas/{carga_id}/indicadores` | Sí | Cifras, semáforo, hallazgo, tipo de registro y qué mide cada PI de una carga publicada, ruta 13 del contrato | US-45 y US-46 (spec 005) y US-241 (spec 021) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | spec 005 |
| GET | `/api/cargas/{carga_id}/mejora` | Sí | Declaración vigente y borrador con un elemento por PI, el estado PROPUESTA derivado de cada PI declarado y `puede_editar`, ruta 14 del contrato y, desde la spec 017, `categorias` y las listas de categorías por indicador (sección 20.3 del contrato, propuesta) | US-47, US-48 y US-54 (spec 005) y US-144, US-145 y US-147 (spec 017) | BR-MEJORA-NN (propuesta) y BR-ACCESO-07 | specs 005 y 017 |
| PUT | `/api/cargas/{carga_id}/mejora/borrador` | Sí | Guardar el borrador de la causa y la acción de cada PI, con una sola versión por carga y sin responsable, plazo ni estado, ruta 15 del contrato y, desde la spec 017, las listas opcionales de categorías por indicador y dos 422 nuevos (sección 20.4 del contrato, propuesta) | US-47, US-48 y US-53 (spec 005) y US-145 (spec 017) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | specs 005 y 017 |
| POST | `/api/cargas/{carga_id}/mejora/declaracion` | Sí | Declarar una versión del borrador, completa en cada PI con calificaciones y que quepa en los recuadros A y B del R-17, ruta 16 del contrato y, desde la spec 017, las categorías en la respuesta 201 y el 422 de clasificar según `EXIGIR_CLASIFICACION` (sección 20.5 del contrato, propuesta) | US-47 y US-49 a US-53 (spec 005) y US-146 (spec 017) | BR-MEJORA-NN (propuesta) y BR-ACCESO-08 | specs 005 y 017 |
| GET | `/api/periodos` | Sí | Periodo vigente y periodos con secciones al alcance del usuario, ruta 18 del contrato (sección 15.2) | US-73 (spec 008) | BR-PERIODO-05 | spec 008 |
| GET | `/api/resumen-curso?periodo=2026-1&asignatura=5643` | Sí | Cifras del curso y de cada sección por PI para la coordinación, ruta 20 del contrato (sección 16) | US-91 (spec 009) | BR-RESULTADOS-12 a BR-RESULTADOS-14 y BR-ACCESO-13 | spec 009 |
| GET | `/api/resumen-curso/cursos?periodo=2026-1` | Sí | Cursos con plan en el periodo dentro del alcance de la coordinación, ruta 21 del contrato (sección 16, propuesta) | US-93 (spec 009) | BR-RESULTADOS-12 y BR-ACCESO-13 | spec 009 |
| GET | `/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643` | Sí | .zip con el R-17 de cada sección del curso con su R-17 listo, para subirlo al Portafolio de Medición con «Cargar paquete ZIP», ruta 19 del contrato (sección 18, propuesta hasta su código) | US-109 y US-110 (spec 012) | BR-R17-15 y BR-R17-16 (propuestas) | spec 012 |
| GET | `/api/avance?periodo=2026-1` | Sí | Etapa de cada sección al alcance de la coordinación de la carrera o del curso y, desde la spec 012, el campo aditivo `r17` con `listo` y `motivo`, ruta 17 del contrato (secciones 14, 15.5 y 18.3) | US-64 a US-66 (spec 007), US-79 (spec 008) y US-111 (spec 012) | Las reglas BR-AVANCE de la spec 007, BR-AVANCE-06 (propuesta), BR-R17-16 (propuesta), BR-ACCESO-07 y BR-ACCESO-13 | specs 007, 008 y 012 |
| GET | `/api/resumen-curso/r18.xlsx?periodo=2026-2&asignatura=450002` | Sí | R-18 propuesto de un curso en un libro de seis hojas desde la spec 017 (Curso, Indicadores del curso, Por sección, Acciones de mejora, Síntesis por PI y Constancia; cinco en la spec 016), solo para la coordinación, ruta 22 del contrato (sección 19, propuesta hasta su código) | US-129 a US-132 y US-142 (spec 016) | BR-R18-01 a BR-R18-07 (propuestas) y BR-ACCESO-12 | spec 016 |
| GET | `/api/resumen-curso/evolucion` | Sí | Retirada antes de publicarse el 2026-12-09, la ruta 28 la reemplaza, ruta 23 del contrato (sección 17) | US-100 | BR-RESULTADOS-16 a BR-RESULTADOS-18 | spec 011, retirada |
| GET | `/api/resumen-carrera/competencias` | Sí | Retirada antes de publicarse el 2026-12-09, la ruta 28 la reemplaza, ruta 24 del contrato (sección 17) | US-102 | BR-RESULTADOS-16 a BR-RESULTADOS-18 | spec 011, retirada |
| GET | `/api/resumen-carrera/competencias/evolucion` | Sí | Retirada antes de publicarse el 2026-12-09, la ruta 28 la reemplaza, ruta 25 del contrato (sección 17) | US-104 | BR-RESULTADOS-16 a BR-RESULTADOS-18 | spec 011, retirada |
| GET | `/api/tablero` y `/api/tablero?carrera=AMB` | Sí | Filas por PI de cada carga PUBLICADA del alcance de la coordinación, con los profesores de cada sección, para P8, P9 y P10, ruta 28 del contrato (sección 17, propuesta) | US-187 a US-189 | BR-RESULTADOS-16 a BR-RESULTADOS-18 y BR-ACCESO-13 | spec 011 |
| POST | `/api/activacion/consulta` | No | Dice si un enlace de activación sirve y devuelve el correo de su cuenta, sin escribir nada, con un 410 único para el enlace que no sirve, ruta 26 del contrato (sección 21.2, propuesta hasta su código) | US-158, US-161, US-162 y US-164 (spec 018) | BR-ACCESO-22 y BR-ACCESO-10 | spec 018 |
| POST | `/api/activacion` | No | Fija la contraseña que la persona escribe, gasta el enlace y abre la sesión con `abet_sesion` y `abet_hay_sesion` en una sola transacción, ruta 27 del contrato (sección 21.3, propuesta hasta su código) | US-159, US-161, US-163, US-164 y US-165 (spec 018) | BR-ACCESO-22 a BR-ACCESO-24 y BR-ACCESO-10 | spec 018 |

La ruta 7 suma, con la spec 005, un 409 para una carga publicada sin declaración, y con el cambio del 2026-11-21 compone los recuadros A y B con un párrafo por PI. La sección 13.6 de `docs/03-api/contrato.md` lo describe, y la tabla de la sección 2 de ese contrato y su sección 10 traen las rutas 13 a 16 desde T011 (2026-11-24).

Con la spec 008 (aprobada por Jefferson en el chat el 2026-11-23, «Sí, apruébala», y con su contrato definitivo desde T011 del mismo día), la ruta 2 `GET /api/sesion` suma el campo aditivo `alcance` (BR-ACCESO-13), la ruta 8 sin `seccion_id` suma el parámetro aditivo `periodo` (cambio fechado de BR-CARGA-20), la ruta 12 suma el campo condicional `agregados` solo si D-32 se responde (J-54) y la ruta 19 queda reservada para el archivo con los R-17 del curso (J-55), que la spec 012 retoma el 2026-12-02 en la sección 18 de ese contrato. La sección 15 de `docs/03-api/contrato.md` describe cada cambio, y la tabla de la sección 2 de ese contrato trae las rutas 17 y 18 sin la marca (propuesta) desde T011, con su suma a la comprobación de la sección 10. El campo `agregados` sigue condicional a D-32.

Las reglas que no pertenecen a una sola ruta viven en las mismas specs vivas. BR-ACCESO-01 fija el esquema `acceso` y los usuarios de prueba, BR-ACCESO-10 la sesión que exige cada router con datos y la lista cerrada de rutas públicas, BR-PERIODO-03 los datos inventados del periodo 2026-2 y BR-PERIODO-01 y BR-PERIODO-02 la comprobación de la configuración al arrancar la API.

## Cómo se cambia una ruta

1. Se cambia la spec viva de la funcionalidad en el Back, con su regla `BR-`.
2. Se cambia esta tabla y la sección de la ruta en `docs/03-api/contrato.md`.
3. Se escribe la prueba que falla, en el Back y, si cambia una pantalla, en el Front.
4. Recién entonces se implementa.

## Pruebas

Los escenarios de aceptación de estas rutas viven en `specs/001-mvp-carga-r17/aceptacion/*.feature` del Back, para los exports .csv y .xls y la constancia sin hoja en `specs/003-exports-blackboard/aceptacion/exports_blackboard.feature`, y para la ruta 12 en `specs/004-reportes-docente/aceptacion/*.feature`, y sus pasos en `tests/aceptacion/pasos/`, que los leen desde esa carpeta. La prueba de humo (recorrido mínimo de punta a punta que confirma que el sistema desplegado responde) con Playwright recorre `POST /api/sesion`, `GET /api/secciones`, `POST /api/secciones/{seccion_id}/cargas` y `GET /api/cargas/{carga_id}/r17.xlsx` con el export que trae el 5 en la fila 3, contra el entorno Preview (vista previa) de Vercel y nunca en Production (producción), como valor provisional de J-09. La spec 004 suma a esa prueba de humo la pantalla P6, que lee `GET /api/resultados` después de la subida de la 410 (T043). La sección 10 de `docs/03-api/contrato.md` comprueba en los dos sentidos que los mensajes literales del contrato y los de los escenarios de las specs 001, 003, 004 y 008 coinciden.

## Lo que todavía NO está

1. **La revisión del contrato.** Las reglas numeradas y este índice esperan la auditoría de la fase 1 (T019) y la revisión de Jefferson en sus PR.
2. **Los casos que `docs/03-api/contrato.md` deja abiertos** en su sección «Lo que el contrato no cubre todavía», entre ellos las respuestas 403 y 404 para un recurso ajeno (BR-ACCESO-08) y el plazo del reemplazo (D-11).
3. **El código de acceso por correo.** BR-CARGA-18 a BR-CARGA-20 quedan definitivas con T080 (2026-11-17), y BR-ACCESO-09 espera a T018, el dominio y la cuenta de Resend de Jefferson, así que `POST /api/sesion/codigo` todavía no existe.
