# Mensajes (spec 028, entrega 2)

> **Origen (2026-12-24, spec 028 del Back, ABET-18, T982).** La entrega 2 suma P15 «Mensajes» con su entrada en el menú, la misma conversación entre la coordinación de un curso y cada uno de sus docentes dentro de P3, P4 y de la fila de P7, la línea por conversación sin leer del panel de la campana y la tarjeta «Mensajes nuevos» de P13. Esta página manda sobre `MASTER.md` solo en lo que dice aquí, y lo demás lo toma de él y de `pages/avisos.md`, de la que hereda la campana, el panel, la fila de sección y el filtro. La maqueta aprobada por Jefferson el 2026-12-24 es `prototipos_navegacion/avisos_y_mensajes/final.html` con su `especificacion.md`, y cuando la maqueta y la spec difieren manda la spec (sección 9). Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, reglas de accesibilidad, de interacción táctil, de formularios y de retroalimentación).
>
> **La entrega 2 no se publica hasta que Jefferson lo pida (SC-186).** El contrato de las rutas 39 a 42 está en `docs/03-api/contrato.md`, sección 27. El código de la entrega empieza con T990 a T993 y no entra en este documento.

## 1. Para quién y qué resuelve

| Dato | Valor |
| --- | --- |
| Para quién | La coordinación de un curso, que escribe a cada docente de su curso, y el docente, que escribe a la coordinación de su curso. La coordinación de la carrera y el Director que no dicta no son parte y no ven la entrada ni los botones |
| Qué resuelve | Que una duda del registro se resuelva dentro del sistema, sin buscar un correo, y que quien tiene un mensaje nuevo lo vea en la campana y en «Mi siguiente paso» sin abrir «Mensajes» a cada rato |
| Diales | Los del `MASTER.md`, variación 2, movimiento 2 y densidad 8. Son pantallas de trabajo y no una portada |
| Límites que la spec declara | Solo texto, sin adjuntos, enlaces activos, edición ni borrado. El filtro reconoce 8 cifras seguidas y formas de correo, y por eso el aviso fijo está siempre junto al campo (D-131). La consulta es periódica y no una conexión abierta (AD-502) |

## 2. Piezas por su nombre

Se reutilizan Primary button y Secondary button (`botonLegible` y `botonSecundarioLegible`, de 16 px y 44 px de alto), Card plana (`tarjeta`), `Mensaje` (`aviso`, `error`, `confirmacion`), el Esqueleto de lista, el Status badge por texto, el sombrero, el Enlace de texto, el campo de texto (`campo`) y los tokens `papel`, `superficie`, `tinta`, `tinta-suave`, `linea`, `borde-campo`, `institucional`, `foco`, `error-*`, `aviso-*` y `confirmacion-*`. No nace ningún color, sombra, degradado ni icono.

| Pieza | Nombre en el sistema | Regla |
| --- | --- | --- |
| Lista de conversaciones | List row, una por conversación | Elemento de lista de 1 px con la contraparte en `text-base` y `font-semibold` (R28-016), las secciones, la hora del último mensaje en `tinta-suave` y la marca «Mensaje nuevo» (R28-041) si `sin_leer` es mayor que 0. Cada fila es un `button` de 44 px de alto como mínimo que abre la conversación, con el nombre accesible «{contraparte}, {n} mensajes sin leer» (R28-028) o solo la contraparte si no hay sin leer. El orden es el de la ruta 39 y no cambia al llegar un mensaje |
| Conversación | Chat thread | Un solo componente que usan P15, P3, P4 y la fila de P7 (FR-386). Lleva, en este orden, el título h2 con la contraparte, R28-018, la lista de mensajes, el divisor de lo nuevo, la línea de actualización, el aviso fijo R28-017, el campo y «Enviar mensaje». Los mismos textos y el mismo orden de Tab en los cuatro lugares |
| Lista de mensajes | `div` con `role="log"` y `aria-live="polite"`, y dentro un `ol` | Es la única región viva del chat. El `ol` va dentro para que el lector siga contando los mensajes como lista. Mide entre 9 y 20 rem de alto según la ventana y se desplaza por dentro. Al abrir empieza en el divisor si hay mensajes sin leer, y al final si no los hay. Cada mensaje es un `li` con el lado, la hora y el texto. El lado se dice con el nombre de la contraparte y con «Usted» (R28-042), y no solo con el color ni con la posición |
| Mensaje | Message bubble sin cola, caja plana de 1 px | El del propio lado en `superficie` con borde `borde-campo`, el de la otra parte en `papel` con borde `linea`, los dos con `text-base`. El texto se dibuja como texto (`white-space: pre-wrap`, sin HTML ni enlaces), con `break-words` para que una palabra larga no desborde a 375 px. No lleva marca de «leído», porque la otra parte no ve si su mensaje se leyó (FR-375) |
| Divisor de lo nuevo | Separator con texto | Línea de 1 px en `linea` con la frase «Mensajes nuevos» en `tinta-suave` dentro del `li` del primer mensaje sin leer de la otra parte, así que no cuenta como un mensaje. Se queda hasta cerrar la conversación o enviar un mensaje, y no se va al marcar la lectura (decisión del Gerente ABET del 2026-12-24) |
| Ver mensajes anteriores | Secondary button | Va arriba de la lista, solo si `hay_mas`. Suma los anteriores encima y el mensaje que se leía sigue a la vista. Desaparece cuando no hay más (R28-015) |
| Línea de actualización | Helper text, sin región viva, junto al Secondary button «Actualizar» | En `text-sm` y `tinta-suave`, dice R28-022 con la hora de la última revisión: «Última revisión: {hora}. Pulse «Actualizar» para ver si hay mensajes nuevos.». Ya no hay reloj, y la línea cambia solo al consultar. No es `role="status"` ni `aria-live`, porque la lista de mensajes es la única región viva. «Actualizar» es el Secondary button `botonSecundarioLegible` que ya existe, siempre a la vista en la conversación cargada, a 375 y 1100 px, y «Enviar mensaje» sigue siendo el principal. Mientras dura la falla de la ruta 40 la línea no sale, pero el botón sí |
| Aviso fijo | `Mensaje` con `role="note"` | R28-017, siempre a la vista junto al campo y fuera del campo de texto. Lo anuncia el campo con `aria-describedby`. No es un placeholder, porque desaparece al escribir. Va en `text-base`, `font-semibold` y `tinta`, como la nota de datos de P12 |
| Campo del mensaje | Textarea con label visible | Label «Escriba su mensaje» encima, la clase `campoLegible` (la de `campo` con letra de 16 px, para que el teléfono no acerque la página al escribir), y alto mínimo de 3 renglones, sin `maxLength`, porque cortaría en silencio un texto pegado y contaría distinto que el Back. En el renglón del label, a la derecha, un contador «{n} de 1000» en `text-sm` y `tinta-suave`, que al pasar de 1000 cambia a `error-texto` y `font-semibold`, que no es región viva y cuenta puntos de código, como el Back. Al pasar de 1000 el envío dice R28-019 junto al campo y conserva el texto. Enter hace salto de línea y «Enviar mensaje» envía. Ctrl o Cmd con Enter también envía |
| Enviar mensaje | Primary button | El único Primary button de la conversación (sección 4). Conserva su ancho al cambiar de texto (`min-w-38`), para que «Cerrar la conversación» no quede bajo un segundo clic. Mientras la ruta 41 responde dice «Enviando» y queda `disabled`, y un segundo clic no envía nada. Nunca queda deshabilitado de antemano, y un campo vacío al pulsarlo dice R28-019 junto al campo |
| Borrador | Texto sin enviar de cada conversación | Cambiar de conversación o cerrarla conserva lo escrito en la memoria de la pantalla, y al volver a abrirla sale en su campo. Se borra al enviarlo, con un 403 y al irse de la pantalla. No lleva texto propio |
| Error del envío | `Mensaje` con `role="alert"`, pegado al campo | Escribe el `detail` de la ruta 41 sin reescribirlo (R28-019, R28-020 y R28-021) y conserva el texto en el campo. No repite el valor rechazado. El mensaje no aparece como enviado |
| Botón «Escribir» | Secondary button | Abre la conversación en P3, P4 y en la fila de P7, con R28-030. Sale solo si la ruta 39 trae esa pareja en el periodo vigente, y antes de pulsarlo no sale ninguna petición a la ruta 40 |
| Cerrar | Secondary button «Cerrar la conversación» | R28-030. Cierra la conversación, cancela su consulta pendiente y devuelve el foco a su botón «Escribir» |
| Línea de conversación sin leer | Enlace de texto de 44 px de alto | En el panel y en la tarjeta de P13. Dice R28-028 con la contraparte, y lleva a P15 con esa conversación abierta, que viaja en la memoria del Front y no en la dirección (FR-387). No es un botón y no cuenta para FR-284 |
| Tarjeta «Mensajes nuevos» | Card plana, `tarjeta` | R28-029. Va al final de «Mi siguiente paso», después de los pasos y antes de «Ver todas mis secciones». Sin fechas, sin Primary button y sin la marca «Ahora» |

Un botón con el texto en dos líneas lleva 10 px de relleno vertical y 44 px de alto mínimo (plan, «Pantallas que tocan»). Las horas se escriben hh:mm en Lima y las fechas 30/12/2026.

## 3. P15 «Mensajes»

Ruta `#/mensajes`, con su entrada en el menú, que sale solo si la cuenta dicta o coordina un curso en el periodo vigente y la ruta 34 no respondió 200 sin `conversaciones_sin_leer` ni 404, porque ese Back no tiene chat. Ante otra falla de la ruta 34 la entrada se queda (FR-383 y decisión del Gerente ABET, 2026-12-24). Los botones «Escribir» siguen la misma condición. Una cuenta sin pareja posible ve la entrada y la lista vacía con su texto, y quien no tiene ni cursos ni secciones llega a su pantalla de llegada si escribe la dirección.

1. Título h1 «Mensajes» (R28-015), en `max-w-3xl` como las demás pantallas de lectura. Sin saludo, sin el nombre ni el correo de la persona.
2. La lista de conversaciones, con una fila por pareja en el orden de la ruta 39.
3. La conversación elegida, debajo de la lista a 375 px y a su lado desde 56,25 rem (900 px con la letra de siempre), con la lista de 18 rem y la conversación de 26 rem como mínimo. El corte va en rem para que las columnas se apilen al agrandar la letra del navegador. La columna de la conversación queda fija al desplazar la página solo si la ventana mide 50 rem de alto o más, donde cabe entera. Ahí la lista de mensajes cede el alto que piden un error o un aviso, y «Enviar mensaje» no queda cortado. Solo hay una conversación abierta a la vez (FR-386).
4. La lista nombra a la contraparte sin correos ni identificadores de cuenta (R28-016). La coordinación lee el nombre del docente, y si no hay nombre «Docente de la sección {numero}», con la menor de sus secciones, y «Docente {k} de la sección {numero}» si hay dos sin nombre en ella. Un docente que dejó el curso se lee con su nombre si la ruta 39 lo trae, y sin él «Docente que ya no dicta el curso». El docente lee siempre «Coordinación del curso {codigo}» y no se lee otro dato de la respuesta (J-224).
5. Con una conversación pasada desde el panel o desde P13 como entrada, P15 la abre sola y lleva el foco al título h2 de la conversación.
6. P15 muestra solo el periodo vigente en esta entrega, y una conversación de otro periodo se lee con la ruta 40 y su `periodo` (Edge Cases de la spec).

Orden de lectura y del tabulador, de arriba abajo. Cabecera, línea de lo vencido, h1, la lista, y dentro de la conversación abierta el título, «Ver mensajes anteriores», la lista de mensajes, la línea de actualización, el campo, «Enviar mensaje» y «Cerrar la conversación».

## 4. La conversación en P3, P4 y P7, con su único botón principal

La misma conversación de P15 se abre con «Escribir» en P3 y P4 de una sección, para su docente, y dentro de la fila de P7, para la coordinación del curso, con un botón por docente (FR-386). Se abre en la misma pantalla y no lleva a P15.

| Lugar | Cómo se abre | Disposición |
| --- | --- | --- |
| P3 y P4 de una sección, para el docente | «Escribir a la coordinación del curso», Secondary button, junto al título de la sección. La cuenta que dicta y coordina el mismo curso no lo ve | Dos columnas desde 80 rem (1280 px con la letra de siempre), con el documento a la izquierda y la conversación del curso a la derecha de 26 rem, y debajo del documento en una ventana más angosta, para que el documento conserve su ancho. La columna de la conversación queda fija con la misma regla de P15. La conversación no tapa ni mueve el botón de «Subir export», «Guardar declaración» o «Descargar» |
| Fila de P7, para la coordinación del curso | «Escribir a {nombre}», «Escribir al docente de la sección {numero}» o «Escribir al docente {k} de la sección {numero}», Secondary button, junto a «Enviar recordatorio». Una sección con dos docentes trae un botón por docente | Se abre debajo de la misma fila, dentro de ella y sin tarjeta anidada. El título de la conversación nombra la sección de esa fila, igual que su botón, y en P15 la menor de sus secciones. A 375 px la fila apila sus datos y deja los botones a la vista |

Un solo control fuerte por vista.

1. El único Primary button de la conversación es «Enviar mensaje», que no se repite ni se duplica. «Escribir», «Cerrar la conversación», «Ver mensajes anteriores» y «Actualizar» son Secondary button.
2. En P7, mientras hay una conversación abierta, «Enviar recordatorio a {n} secciones» pasa a Secondary button y «Enviar mensaje» es el único Primary button de la pantalla. Se abre una sola cosa a la vez entre el formulario de la fecha, la confirmación del envío y una conversación, como dice `pages/avisos.md` sección 4.
3. En P3 y P4 el botón de la pantalla no cambia de nivel. La regla del sistema es un Primary button por tarjeta o pantalla (`MASTER.md`, «Botón principal»), la conversación es su propia tarjeta y lleva el suyo, y la spec no pide demover el del documento. QA ABET comprueba en T988 que a 375 px los dos no compiten a la vista. La única excepción de P13 que la maqueta propone, pasar el Primary button de «Ahora» a Secondary con una conversación abierta, no entra, porque en P13 las líneas de mensajes llevan a P15 y no abren la conversación en la tarjeta (sección 9).
4. Abrir otra conversación, ocultar su fila o ir a otra pantalla cierra la anterior y cancela su consulta pendiente de la ruta 40 antes de pedir la nueva. Al abrirla el foco va al título h2 de la conversación, con `tabindex="-1"`.

## 5. El panel y «Mi siguiente paso» con mensajes sin leer

- **Campana.** Su contador es `sin_leer` de la ruta 34, que suma recordatorios y conversaciones, y una conversación vale 1 aunque traiga varios mensajes (J-218 y US-396). Sigue sin ser región viva.
- **Panel.** Con `conversaciones_sin_leer` mayor que 0, al abrirse pide la ruta 39 y dibuja una línea por conversación con mensajes sin leer, con R28-028, después de los avisos de los documentos. Cada línea es un enlace a P15 con esa conversación abierta. El panel no muestra el texto de ningún mensaje. Mientras la ruta 39 responde, y si falla, dice R28-023 con «Abrir Mensajes», sin mensaje de error.
- **P13.** Con la misma condición, la tarjeta «Mensajes nuevos» (R28-029) va después de los pasos y antes de «Ver todas mis secciones», con una línea por conversación igual a la del panel. La tarjeta no mueve el botón principal de «Ahora», que ya termina en 812,3 px a 375x812 con la cuenta más cargada (SC-182). No lleva fechas ni nombres de docente para el docente, y la coordinación lee ahí el nombre del docente (FR-282 enmendado por segunda vez).
- Si la ruta 39 responde sin mensajes sin leer, se quitan la línea y la tarjeta y la ruta 34 se pide una sola vez más. La lista no se guarda en la memoria del Front (AD-509).
- Abrir una conversación y responder 204 la ruta 42 baja la campana sin esperar otra carga.

## 6. Estados

Cada pieza tiene su estado cargando, vacío, de falla, solo lectura y sin permiso, y se prueba a 375 y a 1100 px. Los textos que la maqueta traía y la spec no tenía tienen ID desde R28-036, aprobados por el Gerente ABET el 2026-12-24.

| Estado | Lista de conversaciones (P15) | Conversación (P15, P3, P4 y P7) | Línea del panel y tarjeta de P13 |
| --- | --- | --- | --- |
| Cargando | Esqueleto de lista de 3 filas con `role="status"`, `aria-busy` y el texto de espera solo para el lector | Esqueleto de 3 filas con el mismo `role`, dentro de la conversación, y el campo ya visible pero sin enviar hasta que responda la primera lectura | R28-023, «Tiene {n} conversaciones con mensajes sin leer.» con «Abrir Mensajes», mientras la ruta 39 responde |
| Vacío | «No tiene conversaciones en este periodo.» y el párrafo de ayuda de R28-015, ambos en `text-base` y `tinta` (ABET-22) | «Todavía no hay mensajes.» (R28-039) y el campo para escribir el primero. Una pareja sin mensajes abre una conversación vacía, y la base no la crea hasta que se envía | Sin mensajes sin leer no se pide la ruta 39 y no sale la línea ni la tarjeta |
| Falla | `Mensaje` con `role="alert"` y un Secondary button que pide la ruta 39 otra vez. R28-044, «No pudimos cargar sus conversaciones.» con «Volver a cargar las conversaciones». Un 404 de un Back anterior se trata igual y no inventa conversaciones ni un cero | `Mensaje` con `role="alert"`, «No pudimos cargar los mensajes.» (R28-043). Con la conversación cargada y la falla de lo nuevo no lleva botón propio: reintenta «Actualizar», que ya está a la vista. «Volver a cargar los mensajes» queda en la falla al abrir, donde no hay «Actualizar», y en la de «Ver mensajes anteriores»; al pulsarlo el foco pasa al título de la conversación. Conserva lo ya leído y el texto a medio escribir. Un 422, 429 o 500 al enviar dice su `detail` junto al campo, sin repetir el valor | R28-023, sin mensaje de error, y el panel dibuja igualmente los pasos |
| Solo lectura | La fila de un periodo anterior o de una conversación con `puede_escribir` falso se lee sin marca de envío | `Mensaje` con `role="note"` y el texto del 409 que corresponde (R28-020), sin campo ni «Enviar mensaje». «La conversación es de un periodo anterior y solo se puede leer.» en un periodo cerrado, «El curso no tiene coordinación en este periodo.» al docente de un curso sin coordinación y «El docente ya no dicta este curso en el periodo.» a la coordinación con quien dejó el curso | No aplica |
| Sin permiso | No existe. La ruta 39 no responde 403, y una cuenta sin pareja recibe la lista vacía | `Mensaje` con `role="alert"` y «La conversación no está a su cargo.», que quita los mensajes y el texto a medio escribir y detiene la consulta (FR-381) | No existe |
| Falla de la ruta 40 | No aplica | `Mensaje` con `role="alert"` y «No pudimos cargar los mensajes.», lo leído a la vista y sin reintento por reloj | No aplica |

Un error de envío no mueve el foco a un lugar nuevo, se queda en el campo de texto. Un mensaje vacío o de más de 1000 puntos de código lleva el foco al campo con su error. Si un 409 cierra la escritura, el campo se va y el foco pasa al motivo. Si un 403 limpia la conversación con el foco dentro de ella, el foco pasa al título h2, que sigue en pantalla, y el motivo se anuncia con `role="alert"`. Con el foco fuera de la conversación no se mueve. Al pasar de 1000 puntos de código el envío dice R28-019 junto al campo y conserva el texto. Una respuesta tardía de otra conversación o de otra sesión se descarta.

## 7. Textos

Los textos salen de la tabla «Textos» de `plan.md` de la spec 028. Los de R28-036 a R28-044 los aprobó el Gerente ABET el 2026-12-24 y vienen de la maqueta, y su numeración la confirma Backend ABET en `plan.md`. Ninguno se inventa en esta página.

| ID | Dónde | Texto |
| --- | --- | --- |
| R28-015 | P15 y menú | «Mensajes», «Ver mensajes anteriores» y, con la lista vacía, «No tiene conversaciones en este periodo.». Debajo, si `coordina_en_periodo_vigente` tiene algún curso, incluso si la cuenta también dicta, «Aquí aparece cada docente que dicta una sección de sus cursos y tiene su cuenta activa. Las secciones que dicta usted no abren una conversación.». En los demás casos, «Cuando su curso tenga coordinación, podrá escribirle desde aquí.» |
| R28-016 | Contraparte | «Coordinación del curso {codigo}». Sin nombre, «Docente de la sección {numero}», «Docente {k} de la sección {numero}» si hay dos sin nombre en ella, y «Docente que ya no dicta el curso» si dejó el curso. Con nombre se usa el nombre, también para quien dejó el curso |
| R28-017 | Aviso fijo del campo | «No escriba nombres, códigos ni notas de estudiantes.» |
| R28-018 | Cabecera de la conversación | «La lee la coordinación del curso, también si cambia la persona.» |
| R28-019 | 422 de la ruta 41 | «El mensaje no puede llevar códigos ni correos. Escríbalo sin datos de estudiantes.», «Escriba un mensaje de 1 a 1000 caracteres.» y «El texto trae caracteres que no se pueden guardar.» |
| R28-020 | 409 de la ruta 41 | «El docente ya no dicta este curso en el periodo.», «El curso no tiene coordinación en este periodo.», «La conversación es de un periodo anterior y solo se puede leer.» y «Ese envío ya se usó con otro mensaje. Escriba el mensaje otra vez.» |
| R28-021 | 429 de la ruta 41 | «Envió muchos mensajes seguidos. Espere un minuto.» |
| R28-022 | Conversación al día | «Última revisión: {hora}. Pulse «Actualizar» para ver si hay mensajes nuevos.» y «Actualizar» (decisión 028 sin reloj, 2026-12-24) |
| R28-023 | Panel y P13, si la ruta 39 falla o todavía no responde | «Tiene {n} conversaciones con mensajes sin leer.», «Tiene 1 conversación con mensajes sin leer.» y «Abrir Mensajes» |
| R28-028 | Panel y P13, una línea por conversación | «{contraparte}, {n} mensajes sin leer» y «{contraparte}, 1 mensaje sin leer». A la coordinación se le suma «curso {codigo}» después de la contraparte |
| R28-029 | P13, tarjeta | «Mensajes nuevos» |
| R28-030 | P3, P4 y P7 | «Escribir a la coordinación del curso», «Escribir a {nombre}», «Escribir al docente de la sección {numero}», «Escribir al docente {k} de la sección {numero}» y «Cerrar la conversación» |
| R28-036 | Botón del campo | «Enviar mensaje», con «Enviando» mientras responde la ruta 41 |
| R28-037 | Label del campo | «Escriba su mensaje» |
| R28-038 | Contador del campo | «{n} de 1000» |
| R28-039 | Conversación vacía | «Todavía no hay mensajes.». No lleva otro texto |
| R28-040 | Divisor de lo nuevo | «Mensajes nuevos» |
| R28-041 | Marca de la lista | «Mensaje nuevo» |
| R28-042 | Lado propio del mensaje | «Usted» |
| R28-043 | Falla de la conversación | «No pudimos cargar los mensajes.» y, solo al abrir o al pedir anteriores, «Volver a cargar los mensajes» |
| R28-044 | Falla de la lista de P15 | «No pudimos cargar sus conversaciones.» y «Volver a cargar las conversaciones» |

El nombre accesible de la línea del panel y de P13 es el mismo texto de R28-028, y el de cada botón «Escribir» lleva su contraparte y su sección. El 403 de las rutas 40 a 42 se escribe sin reescribirlo, «La conversación no está a su cargo.». Ningún texto de pantalla trae un correo, un código ni el identificador de una cuenta.

## 8. Teclado, foco, lector de pantalla y contraste

- Orden del tabulador. Cabecera (campana, «Salir» y menú), línea de lo vencido, contenido. Dentro de la conversación, el orden es el visual de la sección 3, y las regiones de estado quedan fuera de él. Un `button` de la lista abre la conversación con Enter y con espacio.
- Foco visible. Anillo de 2 px `foco` con 2 px de separación en todo control, como en todo el sistema. Al abrir una conversación la página se mueve lo justo para dejarla a la vista. En P15, en una fila de P7 o desde la línea del panel el foco va al título h2 de la conversación (`tabindex="-1"`) y no al campo, porque en el teléfono el teclado taparía el mensaje que la persona vino a leer. «Abrir Mensajes» y las líneas del panel cambian de pantalla con el foco en el h1, y P15 abre la conversación con el foco en su h2. «Cerrar la conversación» devuelve el foco a su botón «Escribir». Tras enviar, el foco se queda en el campo, ya vacío, y los botones de abrir conservan el foco al redibujar (`data-foco`).
- Lector de pantalla. La lista de mensajes es `role="log"` con `aria-live="polite"` y es la única región viva del chat, así que anuncia un mensaje nuevo sin repetir los anteriores. El aviso fijo es `role="note"`, la hora de la última revisión sin región viva y los errores de carga y de envío `role="alert"`. El contador de la campana y el «{n} de 1000» no son regiones vivas. Cada botón «Escribir» y cada fila de la lista llevan su contraparte en el nombre accesible, y la lista de la coordinación no lee correos ni identificadores.
- Escritura. El texto de un mensaje rechazado o fallido sigue en el campo. El campo no tiene autocompletado de nombres (`autoComplete="off"`), porque el aviso pide no escribir datos de estudiantes.
- Objetivos táctiles. Todo control mide 44 px de alto como mínimo, y el contador de la campana 28 px de ancho fijo.
- Contraste medido en la maqueta con los tokens, sobre WCAG 2.2. Los pares de `pages/avisos.md` valen aquí, y la marca «Mensaje nuevo» usa `tinta` sobre `superficie` con borde `borde-campo`, igual que «Recordatorio de la coordinación». La prueba de contraste del Front recorre los pares nuevos cuando se construyen.
- Movimiento. El Esqueleto pulsa 1,4 s y se detiene con `prefers-reduced-motion`. La llegada de un mensaje no se anima, y la lista no se desplaza sola si la persona leía mensajes anteriores. Si estaba al final, sigue al final.
- Forzar colores. Con `forced-colors: active` cada mensaje se distingue por su borde y por el nombre de su lado.

A 375 px no hay desplazamiento horizontal, la lista y la conversación se apilan, un mensaje largo parte la línea donde haga falta y el campo con «Enviar mensaje» queda a la vista al abrir la conversación. A 1100 px la lista no pasa de 18 rem, la conversación de 26 rem y P15 queda en la columna de las demás pantallas.

## 9. Diferencias entre la maqueta y la spec

Manda la spec. Lo que la maqueta propone y la spec no recoge no se construye hasta que la spec lo diga.

| Punto | Maqueta | Spec y lo que se hace |
| --- | --- | --- |
| Línea del panel y de P13 por conversación | Encabezado con la contraparte, «Tiene 1 conversación con mensajes sin leer.» y «Abrir Mensajes» | R28-028 y FR-387. La línea dice «{contraparte}, {n} mensajes sin leer» y es un enlace a P15. R28-023 queda para cuando la ruta 39 falla o responde (sección 5) |
| Botón de la tarjeta «Mensajes nuevos» | «Leer los mensajes de la coordinación del curso 450010», un botón que abre la conversación dentro de la tarjeta | FR-387 y FR-284. Cada línea es un enlace a P15 con esa conversación abierta y no un botón, y la tarjeta no abre la conversación |
| Conversación dentro de la tarjeta de P13 | Se abre en la tarjeta y el Primary button de «Ahora» pasa a Secondary button | No entra. P13 conserva su único Primary button, y la regla de la maqueta queda sin efecto |
| Conversación dentro del panel | El panel abría la conversación | No entra. El panel solo lleva a P15 (R28-023 y R28-028) |
| Mensajes que se ven | Compacta, con los 2 últimos y «Ver mensajes anteriores» | La spec trae hasta 50 mensajes por consulta y no pide un modo compacto. Se dibujan los que trae la ruta 40, con «Ver mensajes anteriores» para el resto |
| Conversación en la pantalla de la sección | Siempre a la vista, en dos columnas | FR-386. Se abre con «Escribir» y antes de pulsarlo no sale ninguna petición a la ruta 40 |
| Pausa y reloj de la consulta | Una primera maqueta pausaba a los 10 minutos y consultaba cada 20 segundos | Ya no hay pausa ni reloj (decisión 028 sin reloj, 2026-12-24). Se consulta al abrir, al volver a la pestaña, al enviar y con «Actualizar» |
| Conversación sin coordinación activa y docente que ya no dicta el curso | Error de envío, sin pantalla propia | El 409 de R28-020 se dice como estado de solo lectura sin campo (sección 6). El texto es el mismo |
| Textos de la conversación que la tabla de `plan.md` no traía | «Enviar mensaje», «Escriba su mensaje», «{n} de 1000», «Todavía no hay mensajes.», «Mensajes nuevos» como divisor y «No pudimos cargar los mensajes.» con «Volver a cargar los mensajes» | Aprobados con ID R28-036 a R28-044 el 2026-12-24 (sección 7) |

## 10. Decisiones del Gerente ABET del 2026-12-24

Cierran lo que la spec dejaba abierto en la primera versión de esta página. Backend ABET las pasa a `plan.md` y a la spec (T981).

| Punto | Decisión |
| --- | --- |
| Textos de la conversación y de la lista | Aprobados con ID R28-036 a R28-044 (sección 7). La conversación vacía no lleva otro texto |
| 422 de `profesor`, `desde` o `antes` | El genérico «La petición no tiene la forma esperada.» para los que no son enteros positivos y para `desde` y `antes` a la vez |
| Orden de los 409 de la ruta 41 | Clave ya usada, periodo que no es el vigente, docente que ya no dicta el curso y curso sin coordinación |
| `periodo` | Opcional solo en la ruta 39, donde vale el vigente. En las rutas 40 a 42 es obligatorio y su ausencia da el 422 del periodo |
| Entrada «Mensajes» y botones «Escribir» (FR-383) | No salen si la ruta 34 responde 200 sin `conversaciones_sin_leer` o 404, porque ese Back no tiene chat. Ante otra falla de la ruta 34 la entrada se queda |

## 11. Lo que no se hace

- Mostrar a la coordinación o al docente si la otra parte leyó su mensaje, o cuándo.
- Mostrar al docente el nombre, el correo o el identificador de la coordinación, aunque una respuesta por error lo traiga. El Front escribe siempre «Coordinación del curso {codigo}».
- Mostrar un correo, un código de estudiante o el identificador de una cuenta en la lista, en un nombre accesible o en la dirección. El identificador `profesor` solo viaja en la consulta de las rutas 40 a 42.
- Dibujar el texto de un mensaje como HTML, con negrita o con un enlace activo, o guardarlo en `localStorage`, en `sessionStorage` o en la memoria del Front fuera de la pantalla.
- Mostrar el texto de un mensaje en el panel, en la tarjeta «Mensajes nuevos», en la campana o en un título de página.
- Un Modal, un Toast o una sombra para la conversación, el panel o el error de envío. Todo va en línea.
- Repetir el valor rechazado en el error de la ruta 41, o vaciar el campo ante un 422, un 429 o un 500.
- Una consulta por reloj con la pestaña oculta, con la conversación cerrada o tras un 401, ni dos consultas a la vez, ni una conversación abierta más de una a la vez.
- Dos Primary buttons en la conversación o en la pantalla que la abre en P7, ni un segundo «Enviar mensaje».
- El aviso fijo como placeholder, como `title` o como texto que desaparece al escribir.
- Un contador de la campana que sume mensajes y no conversaciones, o que repita el conteo de «Mi siguiente paso».
- Una fecha en la tarjeta «Mensajes nuevos» de P13, fuera de las dos que ya admite la spec en los pasos 1 a 3.
- Una tabla con un borde en cada celda para la lista de conversaciones. La fila separa con fondo y contraste.

## 12. Lo que no se comprobó

- La lectura con un lector de pantalla real y el uso con docentes. Las medidas de la maqueta son de un guion y no de personas, y el anuncio de `role="log"` con una conversación larga no se probó.
- La pantalla construida contra el Back real. Con una API simulada y datos inventados se mide en Chromium a 375x812, 1100x800, 1280x800 y 1280x600. El humo con Playwright de T988 la comprueba con las rutas 39 a 42, con dos sesiones, coordinación y docente.
- La columna fija con la pausa, la falla de la ruta 40 y un error de envío a la vez, que juntos piden más alto que el medido. Con la falla y el error, a 1280x800, la lista queda en 94 px y «Enviar mensaje» a la vista.
- El costo de la consulta periódica contra el presupuesto de `plan.md`, que mide T989. Si no cabe, la conversación sale sin la consulta por reloj (J-222).

## 13. Hilo con la carrera (spec 028, entrega 4)

Se aplican primero los tokens, los controles y las reglas de foco de `MASTER.md`. P15 usa las piezas de las secciones 2 y 3. A 375 px la conversación queda debajo de la lista. A 1100 px queda a su lado.

| Pieza | Aplicación |
| --- | --- |
| Fila de conversación | Va después de las conversaciones con docentes, incluso sin mensajes. La contraparte dice «Coordinación de la carrera {nombre}» o «Coordinación del curso {codigo}» (R28-045). La segunda línea dice «Curso {codigo}» o «Carrera {nombre}», respectivamente (R28-047). Conserva hora y marca de mensaje nuevo cuando corresponda |
| Cabecera de la conversación | El h2 nombra a la contraparte y recibe el foco al abrir. Antes del campo, también sin mensajes, dice «Leen y escriben aquí todas las cuentas que coordinan el curso {codigo} o la carrera {nombre}, también si cambian las personas.» (R28-046). Junto al campo sigue «No escriba nombres, códigos ni notas de estudiantes.» |
| Mensaje en la lista | Dice «Coordinación del curso {codigo}» o «Coordinación de la carrera {nombre}» por lado, incluso si el mensaje pertenece al lado de la cuenta (R28-049) |
| Lista vacía | Debajo de «No tiene conversaciones en este periodo.», a quien coordina un curso le dice «Aquí aparecen los docentes con cuenta activa que dictan una sección de sus cursos y la coordinación de la carrera, si es otra cuenta. Las secciones que dicta usted no abren una conversación.» (R28-052, ajuste del Gerente ABET). A quien coordina una carrera y ningún curso le dice «Aquí aparece la coordinación de cada curso del plan de su carrera, cuando es una cuenta activa distinta de la suya.» (R28-051). El docente y el Back sin `con_la_carrera` conservan las ayudas de ABET-22 |
| Panel y tarjeta «Mensajes nuevos» | Un enlace por hilo con mensajes sin leer. Dice «Coordinación de la carrera {nombre}, curso {codigo}, {n} mensajes sin leer» o «Coordinación del curso {codigo}, carrera {nombre}, {n} mensajes sin leer», con «1 mensaje sin leer» en singular (R28-048). Abre ese hilo en P15 y el destino viaja en memoria. La tarjeta conserva su lugar en P13 |

«Enviar mensaje» es el único botón principal. La lista de mensajes conserva su `role="log"`, y los enlaces de avisos solo muestran la contraparte y el conteo.
