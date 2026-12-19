# Frontend

> **Cambio del 2026-12-10 (spec 020 del Back, textos sin señales de redacción generada, propuesta).** Los textos de las pantallas pasan a los de `textos.md` de la spec y ninguna ruta, clave ni cifra cambia. La franja de P4 y P6 pasa de «Resultados provisionales. Las reglas de la carrera (conjunto R-2026-BORRADOR) aún no están aprobadas. No usar como evidencia oficial.» a «Resultados provisionales. Las reglas de la carrera aún no están aprobadas.». Su variante con reglas aprobadas pasa de «El conjunto de reglas R-PRUEBA-INCOMPLETO está aprobado, pero no define todos los parámetros que usan estos resultados» a «Las reglas de la carrera están aprobadas, pero no definen todos los parámetros que usan estos resultados». La franja de P8 a P10 pierde solo «No usar como evidencia oficial.». El título de P6 pasa de «Mis logros por SO», «Logros por SO de la carrera» y «Logros por SO del curso» a «Mis logros por Student Outcome (SO)», «Logros por Student Outcome (SO) de la carrera» y «Logros por Student Outcome (SO) del curso». La frase de alumnos de la meta pasa de «Le faltó 1 alumno: la meta pedía A.» a «Le faltó 1 alumno para llegar a la meta.» y de «Le faltaron F alumnos: la meta pedía A.» a «Le faltaron F alumnos para llegar a la meta.». Las frases «Pasó la meta por S alumno(s): la meta pedía A.» y «Llegó justo: la meta pedía A y llegaron L.» se quitan, y la frase sale solo cuando a la sección le faltan alumnos. La leyenda de la rejilla pasa de «Lleno, llegó al nivel esperado», «Con borde doble, le faltó para la meta», «Vacío, no llegó» y «Borde grueso, ahí se cumple la meta» a «Alumno que llegó al nivel esperado», «Alumno que a la sección le faltó para llegar a la meta», «Otro alumno que no llegó al nivel esperado» y «Alumno con el que la sección llega a la meta». La leyenda del semáforo pasa de «Verde, el logro alcanza la meta de 80 %. Rojo, todavía no la alcanza.» a «Verde: el logro llega a la meta de 80 %. Rojo: todavía no llega.». La tabla de P4 pasa de «PI», «Logran / calificados» y «% sobre el total» a «Indicador de Desempeño (PI)», «Alumnos que obtuvieron el nivel esperado o más, de los calificados» y «% sobre el total de alumnos». Los botones «Ver constancia» y «Ver la carga» pasan a «Ver resultado», y «Ver la carga de la sección N de A» pasa a «Ver el resultado de la carga de la sección N de A». «Subir otro archivo» pasa a «Subir otro export», y «Falta la declaración del análisis.» pasa a «Declaración pendiente.». Los avisos de P3 llaman nivel al valor de 1 a 4 y nombran el Indicador de Desempeño (PI) en «En Blackboard, una columna por Indicador de Desempeño (PI), con el nombre…».

> **Estado 2026-12-09.** La sección 18 deja escrita la pantalla P11 «Activar cuenta» de la spec 018 del Back, con la lectura del token del fragmento al cargar el módulo, sus estados, el foco, la navegación con reemplazo, el texto nuevo de P1 y las dos cabeceras de `vercel.json`. Se construye con pruebas primero cuando Jefferson apruebe la spec, sobre la sección 21 del contrato y ADR-014. **Estado 2026-12-02.** La sección 15 deja escrito el cambio de P7 de la spec 012 del Back (T012), con el conteo de las secciones con R-17 listo, el motivo de cada una que no lo está, el botón del .zip, las instrucciones de subida y la franja de los provisionales. Se construye con pruebas primero en la rama `feat/012-zip-r17-coordinacion` (T030 y T031 del Back), sobre la sección 18 del contrato y ADR-012. **Estado 2026-11-24.** La sección 10 deja definitiva la parte de P4 de la spec 005 del Back (T011), con «Cómo va su sección», «Análisis por indicador» y el R-17 solo con la declaración, y su código se construye con pruebas primero en la rama `feat/005-oportunidades-de-mejora` (T040 a T047 del Back). **Estado 2026-11-23.** La spec 008 suma el periodo elegido en la cabecera y los rótulos de la coordinación del curso (sección 12), construidos con pruebas primero en la rama `feat/008-ciclo-quimica-industrial` (T042 y T043 del Back), a la espera del código de las rutas 2, 8 y 18 en el Back. **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** La sección 10 cambia P4 de la spec 005 del Back, que reemplaza el formulario único «Análisis del resultado» por la sección «Análisis por indicador», con un bloque por PI rotulado como oportunidad de mejora o buena práctica según el semáforo. **Estado 2026-11-18.** La spec 004 suma P6 «Mis logros por Student Outcome (SO)» (sección 9), con su enlace en la cabecera y en P4, y su prueba de humo pasa en local contra el Back de `feat/004-reportes-docente`, a la espera de su corrida contra la vista previa de `develop` (T071 del Back). **Estado 2026-11-17.** El corte 1 del MVP está construido en `src/` (tareas T040 a T045 del plan, fase 4) con las pantallas P1 a P4. La tarea T085 del corte 2 suma P5, el modo reemplazo de P3 y la confirmación de la sección (US-18, US-19 y US-21), sobre la sección 7 del contrato, y la prueba de humo del reemplazo pasa en local contra el Back del corte 2 desde el 2026-11-18, a la espera de su corrida contra la vista previa de `develop`. El código de acceso por correo de P1 (US-20) sigue pendiente. Este documento describe lo construido. Si el código y el contrato discrepan, manda el contrato (`03-api/contrato.md`), y este documento se corrige en el mismo PR.

El Front es React con Vite, TypeScript y Tailwind, la misma pila de IQBF-ULIMA_Front. No toca datos personales ni la base, así que su elección no cambia el riesgo del sistema. Su regla central viene de `AGENTS.md`, regla 3. Cada pantalla nombra las historias que la justifican, y lo que ninguna historia pide no se muestra.

Los textos entre comillas de esta página salen de los `.feature` de `specs/001-mvp-carga-r17/aceptacion/` del Back cuando un escenario los fija, y en ese caso se copian sin cambios y conservan la marca «(propuesta)» si el `.feature` la lleva. Los que ningún escenario fija son propuestas de la pantalla y llevan esa misma marca. El texto de los avisos de la carga dejó de ser propuesta el 2026-10-29, cuando Jefferson confirmó con una captura de la hoja «Constancia» del R-17 que «estos avisos deberían mostrarse cuando se ha subido el archivo en el frontend». Desde entonces P4 los muestra con el mismo texto del campo `mensaje` que manda la API, el mismo de esa hoja. Otra excepción es el rótulo del piloto, «Solo exports con códigos inventados (99000000 a 99999999)», que no lleva la marca porque lo fijan la constitución del Back (Principio II) y ADR-002, aunque ningún escenario lo nombre.

## 1. Estructura del proyecto

```
index.html, vite.config.ts, tsconfig.json, package.json y package-lock.json
src/
  main.tsx                 arranque de React
  index.css                importa Tailwind
  App.tsx                  sesión actual y pantalla visible
  servicios/api.ts         la única puerta HTTP
  servicios/tipos.ts       tipos de las respuestas del contrato
  servicios/formato.ts     hora de Lima, rótulo de la sección, conteo de filas de P4 y P5 y cifras de P6
  servicios/rotulos.ts     rótulos que cambian con el rol (spec 007, US-63)
  servicios/ayudas.ts      «Antes de subir» de P3 y «Qué corregir» de P4 (spec 007, J-43 y J-44)
  servicios/secciones_del_profesor.ts   rutas 4 y 8 para P2 del profesor (spec 007, J-45)
  pantallas/
    Ingreso.tsx            P1 (con AvisoSesion.tsx para el aviso de sesión vencida)
    MisSecciones.tsx       P2
    SubirExport.tsx        P3
    ResultadoCarga.tsx     P4
    Cargas.tsx             P5 (corte 2)
    MisLogros.tsx          P6 (spec 004)
    ActivarCuenta.tsx      P11 (spec 018, propuesta, sección 18)
  componentes/
    Mensaje.tsx            error, aviso o confirmación con el texto de la API
    TablaRechazos.tsx      fila, PI y el mensaje del rechazo
    AvisosCarga.tsx        avisos de la carga, aparte de los rechazos
    RotuloPiloto.tsx       «Solo exports con códigos inventados (99000000 a 99999999)»
    Titulo.tsx             h1 de cada pantalla, que recibe el foco al montarse
    estilos.ts             clases de Tailwind compartidas
tests/                     Vitest y Testing Library, con las respuestas del contrato
scripts/                   preflight.sh, probar_preflight.sh y e2e.sh
```

Los comandos de `package.json` son `npm run dev` (Vite con el proxy de `/api`), `npm run build` (TypeScript y Vite), `npm test` (Vitest) y `npm run e2e`, que corre la prueba de humo de la sección 6 con `scripts/e2e.sh` (exige la variable `ABET_CLAVES_ARCHIVO`).

## 2. `servicios/api.ts`, la única puerta

Ningún componente llama a `fetch` directamente. `api.ts` expone una función por ruta del contrato (`iniciarSesion`, `sesionActual`, `cerrarSesion`, `listarSecciones`, `subirExport`, `obtenerCarga`, `listarCargas`, `obtenerResultados` y `urlR17`, y desde la spec 018 `consultarEnlace` y `activarCuenta`, sección 18.1) y convierte cada error en un `ErrorApi` con el código HTTP y el `detail` de la API. Un `detail` que no sea texto, como la lista que FastAPI responde por omisión, se reemplaza por «La petición no tiene la forma esperada.». Desde el corte 2, `ErrorApi` trae además `requiereConfirmacion`, verdadero solo si el cuerpo trae `requiere_confirmacion` igual a `true`, y `cargaPublicada`, el número de `carga_publicada` o `null` (contrato, sección 3.1). Así P3 ofrece el paso siguiente sin leer el texto del `detail`. Los tipos de esas respuestas viven en `servicios/tipos.ts`, donde `Constancia` suma `reemplaza_carga_id` y `reemplazada_por` y `CargaResumida` describe cada elemento de `GET /api/cargas`.

`subirExport(seccionId, archivo, opciones)` distingue el 200 (el mismo archivo ya está publicado en la sección) del 201 con el campo `yaCargada`. Con `opciones.reemplaza` agrega `?reemplaza={carga_id}` a la ruta, y con `opciones.confirmarSeccion` agrega al multipart el campo `confirmar_seccion` con el texto `true`. El campo `aviso` del 200 de un reemplazo sale de la constancia y llega aparte, en `aviso`, que vale `null` en las demás respuestas. `listarCargas(seccionId)` pide `GET /api/cargas`, o `GET /api/cargas?seccion_id={seccion_id}` cuando recibe la sección, y devuelve la lista en el orden de la API.

- La sesión viaja en la cookie `abet_sesion`, que el navegador manda solo porque el Front y la API comparten origen (ADR-004). `api.ts` nunca lee ni guarda un token, y nada de la sesión va a `localStorage`.
- Todas las rutas son relativas (`/api/...`). En Vercel, el `vercel.json` del Front las reescribe hacia el Back, y en local las reenvía `server.proxy` de Vite hacia la API en la Mac.
- La descarga del R-17 (`componentes/EnlaceR17.tsx`, spec 013) conserva el enlace a `/api/cargas/{carga_id}/r17.xlsx`, pero el clic simple pide el libro con `descargarR17` de `api.ts` y lo guarda con `guardarArchivo` y el nombre de archivo que fija la API, así que un 422, un 409 u otro error se dice dentro de la pantalla. El clic con Ctrl, Mayús, Alt o Meta, o con otro botón, queda para el navegador.
- Una respuesta que no es JSON se convierte en un mensaje fijo y nunca muestra el cuerpo crudo, con los tres casos de la sección 8 del contrato. El 413 de Vercel dice «El archivo supera el máximo de 1 MB.», un 401 o 403 con página HTML dice «El servicio no está disponible. Intente de nuevo.» (spec 013, el mismo texto en la vista previa y en Production), y cualquier otra respuesta sin JSON, como un 502 o un 504, o una red caída, dice «El servicio no respondió. Intente de nuevo.».
- Las horas ISO 8601 de la API se muestran en hora de Lima con la forma `28/10/2026 10:15` (`servicios/formato.ts`).
- `scripts/preflight.sh` falla si un archivo de `src/` usa el almacenamiento del navegador, nombra una URL absoluta, llama a `fetch` fuera de `api.ts` o escribe una ruta literal que no empiece con `/api` (regla 7, probada en `scripts/probar_preflight.sh`).

## 3. `App.tsx` y el estado

`App.tsx` lee al arrancar la cookie compañera `abet_hay_sesion` con `haySesionMarcada()` (ADR-004, enmienda del 2026-12-07) y, sin ella, muestra P1 en el primer render sin pedir nada a la API. Con ella pide `GET /api/sesion` y, a la vez, la ruta 18 (sección 12.1), deja `<main>` sin nada a la vista mientras responden (con `aria-busy` y un «Cargando» con `role="status"` y `sr-only`, solo para el lector de pantalla) y muestra P1 si la sesión responde 401 o la pantalla de llegada si responde el usuario. La vista visible es una de cinco, P2 (`secciones`), P3 (`subir`, con la sección y, en el modo reemplazo, el `reemplaza` que llega de P5), P4 (`resultado`), P5 (`cargas`) y, desde la spec 004, P6 (`logros`). El resto del estado vive en la pantalla que lo usa, sin un almacén global, porque el MVP tiene cinco pantallas y un solo flujo. Un 401 de cualquier ruta con sesión, distinta de `/api/sesion`, devuelve a P1 con el `detail` de la API, «La sesión venció. Ingrese otra vez.» (propuesta), que `api.ts` entrega a `App.tsx` por `alSesionVencida`. La ruta 18 del arranque se pide con `listarPeriodos(false)`, que no avisa su 401, para que no cierre un ingreso que llegue antes que esa respuesta. La cabecera de `App.tsx` muestra, con sesión, el nav «Menú principal» (spec 007, US-63, sección 11.5) con los botones «Mis secciones» («Secciones de la carrera» para el coordinador) y «Cargas» (propuesta), que abren P2 y P5, y el enlace a P6, «Ver mis logros por SO» para el profesor y «Ver los logros por SO de la carrera» para el coordinador (propuestas), con `aria-current="page"` en el botón de la pantalla a la vista. Fuera del nav van el correo del usuario y el botón «Salir» (propuesta), que llama a `DELETE /api/sesion` y vuelve a P1 aunque esa llamada falle. «Reemplazar carga» de P5 abre P3 en modo reemplazo con la sección y la carga de esa fila, y «Ver resultado» abre P4 con la carga.

## 4. Las pantallas

| Pantalla | Archivo | Historias | Rutas que consume ([contrato](../03-api/contrato.md)) | Corte |
|---|---|---|---|---|
| P1 Ingreso | `pantallas/Ingreso.tsx` | US-05 (y US-20 en el corte 2) | `POST /api/sesion` (sección 4) | 1 |
| P2 Mis secciones | `pantallas/MisSecciones.tsx` | US-06, y US-59 y US-63 de la spec 007 | `GET /api/secciones` (sección 5) y, solo para el profesor, `GET /api/cargas` (sección 7) | 1 y spec 007 |
| P3 Subir export | `pantallas/SubirExport.tsx` | US-07, US-08, US-09, US-11, US-12, US-13, US-18 y US-21 | `POST /api/secciones/{seccion_id}/cargas` (sección 6), con `?reemplaza={carga_id}` y `confirmar_seccion` (sección 7) | 1 y 2 |
| P4 Resultado de la carga | `pantallas/ResultadoCarga.tsx` | US-07, US-10, US-12, US-13, US-14, US-15, US-16 y US-18 | `GET /api/cargas/{carga_id}` y `GET /api/cargas/{carga_id}/r17.xlsx` (sección 6) | 1 y 2 |
| P5 Cargas | `pantallas/Cargas.tsx` | US-18, US-19 | `GET /api/secciones` (sección 5), `GET /api/cargas` (sección 7) y `GET /api/cargas/{carga_id}/r17.xlsx` (sección 6) | 2 |
| P6 Mis logros por Student Outcome (SO) | `pantallas/MisLogros.tsx` | US-37 a US-44 de la spec 004 | `GET /api/resultados` (sección 12) y `GET /api/cargas/{carga_id}/r17.xlsx` (sección 6) | spec 004 |
| P7 Avance del registro | `pantallas/Avance.tsx` | US-65 de la spec 007, US-79 de la spec 008 y US-112 de la spec 012 | `GET /api/avance` (secciones 14.2, 15.5 y 18.3) y `GET /api/resumen-curso/r17.zip` (sección 18.2) | spec 008 (T046) y spec 012 (T030 y T031) |
| P8 Resumen del curso | `pantallas/ResumenCurso.tsx` | US-92 y US-93 de la spec 009 | `GET /api/resumen-curso` y `GET /api/resumen-curso/cursos` (sección 16) | spec 009 (T030 y T031) |
| P12 R-18 del curso | `pantallas/AnalisisDelCurso.tsx` | US-279 a US-287 de la spec 022 | `GET /api/r18`, `PUT /api/r18/borrador`, `POST /api/r18/declaracion` y `GET /api/resumen-curso/r18.xlsx` (sección 22) | spec 022 |
| P14 Trabajos de los alumnos | `pantallas/TrabajosDeLosAlumnos.tsx` | US-368 a US-380 de la spec 027 | `GET /api/secciones/{seccion_id}/trabajos` y `POST /api/secciones/{seccion_id}/trabajos/revision` (sección 25 del contrato); los archivos nunca salen de la computadora | spec 027 (propuesta) |
| P11 Activar cuenta | `pantallas/ActivarCuenta.tsx` | US-162 a US-165 de la spec 018 | `POST /api/activacion/consulta` y `POST /api/activacion` (sección 21 del contrato) | spec 018 (propuesta) |

La sesión (`GET` y `DELETE /api/sesion`, sección 4 del contrato) la usan `App.tsx` y su botón «Salir». Las historias US-01 a US-04 (base, rol, periodo y usuarios) no tienen pantalla, porque en el MVP las ejecuta el administrador técnico con scripts. US-17 (despliegue) tampoco tiene pantalla propia, y su prueba de humo recorre P1, P2, P3 y P4 en el Front desplegado y, en el corte 2, el reemplazo desde P5.

### P1 Ingreso

Justifican la pantalla US-05 (iniciar sesión con contraseña asignada) y, en el corte 2, US-20 (código de acceso en el correo institucional).

Muestra el campo de correo, el campo de contraseña, el botón «Ingresar» (propuesta) y el rótulo del piloto. Sin la cookie compañera `abet_hay_sesion`, P1 sale en el primer render, sin el recuadro «Cargando» ni la espera de `GET /api/sesion`, y su título `h1` recibe el foco como en las demás pantallas (ADR-004, enmienda del 2026-12-07). Mientras la API responde, el botón queda desactivado. La contraseña y el correo viven solo en el estado del formulario, y P1 no escribe nada en el almacenamiento del navegador. Ante un 401 muestra «Correo o contraseña incorrectos.», igual para un correo desconocido, un usuario inactivo y una contraseña errada. Ante el límite de intentos muestra el `detail` del 429, «Demasiados intentos. Espere 15 minutos.». En el corte 2 suma el pedido del código, que responde siempre «Si el correo está autorizado, recibirá un código en unos minutos.», y su verificación, con los mensajes «El código venció. Pida uno nuevo.», «El código ya se usó. Pida uno nuevo.» y «El código ya no es válido. Pida uno nuevo.».

No muestra registro de cuentas, recuperación de contraseña, inicio con Microsoft, recordar el usuario ni ninguna pista de si el correo está autorizado. Desde la spec 018, la línea de orientación bajo el formulario manda a quien recibió un enlace a abrirlo desde su correo (sección 18.4), y la activación vive en P11 (sección 18.3).

### P2 Mis secciones

Justifica la pantalla US-06 (ver solo las secciones propias del periodo). El profesor ve sus secciones y el coordinador ve todas las de la carrera.

Muestra una fila por sección del periodo vigente, con la forma «450002 Principios de Ingeniería Sostenible, sección 410, 2026-2» (propuesta), los PI del plan («PI del plan: 5.1, 5.2, 5.3», propuesta) y el estado de su carga («Sin carga» o «Publicada, 11 de 11 filas aceptadas»), que la pantalla arma con el campo `estado` y los conteos de la respuesta. Para el profesor, cada fila ofrece «Subir export», que abre P3, y, si la sección tiene una carga, el botón «Ver resultado» (propuesta), que abre su resultado en P4. Un usuario sin secciones asignadas ve «No tiene secciones asignadas en este periodo.» (propuesta). Una sección sin plan de medición muestra «La carrera aún no registra el plan de medición de esta sección» y deja «Subir export» desactivado.

En el corte 1 el coordinador no sube exports, así que su P2 no muestra «Subir export» salvo desde la spec 016, donde la coordinación lo ve en las secciones en que la ruta 4 manda `puede_subir: true`, y ofrece el botón «Ver resultado» y el enlace «Descargar R-17» (propuesta) de cada sección con carga. El profesor descarga el R-17 desde P4.

No muestra secciones de otros docentes al profesor, periodos anteriores, nombres ni cantidad de estudiantes, porcentajes del R-17, filtros, búsquedas ni opciones de administración.

### P3 Subir export

Justifican la pantalla US-07 (subir y cargar en una transacción), US-08 (códigos que no son inventados), US-09 (export ya cargado), US-11 (archivo ilegible), US-12 (estructura) y US-13 (otra sección o periodo), y en el corte 2 US-18 (reemplazo) y US-21 (confirmar la sección).

Muestra la sección elegida en P2, fija y sin selector, el campo de archivo, que acepta `.xlsx`, `.csv` y `.xls` de hasta 1 MB (`accept=".xlsx,.csv,.xls"`, etiqueta «Export de Blackboard (.xlsx, .csv o .xls, hasta 1 MB)», spec 003 US-33), el botón «Subir» (propuesta) y el rótulo «Solo exports con códigos inventados (99000000 a 99999999)». El campo de archivo trae un botón propio «Elegir archivo» (propuesta) y el nombre del archivo elegido o «Ningún archivo elegido» (propuesta), porque el control nativo pinta su botón en el idioma del navegador. Sin archivo elegido, el aviso es «Elija el archivo del export (.xlsx, .csv o .xls).» (propuesta) y no sale ninguna petición. P3 no revisa el tipo del archivo, porque el filtro del diálogo del navegador se puede saltar. Lo envía tal cual y muestra el `detail` de la API, que decide con el contenido (spec 003, US-33). Mientras la API responde, el botón queda desactivado para que no salgan dos subidas. Según la respuesta, la pantalla hace una de estas cosas.

| Respuesta | Qué hace P3 |
|---|---|
| 201 (carga PUBLICADA o RECHAZADA) | Pasa a P4 con la constancia |
| 200 (el mismo archivo ya está publicado en esta sección) | Muestra «Este archivo ya se cargó el <fecha y hora de Lima> y está publicado en la sección 410. No se cargó de nuevo.» (propuesta) con el botón «Ver resultado», que abre P4 de esa carga |
| 200 de un reemplazo (el mismo archivo de la carga publicada) | Muestra el `aviso` de la API, «Es el mismo archivo de la carga publicada. No se reemplazó.» (propuesta), con el botón «Ver resultado» |
| 409 con `carga_publicada`, fuera del modo reemplazo | Pregunta «La sección 410 ya tiene una carga publicada. ¿Desea reemplazarla?» con los botones «Sí, reemplazarla» y «No» (propuesta) |
| 422 con `requiere_confirmacion` | Muestra el `detail` tal cual, «El archivo no indica su sección. ¿Confirma que es de la sección 410 de 450002 en 2026-2?», con los botones «Sí, es de esta sección» y «No» (propuesta) |
| Cualquier otro 403, 409, 413 o 422 | Se queda en P3 con el `detail` de la API, por ejemplo «La sección no está a su cargo.», «El piloto solo admite códigos inventados, de 99000000 a 99999999. Revise la fila 4. No se guardó nada.», «Este archivo ya está publicado en otra sección. No se cargó.» o «La sección confirmada no es la sección elegida. No se guardó nada.» |
| 500 (la transacción se deshace) | Se queda en P3 con el `detail` de la API, «La carga no se completó y no se guardó ningún dato. Intente de nuevo.» |

Desde el corte 2 (US-21), un archivo que no declara su sección ni en la hoja ni en el nombre recibe el 422 con `requiere_confirmacion`, y la pregunta del `detail` reemplaza al 422 del corte 1, que detenía el archivo sin ofrecer la confirmación. «Sí, es de esta sección» vuelve a enviar el mismo archivo con `confirmar_seccion=true` y conserva el `reemplaza` si la subida lo lleva. «No» cierra la pregunta sin ninguna petición. Un 422 cuyo `requiere_confirmacion` no es `true` se muestra como cualquier otro error.

En el corte 2 (US-18), ante el 409 de una sección con carga publicada, P3 lee `carga_publicada` y pregunta «La sección 410 ya tiene una carga publicada. ¿Desea reemplazarla?», con el número de la sección elegida. «Sí, reemplazarla» reenvía el mismo archivo con `?reemplaza={carga_publicada}`, y «No» cierra la pregunta sin ninguna petición. Un 409 sin `carga_publicada`, o el 409 de un reemplazo, como «La carga que pide reemplazar no es la publicada de la sección 410. No se cargó el archivo.», se muestra como error y no vuelve a preguntar.

P3 entra además en modo reemplazo cuando llega desde «Reemplazar carga» de P5. En ese modo dice «Reemplaza a la carga 7, la publicada de esta sección.» (propuesta), con el número de la carga, y envía `reemplaza` desde la primera subida. Si el reemplazo falla porque el archivo no se abre, muestra el `detail` «No se pudo abrir el archivo. La carga publicada no cambió.». Elegir otro archivo cierra cualquier pregunta pendiente, para que ninguna confirmación se aplique a un archivo distinto del que la provocó. El campo de archivo se vacía al abrir el diálogo (`onClick` del input, sin texto nuevo): así, quien corrige el archivo después de un error y lo guarda con el mismo nombre lo elige otra vez y el campo dispara «change» con un archivo nuevo, porque Chromium rechaza el envío del archivo viejo (`ERR_UPLOAD_FILE_CHANGED`) y P3 lo diría como «El servicio no respondió. Intente de nuevo.» (2026-12-07). Cancelar el diálogo conserva el archivo ya elegido.

No muestra una vista previa del contenido del archivo, nombres de estudiantes, el código que rechaza la guardia, la ruta local del archivo, un selector para cambiar a otra sección ni un campo para escribir el número de la sección confirmada, porque `confirmar_seccion` solo admite «true».

### P4 Resultado de la carga

Justifican la pantalla US-07 (la carga escrita), US-10 (filas inválidas y columnas dudosas), US-12 (rechazo por estructura), US-13 (rechazo por otra sección o periodo), US-14 (descartar nombres y valores leídos), US-15 (descargar el R-17), US-16 (constancia de la carga) y, en el corte 2, US-18 (la carga reemplazada sigue visible con su sucesora).

Muestra el estado de la carga y sus conteos con la forma «11 filas leídas, 10 aceptadas y 1 rechazada», o «11 filas leídas, 11 aceptadas y 0 rechazadas» (propuesta) cuando no hay rechazos. Si hay rechazos, la tabla de rechazos dice la fila, el PI, el motivo en palabras y su efecto, como «Fila 3, PI 5.2, nivel fuera de la escala 1 a 4. La fila completa queda fuera, también de 5.1 y 5.3.». Los avisos van aparte, en su propio apartado «Avisos» y con su propio componente (`AvisosCarga.tsx`), cada uno con el texto exacto del campo `mensaje` de la API, como «PI 5.3. La columna declara 20 puntos y sus notas están entre 1 y 4. Se cargó igual.», sin repetir el PI. En la tabla de rechazos, un rechazo de toda la carga muestra «Archivo completo» en la columna de la fila, y un PI ausente muestra «No aplica». Si la carga queda RECHAZADA por estructura, por sección o por periodo, o porque ninguna fila trae un nivel (SIN_CALIFICACIONES, «El archivo no trae ningún nivel en las columnas de los PI del plan. La carga no se publicó.»), muestra el motivo, como «El archivo corresponde a la sección 411 y usted eligió la 410. No se publicó.». Cuando ninguna fila se acepta, la carga también queda RECHAZADA, y la pantalla muestra el `mensaje` de la respuesta, «Ninguna fila se pudo aceptar. La carga no se publicó.» (propuesta), junto con la tabla de rechazos. La constancia muestra el nombre del archivo sin ruta, la hoja (o «Sin hoja (export de texto)» cuando la API la manda nula, como en un `.csv` o un `.xls`, spec 003 US-34), la huella SHA-256, el conjunto de reglas con la marca PROVISIONAL, el correo de quien sube el archivo y las horas de inicio y fin. Desde el corte 2 suma la fila «Reemplaza a la carga» (propuesta) cuando `reemplaza_carga_id` no es nulo y la fila «Reemplazada por la carga» (propuesta) cuando `reemplazada_por` no es nulo. La pantalla pide la constancia a `GET /api/cargas/{carga_id}` solo cuando llega desde P2 o P5, porque desde P3 ya trae la del 201. El botón «Descargar R-17» (propuesta) aparece activo solo si la carga está PUBLICADA, y si no lo está la pantalla dice «Esta carga no tiene R-17.» (propuesta, US-62 de la spec 007, que reemplaza a «No hay una carga publicada para esta sección», falso tras un reemplazo rechazado). Una carga REEMPLAZADA con sucesora dice en su lugar «La carga 11 la reemplaza, así que esta carga no tiene R-17.» (propuesta), con el número de `reemplazada_por`.

No muestra el valor leído de ninguna celda, nombres de estudiantes, Last Access, Availability ni columnas de actividades. Desde la spec 005 muestra además los porcentajes del R-17 en «Cómo va su sección», con las cifras de la ruta 13, que son las del R-17 de la misma carga (J-35, que cambia FR-016 de la spec 004 y el invariante 8 de ADR-008).

La spec 005, aprobada el 2026-11-18 y con un cambio aprobado el 2026-11-21, cambia esta pantalla. P4 muestra los niveles, los porcentajes, el semáforo y el hallazgo de cada PI de una carga publicada, la sección «Análisis por indicador» (propuesta), con la causa y la acción de cada PI rotuladas como oportunidad de mejora o buena práctica, y el único enlace «Descargar R-17», que ofrece solo con la declaración completa (sección 10).

La spec 017 del Back (US-148 y US-149, propuesta pendiente de la aprobación de Jefferson) cambia lo que P4 muestra en «Análisis por indicador», con el contrato de la sección 20 de `docs/03-api/contrato.md`. Cuando la ruta 14 trae la clave `categorias`, cada campo de cada PI con registro suma un grupo de casillas con las cuatro categorías (Contenido, Metodología, Alumnos y Articulación curricular), en el orden y con la ayuda que manda el Back, y el guardado automático envía las listas en el mismo `PUT` que el texto. «Guardar declaración» queda deshabilitado, con un texto que dice qué indicador y qué campo falta clasificar, mientras alguno no tenga al menos una categoría, y la declaración vigente se pinta con una insignia por categoría con su nombre escrito. Una declaración anterior a la clasificación muestra «Sin clasificar» en cada PI y, solo al profesor que puede editar, el aviso «Su declaración no tiene clasificación. Clasifique y declare de nuevo.». La coordinación ve las insignias y ninguna casilla. Sin la clave `categorias`, P4 queda como en la spec 016. El código llega con T051 a T053, que cambian además `src/servicios/api.ts`, porque `guardarBorrador` reconstruye el cuerpo del `PUT` y descartaría las listas, y los tipos `Textos`, para que «Llevar el texto a la carga N» conserve las categorías, con `App.tsx` y `ResultadoCarga.tsx`, que los pasan. Las guías de capacitación se ajustan con T055.

Las historias P2 de la spec 017 no cambian pantallas del Front. El humo de US-156 (T056) amplía `e2e/humo.spec.ts` con un bloque que corre solo con `HUMO_017=1` contra la API local del Back. En él, el profesor inventado de la 410 clasifica los tres PI y declara, y la coordinación inventada descarga el R-18 y lee los conteos de «Síntesis por PI» con `conteosDeSintesis()` de `e2e/comun.ts`, que busca las celdas por su rótulo. Con `HUMO_017=1`, la guarda de localhost corre al cargar el archivo y termina antes de abrir el navegador si `URL_FRONT` o `URL_API` no son de esta máquina, porque una declaración no se borra.

### P5 Cargas (corte 2)

Justifican la pantalla US-18 (reemplazar la carga publicada de una sección) y US-19 (ver las cargas al alcance del usuario).

La pantalla pide en paralelo `GET /api/secciones` y `GET /api/cargas`, y muestra cada sección en el orden de la primera respuesta, con el título de P2, como «450002 Principios de Ingeniería Sostenible, sección 410, 2026-2». Bajo cada sección van sus cargas en el orden de la API, de la más reciente a la más antigua. Cada carga muestra «Carga 11», el estado (Publicada, Rechazada, Reemplazada o En curso), la fecha de inicio en hora de Lima, los conteos con la forma de P4, como «11 filas leídas, 10 aceptadas y 1 rechazada», el nombre del archivo, «Huella 3f2a9c1b7d4e», con los 12 caracteres de `sha256_corto`, y «Subida por docente410@example.invalid» cuando la API trae el correo. La función que arma los conteos vive en `servicios/formato.ts` y la usan P4 y P5.

La carga PUBLICADA lleva la marca «Vigente» (propuesta) o, si reemplaza a otra, «Vigente, reemplaza a la carga 10» (propuesta, la forma del escenario 3 de US-19), y la REEMPLAZADA con sucesora lleva «Reemplazada por la carga 11» (propuesta). Toda carga ofrece «Ver resultado» (propuesta), que abre P4. Solo la PUBLICADA ofrece el enlace «Descargar R-17» y el botón «Reemplazar carga», que abre P3 en modo reemplazo, para el profesor en su sección y para el coordinador en cualquiera, mientras D-11 no fije un plazo. Una sección sin cargas dice «Sin cargas» (propuesta), y un usuario sin secciones ve «No tiene secciones asignadas en este periodo.» (propuesta). Un error de cualquiera de las dos rutas se muestra con su `detail` y ninguna carga.

No muestra cargas fuera del alcance del usuario, el código de `motivo` de una carga RECHAZADA, que vive con su texto en la constancia, nombres de estudiantes, valores leídos ni rutas locales. Tampoco ofrece borrar o editar una carga, porque la base no admite DELETE para la aplicación y una carga solo cambia por reemplazo.

## 5. Piezas compartidas

- `Mensaje.tsx` muestra el texto que devuelve la API sin reescribirlo, para que la pantalla y las pruebas de aceptación digan lo mismo.
- `TablaRechazos.tsx` recibe la lista de rechazos de la constancia y no tiene columna para un valor leído. Sus columnas son Fila, PI y «Motivo y efecto», que trae el `mensaje` de la API.
- `AvisosCarga.tsx` recibe la lista de avisos de la constancia y muestra el `mensaje` de cada uno. No dibuja nada si la lista está vacía.
- `Titulo.tsx` es el h1 de cada pantalla y recibe el foco al montarse, para que el lector de pantalla anuncie el cambio. Los errores usan `role="alert"`, los avisos y confirmaciones `role="status"`, y todo campo tiene su etiqueta.
- `RotuloPiloto.tsx` muestra «Solo exports con códigos inventados (99000000 a 99999999)» en todas las pantallas mientras la guardia de datos inventados esté encendida, y es el mismo rótulo que P3 muestra junto al campo de archivo.

## 6. Pruebas

Vitest con Testing Library (`npm test`) cubre cada pantalla en lo que debe mostrar y en lo que no debe mostrar, con las respuestas del contrato escritas solo en `tests/respuestas.ts` y nunca en `src/`. Hay una prueba por pantalla y estado. P4 se prueba con el rechazo de la fila 3 y el aviso de 5.3 del export con error, con la carga sin rechazos, con las rechazadas por estructura, por otra sección y sin filas aceptadas, y con una respuesta que trae un valor leído y un nombre de más, que la pantalla no muestra. `tests/App.test.tsx` recorre P1 a P4 y comprueba que el navegador no guarda nada. En el corte 2, `tests/pantallas/SubirExport.test.tsx` prueba la pregunta del 409 y la confirmación de la sección, cada una con «Sí» y con «No», y en cada «No» comprueba que no sale otra petición. Prueba también el modo reemplazo que manda `reemplaza` desde la primera subida, el 200 con `aviso`, el 422 del archivo que no abre en el reemplazo y el cierre de la pregunta al cambiar de archivo. `tests/pantallas/Cargas.test.tsx` prueba P5 con las marcas, los botones de cada estado, la sección sin cargas, los errores y una respuesta con un nombre, un valor leído y una ruta inventados de más, que la pantalla no muestra. `tests/servicios/api.test.ts` prueba las rutas y el cuerpo de `subirExport`, los campos nuevos de `ErrorApi` y `listarCargas`, y `tests/App.test.tsx` prueba la cabecera y el paso de P5 a P3 y a P4. La CI corre `npm ci`, `npm test` y `npm run build` en el job `pruebas`. La prueba de humo (recorrido mínimo de punta a punta que confirma que el sistema desplegado responde) con Playwright para Node (ADR-006, `e2e/humo.spec.ts`) recorre P1, P2, P3 y P4 con el export que trae el 5 en la fila 3, y espera que P4 muestre «11 filas leídas, 10 aceptadas y 1 rechazada». Su último test, «docente410 reemplaza en P5 la carga con error por el export correcto», reemplaza esa carga desde P5 con `sintetico_20262_450002_410.xlsx`, espera «11 filas leídas, 11 aceptadas y 0 rechazadas», descarga el R-17 y vuelve a P5 para ver las marcas del reemplazo. Ese test compila y espera al Back del corte 2 para correr.

## 7. Lo que todavía NO está

1. **La prueba de humo en la CI.** `vercel.json` reescribe `/api/:path*` hacia el Back de cada entorno (T072), y la prueba de humo con Playwright para Node (`e2e/humo.spec.ts`) pasa contra la vista previa de `develop` el 2026-11-02 (T075), con `URL_FRONT`, `VERCEL_AUTOMATION_BYPASS_SECRET`, `ABET_CLAVES_ARCHIVO` y `DIR_RESULTADOS`. Todavía no corre en la CI, y en local exige una API recién arrancada con `bash ../back/scripts/api_local.sh --sin-https` y Vite en el puerto 5173, porque la carga de la sección 410 se hace una sola vez.
2. **Diseño visual.** No hay prototipo en Figma ni guía de estilo, y las pantallas parten de componentes simples de Tailwind.
3. **Pruebas de accesibilidad automáticas.** Las pantallas llevan etiquetas, roles, foco y textos en español, y las pruebas lo comprueban, pero ninguna herramienta como axe revisa el contraste ni el orden del foco, y conviene sumarla antes del primer profesor externo.
4. **Los textos marcados «(propuesta)».** Los avisos de la carga quedan fuera de esa lista desde la confirmación del 2026-10-29. Ninguna decisión de la spec los fija todavía, aunque algunos ya figuran en un `.feature`, y se confirman con la revisión de las specs vivas `acceso`, `periodo`, `carga-export` y `r17`.
5. **Lectura de Username en el navegador antes de enviar.** La crítica de arquitectura la propone y ninguna historia del MVP la pide, así que no está.

## 9. Spec 004, logros por SO

> **Estado 2026-11-18.** Forma definitiva de P6 de la spec 004 del Back (`specs/004-reportes-docente/`), que Jefferson aprueba en el chat el 2026-11-18 con J-21 a J-28, escrita antes de su código en la rama `feat/004-reportes-docente` (T011). La sección 8 queda para la spec 002 de Capstone, que espera su aprobación en la rama `docs/002-capstone`. P6 existe en `src/` desde el 2026-11-18, con sus pruebas, y las secciones 1 a 4 la nombran junto a las demás pantallas.

### 9.1 Qué cambia en `src/`

```
src/
  pantallas/
    MisLogros.tsx          P6 Mis logros por Student Outcome (SO) (nuevo)
    ResultadoCarga.tsx     P4, + enlace a P6 en una carga PUBLICADA
  servicios/
    api.ts                 + obtenerResultados(periodo) para GET /api/resultados (contrato, sección 12)
    tipos.ts               + Resultados, SeccionConLogros, Indicador y SoDelPlan
    formato.ts             + porcentaje(), meta() y fraccion(), con coma decimal
  App.tsx                  + vista logros y su enlace en la cabecera
tests/
  pantallas/MisLogros.test.tsx   pruebas de P6 (nuevo)
```

El enlace a P6 va una sola vez en la barra de navegación de la cabecera de `App.tsx`, la que trae el corte 2 de la spec 001 con «Mis secciones» y «Cargas». Dice «Ver mis logros por SO» para el profesor y «Ver los logros por SO de la carrera» para el coordinador (propuestas), un texto que no se parece a «Ver resultado», que abre P4. P2 no cambia, y P4 de una carga PUBLICADA ofrece el mismo enlace.

### 9.2 P6 Mis logros por Student Outcome (SO)

| Pantalla | Archivo | Historias que la justifican | Rutas que consume | Spec |
|---|---|---|---|---|
| P6 Mis logros por Student Outcome (SO) | `pantallas/MisLogros.tsx` | US-37 a US-44 de la spec 004 | `GET /api/resultados` (sección 12 del contrato) y el enlace a `GET /api/cargas/{carga_id}/r17.xlsx` (sección 6) | 004 |

El título es «Mis logros por Student Outcome (SO)» para el profesor y «Logros por Student Outcome (SO) de la carrera» para el coordinador (propuestas). Debajo del rótulo del piloto, P6 muestra primero sus secciones y después un grupo por cada resultado del estudiante (student outcome, SO) de la respuesta.

Las secciones van agrupadas por asignatura, cada asignatura con su código y su nombre y cada sección en el orden de su número, el que trae la API, y nunca por su porcentaje. Cada sección dice «Publicada» o «Sin carga publicada» (propuestas). Una sección sin carga muestra los indicadores de desempeño (performance indicators, PI) de su plan, y una sección sin plan muestra «La carrera aún no registra el plan de medición de esta sección», el texto de P2. Una sección PUBLICADA ofrece «Descargar R-17 de la sección 412 de 450002» (propuesta), que apunta a la ruta del R-17 de su carga.

Cada sección con carga lleva su marca provisional cuando `provisional` es verdadero, con el texto que corresponde a `conjunto_reglas_estado`, como `_franja` del R-17. Con un conjunto en borrador dice «Resultados provisionales. Las reglas de la carrera aún no están aprobadas.» (propuesta). Con un conjunto aprobado que no define todos sus parámetros dice «Resultados provisionales. Las reglas de la carrera están aprobadas, pero no definen todos los parámetros que usan estos resultados.» (propuesta), y sin marca cuando `provisional` es falso.

Cada grupo de SO lleva el título «SO 5» y la descripción del SO que trae la API, y dentro de él hay una fila por indicador, en el orden de la respuesta. Cada fila escribe su PI, su sección, su porcentaje, su fracción y su estado, como «5.1 · Sección 412 de 450002 · 81,8 % (9 de 11) · En la meta» o «Debajo de la meta» (propuestas), y debajo el instrumento cuando el plan lo define. Un grupo sin ningún indicador dice «Ninguna sección con carga publicada mide este SO.» (propuesta).

La barra de cada fila tiene el ancho del porcentaje en `style`, lleva `aria-hidden` y marca la meta con una línea y con el texto «Meta 80 %» (propuesta), de modo que ningún estado depende solo del color (criterio 1.4.1 de WCAG). El tramo lleno y la línea de la meta contrastan al menos 3 a 1 con el fondo de la barra (criterio 1.4.11). La barra apilada de los niveles lleva también `aria-hidden`, con el conteo de cada tramo dentro de él, y su texto completo va al lado, como «Nivel 1: 1, Nivel 2: 2, Nivel 3: 5, Nivel 4: 3» (propuesta). P6 no usa biblioteca de gráficos (ADR-008 y J-24).

Lo que no se mide se escribe y no se dibuja. Un PI sin calificaciones dice «Sin calificaciones (11 alumnos sin evidencia)» (propuesta), sin barra y sin ningún «0 %». Un PI con estudiantes sin evidencia escribe sus dos porcentajes, como «60,0 % de los calificados (6 de 10) y 54,5 % del total (6 de 11), con 1 alumno sin evidencia» (propuesta). Un conjunto sin nivel esperado o sin meta dice «Sin nivel esperado definido» o «Sin meta definida» (propuestas), también sin barra.

Mientras la API responde, P6 dice «Cargando sus logros…». Sin respuesta del servicio dice «El servicio no respondió. Intente de nuevo.», y con la lista vacía dice «No tiene secciones asignadas en este periodo.», todos propuestas. Un 401 vuelve a P1, como en las demás pantallas. P6 vuelve a P2 con «Volver» (propuesta).

El coordinador ve las secciones de toda la carrera con la misma pantalla, agrupadas por asignatura y en el orden de su número, para que P6 no arme un ranking de docentes (H05 y J-28).

P6 no muestra códigos ni nombres de estudiantes, correos ni nombres de profesores, el botón «Subir export», que sigue solo en P2, un consolidado de varias secciones ni una cifra por SO (D-32), el agregado del curso o de la carrera (D-33), periodos anteriores, la descripción del instrumento (D-34) ni un filtro. P6 no escribe en `localStorage` ni en `sessionStorage`, y no compara cifras ni decide la meta, que trae la API en `en_meta`. P2 y P4 siguen sin mostrar porcentajes, como dicen sus secciones.

La spec 005, aprobada el 2026-11-18, cambia dos líneas de esta pantalla. El enlace «Descargar R-17 de la sección 412 de 450002» pasa a «Ver el resultado de la carga de la sección N de A» (propuesta), que abre P4 para que ningún enlace abra un 409 en JSON, y P4 deja de seguir sin porcentajes (sección 10). El texto vigente de esta sección rige hasta la aprobación de la spec 005.

### 9.3 Pruebas

Vitest con Testing Library prueba en `tests/pantallas/MisLogros.test.tsx` cada escenario `@delegado_a_vitest` de `specs/004-reportes-docente/aceptacion/` del Back, con respuestas del contrato dentro de las pruebas, y `tests/App.test.tsx` prueba los enlaces de la cabecera y de P4. Las pruebas buscan cada fila por su rol y su texto, comprueban `aria-hidden` en las barras, la ausencia de «Subir export» y de cualquier «0 %» en un PI sin calificaciones y que el almacenamiento del navegador queda vacío. La prueba de humo con Playwright (T043 de la spec 004) abre P6 en la vista previa de `develop` después de la subida de la 410, compara sus cifras con el R-17 de esa carga y comprueba que `docente411@example.invalid` no ve la 410.

### 9.4 Lo que todavía NO está

1. **La prueba de humo de P6 contra la vista previa de `develop`** (T071 del Back), que espera la fusión de los dos PR de `feat/004-reportes-docente`, porque la vista previa del Front reescribe `/api` hacia la de `develop` del Back.
2. **Las decisiones de la carrera** D-32, D-33 y D-34, que fijan el consolidado, el agregado del curso y la descripción del instrumento.
3. **Una revisión automática de accesibilidad**, como axe, que sigue fuera, como dice la sección 7.

## 10. Spec 005, oportunidades de mejora y buenas prácticas por indicador

> **Cambio del 2026-11-21 (aprobado por Jefferson el 2026-11-21, «Sí, apruébalas»).** Jefferson aprueba en el chat el 2026-11-21 el alcance del cambio de la spec 005 del Back (`specs/005-oportunidades-de-mejora/`, Clarification «Session 2026-11-21»). P4 deja el formulario único «Análisis del resultado», con un par de textos por carga, y suma la sección «Análisis por indicador» (propuesta), con un bloque por indicador de desempeño (performance indicator, PI). En cada bloque el profesor escribe una causa y una acción, y la pantalla las rotula como oportunidad de mejora (OM) o como buena práctica (BP) con el tipo que trae la API. Las historias siguen siendo US-45 a US-54, y sus decisiones son J-29 a J-41 y D-35 a D-43. La tarea T011 del 2026-11-24 deja definitiva esta sección, y su código llega con T040 a T047 en la rama `feat/005-oportunidades-de-mejora`. Los textos de pantalla marcados «(propuesta)» siguen como propuestas, igual que en los `.feature` de la spec 005. **Estado 2026-11-18.** La spec 005 se aprueba con un formulario único por carga.

La spec 005 no agrega una pantalla. Cambia P4 para que el profesor vea cómo va su sección al terminar la carga, registre el análisis de cada PI y recién entonces descargue el R-17, y cambia `App.tsx` para que el botón atrás del navegador vuelva a la pantalla anterior de la aplicación. El orden de construcción es el de J-41, primero la ruta 13 y P4 por indicador, después V1_12 con las rutas 14 a 16, US-49 y US-50, y al final US-54.

### 10.1 Qué cambia en `src/`

```
src/
  pantallas/
    ResultadoCarga.tsx     P4, + semáforo, análisis por indicador con hallazgo, guardado automático y R-17 solo con declaración (propuesta)
    MisSecciones.tsx       P2, el «Descargar R-17» del coordinador pasa a un enlace a P4 (propuesta)
    Cargas.tsx             P5, el enlace «Descargar R-17» pasa a un enlace a P4 (propuesta)
    MisLogros.tsx          P6, el enlace al R-17 pasa a «Ver el resultado de la carga de la sección N de A» (propuesta)
  servicios/
    api.ts                 + obtenerIndicadores, obtenerMejora, guardarBorrador y declarar (T040)
    tipos.ts               + los tipos de las rutas 13 a 16, con indicadores por PI
  App.tsx                  + navegación por el fragmento de la dirección (T044)
tests/
  preparar.ts              reinicia el fragmento de la dirección entre pruebas
```

- **P4** suma la sección «Cómo va su sección» (propuesta), con la tabla del semáforo, la sección «Análisis por indicador» (propuesta), con el hallazgo de cada PI al comienzo de su bloque, y el estado del R-17. Es el único lugar que ofrece «Descargar R-17» (J-32, propuesta), de modo que ningún enlace abre el 409 en JSON de la ruta 7 sin declaración.
- **`api.ts` y `tipos.ts`** suman una función por ruta nueva, la ruta 13 `GET /api/cargas/{carga_id}/indicadores`, la 14 `GET /api/cargas/{carga_id}/mejora`, la 15 `PUT /api/cargas/{carga_id}/mejora/borrador` y la 16 `POST /api/cargas/{carga_id}/mejora/declaracion` (contrato, sección 13). Los tipos de las rutas 14 a 16 llevan el arreglo `indicadores`, con `pi`, `tipo`, `causa` y `accion`. Los nombres de las funciones salen de la tarea T040 de la spec 005 y siguen la regla de la sección 2, una función por ruta y ningún `fetch` fuera de `api.ts`.
- **P2 y P5** dejan de ofrecer «Descargar R-17», porque solo P4 sabe si la declaración existe. P2 conserva «Ver resultado» y P5 «Ver resultado», que ya abren P4 de esa carga, así que ningún texto nuevo hace falta.
- **P6** cambia su enlace al R-17 (FR-015 de la spec 004) por «Ver el resultado de la carga de la sección N de A» (propuesta), con el número de la sección y el código de la asignatura.
- **`App.tsx`** guarda cada pantalla en el fragmento de la dirección y la recupera con el evento `popstate` (sección 10.3). No cambia `vercel.json`, porque la regla 7 de `scripts/preflight.sh` rechaza una ruta literal fuera de `/api`.

### 10.2 P4 con el semáforo y el análisis por indicador

Justifican los cambios de P4 las historias US-46 (el semáforo), US-47 (el registro por PI, con el hallazgo de cada PI), US-48 (el borrador se guarda solo), US-49 (el R-17 solo con la declaración completa), US-53 (sin datos de estudiantes) y US-54 (el texto anterior llega como borrador) de la spec 005. Las rutas nuevas son la 13, la 14, la 15 y la 16, y P4 sigue consumiendo `GET /api/cargas/{carga_id}` y la descarga de la ruta 7.

**Orden de los bloques**, de arriba abajo, en una carga PUBLICADA.

1. La constancia, los conteos, los rechazos y los avisos de hoy, sin cambios.
2. «Cómo va su sección» (propuesta), con la franja provisional, la tabla del semáforo y su leyenda. Solo aparece en una carga PUBLICADA. Desde la spec 021 su contenido y su orden son los de la sección 20.2.
3. «Análisis por indicador» (propuesta), con la nota de datos de estudiantes, un bloque por PI en el orden de la tabla, que empieza con su hallazgo, el estado del guardado y el botón «Guardar declaración» (propuesta).
4. Tras declarar, la causa y la acción declaradas de cada PI, con su tipo, la marca «Propuesta» y «Declarado el 21/11/2026 15:10» (propuestas), y los bloques siguen disponibles para corregir.
5. El estado del R-17, que es el botón «Descargar R-17» deshabilitado o su enlace.

El orden de los bloques 4 y 5 no lo fija la spec 005 y queda como propuesta.

**El semáforo.** P4 pide la ruta 13 solo para una carga PUBLICADA, y no la pide para una RECHAZADA o REEMPLAZADA ni muestra la sección. La tabla tiene las columnas «Indicador de Desempeño (PI)», «Nivel 1» a «Nivel 4», «Alumnos que obtuvieron el nivel esperado o más, de los calificados» y «% sobre el total de alumnos», que son las del R-17, y además «Logro», «Meta» y «Estado» (propuesta). La tabla no trae el hallazgo ni el tipo, que encabezan el bloque de cada PI en «Análisis por indicador» (US-46). Con la respuesta de la 412 de 450002 de ejemplo (contrato, sección 13.2) muestra tres filas, con «9 de 11», «81,8 %» y «En la meta» en 5.1, «6 de 11», «54,5 %» y «Debajo de la meta» en 5.2, y «10 de 11», «90,9 %» y «En la meta» en 5.3. Con la 410 de 450002 muestra «7 de 11», «63,6 %» y «Debajo de la meta» en 5.1 y 5.2, y «8 de 11», «72,7 %» y «Debajo de la meta» en 5.3.

| `semaforo` | Texto del estado (propuesta) |
|---|---|
| VERDE | «En la meta» |
| AMBAR | «Cerca de la meta» |
| ROJO | «Debajo de la meta» |
| SIN_DATO | «Sin calificaciones (N alumnos sin evidencia)», «Sin meta definida» o «Sin nivel esperado definido» |

Cada estado lleva una luz de color con `aria-hidden` y su texto, de modo que ninguno depende solo del color. Un PI SIN_DATO dice, por ejemplo, «Sin calificaciones (11 alumnos sin evidencia)» y nunca «0 %» ni una luz roja. El Front no compara cifras ni decide el tipo de registro, porque la ruta 13 trae `semaforo` y `tipo_registro` ya decididos (J-29 y D-39).

La leyenda sale de la respuesta. Con `corte_rojo_pct` nulo dice «Verde: el logro llega a la meta de 80 %. Rojo: todavía no llega.» (propuesta), y con 75.0 dice «Verde: desde la meta de 80 %. Ámbar: desde 75 % hasta debajo de la meta. Rojo: debajo de 75 %.» (propuesta). Mientras CORTE_ROJO siga PENDIENTE en R-2026-BORRADOR, el piloto no muestra ámbar (D-35). Con `provisional` verdadero, P4 muestra sobre la tabla la franja de la constancia y del R-17 con el texto de su conjunto de reglas, y con `provisional` falso no muestra nada.

**El análisis por indicador.** Reemplaza al formulario único «Análisis del resultado» y va debajo de «Cómo va su sección». Sobre los bloques va la nota «No escriba nombres, códigos ni correos de estudiantes.» (propuesta). Cada bloque empieza con el PI, el rótulo de su tipo y el hallazgo de la ruta 13, como «5.2 · Oportunidad de mejora» (propuesta) seguido de «5.2: 54,5 % en Satisfactorio o más, meta 80,0 %» (propuesta), y lleva dos campos con los rótulos de su tipo.

| `tipo_registro` | Rótulo del bloque (propuesta) | Campo de la causa (propuesta) | Campo de la acción (propuesta) |
|---|---|---|---|
| OPORTUNIDAD_MEJORA (ROJO o AMBAR) | «Oportunidad de mejora» | «Causa probable» | «Acción de mejora» |
| BUENA_PRACTICA (VERDE) | «Buena práctica» | «Causa del logro» | «Buena práctica que conviene mantener o compartir» |
| Nulo (SIN_DATO) | Sin rótulo. El bloque muestra solo su hallazgo, «5.3: sin calificaciones en esta carga.» (propuesta) | Sin campo | Sin campo |

Con la 412 de 450002, P4 muestra tres bloques, «5.1 · Buena práctica», «5.2 · Oportunidad de mejora» y «5.3 · Buena práctica» (propuestas). Un PI que alcanza o supera la meta también pide su análisis, porque la carrera quiere llegar a la BP aun por encima del valor de referencia (D-36). Un PI SIN_DATO no pide registro (D-40), y su bloque trae solo el hallazgo, sin campos.

P4 ya no muestra sobre cada campo los enunciados de B28 y B33 de la plantilla, que hablan de «no alcanzar el indicador» y no sirven para una BP. El R-17 los conserva sin cambios (D-08), y las causas van a su recuadro A y las acciones al B, un párrafo por PI (D-41). P4 no muestra campos de responsable, plazo ni estado, que quedan para el R-18 y los coordinadores de curso y de área (D-42).

Cada campo admite hasta 800 puntos de código (J-39), y el Front los cuenta con la misma regla del Back, sin usar `maxLength`. El botón «Guardar declaración» queda deshabilitado mientras falte la causa o la acción de algún PI con `tipo_registro` no nulo. El Front comprueba solo que los campos no estén vacíos, y el tope de los recuadros A y B del R-17 lo comprueba la ruta 16, cuyo 422 P4 muestra con su `detail`. El 409 de la ruta 16 por una regla sin definir, «El conjunto de reglas no define la meta o el nivel esperado. La declaración espera a la Coordinación.» (propuesta), P4 lo muestra también con su `detail` junto al botón, conserva el texto de los bloques y no reintenta. Una carga cuyos PI son todos SIN_DATO no tiene bloques con campos, así que P4 guarda el borrador con el arreglo `indicadores` vacío antes de declarar (contrato, sección 13.4). La declaración vigente es la última, y los bloques siguen disponibles para corregirla con una declaración nueva (D-37).

**Estados del guardado.** El borrador se guarda en la base, con una sola versión por carga para todos sus PI, y nunca en `localStorage` ni en `sessionStorage` (J-30). Cada PUT lleva todos los PI que llevan registro, también los que siguen vacíos, porque la ruta 15 reemplaza el borrador entero. Un PI SIN_DATO no viaja, porque la ruta 15 lo rechaza con 422, y cada elemento lleva en `tipo` el `tipo_registro` de la ruta 13.

| Momento | Qué hace P4 |
|---|---|
| 2,5 s después de la última tecla en cualquier campo, con un máximo de 15 s si se escribe sin pausa, al salir de un campo y en `pagehide` con `keepalive` | Envía un solo PUT a la vez, con la `version` leída y todos los PI que llevan registro |
| Mientras responde | Dice «Guardando…» (propuesta) |
| Respuesta 200 | Dice «Borrador guardado a las 15:10» (propuesta) |
| Falla de red o 500 | Dice «No se pudo guardar el borrador. Su texto sigue en pantalla.» (propuesta) y conserva lo escrito |
| 409 por versión | Muestra «Otra pestaña guardó un texto más reciente.» (propuesta) y ofrece elegir cuál borrador conservar, el de la pantalla o el guardado, con todos sus PI |
| 422 durante el guardado | Deja el texto en pantalla con el mensaje de la API y no reintenta en bucle |
| 401 durante el guardado | No desmonta P4. El ingreso la tapa con el texto en memoria, y si vuelve a ingresar el mismo usuario, reintenta con la misma versión (decisión de arquitectura AD-22). Con otro usuario, o después de «Salir», descarta el texto. Un 401 que llega cuando ya no hay usuario (un segundo 401 con P4 retenida, o uno tardío tras «Salir») no cambia el aviso, la pantalla ni el texto retenido (2026-12-07) |
| Carga REEMPLAZADA con 409 | Conserva el texto y ofrece «Llevar el texto a la carga N» (propuesta), con el número de `reemplazada_por` |

**Textos que el código fija (propuestas).** Una celda sin cifra de la tabla dice «Sin dato», y un PI sin calificaciones no escribe su 0,0 % sobre el total. Cada campo cuenta debajo «120 de 800 caracteres», con el `tope_por_campo` de la ruta 14 en lugar de 800 (561 con seis PI con calificaciones) y con 800 si la respuesta no lo trae, y con más del tope marca el campo como inválido, no guarda y muestra «Cada campo admite hasta {tope} caracteres.» (propuesta). Desde el 2026-12-14, por pedido de Jefferson, P4 no muestra una línea de ayuda sobre el tope y el contador de cada campo es lo único que lo dice. Hasta entonces, con un tope menor de 800, una línea bajo la nota de datos decía «Con {n} indicadores, el R-17 admite hasta {tope} caracteres por campo. Cada salto de línea ocupa un renglón.». El 409 por versión ofrece «Conservar el texto de esta pantalla» y «Usar el texto guardado» (propuestas). El primero guarda el texto de la pantalla sobre la versión guardada, y el segundo trae a los bloques el borrador guardado. Pulsar cualquier botón para dejar P4 saca antes el foco del campo, y esa salida envía el guardado.

**El R-17 solo con declaración.** Sin declaración, P4 muestra «Descargar R-17» deshabilitado con «El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.» (propuesta) para el profesor, y «El R-17 se habilita cuando el profesor de la sección declare el análisis por indicador.» (propuesta) para el coordinador. Con la declaración ofrece el enlace de siempre a la ruta 7, que escribe el análisis de cada PI en los recuadros A y B (contrato, sección 13.6). Una carga REEMPLAZADA mantiene su texto de hoy, «La carga 11 la reemplaza, así que esta carga no tiene R-17.» (propuesta). Si la ruta 13 o la 14 falla, el botón sigue deshabilitado pero sin ese texto, porque la alerta de error ya explica y no se sabe si la carga está declarada (2026-12-07).

**Cambios sin declarar (2026-12-07, escenario «P4 avisa que hay cambios sin declarar»).** Con la declaración vigente y un texto corregido después, el borrador queda más nuevo que lo declarado y el R-17 sigue saliendo con la declaración anterior (D-37). Junto a «Declarado el…», P4 muestra un `Mensaje` de aviso con «Tiene cambios sin declarar. El R-17 sale con la declaración anterior hasta que pulse Guardar declaración.» (propuesta). El estado `sinDeclarar` de `AnalisisPorIndicador.tsx` parte de `declaracion !== null && borrador_pendiente`, se enciende tras un PUT correcto, se apaga al declarar y no se muestra mientras se declara, sin declaración ni al coordinador (que no edita). Un PUT que falla no lo enciende. El enlace «Descargar R-17» sigue disponible, porque D-37 no lo retira.

**Borrador heredado.** Una carga nueva de un reemplazo trae, en la ruta 14, la causa y la acción de la carga anterior como borrador, con `heredado_de`, solo en los PI que la carga nueva también reconoce. P4 las muestra en sus bloques, con el rótulo del tipo que fija el semáforo de la carga nueva, para revisarlas con las cifras nuevas. El texto se guarda en la carga nueva con el primer PUT, y el R-17 de esa carga sigue en 409 hasta declarar.

**El coordinador** lee la declaración sin editarla. Su P4 muestra, por PI, el rótulo del tipo, la causa, la acción y la marca «Propuesta» (propuesta), sin campos ni botón, y con solo un borrador del profesor dice «El profesor todavía no declara el análisis por indicador.» (propuesta), sin ningún texto, porque la ruta 14 no le entrega el borrador.

**Respaldo ante un Back anterior.** Si la ruta 13 responde 404, porque el Back todavía no incluye la spec 005, P4 se comporta como hoy, sin semáforo ni análisis y con el enlace «Descargar R-17» (decisión de arquitectura AD-28, propuesta). Por eso el Front se despliega antes que el Back (J-37).

No muestra nombres, códigos ni correos de estudiantes, el texto del borrador al coordinador, un semáforo para una carga RECHAZADA o REEMPLAZADA, una cifra o un tipo que el Front haya calculado, campos de responsable, plazo ni estado, ni quién declaró (C-12).

### 10.3 Navegación con el botón atrás

La spec 005 (US-52, J-34) agrega la navegación por el fragmento de la dirección, sin tocar `vercel.json`. `App.tsx` llama a `history.pushState` al cambiar de pantalla y recupera la pantalla con `popstate`. El cambio del 2026-11-21 no toca esta parte.

| Fragmento (propuesta) | Pantalla |
|---|---|
| `#/secciones` | P2 |
| `#/cargas` | P5 |
| `#/secciones/{seccion_id}/subir` | P3 |
| `#/secciones/{seccion_id}/subir?reemplaza={carga_id}` | P3 en modo reemplazo |
| `#/cargas/{carga_id}` | P4 |
| `#/logros` | P6 |
| `#/avance` | P7, solo para la coordinación (spec 007) |
| `#/resumen` y `#/resumen?asignatura={codigo}` | P8, solo para la coordinación (spec 009), con el curso que trae el enlace de P7 |
| `#/r18?asignatura={codigo}` | P12, solo para la coordinación (spec 022), con el periodo de la cabecera |
| `#/secciones/{id}/trabajos` | P14, de quien dicta la sección y tiene una carga publicada (spec 027); el Back responde 403 si no es suya |

- **`history.state`** lleva solo la ruta y una marca del ingreso, nunca la constancia ni el borrador. Cada pantalla vuelve a pedir sus datos.
- **Reemplazo tras la subida.** Después de una subida que termina en P4, `replaceState` reemplaza la entrada de P3 solo si la pantalla visible sigue siendo esa subida, de modo que atrás lleve a P2 sin repetir el POST. Una carga RECHAZADA ofrece «Subir otro export» (propuesta).
- **«Salir».** Después de «Salir», `replaceState` lleva a `#/`, y sin usuario `App.tsx` muestra P1 con cualquier fragmento. Atrás desde ahí no muestra ninguna sección.
- **Atrás con texto sin guardar en P4 (2026-12-07).** El botón atrás no saca el foco del campo y P4 descarta al desmontarse lo que no guardó, así que `alCambiarDireccion` de `App.tsx` quita el foco del campo activo cuando P4 avisa que hay texto pendiente, antes de cambiar la vista, y el `onBlur` envía el guardado con la sesión vigente. «Salir» y el 401 no pasan por aquí y siguen descartando como decide AD-22. Si ya hay un PUT en vuelo, el texto restante sale al terminar ese PUT.
- **«Subir otro export» tras un reemplazo rechazado (2026-12-07).** La vista de P4 conserva el `reemplaza` de la subida, y el botón vuelve a P3 con `?reemplaza={carga_id}`. Sin él la coordinación subiría por la ruta sin `reemplaza` y recibiría el 403 «La sección no está a su cargo.». La carga publicada sigue siendo la reemplazable, porque la rechazada no la cambia.
- **Entradas inválidas.** Una entrada de otro ingreso o un fragmento desconocido llevan a P2. P3 recargada cae a P2, porque necesita la sección. Recargar en P4 conserva la pantalla por el fragmento, sin prueba propia.
- **Fragmento ajeno.** Un fragmento a una carga ajena, como `#/cargas/999`, muestra el 403 de P4, «La sección no está a su cargo.».
- **Construcción.** `App.tsx` guarda la marca de cada ingreso, nueva al abrir la aplicación con sesión y al ingresar, y recuerda en memoria las secciones que la sesión abrió en P3, de modo que atrás y adelante vuelven a P3 sin pedir la sección y una recarga cae a la pantalla de llegada. Escucha `popstate` y `hashchange`, porque un fragmento escrito en la dirección llega por cualquiera de los dos. Tras un 401 con texto sin guardar en P4, la pantalla queda oculta bajo el ingreso con el atributo `hidden`, y el mismo usuario la recupera con la misma entrada del historial.

### 10.4 Pruebas

Vitest con Testing Library prueba cada escenario `@delegado_a_vitest` de `specs/005-oportunidades-de-mejora/aceptacion/` del Back, con las respuestas del contrato escritas solo dentro de las pruebas, y las historias que cubre son US-46, US-47, US-48, US-49, US-52, US-53 y US-54.

- **Semáforo (`semaforo.feature`).** Las tres filas de la 410 y de la 412 de 450002, la leyenda con y sin `corte_rojo_pct`, la franja provisional, el PI SIN_DATO sin «0 %», la carga RECHAZADA o REEMPLAZADA sin petición a la ruta 13 y el 404 de un Back anterior.
- **Análisis por indicador (`declaracion.feature`).** Los tres bloques de la 412 de 450002 con sus rótulos de OM y de BP y el hallazgo copiado sin cambios, el bloque de un PI SIN_DATO con solo su hallazgo y la ausencia de campos de responsable, plazo y estado. También el botón deshabilitado mientras falte un campo de un PI con calificaciones, la marca «Propuesta» y «Declarado el …» y el borrador que vuelve al abrir P4. Además, el guardado a los 2,5 s y al salir de un campo con todos los PI en el cuerpo, la falla con 500, el 401 que conserva el texto, el 422 sin bucle y el 422 de los recuadros que no caben. Por último, el coordinador sin campos, los enlaces de P2 y P5 hacia P4, la herencia por PI y «Llevar el texto a la carga N».
- **Navegación (`navegacion.feature`).** Los cinco recorridos de US-52 con atrás y adelante, sin salir de la aplicación ni pedir otra vez la sesión.
- **Almacenamiento.** Después de escribir en P4, `localStorage` y `sessionStorage` quedan con 0 entradas, y `tests/preparar.ts` reinicia el fragmento entre pruebas.
- **Prueba de humo.** `e2e/humo.spec.ts` suma, en T046, el semáforo, el análisis por indicador y la descarga con los recuadros A y B en la vista previa de `develop` (SC-007 de la spec 005). Sube la 410, ve tres PI en rojo, registra la causa y la acción de cada uno, declara y descarga un R-17 con un párrafo por PI en A y en B.

### 10.5 Lo que todavía NO está

1. **Las decisiones de la carrera** D-35 (valor de CORTE_ROJO), D-36 (que el cambio propone cerrar con la BP de cada PI en la meta) y D-37 (si el profesor corrige tras descargar). Siguen abiertas también D-39 (si un PI VERDE lleva además una OM), D-41 (si las OM y las BP pasan a una hoja aparte del R-17) y D-43 (el nombre estándar de la actividad de Blackboard, urgente antes de capacitar a los profesores en la semana 14).
2. **La prueba de humo de T046 contra la vista previa de `develop`**, que corre después del despliegue del Back de la spec 005 (T062).
3. **El R-18, los coordinadores de curso y de área, los estados Revisado y Aprobado y el responsable y el plazo de cada acción** (D-42), fuera de la spec 005.
4. **La ficha completa del R-17 en pantalla** (C-P04), la rúbrica de cada estadio en pantalla (C-P05), el nombre del docente en el R-17 (D-12 de la spec 001), la muestra para el archivo ABET (C-B04), la observación del evaluador por estudiante y el aviso de una columna ABET mal nombrada (C-C04).
5. **La marca «Declaración pendiente»** en P2 y P5 (C-14, parte b), y quién declaró (C-12).
6. **La detección de nombres de estudiantes** escritos en el texto, que la spec cubre con un aviso y no por construcción (J-36).
7. **La edición de la descripción del instrumento desde una pantalla** (D-34), que llega al R-17 desde la base y no pasa por el Front.

La spec 006 del Back (`specs/006-programacion-docente/`, propuesta del 2026-11-21) carga la programación docente post-matrícula del ciclo con un guion que corre desde el Windows de Jefferson, sin ruta ni pantalla nuevas. El Front no cambia con ella. Su efecto se ve en P2, donde cada profesor real encuentra su sección antes de la capacitación de la semana 14.

## 11. Spec 007, lo importante para cada cuenta y en cada momento

> **Aprobada por Jefferson el 2026-11-22 («Sí, apruébala»).** Esta sección traslada la spec 007 del Back (`specs/007-experiencia-por-cuenta/`, EP-07, US-59 a US-66). Estado al 2026-11-22. La etapa A (US-59 a US-63, tareas T040 a T044) está construida en `src/` con sus pruebas, y sus textos quedan aquí como definitivos, con la marca «(propuesta)» hasta la revisión de la spec. La etapa B (US-64 a US-66) sigue sin código. Con la etapa A, la sección 4 cambia «No hay una carga publicada para esta sección» por «Esta carga no tiene R-17.», y la sección 3 suma el menú con `aria-current`. En la etapa B, la sección 3 cambia además «con sesión muestra P2» por la página de llegada de cada rol (J-46).

La spec responde al pedido de Jefferson del 2026-11-22 de mostrar lo importante para cada cuenta y en cada momento del registro, con la capacitación en la semana 14 y el registro en la semana 15 o, a más tardar, en la 16. La etapa A cambia solo el código del Front, sin rutas ni contrato nuevos, y se construye justo después de la spec 006 y antes del núcleo de la spec 005. Su mínimo antes del registro del 30-11-2026 son US-60, US-59 y US-61, y US-62 y US-63 entran como extras. La etapa B agrega la ruta 17 `GET /api/avance` (contrato, sección 14) y la pantalla P7 «Avance del registro», solo para la coordinación, en la semana 16, si cabe. Ninguna de las dos toca las secciones «Cómo va su sección» ni «Análisis por indicador» que la sección 10 agrega a P4, y la etapa A no agrega reglas `BR-` (FR-014 de la spec 007).

### 11.1 Qué cambia en `src/`

- `servicios/secciones_del_profesor.ts` es nuevo. Su función `seccionesDelProfesor()` pide la ruta 4 y, solo si trae alguna sección, una sola vez la ruta 8 sin `seccion_id` (J-45). Devuelve las secciones y, por `seccion_id`, la primera carga RECHAZADA de la sección en el orden de la ruta 8, que es la más reciente. Una falla de la ruta 8 deja el mapa vacío y no llega a la pantalla.

> **Cambio del 2026-12-10 (spec 019, US-191).** `seccionesDelProfesor()` ya no existe. P2 del profesor pide la ruta 4 y la 8 a la vez por la memoria de la pestaña (sección 19), y `servicios/secciones_del_profesor.ts` conserva solo `rechazadasDe()`, que arma el mapa de la primera carga RECHAZADA por sección e ignora la ruta 8 cuando la 4 viene vacía. La falla de la ruta 8 sigue sin llegar a la pantalla.

- `servicios/ayudas.ts` es nuevo y guarda los textos que el Front arma sin pedir nada a la API. `nombreDeColumna(pi)` da «ABET SO5.1» con el valor provisional de D-43 de la spec 005, `lineasAntesDeSubir(pi)` arma las líneas de P3 (J-44) y `QUE_CORREGIR` es la tabla por motivo RECHAZA_CARGA de J-43, que `queCorregir(constancia, rol)` consulta. Si la carrera cierra D-43 con otro nombre, cambia solo `nombreDeColumna`.
- `servicios/rotulos.ts` es nuevo y reúne los rótulos que cambian con el rol, que son el botón y el título de P2, el enlace a P6, la lista vacía de P2, P5 y P6 y la espera de P6. `rotuloDeLogros()` sale de `App.tsx` y vive ahí.
- `App.tsx` pone los tres botones del menú en un nav con aria-label «Menú principal» (propuesta) y marca con `aria-current="page"` el de la pantalla a la vista, y pasa a P4 el rol de la sesión en la prop `rol`.
- `pantallas/MisSecciones.tsx`, `SubirExport.tsx`, `ResultadoCarga.tsx`, `Cargas.tsx` y `MisLogros.tsx` cambian como dicen las secciones 11.2 a 11.5.
- En la etapa B, `api.ts` y `tipos.ts` suman la ruta 17, `pantallas/Avance.tsx` es P7 y `App.tsx` suma la vista «avance», con el fragmento `#/avance` (propuesta), el botón «Avance del registro» del coordinador y `pantallaDeLlegada(usuario)`, que lleva al coordinador a P7 y al profesor a P2 (J-46). US-52 de la spec 005 la reutiliza para el fragmento vacío o desconocido, y la tabla de la sección 10.3 recibe `#/avance` cuando entre US-52.

### 11.2 P2 Mis secciones del profesor (US-59)

Cada fila conserva su texto de hoy, porque lo citan los `.feature` de la spec 001, y suma debajo del estado, en un párrafo propio, la línea de lo que falta. La línea sale de la ruta 4 y de la carga rechazada que encuentra la ruta 8, con esta precedencia.

| Sección | Línea de lo que falta (propuesta) |
| --- | --- |
| Sin plan de medición, tenga o no cargas rechazadas | «Por ahora no hay nada que hacer. La Coordinación de la carrera registra el plan de medición.» |
| PUBLICADA, aunque la ruta 8 traiga una RECHAZADA más reciente | «Revise el resultado de la carga para completar lo que falte y descargar el R-17.» |
| SIN_CARGA con una carga RECHAZADA suya en la ruta 8 | «La última carga se rechazó y no se publicó. Falta subir un export corregido.» |
| SIN_CARGA sin cargas RECHAZADA, también con una EN_CURSO | «Falta subir el export de Blackboard de esta sección.» |

El botón «Subir export» anuncia la línea con `aria-describedby`, y desactivado, en la sección sin plan, anuncia en su lugar «La carrera aún no registra el plan de medición de esta sección». Solo la sección con plan, en SIN_CARGA y con una carga RECHAZADA ofrece además «Ver por qué se rechazó» (propuesta), que abre P4 de la primera RECHAZADA de esa sección en el orden de la ruta 8, y conserva «Subir export» activo. Si la ruta 8 falla, P2 muestra las mismas secciones y botones que con la ruta 8 vacía, sin mensaje de error (SC-003 de la spec 007). La lista vacía conserva «No tiene secciones asignadas en este periodo.» y suma debajo «Si dicta una sección con medición ABET en este periodo, escriba a la Coordinación de la carrera.» (propuesta, D-46), sin pedir la ruta 8. El coordinador no recibe ninguna de estas líneas y P2 nunca le pide la ruta 8.

### 11.3 P3 Subir export (US-60 y US-62)

Antes del campo de archivo, P3 muestra el apartado «Antes de subir» (propuesta), un `section` con su título h2 y seis líneas en este orden (desde la spec 013, las líneas 2 a 4 reemplazan a la anterior «En cada columna, un nivel entero de 1 a 4 por estudiante. El puntaje máximo de la columna es 4, y otro puntaje máximo solo deja un aviso.», que inducía a error con una columna sin puntos), también en el modo reemplazo.

1. «En Blackboard, una columna por Indicador de Desempeño (PI), con los nombres ABET SO5.1, ABET SO5.2 y ABET SO5.3.», o «…, con el nombre ABET SO5.1.» con un solo PI, con los PI de `Seccion.pi` unidos con comas y «y», como «ABET SO5.1» con un PI o «ABET SO6.1 y ABET SO6.10» con dos. El PI 6.10 conserva su número completo, porque el lector lee «6.10 [» como el PI 6.10.
2. «El nombre de cada columna es ABET SO y el código del PI, con un espacio y el corchete que agrega Blackboard. No lleve guion ni palabras entre el código y el corchete.»
3. «La columna es de tipo puntos, con 4 puntos, y cada estudiante lleva un nivel entero de 1 a 4.»
4. «Cada estudiante lleva un nivel de 1 a 4 en cada PI. Una celda vacía puede dejar fuera la fila completa de ese estudiante. Un 0 o un nivel fuera de 1 a 4 rechaza el archivo completo.» (cambio del 2026-12-14, nivel fuera de escala, decisión de Jefferson: un 0 o un nivel fuera de 1 a 4 rechaza la carga entera y ya no solo la fila; el texto anterior era «Cada estudiante lleva un nivel de 1 a 4 en cada PI. No escriba 0. Una celda vacía, un 0 o un nivel fuera de 1 a 4 puede dejar fuera la fila completa de ese estudiante.»; antes de 2026-12-10 decía «Si un estudiante no tiene nivel, deje su celda vacía y no escriba 0. Un 0 o un nivel fuera de 1 a 4 deja fuera la fila completa de ese estudiante.»). Vale con la regla 3 del conjunto en NO_SE_ADMITE y sin ella, así que no lleva clave nueva en el contrato (AD-364).
5. «Conserve la columna Username (Nombre de usuario si Blackboard está en español) y no cambie el nombre de las columnas.»
6. «Suba el export completo del Centro de calificaciones sin cambiarle el nombre, porque la hoja o el nombre que le pone Blackboard indican la sección.»

Las seis son propuestas que siguen el valor provisional de D-43, D-06 y D-04. El apartado sale solo de la prop `seccion`, no cambia al elegir un archivo y no hace ninguna petición antes de «Subir». Si `Seccion.pi` llega vacío, P3 omite la primera línea y conserva las otras cinco. En el modo reemplazo, P3 conserva «Reemplaza a la carga 7, la publicada de esta sección.» y suma en un párrafo propio «Si la carga nueva queda rechazada, la carga 7 sigue publicada.» (propuesta), con el número de la carga que reemplaza.

### 11.4 P4 Resultado de la carga (US-61 y US-62)

En una carga RECHAZADA, P4 conserva el mensaje de la API sin reescribirlo y suma debajo, en un párrafo propio, «Qué corregir.» seguido del consejo de su primer rechazo RECHAZA_CARGA. La tabla de J-43 da estos consejos (propuestas), con los datos de la constancia.

| Motivo | Consejo |
| --- | --- |
| PI_DEL_PLAN_AUSENTE | «Revise en Blackboard que cada PI del plan de esta sección tenga su columna, y cree o renombre la del PI 5.2 como ABET SO5.2. Después exporte otra vez y suba el archivo nuevo.» |
| PI_REPETIDO | «Deje en Blackboard una sola columna del PI 5.1, exporte otra vez y suba el archivo nuevo.» |
| COLUMNA_CODIGO_AUSENTE | «Exporte otra vez el Centro de calificaciones completo, que trae la columna Username (Nombre de usuario si Blackboard está en español), y suba ese archivo.» |
| ARCHIVO_SIN_FILAS | «Exporte otra vez el Centro de calificaciones de la sección con sus estudiantes y suba ese archivo.» |
| SIN_CALIFICACIONES | «Registre en Blackboard el nivel de cada estudiante en las columnas de los PI del plan, exporte otra vez y suba el archivo nuevo.» |
| SECCION_NO_COINCIDE, profesor | «Exporte el Centro de calificaciones de 450002, sección 410, o suba este archivo en la sección que le corresponde.» |
| SECCION_NO_COINCIDE, coordinador | «El archivo no es de 450002, sección 410. Exporte el Centro de calificaciones de esa sección y súbalo. Si la sección no es suya, pida a su profesor que lo suba.» |
| PERIODO_NO_COINCIDE | «Exporte el Centro de calificaciones del curso de 2026-2 y suba ese archivo.» |

El PI sale del campo `pi` del rechazo, y la asignatura, la sección y el periodo salen de `seccion` de la constancia, así que el consejo de SECCION_NO_COINCIDE nombra la sección elegida sin remitir a ninguna pantalla. El coordinador lee el mismo consejo que el profesor salvo en SECCION_NO_COINCIDE, cuyo texto sirve a la coordinación que dicta la sección y a la que no (cambio del 2026-12-07, spec 016, J-51 ligera). Una carga RECHAZADA sin ningún RECHAZA_CARGA, con filas leídas y ninguna aceptada, recibe «Qué corregir. Corrija en el export cada fila de la tabla de rechazos y suba el export nuevo. Si el export no lo armó usted, pida uno corregido a quien prepara el de su curso.» (propuesta, cambio del 2026-11-23 de la spec 008, que retira «Corrija en Blackboard»). Un motivo que la tabla no conoce, o un PI_DEL_PLAN_AUSENTE o PI_REPETIDO con `pi` nulo, no muestra consejo, y una carga EN_CURSO o REEMPLAZADA nunca lo muestra. Desde la spec 008 una carga PUBLICADA con rechazos de fila recibe su consejo (sección 12.3). La línea de conteos, como «0 filas leídas, 0 aceptadas y 0 rechazadas», y la constancia completa no cambian.

El párrafo final de una carga que no está PUBLICADA ni REEMPLAZADA con sucesora conocida pasa de «No hay una carga publicada para esta sección», falso tras un reemplazo rechazado, a «Esta carga no tiene R-17.» (propuesta), sin «Descargar R-17». La carga REEMPLAZADA con `reemplazada_por` conserva «La carga 11 la reemplaza, así que esta carga no tiene R-17.». P4 no pide la ruta 4, así que no nombra la carga que sigue publicada.

### 11.5 Rótulos por cuenta (US-63)

| Lugar | PROFESOR | COORDINADOR |
| --- | --- | --- |
| Botón de P2 y título de P2 | «Mis secciones» (sin cambios) | «Secciones de la carrera» (propuesta) |
| Enlace a P6 | «Ver mis logros por SO» (sin cambios) | «Ver los logros por SO de la carrera» (sin cambios) |
| Lista vacía de P2, P5 y P6 (y de P7 en la etapa B) | «No tiene secciones asignadas en este periodo.» (sin cambios) | «La carrera no tiene secciones en este periodo.» (propuesta) |
| Espera de P6 | «Cargando sus logros…» (sin cambios) | «Cargando los logros de la carrera…» (propuesta) |
| Página de llegada (J-46, enmienda del 2026-12-14) | P2 «Mis secciones» | P2 si dicta en el periodo vigente según la sesión. P7 en otro caso. |

El nav «Menú principal» contiene, en este orden, el botón de P2, «Cargas» y el enlace a P6, y deja fuera el correo y «Salir». Solo el botón de la pantalla a la vista lleva `aria-current="page"`, y los demás no llevan el atributo. P3 y P4 no marcan ningún botón, porque ninguno nombra la pantalla a la vista. El botón marcado se distingue también por su borde oscuro, su fondo `slate-200`, distinto del `slate-100` del puntero encima, y su letra seminegrita. Los botones «Volver a mis secciones» de P3 y P4 y «Volver» de P6 no cambian su texto ni su destino P2, también para el coordinador, porque los buscan las pruebas de Vitest. Ese texto y el regreso del coordinador a P7 quedan como deuda en «Fuera de alcance» de la spec.

### 11.6 P7 Avance del registro (US-65 y US-66, etapa B)

P7 es solo del coordinador y lee la ruta 17. Dice con `role="status"` un resumen como «1 de 5 secciones con carga publicada.», la línea «1 sección sin plan de medición, en la que su profesor no puede subir el export.» cuando la hay, y una fila por sección bajo su asignatura, en el orden de la API (J-28 de la spec 004), con la etapa en texto además de cualquier color, como «411 · La última carga se rechazó» o «413 · Sin profesor asignado». La etapa la decide el Back (J-48), y P7 no la deriva. Con el valor provisional de J-48, una sección publicada cuyo profesor se da de baja sigue en «Publicada» y cuenta en el resumen. La casilla «Mostrar solo las secciones que faltan» deja las secciones que no están en PUBLICADA sin cambiar el resumen. Una sección con `carga_id` ofrece «Ver resultado», que abre P4, el único lugar del R-17 (J-32 de la spec 005).

Con D-47 a favor, cada fila CON_RECHAZO o SIN_CARGA muestra el correo de sus profesores activos, y «Copiar los correos de los profesores que faltan» copia la lista única, en orden alfabético y separada por «; », con «Se copiaron N correos.». Si el navegador rechaza el portapapeles, P7 muestra la lista en un cuadro de texto de solo lectura y seleccionado. Esta regla es propia de P7 y no cambia la de P6 (sección 9.2), que no muestra correos de profesores. P7 no envía correos y no escribe en el almacenamiento del navegador.

### 11.7 Pruebas

Cada escenario `@delegado_a_vitest` de la etapa A, en los cuatro `.feature` de `specs/007-experiencia-por-cuenta/aceptacion/` del Back, tiene su prueba de Vitest con el mismo texto literal. `tests/pantallas/MisSecciones.test.tsx` cubre los cuatro Ejemplos de la línea de lo que falta y los casos borde de la carga EN_CURSO, la sección sin plan con rechazos, la publicada con un rechazo posterior y el rechazo de otra sección. Cubre también el `aria-describedby`, «Ver por qué se rechazó» con las cargas 9 y 8, la ruta 8 en 500, la lista vacía y la coordinación sin ruta 8. `tests/pantallas/SubirExport.test.tsx` cubre las seis líneas en orden antes del campo, con y sin reemplazo, la primera línea con 5.1 y con 6.1 y 6.10, el archivo elegido sin peticiones y el párrafo del reemplazo. `tests/pantallas/ResultadoCarga.test.tsx` recorre los ocho Ejemplos de «Qué corregir», la carga sin filas aceptadas, el motivo desconocido, el PI nulo, la carga publicada y los tres estados sin R-17 de la carga 12. Su primera prueba extrae de la sección 6 de `docs/03-api/contrato.md` los siete motivos RECHAZA_CARGA y exige un consejo de `QUE_CORREGIR` para cada uno, así que un motivo nuevo del contrato rompe la prueba hasta tener su texto (FR-005). `tests/App.test.tsx` prueba la cabecera de cada rol, el menú con `aria-current` en P2, P3, P4, P5 y P6, el reemplazo rechazado de la carga 7 y el apartado de P3 desde P2. `tests/pantallas/Cargas.test.tsx` y `tests/pantallas/MisLogros.test.tsx` prueban la lista vacía y la espera de cada rol, y `tests/servicios/ayudas.test.ts` prueba la unión con «y», la sección sin PI y la carga que no recibe consejo.

Las pruebas que ya existían y cambian son las que nombran FR-006 y SC-002 de la spec 007, más las que suman una comprobación de la etapa A sin cambiar lo que ya probaban. La prueba «P4 de una carga que no está publicada no ofrece el enlace a P6» de `App.test.tsx` cambia además sus datos y su camino, porque su dato anterior, una sección PUBLICADA con la carga 8 RECHAZADA como su `carga_id`, no puede ocurrir. Ese cambio va más allá de lo que fija SC-002 y queda como desviación consciente para la auditoría de T060.

| Archivo | Prueba | Cambio |
| --- | --- | --- |
| `ResultadoCarga.test.tsx` | «una carga RECHAZADA por estructura muestra el motivo y no ofrece el R-17» | Espera «Esta carga no tiene R-17.» en lugar de «No hay una carga publicada para esta sección» (FR-006) |
| `ResultadoCarga.test.tsx` | «una carga REEMPLAZADA nombra a su sucesora como la publicada y no ofrece el R-17» | Comprueba la ausencia de «Esta carga no tiene R-17.» (FR-006) |
| `ResultadoCarga.test.tsx` | «una carga REEMPLAZADA sin sucesora conocida conserva el texto de la carga no publicada» | Pasa a «una carga %s con filas aceptadas y sin sucesora dice que esta carga no tiene R-17», con EN_CURSO y REEMPLAZADA (FR-006) |
| `ResultadoCarga.test.tsx` | «sin constancia inicial la pide a la API por el identificador» y «si la API niega la carga muestra su detail y ningún dato» | Montan P4 con la prop `rol` |
| `ResultadoCarga.test.tsx` | «con el rechazo de la fila 3 muestra estado, conteos, tabla de rechazos y descarga del R-17» y «sin filas aceptadas muestra el mensaje de la API junto con la tabla de rechazos» | Suman la ausencia y la presencia de «Qué corregir» |
| `App.test.tsx` | «P4 de una carga que no está publicada no ofrece el enlace a P6» | Llega a P4 por «Ver por qué se rechazó» y espera «Esta carga no tiene R-17.» (FR-006) |
| `App.test.tsx` | «el coordinador abre P6 con «Ver los logros por SO de la carrera»» | Espera el título «Secciones de la carrera» y el menú con `aria-current` (SC-002) |
| `App.test.tsx` | ««Subir export» de P2 abre P3 sin modo reemplazo» | Suma la primera línea de «Antes de subir» |
| `MisSecciones.test.tsx` | «el coordinador no ve Subir export, ve Ver resultado y P2 ya no ofrece Descargar R-17» y «sin secciones muestra un texto y no una lista vacía» | Suman las líneas de US-59 y la ausencia de la ruta 8 |
| `SubirExport.test.tsx` | «en modo reemplazo dice qué carga reemplaza y envía reemplaza desde la primera subida» y «fuera del modo reemplazo no nombra ninguna carga a reemplazar ni manda reemplaza» | Suman el párrafo «Si la carga nueva queda rechazada, la carga 7 sigue publicada.» y su ausencia |

En la etapa B cambian además las pruebas de `App.test.tsx` que esperan el título «Mis secciones» después del ingreso del coordinador (J-46). La prueba de humo con Playwright suma en la etapa A la línea de P2 y el apartado de P3 del profesor (T052), y en la etapa B la llegada del coordinador a P7, con `ingresar()` de `e2e/comun.ts` que espera la página de llegada de cada rol.

### 11.8 Lo que todavía NO está

1. **El código de la etapa B** (US-64 a US-66), en la semana 16, si cabe (FR-016 de la spec 007), y la prueba de humo de la etapa A (T052).
2. **Las decisiones** D-46 (a quién remite P2 al profesor sin secciones), D-47 (los correos en P7) y D-43 de la spec 005 (el nombre de la actividad de Blackboard), que hoy siguen su valor provisional.
3. **Lo que la spec deja para después**, que es el bloque de reglas pendientes en P7 (C-C04), la carga publicada sin declarar (C-C06), el texto y el botón de reemplazo en P4 de una carga publicada (C-P04), el pliegue de la constancia y las explicaciones de cada estado (C-T05), el reintento y el mensaje sin conexión (C-T03), P6 sin cargas (C-P06), el filtro de P6 de la carrera (C-C05) y la tabla desplazable, la prueba a 375 px y axe-core (C-T06), que mantiene abierto el punto 3 de la sección 7.

## 12. Spec 008, ciclo de Química General en Industrial

> **Definitiva desde el 2026-11-23 (T011 de la spec 008, aprobada por Jefferson en el chat el mismo día, «Sí, apruébala»).** Esta sección traslada al Front la spec 008 del Back (`specs/008-ciclo-quimica-industrial/`, EP-08, US-71, US-73, US-77, US-79, US-81 y US-82) y lee las rutas de la sección 15 de `docs/03-api/contrato.md`. Las secciones 12.1 y 12.2 describen lo construido con T042 y T043 (commit b2369c4), la sección 12.4 lo construido con T040, T041 y T045 y lo que falta de T048, la sección 12.3 lo construido con T044 y la sección 12.6 lo construido con T046. Los textos marcados (propuesta) en la spec siguen como propuestas. Estado al 2026-11-23.

### 12.1 El periodo en el estado de `App.tsx` (US-73)

`App.tsx` pide la ruta 18 `GET /api/periodos` una vez por sesión y antes de P2, junto con `GET /api/sesion` al arrancar con la cookie compañera o apenas hay usuario tras el ingreso, y guarda en su estado el correo de la sesión, los periodos y el elegido, sin `localStorage` ni `sessionStorage`. Si la sesión del arranque responde 401, la ruta 18 que sale con ella se descarta y el ingreso que sigue la pide otra vez. Abre en `vigente` si está en `periodos` y, si no, en el primero de la lista, que es el más reciente. Mientras la ruta 18 responde, `<main>` queda vacío y sin texto de espera ni indicador animado (cambio del 2026-12-07). Las esperas propias de cada pantalla, como «Cargando secciones», no cambian. La cabecera muestra «Periodo 2026-1» con un solo periodo, el selector «Periodo» con dos o más y nada con la lista vacía. Cambiar el periodo monta de nuevo P2, P5, P6 y P7, que piden sus rutas con el periodo elegido, y el periodo se conserva al pasar por P3 y P4. `api.ts` pasa el periodo a las rutas 4, 8 y 12 (`listarSecciones()`, `listarCargas()` sin `seccion_id` y `obtenerResultados()`), `secciones_del_profesor.ts` lo pasa a la ruta 4 y a la ruta 8 de la marca de la última carga rechazada, y P7 lo pasa a la ruta 17 (`obtenerAvance()`, T046). Si la ruta 18 falla o responde sin la forma del contrato, el Front sigue como antes, sin periodo y sin mostrar un error. Salir o un 401 borran el estado del periodo.

> **Cambio del 2026-12-10 (spec 019, US-190).** La ruta 18 sigue saliendo una vez por sesión, pero ya no va antes de P2 sino junto con los datos de la primera pantalla. Al arrancar con la cookie compañera, la ruta 2, la 18 y las rutas de la pantalla del fragmento salen en el mismo instante, y al ingresar o activar, la ruta 18 sale junto con las de la pantalla de llegada del rol. `<main>` sigue vacío mientras responden la ruta 2 y la 18, y las esperas de P2, P5, P6 y P7 son ahora el esqueleto de su forma en lugar de «Cargando secciones» y sus pares (sección 19).

> **Nota del 2026-12-10 (revisión de la spec 019).** En el párrafo anterior dejan de valer dos frases. «Las esperas propias de cada pantalla, como «Cargando secciones», no cambian» vale solo para P4, P8 a P10 y P11, porque P2, P5, P6 y P7 esperan con su esqueleto y dicen «Cargando secciones» y sus pares solo al lector de pantalla. «`secciones_del_profesor.ts` lo pasa a la ruta 4 y a la ruta 8» ya no es cierta, porque ese archivo conserva solo `rechazadasDe()`, que no pide nada. La memoria de la pestaña (`precarga.ts`) y el gancho `useDatosRecordados` pasan el periodo a la ruta 4 y a la 8 de P2 del profesor (sección 19).

En P2, el profesor sin secciones en el periodo elegido lee «No tiene secciones asignadas en este periodo.» y, cuando la cabecera ofrece el selector, debajo «Si dictó una sección con medición ABET en otro periodo, elíjalo en la cabecera.» (propuesta), antes del texto de la sección 11.2.

### 12.2 Rótulos por alcance (US-71 y US-79)

`servicios/rotulos.ts` elige los rótulos por `alcance.tipo` de la ruta 2, que `tipos.ts` describe con los tipos `TipoAlcance` y `Alcance` y el campo opcional `alcance` de `Usuario`, sin cambiar el tipo `Rol`. Una cuenta COORDINADOR con el tipo CURSO recibe los rótulos del curso, y una con el tipo CARRERA o sin el campo, porque la sesión viene de un Back anterior, conserva los de la carrera de la sección 11.5. El PROFESOR conserva los suyos.

| Lugar | Alcance CURSO (propuesta) |
| --- | --- |
| Botón de P2 y título de P2 | «Secciones del curso» |
| Enlace a P6 | «Ver los logros por SO del curso» |
| Título de P6 | «Logros por Student Outcome (SO) del curso» |
| Espera de P6 | «Cargando los logros del curso…» |
| Lista vacía de P2, P5, P6 y P7 | «El curso no tiene secciones en este periodo.» |
| Botón de P7, título de P7 y página de llegada | «Avance del registro del curso» |

La coordinación del curso ve «Subir export» en las secciones que dicta, según el campo `puede_subir` de la ruta 4 (spec 016, BR-ACCESO-17), y no lo ve en las que dicta otra persona. P4 le da el mismo consejo para SECCION_NO_COINCIDE que a la coordinación de la carrera, neutro para la que dicta y la que no: «Exporte el Centro de calificaciones de esa sección y súbalo. Si la sección no es suya, pida a su profesor que lo suba.»

### 12.3 «Qué corregir» en una carga con filas rechazadas (US-77)

Construido con T044. La tabla de J-43 de `src/servicios/ayudas.ts` tiene tres partes. `QUE_CORREGIR` conserva un consejo por motivo RECHAZA_CARGA (spec 007), `QUE_CORREGIR_FILA` suma uno por cada motivo RECHAZA_FILA de la sección 6 del contrato (NIVEL_FUERA_DE_ESCALA, NIVEL_NO_NUMERICO, NIVEL_VACIO, CODIGO_VACIO, CODIGO_DUPLICADO y CODIGO_INVALIDO; NIVEL_VACIO desde el 2026-12-10, spec 023, FR-195: «Algunas filas traen una celda de PI sin nivel. Escriba el nivel de 1 a 4 de cada estudiante en cada PI.», propuesta de J-179, sin Blackboard) y `QUE_CORREGIR_AVISO` suma el del aviso PUNTAJE_MAXIMO_DISTINTO, «La columna del PI 6.1 no declara un puntaje máximo de 4. Revise que cada celda sea el nivel de 1 a 4 y no la nota del instrumento.» (propuesta), que necesita el PI del aviso. Ningún consejo nuevo nombra Blackboard. `MOTIVOS_DE_NIVEL` y CORREGIR_SIN_FILAS_ACEPTADAS no cambian (AD-363): una carga RECHAZADA con filas aceptadas y solo NIVEL_VACIO no muestra consejo, y una sin filas aceptadas por celdas vacías muestra el de la tabla de rechazos.

- **`queCorregir()`.** Una carga PUBLICADA recibe el consejo de cada motivo RECHAZA_FILA que trae, en el orden de su primera aparición, sin repetir y sin los motivos que la tabla no conoce. Sin ninguno conocido no hay «Qué corregir.». Una carga RECHAZADA sigue como en la spec 007, y una EN_CURSO o REEMPLAZADA no recibe consejo.
- **Carga RECHAZADA por niveles (2026-12-07).** Una carga RECHAZADA sin RECHAZA_CARGA y con filas aceptadas mayores que 0, la de niveles calificados todos inválidos con filas sin nota (Back 09bc5bc, spec 003, US-36), recibe el consejo de sus rechazos NIVEL_FUERA_DE_ESCALA y NIVEL_NO_NUMERICO, con los textos de `QUE_CORREGIR_FILA`, en el orden de su primera aparición y sin repetir. Sin ninguno de esos dos motivos no hay «Qué corregir.». P4 la muestra con su tabla de rechazos, sus avisos y «Subir otro export», sin cambio de estilos. La prueba está en `tests/pantallas/ResultadoCarga.test.tsx` y en `tests/servicios/ayudas.test.ts`.
- **`consejosDeAvisos()`.** El consejo de cada aviso de una carga PUBLICADA o RECHAZADA va arriba de P4, antes del estado de la carga y de la constancia, en un `Mensaje` de tipo aviso con role="status". La lista «Avisos» conserva el `mensaje` de la API sin cambios. Un aviso con `pi` nulo o de otro motivo no trae consejo.
- **Texto neutro.** `CORREGIR_SIN_FILAS_ACEPTADAS` pasa a «Corrija en el export cada fila de la tabla de rechazos y suba el export nuevo. Si el export no lo armó usted, pida uno corregido a quien prepara el de su curso.» (propuesta; la spec 013 quita la Oficina de Calidad, que en Ambiental no prepara el export), con el cambio fechado de `que_corregir.feature` de la spec 007 (FR-012 y FR-019 de la spec 008).
- **Reemplazo (J-53).** Una carga PUBLICADA con un consejo de fila o de aviso muestra debajo «Para cambiar esta carga, use «Reemplazar carga» en Cargas.» (propuesta). P4 no gana un botón de reemplazo.

El escenario «Una carga publicada no muestra «Qué corregir»» de la spec 007, que usa una carga con 1 fila rechazada, contradice FR-012, y su prueba de Vitest pasa a una carga sin rechazos ni avisos (cambio del 2026-11-23).

### 12.4 Sistema visual (US-81 y US-82)

Construido con T040 y T041.

- **Tokens.** Los colores (papel, superficie, tinta, azul institucional, ocre del paso actual y los pares de cada estado), las fuentes del sistema (`--font-sans` y `--font-titulo`, J-59), la escala de títulos, el espaciado de la tarjeta y el radio son valores literales del bloque `@theme` de `src/index.css` (FR-017). La misma hoja apaga animaciones y transiciones con `prefers-reduced-motion`. El sistema no suma dependencias ni recursos de otro dominio y conserva los rótulos que citan los `.feature` de las specs 001 a 007.
- **Contraste.** `src/servicios/contraste.ts` calcula la razón de contraste de WCAG 2.2 (pautas de accesibilidad para el contenido web) y lee los tokens del bloque `@theme`. `src/componentes/estilos.ts` declara `paresDeTexto`, con al menos 4,5 a 1, y `paresDeComponente`, con al menos 3 a 1. La prueba de contraste también recorre las clases de `src` y falla si un texto y un fondo escritos juntos no están en `paresDeTexto` o si aparece un color de la paleta de Tailwind fuera de los tokens.
- **Componentes.** `Mensaje.tsx` marca cada estado con `data-componente`, y `Espera.tsx` muestra la espera con role="status" y un indicador que late solo con `motion-safe`. P2, P4, P5, P6 y App los usan.

> **Nota del 2026-12-10 (spec 019).** `Espera` sigue en P4, en P8 a P10, en P11 y en App. P2, P5, P6 y P7 ya no la usan y esperan con `Esqueleto.tsx` (sección 19.4).

- **Camino de P2.** Cada sección es una tarjeta con el nombre en serif y el grupo «Camino de la sección», con los pasos «1. Subir el export de Blackboard» y «2. Revisar el resultado y descargar el R-17» (propuesta) y las marcas escritas «Ahora», «Hecho», «Corregir» y «Pendiente». El paso actual lleva `aria-current="step"` y su texto para el lector de pantalla, y el botón principal es el del paso actual.
- **Tabla de rechazos.** `TablaRechazos.tsx` pone la tabla en una región con role="region", el nombre «Tabla de filas rechazadas» y tabindex 0, que se desplaza de lado dentro de sí misma.
- **Pruebas en Vitest.** `vite.config.ts` deja que Vitest lea con `?raw` el texto de `src/index.css` y del CSS de `dist/assets` (`test.css.include`) y apaga la caché de módulos de Vitest en disco (`fsModuleCache: false`), que guardaba el resultado de `import.meta.glob` y podía dejar la revisión de `dist/` sobre una construcción vieja.

Construido con T045.

- **Tokens en Ingreso y P3 a P6.** Ingreso, P3, P4, P5 y P6 usan solo los tokens de `@theme`, así que la prueba de contraste exige ahora que ninguna clase de `src` use un color de la paleta de Tailwind, y la lista `SIN_TOKEN_HASTA_T045` deja de existir. Cada pantalla pone sus bloques en la tarjeta blanca de P2 y sus títulos en serif. Ingreso lleva un filete institucional arriba del formulario y el botón «Ingresar» a todo el ancho, y P3 pone «Antes de subir» en una tarjeta con filete institucional y el archivo en un recuadro punteado con el anillo de foco. P4 muestra el estado de la carga en una tarjeta con un filete del color de su estado, que acompaña a la palabra escrita y nunca la reemplaza, y la constancia en otra tarjeta que a 375 px apila cada rótulo sobre su valor. P5 pone cada carga en una tarjeta, con el filete verde de la publicada, y P6 pone cada sección y cada fila en una tarjeta, con la franja provisional en los colores del aviso.
- **Barra del logro de P6 (US-78).** La barra vive dentro de un elemento con role="img" y un aria-label como «Logro 76,5 %, meta 80 %, debajo de la meta» (propuesta), y el dibujo de adentro conserva `aria-hidden`, como pide US-41 de la spec 004. Los colores de la barra siguen en `COLORES` de `MisLogros.tsx`, en hexadecimal, porque las pruebas de la spec 004 fijan sus valores.

- **Uso a 375 px y con teclado (T048).** Ingreso y P2 a P7 no se desplazan de lado a 375 ni a 1100 px, y cada control visible mide al menos 24 por 24 px (FR-029), también el «Elegir archivo» de P3 que el lector de pantalla no oye. La casilla «Mostrar solo las secciones que faltan» de P7 pasa de 16 a 24 px (`size-6`), porque medía 16 por 16. La tabla de rechazos de P4 se desplaza dentro de su región, que el teclado alcanza y mueve con las flechas, y la página no. En P3 el foco recorre «Salir», el menú, el selector «Periodo», el archivo, «Subir» y «Volver a mis secciones», cada uno con el anillo del token `foco`, y «Antes de subir» se lee entre el periodo y el archivo sin tomar el foco, porque no es un control. El menú principal se usa con Tab y Enter y marca la pantalla nueva con `aria-current="page"`.

### 12.5 Pruebas

`tests/spec008/periodo_elegido.test.tsx` cubre los escenarios `@delegado_a_vitest` de US-73 y `tests/spec008/alcance_coordinacion.test.tsx` los tres de US-71, con un `it` por escenario y su título exacto, que anotan los pasos de pytest-bdd del Back. Desde T046, el `it` del escenario «La coordinación del curso trabaja 2026-1 en P2, P5, P6 y P7» recorre P7, P2, P5 y P6 y exige la ruta 17 con periodo=2026-1, sin el `it.todo` que dejó T042. `tests/servicios/api.test.ts` cubre `listarPeriodos()` y el periodo de `listarCargas()`. `tests/spec008/carga_quimica.test.tsx` cubre los seis escenarios `@delegado_a_vitest` de US-77, con un `it` por ejemplo del esquema de los motivos de fila, y la prueba del motivo desconocido recorre los motivos RECHAZA_FILA de la sección 6 del contrato y exige un consejo para cada uno.

`tests/spec008/sistema_visual.test.tsx` cubre los escenarios `@delegado_a_vitest` de US-81, con la fila «P7 esperando» del esquema de estados desde T046, que abre P7 con la cuenta de la coordinación del curso porque la ruta 17 responde 403 al profesor, y una parte de Vitest del escenario `@playwright` de la tabla de rechazos de US-82, la región con su nombre y tabindex 0. Desde T045, la prueba de contraste exige que ninguna clase de `src` use un color de la paleta de Tailwind. La prueba de recursos de terceros revisa también `dist/`, así que exige una construcción previa. La CI corre `npm run build` antes de `npm test`, y en local se construye antes de correrla. Los escenarios `@playwright` de US-82 viven en `e2e/visual.spec.ts` desde T048, con la API simulada de `e2e/api_simulada.ts`, que responde cada `/api` con `page.route` y las respuestas de `tests/respuestas.ts` y anota la ruta que no simula para que la prueba falle. Corren con `npx playwright test e2e/visual.spec.ts`, sin API local ni contraseñas, porque `playwright.config.ts` levanta su propio Vite en el puerto 5199 (`PUERTO_VISUAL`) y lo apaga al terminar, salvo contra una vista previa de Vercel. Cada prueba mira primero a 375 px y después a 1100 px.

`tests/spec008/r17_industrial.test.tsx` cubre los dos escenarios `@delegado_a_vitest` de US-78, la fila de P6 de la 701 con «Debajo de la meta» y la de la 702 con «En la meta», y exige en las dos que la barra del logro tenga un aria-label con el porcentaje, «meta 80 %» y el resultado en palabras.

`tests/spec008/avance_del_curso.test.tsx` cubre los tres escenarios `@delegado_a_vitest` de US-79 y `tests/pantallas/Avance.test.tsx` los de US-65 de la spec 007 (su T045) y la fila de P7 del esquema «El menú marca la pantalla actual» de US-63, con un `it` por escenario o por fila de Ejemplos. «Atrás desde P4 abierta con «Ver resultado» vuelve a P7» queda como `it.todo`, porque espera a US-52 de la spec 005. El `it` de «Sin la etapa B, la coordinación del curso sigue el avance en P2» prueba P2 tal como ya la ve la coordinación del curso y pasa también sin el código de T046, como prueba de regresión.

`tests/spec008/guia_y_privacidad.test.ts` cubre los seis escenarios `@delegado_a_vitest` de US-87 (T049) sobre `docs/capacitacion/guia_quimica.md`, la guía de la capacitación por rol. `tests/spec008/cotejo_guia.ts` lee cada archivo de `src/` con `parseAst` de Vite, sin los comentarios, y acepta una cita entre comillas latinas de la guía solo si aparece en un literal, una plantilla o el contenido de un elemento JSX. Una variable vale cualquier texto si la parte fija pone al menos la mitad de las letras de la cita, y un mensaje de la API, que termina en punto o en signo de pregunta, puede venir también de un mensaje entre comillas latinas del contrato con otros números. Un botón o un título se buscan solo en `src/`. Los dos escenarios `@playwright` de US-87 corren en el humo de T053.

### 12.6 P7 Avance del registro (US-65 de la spec 007 y US-79)

Construido con T046, con la ruta 17 de la sección 15.5 del contrato todavía sin código en el Back (T038), así que las pruebas usan la API simulada.

- **Llegada.** `pantallaDeLlegada(usuario)` de `App.tsx` (J-46 de la spec 007) lleva al COORDINADOR, de la carrera o del curso, a P7 y al PROFESOR a P2, al abrir la aplicación con sesión y al ingresar, también después de un 401. El botón «Volver a mis secciones» de P3 y P4 y «Volver» de P6 siguen llevando a P2, la deuda que anota la spec 007 en «Fuera de alcance».
- **Menú.** El COORDINADOR ve primero el botón de P7, «Avance del registro» o «Avance del registro del curso» (`rotuloDeAvance()`, propuestas), con `aria-current="page"` cuando P7 está a la vista. El PROFESOR no lo ve.
- **Pantalla.** `pantallas/Avance.tsx` pide `GET /api/avance` con el periodo elegido. Muestra con role="status" el resumen «1 de 5 secciones con carga publicada.», con «sección» en singular para una sola, y, si el conteo trae secciones SIN_PLAN, «1 sección sin plan de medición, en la que su profesor no puede subir el export.» (propuestas). Las secciones van agrupadas por asignatura en el orden de la API, cada grupo en una región con el código y el nombre, y cada fila dice «701 · Publicada», «702 · La última carga se rechazó», «703 · Sin carga», «704 · Sin profesor asignado» o «Sin plan de medición» (propuestas), con una marca de color oculta al lector de pantalla. La cifra del resumen sale del `conteo` de la API, y P7 no calcula la etapa.
- **Filtro.** «Mostrar solo las secciones que faltan» (propuesta) deja las secciones cuya etapa no es PUBLICADA y, desde la spec 013, también las PUBLICADA con `r17.listo` falso, en el mismo orden y sin cambiar el resumen, y vive solo en el estado de React. Si no falta ninguna, es decir, todas están publicadas con su R-17 listo, P7 dice «No falta ninguna sección.» (propuesta).
- **Carga.** Una fila con `carga_id` ofrece «Ver resultado» (propuesta), que abre P4 de esa carga, el único lugar del R-17.
- **Sin secciones y errores.** Sin secciones, P7 dice la lista vacía de su alcance («La carrera no tiene secciones en este periodo.» o «El curso no tiene secciones en este periodo.») sin resumen ni filtro. Un error de la ruta 17 se muestra con su `detail` y ninguna fila.
- **Lo que no muestra.** P7 no muestra porcentajes, niveles ni el campo `profesores`, cuyos correos esperan a D-47 en Ambiental y a D-51 en Industrial (US-66 de la spec 007). La navegación por fragmento `#/avance` espera a US-52 de la spec 005.

## 13. Spec 009, resumen del curso para la coordinación

La spec 009 del Back (`specs/009-resumen-del-curso/`, aprobada por Jefferson el 2026-11-24) lleva a la coordinación la página «Resumen Curso» del tablero de Power BI de Stefanny Montaño, con las cifras de la ruta 20 y sin recalcularlas (ADR-010 y BR-RESULTADOS-15). No agrega dependencias.

### 13.1 Qué cambia en `src/`

> **Nota del 2026-12-09.** `obtenerResumenCurso()` y `listarCursosDelResumen()` se eliminaron con las rutas 20 y 21 en el Front. P8 lee la ruta 28 por `src/servicios/tablero.ts` (sección 17), y `periodoCerrado()` y `asignaturaCerrada()` de `servicios/api.ts` siguen validando los pedidos de la descarga de la ruta 22 y de la ruta 19.

- `servicios/api.ts` suma `obtenerResumenCurso(periodo, asignatura)` y `listarCursosDelResumen(periodo)`. Las dos piden el periodo y lo validan con el patrón AAAA-C de `periodoCerrado()`, y la asignatura solo admite de uno a doce dígitos, o el pedido no sale y se lanza el 422 de la forma de la petición (S7044 y S8476 de SonarCloud). `servicios/tipos.ts` suma los tipos de las dos respuestas, `servicios/formato.ts` suma `promedio()` y `complementoDelPorcentaje()` y `servicios/rotulos.ts` suma `ROTULO_RESUMEN`.
- `App.tsx` suma la vista «resumen» con su fragmento (sección 10.3) y el botón «Resumen del curso» del menú, entre «Avance del registro» y la pantalla de secciones. Solo el COORDINADOR lo ve, y el fragmento `#/resumen` del profesor cae a su pantalla de llegada. `pantallas/Avance.tsx` ofrece «Ver el resumen del curso» en cada asignatura, que abre P8 con ese curso.

### 13.2 P8 Resumen del curso (US-92 y US-93)

> **Reemplazada el 2026-12-09.** La enmienda de la spec 011 rehace P8 como la página «Resumen Curso» del tablero, con la ruta 28, sus segmentadores y los nombres de los profesores. Lo que sigue describe el P8 anterior, que usaba las rutas 20 y 21, y vale como historia. El P8 vigente está en la sección 17.

- **Cifras del curso.** Por cada PI del plan, P8 escribe «23 de 33 alumnos en el nivel esperado o superior (69,7 %)», «Promedio de calificación 2,91 de 4», «1 de 3 secciones publicadas en la meta», «1 sección sin carga publicada» y los alumnos sin evidencia, que no entran en el porcentaje ni en el promedio. La barra del curso tiene dos tramos, con su leyenda escrita («Nivel esperado o superior, 23 alumnos, 69,7 %» y «Debajo del nivel esperado, 10 alumnos, 30,3 %») y la línea de la meta. El segundo tramo es el resto hasta 100 de la cifra de la API y no otra medición.
- **Tabla de secciones.** Una fila por sección, en orden de número y nunca de porcentaje, con los calificados, el porcentaje con su fracción, el promedio y «En la meta» o «Debajo de la meta». Cada barra marca «Meta 80 %» con una línea y con texto, y lleva `aria-hidden`, porque la fila escribe la cifra. La sección sin carga dice «Sin carga publicada» y no dibuja una barra de 0 %. La tabla vive en una región con nombre y `tabindex` 0, como la de rechazos de P4, así que a 375 px se desplaza dentro de su región y no la página.
- **Sin carga y sin nombre (2026-12-07).** «N secciones sin carga publicada» es `conteo.total - conteo.publicadas` y no `sin_dato`, que también cuenta las publicadas sin veredicto (una sección publicada sin calificaciones en el PI o con la meta sin definir), que la tabla dice en su fila. Cuando la ruta 20 responde `asignatura.nombre` en `null` (curso sin secciones al alcance), el subtítulo dice «450002, periodo 2026-1» y el selector «Curso» solo el código, sin escribir «null».
- **Lo que no mide.** Un curso sin cargas publicadas dice «Todavía no hay cargas publicadas en este curso.» y no dibuja barras. Con la meta o el nivel esperado sin definir, P8 lo escribe y no dibuja la línea ni el porcentaje. Un curso fuera del alcance dice «No hay cifras de este curso en este periodo para su cuenta.» sin revelar si existe.
- **Provisional.** Con `provisional` verdadero, P8 muestra la franja «Cifras provisionales.» con el estilo de aviso de P6. La respuesta de la ruta 20 no trae el conjunto de reglas, así que el texto es general (propuesta).
- **Selector de curso (US-93).** P8 pide la ruta 21 y muestra el selector «Curso» solo con dos o más cursos. Con el curso que trae el enlace de P7, la ruta 20 no espera a la 21, y la falla de la 21 no detiene la pantalla.
- **Lo que no muestra.** Sin profesores, sin correos, sin torta de secciones (J-62), sin biblioteca de gráficos (J-24) y sin escribir en el almacenamiento del navegador. Sin periodo elegido, P8 lo dice y no pide nada.

### 13.3 Pruebas

> **Nota del 2026-12-09.** `tests/spec009/api_resumen.test.ts`, `e2e/humo_resumen.spec.ts` y las rutas 20 y 21 de `e2e/api_simulada.ts` ya no existen. Las pruebas vigentes de P8 son `tests/tablero/*`, `tests/spec009/resumen_del_curso.test.tsx` reducido a tres pruebas del menú, del enlace desde P7 y del fragmento `#/resumen`, `e2e/humo_tablero.spec.ts` y, para el R-18 desde P8, `e2e/r18_en_p8_y_p2.spec.ts`. `tests/tablero/total_ponderado.test.tsx` comprueba que el Total y la tarjeta «Promedio Nota» pesan a cada sección por sus estudiantes, y `tests/spec011/documentacion_frontend.test.ts` que cada ruta de este documento existe o la declara borrada una nota fechada de su sección. El texto de abajo describe las pruebas anteriores.

`tests/spec009/resumen_del_curso.test.tsx` cubre los seis escenarios `@delegado_a_vitest` de US-92, con un `it` por escenario y su título exacto, y el selector de US-93, cuyos dos escenarios prueba el Back con pytest-bdd, y `tests/spec009/api_resumen.test.ts` las validaciones cerradas de las rutas 20 y 21. El escenario `@playwright` de US-92 vive en `e2e/visual.spec.ts` (P8 a 375 y a 1100 px, con las rutas 20 y 21 en `e2e/api_simulada.ts`). La prueba de humo de P8 está escrita en `e2e/humo_resumen.spec.ts` y espera las contraseñas de la vista previa, que asigna Jefferson (T033).

## 14. Spec 014, identidad visual de la Universidad de Lima

La spec 014 del Back (US-119 a US-123, aprobada el 2026-12-05) cambia los valores de los tokens de la sección 12.4 por los de la Universidad de Lima, sin cambiar sus nombres, ningún texto ni ningún flujo (ADR-013).

### 14.1 Qué cambia en `src/`

- **Tokens.** Papel #F4F4F4, tinta #1D1D1B, tinta suave #595959, línea #DEDEDE, borde de campo #767676, institucional #C93C0C con texto blanco, institucional hondo #A8350A y el token nuevo `marca` #FF5117, que solo decora sobre blanco. El ocre, el paso actual, el foco y los colores de cada estado no cambian. Las fuentes nombran DIN Next LT Pro y Bahnschrift, y los títulos suman DIN Alternate, sin declarar fuentes (J-59 y J-88).
- **Encabezado.** Blanco y de ancho completo, con el logo `public/logo-ulima.svg` como `<img>` sin enlace ni foco, el nombre del sistema y el menú en mayúsculas por CSS y la pantalla actual subrayada en `marca`. La página lleva un borde `marca` arriba en el celular y a la izquierda desde 768 px.
- **Controles y mensajes.** El botón principal es naranja con negrita y el secundario blanco con borde oscuro, los dos en minúscula normal (J-91). Mensajes, espera y tarjetas de estado llevan un borde completo del color de su tono, sin barra lateral.
- **Tablas y gráficos.** Las cabeceras `thead th` van en mayúsculas de 12 px por una regla de `@layer base`. El fondo de las barras pasa a #E6E6E6, y la línea de la meta de P8 lleva un contorno blanco para verse sobre el tramo azul. Los colores de los datos no cambian (J-92).
- **Corrección de P4 (2026-12-05).** La barra del logro de «Cómo va su sección» usa el token `dato` (#1E3A8A), el azul del tramo del curso de P8, porque el token `institucional` pasó a ser el naranja de la acción (J-92). Las cabeceras de esa tabla bajan de línea y sus celdas llevan 8 px de relleno lateral, así que a 1100 px la tabla cabe entera, con la meta y el estado a la vista.
- **P7.** `src/pantallas/Avance.tsx` no cambia, porque lo cambia la rama de la spec 012. P7 toma la identidad por los tokens.

### 14.2 Pruebas

> **Nota del 2026-12-09.** `e2e/humo_resumen.spec.ts` se borró con el P8 anterior. La guardia de correos sin distinción de mayúsculas de P8 la lleva ahora `e2e/humo_tablero.spec.ts`.

`tests/spec014/identidad_visual.test.tsx` cubre los 14 escenarios `@delegado_a_vitest` de la spec 014, con un `it` por escenario y su título exacto, y `e2e/identidad_ulima.spec.ts` los 7 escenarios `@playwright`, con la API simulada de `e2e/api_simulada.ts`. Las guardias de correos de `e2e/humo_resumen.spec.ts` ignoran mayúsculas desde esta spec.

## 15. Spec 012, los R-17 del curso en un .zip desde P7

La spec 012 del Back (`specs/012-zip-r17-coordinacion/`, aprobada por Jefferson el 2026-12-02, «Apruebo la 012») lleva a P7 la descarga de los R-17 listos de un curso en un solo .zip, para que la coordinación lo suba una vez al Portafolio de Medición de la Colección de Blackboard con «Cargar paquete ZIP». El .zip lo arma el Back en la ruta 19 (ADR-012), y P7 solo lo pide, lo guarda y explica dónde subirlo. No agrega dependencias. Los textos entre comillas de esta sección salen de `pantalla_zip_en_p7.feature` del Back y llevan su marca «(propuesta)», porque ningún `.feature` los fija todavía como definitivos.

### 15.1 Qué cambia en `src/`

- `servicios/api.ts` suma la descarga de la ruta 19 con `fetch` y credenciales, que lee el cuerpo como `blob` y toma el nombre del archivo de la cabecera `Content-Disposition`. Una navegación directa no muestra el `detail` de un 409 o de un 413, y por eso la descarga no es un enlace (AD-130). Valida el periodo y la asignatura con `periodoCerrado()` y `asignaturaCerrada()` (nota del 2026-12-09 en la sección 13.1), y si no pasan, el pedido no sale.
- `servicios/tipos.ts` suma el objeto `r17`, con `listo`, `motivo` y `provisional`, a cada sección de la respuesta de la ruta 17 (sección 18.3 del contrato).
- `pantallas/Avance.tsx` suma, en el bloque de cada curso, el conteo, el motivo de cada sección que no está lista, el botón, las instrucciones de subida y la franja de los provisionales. P7 no recalcula la disponibilidad del R-17, porque la decide el Back con una sola función (FR-009).

### 15.2 P7 con el .zip (US-112)

- **Conteo.** El bloque de cada curso dice «2 de 4 secciones con R-17 listo.» (propuesta). N es el número de secciones del curso con `r17.listo` verdadero y M el de secciones del curso en la respuesta de la ruta 17, y P7 escribe esas cifras sin recalcularlas.
- **Motivo de cada sección.** Una sección con `r17.listo` falso dice por qué. `DECLARACION_PENDIENTE` se escribe «Declaración pendiente.» y `SIN_CARGA_PUBLICADA` se escribe «Sin carga publicada.» (propuestas). `SUPERA_PLANTILLA` reutiliza el mensaje de la ruta 7, «La sección supera las filas de la plantilla del R-17.» (propuesta). Una sección sigue en «Publicada» en su etapa aunque su motivo sea `DECLARACION_PENDIENTE`, porque la etapa y el R-17 listo son dos cosas distintas (BR-AVANCE-03 y BR-AVANCE-06). El filtro «Mostrar solo las secciones que faltan» es el de la spec 007 y sigue la etapa, así que oculta también la sección «Publicada» cuyo R-17 no está listo, y su motivo se lee con el filtro apagado. Las cifras del conteo no cambian con el filtro.
- **Botón.** «Descargar los R-17 del curso (.zip)» (propuesta) aparece solo si N es mayor que 0. Al pulsarlo, P7 pide la ruta 19 con el periodo elegido y la asignatura del bloque, y guarda el archivo con el nombre de la cabecera, que desde el 2026-12-15 es el del curso en mayúsculas, por ejemplo `5643 QUÍMICA GENERAL.zip` (sección 15.5). Un clic arma un libro por sección en el Back, así que el botón queda deshabilitado mientras espera (AD-132).
- **Mientras espera.** El botón deshabilitado dice «Preparando el .zip…» (propuesta). Al llegar la respuesta, P7 guarda el archivo y vuelve a habilitar el botón.
- **Si la ruta 19 responde un error.** Un 409 o un 413 se muestra con su `detail` junto al botón, y P7 no guarda ningún archivo. El 409 trae «Ninguna sección del curso tiene R-17 listo en el periodo.» (propuesta), y el 413 trae «El .zip del curso supera el tamaño que el servidor puede entregar. Descargue los R-17 de cada sección en Cargas.» (propuesta).
- **Curso sin R-17 listo.** Con N igual a 0, el bloque dice «Ninguna sección del curso tiene R-17 listo.» (propuesta) y no trae el botón. Este texto es de la pantalla y no es el `detail` del 409 de la ruta 19, que lleva «en el periodo».
- **Instrucciones.** Junto al botón, P7 dice «Suba el .zip en el Portafolio de Medición, dentro de la carpeta del curso de este periodo, que lleva el mismo nombre del .zip. Entre primero a esa carpeta y elija «Cargar paquete ZIP» o, en la versión nueva de Blackboard, «Cargar» y luego «Cargar y descomprimir». Después marque la casilla para sobrescribir el archivo existente con el mismo nombre. Cada sección queda en su propia carpeta. Si lo sube en otra carpeta, Blackboard crea ahí las carpetas de las secciones.» (propuesta). El texto va con cualquier curso, porque el .zip se descomprime en la carpeta donde la persona está parada (Staging, 2026-11-26). Desde la 0.17.1 nombra también «Cargar» y luego «Cargar y descomprimir», porque T080 encontró en Staging, con Learn 4001.9, ese nombre en lugar de «Cargar paquete ZIP» (2026-12-15). No trae ningún enlace mientras D-63 siga abierta, y con el enlace de la carpeta de la carrera cuando esa decisión lo dé.
- **Franja de los provisionales.** Si alguna sección del .zip es provisional, P7 suma la franja «Estos R-17 son provisionales. Cuando se publique el definitivo, borre en Blackboard el archivo que termina en _PROVISIONAL.» (propuesta). El definitivo se llama sin el sufijo y no sobrescribe al provisional, y por eso el borrado es a mano (D-64).
- **Quién lo ve.** Solo el COORDINADOR, de la carrera o del curso, porque P7 es suyo. La coordinación de la carrera descarga un .zip por curso, y el .zip de toda la carrera queda fuera mientras D-61 siga abierta. El PROFESOR no ve el botón ni P7 en su menú.
- **Lo que no muestra ni guarda.** P7 no muestra cifras del R-17, nombres de profesores ni correos, y no escribe en el almacenamiento del navegador. El archivo que baja el navegador no entra al repositorio.

### 15.3 Pruebas

Los diez escenarios `@delegado_a_vitest` de US-112 (nueve hasta la enmienda del 2026-12-15, sección 15.5) se prueban con Vitest y la API simulada, con un `it` por escenario y su título exacto (por ejemplo `tests/spec012/zip_en_p7.test.tsx`, nombre propuesto), y cada prueba cubre lo que debe pasar y lo que no. Cubren el conteo y el botón, el motivo de cada sección, la descarga con el nombre de la cabecera y el botón deshabilitado, el 409 y el 413 sin archivo guardado, las instrucciones sin enlace, la franja de los provisionales, el curso sin R-17 listo sin botón y el profesor sin botón. El escenario `@playwright` de US-112 es el humo de P7 contra `scripts/api_local.sh` con la siembra de Química, con la descarga en una carpeta temporal fuera de todo repositorio y sus entradas leídas con `zipfile` (T050). La parte de la guía de la coordinación con el .zip inventado de Staging la escribe T040 en `docs/capacitacion/`, y `tests/spec008/guia_y_privacidad.test.ts` la coteja con `src/` cuando exista.

### 15.4 Lo que esta sección deja abierto

1. **El texto de `SUPERA_PLANTILLA`.** Queda fijado en `Avance.tsx` con el mensaje de la ruta 7, «La sección supera las filas de la plantilla del R-17.», como propuesta, y lo comprueba `tests/spec012/zip_en_p7.test.tsx`. Si la carrera pide otro texto, cambia en un solo lugar.
2. **De dónde sale que el .zip es provisional.** Desde la enmienda de FR-012 del 2026-12-14, la ruta 17 informa `r17.provisional`. P7 revisa todas las secciones del curso, incluidas las que oculta el filtro. Muestra el aviso si algún R-17 listo trae `provisional` verdadero o si un Back anterior omite ese campo en algún R-17 listo.
3. **El singular de «N de M secciones con R-17 listo.».** Queda fijado como «1 de 1 sección con R-17 listo.» (propuesta), con la misma palabra singular que el resumen del avance, y lo comprueba `tests/spec012/zip_en_p7.test.tsx`.
4. **Las decisiones de la carrera.** D-61, D-63, D-64 y D-65 siguen con su valor provisional. D-62 se cierra el 2026-12-15 con el formato del Portafolio de Claudia León (sección 15.5).
5. **La navegación por fragmento.** `#/avance` sigue esperando a US-52 de la spec 005, como en la sección 12.6.

> **Cambio del 2026-12-10 (enmienda de la spec 011, P8).** P8 suma la leyenda «Competencias y Student Outcomes» debajo del lienzo, con la lista de definiciones de `pantallas/ResumenCurso.tsx` y `leyendaDeCompetencias()` de `servicios/tablero_vistas.ts`. Las claves nuevas de la ruta 28 son opcionales (contrato, sección 17.2), y sin ellas P8 no la escribe.

### 15.5 Cambio del 2026-12-15, el nombre del .zip y su estructura

> **Cambio del 2026-12-15 (spec 012, FR-004, FR-005, FR-010 y FR-011 enmendados, J-193).** La enmienda sale del correo de Claudia León y cierra D-62. La ruta 19 responde `Content-Disposition: attachment; filename="R017_5643_2026-1.zip"; filename*=UTF-8''5643%20QU%C3%8DMICA%20GENERAL.zip`, y sus entradas son `701/R017_5643_701_2026-1_PROVISIONAL.xlsx`, sin carpeta de periodo ni de curso. El texto anterior de las instrucciones decía «del curso de coordinación de su carrera» y terminaba en «Blackboard crea ahí una copia».

- **Nombre del archivo.** `nombreDelZip` de `servicios/api.ts` lee primero `filename*`, lo decodifica dentro de un `try`, lo pasa a NFC y lo acepta solo si cumple la lista cerrada. La lista pide el código de 4 o 6 cifras, un espacio y el nombre con las mayúsculas de la A a la Z, Á, É, Í, Ó, Ú, Ü y Ñ, cifras, espacios y los signos ( ) . , ' -, sin un espacio ni un punto antes de «.zip», sin «..» y de 100 caracteres como máximo antes de «.zip». Un `filename*` escrito dentro del valor de otro parámetro entre comillas no cuenta. Si no cumple, usa `filename` cuando cumple su patrón ASCII de siempre y, si no, `R017_{asignatura}_{periodo}.zip`.
- **Pruebas.** `tests/spec012/api_zip.test.ts` cubre la lectura de `filename*` y sus rechazos, y `tests/spec012/zip_en_p7.test.tsx` trae el escenario «Un nombre de la cabecera que no cumple la lista cerrada no se usa» con las cinco filas del `.feature`, y el caso completo queda en «El botón descarga el .zip con su nombre y se deshabilita mientras espera».

### 15.6 Cambio del 2026-12-15, un .zip por SO en P7 y un enlace por SO en P4

> Cambio del 2026-12-15 (spec 024 del Back, US-318 y US-319, J-197 y J-198). El Portafolio de Medición se guarda como Ciclo, SO y curso, así que P7 ofrece un .zip por SO y P4 un R-17 por SO. El contrato está en la sección 23 de `docs/03-api/contrato.md`, y los textos nuevos son los de R24-010 a R24-013 de `textos.md` de la spec 020.

> Cambio del 2026-12-15, por la noche (enmienda de J-196 de la spec 024 del Back). El aviso del R-18 de la región de cada botón se retira, y `descargarZipDelCurso` ya no devuelve `r18` sino que trata un .zip sin R-18 como error. Lo vigente está en la sección 15.7.

- P7 (`pantallas/Avance.tsx`) lee el campo opcional `so` de cada sección de la ruta 17 (`servicios/tipos.ts`). Si la unión de los SO de las secciones del curso tiene al menos un número, el bloque del curso trae un botón «Descargar el .zip del SO {n}» por SO, de menor a mayor, también en un curso de un solo SO, y ya no trae el botón del curso. Sin el campo, o con la lista vacía, queda el botón y la ayuda de hoy, porque un Back de la 0.17.0 ignora `so` y entrega el archivo completo.
- Cada botón pide la ruta 19 con `so` y espera por su cuenta. La clave de la espera, del error y del aviso es el curso más el SO, así que solo el botón pulsado queda deshabilitado con «Preparando el .zip…» y, al terminar, el foco vuelve a ese botón, salvo que la persona ya lo haya puesto en otro control. Un 409, un 413 o un 422 se dice con su `detail` junto al botón. `descargarZipDelCurso` de `servicios/api.ts` suma `so` a la consulta solo si viene, valida que sea un entero de 1 a 20 y devuelve también `r18`, que es lo que trae la cabecera `X-ABET-R18` o `null`. El nombre del archivo sigue la regla de la sección 15.5 y, si ningún nombre de la cabecera la cumple, el respaldo con `so` es `R017_{asignatura}_{periodo}_SO{n}.zip`.
- Junto a cada botón hay una región `role="status"` que existe vacía desde el primer dibujo y no mueve el foco. Cuando `r18` es distinto de `INCLUIDO`, esa región dice «Este .zip no trae el R-18 del SO {n}, porque el R-18 del curso todavía no se puede descargar. Vea el motivo en «Ver el resumen del curso» y luego en «Ver el R-18 del curso».». La cabecera se lee sin `Access-Control-Expose-Headers`, porque la API y el Front comparten origen por el rewrite.
- La ayuda de los botones por SO es `INSTRUCCIONES_DEL_ZIP_POR_SO`, que dice en qué carpeta se sube cada .zip y ya no dice que la carpeta lleva el nombre del .zip. El profesor no ve estos botones, porque P7 no está en su menú.
- P4 (`pantallas/ResultadoCarga.tsx` y `componentes/EnlaceR17.tsx`) ofrece un enlace «Descargar el R-17 del SO {n}» por SO cuando los indicadores de la ruta 13 traen dos SO o más. Cada enlace lleva `?so={n}` en su `href`, pide la ruta 7 con `fetch` y credenciales, y espera por su cuenta con «Preparando R-17…». Con un SO, sin indicadores o ante un Back anterior queda el enlace de hoy, y sin la declaración vigente queda el botón deshabilitado, sin enlaces por SO. `urlR17` y `descargarR17` aceptan `so` y su respaldo de nombre es `R017_carga_{id}_SO{n}.xlsx`.
- Las pruebas de `tests/spec024/` cubren los escenarios `@delegado_a_vitest` de `pantalla_zip_por_so_en_p7.feature` y `enlace_r17_por_so.feature`, con un `it` por escenario y su título exacto. El escenario `@playwright` es el humo de la spec y entra aparte.

### 15.7 Cambio del 2026-12-15, el .zip por SO exige el R-18 (enmienda de J-196)

> Cambio del 2026-12-15 (enmienda de J-196 de la spec 024 del Back, FR-269 a FR-271, AD-412 y AD-413). Jefferson decidió que el .zip por SO no sale sin su R-18 («No, es necesario declarar»). Desde el Back 0.19.0 la ruta 19 con `so` rechaza el .zip cuando la ruta 22 no entregaría el R-18, con el estado y el motivo de la ruta 22 y el código en `X-ABET-R18` (sección 23.8 de `docs/03-api/contrato.md`). Los textos nuevos son R24-015 a R24-017 de `textos.md` de la spec 020.

- `servicios/api.ts`. `ErrorApi` suma el campo `r18`, que `aErrorApi` lee de la cabecera `x-abet-r18` de la respuesta de error, o `null`. Con `so`, `descargarZipDelCurso` devuelve el archivo solo si el 200 trae `X-ABET-R18: INCLUIDO`. Un 200 con otro valor o sin la cabecera, que solo da un Back 0.18.x en una vuelta atrás, lanza un `ErrorApi` con «El .zip del SO {n} llegó sin el R-18 del curso y no se guardó. Revise el R-18 del curso antes de descargarlo de nuevo.» y el `r18` de la cabecera, así que P7 no guarda nada (AD-412). Sin `so` la función no cambia.
- `pantallas/Avance.tsx`. El aviso del R-18 y su estado se retiran, y la región `role="status"` de cada botón dice solo la espera. Ante un rechazo, P7 escribe el `detail` sin reescribirlo en el `Mensaje tipo="error"` del botón de su SO y, si `r18` es `SIN_DECLARAR` o `DESACTUALIZADO`, suma debajo el botón secundario «Ver el R-18 del curso», que llama a la prop nueva `alVerR18` con el código del curso. Con otro código, sin la cabecera, ante un 413 o en el .zip sin `so` no hay botón. `INSTRUCCIONES_DEL_ZIP_POR_SO` empieza con «Cada .zip trae el R-18 de su SO, así que el análisis del curso debe estar declarado antes de descargarlo.» (FR-271).
- `App.tsx` pasa `verR18` a P7 como `alVerR18`, la misma función que usa P8, así que P12 abre con el periodo de la cabecera, que es el que usa P7 (AD-413).
- `tests/spec024/zip_exige_r18_en_p7.test.tsx` cubre los escenarios `@delegado_a_vitest` enmendados de `pantalla_zip_por_so_en_p7.feature`, con el botón hacia P12 solo en los dos códigos que se resuelven declarando, el 200 sin INCLUIDO que no se guarda y la ayuda nueva. El humo de SC-155 corre aparte con la siembra sin declarar del Back.

> Cambio del 2026-12-18 (spec 025 del Back, FR-347, AD-476, AD-477 y J-215). `pantallas/Avance.tsx` retira el botón bajo el error y el estado `codigosDelR18`. «Ver el R-18 del curso» pasa a ser el tercer botón del grupo de la cabecera de cada tarjeta de curso, después de «Ver el resumen del curso» y «Ver el histórico por profesor», con `botonSecundario` como sus vecinos, `aria-describedby` hacia el h2 del curso y en todos los estados del curso, sin pedir la ruta 29. Ante un rechazo, la salida es ese botón, y la tarjeta trae uno solo. `tests/spec024/zip_exige_r18_en_p7.test.tsx` y `tests/spec025/r18_desde_p7.test.tsx` lo cubren, y `e2e/ancho_estable.spec.ts` mide los tres botones a 375, 1100 y 1920 px.

## 16. Spec 015, cuántos alumnos le faltaron a la sección para la meta

> **Cambio del 2026-12-10 (spec 021, J-161).** P4 deja de dibujar una tarjeta por PI con su rejilla de cuadritos y la leyenda de la rejilla, y `componentes/TarjetaDeLaMeta.tsx` se borra. La frase de alumnos y la nota de los alumnos sin evidencia pasan a las cifras de cada PI en «Análisis por indicador» (sección 20), y lo demás de esta sección sigue vigente.

> **Cambio del 2026-12-11 (spec 021, J-181).** La tarjeta por PI vuelve a P4, pero es la tarjeta del logro de P6 (`componentes/LogroDelPi.tsx`), con la barra del logro, la frase de alumnos y el reparto por nivel, y la rejilla de cuadritos no vuelve (sección 20.2).

La spec 015 del Back (US-124 a US-128, aprobada por Jefferson el 2026-12-05, «Apruebo la spec 015») responde en P4 si la sección llegó a la meta y cuántos alumnos le faltaron o por cuántos la pasó, con un aviso de los alumnos que no entran en el resultado y la misma frase en P6. Las cifras llegan del Back en las rutas 12 y 13 (secciones 12.2 y 13.2 del contrato) y el Front no compara ni redondea. Los textos marcados «(propuesta)» siguen como propuestas (J-98 y J-99).

### 16.1 Qué cambia en `src/`

- `servicios/tipos.ts` suma a `IndicadorDeCarga` y al indicador de la ruta 12 `alumnos_para_la_meta`, `faltan_para_la_meta` y `pasa_la_meta_por`, opcionales y con `null`, porque un Back anterior no los trae, y a `IndicadoresCarga` `alumnos_rechazados_por_nota` y `filas_rechazadas_por_codigo`, también opcionales.
- `servicios/meta.ts` (nuevo) reúne las funciones puras de los textos. `fraseDeAlumnos()` devuelve «Le faltó 1 alumno para llegar a la meta.» o «Le faltaron F alumnos para llegar a la meta.» solo cuando a la sección le faltan alumnos, y `null` cuando no le faltan o cuando falta una de las tres claves. Las demás arman el texto de los alumnos sin evidencia y el aviso de rechazos, con singular y plural. P4 y P6 usan la misma función de la frase (J-98).
- `componentes/ComoVaSuSeccion.tsx` abre con el aviso de rechazos, antes de la tabla de niveles (sección 20.2).
- `pantallas/ResultadoCarga.tsx` separa la ruta 13 de la 14. «Cómo va su sección» tiene su propio estado de carga y de error y va antes de «Rechazos», y el análisis por indicador conserva su espera y su error de la ruta 14 (J-97).
- `pantallas/MisLogros.tsx` suma la frase de alumnos en un elemento propio debajo de la línea de cada PI.

### 16.2 P4 «Resultado de la carga» (US-125, US-126 y US-128)

- **Orden.** Con una carga PUBLICADA, después del estado de la carga y sus avisos, va «Cómo va su sección» y después «Rechazos», los avisos de la carga y la constancia. Dentro van el aviso de rechazos, la tarjeta del logro de cada PI, la tabla de niveles, el texto provisional y la leyenda del semáforo (sección 20.2). Una carga que no está publicada no pide la ruta 13 y no muestra la sección.
- **Espera y error.** Mientras la ruta 13 no responde, un esqueleto con tres tarjetas del logro y la caja de la tabla anuncia «Cargando cómo va su sección» (sección 20.2). Un error de la ruta 14 no oculta la tabla, y un 404 de la ruta 13 deja P4 como un Back anterior a la spec 005.
- **Aviso de rechazos.** Una vez, antes de la tabla de niveles, con `alumnos_rechazados_por_nota` como alumnos y `filas_rechazadas_por_codigo` como filas, con los textos de FR-011 de la spec, sin una orden al profesor y sin repetir «Reemplazar carga». Sin rechazos no hay aviso.
- **Lo que no muestra.** Ninguna cifra del curso, de otras secciones o de otros profesores, ningún orden por resultado y una sola franja provisional. La coordinación ve la misma sección que el profesor. A 375 px nada desplaza la página a lo ancho.

### 16.3 P6 «Mis logros por Student Outcome (SO)» (US-127)

Cada PI con las tres cifras suma la frase de alumnos de `fraseDeAlumnos()` en un elemento propio, después de su línea vigente, que no cambia. Lo que no se mide, la sección sin carga y el PI sin calificaciones, conserva su texto sin frase. P6 no trae el aviso de rechazos, que vive en P4 (C-08 de la spec), y con un Back anterior queda como antes.

### 16.4 Pruebas

`tests/spec015/` cubre los escenarios `@delegado_a_vitest` vigentes de la spec 015, con un `it` por escenario y su título exacto, y `e2e/meta_de_la_seccion.spec.ts` sus escenarios `@playwright` con la API simulada de `e2e/api_simulada.ts`, que suma las claves nuevas. Las pruebas de la spec 005 sobre P4 siguen pasando.

## 17. Spec 011, P8, P9 y P10 idénticas al tablero

La enmienda del 2026-12-09 de la spec 011 reemplaza el diseño del 2026-12-07 de P9 y P10, que usaba las rutas 23 a 25, y rehace P8. Las tres pantallas reproducen el tablero de Power BI de Stefanny Montaño, leen una sola vez la ruta 28 (`GET /api/tablero`) y filtran y suman en el navegador. Los nombres de docentes y el orden por resultado se muestran en las tres, según la excepción de D-57 y BR-RESULTADOS-10 que amplía [ADR-011](../00-vision/adr/ADR-011-evolucion-y-competencias.md). El diseño, las cajas del lienzo y los tokens viven en `design-system/abet-ulima/pages/tableros.md`.

### 17.1 Pantallas, rutas y menú

| Pantalla | Archivo | Página del tablero | Dirección | Menú |
| --- | --- | --- | --- | --- |
| P8 | `src/pantallas/ResumenCurso.tsx` | «Resumen Curso» | `#/resumen`, y `#/resumen?asignatura=5643` desde P7 | «Resumen del curso» |
| P9 | `src/pantallas/HistoricoPorProfesor.tsx` | «Histórico por Profesor» | `#/historico`, que reemplaza a `#/evolucion`, y `#/historico?asignatura=5643` desde P7 | «Histórico por profesor» |
| P10 | `src/pantallas/CompetenciasPorNivel.tsx` | «Resumen Competencias - Nivel» | `#/competencias` | «Competencias por nivel del curso en el plan» (spec 026, sección 17.5) |

Los tres botones aparecen solo con `rol` COORDINADOR. `src/pantallas/EvolucionCurso.tsx`, `src/pantallas/Competencias.tsx` y los servicios de las rutas 23 a 25 se eliminan con el código de la enmienda. Con alcance CURSO, la ruta 28 trae las carreras de sus cursos y P10 lee sus competencias de `competencias[]` de cada fila, vacía si la carrera no tiene mapeo (D-60).

### 17.2 Archivos

- `src/servicios/tablero.ts` pide la ruta 28 y concentra las sumas con enteros de la sección 17.3 del contrato (AD-241). Sus vectores compartidos con el Back están en `tests/tablero/vectores_redondeo.json`.
- `src/componentes/tablero/*` reúne los visuales, que son los segmentadores de mosaico, de lista, jerárquico y de texto, el contenedor de un visual, las columnas, el área, las líneas, el gráfico circular, las barras apiladas, la tarjeta y la tabla con fila Total.
- `src/pantallas/ResumenCurso.tsx`, `HistoricoPorProfesor.tsx` y `CompetenciasPorNivel.tsx` componen cada lienzo con la caja de cada visual.
- `src/index.css` suma los tokens `tablero-*` en `@theme`, y `src/componentes/estilos.ts` los pares de contraste, que se usan solo dentro del lienzo (AD-243).

### 17.3 Modelo de estado

Cada pantalla guarda en memoria la respuesta de la ruta 28 y la selección de sus segmentadores. El estado de los segmentadores nunca pasa a `localStorage` ni a `sessionStorage` (AD-242). Cada elección de un segmentador es una transición pura `(estado, evento) => estado`, y las opciones de cada segmentador salen de las filas que dejan los demás, de modo que se filtran entre sí. Las medidas se derivan de las filas visibles en cada render, sin pedir otra respuesta. Un clic en una columna, una tajada o una fila no filtra los demás visuales (AD-252, J-131). Si la ruta 28 responde con error, la pantalla muestra el mensaje del Back en lugar del lienzo, y un 413 conserva el texto de la ruta.

### 17.4 Presentación

P8 colorea el porcentaje de cada sección con `en_meta`, con la meta del R-17, y escribe «Sin meta definida» si falta (AD-244, J-130). P10 colorea por rango, con el corte en el mínimo más el 80 % de la diferencia. Cada visual es un `figure`, cada gráfico es un `svg` con `role="img"` y una tabla `sr-only` con sus cifras, y cada segmentador es un `role="group"`. Desde 1180 px el lienzo mantiene la proporción 16:9, y por debajo los visuales se apilan en una columna. Con una sola fila o con porcentajes iguales, P10 deja todo en el tramo alto, como Power BI.

### 17.5 Cambio del 2026-12-18 (spec 026, el tablero por rol)

> **Cambio del 2026-12-18 (spec 026 del Back, T795 a T802).** P8, P9 y P10 dejan de reproducir el lienzo fijo del tablero de Power BI y se rehacen por rol. `src/componentes/tablero/Graficos.tsx`, `Lienzo.tsx`, `TablaDelTablero.tsx` y `ejes.ts` se eliminan, y con ellos las pruebas `tests/tablero/graficos.test.tsx`, `ejes.test.ts`, `rejilla_de_botones.test.tsx`, `total_ponderado.test.tsx` y `vistas.test.ts`. Las secciones 17.1 a 17.4 describen el diseño anterior y valen como historia en lo que dibujan; la lectura de la ruta 28, el estado de los segmentadores y los redondeos no cambian.

Las tres pantallas de la sección 17.1 son ahora una sola envoltura, `src/componentes/tablero/TableroPorRol.tsx`, que lee el estado de los segmentadores, pide el modelo de la pantalla a `armarPantalla()` de `src/servicios/piezas_del_tablero.ts` y lo dibuja. La vista sale de `vistaDelTablero(usuario)` de `src/servicios/rotulos.ts`: profesor, coordinación del curso o coordinación de la carrera. P8 a P10 las abren todas las cuentas con sesión, y cada una ve lo suyo.

| Archivo | Qué hace |
| --- | --- |
| `src/servicios/piezas_del_tablero.ts` | El modelo, sin DOM: el título que cambia con las filas filtradas (AD-453), la línea de contexto, la leyenda del estado, el vacío una sola vez (AD-446), los mosaicos de cada vista y la lista de piezas con sus cifras en décimas |
| `src/componentes/tablero/TableroPorRol.tsx` | La disposición: el riel a la izquierda, la tarjeta con la meta en 5 columnas y la primera pieza en 7 desde 900 px del contenedor, y todo en 12 columnas por debajo |
| `src/componentes/tablero/PiezasDelModelo.tsx` | Une cada pieza del modelo con su dibujo de `src/componentes/tablero/piezas/` y con su tabla `sr-only` |
| `src/componentes/tablero/Riel.tsx` | Los mosaicos de la vista, apilados desde 1180 px, en columnas de 240 px entre 768 y 1180 px, y plegados detrás de «Filtros (N)» por debajo de 768 px. Si se quita el mosaico que tenía el foco, el foco pasa al riel |
| `src/componentes/tablero/LeyendaDeCompetencias.tsx` | La leyenda «Competencias y Student Outcomes», solo en la carrera con el mosaico «Competencia» (J-209) |
| `src/componentes/tablero/piezas/` | La tarjeta con la meta, las barras con meta, la lista de barras anidada, la línea con rótulos, los gráficos pequeños, el estado de la meta y el globo de SO y PI (AD-451) |

P8 y P9 titulan según la cuenta (R26-001, R26-002 y R26-004), y el botón de P10 dice «Competencias por nivel del curso en el plan» (R26-003). El profesor y la coordinación del curso que abren P10 leen «Las competencias son de la coordinación de la carrera.» y la pantalla no pide la ruta 28. Ya no se dibujan Promedio Nota, % Profesores Aprobados, Alumnos Aprobados y Desaprobados, las columnas, la torta, la tabla con fila Total, la barra al 100 %, el área, las líneas de aprobados ni las barras apiladas (AD-443), y las funciones que las calculaban se retiraron de `src/servicios/tablero.ts` y `src/servicios/tablero_vistas.ts`. `tests/tablero/vectores_redondeo.json` conserva sus claves `promedio` y `porcentaje_de_secciones`, que lee el Back, aunque el Front ya no las corre.

Las pruebas de la spec 026 en el Front son `tests/spec026/` (el modelo y las piezas) y, en `tests/tablero/`, `vistas_del_tablero.test.tsx` (qué dibuja cada vista), `redundancia.test.tsx` (una medida una vez y ninguna pieza retirada, AD-448), `riel.test.tsx` (el riel, la leyenda, el vacío y el globo del PI), `accesibilidad.test.tsx` (tablas `sr-only`, orden del foco, contraste y 375 px) y `servicios_026.test.tsx`. Las pruebas de `e2e/` que miden el lienzo fijo (`.tablero-lienzo` y `.tablero-caja`) quedan para la prueba de humo de la spec 026 (T815).

## 18. Spec 018, activación de la cuenta por enlace personal

La spec 018 del Back (US-157 a US-174, propuesta pendiente de la aprobación de Jefferson desde el 2026-12-09) hace que cada persona autorizada active su cuenta y escriba su propia contraseña desde un enlace personal de un solo uso, que Jefferson le envía por correo. Hoy Jefferson asigna cada contraseña con `asignar_claves.py` y por eso la conoce. El Front suma la pantalla P11 «Activar cuenta», cambia una línea de P1 y agrega dos cabeceras de seguridad, sobre las rutas 26 y 27 de la sección 21 del contrato y sobre ADR-014. No agrega dependencias. Los textos entre comillas de esta sección salen de la síntesis de la auditoría de la spec 018 (2026-12-09) y siguen como propuestas hasta la aprobación. La sección 17 de este documento queda para la spec 011, que reserva también P9 y P10.

### 18.1 Qué cambia en `src/` y en `vercel.json`

- `servicios/api.ts` suma `consultarEnlace(token)`, que pide la ruta 26, y `activarCuenta(token, contrasena)`, que pide la ruta 27. Las dos usan `pedir` y convierten el error en un `ErrorApi` con su código del protocolo de transferencia de hipertexto (Hypertext Transfer Protocol, HTTP) y el `detail`. El token y la contraseña viajan en el cuerpo de un POST, en formato JavaScript Object Notation (JSON), nunca en la ruta ni en la consulta de la dirección.
- `pantallas/ActivarCuenta.tsx` (nuevo) es P11. Usa solo piezas que ya existen, `Titulo` para el `h1` con foco, `Mensaje` para los errores, `Espera` mientras una ruta responde, y `boton`, `campo` y `tarjeta` de `componentes/estilos.ts`.
- `App.tsx` lee `#/activar/<token>` al cargar el módulo, antes de pedir la ruta 2, y otra vez con cada `hashchange`, y muestra P11 fuera del árbol de la sesión (sección 18.2). Al activar, pide la ruta 2 igual que P1 después de ingresar y navega con reemplazo a la pantalla de llegada.
- `pantallas/Ingreso.tsx` cambia su línea de orientación (sección 18.4).
- `vercel.json` suma dos cabeceras para toda ruta (sección 18.4).

### 18.2 El token, de la dirección a la memoria

- Lectura. Al cargar el módulo, antes de pedir la ruta 2 y antes de cualquier otra petición, `App.tsx` lee el fragmento de la dirección. Si es `#/activar/<token>`, guarda el token solo en memoria y reemplaza el fragmento por `#/activar` con `history.replaceState`. El token no pasa por `history.state`, no entra a la dirección de ninguna ruta y no se escribe en `localStorage` ni en `sessionStorage` (la regla 7 de `scripts/preflight.sh` lo impide).
- Por qué en el fragmento. El fragmento nunca viaja al servidor, no aparece en los registros de Vercel ni en la cabecera Referer. El token entra al cuerpo de la ruta 26 y de la ruta 27 solo desde la memoria.
- Por qué al cargar el módulo. Con una sesión abierta en el navegador, `abrirSesion` resuelve el fragmento con `vistaDe`, que devuelve nulo para `#/activar/<token>`, y `ir(pantallaDeLlegada(usuario), true)` lo reemplazaría por la pantalla de llegada antes de que alguien lo lea. Además, quitar el token al terminar lo dejaría en la barra mientras la persona escribe (AD-225).
- También con cada `hashchange`. Pegar el enlace en una pestaña que ya tiene abierta la aplicación solo cambia el fragmento y no vuelve a cargar el módulo, así que `App.tsx` escucha también `hashchange` y lee el token con el mismo reemplazo. `history.replaceState` no dispara `hashchange`, de modo que el reemplazo no se lee dos veces, y salir del fragmento de P11 deja la pantalla de la sesión. Cada enlace nuevo monta P11 de nuevo, con su propia comprobación de la ruta 26.
- Fuera del árbol de la sesión. P11 se muestra aunque haya una sesión abierta, y ni `vistaDe`, ni `abrirSesion`, ni la ruta 2 deciden si aparece. Una persona que ya está dentro con otra cuenta y abre su enlace ve P11, y la ruta 27 vence esa sesión previa (contrato, sección 21.3).
- Sin token. Una recarga de `#/activar` encuentra la memoria vacía y P11 dice «Para activar su cuenta, abra otra vez el enlace desde su correo.», con un enlace a P1.
- Lo que no hace. No muestra el token, no lo copia a otro lugar y no lo repite en ningún mensaje.

### 18.3 P11 Activar cuenta (US-162 a US-165)

Justifican la pantalla US-162 (abrir el enlace y ver la pantalla), US-163 (escribir la contraseña, activar y entrar), US-164 (el enlace que no sirve se dice igual) y US-165 (el enlace reemplaza la contraseña que la persona ya tenía). Consume `POST /api/activacion/consulta` y `POST /api/activacion` (sección 21 del contrato). Al abrirse, el foco va al `h1` «Activar cuenta».

| Estado | Qué muestra y qué ofrece |
|---|---|
| Comprobando | Pide la ruta 26 apenas hay un token en memoria. Muestra la `Espera` y ningún campo |
| Vigente | El correo que devuelve la ruta 26, de solo lectura. Los campos «Contraseña nueva» y «Repita la contraseña» y el botón «Activar cuenta» |
| Activando | Pide la ruta 27 y no admite un segundo envío mientras responde, como P1 |
| No sirve | Un `Mensaje` de error con `role="alert"` y el texto «Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.», el botón «Ir a ingresar» y ningún campo. Llega con el 410 de la ruta 26 o de la ruta 27 |
| Error de red | «No se pudo comprobar el enlace. Intente de nuevo.», con el botón «Intentar de nuevo», cuando la ruta 26 no responde |
| Sin token | «Para activar su cuenta, abra otra vez el enlace desde su correo.», con un enlace a P1 |

- Dos contraseñas distintas. Antes de pedir la ruta 27, P11 comprueba que los dos campos coincidan y, si no, dice «Las dos contraseñas no coinciden.» sin enviar nada a la API, deja los dos campos vacíos y lleva el foco a «Contraseña nueva», igual que tras un 422. Es un texto solo del Front.
- Sin cabecera de la sesión. P11 no muestra el correo, el menú ni «Cerrar sesión» aunque el navegador tenga una sesión abierta, porque vive fuera del árbol de la sesión.
- Un 422 de la contraseña. La ruta 27 responde «La contraseña debe tener entre 15 y 128 caracteres.» o «La contraseña no puede ser su correo.», antes de gastar el enlace. P11 deja los dos campos vacíos, lleva el foco a «Contraseña nueva» y muestra el `detail` en un `Mensaje` de error junto a los campos, sin reescribirlo. El Front no valida el largo ni el correo, así que D-86 cambia en un solo lugar, el Back.
- Una falla al activar. Con un error de red o un 500 de la ruta 27, P11 dice «No se pudo activar la cuenta. Intente de nuevo.». El 500 deja el enlace sin gastar, porque el Back deshace la transacción entera.
- Al activar. La ruta 27 responde el correo, el rol y `dicta_en_periodo_vigente` y fija las cookies `abet_sesion` y `abet_hay_sesion`. P11 pide entonces la ruta 2, igual que P1 después de ingresar (`sesionActual().catch(() => usuario)` en `src/pantallas/Ingreso.tsx`), porque esa ruta trae el `alcance` que da los rótulos de la coordinación de curso (sección 12.2), y si la ruta 2 falla usa el usuario de la ruta 27. `App.tsx` fija ese usuario y navega con reemplazo a `pantallaDeLlegada`. P2 recibe al profesor y a la coordinación que dicta. P7 recibe a quien solo coordina (J-46). El reemplazo evita que Atrás regrese a P11.
- Lo que no muestra ni guarda. Ninguna pista de si el enlace existió o de qué lo hizo inútil, porque el 410 es único. Ni nombres ni correos de otras cuentas, ni registro de cuentas, recuperación de contraseña o inicio con Microsoft. P11 no escribe nada en el almacenamiento del navegador, y las contraseñas viven solo en el estado del formulario.
- Diseño visual. La disposición, las medidas y los espacios se deciden al implementar, con una sección nueva de `design-system/abet-ulima/MASTER.md` escrita antes del código, con `ui-con-nombre` y `ui-ux-pro-max`. P11 respeta lo que MASTER.md ya fija, sin colores, sombras, iconos ni clases nuevas de `estilos.ts`, un solo botón principal por tarjeta, todo estado con su texto y sin portada ni titular de bienvenida.

### 18.4 P1 y las cabeceras de `vercel.json`

- P1. La línea bajo el formulario, que decía «Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera.», pasa a «Si recibió un enlace para activar su cuenta, ábralo desde ese correo. Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.» (D-85). Sigue siendo texto sin enlace, sin correos ni nombres, y la prueba de `tests/spec013/arreglos_de_pantalla.test.tsx` que fija el texto anterior (línea 318) cambia con ella. Lo demás de P1 no cambia, y el texto de P1 en la vista previa congelada de `develop` cambia lo que ven los profesores de Química hasta el 2026-12-12.
- Cabeceras. `vercel.json` suma, para toda ruta, la cabecera `Referrer-Policy` con el valor `no-referrer` y la cabecera `Content-Security-Policy` con el valor `frame-ancestors 'none'` (AD-226). La primera es una defensa barata, porque el fragmento no viaja en Referer por norma. La segunda impide enmarcar la pantalla que fija una contraseña, y no restringe scripts ni estilos. Hoy `vercel.json` solo trae las dos reescrituras de `/api/:path*`.

### 18.5 Orden de publicación

La spec 018 se publica en este orden (AD-219). V1_18 en la rama develop de Neon, el Back en develop, el Front en develop, el humo en local, V1_18 en la rama principal de Neon, el Back en Production, el Front en Production y, recién después, `generar_enlaces.py` en la principal. El orden importa porque un Front que sirve P11 sin las rutas 26 y 27 en su Back recibe un 404 al comprobar un enlace.

### 18.6 Pruebas

Los escenarios de pantalla de US-162 a US-166 se prueban con Vitest y la API simulada (`simularApi` de `tests/ayudas.ts`), con un `it` por escenario y su título exacto, y cada prueba cubre lo que debe pasar y lo que no. Comprueban que el token se lee antes de la ruta 2 aunque haya sesión, que `history.replaceState` corre antes de cualquier petición, que el token sale solo en el cuerpo de las rutas 26 y 27, que no queda en la dirección ni en el almacenamiento del navegador, el texto de cada estado, el foco, los dos campos vacíos tras un 422, la navegación con reemplazo según el rol y el texto nuevo de P1. El humo de US-174 recorre el enlace de punta a punta en local, con `scripts/api_local.sh --sin-https` del Back en el puerto 8000 y Vite en el 5173, nunca en el 8765 ni en el 5183 que usa la demostración de la sesión madre (AD-235), y la comprobación sin claves de Production (US-174). La cifra de partida de Vitest en `develop` (ac36a4d) es 738 pruebas aprobadas y 1 pendiente en 47 archivos, con `npm run build` sin errores.

### 18.7 Lo que esta sección deja abierto

1. El diseño visual de P11, que se decide al implementar (sección 18.3).
2. `history.replaceState` cambia la entrada de la sesión del navegador, pero no borra la visita del historial global ni de su sincronización. El riesgo queda escrito en ADR-014.
3. El valor del largo mínimo de la contraseña (D-86) y la carga en nombre del profesor (D-87) siguen con su valor provisional.

## 19. Spec 019, precarga visual y memoria de la pestaña

> **Construida el 2026-12-10 (spec 019 del Back, EP-19, US-190 a US-196, aprobada por Jefferson en el chat el mismo día, «hazlo, implementa los tres primeros»).** La spec responde al pedido de Jefferson de ver todo lo visual precargado. Aplica tres de las cuatro opciones que se le ofrecen, que son pedir todo a la vez, no volver a cargar lo que ya se vio mientras la pestaña sigue abierta y esperar con un esqueleto en lugar del aviso naranja. La cuarta, que la base de Neon no se duerma, queda fuera (J-133). Ninguna ruta, clave de respuesta ni contrato de la API cambia, y solo cambia el orden en que el Front pide las rutas 4, 8, 12 y 17.

### 19.1 Qué cambia en `src/`

- `src/servicios/api.ts` suma la época de los datos (`epocaDeLosDatos()` y `alInvalidar(oyente)`). Sube en el `finally` de toda petición que no es GET, salga como salga, con todo 401 de cualquier ruta aunque esté callado, y al confirmar `iniciarSesion` y `activarCuenta`. `guardarBorrador` y `consultarEnlace` pasan `invalida: false`, porque el borrador y la ruta 26 no cambian lo que muestran P2, P5, P6 ni P7, y `declarar` sí invalida. `pedir` recibe sus opciones como objeto (`{ avisar, invalida }`), y `listarSecciones`, `listarCargas`, `obtenerResultados` y `obtenerAvance` aceptan `avisar` opcional. `avisarVencimiento(detail, generacion)` avisa el 401 de una lectura callada que después consume una pantalla, con la misma condición de generación que `pedir`.
- `src/servicios/precarga.ts` (nuevo) es la memoria de la pestaña, descrita en la sección 19.2. No llama a `fetch` y no nombra el almacenamiento del navegador, como exige `scripts/preflight.sh`.
- `src/servicios/cookie_companera.ts` (nuevo) guarda `haySesionMarcada()`, que antes vivía en `App.tsx`. `App.tsx` la reexporta para las pruebas que la importan desde ahí.
- `src/componentes/useDatosRecordados.ts` (nuevo) es el gancho común de P2, P5, P6 y P7 (sección 19.3).
- `src/componentes/Esqueleto.tsx` (nuevo) es la pieza Esqueleto del MASTER.md, con una forma por pantalla (sección 19.4).
- `src/App.tsx` precarga la pantalla del fragmento al arrancar, registra el vigente de la ruta 18 con `fijarVigente` antes de montar la pantalla, precarga la llegada en `alIngresar` y `alActivar`, precarga el menú tras la llegada y llama a `olvidarPrecarga()` en `salir()` y en el oyente del 401.
- `src/pantallas/MisSecciones.tsx`, `Cargas.tsx`, `MisLogros.tsx` y `Avance.tsx` toman sus datos del gancho y esperan con el Esqueleto. Sus rótulos, sus botones y su orden de foco no cambian.

### 19.2 La memoria de la pestaña

La memoria guarda solo las respuestas GET de cuatro rutas, la 4 (`secciones`), la 8 sin `seccion_id` (`cargas`), la 12 (`resultados`) y la 17 (`avance`), con la clave del recurso y el periodo pedido, en dos mapas del módulo. Un mapa tiene las lecturas en curso y el otro las respuestas. Nada pasa al almacenamiento del navegador, al historial ni a una cookie, y todo se pierde al recargar la página. La memoria de JavaScript de la pestaña no es una caché HTTP, y `Cache-Control: no-store` sigue en toda respuesta de `/api`.

- **Sello de época.** Cada lectura guarda la época con que salió. Si al volver la época cambió, la respuesta llega a quien la pidió pero no entra a la memoria, y al subir la época los dos mapas se vacían. Así una lectura que salió antes de una subida, de un 401 o del ingreso de otra cuenta nunca vuelve a la memoria.
- **Lecturas compartidas.** Quien pide un recurso con la misma época se une a la lectura en curso, así que el segundo efecto de StrictMode y la pantalla que monta después de la precarga no repiten la petición. Una lectura que falla se borra y su error nunca se guarda.
- **Periodo vigente.** Pedir sin periodo es pedir el vigente de la ruta 18, así que al leer o unirse con el periodo vigente la memoria también busca la clave sin periodo. En la ruta 12 y la 17 una respuesta cuyo `periodo` no es el pedido no se guarda.
- **Regla de frescura.** Una respuesta que dejó una precarga, que ninguna pantalla consumió y que llegó hace 30 s o menos (`FRESCURA_SIN_PEDIR_MS`) se entrega sin volver a pedir. Una ya consumida o más vieja se dibuja al montar la pantalla otra vez y se vuelve a pedir. Cada respuesta guardada lleva su hora de llegada, y `leer()` no devuelve una que llegó hace más de 10 minutos (`VIGENCIA_DEL_DIBUJO_MS`), así que la pantalla muestra su esqueleto y pide (AD-272 de la spec 019).
- **Cookie compañera.** `leer()` no devuelve nada sin `abet_hay_sesion=1`, por si otra pestaña cerró la sesión.
- **Vaciado.** `olvidarPrecarga()` vacía la memoria al salir, con el 401 que avisa App y después de cada prueba (`tests/preparar.ts`). La memoria se vacía además cuando la pestaña vuelve a verse después de estar oculta (`visibilitychange`), porque la cookie compañera vale «1» para cualquier cuenta y otra pestaña pudo salir e ingresar con otra mientras tanto (AD-273).

Los recursos de cada momento salen de mapas cerrados. `recursosDelFragmento(hash)` da la ruta 4 y la 8 para `#/secciones` y `#/cargas`, la 12 para `#/logros`, la 17 para `#/avance` y nada para cualquier otro fragmento, la raíz incluida (J-134). `recursosDeLlegada(u)` da la 4 y la 8 al PROFESOR y la 17 al COORDINADOR. `recursosDelMenu(u)` da la 12 al PROFESOR y la 4, la 8 y la 12 al COORDINADOR, y nunca rutas de P8 a P10.

La precarga del arranque sale callada, porque su 401 llega con el de la ruta 2. La de la llegada y la del menú avisan el vencimiento. La del menú sale con `setTimeout(…, 0)` cuando la llegada del rol resolvió sus recursos con el periodo listo, una sola vez por época y periodo, y no sale cuando el mismo usuario recupera su P4 retenida (AD-22), porque esa sesión no tuvo llegada. Para esperar la llegada, App llama a `precargar(recursosDeLlegada(u), periodo)`, que se une a la lectura en curso o a lo guardado y no repite la petición. Si la sesión se abrió desde un fragmento, la llegada no salió todavía y esa llamada la pide, como la ruta 17 de la coordinación que recarga `#/secciones` (AD-274). El temporizador solo precarga si la sesión sigue con llegada y la época de los datos es la que App anotó antes de precargar, así que la precarga de una sesión anterior no sale en la recuperada por AD-22 ni tras salir e ingresar con la misma cuenta (AD-259, enmienda del 2026-12-10). La sesión se reconoce por su marca de ingreso. Si una escritura de la misma sesión sube la época mientras se espera la llegada, App vuelve a pedir la llegada y el menú con la época nueva, y nada sale si App ya no está montada o el periodo cambió (segunda revisión del 2026-12-10).

### 19.3 El gancho de datos recordados

`useDatosRecordados(recursos, periodo, combinar, opcionales)` arma el estado inicial con lo que dé `leer()` de todas las claves de la pantalla en la misma época, y si falta alguna empieza en `null`, con el esqueleto. P2 del profesor exige la 4 y la 8, P2 de la coordinación solo la 4, P5 la 4 y la 8, P6 la 12 y P7 la 17. Después pide siempre sus rutas por la memoria y reemplaza lo dibujado con la respuesta nueva, sin mover el foco ni remontar `Titulo`. Con algo dibujado, una actualización que falla con el status 0, el 429 o un 5xx mantiene lo dibujado sin mensaje, otro 4xx lo borra y muestra el `detail` como antes, y el 401 sigue su camino a P1. En P2 del profesor la ruta 8 es opcional, así que su falla llega como lista vacía y la fila queda sin «Ver por qué se rechazó» (FR-002 de la spec 007, J-137). P2 de la coordinación nunca pide ni lee la ruta 8.

### 19.4 El Esqueleto

En P2, P5, P6 y P7 la espera es el Esqueleto de su forma (`data-forma` `p2-profesor`, `p2-coordinacion`, `p5`, `p6` o `p7`). La raíz lleva `role="status"`, `data-componente="esqueleto"` y el texto de espera de siempre en `sr-only` («Cargando secciones», «Cargando las cargas», el de `esperaDeLogros` según el rol y «Cargando el avance del registro»). Las cajas van dentro de un contenedor `aria-hidden` que lleva `aria-busy="true"`, y la región que anuncia la espera no lo lleva (AD-269, enmienda del 2026-12-10). Las cajas son `bg-papel` sobre la `superficie` de cada tarjeta y `bg-linea` cuando van fuera de una tarjeta, sobre el `papel` de la página, laten solo con `motion-safe:animate-pulse` y con `forced-colors: active` toman el color del sistema `GrayText` con `forced-color-adjust: none`. Cada forma copia los altos de línea, los márgenes y los botones de su pantalla. Las tarjetas de P2, P5 y P6 suman por debajo de 640 px las líneas que la tarjeta real parte a ese ancho, y el humo mide a 375 y 1100 px que ocupan el mismo lugar y el mismo alto que las tarjetas con datos. En P7 el humo mide el resumen, la posición del curso, su encabezado y el alto de la primera fila, porque el alto entero de un curso depende del número de secciones y del bloque del R-17. `Espera` sigue en P4, en P8 a P10 y en P11, y `EsqueletoDeLaMeta` de P4 no cambia.

### 19.5 Pruebas

`tests/spec019/` tiene un archivo por historia, con el `describe` «US-19N · título de la historia» y un `test` con el título exacto de cada escenario de los siete `.feature`. El humo `e2e/precarga.spec.ts` recarga `#/secciones` con una compuerta en las rutas 2, 18, 4 y 8, comprueba que las cuatro salen antes de que vuelva cualquiera, que ningún dibujo muestra `[data-componente="espera"]` en P2 y que volver a P2 desde «Cargas» no muestra el esqueleto, y toma capturas del esqueleto a 375 y 1100 px sin desborde horizontal. Desde la revisión del 2026-12-10 mide también P5, P6 y P7 a los dos anchos y emula `forced-colors: active` en P2. La API simulada de `e2e/api_simulada.ts` suma para eso la opción `retener`, una compuerta por ruta que la prueba abre con `soltar`.

### 19.6 Lo que esta sección deja abierto

1. El armazón de la cabecera y de `main` durante la ruta 2 y la 18 (D-88), la cadena 7, 13 y 14 de P4 en paralelo (D-89) y la memoria de la ruta 28 con su esqueleto (D-90) siguen con su valor provisional.
2. El tamaño de la ruta 8 y de la 12 de una coordinación de carrera, que la precarga del menú pide sin abrir P5 ni P6, no está medido.
3. Una cookie compañera vieja cuesta, además del 401 de la ruta 2, el 401 de cada ruta precargada, que no avisa y sube la época.

## 20. Spec 021, P4 con la tarjeta del logro y la tabla de niveles, qué mide cada PI y una pestaña por PI

> **Cambio del 2026-12-10 (spec 021 del Back, EP-21, US-240 a US-247, propuesta, aprobada con el merge del PR #119 del Back).** Responde a cinco pedidos de la coordinación sobre P4, transmitidos por Jefferson. «Cómo va su sección» pierde las tarjetas de la meta, la rejilla y su leyenda (J-161), «Análisis por indicador» pasa a una pestaña por PI con qué mide el PI y sus cifras (J-160), y la columna de lectura vuelve a ir centrada (J-162). El código no entra a `develop` ni a Production sin la revisión de Jefferson con la coordinación (AD-326).

> **Cambio del 2026-12-11 (spec 021, J-181, enmienda de J-161).** Mirando Production, Jefferson pidió cambiar las tarjetas de cuadritos de P4 por las de P6 («cambiar por esto», con las capturas de las dos pantallas), centrar la columna, decir de qué trata cada PI en el análisis y que P4 obligue a desplazarse menos. «Cómo va su sección» suma, antes de la tabla de niveles, la tarjeta del logro de cada PI, la misma de P6 sin la sección, y la rejilla de cuadritos no vuelve. Como esos pedidos son los cambios de esta spec más J-181, la spec sale a Production con la versión 0.12.0 sin esperar la revisión en la vista previa que pedía AD-326.

> **Cambio del 2026-12-11, por la tarde (spec 021, J-182 y AD-327, Front 0.12.1).** Jefferson pidió que se note más de qué trata cada PI («quisiera que hicieras más evidente de lo trata la 4.1, quizá un subtítulo») y preguntó por qué el panel decía solo que los resultados eran provisionales. Lo que mide el PI pasa a ser un subtítulo con el rótulo «Qué mide el PI 4.1», y el bloque de cifras dice el mismo texto provisional que la leyenda de la tabla, con el motivo.

### 20.1 Qué cambia en `src/`

- `servicios/tipos.ts` suma `descripcion_pi` a `IndicadorDeCarga`, opcional, porque un Back anterior no la trae (FR-111).
- `servicios/mejora.ts` suma `estadoDelPi()`, que devuelve «Sin dato», «Muy largo», «Pendiente» o «Completo» para el nombre de la pestaña y para habilitar «Guardar declaración» (FR-117), y `cifrasDeLaFila()`, que arma los términos y valores de cada PI con las mismas funciones que las celdas de la tabla (FR-118).
- `servicios/meta.ts` conserva `fraseDeAlumnos()`, `alumnosSinEvidencia()` y `avisosDeRechazos()`.
- `componentes/ComoVaSuSeccion.tsx` queda con el aviso de rechazos, la lista de tarjetas del logro (J-181), la tabla «Niveles y semáforo por PI», el texto provisional y la leyenda del semáforo (FR-113).
- `componentes/LogroDelPi.tsx` (nuevo, J-181) reúne la tarjeta del logro que comparten P4 y P6, `TarjetaDelLogro`, con `COLORES`, la barra del logro y el reparto por nivel, que salen de `pantallas/MisLogros.tsx` sin cambiar su dibujo. P6 le pasa la sección, P4 le pasa el estado de su semáforo (`textoDelEstado`) y no la sección, y `MisLogros.tsx` reexporta `COLORES`.
- `componentes/AnalisisPorIndicador.tsx` dibuja la descripción y las cifras de cada PI y, con dos PI o más, la lista de pestañas (FR-112 y FR-114 a FR-118). Desde el 2026-12-11, la descripción va bajo el rótulo «Qué mide el PI <código>» (J-182), y el bloque de cifras toma su texto provisional de `franjaProvisional` de `servicios/formato.ts` (AD-327).
- `App.tsx` y `pantallas/ActivarCuenta.tsx` centran la columna de lectura (FR-119). P1 va centrada desde la enmienda de la spec 014 (US-288), fuera del marco, así que la spec 021 ya no cambia `pantallas/Ingreso.tsx`.

### 20.2 P4 «Resultado de la carga» (US-240 a US-244)

- **«Cómo va su sección».** Con una carga PUBLICADA trae, en este orden, el aviso de rechazos cuando lo hay, la lista «El logro de cada Indicador de Desempeño (PI) frente a la meta» con la tarjeta del logro de cada PI (J-181), la tabla «Niveles y semáforo por PI», el texto provisional cuando `provisional` es verdadero, como un párrafo sin recuadro, y la leyenda del semáforo. Mientras la ruta 13 responde, `EsqueletoDeComoVa` reserva tres tarjetas del logro, la carga típica, y después la caja de la tabla con su cabecera y tres filas, y anuncia «Cargando cómo va su sección».
- **Tarjeta del logro (J-181).** Es `TarjetaDelLogro`, la de P6 sin la sección. Su primera línea dice el PI, el logro sobre los calificados con su fracción y el estado escrito, que es el mismo texto de la celda «Estado» de su fila (`textoDelEstado`), así que un PI en ámbar dice «Cerca de la meta», como la tabla y la leyenda del semáforo. P6 no tiene semáforo y decide el estado con `en_meta`. Debajo van la frase de alumnos cuando a la sección le faltan, el instrumento, la barra del logro con la marca de la meta y el reparto por nivel. Un PI sin calificaciones, sin nivel esperado o sin meta escribe su texto y no dibuja una barra de 0 %. Las dos barras llevan `forced-colors:forced-color-adjust-none`, y la celda «% sobre el total» de la tabla escribe «Sin dato» solo cuando el PI no tiene calificaciones o no tiene nivel esperado, los dos casos en que la tarjeta tampoco escribe una cifra, así que un PI sin meta da el mismo porcentaje sobre el total en su tarjeta y en su fila.
- **Qué mide el PI.** Un subtítulo entre el título del PI y su hallazgo, en la edición y en la lectura (J-182). Es el párrafo del rótulo «Qué mide el PI 4.1» en `text-sm`, `font-medium` y `tinta-suave` y, debajo, el párrafo de `descripcion_pi` en `text-base` y `tinta`, así que el panel conserva un solo encabezado. Sin la clave, o con un valor nulo o vacío, no hay rótulo, ni párrafo ni renglón vacío, y nunca se escribe «undefined» ni «null».
- **Cifras del PI.** Bajo el hallazgo, una lista de términos y valores con los niveles 1 a 4, los alumnos que obtuvieron el nivel esperado o más de los calificados y el estado, con el mismo texto que las celdas de su fila. Después van la frase de alumnos y la nota de los alumnos sin evidencia cuando corresponden, y con `provisional` verdadero el bloque empieza con el texto de `franjaProvisional`, el mismo de la leyenda de la tabla, que dice el motivo (AD-327). No se calcula ninguna cifra.
- **Pestañas.** Con dos PI o más, el análisis en edición es una lista de pestañas con el patrón de WAI-ARIA APG y activación automática, llamada «Indicadores de Desempeño (PI) del análisis». Cada pestaña dice el código del PI y su estado, y controla su panel. Las flechas, Inicio y Fin mueven la selección y el foco, solo la elegida entra en el orden del tabulador y la inicial es la primera. Los paneles ocultos quedan montados con `hidden`, con su texto, sus casillas y sus ayudas abiertas, y al elegir otra pestaña P4 envía el guardado pendiente sin esperar la pausa de 2,5 s. Con un solo PI, como la sección de Química que mide 6.1, no hay lista.
- **Fuera de los paneles.** Los avisos de error, de rechazo, de conflicto y de reemplazo, «Guardando…», el texto de lo que falta clasificar y «Guardar declaración». Un campo sobre el tope se lee en el estado de su pestaña y en su contador, sin un aviso encima de las pestañas.

### 20.3 La columna centrada (US-246)

En P2 a P7 y P11 el `main` lleva `mx-auto max-w-3xl`, y la tarjeta `max-w-sm` de P11 lleva `mx-auto`. P1 va fuera del marco, con su tarjeta centrada de hasta 480 px (US-288 de la enmienda de la spec 014). P8, P9 y P10 usan todo el ancho del marco. La cabecera y el contenedor siguen en `mx-auto max-w-[1920px] px-pagina`, así que el logo y el menú no se mueven, y el título solo se mueve al entrar a un tablero.

### 20.4 Pruebas

`tests/spec021/` cubre los escenarios `@delegado_a_vitest` de la spec 021, con un `it` por escenario y su título exacto, y `tests/spec021/documentos.test.ts` los de `documentos.feature`. `e2e/p4_pestanas.spec.ts` y `e2e/ancho_estable.spec.ts` cubren los escenarios `@playwright` con la API simulada de `e2e/api_simulada.ts`. Las pruebas de la spec 005, de la 015, de la 017 y de la 020 que llenan varios PI eligen antes la pestaña de cada uno (AD-325).

## 21. Spec 022, P12 «R-18 del curso»

> **Cambio del 2026-12-10 (spec 022 del Back, US-279 a US-287, aprobada con el merge del PR #123 del Back).** El R-18 propuesto de P8 se retira (J-171). La coordinación del curso escribe el análisis del curso por PI en P12 y descarga el R-18 oficial cuando todas las secciones del curso tienen su R-17 listo (J-170). El trabajo parte de la rama de la spec 021, porque P12 usa sus pestañas, y entra a `develop` después del PR #103.

### 21.1 Qué cambia en `src/`

- `servicios/r18.ts` pide las rutas 29, 30 y 31 con `obtenerR18()`, `guardarBorradorR18()` y `declararR18()`, y `borradorDelConflictoR18()` lee el borrador vigente de un 409 por versión. El cuerpo de la ruta 30 lleva el PI, el `tipo`, la causa, la acción y la versión, que vale 0 en el primer guardado (FR-148).
- `componentes/analisis/` reúne lo que P4 y P12 comparten: `Campo.tsx`, `Insignia.tsx`, `Pestanas.tsx` y el gancho `useGuardadoConVersion.ts`, con la pausa del guardado, el tope de caracteres y el guardado pendiente al cambiar de pestaña. `AnalisisPorIndicador.tsx` de P4 usa esas piezas sin cambiar su conducta, y las pruebas de la spec 021 lo comprueban.
- `pantallas/AnalisisDelCurso.tsx` dibuja los estados del curso (pendientes, bloqueo, una sección y listo), `componentes/AnalisisDelCursoPorIndicador.tsx` dibuja la ayuda y el formulario de cada PI, y `componentes/DescargaDelR18.tsx` descarga la ruta 22.
- `pantallas/ResumenCurso.tsx` reemplaza `BotonDelR18` por el botón «Ver el R-18 del curso», que sale solo con un curso a la vista y con el periodo del segmentador igual al de la cabecera.
- `App.tsx` suma la vista «r18» con su fragmento. Si la sesión vence con texto sin guardar, P12 queda montada bajo el ingreso con `periodoRetenido`, como P4 desde AD-22, y el mismo usuario recupera el texto al volver.

### 21.2 P12 «R-18 del curso» (US-279 a US-287)

- **Estados.** Con R-17 pendientes, P12 dice «Faltan R-17 del curso en el periodo (completos {n} de {m}).» y la tabla de secciones que faltan, con su sección y su motivo. Un bloqueo de la ruta 29, como `CURSO_DE_VARIAS_CARRERAS`, se muestra con el texto del Back. Un curso de una sección también pide el análisis de la coordinación del curso desde la enmienda de J-172 del 2026-12-14.
- **Ayuda por PI.** Cada PI muestra el logro del curso, la meta, lo declarado por cada sección con su insignia de categoría y los conteos de causas y acciones, contados desde `indicadores[].secciones` (BR-R18-12). P12 no muestra el plan de acción (AD-352).
- **Formulario.** Con dos PI o más, una pestaña por PI con el patrón de la spec 021. La causa y la acción se guardan como borrador con la ruta 30, y «Guardar declaración» guarda antes lo pendiente y declara con la ruta 31. Una cuenta con `puede_editar` falso lee la ayuda y ve «Solo la coordinación del curso escribe este análisis.», sin campos ni botones de escritura.
- **Vigencia y descarga.** Con `desactualizada` verdadero, P12 avisa «El análisis del curso quedó desactualizado. Revise los textos y declárelo de nuevo.», conserva los textos y quita la descarga. «Descargar el R-18» sale solo cuando la ruta 22 respondería 200.
- **Columna.** P12 va en la columna centrada de `max-w-3xl` (J-162).

### 21.3 Pruebas

`tests/spec022/` cubre los escenarios `@delegado_a_vitest` de `p12_entrada_y_estados.feature` y `p12_ayuda_y_analisis.feature`, con un `it` por escenario y su título exacto. `e2e/humo_r18.spec.ts` y `e2e/r18_en_p8_y_p2.spec.ts` siguen el flujo de P8 a P12 y la descarga, y la ruta 22 de `e2e/api_simulada.ts` ya no entrega el libro propuesto.

### 21.4 Lo que esta sección deja abierto

- Una cuenta sin permiso con el análisis desactualizado no ve la descarga ni un aviso propio, porque la spec no fija ese texto.
- Sin periodo en la cabecera, P12 no pide la ruta 29 y dice «El servicio no respondió. Intente de nuevo.». Ningún escenario fija ese caso.

## 22. Spec 025, P13 «Mi siguiente paso»

> **Cambio del 2026-12-17 (spec 025 del Back, T649, enmienda de J-46 por J-201).** La cuenta que sube exports y declara R-17 llega ahora a una pantalla que le dice qué documento sigue y qué paso le toca. P2 «Mis secciones» y las demás entradas del menú se conservan, y ninguna se quita.

### 22.1 Qué cambia en `src/`

- `servicios/siguiente_paso.ts` es puro, sin React ni fetch. Fija los cuatro pasos de cada documento (subir el export, escribir el análisis, declarar y descargar para el R-17, y los equivalentes del R-18), decide en qué paso está cada sección y cada curso, ordena los documentos, trae los textos de P13 y cuenta lo pendiente para el menú.
- `servicios/lo_completo.ts` guarda la regla de lo completo de P4 y de P12, sacada de sus componentes para que P13 decida el paso 2 o el 3 con la misma regla y nunca discrepe de la pantalla a la que lleva.
- `servicios/pendientes.ts` pide las rutas que P13 lee, siempre con el periodo vigente. Las rutas 4, 8 y 17 pasan por la memoria de la pestaña de la spec 019, y las rutas 13, 14 y 29 salen directo. Un 409 o un 403 de la ruta 29 deja el curso fuera, sin mensaje.
- `componentes/CaminoDePasos.tsx` dibuja los cuatro pasos de un documento con su marca escrita («Hecho», «Ahora», «Corregir» o «Pendiente»). El punto de color acompaña a la palabra y nunca la reemplaza.
- `componentes/useConteoDelMenu.ts` calcula el conteo del menú y lo vuelve a calcular cuando sube la época de los datos.
- `pantallas/MiSiguientePaso.tsx` dibuja P13. `App.tsx` suma la vista «siguiente» con el fragmento `#/siguiente`, y `servicios/precarga.ts` cambia `pantallaInicial`, `recursosDeLlegada` y `recursosDelMenu`.

> Cambio del 2026-12-18 (spec 025 del Back, US-381 y US-383, FR-346, FR-348, FR-349 y AD-475 a AD-482). `servicios/siguiente_paso.ts` suma la constante `A_LA_VISTA` (3), que fija el corte de la tarjeta y de «Después le toca», la función pura `cursosSinControl`, que devuelve los cursos con R-18 sin un control en pantalla, y los textos R25-054 «Ver el R-18 del curso {curso}» y R25-055 «Ver también el R-18 del curso {curso}» con la regla de «también» de FR-284. `servicios/pendientes.ts` suma `r18SinControl` a la llegada, calculado después de la ruta 17 con el estado final. `pantallas/MiSiguientePaso.tsx` dibuja debajo del estado y encima de «Ver todas mis secciones» un Secondary button `botonSecundarioLegible` por cada uno de esos cursos, sin título, sin región, sin marca «Ahora» y sin sumar al conteo, y solo con la llegada cargada. P13 calcula con el periodo vigente y P12 abre con el de la cabecera, un límite escrito (AD-481). En `pantallas/AnalisisDelCurso.tsx` la descarga del R-18 va después del estado del curso y antes del análisis por indicador, en el mismo lugar del árbol desde el primer dibujo, y el aviso tras declarar sin otro pendiente ya no manda a «Mis secciones», donde el R-18 no está. P4 no cambia.

### 22.2 La llegada (FR-291)

- PROFESOR, y COORDINADOR con `dicta_en_periodo_vigente` verdadero, llegan a P13 al ingresar, al activar la cuenta y ante un fragmento vacío o desconocido.
- COORDINADOR sin ese campo verdadero sigue llegando a P7 en la entrega 1, y el fragmento `#/siguiente` no le sirve.
- `recursosDeLlegada` precarga las rutas 4 y 8 para P13, las mismas que lee P2.

### 22.3 El menú y su conteo (FR-288 a FR-290)

- «Mi siguiente paso» es la primera entrada del menú de quien llega a P13, con `aria-current="page"` en P13. Las demás entradas, sus rótulos y su orden no cambian para ningún perfil.
- El conteo es el número de documentos con un paso 1, 2 o 3 pendiente, sin los pasos 4 ni la espera. Se dibuja dentro del botón como un número con `aria-hidden`, de ancho fijo y con cifras tabulares, y el nombre accesible del botón dice «Mi siguiente paso, 1 pendiente» o «Mi siguiente paso, {n} pendientes». Con 0 no hay número y el nombre es «Mi siguiente paso». No es una región viva.
- El conteo sale de la ruta 4 del periodo vigente y de la ruta 29 de cada curso de `coordina_en_periodo_vigente`, sin las rutas 13 y 14, porque el paso 2 o 3 no lo cambia.

### 22.4 Pruebas

`tests/spec025/` cubre los escenarios `@delegado_a_vitest` de la spec 025, con las ayudas de `tests/spec025/comun.tsx`, y `e2e/humo_025.spec.ts` recorre la pantalla con la API local. Las pruebas que fijaban la llegada y el menú anteriores cambian a propósito (FR-301) y cada una lleva encima su comentario de cambio. `ingresar` de `e2e/comun.ts` espera ahora P13, y `irAMisSecciones` abre P2 en los humos que parten de la lista de secciones.

## 23. Spec 027, P14 «Trabajos de los alumnos»

> **Cambio del 2026-12-18 (spec 027 del Back, US-368 a US-380, propuesta).** El profesor junta en el navegador los trabajos de los alumnos de una sección con carga publicada, dice de quién es cada archivo y baja un .zip con nombres fijos, un índice y las rúbricas. Los archivos, sus nombres, sus huellas y los códigos de cada archivo viven solo en la memoria de la pestaña y nunca salen de la computadora (FR-333, AD-461). El único dato que llega al servidor son cuentas enteras (ruta 33).

### 23.1 Qué cambia en `src/`

- `pantallas/TrabajosDeLosAlumnos.tsx` dibuja P14: «Qué pide su curso» (la plantilla), la zona de archivos (elegir o soltar, sueltos o en un .zip) con «Recuperar con el índice», una tarjeta por archivo con su pieza y una casilla por evaluado, la cuenta («Cómo va», con `role="status"` y `aria-atomic`) y los dos botones: «Descargar los trabajos ordenados» (el principal) y «Guardar el avance» (el secundario). Un archivo se nombra siempre abreviado (seis letras, «…» y la extensión) y con los ocho primeros caracteres de su SHA-256.
- `servicios/cuentas_trabajos.ts` es puro, sin React ni fetch: ligados, trabajos, cuenta por pieza, «completa» con la regla del servidor (AD-459), quién falta, el texto de nivel parcial, la numeración de grupos por menor código (AD-462) y los avisos de coherencia, que nunca impiden descargar.
- `servicios/paquete_trabajos.ts` lee los archivos (SHA-256 con `crypto.subtle`, tope de 100 MB comprobado antes de leer, cp437 y UTF-8, ZIP64, rutas, cifrado y métodos no admitidos rechazados con su motivo), arma los nombres fijos, `indice.csv` (UTF-8 con BOM, con la columna `rubricas`), el .zip (entradas que vienen de un .zip con `passThrough`, sueltas sin comprimir) y recupera la asignación con un índice anterior por la huella (US-377). Es el único módulo que carga `@zip.js/zip.js`, con `import()` y solo cuando P14 lo necesita, así que el paquete de entrada no la trae (T891).
- `servicios/rubricas_trabajos.ts` escribe los .xlsx mínimos de la rúbrica de medición de cada trabajo y de la rúbrica general (US-380, AD-469 a AD-474; la general trae por PI la hoja de su estadío) con zip.js, sin otra dependencia, con celdas de texto en línea y los códigos como texto. Un archivo con el nombre de una de estas rúbricas se rechaza al leerlo con «La arma el sistema al descargar.».
- `servicios/api.ts` suma `obtenerTrabajos` y `guardarRevisionDeTrabajos`, que arma el cuerpo de la ruta 33 con cinco claves y solo enteros. `servicios/tipos.ts` suma los tipos de la ruta 32 y el campo opcional `trabajos` de la ruta 17.
- `App.tsx` suma la vista «trabajos» con su fragmento. `MisSecciones.tsx` suma el botón secundario «Trabajos de los alumnos» a la tarjeta con carga publicada y `puede_subir`, después de los botones de hoy y sin ser un quinto paso del Camino. `Avance.tsx` (P7) suma una línea de texto por sección con los textos R27-018 a R27-021, y sin el campo `trabajos`, o con `null`, no dibuja nada.

### 23.2 Lo que P14 no hace

- No usa `localStorage`, `sessionStorage` ni IndexedDB, y ninguna petición lleva bytes de un archivo, un nombre, una huella ni un código.
- No dice «revisado»: la cuenta dice cuántos evaluados tienen su trabajo, y el estado, «Completo» o «Incompleto».
- No muestra nombres de alumnos ni la fecha de nada.

### 23.3 Pruebas

`tests/spec027/` cubre los 93 escenarios `@delegado_a_vitest` de la spec 027, con un `it` por escenario y su título exacto (un esquema suma entre paréntesis el valor de su fila), y suma pruebas de la lectura de .zip (CRC, tamaño y método de cada entrada, T896), de las cuentas puras, de «Guardar el avance» y de la carga diferida de la biblioteca (T891, que revisa `src/` y `dist/`). Los archivos se arman en memoria con zip.js y con un escritor de .zip a mano para lo que zip.js no escribe (cp437, entrada cifrada, método desconocido).

## Arreglos de pantalla de la spec 013 (2026-12-06)

Para el profesor de la sección 410 de Ambiental con la versión 0.4.0, sin pantallas nuevas.

- **R-17 en P4.** `EnlaceR17` conserva el `href` de la ruta 7, pero el clic simple la pide con `descargarR17` de `api.ts` (fetch con credenciales) y guarda el libro con `guardarArchivo` de `servicios/archivo.ts`, el mismo de P7. Un error se dice dentro de P4 con un `Mensaje` de error: el 422 de una sección que no cabe en la plantilla (el Back lo da solo para un plan de más de seis PI) dice, sin cifras, «El R-17 de esta sección no cabe en la plantilla.» y, al profesor, «Escriba a la coordinación de su carrera.»; cualquier otro error muestra su `detail`. Mientras el Back arma el libro, el enlace dice «Preparando R-17…», lleva `aria-disabled` y se ve como el `boton` deshabilitado (variantes `aria-disabled:` con `pendiente-fondo` y `tinta-suave`, porque un `<a>` nunca toma `:disabled`), sin perder su `href`, y los clics siguientes no piden otro libro. Una región `aria-live="polite"` que siempre existe, sin `role="status"` porque P4 ya lo usa en sus avisos, dice «Preparando R-17…» al lector de pantalla, como el .zip de P7; el enlace no lleva `aria-busy`, que le permitía al lector callar el cambio de texto (WCAG 2.2, 4.1.3). El clic con Ctrl, Mayús, Alt o Meta, o con el botón central, queda para el navegador.
- **Consejo sin filas aceptadas.** Ya no nombra la Oficina de Calidad (ver la sección 11.4).
- **«Antes de subir» de P3.** Seis líneas, con el nombre exacto de la columna, el tipo puntos con 4 puntos y un nivel de 1 a 4 en cada PI, sin 0 y sin celda vacía (ver la sección 11.3; cambio del 2026-12-10 de la spec 023).
- **Mensaje de la protección de despliegues.** «El servicio no está disponible. Intente de nuevo.», el mismo en la vista previa y en Production.
- **P1.** Bajo el formulario, una línea de texto, sin enlace: «Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera.».
- **P7.** El filtro «Mostrar solo las secciones que faltan» conserva también las secciones PUBLICADA con `r17.listo` falso.

## Referencias

- [`03-api/contrato.md`](../03-api/contrato.md), las rutas que consume cada pantalla, con sus errores y sus mensajes literales. La sección 10 del contrato comprueba que esos mensajes coinciden con los de los escenarios.
- [`00-vision/adr/ADR-004-sesion-propia-mismo-origen.md`](../00-vision/adr/ADR-004-sesion-propia-mismo-origen.md), la sesión y el mismo origen.
- La spec del MVP en `specs/001-mvp-carga-r17/spec.md` del Back y sus escenarios en `specs/001-mvp-carga-r17/aceptacion/`.
