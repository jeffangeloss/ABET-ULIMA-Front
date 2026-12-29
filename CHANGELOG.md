# Cambios

Los cambios visibles de este repositorio quedan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones siguen [SemVer](https://semver.org/lang/es/). La versión vigente está en `VERSION`.

## Sin publicar

### Agregado

- Humo del hilo con la carrera con el Back real (`e2e/humo_028_carrera.spec.ts`, ABET-23, T1013), con el caso de cinco cursos dictados por su propia coordinación, la reserva ante el docente y los cruces con la versión 0.24.0.

- La campana, su panel y «Mi siguiente paso» muestran los hilos con la carrera que tienen mensajes sin leer (ABET-23, T1012).

- Las coordinaciones de curso y carrera pueden iniciar y leer su hilo desde «Mensajes» (ABET-23, T1011).

- La sección 27 del contrato y el diseño de «Mensajes» describen el hilo entre las coordinaciones del curso y de la carrera (ABET-23, T1010).

### Corregido

- El estado vacío de «Mensajes» explica qué docentes aparecen para la coordinación y cuándo un docente puede escribirle a la coordinación de su curso (ABET-22).

## [0.24.0] - 2026-12-26

Esta versión suma el ingreso con un código que llega por correo, la campana «Avisos» con la fecha límite del registro y los recordatorios, y «Mensajes», donde cada docente y la coordinación de su curso conversan dentro del sistema. La coordinación de varios cursos elige uno en «Resumen del curso» y en «Histórico por profesor». La guía del profesor de Ambiental explica estas novedades.

### Agregado

- Humo de la entrega 2 de «Avisos y mensajes» con el Back real (`e2e/humo_028_mensajes.spec.ts`, T988, ABET-18): ida y vuelta con dos sesiones, negativos de las rutas 39 a 42, el chat en P3, P4 y P7, el reintento de un envío fallido, el borrador, el foco tras un 403 y un 409, la sesión vencida en cada ruta y un Back sin mensajes.
- Con el Back `e300a8b`, el escenario D-1 del humo del chat (un mensaje de solo caracteres invisibles) deja de ser un fallo esperado y exige el 422 «Escriba un mensaje de 1 a 1000 caracteres.». La fila 422 de la sección 27.5 del contrato lo dice (ABET-18).
- Pruebas con el título exacto de cada escenario de «Mensajes» que la spec delega a Vitest (ABET-18, T993).
- El panel de avisos dice con quién es cada conversación con mensajes sin leer, y la tarjeta «Mensajes nuevos» lo repite al final de «Mi siguiente paso». Cada línea abre esa conversación en «Mensajes» (ABET-18, T992, US-396).
- La conversación abierta se pone al día al abrirla, al volver a la pestaña, al enviar y con «Actualizar», sin consultas por reloj (ABET-18, T991, US-395).
- La pantalla «Mensajes» reúne las conversaciones de la coordinación de un curso con cada uno de sus docentes. La misma conversación se abre con «Escribir» en «Subir export», en «Resultado de la carga» y en cada fila de «Avance del registro». El campo recuerda no escribir datos de estudiantes, y el navegador no guarda los mensajes. Con un Back sin estas rutas todo queda como hoy (ABET-18, T990, US-394 y US-397).
- El contrato de la API suma las rutas 39 a 42 de «Mensajes» entre la coordinación de un curso y sus docentes (sección 27) y el campo `conversaciones_sin_leer` de la ruta 34. El sistema de diseño suma `pages/mensajes.md` con P15, la conversación en P3, P4 y P7 y la tarjeta «Mensajes nuevos» de P13. Solo documentos, sin cambio de código ni de pantalla (ABET-18, T982).
- El humo con navegador de los avisos y los recordatorios (`e2e/humo_028.spec.ts`) recorre la fecha, el envío, la lectura y la declaración con la API real, a 375 y a 1100 px (ABET-17, T974). El humo de «Mi siguiente paso» (SC-158) admite en P13 las líneas de la fecha límite y del recordatorio.
- Una prueba compara el panel de avisos con «Mi siguiente paso» en los casos de la llegada y en uno con cuatro pendientes: mismos documentos, mismo orden, misma fecha y mismo recordatorio (ABET-17, T973, SC-180).
- «Avance del registro» de la coordinación del curso suma la fecha límite del registro en lectura, «Enviar recordatorio» por sección y a todas las que esperan al docente, con su confirmación, el estado de lectura del último recordatorio y un filtro «Todas, Faltan, Sin leer». La coordinación de la carrera suma una tarjeta de la fecha límite por cada carrera de su cuenta, con «Fijar fecha límite», «Cambiar fecha límite» y «Quitar fecha». Con un Back sin estas rutas la pantalla queda como hoy (ABET-17, T972, US-388 y US-389).
- La campana abre el panel de avisos con los mismos pasos de «Mi siguiente paso», cada uno con su botón, su fecha límite y el recordatorio de la coordinación. «Mi siguiente paso» suma la fecha y el recordatorio debajo del botón de cada documento, y una franja bajo la cabecera avisa los pasos vencidos en las demás pantallas (ABET-17, T971, US-385, US-387 y US-390).
- La cabecera de toda pantalla con sesión lleva la campana «Avisos» con el número de recordatorios sin leer. Sin novedades, o si la ruta 34 no responde, la campana sale sin número y sin mensaje de error (ABET-17, T970, US-384).
- El contrato de la API suma las rutas 34 a 38 de la entrega 1 de «Avisos y mensajes» (sección 26), con su forma, sus códigos y sus textos de error. El sistema de diseño suma la página `pages/avisos.md` con la campana, el panel, la línea de lo vencido, la fecha límite del registro y el recordatorio en P13, y su envío en P7. No hay cambios en la interfaz todavía (ABET-17, T963).
- P1 permite pedir un código por correo e ingresar con sus seis dígitos. La solicitud muestra el mismo aviso para cualquier correo (ABET-4, US-20, T085).
- La coordinación con más de un curso elige uno en «Resumen del curso» y en «Histórico por profesor», ve solo sus cifras y abre su R-18 desde el resumen. Con un solo curso las dos pantallas no cambian (ABET-15, US-399).

### Cambiado

- La guía del profesor de Ambiental 0.4.5 explica el ingreso con código por correo, la campana «Avisos» con la fecha límite y los recordatorios, y «Mensajes» con la coordinación del curso.
- Las pruebas de la spec 019 comprueban que una lectura anterior a una subida no reemplaza una respuesta vigente ya guardada (ABET-16, T153).
- La prueba de navegación de la spec 007 comprueba que Atrás desde P4 vuelve a P7, vuelve a pedir el avance y conserva esa pantalla al recargar (ABET-16, US-65).
- Las pruebas de humo comparten la lectura de la columna y la fila de las celdas de Excel y declaran en una constante el tamaño de ventana predeterminado del humo del R-18 oficial (ABET-14, S8786 y S7737).
- El humo 017 comprueba qué secciones tienen el R-17 pendiente. El humo 022 comprueba los conteos de «Resumen por categorías» con un curso completo y verifica los rótulos de los reportes de Excel. Los escenarios del curso de una sección y del ancho de pantalla abren P12 desde P7 (ABET-14).

### Corregido

- En «Histórico por profesor» y «Resumen del curso», los PI pasan a otra fila si hace falta y su descripción completa se abre con el puntero, el teclado o el toque (ABET-21).
- En «Mensajes», con la conversación cargada, la falla de lo nuevo ya no repite un botón: se reintenta con «Actualizar». «Volver a cargar los mensajes» queda en la falla al abrir y en la de «Ver mensajes anteriores», y en los dos el foco pasa al título al reintentar (ABET-18).
- En «Mensajes», la línea de la conversación dice «Última revisión: {hora}. Pulse «Actualizar» para ver si hay mensajes nuevos.» y «Actualizar» queda siempre a la vista (ABET-18, J-222, decisión 028 sin reloj).
- Revisión visual de «Mensajes»: la conversación entra a la vista al abrirse y empieza en lo que falta leer; «Mensajes nuevos» se queda hasta cerrarla o enviar; lo escrito se conserva al cambiar de conversación o cerrarla, sin salir de la pantalla; el foco va al campo o al motivo que hay que leer; «Enviar mensaje» no cambia de ancho; en «Subir export» y «Resultado de la carga» la conversación va al lado solo desde 1280 px; y el título en «Avance del registro» nombra la sección de su fila (ABET-18).
- Con la sesión vencida a mitad de «Avance del registro», enviar un recordatorio o guardar la fecha límite lleva al ingreso, en vez de «No pudimos cargar el avance del curso» o de un aviso sin salida (ABET-17).
- En «Avance del registro» de la coordinación del curso, el bloque del .zip ya no salta de arriba a abajo mientras carga el avance (ABET-17).
- Revisión visual de los avisos: la campana no suma alto a la cabecera, el panel abre bajo la campana a 375 px, «Avance del registro» del curso reemplaza el casillero por su filtro, deja el .zip después de las filas, dice el resultado de un envío en su fila, y la tarjeta de la fecha marca sus errores con foco y `aria-invalid` (ABET-17).
- «Avance del registro»: una cuenta con carrera y curso envía recordatorios en los cursos que coordina; en un periodo que no es el vigente se ve la fecha y la lectura sin botones de envío ni de cambio de fecha; y mientras responde la lista de recordatorios se ve un esqueleto de 4 filas (ABET-17).
- Un 401 de la ruta de avisos ya no la vuelve a pedir en un ciclo, el formulario de la fecha límite lleva el foco al día al abrirse y de vuelta a su botón al cancelar, y la marca «Sin leer» de «Avance del registro» no se parte en dos líneas a 375 px (ABET-17).
- La campana anota la lectura de los recordatorios en tandas de 50, como pide la API, y una cuenta con más de 50 recordatorios sin leer ya no los deja sin anotar (ABET-17, T971).
- La coordinación de cursos y el profesor con más de una carrera conservan la carrera elegida al pasar de una pantalla a otra y al volver con Atrás. «Todas» la quita (ABET-15).
- «Resumen del curso» e «Histórico por profesor» ya no quedan vacías para la coordinación del curso si la dirección trae un curso que la carrera elegida no tiene. Abren sin curso elegido y con los datos de esa carrera (ABET-15, US-399).
- Se muestra una sola vez el aviso de sesión vencida si la precarga recibe un 401 antes de que se abra la pantalla (ABET-20, US-190).
- Las listas que reciben un periodo en la respuesta descartan los datos de otro y vuelven a pedir el periodo elegido. Los periodos de una sesión anterior ya no cambian el vigente de la nueva (ABET-20, FR-083, FR-086 y FR-088).

## [0.23.1] - 2026-12-21

Esta versión de `develop` reúne los cambios de 0.22.0 y 0.23.0, ambas sin etiqueta de Git, e incluye «Trabajos de los alumnos» (spec 027) y el registro de descargas de «Mi siguiente paso» (spec 025).

### Cambiado

- La guía del profesor de Ambiental 0.4.4 documenta la preparación de los trabajos en P14, las rúbricas que genera el paquete y el seguimiento de la coordinación del curso en P7 (spec 027, T942).
- El flujo de integración continua usa `actions/setup-node` v7.2.0 para configurar Node.js 24, según la actualización del PR de Dependabot #61.
- El README describe el Front, las versiones en Production y en `develop`, y los pasos para ejecutar la aplicación y sus pruebas.
- La regla 6 de `AGENTS.md` recoge D-10 del 2026-11-19. Los datos reales se autorizan solo en Neon y Vercel, y el repositorio, las pruebas y las capturas usan datos sintéticos.

## [0.23.0] - 2026-12-20

Versión de `develop`, sin tag ni Release, con la entrega 2 de la spec 025 «Mi siguiente paso» del Back (US-335 a US-342). No llega a `main` ni a Production hasta T941 de la spec 027 y T750 de la spec 025 del Back.

### Agregado

- El paso 4 del Camino descarga el R-17 o el R-18 en ese mismo clic desde P13 y queda «Hecho» cuando la cuenta ya descargó la declaración vigente, con `declarada` y `descargado` de las rutas 4, 17 y 29 (FR-304, FR-305 y FR-351).
- P13 trae «La carrera» y la tarjeta de la carrera con la ruta 17, la insignia «Ver y descargar» y el estado de fin sin controles de descarga (FR-352 y AD-486), y es la llegada de toda cuenta COORDINADOR (FR-353 y AD-491).

### Cambiado

- P2, P4 (`?paso=4`) y P12 leen `declarada` y `descargado`, y declarar otra vez el R-18 deja el paso 4 pendiente (FR-304 y FR-305).
- P13 abre P12 con el periodo vigente aunque la cabecera muestre otro (FR-277).
- En P2, una sección cuya carga supera la plantilla, declarada y sin cambios, dice «No disponible» en el paso 4, sin etiqueta de color, y repite el mensaje de P4 en vez de ofrecer «Puede descargarlo» (FR-351 y R25-060).

### Sin cambios

- Con un Back anterior a la 0.23.0, sin `declarada` ni `descargado`, rige la regla de la entrega 1 (AD-492). Con el Back 0.23.0 cada descarga entregada suma una fila en `abet.descarga`.

## [0.22.0] - 2026-12-18

Versión de `develop`, sin tag ni Release. No llega a `main` ni a Production hasta que Claudia León responda D-129 de la spec 027 del Back.

### Agregado

- P14 «Trabajos de los alumnos» (`#/secciones/{id}/trabajos`), a la que se llega desde el botón «Trabajos de los alumnos» de la tarjeta de cada sección en P2 cuando la sección tiene carga publicada y la persona sube en ella (spec 027 del Back, US-368 a US-380). La pantalla lee la ruta 32, recibe archivos sueltos o el .zip de «Descargar todo» de Blackboard, deja indicar de quién es cada archivo con el ratón o con el teclado, cuenta y avisa a quién le falta su trabajo, y descarga los trabajos ordenados en un .zip con `indice.csv` en punto y coma (J-213), una rúbrica de medición por trabajo y una rúbrica general.
- «Guardar el avance» manda a la ruta 33 solo cuentas, sin nombres, códigos ni huellas (ADR-016). Los archivos nunca salen del navegador.
- P7 «Avance del registro» suma en cada sección la línea del estado de sus trabajos, con los textos R27-018 a R27-021.
- `@zip.js/zip.js` 2.25.1, con versión exacta y carga diferida, para leer y armar los .zip en el navegador.
- `scripts/preflight.sh` rechaza un documento, un video o una imagen fuera de `tests/` y `e2e/` (FR-329).

### Seguridad

- vite 8.4.1 cierra el aviso crítico GHSA-p4f5-76q4-ffq7 de vite 8.3.5, que deja ejecutar código a quien llega por la red al servidor de desarrollo, y undici 8.14.0, que usa jsdom en las pruebas, cierra GHSA-xjj6-f33q-929c (alto), GHSA-4qv8-2p9j-2685 y GHSA-f72v-6w45-q472. Con ellas suben vitest 5.1.2, `@vitejs/plugin-react` 6.3.0, `@tailwindcss/vite` 4.3.5 con tailwindcss 4.3.5 y `@playwright/test` 1.65.0, todos con al menos 14 días publicados, en un solo cambio que reemplaza los PR de Dependabot #33 a #37. `npm audit` no encuentra avisos.

### Sin cambios

- Este Front necesita el Back 0.22.0, que trae las rutas 32 y 33 y el campo `trabajos` de la ruta 17. Con un Back 0.21.0, P14 no puede leer la ruta 32 y P7 no muestra la línea de trabajos, porque la ruta 17 no trae el campo.

## [0.21.1] - 2026-12-18

### Agregado

- P13 «Mi siguiente paso» trae un botón «Ver el R-18 del curso {curso}» por cada curso que coordina la persona y que no tiene ya otro control en pantalla, debajo de lo que le toca y encima de «Ver todas mis secciones». El segundo dice «Ver también el R-18 del curso {curso}». Así quien coordina y dicta un curso llega al R-18 sin elegirlo antes en P8 (spec 025 del Back, enmienda del 2026-12-18, US-381, FR-346, AD-475 y AD-480).
- P7 «Avance del registro» trae «Ver el R-18 del curso» en la cabecera de la tarjeta de cada curso, en todos sus estados, junto a «Ver el resumen del curso» y «Ver el histórico por profesor» (US-382, FR-347 y AD-477).

### Cambiado

- En P12 el botón «Descargar el R-18» va antes del análisis por indicador, después del estado del curso (US-383, FR-348 y AD-478).

### Retirado

- El botón «Ver el R-18 del curso» que salía bajo el error del .zip en P7, porque el de la cabecera de la tarjeta lleva al mismo sitio (AD-476 y J-215). El error se queda.
- La frase «Puede volver a descargarlo desde Mis secciones.» del aviso tras declarar el R-18 en P12, porque Mis secciones no tiene el R-18 (FR-349 y AD-479).

### Sin cambios

- El Back sigue en la 0.21.0. Esta versión no toca rutas ni la base, así que una vuelta atrás del Front a la 0.21.0 no pide nada del Back.

## [0.21.0] - 2026-12-18

### Agregado

- El profesor abre P8 y P9 de sus propias secciones, «Resumen de mis secciones» e «Histórico de mis secciones», sin el nombre de ningún otro profesor, y P10 le dice «Las competencias son de la coordinación de la carrera.» (spec 026 del Back, US-343 a US-361, AD-436 y AD-454).
- P8, P9 y P10 cambian según la vista, la del profesor, la de la coordinación de un curso con un profesor o con varios y la de la carrera, y cada gráfico se titula con su conclusión, por ejemplo «Los 3 cursos llegaron a la meta» (AD-441 a AD-445 y AD-453). Las piezas son de SVG propio, con la tarjeta con la meta en Bullet chart, barras horizontales con la línea de la meta, la lista anidada de SO y PI, la línea con la cifra en cada punto, un gráfico pequeño por profesor o por curso y un globo propio que se abre con el foco y se cierra con Escape. El estado «En la meta» o «Debajo de la meta» lleva su ícono, y la leyenda va una sola vez bajo la línea de contexto.
- La tarjeta dice cuántos alumnos o calificaciones con nivel 3 o 4 faltan para la meta, con la regla del vector `faltan_para_la_meta` que comparte con el Back (FR-312 y AD-442).
- Cada gráfico se nombra por su título y trae una tabla oculta con las mismas cifras para el lector de pantalla, y la página no se desplaza de lado a 1366, 768 ni 375 px.

### Cambiado

- El Front toma la descripción de cada SO y de cada PI de `indicadores` de la ruta 28 y deja de leer `filas[].so_descripcion`, que el Back 0.21.0 retira (AD-447).

### Retirado

- Promedio Nota, % Profesores Aprobados, Alumnos Aprobados y Desaprobados y la tabla visible del tablero (AD-443), y el mosaico «Competencia» de P9, que ninguna vista de la spec 026 trae (J-209).

### Corregido

- Sin ningún periodo con datos, P9 trae solo el título «No hay periodos con datos». Antes sumaba la frase «Solo hay resultados de un periodo…», que lo contradecía (revisión T831 de la spec 026).

### Sin cambios

- Se publica después del Back 0.21.0, que abre la ruta 28 al profesor y suma `indicadores`, y una vuelta atrás del Front a la 0.20.0 va con la del Back a la 0.20.0. J-209 y J-210 siguen con su valor provisional.

## [0.20.0] - 2026-12-17

### Agregado

- P13 «Mi siguiente paso» es la llegada del profesor y de la coordinación que dicta en el periodo vigente (spec 025 del Back, US-322 a US-329, FR-276 a FR-291). La pantalla muestra una sola tarea en la tarjeta marcada «Ahora», con un solo botón principal que lleva a P3, a P4 en el paso que falta o a P12, y la razón de por qué toca. Debajo, «Después le toca» lista hasta dos pendientes más, y cada tarea lleva el papel con que se hace, «Profesor» o «Coordinación del curso». Cuando lo que sigue le toca a otra persona, P13 dice «Por ahora no le toca nada.» y qué falta, por ejemplo los R-17 que espera el R-18 del curso y cuántas secciones tienen su R-17 listo, sin nombrar a nadie. Con todo declarado, ofrece descargar cada R-17, y sin secciones dice «No tiene secciones asignadas en el periodo 2026-1.». Al pie, «Ver todas mis secciones» abre P2.
- El menú del profesor y de la coordinación que dicta empieza con «Mi siguiente paso», con el número de pendientes dentro del botón, de ancho fijo para que el menú no se mueva cuando cambia la cifra. El lector de pantalla oye «Mi siguiente paso, 2 pendientes». La coordinación que no dicta sigue llegando a «Avance del registro» y no tiene esa entrada (J-201).
- P2 muestra en cada sección el camino de cuatro pasos del R-17 («Subir el export», «Escribir el análisis», «Declarar el R-17» y «Descargar el R-17»), con la marca «Ahora» solo en la sección del primer pendiente y «Puede descargarlo» en el paso 4 de un R-17 declarado. P3, P4 y P12 llevan bajo el título la línea del paso, por ejemplo «R-17 de la sección 901 · Paso 1 de 4, subir el export», y P12 el camino del R-18. El botón de P13 abre P4 con el foco en el primer PI que falta o en «Guardar declaración» (`#/cargas/{id}?paso=2` o `?paso=3`).
- Antes de declarar, P4 y P12 dicen que al declarar el documento queda listo para descargar y que un cambio posterior pide declarar de nuevo. Después de declarar, dicen «Declaró el R-17 de la sección N. Ya puede descargarlo.» o lo mismo del R-18, con la descarga y, si queda otro pendiente, el botón «Ir a Mi siguiente paso» (FR-295 y FR-296).

### Cambiado

- El conteo de secciones con su R-17 listo es uno solo para P7, P12 y la espera de P13, y con una sola sección dice «0 de 1 sección con R-17 listo.» (J-206, decisión de Jefferson del 2026-12-17). Con una sola sección, la razón del paso 2 del R-18 dice «La sección 901 tiene su R-17 listo.» (J-207, provisional).
- Las guías de capacitación de Química y de Ambiental dicen que el profesor llega a «Mi siguiente paso» y que «Ver todas mis secciones» abre «Mis secciones», y la de Química nombra el camino de cuatro pasos.

### Sin cambios

- P3 conserva «Antes de subir» antes del control del archivo, que exige US-60 de la spec 007, aunque en un celular de 375 px el control queda bajo el primer alto de pantalla (J-208, pendiente de Jefferson).
- El Front lee `coordina_en_periodo_vigente` de la sesión y `r17` y `cambios_sin_declarar` de la ruta 4 del Back 0.20.0 como opcionales. Se publica después del Back 0.20.0, y una vuelta atrás del Back a la 0.19.0 va con la del Front a la 0.19.0.

## [0.19.0] - 2026-12-15

### Cambiado

- P7 ya no guarda un .zip por SO sin el R-18 del SO (enmienda del 2026-12-15 de J-196 de la spec 024 del Back, decisión de Jefferson «No, es necesario declarar», FR-269 a FR-271). Si la descarga se rechaza, P7 escribe el motivo del Back como error debajo del botón de su SO, que empieza con «El .zip del SO N necesita el R-18 del curso.», y no guarda nada. Cuando el motivo es que falta declarar el análisis del curso o que quedó desactualizado, debajo aparece el botón «Ver el R-18 del curso», que abre la página del R-18 del curso con el periodo de la cabecera.
- La ayuda de los .zip por SO empieza con «Cada .zip trae el R-18 de su SO, así que el análisis del curso debe estar declarado antes de descargarlo.».

### Quitado

- El aviso «Este .zip no trae el R-18 del SO N…» de la 0.18.0 (FR-255 retirado, AD-412). Si un Back 0.18.x entrega un .zip sin R-18, P7 lo trata como error con «El .zip del SO N llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.» y no lo guarda.

### Sin cambios

- Sin SO, el botón del .zip del curso sigue igual. El Front 0.19.0 se publica después del Back 0.19.0, y una vuelta atrás del Back a la 0.18.x va con la del Front a la 0.18.0 (AD-412).

## [0.18.0] - 2026-12-15

### Agregado

- P7 muestra un botón «Descargar el .zip del SO N» por cada SO que mide el curso, en lugar de un solo botón por curso, porque el Portafolio de Medición de Blackboard se ordena ahora como Ciclo, SO y Curso (pedido de Claudia León, spec 024, US-318). Cada botón espera solo su propia descarga, avisa en su región de estado y, cuando el .zip no trae el R-18 del SO, dice junto al botón «Este .zip no trae el R-18 del SO N, porque el R-18 del curso todavía no se puede descargar.» y dónde ver el motivo. La ayuda del .zip explica que cada SO tiene su carpeta y su .zip. Con un Back que no manda los SO de la sección, P7 sigue con el botón por curso de la 0.17.1.
- P4 muestra un enlace «Descargar el R-17 del SO N» por SO cuando la carga mide dos SO o más (US-319), y un solo enlace cuando mide uno.

### Sin cambios

- El Front 0.18.0 se publica después del Back 0.18.0 y, si el Back vuelve a la 0.17.0, el Front vuelve con él, porque P4 no distingue un Back 0.17.0 (AD-406 de la spec 024).

## [0.17.1] - 2026-12-15

### Cambiado

- La ayuda de P7 junto al botón del .zip dice «Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir».». La prueba en Staging del 2026-12-15 (T080 de la spec 012 del Back), con Learn 4001.9, mostró ese nombre, mientras el Blackboard oficial sigue en 4001.7. La guía de Química, la arquitectura del Front, el contrato y ADR-012 lo anotan.

## [0.17.0] - 2026-12-15

### Cambiado

- En P7 «Avance del registro», el botón «Descargar los R-17 del curso (.zip)» guarda el archivo con el nombre de la carpeta del curso en el Portafolio de Medición, como «5643 QUÍMICA GENERAL.zip», que el Back 0.17.0 manda en `filename*` (J-193 de la spec 012 del Back). El nombre se acepta solo si son el código del curso y letras mayúsculas, cifras y unos pocos signos, con 100 caracteres como máximo. Si no, se guarda como antes, `R017_CODIGO_AAAA-C.zip`.
- La ayuda junto al botón dice «Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las secciones.», porque el .zip ya no trae la carpeta del periodo ni la del curso (pedido de Claudia León del 2026-12-14). Antes mandaba a subirlo en el Portafolio del curso de coordinación de la carrera.
- La guía de la coordinación de Química, el contrato (sección 18), la arquitectura del Front y ADR-012 describen el .zip nuevo.

## [0.16.1] - 2026-12-15

### Cambiado

- En P12 «R-18 del curso», una cuenta que ve el curso sin poder escribir su análisis lee «Solo la coordinación del curso escribe este análisis.». Antes decía «Solo la coordinación de la asignatura o la de la carrera del curso escribe este análisis.». Con el Back 0.15.1 solo la coordinación del curso escribe su R-18, con el consolidado de todas sus secciones, y la coordinación de la carrera lo ve sin campos ni botones (decisión de Jefferson del 2026-12-15, J-191 de la spec 022 del Back).
- El humo del R-18 de un curso de una sección (`e2e/humo_r18.spec.ts`) declara con `coordinacion.curso@example.invalid`, que en la siembra del Back 0.15.1 coordina 999001 y 999002, en vez de la coordinación de la carrera.

## [0.16.0] - 2026-12-14

### Cambiado

- En P4, el análisis por indicador ya no muestra la línea «Con 6 indicadores, el R-17 admite hasta 561 caracteres por campo. Cada salto de línea ocupa un renglón.» sobre los campos. El contador de cada campo sigue diciendo el tope, como «0 de 561 caracteres», y el guardado lo sigue haciendo cumplir.
- «Antes de subir» avisa que una celda vacía puede dejar fuera la fila completa de ese estudiante, y que un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo, porque el Back 0.15.0 ya no publica una carga con un nivel así (decisión de Jefferson del 2026-12-14). Antes decía que la fila con ese nivel quedaba fuera y el resto se publicaba.
- Quien dicta en el periodo vigente entra a sus secciones (P2), donde sube el export, también la coordinación que dicta una sección. La cuenta que solo coordina sigue entrando a «Avance del registro» (P7). Con un Back anterior, que no dice si la cuenta dicta, la coordinación sigue entrando a P7.
- P7 avisa de los R-17 provisionales solo cuando el curso tiene alguno. Con un Back anterior, que no marca el R-17 como provisional, el aviso se muestra como antes.

## [0.15.0] - 2026-12-14

### Cambiado

- El menú de arriba sigue el orden en que se llena el registro: primero lo del profesor (sus secciones, donde sube el export de cada una, «Cargas» y los logros por SO) y después lo de la coordinación («Avance del registro», «Resumen del curso», «Histórico por profesor» y, para la carrera, «Competencias por nivel»). Antes la coordinación veía primero sus botones. Cada cuenta sigue llegando a la misma pantalla al ingresar (pedido de Jefferson del 2026-12-14).
- En P12, la coordinación de un curso de una sola sección escribe y declara su propio análisis del curso, con la declaración del R-17 de la sección a la vista como ayuda, aunque la misma cuenta sea el profesor de esa sección. Esos textos llenan los cuadros A y B del R-18, que se descarga cuando el análisis del curso está declarado. Antes, el R-18 de una sección copiaba la declaración del R-17 (decisión de la carrera del 2026-12-14).

## [0.14.2] - 2026-12-11

### Cambiado

- En P4 y P12, los cuadros de causa y acción abren todos del mismo tamaño y lo bastante altos para mostrar entero el texto que se puede escribir, sin estirar la esquina. Con seis PI en P4 (561 caracteres) abren con 7 renglones y con 800 caracteres con 9; antes abrían con 3 y el resto del texto quedaba escondido (pedido de Jefferson, «tamaño predeterminado de todos los cuadros»).

## [0.14.1] - 2026-12-11

### Cambiado

- En P4, el estado de cada pestaña del análisis va en una insignia de color: «Pendiente» en ámbar, «Completo» en verde, «Muy largo» en rojo y «Sin dato» en gris, con la palabra escrita como antes. P12 usa las mismas insignias. Así el profesor nota qué PI le falta (pedido de Jefferson del 2026-12-11).
- En P4, junto a «Guardar declaración», el aviso dice también qué causa o acción falta escribir, por ejemplo «Falta escribir la acción de 5.3.», antes de lo que falta clasificar, como en P12. Antes solo hablaba de las categorías, y con todo marcado y un texto vacío el botón seguía gris sin decir por qué.

### Corregido

- En P8, P9 y P10, los gráficos ya no muestran una barra de desplazamiento de lado que no desplazaba nada y tapaba la última línea del eje, como «2026-2». Solo hay barra de lado cuando el lienzo es estrecho (menos de 640 px) y el gráfico no cabe, y el gráfico se dibuja al lado de la barra vertical cuando la hay, sin quedar debajo de ella (pedido de Jefferson del 2026-12-11).

## [0.14.0] - 2026-12-11

### Agregado

- En P4, el rechazo de una fila por una celda de PI sin nivel trae su consejo, «Algunas filas traen una celda de PI sin nivel. Escriba el nivel de 1 a 4 de cada estudiante en cada PI». El Back rechaza esa fila solo cuando la regla de los alumnos sin evidencia del conjunto de la carrera está en NO_SE_ADMITE (spec 023, pedido de Jefferson del 2026-12-10).

### Cambiado

- En P3, la cuarta línea de «Antes de subir» ya no pide dejar vacía la celda del estudiante sin nivel. Ahora dice «Cada estudiante lleva un nivel de 1 a 4 en cada PI. No escriba 0. Una celda vacía, un 0 o un nivel fuera de 1 a 4 puede dejar fuera la fila completa de ese estudiante». La guía del profesor de Ambiental dice lo mismo (spec 023).

## [0.13.0] - 2026-12-11

### Agregado

- P12 «R-18 del curso», solo de la coordinación. Desde «Resumen del curso» (P8), «Ver el R-18 del curso» abre el análisis del curso con una pestaña por PI. Cada pestaña muestra lo que declaró cada sección en su R-17 (tipo, causa, acción y categorías). La coordinación escribe la causa y la acción del curso, las clasifica con las cuatro categorías que usa el profesor en P4 (Contenido, Metodología, Alumnos y Articulación curricular), declara el análisis y descarga el R-18 oficial con la plantilla de la carrera. El borrador se guarda solo y avisa si otra pestaña lo cambió. Un curso de una sección toma lo que declaró su profesor (spec 022, US-279 a US-287, y la enmienda del 2026-12-11 de J-173).

### Cambiado

- «Resumen del curso» (P8) ya no descarga el R-18 propuesto. El botón «Descargar el R-18 del curso (propuesta)» pasa a «Ver el R-18 del curso», que lleva a P12, donde se descarga el R-18 oficial cuando el curso está listo.

### Corregido

- En P4, un guardado del análisis que responde después de «Salir» o de un cambio de usuario ya no programa otro guardado ni avisa a la pantalla, y una declaración que responde después de un guardado conserva el aviso de cambios sin declarar. Los dos defectos estaban en Production desde las specs 005 y 017 y los halló la revisión de la spec 022.

## [0.12.4] - 2026-12-11

### Corregido

- En «Histórico por profesor» y en «Competencias por nivel», la caja del PI muestra enteras sus filas de mosaicos, como en «Resumen del curso» desde la 0.11.0, en lugar de cortar la segunda. En «Histórico por profesor», PROFESOR queda más baja; en «Competencias por nivel», Nivel Asignatura y Competencia bajan con su alto de siempre (enmienda del 2026-12-11 de la spec 011, P9 y P10).

## [0.12.3] - 2026-12-11

### Agregado

- La pestaña del navegador muestra el ícono del sistema, tres barras blancas que suben sobre el naranja de la universidad y una línea oscura de la meta que la tercera barra pasa, en lugar del globo genérico (spec 014, J-184, pedido de Jefferson del 2026-12-11).

## [0.12.2] - 2026-12-11

### Cambiado

- La cabecera de las pantallas con sesión y la pestaña del navegador dicen solo «ABET ULIMA», sin «, carga del R-17». La tarjeta de Ingreso sigue con la sigla «ABET» y la frase «Carga del R-17» (spec 014, J-183, pedido de Jefferson del 2026-12-11).

## [0.12.1] - 2026-12-11

### Cambiado

- En P4, lo que mide cada PI en «Análisis por indicador» va como subtítulo, con el rótulo «Qué mide el PI 4.1» encima de la descripción y la descripción en letra más grande que el hallazgo, para que se note de qué trata el PI (spec 021, J-182).
- En P4, cuando los resultados son provisionales, las cifras de cada PI dicen el motivo con el mismo texto que la tabla, por ejemplo «Resultados provisionales. Las reglas de la carrera aún no están aprobadas.», en lugar de «Resultados provisionales.» solo (spec 021, AD-327).

## [0.12.0] - 2026-12-11

### Agregado

- En P4, «Análisis por indicador» dice bajo el título de cada PI qué mide, con el texto del catálogo de la carrera que envía la ruta 13 desde la versión 0.11.1 del Back. Con un Back anterior el análisis queda como antes (spec 021, US-240).
- En P4, con dos PI o más, «Análisis por indicador» muestra una pestaña por PI con su estado escrito («Pendiente», «Completo», «Muy largo» o «Sin dato») y las cifras del PI junto a sus campos, así que ya no hace falta bajar por todos los PI para declarar. Con un solo PI no hay pestañas (spec 021, US-243, US-244 y US-247).

### Cambiado

- P1 (Ingreso) pasa a una tarjeta blanca centrada, como el ingreso de IQBF: logo de la ULima, una línea y la sigla «ABET», la frase «Carga del R-17», una franja naranja de lado a lado, los campos «Correo institucional» y «Contraseña» con su rótulo encima, un botón «Mostrar» para ver la contraseña y el botón «Ingresar» a todo el ancho. P1 ya no lleva la cabecera común ni el borde naranja de la página. No se agrega «¿Olvidó su contraseña?» porque la recuperación por correo (US-20) sigue pendiente (enmienda del 2026-12-10 de la spec 014, US-288).
- En P4, «Cómo va su sección» cambia la tarjeta de cuadritos de cada PI por la tarjeta del logro de P6, con el logro sobre los calificados, si llegó a la meta con las mismas palabras de su fila en la tabla, cuántos alumnos le faltaron, el instrumento, la barra con la marca de la meta y el reparto por nivel. Debajo sigue la tabla «Niveles y semáforo por PI», y mientras carga, la página reserva el lugar de tres tarjetas y de la tabla para no saltar (spec 021, J-181, pedido de Jefferson del 2026-12-11).
- P2 a P7 y «Activar cuenta» vuelven a centrar su columna en la ventana, que desde la 0.10.1 quedaba pegada a la izquierda (spec 021, J-162).

### Corregido

- Las barras del logro y del reparto por nivel de P6 conservan sus colores con el alto contraste de Windows (spec 021, J-181).

## [0.11.0] - 2026-12-10

### Agregado

- P8 escribe, debajo del lienzo, la leyenda «Competencias y Student Outcomes» con el SO de cada competencia que ofrece el segmentador «Competencia». Sin los datos nuevos de la ruta 28 no se muestra (enmienda del 2026-12-10 de la spec 011).

### Corregido

- En P8, la caja del PI muestra enteros los mosaicos de un curso con 6 o 9 PI, que antes quedaban cortados, y la de PROFESOR es más baja. Las demás cajas del lienzo no se mueven (enmienda del 2026-12-10 de la spec 011).
- El esqueleto de P2 «Mis secciones» del profesor reserva el mismo alto que la tarjeta también entre 391 y 639 px, donde quedaba hasta 116 px más alto, así que la página ya no salta al llegar las secciones (spec 019, US-195, y hallazgo O2 de la spec 020).

## [0.10.1] - 2026-12-10

### Corregido

- El logo, el menú y el título ya no se mueven al pasar de una pantalla a otra. La cabecera y el contenedor miden hasta 1920 px en todas las pantallas, P8 a P10 usan todo ese ancho y las demás van en una columna alineada a la izquierda (spec 011, enmienda del 2026-12-10).

## [0.10.0] - 2026-12-10

### Cambiado

- Los textos de P2 a P10, de la franja provisional, de la tarjeta de la meta, de las leyendas, de la Constancia y de los avisos se reescriben con construcciones de los documentos de la ULima o con una edición mínima, sin señales de redacción generada (spec 020, US-220 a US-233). La franja ya no lleva el código del conjunto de reglas ni la orden de no usar, P6 se llama «Mis logros por Student Outcome (SO)» y los botones que abren el resultado de una carga dicen «Ver resultado».
- La frase de alumnos de P4 y P6 sale solo cuando a la sección le faltan alumnos para llegar a la meta, y la rejilla depende solo de sus cuadritos (spec 020, J-154 y AD-300).

## [0.9.0] - 2026-12-10

### Agregado

- P2 «Mis secciones», P5 «Mis cargas», P6 «Mis logros» y P7 «Avance del registro» recuerdan en la memoria de la pestaña lo que ya mostraron, lo dibujan al volver y lo revalidan sin aviso. Lo recordado se olvida al salir, con el 401, con cada escritura, tras 10 minutos y al volver a la pestaña después de tenerla oculta, y nunca llega al almacenamiento del navegador (spec 019, US-192 y US-193).
- Tras la llegada, las otras pantallas de lista del menú se piden en segundo plano, una vez por época y periodo, sin P8 a P10 (spec 019, US-194).
- El esqueleto de lista con la forma de las tarjetas de P2, P5, P6 y P7 reemplaza a «Cargando secciones», con su texto de espera para el lector de pantalla y visible con colores forzados (spec 019, US-195 y US-196).

### Cambiado

- Al abrir la aplicación, la sesión, los periodos y los datos de la pantalla del fragmento se piden a la vez y no uno tras otro (spec 019, US-190 y US-191).

## [0.8.0] - 2026-12-09

### Agregado

- P9 «Histórico por profesor» y P10 «Competencias por nivel» para la coordinación, como las páginas 2 y 3 del tablero de Power BI de la coordinación de Ambiental, con la posición y el tamaño de cada visual del `.pbix` en un lienzo de 1920 por 1080, sus segmentadores, los gráficos de área, de líneas, de barras apiladas y de barras al 100 %, la tabla de P10 con formato condicional, los botones del menú y las direcciones `#/historico?asignatura=` y `#/competencias` (spec 011, US-180 a US-183, enmienda del 2026-12-09).
- El servicio de la ruta 28 `GET /api/tablero` con las medidas del `.pbix` calculadas en el navegador (`src/servicios/tablero.ts` y `tablero_vistas.ts`), el filtrado cruzado entre segmentadores (`segmentadores.ts`) y la memoria de lo elegido en cada pantalla mientras la sesión sigue abierta, sin el almacenamiento del navegador (`memoria_tablero.ts`, AD-242).
- Los componentes del lienzo en `src/componentes/tablero/`, con el segmentador de mosaicos que reparte su caja como el segmentador de botones de Power BI (hasta tres columnas y tres filas a la vista), y la página de diseño `design-system/abet-ulima/pages/tableros.md` con la medida de cada caja.
- Las pruebas del tablero con Vitest (`tests/tablero/`) y con Playwright, que suman el humo `e2e/humo_tablero.spec.ts` contra `scripts/api_local.sh` del Back, `e2e/tablero_segmentadores.spec.ts` y, en `e2e/visual.spec.ts`, la torta y la rejilla de mosaicos del lienzo fijo a 1920 px.

### Cambiado

- P8 «Resumen del curso» pasa a ser la página 1 del tablero de Power BI, con sus segmentadores, las tarjetas de profesores y de promedio, las columnas, la torta, la tabla y la barra al 100 % y los nombres de los profesores (excepción de D-57 y BR-RESULTADOS-10), y lee la ruta 28 en vez de `GET /api/resumen-curso` y `GET /api/resumen-curso/cursos`. Las descargas del R-17 y del R-18 del curso no cambian (spec 011, enmienda del 2026-12-09).
- ADR-011, nuevo, fija la lectura única de la ruta 28 para P8, P9 y P10, ADR-010 registra que P8 deja la barra de dos tramos por la torta del tablero y lee la ruta 28 en lugar de la 20, y el contrato (sección 17) y sus índices retiran las rutas 23 a 25 de la spec 011, que no llegaron a publicarse.
- La prueba de identidad visual de la spec 014 admite el borde izquierdo de 3 px en tinta de la tabla del tablero, que marca sin depender del color las celdas debajo de la meta y del tramo bajo.

### Corregido

- El ingreso espera a que terminen el GET de arranque y el «Salir» en curso antes de enviar su POST, como máximo 8 s, y al vencer el tope aborta solo esas peticiones y deja registradas las que llegan durante la espera, para que una respuesta tardía no borre las cookies del ingreso nuevo (spec 011, revisión).
- Un 401 tardío de una petición iniciada con una sesión anterior ya no cierra la sesión nueva, un GET de arranque descartado ya no silencia un 401 vigente en desarrollo y un cierre de sesión pendiente ya no devuelve a P1 a quien volvió a ingresar (spec 011, revisión).

## [0.7.0] - 2026-12-09

### Agregado

- Spec 018 del Back, activación de la cuenta por enlace personal de un solo uso. La pantalla P11 «Activar cuenta» (`src/pantallas/ActivarCuenta.tsx`) lee `#/activar/<token>`, quita el token de la barra antes de cualquier petición, consulta el enlace con la ruta 26 y activa la cuenta con la ruta 27, con la contraseña que escribe el profesor y su repetición. Muestra los estados comprobando, enlace vigente, enlace que no sirve, falla de red y sin token, y el 410 no dice por qué el enlace no sirve. El token no entra a `history.state` ni al almacenamiento, y `App.tsx` lo lee también con cada `hashchange`.
- Humo `activacion` de Playwright contra la API local del Back, con el ayudante `e2e/humo_activacion_local.ts`, y la sección de P11 en `design-system/abet-ulima/MASTER.md`.
- Licencia MIT en `LICENSE`. El código del repositorio, que ya era público, puede reutilizarse con esa licencia.

### Cambiado

- La línea de orientación de P1 dice «Si recibió un enlace para activar su cuenta, ábralo desde ese correo. Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.» (D-85), y la guía de Ambiental explica la activación.

### Seguridad

- `vercel.json` suma, para toda ruta, `Referrer-Policy: no-referrer`, una defensa barata porque el fragmento con el token no viaja en el `Referer` por norma, y `Content-Security-Policy: frame-ancestors 'none'`, que impide cargar las pantallas dentro de otra página (AD-226).

## [0.6.0] - 2026-12-09

### Agregado

- Humo de la clasificación y de la síntesis (spec 017, US-156, T056 y T066). `e2e/humo.spec.ts` suma un bloque que corre solo con `HUMO_017=1` contra la API local del Back, con `EXIGIR_CLASIFICACION` en 0 y en 1. El profesor inventado de la 410 clasifica los tres PI y declara, con la exigencia encendida un PI sin clasificar deja «Guardar declaración» deshabilitado sin enviar nada, y la coordinación inventada descarga el R-18 y lee los conteos de «Síntesis por PI». `e2e/comun.ts` suma `guardaDeLocalhost()`, que corta el humo antes de abrir el navegador si `URL_FRONT` o `URL_API` no son de esta máquina, y `conteosDeSintesis()`, que lee el cuadro de conteos de un PI por sus rótulos.

## [0.5.0] - 2026-12-08

### Agregado

- P4 «Análisis por indicador» clasifica la causa y la acción de cada PI con las cuatro categorías de la ruta 14 (spec 017). Cada campo trae un grupo de casillas con solo su nombre y, bajo su leyenda, un disclosure «Ver qué cubre cada categoría» cerrado con la ayuda de las cuatro, que cada casilla enlaza con aria-describedby, el guardado automático envía las listas con el texto, «Guardar declaración» exige al menos una categoría en cada campo y un texto dice qué falta, y la declaración vigente muestra insignias con el nombre de la categoría y «Sin clasificar» con el aviso «Su declaración no tiene clasificación. Clasifique y declare de nuevo.». Con un Back anterior, sin la clave `categorias`, P4 queda como antes.
- Los humos que declaran marcan una categoría en cada campo con `clasificarTodo()` de `e2e/comun.ts`, y la API simulada de `e2e/api_simulada.ts` trae el catálogo, las listas y el 422 de la clasificación.
- Las guías de Ambiental y de Química explican la clasificación, la regla de declarar, la declaración anterior sin clasificar y el 422, y la de Química suma el paso de declarar el análisis con su tabla de mensajes.

### Corregido

- El mensaje «Guardando…» de P4 reserva el alto de una línea, porque al salir de un campo empujaba los controles de abajo entre el mousedown y el mouseup y el clic siguiente se perdía.

### Documentación

- El contrato del Front suma la sección 20, con las categorías de la causa y de la acción de las rutas 14 a 16 de la spec 017 del Back, como propuesta antes de su código.

## [0.4.5] - 2026-12-08

### Corregido

- P4 «Análisis por indicador» cuenta los caracteres de cada campo y bloquea el guardado contra el `tope_por_campo` de la ruta 14, que baja a 561 con seis PI y a 748 con cinco, y con menos de 800 explica en una línea cuántos indicadores hay y que cada salto de línea ocupa un renglón. Sin el campo cuenta contra 800. El contrato (13.3 y 13.5), la arquitectura del Front, el MASTER.md y la guía de Ambiental lo dicen.
- La guía de Ambiental 2026-2 describe la exportación CSV, la validación de columnas y filas, la confirmación de sección, el reemplazo de una carga y la declaración para descargar el R-17 en la versión 0.4.4.

## [0.4.4] - 2026-12-07

### Corregido

- `docs/03-api/contrato.md`, `docs/01-arquitectura/frontend.md` y la guía de Química dicen que la coordinación sube una carga nueva en la sección que dicta (spec 016, BR-ACCESO-17) y que el 422 del R-17 sale por más de seis PI, y el mensaje de COLUMNA_CODIGO_AUSENTE del contrato lleva el nombre en español.
- La guía del profesor de Ambiental dice que el plan de la sección 410 tiene seis PI (4.1, 4.2, 4.3, 5.1, 5.2 y 5.3) y que el 4.3 entra al plan de 450002 con esta versión, y los textos que daban el tope del R-17 en cinco PI (la guía de Química, `docs/01-arquitectura/frontend.md` y dos comentarios de `src/servicios/`) lo dan en seis, como el Back (spec 016).
- Los textos de «Antes de subir» (P3) y de «Qué corregir» (P4) que nombran la columna Username o Student ID dicen también su nombre en español, «Username (Nombre de usuario si Blackboard está en español)» y «Username o Student ID (Nombre de usuario o ID de estudiante si Blackboard está en español)», porque el Back lee el export de Blackboard en español (spec 016).
- `docs/01-arquitectura/frontend.md` ya no dice que la coordinación del curso no ve «Subir export»: lo ve en las secciones que dicta, según `puede_subir`.
- El consejo de SECCION_NO_COINCIDE de P4 para la coordinación ya no manda al profesor a quien dicta la sección. Dice «Exporte el Centro de calificaciones de esa sección y súbalo. Si la sección no es suya, pida a su profesor que lo suba.», que sirve a la coordinación que dicta y a la que no (revisión de la spec 016).

### Agregado

- La guía de Ambiental suma «4.1 Calificar con las rúbricas de una fila por PI»: el paquete de rúbricas de cada curso, la importación por «Importar contenido del curso» (probada en el Blackboard Ultra de staging con los cuatro paquetes y sus 15 rúbricas), el nombre `ABET SO<PI>` de cada actividad sin palabras después del PI, la calificación con «Crear intento» y la descarga del libro completo.
- `docs/capacitacion/guia_ambiental.md` suma la sección «De la rúbrica a las columnas», con los cuatro niveles de la rúbrica y el número que se escribe en cada columna, y las columnas `ABET SO<PI>` de cada curso de 2026-2.
- Contrato de la spec 016 del Back, propuesta pendiente de la aprobación de Jefferson (T014). La sección 19 de `docs/03-api/contrato.md` fija la ruta 22, `GET /api/resumen-curso/r18.xlsx`, el R-18 propuesto de un curso para la coordinación, con su libro de cinco hojas, sus cabeceras y sus errores 401, 403, 422 y 409, y el campo aditivo `puede_subir` de la ruta 4. El índice `docs/specs/api-contracts.md` suma la ruta 22.
- `design-system/abet-ulima/MASTER.md` suma las piezas del botón del R-18 de P8 con su aviso de propuesta y de «Subir export» según `puede_subir` en P2, sin ningún token nuevo (T015).
- P8 «Resumen del curso» ofrece a la coordinación el botón secundario «Descargar el R-18 del curso (propuesta)» (spec 016, US-132). Descarga con `fetch` el libro de la ruta 22 y lo guarda con el nombre de la API o, si no cumple el patrón, con `R018_{asignatura}_{periodo}_PROPUESTA.xlsx`. Mientras el Back lo arma dice «Preparando el R-18…», queda deshabilitado y una región de estado lo anuncia. Un error muestra el `detail` de la API o «El servicio no respondió. Intente de nuevo.», y un aviso aclara que el formato no es la plantilla oficial del R-18 de la carrera.
- P2 pinta «Subir export» según el campo `puede_subir` de la ruta 4 (US-135), así que la coordinación que dicta una sección puede subir su export sin una segunda cuenta. Si la respuesta no trae el campo, P2 decide con el rol, como hasta ahora.

### Cambiado

- P4 dice a la coordinación que dicta la sección «El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.», porque declara el análisis ella misma y no espera a un profesor (T045). Una cuenta de coordinación que solo lee la sección sigue viendo el texto de siempre.

### Pruebas

- Humo de solo lectura del R-18 con la cuenta del Director (spec 016, US-141), `e2e/humo_r18.spec.ts`. Lee HUMO_CORREO_DIRECTOR y HUMO_CLAVE_DIRECTOR, se salta antes de abrir el navegador si falta una y su mensaje nombra la variable y no el correo, apaga la traza, la captura y el video, entra por P1, abre P8 de 450002 del 2026-2 y descarga el R-18 sin ninguna petición de escritura salvo el ingreso. Comprueba que la clave no quedó en `playwright-report/` ni en `test-results/`. La suite automática solo corre el escenario sin variables.
- Pruebas de la spec 016: `tests/spec016/` en Vitest (ruta 22, botón del R-18 de P8, P2 con `puede_subir`, P4 de la coordinación que dicta y variables del humo) y `e2e/r18_en_p8_y_p2.spec.ts` en el navegador a 375 y 1100 px con la API simulada, que suma la cuenta `director_ambiental` y la ruta 22.
- El orden del foco de P8 de `e2e/visual.spec.ts` pasa por «Descargar el R-18 del curso (propuesta)» después del periodo.

## [0.4.3] - 2026-12-07

### Cambiado

- Al abrir el sistema sin sesión, el ingreso sale de inmediato, sin el recuadro «Cargando» ni el salto de «Cargando» al ingreso. Con una sesión abierta, el sistema pide la sesión y los periodos a la vez y muestra la pantalla completa cuando responden, sin texto de espera. Tras ingresar tampoco hay «Cargando» mientras llegan los periodos. Usa la cookie compañera `abet_hay_sesion`, que fija el Back de la misma rama (ADR-004, enmienda del 2026-12-07), así que el Back sale antes o junto con este cambio.

## [0.4.2] - 2026-12-07

### Corregido

- Una carga RECHAZADA con filas aceptadas, la de niveles calificados todos inválidos con filas sin nota (Back 09bc5bc, spec 003, US-36), ahora recibe en P4 el consejo de nivel por fila en «Qué corregir.», con los textos que ya existían, y muestra su tabla de rechazos, sus avisos y «Subir otro archivo».
- Seis arreglos de pantalla de la ronda 2 de revisión (2026-12-07). P3: tras un error, quien corrige el archivo y lo guarda con el mismo nombre ya puede subirlo, porque el campo se vacía al abrir el diálogo y el navegador no rechaza el archivo viejo con «El servicio no respondió. Intente de nuevo.». P8: «N secciones sin carga publicada» cuenta el total menos las publicadas y ya no suma las publicadas sin veredicto, y un curso sin nombre en la ruta 20 no escribe «null» en el subtítulo ni en el selector «Curso». P4: «Subir otro archivo» tras un reemplazo rechazado conserva la carga que se reemplaza y no lleva a la coordinación a un 403; «Atrás» del navegador con texto recién escrito lo guarda antes de salir; y después de declarar, un texto corregido avisa «Tiene cambios sin declarar. El R-17 sale con la declaración anterior hasta que pulse Guardar declaración.».
- Un segundo 401 con P4 retenida ya no desmonta P4: el texto sin guardar de causa y acción sigue bajo el ingreso y vuelve al ingresar el mismo usuario (AD-22). Un 401 tardío después de «Salir» ya no deja en P1 el aviso «La sesión venció…».
- Si la ruta 13 o la 14 falla, P4 ya no dice «El R-17 se habilita cuando registre y declare…», que era falso para una carga declarada. El botón «Descargar R-17» sigue deshabilitado y la alerta de error explica.

- «Preparando R-17…» de P4 ahora llega al lector de pantalla por una región `aria-live` que siempre existe, como la del .zip de P7 pero sin `role="status"`, que P4 ya usa en sus avisos, y el enlace deja `aria-busy`, que le permitía al lector callar el cambio. Mientras se arma el libro, el enlace se ve como el botón deshabilitado del sistema (fondo gris, texto `tinta-suave` y cursor de no permitido) en vez de seguir con el color institucional. Lo encontró la revisión de los cambios de pantalla de la 0.4.1 con `ui-con-nombre`, `ui-ux-pro-max` y el `MASTER.md`.

### Pruebas

- Las pruebas e2e se ponen al día con el producto, sin tocar `src/`. `e2e/humo.spec.ts` espera en B29 y B34 del R-17 el formato actual («PI 5.1 · Oportunidad de mejora» y el texto en la línea siguiente). `e2e/humo_csv.spec.ts` declara el análisis por indicador antes de descargar el R-17, acepta la pregunta de reemplazo de la sección 410 y se salta el caso de docente411 si el archivo de contraseñas no la trae. `playwright.config.ts` corre `humo_csv` después de `humo` (proyectos con dependencia), porque los dos suben a la sección 410. `e2e/comun.ts` busca los exports en `ABET-ULIMA-Back/tests/datos_inventados`, también desde una copia en `wt/`.

## [0.4.1] - 2026-12-06

### Cambiado

- Guía del profesor de Ambiental al flujo de 0.4.0 y arreglos de pantalla para la sección 410 (spec 013). «Descargar R-17» de P4 se pide con fetch y un error, como el 422 de una sección que no cabe en la plantilla, se dice dentro de la pantalla sin salir de la aplicación. «Antes de subir» de P3 trae el nombre exacto de la columna, el tipo puntos con 4 puntos y la celda vacía en lugar de 0, y ya no dice que otro puntaje máximo solo deja un aviso. El consejo de una carga sin filas aceptadas ya no remite a la Oficina de Calidad, el mensaje de la protección de despliegues ya no habla de entorno de pruebas, P1 dice a quién escribir sin contraseña y el filtro de P7 conserva las secciones publicadas sin R-17 listo.

- El 422 del R-17 de P4 ya no nombra un tope de 142 mediciones, porque el Back amplía la tabla del R-17 y el 422 queda solo para un plan de más de cinco PI. Dice «El R-17 de esta sección no cabe en la plantilla.» y, al profesor, «Escriba a la coordinación de su carrera.». Mientras se arma el libro, el enlace «Descargar R-17» dice «Preparando R-17…» y lleva `aria-busy` y `aria-disabled`. La guía de Ambiental cita completa la línea de «Antes de subir» de la sección 410, dice los rótulos de la declaración de un PI que llegó a la meta y quita la mención del tope y del rótulo que solo era un `aria-label`.

### Agregado

- Guía del profesor de Ambiental de la spec 013 del Back (US-118), en `docs/capacitacion/guia_ambiental.md`, con su prueba en Vitest y el humo `e2e/humo_ambiental.spec.ts`, que sube un export inventado, declara y descarga el R-17 PROVISIONAL.

### Corregido

- El humo de Química (`e2e/humo_quimica.spec.ts`) declara causa y acción por PI antes de cada descarga del R-17 por la regla J-32 de la spec 005. El 2026-11-25 da 11 de 11 contra la API local y `humo_resumen` 2 de 2.

## [0.4.0] - 2026-12-06

### Agregado

- Construcción de la spec 015 del Back en el Front (US-125 a US-128, T031 a T041). En P4, «Cómo va su sección» sube antes de «Rechazos» y abre con la leyenda de la rejilla, el aviso de los alumnos y las filas rechazadas, y una tarjeta por PI con el estado («Llegó a la meta de 80 %»), la cifra de alumnos en el nivel esperado, la frase de cuántos alumnos le faltaron o le sobraron a la meta y un cuadrito por alumno calificado, con la marca de la meta en el hueco a la derecha del cuadrito que la cumple y sin dibujo desde 61 calificados. Las tarjetas dependen solo de la ruta 13, con su esqueleto, y el análisis por indicador sigue con la ruta 14. En P6, la misma frase va debajo de la línea de cada PI. Un Back anterior sin las claves nuevas deja P4 y P6 como antes. `design-system/abet-ulima/MASTER.md` nace desde ADR-013, sin cambiar tokens.
- Front de la spec 012 (T011, T012, T030, T031, T040 sin capturas y T050). El contrato suma la §18 con la ruta 19 y el campo `r17` de la ruta 17, ADR-012 fija que el .zip se arma en el Back, P7 «Avance del registro del curso» muestra por curso cuántas secciones tienen el R-17 listo, el motivo de las demás, el botón «Descargar los R-17 del curso (.zip)», las instrucciones para subirlo con «Cargar paquete ZIP» y la franja de provisionales, y la guía de la coordinación suma la descarga y la subida. `e2e/humo_zip.spec.ts` prueba la descarga de punta a punta en local con datos inventados.
- P8 «Resumen del curso» de la spec 009 (US-92 y US-93, T030 a T033), solo para la coordinación. Muestra por PI las cifras del curso de la ruta 20 (alumnos en el nivel esperado o superior, promedio de calificación, secciones en la meta y sin carga publicada, y alumnos sin evidencia), una barra de dos tramos con su leyenda, una tabla por sección en orden de número con su barra y la línea de la meta, la franja de cifras provisionales y el selector de curso con la ruta 21. Sin profesores, sin torta y sin biblioteca de gráficos. El menú de la coordinación suma «Resumen del curso», cada curso de P7 ofrece «Ver el resumen del curso» y el fragmento `#/resumen` abre P8. `e2e/visual.spec.ts` prueba P8 a 375 y a 1100 px y con teclado, y `e2e/humo_resumen.spec.ts` queda escrito y sin correr hasta que Jefferson ponga las contraseñas de la vista previa.
- Cierre de la spec 009 en el Front (T040). La corrida del 2026-11-25 da `npm run build` y `npx tsc --noEmit` sin errores, `npm test` con 28 archivos y 420 pruebas aprobadas y 1 `todo`, `npx playwright test e2e/visual.spec.ts` con 12 passed y `bash scripts/preflight.sh` sin fallas. La prueba de humo de P8 sigue sin correr hasta que Jefferson ponga las contraseñas de la vista previa, y el cruce de historias, escenarios y pruebas está en `specs/009-resumen-del-curso/audit.md` del Back.
- ADR-008 señala su enmienda parcial por ADR-010, y `docs/01-arquitectura/frontend.md`, `docs/specs/feature-index.md` y `docs/specs/api-contracts.md` suman P8 y BR-RESULTADOS-12 a BR-RESULTADOS-15.
- Contrato de la spec 010 del Back en `docs/03-api/contrato.md` (T011), con D10 del R-17 llena con los profesores asignados y sin ruta ni JSON nuevo (AD-76), y prueba de humo de D10 en `e2e/humo_quimica.spec.ts` (T040), que lee D10 del R-17 de la 701 y exige «Profesor Inventado Setecientos Uno» y ningún otro nombre en las demás celdas. La prueba está escrita y se corre contra la vista previa cuando la construcción de la 010 esté desplegada. El 2026-11-25 `npm run build`, `npx tsc --noEmit` y `npm test` dan 378 pruebas aprobadas y 1 pendiente, y `preflight.sh` pasa sin fallas.
- Cierre de la spec 005 en el Front (T050). La corrida del 2026-11-24 da `npm run build` y `npx tsc --noEmit` sin errores, `npm test` con 26 archivos y 378 pruebas aprobadas y 1 `todo`, y la prueba de humo de `e2e/humo.spec.ts` (T046) con 5 passed contra la API local del Back y Vite, que recorre el R-17 deshabilitado sin declaración, la declaración del análisis por indicador de la 410 y la descarga del R-17. `e2e/visual.spec.ts` da 10 passed a 375 px. T046 contra la vista previa de `develop` espera el despliegue del Back (T062). El cruce de historias, escenarios y pruebas está en `specs/005-oportunidades-de-mejora/audit.md` del Back.
- Prueba de humo de la spec 005 (T046) en `e2e/humo.spec.ts`, escrita y sin correr hasta el despliegue del Back (T062). La carga con error deja el R-17 deshabilitado y con 409, el reemplazo con el export correcto ve los tres PI en rojo, escribe la causa y la acción de cada uno, declara y descarga un R-17 con un párrafo por PI en B29 y B34, y P6 lleva a P4. `e2e/visual.spec.ts` revisa a 375 px también «Cómo va su sección» y «Análisis por indicador», con las rutas 13 y 14 de la carga 31 en `e2e/api_simulada.ts`.
- Navegación con el fragmento de la dirección de la spec 005 (US-52, T044) en `src/App.tsx`, con `pushState`, `replaceState` tras la subida y al salir, `popstate` y `hashchange`, la marca del ingreso en `history.state` y «Subir otro archivo» en P4 de una subida RECHAZADA. El 401 durante el guardado deja P4 oculta bajo el ingreso con su texto y el mismo usuario la recupera con el guardado reintentado (T045). P2 y P5 dejan de ofrecer «Descargar R-17» y P6 ofrece «Ver la carga de la sección N de A», que abre P4 (T043).
- P4 de la spec 005 (T041, T042, T043 y T047 en P4). «Cómo va su sección» con la tabla de niveles del R-17, la luz con `aria-hidden` y el estado en texto, la barra del logro, la leyenda y la franja provisional de la ruta 13. «Análisis por indicador» con un bloque por PI, su hallazgo y los rótulos de la OM o la BP, el conteo de 800 puntos de código, el guardado automático (2,5 s, máximo de 15 s, al salir del campo y en `pagehide`), el 409 de dos pestañas, el 422 sin bucle, la marca «Propuesta», la vista del coordinador, la herencia y «Llevar el texto a la carga N». El R-17 se ofrece solo con la declaración o ante el 404 de un Back anterior.
- Servicios y tipos de las rutas 13 a 16 de la spec 005 (T040) en `src/servicios/api.ts` y `tipos.ts`, con `obtenerIndicadores`, `obtenerMejora`, `guardarBorrador` (con `keepalive` para `pagehide` y el cuerpo cerrado a las claves del contrato) y `declarar`, y el borrador y la carga nueva de los 409 en `ErrorApi`.
- Contrato definitivo de la spec 005 del Back (T011) en la sección 13 de `docs/03-api/contrato.md`, con las rutas 13 a 16 en la tabla de la sección 2 y en la comprobación de la sección 10, y la enmienda de ADR-009 a ADR-005 y a ADR-008.
- Humo de punta a punta de Química General de la spec 008 (T053) en `e2e/humo_quimica.spec.ts`, con los escenarios `@playwright` de US-85 y US-87, las guardas de `e2e/guardas_quimica.ts`, que lo detienen sobre la siembra de la capacitación o sobre una 701 ya publicada, y `scripts/humo_quimica.sh`, que borra los resultados y el archivo de contraseñas al terminar.
- Reglas de privacidad de US-88 de la spec 008 (T052) en `scripts/preflight.sh`, iguales a las del Back: el correo prohibido por su huella en `HUELLAS_CORREOS_PROHIBIDOS`, los códigos de ocho cifras en las líneas agregadas con la lista cerrada `CODIGOS_DE_PRUEBA`, las capturas de Playwright, la tabla maestra por su encabezado y las tarjetas de profesor, con `--historial` para barrer develop, main y HEAD.
- Guía de la capacitación de Química General en Industrial (US-87 de la spec 008, T049) en `docs/capacitacion/guia_quimica.md`, por rol y en el orden de las pantallas, con «Fecha por confirmar», el ejercicio de error con un archivo inventado y solo correos de ejemplo, y la prueba `tests/spec008/guia_y_privacidad.test.ts`, que coteja cada texto entre comillas latinas con `src/` y con los mensajes del contrato.
- Escenarios `@playwright` de US-82 de la spec 008 (T048) en `e2e/visual.spec.ts`, con la API simulada de `e2e/api_simulada.ts` y su propio Vite, que prueban a 375 y a 1100 px que Ingreso y P2 a P7 no se desplazan de lado, que cada control mide al menos 24 por 24 px, el foco visible en el orden de lectura de P3, el menú con teclado y la tabla de rechazos dentro de su región. La casilla del filtro de P7 pasa de 16 a 24 px.
- Barra del logro de P6 con su aria-label, que dice el porcentaje, la meta y el resultado en palabras (US-78 de la spec 008, T045), y el sistema visual de la spec 008 en Ingreso, P3, P4, P5 y P6, que usan solo los tokens de `@theme` (US-81, T045).
- P7 «Avance del registro» para la coordinación (US-65 de la spec 007 y US-79 de la spec 008, T046), con el resumen de secciones con carga publicada, las filas agrupadas por asignatura con la etapa en texto, el filtro «Mostrar solo las secciones que faltan», «Ver la carga» hacia P4, el título «Avance del registro del curso» para la coordinación del curso y `pantallaDeLlegada()`, que lleva a la coordinación a P7 al ingresar.
- «Qué corregir» de P4 para las filas rechazadas y el aviso del puntaje máximo (US-77 de la spec 008, T044), con un consejo por motivo RECHAZA_FILA en una carga publicada, el consejo del aviso PUNTAJE_MAXIMO_DISTINTO arriba con role="status", la remisión a «Reemplazar carga» de Cargas sin botón en P4 (J-53) y el texto de la carga sin filas aceptadas que ya no dice «Corrija en Blackboard».
- Sistema visual común de la spec 008 (US-81, T040 y T041), con tokens de color, fuentes del sistema y espaciado en `@theme`, la prueba de contraste AA de cada par, la espera que no anima con movimiento reducido y P2 con el camino de cada sección, el paso actual marcado con texto y `aria-current="step"` y «Ver resultado» como botón principal de una sección publicada.
- Periodo elegido en la cabecera (US-73 de la spec 008, T042), con «Periodo 2026-1» o el selector «Periodo» según la ruta 18, P2, P5 y P6 que piden sus rutas con ese periodo y el estado solo en memoria, y rótulos de la coordinación del curso por `alcance.tipo` (US-71, T043), como «Secciones del curso» y «Ver los logros por SO del curso».
- Contrato definitivo de la spec 008 del Back (T011) en la sección 15 de `docs/03-api/contrato.md`, con las rutas 17 y 18 sin la marca (propuesta) en la sección 2, su suma a la sección 10 con la carpeta de la spec 008 en la comprobación de mensajes y la sección 12 de `docs/01-arquitectura/frontend.md` definitiva.
- Contrato propuesto de la spec 008 del Back en la sección 15 de `docs/03-api/contrato.md`, con la ruta 18 de periodos, el campo `alcance` de la sesión, el periodo de la ruta 8, la ruta 17 con el alcance del curso y el campo condicional `agregados` de la ruta 12, las rutas 17 y 18 marcadas (propuesta) en la tabla de la sección 2 y la sección 12 de `docs/01-arquitectura/frontend.md`.

### Cambiado

- Identidad visual de la Universidad de Lima de la spec 014 del Back (US-119 a US-123, ADR-013). Los tokens de `@theme` toman la paleta de la universidad con el token nuevo `marca` (#FF5117), que solo decora, y el botón principal pasa a #C93C0C con texto blanco. La letra nombra DIN Next LT Pro y Bahnschrift sin descargar fuentes (J-59 y J-88). El encabezado es blanco y de ancho completo, con el logo oficial saneado en `public/logo-ulima.svg`, el nombre del sistema y el menú en mayúsculas por CSS y la pantalla actual subrayada en naranja, y la página lleva una franja naranja como borde. Los títulos de cada pantalla y las cabeceras de tabla van en mayúsculas por CSS, los botones en minúscula normal con negrita, los mensajes y las tarjetas de estado con un borde completo, y la línea de la meta de P6 y P8 con un contorno blanco. Los colores de los datos, el paso actual y los textos no cambian, y `src/pantallas/Avance.tsx` tampoco. `tests/spec014/identidad_visual.test.tsx` y `e2e/identidad_ulima.spec.ts` prueban los 21 escenarios.

### Corregido

- La tabla «Cómo va su sección» de P4 tras la spec 014. La barra del logro vuelve al azul de los datos con el token nuevo `dato` (#1E3A8A, el del tramo del curso de P8) en lugar del naranja del botón (J-92), y la tabla cabe entera a 1100 px, con la barra, la meta y el estado a la vista, porque sus cabeceras bajan de línea y sus celdas tienen menos relleno.
- Verificación de los avisos de SonarCloud del PR #39. El enlace del R-17 de P2, P4, P5 y P6 sale solo con un `carga_id` entero positivo, bajo `/api/cargas/`, y no aparece con otro valor, y una prueba directa de `conConsulta` falla si la consulta deja de codificarse con `URLSearchParams`.
- Avisos de SonarCloud del PR #39. Cada ruta de la API sale con un periodo AAAA-C, un identificador entero positivo y la consulta codificada con `URLSearchParams`, o el pedido no sale, así que ningún valor cambia la ruta ni el host (S8476). La guarda del humo de Química ordena con `localeCompare` (S2871), el contraste usa `Number.parseInt` (S7773), la cadena de la ruta 18 queda marcada con `void` (S9383) y el `tabIndex` de la región de rechazos queda con su razón, porque WebKit no enfoca solo un desplazable (S6845).
- Revisión del segundo bloque del Front de la spec 008. Una prueba cubre el singular de P7, «1 de 1 sección con carga publicada.», la flecha de la prueba visual de P4 se repite hasta desplazar la región, Vitest sube su tope a 30 s y findBy espera hasta 10 s con la máquina cargada, la sección 14 del contrato da la ruta 17 por construida y sin el campo `profesores` y la guía ofrece «Ver la carga» solo con la carga publicada.
- Regla de la tabla maestra de `scripts/preflight.sh` igual a la del Back (cierre del segundo bloque de la spec 008, FR-022). En un texto lee las primeras 20 líneas no vacías, sin el BOM y sin nulos, así que un export con una línea de título antes del encabezado ya no pasa sin aviso, y `scripts/probar_preflight.sh` suma sus tres casos.
- Al ingresar, la coordinación del curso recibe sus rótulos sin recargar la página, porque P1 lee la ruta 2 con el alcance después de la ruta 1 (spec 008, T053).
- Revisión del Front de la spec 008. La prueba de la ruta 18 caída comprueba que se pide la ruta 18, la prueba de contraste recorre las clases de `src` y suma el par tinta sobre pendiente-fondo, la prueba de recursos exige la construcción en `dist/` y la CI construye antes de probar, la sección 1 del contrato trae el mensaje de arranque nuevo del Back y `.gitignore` ignora `node_modules` también como enlace.

## [0.3.0] - 2026-11-23

### Agregado

- Etapa A de la spec 007 en las pantallas: P2 dice el estado y el siguiente paso de cada sección, también la última carga rechazada (US-59); P3 muestra «Antes de subir» con los nombres de columna de la sección (US-60); P4 de una carga rechazada da «Qué corregir» (US-61); P4 dice «Esta carga no tiene R-17.» y P3 avisa qué pasa con un reemplazo rechazado (US-62); y un menú con la pantalla actual marcada y rótulos por rol (US-63).
- La documentación del sistema suma la propuesta de la spec 007 del Back: P2 a P4 con el siguiente paso, «Antes de subir» y «Qué corregir», rótulos por rol, la ruta 17 y P7 «Avance del registro» de la coordinación, en borrador para la aprobación de Jefferson.

## [0.2.0] - 2026-11-23

### Agregado

- Documentación del sistema de la spec 005 del Back, las oportunidades de mejora en la carga, aprobada por Jefferson en el chat el 2026-11-18. Son ADR-009, las rutas 13 a 16 en la sección 13 de `docs/03-api/contrato.md` y en `docs/specs/api-contracts.md`, P4 con el semáforo, el formulario de causas y acciones y la navegación con el botón atrás en la sección 10 de `docs/01-arquitectura/frontend.md` y la fila `mejora` de `docs/specs/feature-index.md`. Ningún código cambia.
- P6 «Mis logros por SO» con los logros de cada PI de las secciones del usuario agrupados por SO, la barra de cada fila en HTML con `aria-hidden` y la meta marcada con una línea y con texto, el reparto por nivel, la marca provisional por sección, el R-17 de cada sección publicada y lo que no se mide escrito con texto. La abre el enlace «Ver mis logros por SO» de la cabecera y de P4, o «Ver los logros por SO de la carrera» para el coordinador (US-37 a US-44 de la spec 004, T040 a T042).
- `obtenerResultados()` en `api.ts` para `GET /api/resultados`, con sus tipos y las cifras con coma decimal de `formato.ts`.
- La prueba de humo `e2e/humo.spec.ts` suma P6, que compara sus cifras con el R-17 de la misma carga de la 410, y comprueba que el profesor ajeno no ve la 410 en su P6 (T043).
- Contrato definitivo de la ruta 12 `GET /api/resultados` de la spec 004 del Back (T011), con sus reglas BR-RESULTADOS-01 a BR-RESULTADOS-11 y BR-ACCESO-10, la sección 3.4 que reserva los porcentajes a la ruta 12, la cuenta de 7 caminos de OpenAPI y la carpeta de la spec 004 en la comprobación de mensajes, y la forma definitiva de P6 en la sección 9 de `docs/01-arquitectura/frontend.md`.
- Documentación del sistema de la spec 004 del Back, los logros del profesor por SO, aprobada por Jefferson en el chat el 2026-11-18. Son ADR-008, la ruta 12 `GET /api/resultados` en la sección 12 de `docs/03-api/contrato.md` y en `docs/specs/api-contracts.md`, la pantalla P6 «Mis logros por SO» en la sección 9 de `docs/01-arquitectura/frontend.md` y la fila `resultados` de `docs/specs/feature-index.md`. Ningún código cambia.
- P5 Cargas, con las secciones del usuario y sus cargas de la más reciente a la más antigua, la marca de la vigente y de la reemplazada, la huella corta, quién sube cada carga, «Ver constancia», «Descargar R-17» y «Reemplazar carga» en la publicada, para el profesor en su sección y el coordinador en cualquiera (US-18 y US-19, T085).
- P3 pregunta «La sección 410 ya tiene una carga publicada. ¿Desea reemplazarla?» ante el 409 con `carga_publicada` y reenvía el archivo con `?reemplaza=`, entra en modo reemplazo desde P5 y muestra el aviso del mismo archivo (US-18).
- P3 muestra la pregunta del 422 con `requiere_confirmacion` y reenvía el archivo con `confirmar_seccion=true` cuando el profesor confirma la sección (US-21).
- P4 muestra a qué carga reemplaza la carga y cuál la reemplaza, y la cabecera suma los botones «Mis secciones» y «Cargas».
- `api.ts` suma `listarCargas()`, las opciones `reemplaza` y `confirmarSeccion` de `subirExport()` y los campos `requiereConfirmacion` y `cargaPublicada` de `ErrorApi`.
- La prueba de humo `e2e/humo.spec.ts` suma el reemplazo en P5 de la carga con el error por el export correcto, con el R-17 guardado con el nombre que fija la API (T087 del Back).

### Cambiado

- El contrato de las rutas 13 a 16 y la pantalla P4 pasan a un registro por indicador, con oportunidades de mejora y buenas prácticas, en borrador para la aprobación de Jefferson.
- Las pantallas ya no muestran «Solo exports con códigos inventados (99000000 a 99999999)», porque D-10 queda decidida el 2026-11-19.
- El contrato precisa que el 200 del mismo archivo de la carga publicada manda aunque `reemplaza` nombre otra carga, porque la huella se busca antes que la carga vigente (BR-CARGA-19).
- El contrato de la API fija la forma definitiva de las rutas del corte 2, con el reemplazo de la carga publicada (`?reemplaza=`), la lista de cargas (`GET /api/cargas`), la confirmación de la sección (`confirmar_seccion=true` y `requiere_confirmacion`), `carga_publicada` en el 409 y `reemplaza_carga_id` y `reemplazada_por` en la constancia (T080 de la spec 001 del Back).
- `docs/05-operacion/entornos-y-despliegue.md` registra la versión 0.1.0 en Production, la decisión J-07 en Hobby y el entrenamiento de IA del equipo de Vercel, que sigue encendido (T079 y T070 de la spec 001 del Back).
- jsdom 30.1.3, vitest 5.0.5, vite 8.3.5 y `@vitejs/plugin-react` 6.2.1, todos con al menos 14 días publicados, en un solo cambio que reemplaza los PR de Dependabot #5, #6, #9 y #12. El bundle de producción sale idéntico al de `develop`.

## [0.1.0] - 2026-11-17

### Cambiado

- `VERSION` pasa a 0.1.0, la versión que ya declaran `package.json` y `package-lock.json` (T076 de la spec 001 del Back).
- P3 admite los tres formatos del export de Blackboard, `.xlsx`, `.csv` y `.xls`, en su selector, su etiqueta y su aviso, sin revisar el tipo, y P4 muestra «Sin hoja (export de texto)» cuando la constancia trae `hoja` nula (spec 003 del Back, US-33 y US-34).
- El contrato documenta los tres formatos, el texto dañado, el tope de 5 000 filas, el nivel «3.00», SIN_CALIFICACIONES, el texto nuevo de la sección sin declarar y `hoja` nula (spec 003, T011).
- Prueba de humo `e2e/humo_csv.spec.ts`, que sube el `.csv` inventado de la 410 y el `.xls` inventado de la 411 (spec 003, T042).
- La prueba de humo de Playwright corre también contra una vista previa de Vercel (T075), con `docente411` en el caso del 403, la clave de omisión de la protección solo en las peticiones del navegador y los resultados en la carpeta de `DIR_RESULTADOS`.
- ADR-001, ADR-002 (ahora `ADR-002-neon-us-east-1-datos-inventados.md`), el contrato, la arquitectura y `entornos-y-despliegue.md` con Neon en us-east-1 y PostgreSQL 18 (J-17), la protección de despliegues del Back y el traslado de `bd/` hecho.
- ADR-006 y arquitectura del Front con Playwright para Node (`e2e/humo.spec.ts`) como prueba de humo.
- Documentación del Front con las pantallas P1 a P4, el enlace al contrato y el estado del 2026-10-30 en el contrato, el índice de funcionalidades y `docs/README.md` (T063).

### Agregado

- `vercel.json` con la región iad1, junto a Neon en us-east-1 (J-17), y la reescritura de `/api/:path*` hacia el Back de Production desde el dominio de Production y hacia el alias de `develop` del Back desde cualquier otro dominio, con su prueba (T072).
- Ramas `main` y `develop` con la configuración de IQBF: `develop` por defecto, PR obligatorio, checks `pruebas` y `flujo`, sin empujes forzados ni borrado (`docs/devops.md`).
- CI con la revisión previa `scripts/preflight.sh` (datos inventados, secretos y memoria) y `release.yml`, que crea el tag y el Release desde este archivo.
- `MEMORIA.md` como memoria de trabajo, `AGENTS.md` con las reglas para personas y agentes, y el hook `pre-commit`.
- Hook `Stop` de Claude Code (`.claude/settings.json`) que no deja terminar un turno con cambios sin registrar en `MEMORIA.md`.
- Documentación del sistema para el MVP «del export de Blackboard al R-17 desde la base»: visión, ADR-001 a ADR-006, pantallas, contrato de la API, entornos y flujo de specs, aprobada por Jefferson en el chat el 2026-10-28.
- Contrato de la API con las reglas BR reales de las specs vivas del Back, alineado con V1_09.
- Contrato y documentos para el profesor con varias secciones de varios cursos, con dos mensajes de BR-CARGA-11 marcados «(propuesta)» y los siete `.feature` del Back.
- Front del corte 1 con Vite, React, TypeScript y Tailwind, las pantallas P1 a P4 (ingreso, mis secciones, subir export y resultado de la carga), `src/servicios/api.ts` como única puerta HTTP, 76 pruebas con Vitest y Testing Library, la prueba de humo con Playwright (`e2e/`, `scripts/e2e.sh`), la regla 7 de `scripts/preflight.sh` y el job de Node en la CI.

### Seguridad

- Job `secretos` con gitleaks 8.30.1 fijado por suma SHA-256, y `.gitleaks.toml`.
- Dependabot para las acciones de GitHub, `.sonarcloud.properties` para SonarQube Cloud y `.snyk` con excepciones que vencen.
- El contrato de `GET /api/cargas/{carga_id}/r17.xlsx` suma `X-Content-Type-Options: nosniff`, que el Back agrega por un hallazgo de SonarQube Cloud (BR-R17-06).
- La CI instala las dependencias con `npm ci --ignore-scripts`, así que ningún paquete corre sus scripts de instalación, por el hallazgo de seguridad que SonarQube Cloud marca en esa línea del PR #3. En `package-lock.json` solo `fsevents`, que se instala únicamente en macOS, trae uno.
