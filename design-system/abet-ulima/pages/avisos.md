# Avisos y recordatorios (spec 028, entrega 1)

> **Origen (2026-12-24, spec 028 del Back, ABET-17, T963).** La entrega 1 suma a la cabecera de toda pantalla con sesión una campana con su panel de avisos, una línea de lo vencido bajo la cabecera, la fecha límite del registro y el recordatorio en P13, y en P7 el envío del recordatorio, su lectura y la fecha límite. Esta página manda sobre `MASTER.md` solo en lo que dice aquí, y lo demás lo toma de él. La maqueta aprobada por Jefferson el 2026-12-24 es `prototipos_navegacion/avisos_y_mensajes/final.html` con su `especificacion.md`, y cuando la maqueta y la spec difieren manda la spec (sección 8). Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, reglas de accesibilidad, de interacción táctil y de formularios).
>
> **Cambio del 2026-12-24, la fecha es de la carrera (D-132).** Jefferson cierra D-132 con «La carrera una sola para todos». La fecha límite del registro es una por carrera y periodo, la fija la coordinación de la carrera y la coordinación del curso la lee sin poder cambiarla. Por eso P7 tiene dos vistas (sección 4) y los textos que decían «fecha límite del curso» dicen «fecha límite del registro». La spec la recoge en FR-361 (`8bd2229`) y el contrato la escribe en `docs/03-api/contrato.md`, sección 26.6.
>
> **No entra la entrega 2.** La conversación, P15 «Mensajes», la línea por conversación del panel, la tarjeta «Mensajes nuevos» de P13, el botón «Escribir» de la fila de P7 y la regla que pasa el Primary button de «Ahora» a Secondary button con una conversación abierta llegan con T982. La maqueta las dibuja y esta página no las reglamenta.

## 1. Para quién y qué resuelve

| Dato | Valor |
| --- | --- |
| Para quién | El profesor y la coordinación que dicta, que ven la campana en cada pantalla. La coordinación del curso, que envía recordatorios desde P7. La coordinación de la carrera, que fija la fecha límite del registro en P7 |
| Qué resuelve | Que quien debe un paso lo vea desde cualquier pantalla con la fecha del registro y la constancia de que la coordinación lo recordó, sin que el menú ni P13 cambien de orden, y que la coordinación del curso envíe el recordatorio donde ya ve qué falta y sepa si se leyó |
| Diales | Los del `MASTER.md`, variación 2, movimiento 2 y densidad 8. Son pantallas de trabajo y no una portada |
| Límite que la spec declara | Un aviso dentro del sistema no llega a quien no entra. El correo es la entrega 3 |

## 2. Piezas por su nombre

Se reutilizan Primary button y Secondary button (`botonLegible` y `botonSecundarioLegible`, de 16 px y 44 px de alto), Card plana (`tarjeta`), `Mensaje` (`aviso`, `error` y `confirmacion`), el Esqueleto de lista, el Status badge por texto (`insignia--hecho`, `--pendiente` y `--ahora`), el sombrero, el Enlace de texto y los tokens `papel`, `superficie`, `tinta`, `tinta-suave`, `linea`, `borde-campo`, `institucional`, `foco`, `error-*`, `aviso-*` y `confirmacion-*`. No nace ningún color, sombra ni degradado.

| Pieza | Nombre en el sistema | Regla |
| --- | --- | --- |
| Campana | Notification bell button | Botón con la palabra «Avisos», un icono de campana y el contador en un círculo de ancho fijo (`w-7`, 28 px, cifras `tabular-nums`). Primer control de la cuenta en la cabecera. Lleva `aria-expanded` y `aria-controls` hacia el panel. Con `sin_leer` en 0, o con una falla de la ruta 34, no lleva número. El contador es `aria-hidden` y el nombre accesible dice «Avisos» o «Avisos, {n} sin leer» (R28-001). No es región viva. A 640 px o menos conserva la palabra y reduce el relleno lateral a 8 px, y la cabecera no gana alto (SC-182) |
| Icono de la campana | Una sola figura de trazo `tinta` de 22 px con `aria-hidden` | Es la excepción de «Un icono en el sombrero o en la marca» y de «iconos decorativos» de `MASTER.md`, porque este icono nombra una función y va junto a su palabra. Ningún otro control de la cabecera lo lleva |
| Contador | Badge | Círculo de 28 px de ancho fijo con `border border-tinta`, como el conteo del menú, para que la campana no cambie de ancho de 9 a 10. Cuenta recordatorios sin leer y no repite el conteo de «Mi siguiente paso» (J-218) |
| Panel de avisos | Non-modal popover | `section` bajo la cabecera con `aria-labelledby` hacia su h2 «Avisos», borde de 2 px en `tinta`, fondo `papel`, hasta 30 rem de ancho y 75 % del alto de la pantalla, con desplazamiento propio. No oscurece el fondo ni atrapa el foco. A 640 px o menos abre justo bajo la campana, no bajo toda la cabecera, y ocupa el ancho de la pantalla menos 8 px a cada lado; desde 640 px abre bajo la cabecera y su alto no pasa de la pantalla. Lista los documentos de `cargarLaLlegada` en su orden y sin tope, y no lista los R-18 que la carrera solo puede ver (FR-368) |
| Aviso | Inline notification | Caja de 1 px con borde completo, sin barra lateral. Lleva la marca de tono, de qué sección o curso es, qué falta, la fecha, el recordatorio y un Secondary button que dice a dónde lleva. Vive en el panel. En P13 la misma unión se dibuja dentro de «Ahora» y de «Después le toca», sin caja propia |
| Marca de tono | Status badge por texto | Píldora con texto en `text-base`. «Vencido» en `error-*`, «Por vencer» en `aviso-*`, «Recordatorio de la coordinación» en `tinta` sobre `superficie` con borde `borde-campo`. El color nunca es la única señal |
| Fecha y recordatorio del aviso | Texto en `text-base` | Dos líneas debajo del botón del documento, con los textos de R28-003 a R28-007 (sección 6). La fecha en `tinta`, el recordatorio en `tinta-suave` y la constancia R28-004 en `tinta-suave`, sin negrita |
| Línea de lo vencido | Inline banner | Franja de una o dos líneas bajo la cabecera, dentro del flujo, sin flotar ni pegarse. Fondo `error-fondo`, texto `error-texto` y un enlace subrayado con la acción. No suma peticiones, porque usa la unión de FR-369 |
| Fila de sección | List row | Elemento de lista de 1 px, con h3 «Sección {n}», el estado del R-17, el estado de lectura del recordatorio y su botón «Enviar recordatorio». En la vista de la coordinación del curso reemplaza a la tabla de secciones de P7 (sección 8). A 375 px apila sus datos y deja el botón a la vista |
| Filtro de secciones | Toggle button group | Tres Secondary buttons con `aria-pressed` y su cuenta, dentro de un `fieldset` con la leyenda oculta «Mostrar secciones». El elegido lleva borde de 2 px en `tinta`. Una opción con cuenta 0 queda deshabilitada |
| Confirmación del envío | Inline confirmation | Párrafo, «Enviar» como Primary button y «Cancelar» como Secondary button, en la misma tarjeta, sin Modal. El envío a una sola sección no la lleva |
| Tarjeta de la fecha | Card con formulario | `tarjeta` con el título «Fecha límite del registro», la fecha y su estado. En la vista de la coordinación del curso es solo lectura. En la de la coordinación de la carrera lleva «Fijar fecha límite» o «Cambiar fecha límite», «Quitar fecha» y un formulario de tres `select` separados, Día, Mes y Año, con «Guardar fecha» |

Un botón con el texto en dos líneas lleva 10 px de relleno vertical y 44 px de alto mínimo (plan, «Pantallas que tocan»). Las fechas se escriben 30/12/2026, y los tres campos del formulario conservan el nombre del mes.

## 3. La campana, el panel y la línea de lo vencido

La campana vive en la cabecera de P2 a P10 y de P12 a P14. P1 y P11 no la llevan, y sin sesión no se dibuja ni se pide la ruta 34 (US-384).

1. Una sola lectura de la ruta 34 sirve a la campana, al panel y a P13, que se pide al iniciar la sesión, al volver a la pestaña, al abrir el panel y tras una escritura que cambia los pasos. No hay consulta por reloj (FR-367).
2. La unión de la llegada con la ruta 34 es una sola función. Pone la fecha del curso por código y el recordatorio por `seccion_id`, solo en los pasos 1 a 3 del R-17, y su resultado lo dibujan el panel y P13 con los mismos textos (FR-369 y AD-508).
3. El botón de cada aviso del panel es un Secondary button con verbo y destino, como «Subir el export de la sección 413», «Escribir el análisis de la sección 411» o «Declarar el R-17 de la sección 414». Lleva su documento en el nombre accesible, y la regla de las cuatro palabras de FR-284 no cuenta para el panel (FR-369). El segundo del mismo verbo suma «también» en P13.
4. R28-004, «La coordinación del curso ve si abrió este recordatorio.», sale una sola vez por panel o por pantalla, en el primer documento recordado.
5. El panel anota la lectura de un recordatorio una vez, cuando lo dibuja con la pestaña a la vista. No exige que la persona desplace la página ni vacía la memoria de las otras pantallas (FR-370 y AD-503).
6. La línea de lo vencido sale con un R-17 en los pasos 1 a 3 y la fecha en estado VENCIDA. Con uno dice R28-026 y lleva «Ir al paso vencido de la sección {n}». Con varios dice «Tiene {n} pasos vencidos.» y «Ver los {n} pasos vencidos», que abre el panel. No sale en P13, ni en la pantalla a la que lleva, ni con la fecha solo cerca, ni con el R-17 ya declarado, ni si la ruta 34 falla (FR-385).

La campana de la llegada puede mostrar un número menor que el panel, porque ver el recordatorio dentro de «Ahora» lo da por leído (maqueta, sección 8).

## 4. «Mi siguiente paso» (P13) y «Avance del registro» (P7)

### P13, la fecha y el recordatorio

- Van debajo del botón del documento, en «Ahora» y en «Después le toca», nunca encima, porque a 375x812 el botón ya termina en 812,3 px con la cuenta más cargada (SC-182).
- Salen solo en los pasos 1 a 3 de un R-17 que espera al docente. No salen en el paso 4, en la espera de los R-17 de otros, en el estado de fin, en un R-18 ni sin fecha ni recordatorio (escenarios de `tono_por_fecha`).
- No cambian el orden, la marca «Ahora», el único Primary button ni el conteo del menú (FR-282 enmendado y escenario «La fecha y el recordatorio no cambian el orden, la marca ni el conteo de «Mi siguiente paso»»).
- La fecha y el recordatorio son los únicos textos con fecha de la página (SC-158 enmendado). Los títulos, las razones y los botones siguen sin fechas ni plazos, y ningún texto lleva nombres de personas.

### P7, vista de la coordinación del curso

Orden de lectura y del tabulador, de arriba abajo.

1. Título h1 de la pantalla y la tarjeta de cada curso, que ya existe.
2. Tarjeta de la fecha del registro, en lectura. Dice la fecha, su estado y, si venció, R28-025 junto a la fecha. Sin fecha en `fecha_limite` la tarjeta no se dibuja. No tiene botones.
3. Primary button «Enviar recordatorio a {n} secciones», que cuenta solo las enviables que se mandan, hasta 100. Sin enviables no se dibuja. Mientras una confirmación está abierta pasa a Secondary button.
4. Confirmación en línea con «Enviar» y «Cancelar», solo para varias secciones. Cancelar no pide la ruta 37.
5. Filtro «Todas ({n})», «Faltan ({n})» y «Sin leer ({n})». Reemplaza al casillero «Mostrar solo las secciones que faltan» en la vista del curso, y cada curso lleva el suyo. El casillero queda solo arriba de la pantalla y actúa únicamente sobre los cursos que conservan la tabla de hoy (la ruta 36 dio 404, falló o vino sin secciones) y sobre los que no tienen esta vista; no aparece mientras la ruta 36 responde. Al cambiar de periodo empieza de cero.
6. Lista de filas de sección, con «Enviar recordatorio» en cada fila enviable. El envío a una sola sección sale con un clic.
7. El bloque del .zip, después de las filas. Un curso que conserva la tabla de hoy lo deja donde está hoy.

La fila dice el estado del R-17 sin nombres ni pasos de otro nivel, con «R-17 declarado» (R28-033) y, para los demás estados, el rótulo que P7 usa hoy. No dice «descargado» ni muestra cambios sin declarar, porque la coordinación no recibe el borrador (BR-MEJORA-05). La lectura del último recordatorio usa R28-010. Una sección recordada hoy deja el botón deshabilitado con R28-011 al lado, y una sin otro docente dice R28-012 y no lleva botón. El resultado del envío se escribe en pasado con R28-024. El de una sección se dice en su fila, y si el filtro elegido deja esa fila fuera, o el envío fue a todas, se dice bajo el botón del curso y el foco va ahí.

### P7, cuenta con carrera y curso, y periodo que no es el vigente

Decisión del Gerente ABET, 2026-12-24, que él lleva a la spec. Una cuenta con filas de carrera y de curso recibe el tipo CARRERA (BR-ACCESO-13) y conserva los dos permisos. En el periodo vigente P7 le dibuja la tarjeta de la fecha de cada carrera y, en los cursos de `coordina_en_periodo_vigente`, la vista del curso con la ruta 36, el envío y las filas. Los demás cursos de la cuenta conservan la tabla de hoy y no piden la ruta 36.

En un periodo que no es el vigente las rutas 37 y 38 responden 409, así que P7 no ofrece botones que solo fallan. Se ven la fecha y la lectura de los recordatorios, sin «Enviar recordatorio» ni su confirmación, y sin «Fijar fecha límite», «Cambiar fecha límite» ni «Quitar fecha». Un periodo es el vigente si coincide con el de la ruta 18.

Mientras responde la ruta 36 la vista del curso dibuja el Esqueleto de 4 filas, no la tabla de hoy. Con un 404 de esa ruta vuelve la tabla de hoy, y con otra falla se dice R28-032 sobre la tabla.

### P7, vista de la coordinación de la carrera

La coordinación de la carrera gana una tarjeta de la fecha del registro por cada carrera de `alcance.carreras` de `GET /api/sesion`, y con esa lista vacía no se dibuja, con la misma tarjeta de la vista del curso y su formulario, sin rediseñarla. Lleva «Fijar fecha límite» si no hay fecha y «Cambiar fecha límite» si la hay, «Quitar fecha» y «Guardar fecha». No gana el envío de recordatorios, el filtro, el estado de lectura ni la ruta 36, y el resto de P7 queda como está (escenario «La carrera ve P7 sin los controles del recordatorio»).

Se abre una cosa a la vez entre el formulario de la fecha y la confirmación del envío, y mientras una está abierta el único Primary button es el de esa acción. Tras guardar la fecha el foco va al título de la tarjeta, y tras enviar un recordatorio va a su confirmación.

## 5. Estados

Cada pantalla tiene su estado cargando, vacío, de falla y sin permiso, y se prueba a 375 y a 1100 px.

| Estado | Panel de avisos | P7, coordinación del curso | P7, coordinación de la carrera |
| --- | --- | --- | --- |
| Cargando | Esqueleto de lista de 3 filas, con `role="status"`, `aria-busy` y el texto de espera solo para el lector | Esqueleto de 4 filas, con el mismo `role` y el «Cargando el avance del registro» de hoy | Esqueleto de la tarjeta de la fecha |
| Vacío | «No tiene avisos.» (R28-002) | «El curso no tiene secciones en este periodo.», el texto que P7 usa hoy (`rotulos.ts`) | Sin fecha, la tarjeta dice «Fijar fecha límite» y no hay texto de vacío |
| Falla | `Mensaje` con `role="alert"`, «No pudimos cargar sus avisos.» y «Volver a cargar los avisos» (R28-031). Una falla de la ruta 34 sola no se dice, y el panel dibuja los pasos | `Mensaje` de error con el `detail` de la ruta 17 que P7 muestra hoy. Si falla la ruta 36, la tarjeta dice «No pudimos cargar el avance del curso {curso}.» con «Volver a cargar el avance» (R28-032) y permite pedirla otra vez | El `detail` del error de la ruta 38, sin reescribirlo, con el borrador de la fecha conservado |
| Sin permiso | No existe. La ruta 34 no responde 403, y una cuenta sin avisos recibe listas vacías | El `detail` del 403 de las rutas 36 y 37, «Esta página es de la Coordinación.» o «El curso no está a su cargo.» | «Esta página es de la Coordinación.» o «La carrera no está a su cargo.», el `detail` del 403 de la ruta 38 |
| Envío con 409 o 422 | No aplica | R28-011 o R28-012 junto a la sección, y R28-024 si alguna se omitió | R28-014 junto al formulario, sin repetir el valor |

Donde P7 ya dice algo hoy manda el texto de hoy. Los identificadores R28-031 a R28-035 son los de la tabla «Textos» de `plan.md` y T962 los pasa a `specs/020-textos-sin-ia/textos.md`.

## 6. Textos

Los textos de pantalla salen de la tabla «Textos» de `plan.md` de la spec 028, con el cambio de D-132, que reemplaza «del curso» por «del registro» en R28-005 a R28-007, R28-013, R28-025 y R28-026. Ninguno se inventa en esta página.

| ID | Dónde | Texto |
| --- | --- | --- |
| R28-001 | Campana | «Avisos» y «Avisos, {n} sin leer» |
| R28-002 | Panel sin avisos | «No tiene avisos.» |
| R28-003 | Panel y P13, documento recordado | «La coordinación del curso le recordó este paso el {fecha}.» |
| R28-004 | Panel y P13, una sola vez | «La coordinación del curso ve si abrió este recordatorio.» |
| R28-005 | Fecha en plazo | «La fecha límite del registro es el {fecha}.» |
| R28-006 | Fecha cerca | «Faltan {n} días para la fecha límite del registro, el {fecha}.», «Falta 1 día para la fecha límite del registro, el {fecha}.» y «La fecha límite del registro es hoy.» |
| R28-007 | Fecha vencida, docente | «La fecha límite del registro venció el {fecha}. Todavía puede registrar.» |
| R28-008 | P7, envío | «Enviar recordatorio», «Enviar recordatorio a {n} secciones» y «Enviar recordatorio a 1 sección» |
| R28-009 | P7, confirmación | «Se envía un recordatorio a los docentes de {n} secciones.», «Enviar» y «Cancelar». El nombre accesible de «Enviar» es «Enviar el recordatorio a los docentes de {n} secciones» |
| R28-010 | P7, lectura | «Recordatorio enviado el {fecha}. Sin leer.», «Recordatorio enviado el {fecha}. Leído.», «Recordatorio enviado el {fecha}. Lo leyó 1 de {n} docentes.» y «Recordatorio enviado el {fecha}. Lo leyeron {l} de {n} docentes.» |
| R28-011 | P7 y 409 de la ruta 37 | «Ya envió un recordatorio a esta sección hoy. Puede enviar otro mañana.» |
| R28-012 | P7 y los demás 409 | «La sección no tiene pasos pendientes que recordar.», «La sección no tiene otro docente a quien recordar.» y «Solo se envían recordatorios del periodo vigente.» |
| R28-013 | Fecha en P7 | «Fecha límite del registro» y, si la cuenta tiene más de una carrera, «Fecha límite del registro, {carrera}» con el código de la carrera. Solo para la coordinación de la carrera, «Fijar fecha límite», «Cambiar fecha límite», «Guardar fecha» y «Quitar fecha» |
| R28-014 | Errores de la ruta 38 | «Elija una fecha desde hoy hasta dentro de 180 días.», «Solo se fija la fecha del periodo vigente.» y «La carrera no está a su cargo.» |
| R28-024 | P7, resultado | «Se envió un recordatorio a los docentes de {n} secciones.», «Se envió un recordatorio al docente de la sección {numero}.», «Se envió un recordatorio a los docentes de la sección {numero}.» y «Se envió a {e} de {n} secciones.» |
| R28-025 | P7, fecha vencida, coordinación | «La fecha límite del registro venció. Los docentes todavía pueden registrar.» junto a la fecha |
| R28-026 | Línea de lo vencido | «Tiene 1 paso vencido, el R-17 de la sección {numero}. La fecha límite del registro venció el {fecha}.», «Ir al paso vencido de la sección {numero}», con otros por vencer «Otro vence el {fecha}, el de la sección {numero}.» u «Otros {n} pasos vencen pronto.», y con varios «Tiene {n} pasos vencidos.» y «Ver los {n} pasos vencidos» |
| R28-031 | Panel, falla al leer los pasos | «No pudimos cargar sus avisos.» y «Volver a cargar los avisos» |
| R28-032 | P7 del curso, falla de la ruta 36 | «No pudimos cargar el avance del curso {curso}.» y «Volver a cargar el avance» |
| R28-033 | P7 del curso, sección con el R-17 declarado | «R-17 declarado» |
| R28-034 | P7, nombre accesible del botón de una sección | «Enviar recordatorio a la sección {numero}» |
| R28-035 | P7, tarjeta de la fecha de la carrera | «La fecha límite solo recuerda. No bloquea ninguna carga ni declaración.» |
| R28-027 | P7, filtro | «Mostrar secciones», «Todas ({n})», «Faltan ({n})» y «Sin leer ({n})» |

Los textos de R28-031 a R28-035 salen de la especificación visual, con la frase de la tarjeta sin dos puntos. Para el curso sin secciones y los demás estados del R-17 manda el texto que P7 usa hoy, sin número nuevo. El texto de R28-010 va en dos partes en pantalla, la frase y la marca «Sin leer» o «Leído», con un punto oculto que hace que el lector oiga la frase entera. Las formas con «Lo leyó 1 de {n} docentes.» van como una sola frase, sin marca.

## 7. Teclado, foco, lector de pantalla y contraste

- Orden del tabulador. Cabecera (campana, «Salir» y menú), línea de lo vencido y contenido. El panel se abre después de la campana en el DOM y recibe el foco en su h2, que lleva `tabindex="-1"`. Escape lo cierra y devuelve el foco a la campana, y pulsar fuera lo cierra sin mover el foco.
- Foco visible. Anillo de 2 px `foco` con 2 px de separación en todo control, como en todo el sistema. Al cambiar de ruta el foco va al h1, y «Ir al paso vencido» cambia de pantalla con el foco en el título. El filtro y los botones de abrir conservan el foco al redibujar (`data-foco`).
- Lector de pantalla. La campana dice «Avisos, 3 sin leer». Cada botón de fila lleva `aria-label` con su sección. Los estados de espera llevan `role="status"` y `aria-busy`, y los errores de carga y de campo `role="alert"`. Ninguna cifra suelta es región viva.
- Objetivos táctiles. Todo control mide 44 px de alto como mínimo, y el contador de la campana 28 px de ancho fijo.
- Contraste medido en la maqueta con los tokens, sobre WCAG 2.2. El texto de «Vencido» llega a 9,02 a 1, «Por vencer» y «Sin leer» a 8,45 a 1, «Leído» a 8,94 a 1, «Pendiente» a 5,98 a 1, el Primary button a 5,08 a 1, `tinta-suave` sobre `papel` a 6,37 a 1, el borde de campo a 4,54 a 1, el borde de «Por vencer» a 3,64 a 1 y el anillo de foco a 5,32 a 1. La prueba de contraste del Front recorre estos pares cuando se construyen.
- Movimiento. El Esqueleto pulsa 1,4 s y se detiene con `prefers-reduced-motion`. Nada más se anima.
- Forzar colores. Con `forced-colors: active` cada marca de tono se distingue por su borde y su texto.

A 375 px no hay desplazamiento horizontal, el panel ocupa el ancho menos 8 px a cada lado, la fila de P7 apila sus datos y el botón principal de P13 se ve entero sin desplazar la página. A 1100 px el panel no pasa de 30 rem y P13 y P7 quedan en la columna de las demás pantallas.

## 8. Diferencias entre la maqueta y la spec

Manda la spec. Lo que la maqueta propone y la spec no recoge no se construye hasta que la spec lo diga.

| Punto | Maqueta | Spec y lo que se hace |
| --- | --- | --- |
| Quién fija la fecha | La tarjeta con formulario está en la coordinación del curso | Pasa a la coordinación de la carrera (D-132, 2026-12-24). El curso la lee |
| Texto de la fecha | «fecha límite del curso» | «fecha límite del registro», por la misma respuesta |
| Fecha vencida de la coordinación | La fecha va en negrita junto a R28-025 | La fecha va sin negrita (T14 y cierre del Gerente ABET) |
| Frase de la tarjeta de la fecha | «La fecha límite solo recuerda: no bloquea ninguna carga ni declaración.» | Sin dos puntos, R28-035 |
| Estados de falla, de vacío y del R-17 | Textos propios de la maqueta | R28-031 a R28-035, y para el curso sin secciones y los otros estados del R-17 manda el texto que P7 usa hoy |
| R28-010 en pantalla | Frase y marca en dos partes, y no dibuja «Lo leyó 1 de {n} docentes.» | Se construyen las cuatro formas de la spec. Las dos con cuenta van como una frase sin marca |
| Fila de sección | Reemplaza a la tabla | Vale en la vista de la coordinación del curso y la de la carrera conserva su tabla (cierre del Gerente ABET) |
| Lectura del recordatorio | Se anota al quedar a la vista | FR-370 dice lo mismo. La frase «abrir el panel la anota» de la especificación visual quedó vieja |
| «Otros {n} pasos sin fecha cercana» en P13 | La primera maqueta lo traía | No entra. P13 conserva su lista y su orden |
| Fechas como «11 de enero» | Las primeras maquetas | No entran. El contrato las escribe 30/12/2026 |
| Conversación dentro del panel, tarjeta «Mensajes nuevos» y botón «Escribir» | Dibujados | Son de la entrega 2 (T982) |

## 9. Lo que no se hace

- Una fecha, un plazo o un «vence» en P13 que no sean los textos de R28-005 a R28-007 en los pasos 1 a 3 de un R-17, ni un texto de fecha en un R-18, en el paso 4, en la espera o en el fin.
- Bloquear, deshabilitar o marcar una carga, una declaración o una descarga por la fecha. La fecha solo recuerda.
- Sumar los pasos pendientes al contador de la campana, o mostrar el conteo del menú dentro de ella.
- Una consulta por reloj de la ruta 34, o un spinner o un mensaje de error en la cabecera cuando la ruta falla. Sin número y sin mensaje.
- Un Modal, un Toast o una sombra para el panel, la confirmación del envío o el resultado. Todo va en línea.
- Una línea de lo vencido que flote, se pegue o aparezca en P13, en la pantalla de su destino o sin un paso vencido.
- Dos botones de P13 que empiecen con las mismas cuatro palabras. La excepción es el panel, que repite los de P13 a propósito (FR-369).
- Nombres, correos, códigos o notas de personas en un aviso, en P7 o en el nombre accesible de un botón. La lectura se dice con cuántos docentes leyeron, no con quiénes.
- Mostrar a la coordinación un cambio sin declarar o un borrador posterior a la declaración, aunque la ruta 36 lo permitiera.
- Una tabla con un borde en cada celda para las secciones de P7. La fila separa con fondo y contraste.

## 10. Lo que no se comprobó

- La lectura con un lector de pantalla real y el uso con docentes. Las medidas de la maqueta son de un guion y no de personas.
- Si la coordinación prefiere confirmar también el envío a una sola sección. Con el límite de uno por día, un error no se repite hasta el día siguiente.
- La pantalla construida en el navegador a 375 y a 1100 px. Esta página fija el diseño y el humo con Playwright de T974 lo comprueba.
