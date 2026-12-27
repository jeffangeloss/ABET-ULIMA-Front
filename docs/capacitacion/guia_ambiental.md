# Guía del profesor de un curso de Ambiental

- Cursos de Ingeniería Ambiental, periodo 2026-2.
- Página oficial, versión 0.4.5.
- Los resultados que salen son PROVISIONALES.

Esta guía explica al profesor de un curso de Ambiental cómo armar en Blackboard la columna de cada indicador de desempeño (performance indicator, PI) de su curso, cómo descargar el export del Centro de calificaciones, cómo subirlo al sistema de medición ABET (Accreditation Board for Engineering and Technology) y cómo declarar el análisis, que debe hacerse antes de descargar el formato R-17, que registra la medición de la sección. A diferencia de Química, donde la Oficina de Calidad prepara el archivo, en Ambiental el profesor arma su propia columna, así que el nombre y la escala de la columna deciden si la carga sale bien a la primera.

Los textos entre comillas latinas reproducen los rótulos y mensajes definidos en el código del Front, incluidos los títulos de las hojas que genera el sistema. Una prueba coteja cada cita con ese código. Los ejemplos de mensajes que envía el servidor aparecen en `texto de código`.

Todos los ejemplos usan datos inventados. El correo docente.ambiental@example.invalid, el código 99000001 y el nombre Profesor Inventado Uno no corresponden a ninguna persona.

## 1. Columna en Blackboard

1. El plan de medición de la sección pide una columna por cada PI del curso. El de la sección 410 del curso 450002 tiene seis: 4.1, 4.2, 4.3, 5.1, 5.2 y 5.3.
2. En el Centro de calificaciones se crea una columna por cada PI del plan. El nombre es exactamente `ABET SO` seguido del código del PI, por ejemplo `ABET SO5.1`, y después un espacio y el corchete que Blackboard agrega solo. La pantalla «Subir export» lo recuerda, en la sección 410, con «En Blackboard, una columna por Indicador de Desempeño (PI), con los nombres ABET SO4.1, ABET SO4.2, ABET SO4.3, ABET SO5.1, ABET SO5.2 y ABET SO5.3.».
3. Para que el sistema reconozca una columna de PI, su encabezado empieza con un código como `ABET SO4.3`, `PI 4.3` o `4.3`, seguido del corchete `[` con hasta tres espacios entre ambos. El encabezado no lleva guiones ni palabras entre el código y el corchete. Si aparecen, la columna queda fuera de la medición.
4. En Blackboard se recomienda una columna de tipo puntos, con 4 puntos. Cada nota es de 1 a 4, un entero por estudiante. Si el encabezado declara otro máximo y la carga se publica, el sistema muestra un aviso como el siguiente siempre que el PI no tenga rechazos de nivel.

   > PI 4.1. La columna declara 100 puntos y sus niveles están entre 1 y 4. Se cargó igual.

5. Cada estudiante lleva un nivel de 1 a 4 en cada PI, sin celdas vacías y nunca con 0. Una celda vacía puede dejar fuera la fila completa del estudiante, también de los otros PI. Un 0 o un nivel fuera de 1 a 4, como una nota de una escala de 20 o de 100, rechaza el archivo completo y la carga no se publica. El sistema acepta `3,00`, `3.00` y `4.0` porque representan niveles enteros de la escala.
6. La columna Username (Nombre de usuario si Blackboard está en español) se conserva sin cambios. Cada código debe tener exactamente 8 cifras, como 99000001. Un código inválido, por ejemplo el de una cuenta de vista previa, deja fuera solo esa fila. Si Username trae correos u otros valores inválidos en todas sus filas, se rechazan todas y la carga queda «Rechazada». El sistema solo recurre a Student ID (`ID de estudiante`) cuando falta Username. Este es un ejemplo del mensaje de rechazo por fila.

   > Fila 3, el código de estudiante no tiene 8 cifras. La fila completa queda fuera.

La sección 4 explica qué PI lleva cada curso y qué número se escribe en cada columna.

Si el plan tiene un PI sin columna, el export completo se rechaza con un mensaje como `Falta la columna del PI 5.2 que el plan de medición pide para esta sección.`. El mensaje solo nombra el primer PI que falta. Cuando el rechazo empieza con esas palabras, se revisa primero el nombre de la columna indicada y luego se comprueban de una vez todas las columnas del plan, las seis en el caso de 450002.

Duplicar una actividad sin cambiarle el nombre deja dos columnas del mismo PI. Si están todas las columnas del plan, la carga se rechaza con un mensaje como `El PI 4.1 aparece en dos columnas del archivo.`. Después de corregir las columnas, se exporta otra vez y se sube el archivo nuevo.

## 2. Pantallas

| Pantalla | Título en la pantalla |
|---|---|
| P11 | «Activar cuenta» |
| P1 | «Ingreso» |
| P2 | «Mis secciones» |
| P3 | «Subir export» |
| P4 | «Resultado de la carga» |

«Mis secciones» no ofrece la descarga del R-17: el formato se descarga solo en «Resultado de la carga», después de declarar el análisis.

## 3. Pasos en las pantallas

### 3.1 Activar la cuenta e ingresar

La primera vez, la cuenta se activa con el enlace personal que llega por correo. El enlace sirve una sola vez y vence en la fecha que indica ese correo.

1. Se abre el enlace desde el correo. La pantalla muestra «Activar cuenta» con el correo de la cuenta.
2. En «Contraseña nueva» se escribe una contraseña de 15 a 128 caracteres, distinta del correo, y en «Repita la contraseña» se escribe la misma.
3. Se pulsa «Activar cuenta». El sistema abre la sesión sin pedir otra vez el correo ni la contraseña.

Si el enlace venció o ya se usó, la pantalla dice «Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.».

Las veces siguientes, el ingreso usa el correo y la contraseña elegida al activar la cuenta.

1. Se abre la página oficial del sistema de medición ABET. La pantalla muestra «Ingreso».
2. En «Correo» se escribe el correo de la tarjeta, por ejemplo docente.ambiental@example.invalid.
3. En «Contraseña» se escribe la contraseña elegida al activar la cuenta.
4. Se pulsa «Ingresar».

Si no tiene contraseña o la olvidó, la pantalla dice «Si recibió un enlace para activar su cuenta, ábralo desde ese correo. Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.».

### 3.2 Subir el export

1. El sistema abre «Mi siguiente paso», con la tarea que toca ahora. Se pulsa «Ver todas mis secciones», que abre «Mis secciones», con una tarjeta por sección, y se pulsa «Subir export» en la tarjeta de la sección.
2. Se revisa el export con el recuadro «Antes de subir» y las reglas de la sección 1.
3. Se pulsa «Elegir archivo» y se elige el export completo del Centro de calificaciones en `.csv`, con el nombre que le da Blackboard. En `.xlsx`, la sección que declara la hoja tiene prioridad sobre la del nombre del archivo. Como Excel limita el nombre de la hoja a 31 caracteres, el corte puede dejar un número de sección incompleto y provocar un rechazo.
4. Se pulsa «Subir» y se espera a que el sistema termine.

Si el sistema no identifica la sección por el nombre del CSV, muestra una pregunta como `El archivo no indica su sección. ¿Confirma que es de la sección 410 de 450002 en 2026-2?`. Si el archivo corresponde a esa asignatura, sección y periodo, se pulsa «Sí, es de esta sección». Si corresponde a otros datos o hay dudas, se pulsa «No» y el archivo queda sin subir. Al confirmar, el sistema toma la asignatura, la sección y el periodo elegidos sin cotejarlos con el archivo. La carga publicada muestra en «Avisos» el mensaje `El archivo no indica su sección. Quien lo subió confirmó la sección elegida.`.

### 3.3 Leer el resultado

El sistema abre «Resultado de la carga». La línea «Estado de la carga: Publicada» confirma que la medición quedó registrada. Si una fila se rechaza, la tabla «Rechazos» dice la fila, el PI y el motivo. Una celda vacía deja fuera la fila completa, también de los otros PI. Si el archivo trae un 0 o un nivel fuera de 1 a 4, la carga no se publica y «Rechazos» dice la fila y el PI de cada uno.

Si la carga queda rechazada, se corrige el archivo en Blackboard y se sube un export nuevo. Si la carga se publica y hay filas que corregir, se usa «Reemplazar carga» en «Cargas». Si se sube un archivo nuevo por la vía de una carga normal, el sistema pregunta, por ejemplo, «La sección 410 ya tiene una carga publicada. ¿Desea reemplazarla?». Se pulsa «Sí, reemplazarla» para continuar o «No» para cancelar. Si el reemplazo queda rechazado, la carga anterior sigue publicada.

La sección «Cómo va su sección» muestra la barra del logro de cada PI del plan y, debajo, la tabla «Niveles y semáforo por PI», con una fila por cada PI del plan. Arriba de la tabla, cada PI dice el porcentaje de alumnos que obtuvieron el nivel esperado o más de los calificados, si quedó «En la meta» o «Debajo de la meta» y su instrumento, y lo dibuja en una barra con la marca de la meta, junto con cuántos alumnos quedaron en cada nivel. Si el PI no llegó a la meta, dice además cuántos alumnos le faltaron para llegar a ella. Cada fila de la tabla dice cuántos alumnos quedaron en cada nivel, cuántos obtuvieron el nivel esperado o más de los calificados y el estado del PI, y debajo de la tabla se lee «Verde: el logro llega a la meta de 80 %. Rojo: todavía no llega.». Si faltan alumnos porque sus filas se rechazaron por el nivel, un aviso antes de las barras lo dice y remite a «Rechazos». Un alumno sin evidencia no ha sido considerado en el porcentaje de ese PI.

### 3.4 Declarar el análisis y descargar el R-17

El análisis se declara antes de descargar el R-17. El sistema arma el R-17 con la causa probable y la acción de mejora de cada PI, así que, mientras falta la declaración, el botón de descarga aparece deshabilitado y la pantalla dice «El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.».

1. «Análisis por indicador» tiene una pestaña por PI, en el orden de la tabla, y cada pestaña dice el código del PI y su estado, que es «Pendiente», «Completo» o «Muy largo». Al elegir una pestaña se ve el panel de ese PI, con el subtítulo «Qué mide el PI 4.1» y la descripción del PI bajo su título, el hallazgo, las cifras del PI, que repiten las de su fila en la tabla, y los dos campos debajo. Las flechas del teclado también pasan de una pestaña a otra, y lo escrito en una pestaña se guarda al elegir otra. En un PI que no llegó a la meta, los campos son «Causa probable» y «Acción de mejora». En un PI que llegó a la meta, son «Causa del logro» y «Buena práctica que conviene mantener o compartir». Un PI sin notas no pide texto.
2. Debajo de cada campo hay un grupo de cuatro casillas que clasifica ese texto, con la leyenda «Categorías de la causa de 5.1» o «Categorías de la acción de 5.1», según el campo y el PI. Las categorías son Contenido, Metodología, Alumnos y Articulación curricular, y cada casilla muestra solo su nombre. Debajo de la leyenda, «Ver qué cubre cada categoría» abre la ayuda de las cuatro, que dice qué incluye cada una, y se abre y se cierra con el ratón, con el dedo o con la tecla Enter. Para declarar se marca al menos una categoría en la causa y al menos una en la acción de cada PI, y se pueden marcar varias. Mientras falte alguna, «Guardar declaración» queda deshabilitado y un texto dice qué indicador y qué campo falta, por ejemplo «Falta clasificar la acción de 5.3.». Si faltan más de tres campos, el texto nombra los tres primeros y cuenta el resto. La clasificación describe el grupo, así que el texto sigue sin llevar nombres, códigos ni correos de estudiantes.
3. Cada campo admite hasta 800 caracteres con cuatro PI con notas o menos, 748 con cinco y 561 con seis. Un PI sin notas ocupa una línea del R-17 y puede bajar el tope un escalón. El contador de cada campo cuenta contra el tope de la carga. Cada salto de línea ocupa un renglón del R-17. El sistema rechaza los correos y los números de exactamente 8 cifras seguidas. Se pulsa «Guardar declaración».
4. Se pulsa «Descargar R-17». El archivo se guarda en la carpeta de descargas del navegador, sin salir de la pantalla.

Una declaración hecha antes de que existiera la clasificación queda sin categorías. En ese caso «Análisis por indicador» muestra «Su declaración no tiene clasificación. Clasifique y declare de nuevo.» y cada PI dice «Sin clasificar». Esa declaración se conserva y se corrige marcando las categorías y pulsando «Guardar declaración» otra vez. Si el sistema responde `Clasifique la causa y la acción de cada indicador con al menos una categoría.`, falta una categoría en la causa o en la acción de algún indicador, y se marca antes de declarar de nuevo.

Si el análisis no cabe en los recuadros A y B, la pantalla dice `El análisis no cabe en el R-17.` y añade cuántos indicadores tiene la carga y cuántos caracteres admite cada campo, para acortar la causa o la acción de algún indicador. Si a un PI con notas le falta la meta o el nivel esperado, la pantalla muestra el mensaje `El conjunto de reglas no define la meta o el nivel esperado. La declaración espera a la Coordinación.`.

Si la carga publicada reemplaza a otra, la nueva recupera como borrador los textos de la declaración anterior o, si no hay declaración, los de su borrador. Solo recupera los textos de los PI que también requieren análisis en la carga nueva. Se revisa ese borrador y se pulsa «Guardar declaración» para habilitar el R-17 de la carga nueva.

Si el sistema no puede armar el R-17 de la sección con la plantilla, la pantalla dice «El R-17 de esta sección no cabe en la plantilla.» y se escribe a la coordinación de su carrera, porque la medición queda publicada pero su R-17 no se puede descargar. Mientras el sistema arma el libro, el enlace dice «Preparando R-17…» y los clics siguientes se ignoran hasta que termina.

### 3.5 Resultado provisional

Las reglas de Ambiental siguen en borrador, así que el R-17 sale PROVISIONAL. Bajo la tabla de «Cómo va su sección» se lee «Resultados provisionales. Las reglas de la carrera aún no están aprobadas.», las cifras de cada pestaña empiezan con el mismo texto y el nombre del archivo descargado termina en _PROVISIONAL. El R-17 deja de ser provisional cuando la carrera aprueba las reglas.

### 3.6 Salir

Se pulsa «Salir» al terminar, sobre todo en una computadora compartida.

## 4. De la rúbrica a las columnas

En 2026-2 cada profesor mide con una columna por PI. El instrumento es la rúbrica nativa de cada SO, en las hojas Base, Inicial, Refuerzo y Logrado, donde cada fila de la rúbrica corresponde a un PI. Cada fila pasa a ser una columna `ABET SO` con el código del PI, de 4 puntos, y el nivel que el profesor elige en la hoja del estadío de su curso se escribe como número.

| Nivel elegido en la hoja del estadío | Número en la columna |
|---|---|
| No Satisfactorio | 1 |
| En Proceso | 2 |
| Satisfactorio | 3 |
| Sobresaliente | 4 |

El mismo número no describe lo mismo en todos los estadíos. Un 3 (Satisfactorio) corresponde al Nivel 2 de la hoja Base en Inicial, al Nivel 3 en Refuerzo y al Nivel 4 en Logrado. El sistema guarda solo el número de 1 a 4.

Cada SO trae todos sus PI como filas, iguales en las cuatro hojas, y el curso mide todos los PI de cada SO que dicta. La hoja y las columnas de cada curso son las siguientes.

| Curso | Estadío | Rúbricas y hoja | Columnas |
|---|---|---|---|
| 450001 | Inicial | SO2 y SO7, hoja Inicial | `ABET SO2.1`, `ABET SO2.2`, `ABET SO7.1`, `ABET SO7.2` |
| 450002 | Refuerzo | SO4 y SO5, hoja Refuerzo | `ABET SO4.1`, `ABET SO4.2`, `ABET SO4.3`, `ABET SO5.1`, `ABET SO5.2`, `ABET SO5.3` |
| 450003 | Refuerzo | SO1, hoja Refuerzo | `ABET SO1.1`, `ABET SO1.2`, `ABET SO1.3` |
| 450004 | Refuerzo | SO6, hoja Refuerzo | `ABET SO6.1`, `ABET SO6.2` |
| 450046 | Refuerzo | SO1, hoja Refuerzo | `ABET SO1.1`, `ABET SO1.2`, `ABET SO1.3` |

La columna `ABET SO4.3` corresponde al PI 4.3 del plan de medición registrado en la base para el curso 450002 en 2026-2. El sistema consulta el plan por curso y periodo al validar las columnas del export.

El sistema reconoce `Nombre de usuario` y `ID de estudiante` como equivalentes de `Username` y `Student ID`. También lee el máximo declarado en encabezados como `[Puntos totales: 4 Puntuación]` o `[Total Pts: 4 Score]`.

### 4.1 Calificar con las rúbricas de una fila por PI

La columna de cada PI también puede salir de una rúbrica de Blackboard de una sola fila. El export trae una columna por actividad con el total de su rúbrica, y con una fila ese total es el nivel del PI, así que el profesor califica con los niveles a la vista y no escribe el número a mano.

Cada curso recibe de la coordinación un paquete con sus rúbricas. Cada rúbrica se llama "SO<PI> <estadío>", tiene una fila al 100 % y cuatro niveles, No Satisfactorio 1, En Proceso 2, Satisfactorio 3 y Sobresaliente 4. Las rúbricas de cada curso son las siguientes.

| Curso | Rúbricas |
|---|---|
| 450001 | SO2.1, SO2.2, SO7.1 y SO7.2 Inicial |
| 450002 | SO4.1, SO4.2, SO4.3, SO5.1, SO5.2 y SO5.3 Refuerzo |
| 450003 y 450046 | SO1.1, SO1.2 y SO1.3 Refuerzo |
| 450004 | SO6.1 y SO6.2 Refuerzo |

Los pasos en Ultra son los siguientes. Los rótulos de Blackboard van entre comillas inglesas, y los textos del sistema, entre comillas latinas.

1. En Contenido, "Más opciones para contenido del curso" > "Importar contenido" > "Importar contenido del curso" sube el paquete del curso que entrega la coordinación. La importación tarda menos de un minuto, no agrega contenido visible y deja las rúbricas, con el texto de sus cuatro niveles, en la lista de rúbricas del curso (probado en el Blackboard Ultra de staging el 2026-12-07 con los cuatro paquetes).
2. En Contenido se crea una actividad por PI con el nombre `ABET SO<PI>`, por ejemplo `ABET SO6.1`, oculta para los estudiantes. El nombre termina en el número del PI para que Blackboard agregue el corchete a continuación, como indica la sección 1. El estadío va solo en el nombre de la rúbrica. En Ajustes se elige Método de entrega "Entregas fuera de plataforma", Calificar de acuerdo con "Puntos", Puntuación máxima 4, y "Añadir rúbrica" con la rúbrica del mismo PI. Se guarda. Un elemento manual del libro de calificaciones no admite rúbrica.
3. Para la segunda actividad sirve "Duplicar" la primera, cambiar el nombre y cambiar la rúbrica. La copia conserva la entrega fuera de plataforma y la puntuación máxima.
4. En la pestaña Calificaciones de la actividad, el nombre de cada estudiante abre "Crear intento", y "Guardar" crea el intento fuera de plataforma y abre la rúbrica. Se marca el nivel y la nota queda en la columna. No hace falta publicarla para que salga en el export.
5. En Libro de calificaciones > Ajustes se elige "Descargar calificaciones", "Libro de calificaciones completo", "Seleccionar todos los elementos", "Valores separados por comas (.csv)" y "Mi dispositivo".
6. Ese CSV se sube al sistema en la sección del curso, como en la sección 3.2.

Un estudiante sin intento sale vacío y no cuenta. Un intento creado y sin calificar sale como texto y el sistema rechaza esa fila, así que conviene calificar cada intento creado o no crearlo.

## 5. Trabajos de los alumnos (P14)

Cuando esta función esté disponible, se abre «Trabajos de los alumnos» desde la tarjeta de la sección en «Mis secciones». El botón aparece en las secciones a cargo del profesor con un export publicado. La pantalla incluye a los estudiantes que la carga publicada acepta con nivel en al menos un PI.

1. Se revisa «Qué pide su curso» para identificar las piezas, sus extensiones y cuáles son obligatorias. La plantilla indica si cada pieza es individual, grupal o libre.
2. En «Archivos» se pulsa «Elegir archivos» o se arrastran los trabajos descargados de Blackboard. Se pueden seleccionar archivos sueltos o el `.zip` de Blackboard. El navegador abre el `.zip` y muestra sus archivos por separado.
3. En cada archivo se elige la «Pieza» y se marcan los códigos en «Evaluados de este archivo». Se marca un código para un trabajo individual y todos los códigos de los integrantes evaluados para uno grupal. Si un grupo tiene varias piezas, se marca el mismo conjunto de códigos en cada una.
4. En «Cómo va» se revisa la cuenta, los códigos que siguen sin trabajo y las piezas obligatorias pendientes. El estado es «Completo» cuando cada evaluado tiene al menos un archivo y todas las piezas obligatorias cubren a todos los evaluados. Con el estado «Incompleto» la descarga sigue disponible. Los avisos de asignación indican qué revisar, por ejemplo, si se marcan varios códigos en un archivo individual.
5. Se pulsa «Descargar los trabajos ordenados» para guardar el `.zip` en la computadora. Se pulsa «Guardar el avance» para que la coordinación vea las cuentas de la sección. Los archivos y las asignaciones se procesan en el navegador. El guardado envía las cuentas asociadas a la carga y a la plantilla, sin archivos ni códigos de estudiante.

### 5.1 Qué contiene el paquete

En la carpeta de la sección, el sistema nombra cada archivo asignado con la sección, el código del estudiante o el número de grupo y la pieza. Por ejemplo, `410/410_G1_Trabajo.pdf` corresponde a un grupo y `410/410_99000001_Trabajo.pdf` a un trabajo individual. En la raíz va `indice.csv`, con una fila por evaluado. La fila reúne las rutas de sus archivos y rúbricas de medición, su grupo cuando corresponde, su estado y sus niveles por PI del export publicado. Si el evaluado carece de archivos asignados, su estado es `SIN_TRABAJO`. Si le falta un nivel, esa celda queda vacía.

El navegador genera dos clases de libros `.xlsx` al descargar el paquete.

- La «Rúbrica de medición» de cada trabajo identifica la asignatura, el semestre y la sección. Para cada PI muestra su código, el del resultado de aprendizaje asociado (Student Outcome, SO), la descripción del PI, el estadío, el instrumento y su descripción. La tabla de evaluados incluye solo los códigos asignados al trabajo y, por cada PI, el nivel del export publicado y su descriptor en el estadío correspondiente. Si falta el nivel, su celda queda vacía. El descriptor queda vacío si falta el nivel, el estadío o el texto que corresponde.
- La «Rúbrica general» aparece una vez por paquete. Para cada PI muestra los niveles 1 a 4 y sus descriptores en el estadío del PI. Si falta el estadío, muestra los niveles de la hoja Base. Si el PI carece de descriptores, la hoja dice «Sin rúbrica en el sistema».

### 5.2 Retomar una asignación

La asignación se pierde al salir de P14. Para retomarla, se eligen de nuevo los mismos archivos y se pulsa «Recuperar con el índice» para abrir el `indice.csv` del paquete. Un archivo que cambia queda sin asignar. Un índice de otra sección se rechaza y el de un export anterior requiere asignar los archivos de nuevo.

Si el export o la plantilla cambia mientras se prepara el paquete, el sistema puede pedir «Volver a abrir la pantalla» al guardar el avance. Se pulsa el botón, se revisan las asignaciones con la lista y las piezas vigentes y se descarga un paquete nuevo antes de guardar el avance.

## 6. Coordinación del curso

Cuando esta función esté disponible, la cuenta de coordinación abre «Avance del registro del curso» (P7), confirma el periodo y busca la sección bajo su curso. La línea de trabajos muestra el avance que el profesor guarda en P14. Para una sección sin export publicado, la línea no aparece.

| Línea de ejemplo | Qué indica |
|---|---|
| «Trabajos de los alumnos sin revisar.» | Hay una carga publicada y el profesor todavía no guarda el avance. |
| «Trabajos de los alumnos, 10 de 11 evaluados.» | La revisión guardada está incompleta. En este ejemplo, un evaluado sigue sin archivo. También puede quedar incompleta si falta cubrir una pieza obligatoria. |
| «Trabajos de los alumnos, 11 de 11 evaluados, completo.» | Todos los evaluados tienen archivo y cada pieza obligatoria está cubierta. |
| «Trabajos de los alumnos por revisar de nuevo, el export o la plantilla cambió.» | La revisión guardada corresponde a un export o a una plantilla anterior. El profesor revisa los trabajos y guarda el avance otra vez. |

P7 muestra las cuentas por sección. Si la coordinación también dicta una sección con export publicado, puede abrir «Trabajos de los alumnos» desde su tarjeta en «Secciones del curso» y seguir los mismos pasos que el profesor.

## 7. Ingresar con un código por correo

Además de la contraseña, el profesor puede ingresar con un código de seis dígitos que llega a su correo institucional.

1. En «Ingreso», se pulsa «Usar código por correo».
2. En «Correo institucional» se escribe el correo de la cuenta y se pulsa «Pedir código».
3. La pantalla responde igual para cualquier correo y dice «Si el correo está autorizado, recibirá un código en unos minutos.».
4. Cuando llega el correo, se escribe el código en «Código de acceso» y se pulsa «Ingresar».

Si el código no llega, «Pedir otro código» envía uno nuevo. «Usar contraseña» devuelve al ingreso de la sección 3.1.

## 8. Avisos, fecha límite y recordatorios

La campana «Avisos» está en la cabecera de toda pantalla con sesión. Su número suma los recordatorios que el profesor todavía no leyó y las conversaciones con mensajes sin leer, y sin número no hay ninguno de los dos. El panel que abre repite los pasos pendientes de «Mi siguiente paso», cada uno con su botón, y muestra además las conversaciones con mensajes sin leer, cada una con un enlace que la abre en «Mensajes».

Debajo de cada documento pendiente, el panel y «Mi siguiente paso» muestran dos líneas cuando existen. La primera es la fecha límite del registro, que fija la coordinación de la carrera y vale por igual para todos los cursos de la carrera en el periodo. La segunda es el recordatorio que la coordinación del curso envía a esa sección. Vencida la fecha, el registro sigue abierto. Con un recordatorio a la vista, la pantalla dice «La coordinación del curso ve si abrió este recordatorio.». Cuando no hay pasos pendientes ni conversaciones con mensajes sin leer, el panel dice «No tiene avisos.».

## 9. Mensajes con la coordinación del curso

La pantalla «Mensajes» reúne las conversaciones del profesor con la coordinación de cada curso que dicta en el periodo vigente. La misma conversación se abre con «Escribir a la coordinación del curso» desde «Subir export» y desde «Resultado de la carga».

1. Se elige la conversación y se escribe en «Escriba su mensaje», con un máximo de 1000 caracteres.
2. Se pulsa «Enviar mensaje». «Ver mensajes anteriores» muestra los más antiguos.
3. La conversación no cambia sola. Se pone al día al abrirla, al volver a la pestaña y al enviar, y con «Actualizar» en cualquier momento.

El campo recuerda «No escriba nombres, códigos ni notas de estudiantes.». La coordinación del curso lee los mensajes aunque cambie la persona que la ejerce, y el navegador no los guarda.
