# Guía del profesor de un curso de Ambiental

- Cursos de Ingeniería Ambiental, periodo 2026-2.
- Página oficial, versión 0.4.0.
- Los resultados que salen son PROVISIONALES.

Esta guía explica al profesor de un curso de Ambiental cómo armar en Blackboard la columna de cada indicador de desempeño (performance indicator, PI) de su curso, cómo descargar el export del Centro de calificaciones, cómo subirlo al sistema de medición ABET (Accreditation Board for Engineering and Technology) y cómo declarar el análisis, que debe hacerse antes de descargar el formato R-17, que registra la medición de la sección. A diferencia de Química, donde la Oficina de Calidad prepara el archivo, en Ambiental el profesor arma su propia columna, así que el nombre y la escala de la columna deciden si la carga sale bien a la primera.

Los textos entre comillas latinas son los que se ven en la pantalla, con las mismas palabras. Una prueba del sistema compara cada uno con el código, así que un botón que cambia de nombre obliga a corregir esta guía.

Todos los ejemplos usan datos inventados. El correo docente.ambiental@example.invalid, el código 99000001 y el nombre Profesor Inventado Uno no corresponden a ninguna persona.

## 1. Columna en Blackboard

1. El plan de medición de la sección pide una columna por cada PI del curso. El de la sección 410 del curso 450002 tiene seis: 4.1, 4.2, 4.3, 5.1, 5.2 y 5.3.
2. En el Centro de calificaciones se crea una columna por cada PI del plan. El nombre es exactamente `ABET SO` seguido del código del PI, por ejemplo `ABET SO5.1`, y después un espacio y el corchete que Blackboard agrega solo. La pantalla «Subir export» lo recuerda, en la sección 410, con «En Blackboard, una columna por PI, con el nombre ABET SO4.1, ABET SO4.2, ABET SO4.3, ABET SO5.1, ABET SO5.2 y ABET SO5.3.».
3. El nombre no lleva guiones ni palabras entre el código y el corchete, porque el lector reconoce la columna por el código al comienzo del nombre. Un nombre como `PI 2.1 Proyecto` o `ABET-SO5.1` no es reconocido, y su columna queda fuera de la medición.
4. La columna es de tipo puntos, con 4 puntos, y se califica con notas de 1 a 4, un entero por estudiante.
5. Si un estudiante no tiene nota, su celda va vacía y nunca con 0. Un 0 o una nota fuera de 1 a 4 deja fuera la fila completa del estudiante, también de los otros PI. Una nota mayor que 4, como las de una escala de 20 o de 100, se rechaza en su fila.
6. La columna Username (Nombre de usuario si Blackboard está en español) se conserva sin cambios, con el código del estudiante, por ejemplo 99000001.

La sección 4 explica qué PI lleva cada curso y qué número se escribe en cada columna.

Si el plan tiene un PI sin columna, el export completo se rechaza con el mensaje «Falta la columna del PI 5.2 que el plan de medición pide para esta sección.» y la pantalla «Resultado de la carga» agrega «Qué corregir.» con la indicación «Revise en Blackboard que cada PI del plan de esta sección tenga su columna». Cuando el rechazo empieza con esas palabras, se revisa primero el nombre de la columna, con las reglas de arriba: el código del PI, el espacio y el corchete, sin guion. Después de corregir la columna, se exporta otra vez y se sube el archivo nuevo.

## 2. Pantallas

| Pantalla | Título en la pantalla |
|---|---|
| P1 | «Ingreso» |
| P2 | «Mis secciones» |
| P3 | «Subir export» |
| P4 | «Resultado de la carga» |

«Mis secciones» no ofrece la descarga del R-17: el formato se descarga solo en «Resultado de la carga», después de declarar el análisis.

## 3. Pasos en las pantallas

### 3.1 Ingresar

1. Se abre la página oficial del sistema de medición ABET. La pantalla muestra «Ingreso».
2. En «Correo» se escribe el correo de la tarjeta, por ejemplo docente.ambiental@example.invalid.
3. En «Contraseña» se escribe la contraseña que llega por un canal aparte.
4. Se pulsa «Ingresar».

Si no tiene contraseña o la olvidó, la pantalla dice «Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera.».

### 3.2 Subir el export

1. El sistema abre «Mis secciones», con una tarjeta por sección. Se pulsa «Subir export» en la tarjeta de la sección.
2. El recuadro «Antes de subir» resume las reglas de la sección 1: el nombre de cada columna, el tipo puntos con 4 puntos, la nota entera de 1 a 4 y la celda vacía, no 0, del estudiante sin nota. Se revisa el export contra ese recuadro antes de subirlo.
3. Se pulsa «Elegir archivo» y se elige el export completo del Centro de calificaciones, sin cambiarle el nombre.
4. Se pulsa «Subir» y se espera a que el sistema termine.

### 3.3 Leer el resultado

El sistema abre «Resultado de la carga». La línea «Estado de la carga: Publicada» confirma que la medición quedó registrada. Si una fila se rechaza, la tabla «Rechazos» dice la fila, el PI y el motivo. Un 0 o una nota fuera de la escala de 1 a 4 deja fuera la fila completa, también de los otros PI.

La sección «Cómo va su sección» trae una tarjeta por cada PI del plan. Cada tarjeta dice si el PI «Llegó a la meta de 80 %» o «No llegó a la meta de 80 %», cuántos estudiantes alcanzaron el nivel esperado y cuántos faltaron o sobraron para la meta, y dibuja un cuadrito por estudiante calificado. La leyenda de los cuadritos dice «Lleno, llegó al nivel esperado», «Con borde doble, le faltó para la meta», «Vacío, no llegó» y «Borde grueso, ahí se cumple la meta». Un PI sin notas no muestra cuadritos, y un estudiante sin evidencia no entra en el porcentaje de ese PI.

### 3.4 Declarar el análisis y descargar el R-17

El análisis se declara antes de descargar el R-17. El sistema arma el R-17 con la causa probable y la acción de mejora de cada PI, así que, mientras falta la declaración, el botón de descarga aparece deshabilitado y la pantalla dice «El R-17 se habilita cuando registre y declare la causa y la acción de cada indicador.».

1. En «Análisis por indicador» se escribe un texto en los dos campos de cada PI. En un PI que no llegó a la meta, los campos son «Causa probable» y «Acción de mejora». En un PI que llegó a la meta, son «Causa del logro» y «Buena práctica que conviene mantener o compartir». Un PI sin notas no pide texto.
2. Se pulsa «Guardar declaración».
3. Se pulsa «Descargar R-17». El archivo se guarda en la carpeta de descargas del navegador, sin salir de la pantalla.

Si el sistema no puede armar el R-17 de la sección con la plantilla, la pantalla dice «El R-17 de esta sección no cabe en la plantilla.» y se escribe a la coordinación de su carrera, porque la medición queda publicada pero su R-17 no se puede descargar. Mientras el sistema arma el libro, el enlace dice «Preparando R-17…» y los clics siguientes se ignoran hasta que termina.

### 3.5 Resultado provisional

Las reglas de Ambiental siguen en borrador, así que el R-17 sale PROVISIONAL. La sección «Cómo va su sección» muestra la franja «Resultados provisionales.» con el aviso «No usar como evidencia oficial.», y el nombre del archivo descargado termina en _PROVISIONAL. El R-17 queda como evidencia oficial cuando la carrera aprueba las reglas.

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

La columna `ABET SO4.3` entra al plan del curso 450002 con esta versión.

Si Blackboard está en español, el export trae `Nombre de usuario` en lugar de `Username` y `[Puntos totales: 4 Puntuación]` en lugar de `[Total Pts: 4 Score]`. El sistema reconoce los dos idiomas desde que entra a Production la corrección de la spec 016.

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
2. En Contenido se crea una actividad por PI con el nombre `ABET SO<PI>`, por ejemplo `ABET SO6.1`, oculta para los estudiantes. El nombre termina en el número del PI, porque el sistema reconoce la columna por ese final, y una palabra agregada después, como en "ABET SO6.1 Refuerzo", hace que la columna no se reconozca. El estadío va solo en el nombre de la rúbrica. En Ajustes se elige Método de entrega "Entregas fuera de plataforma", Calificar de acuerdo con "Puntos", Puntuación máxima 4, y "Añadir rúbrica" con la rúbrica del mismo PI. Se guarda. Un elemento manual del libro de calificaciones no admite rúbrica.
3. Para la segunda actividad sirve "Duplicar" la primera, cambiar el nombre y cambiar la rúbrica. La copia conserva la entrega fuera de plataforma y la puntuación máxima.
4. En la pestaña Calificaciones de la actividad, el nombre de cada estudiante abre "Crear intento", y "Guardar" crea el intento fuera de plataforma y abre la rúbrica. Se marca el nivel y la nota queda en la columna. No hace falta publicarla para que salga en el export.
5. En Libro de calificaciones > Ajustes se elige "Descargar calificaciones", "Libro de calificaciones completo", "Seleccionar todos los elementos", "Valores separados por comas (.csv)" y "Mi dispositivo".
6. Ese CSV se sube al sistema en la sección del curso, como en la sección 3.2.

Un estudiante sin intento sale vacío y no cuenta. Un intento creado y sin calificar sale como texto y el sistema rechaza esa fila, así que conviene calificar cada intento creado o no crearlo.
