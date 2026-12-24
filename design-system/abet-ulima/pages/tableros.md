# P8, P9 y P10, el tablero de Stefanny dentro del sistema

> **Cambio del 2026-12-17 (spec 026, el tablero por rol).** Jefferson decide que el profesor vea solo sus secciones, que un curso con un solo profesor se vea como curso y que solo la coordinación de la carrera vea cursos, SO y competencias, y pide que ningún gráfico diga lo mismo que otro. Las tres pantallas dejan de replicar el `.pbix` y arman las piezas de la vista de cada cuenta. La sección «Cambio del 2026-12-17, el tablero por rol (spec 026)» manda sobre las secciones 3 a 5 (ADR-015).

> **Cambio del 2026-12-10 (enmienda de la spec 011, P8).** Jefferson pide «Especificar a los coordinadores tanto de los G4 y de los outcomes». El lienzo de P8 no cambia: la caja «Competencia» sigue en 193 por 101 y no cabe más. Debajo del lienzo, fuera de él, se agrega la leyenda de la sección «Cambio del 2026-12-10, la leyenda de competencias y SO». No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-11 (enmienda de la spec 011, P9 y P10, la caja del PI).** Jefferson, con una captura de P9: «PI está muy comprimido». Es lo mismo que se corrigió en P8 el día anterior. La caja del PI de P9 (76 de alto) y la de P10 (86) pasan a 180. En P9, PROFESOR cede ese alto y sigue terminando en 798. En P10, Nivel Asignatura y Competencia bajan 94 con su alto de siempre. Detalle en «Cambio del 2026-12-11, la caja del PI de P9 y P10».

> **Cambio del 2026-12-10, a las 16:34 (enmienda de la spec 011, P8, las cajas del PI y de PROFESOR).** Jefferson: «PI se ve comprimido y profesor muy grande». Con 6 PI, la caja «PI» de 77 de alto cortaba la segunda fila de mosaicos, y la de «PROFESOR», de 387, daba un solo mosaico enorme. La caja del PI crece a 180 y la de PROFESOR empieza en 449 y mide 284. Las dos terminan donde terminaba PROFESOR (733), así que ninguna otra caja se mueve. Detalle en «Cambio del 2026-12-10, las cajas del PI y de PROFESOR».

> **Origen (2026-12-09).** Jefferson pide «necesito que aparezca IDENTICO PARA AYUDAR AL PROFESOR». Esta página reemplaza a `p9-evolucion.md` y a `p10-competencias.md` y manda sobre `MASTER.md` dentro del lienzo de las tres pantallas. Fuera del lienzo, el título, la franja provisional y el botón del R-18 siguen el `MASTER.md`. Las medidas salen de las definiciones del propio `.pbix` (formato PBIR) y de las capturas al 100 % del 2026-12-09, fuera de todo repositorio, y la enmienda de la spec 011 del Back (US-180 en adelante) las justifica.

## 1. Las tres pantallas y sus páginas

| Pantalla | Página del tablero | Menú | Dirección |
| --- | --- | --- | --- |
| P8 | «Resumen Curso» | «Resumen del curso» | `#/resumen`, y `#/resumen?asignatura=5643` desde P7, que nace con ese curso elegido |
| P9 | «Histórico por Profesor» | «Histórico por profesor» | `#/historico`, que reemplaza a `#/evolucion`, y `#/historico?asignatura=5643` desde P7 |
| P10 | «Resumen Competencias - Nivel» | «Competencias por nivel» | `#/competencias` |

Las tres leen una sola vez la ruta 28 (`GET /api/tablero`) y filtran y suman en el navegador con `src/servicios/tablero.ts`. Ningún segmentador pide otra cosa a la API.

## 2. Tokens del lienzo (tema Frontier de Power BI)

Los tokens viven en `@theme` de `src/index.css` con el prefijo `tablero-` y se usan solo dentro del lienzo. Cada par que se lee entra a `paresDeTexto` o a `paresDeComponente` de `src/componentes/estilos.ts`.

| Función | Token | Valor | Uso |
| --- | --- | --- | --- |
| Fondo del lienzo y de cada visual | `tablero-fondo` | #F9F7F2 | Detrás de todo el lienzo |
| Marco fuera del lienzo | `tablero-marco` | #EDECE8 | La franja de 8 px que rodea el lienzo |
| Texto | `tablero-tinta` | #252423 | Títulos, rótulos, cifras y la línea bajo la cabecera de la tabla |
| Texto secundario | `tablero-tinta-suave` | #605E5C | Subtítulos «por Periodo», ejes y leyendas, con 6,2 a 1 sobre el fondo |
| Serie uno | `tablero-serie-1` | #426871 | Columnas, áreas, líneas y tramos de aprobados |
| Serie dos | `tablero-serie-2` | #D2B04C | Tramos de no aprobados y desaprobados |
| Borde de la serie dos | `tablero-serie-2-borde` | #8C6D1F | Borde de 1 px de cada marca de la serie dos, con 4,5 a 1 sobre el fondo |
| Series tres a doce | `tablero-serie-3` a `tablero-serie-12` | #A3623A, #C25A3D, #C39B6A, #016E51, #998F85, #FFA500, #87ACB6, #B8A901, #FDB15D, #F48459 | Del tercer PI en adelante, en el orden de `dataColors` del tema Frontier del `.pbix`; la serie trece vuelve a la uno |
| Bordes de las series cinco y siete a doce | `tablero-serie-5-borde`, `tablero-serie-7-borde` a `tablero-serie-12-borde` | #8A6535, #7D7468, #A66500, #4F7A86, #7A7100, #A8651A, #B04A22 | Borde de 1 px de cada marca de esa serie, de 4,3 a 5,1 sobre el fondo |
| Mosaico | `tablero-mosaico` | #FFFFFF | Fondo de un mosaico sin elegir |
| Borde del mosaico y de la tarjeta | `tablero-borde` | #E1DFDD | Borde de 1 px |
| Mosaico elegido | `tablero-elegido` | #283E44 | Fondo del mosaico elegido, con texto blanco (11,3 a 1) |
| Rejilla | `tablero-rejilla` | #F0F0F0 | Líneas horizontales de los ejes |
| Barra de desplazamiento | `tablero-desplazamiento` | #8A8886 | Barra de los segmentadores que desbordan |
| En la meta (P8) | `tablero-en-meta` | #99C5B9 | Fondo del porcentaje en la meta, 8,1 a 1 con la tinta |
| Debajo de la meta (P8) | `tablero-bajo-meta` | #CE7B64 | Fondo del porcentaje debajo de la meta, 4,9 a 1 con la tinta |
| Tramo alto del rango (P10) | `tablero-rango-alto` | #67A897 | Desde el mínimo más el 80 % del rango, 5,6 a 1 con la tinta |
| Tramo bajo del rango (P10) | `tablero-rango-bajo` | #DA9C8B | Debajo de ese corte, 6,7 a 1 con la tinta |

El relleno de la serie dos da 1,95 a 1 contra el fondo y 2,91 a 1 contra la serie uno, por debajo del 3 a 1 del criterio 1.4.11. Se conserva el relleno porque el pedido es idéntico, y cada marca de la serie dos lleva el borde de 1 px de `tablero-serie-2-borde`, que da 4,54 a 1 contra el fondo (AD-243). Ese borde da solo 1,25 a 1 contra la serie uno, así que entre dos tramos apilados queda una separación de 1 px del fondo, como en Power BI, y cada tramo toca el fondo y no al otro.

Las series siguen el orden de `dataColors` del tema Frontier del `.pbix` (#426871, #D2B04C, #A3623A, #C25A3D, #C39B6A, #016E51, #998F85, #FFA500, #87ACB6, #B8A901, #FDB15D, #F48459) y vuelven a empezar pasada la doce. Ninguna serie se distingue por opacidad: una serie repetida con otra opacidad bajaba a 1,42 a 1 contra el fondo. Contra #F9F7F2 llegan a 3 a 1 sin borde la uno (5,68), la tres (4,49), la cuatro (4,07) y la seis (5,85). Quedan bajo 3 a 1 la dos (1,95), la cinco (2,39), la siete (2,96), la ocho (1,84), la nueve (2,28), la diez (2,25), la once (1,69) y la doce (2,37), y cada una lleva un borde de 1 px con el token `tablero-serie-N-borde`, que llega a 3 a 1 o más y está en `paresDeComponente` de `estilos.ts`. El punto de la leyenda lleva el mismo borde. Las líneas de una serie con borde se dibujan con el color del borde.

Tipografía. Dentro del lienzo la familia es `Verdana, Tahoma, "DejaVu Sans", sans-serif`, de sistema y sin descargar archivos (ADR-013, invariante 3). Los tamaños se fijan en píxeles y no escalan con el lienzo, para que nada baje de 12 px.

| Texto | Tamaño | Peso |
| --- | --- | --- |
| Título de un visual («Promedio de CALIFICACIÓN») | 18 px | 400 |
| Subtítulo («por PROFESOR y PI», «por Periodo») | 14 px | 400 |
| Encabezado de un segmentador («PROFESOR») | 14 px | 400 |
| Texto de un mosaico o de un elemento de lista | 13 px | 400 |
| Cifra de una tarjeta | 28 px | 400 |
| Rótulo de una tarjeta | 15 px | 400 |
| Cabecera y celdas de la tabla | 13 px | 400, y 700 en la fila Total |
| Ejes, etiquetas de datos y leyendas | 12 px | 400 |

## 3. Disposición

P8, P9 y P10 usan todo el ancho del contenedor de `App.tsx`, de hasta 1920 px. Desde la enmienda del 2026-12-10 (ancho estable) ese contenedor y la cabecera miden lo mismo en todas las pantallas, y las demás ponen su contenido en una columna de `max-w-3xl` centrada en el marco desde la spec 021 (J-162; MASTER.md, fila «Columna de lectura»). Desde 1180 px de ancho del contenedor, el lienzo es una caja con `aspect-ratio: 16 / 9` y cada visual va en posición absoluta con su caja del `.pbix` en porcentajes del lienzo de 1920 por 1080 (`left = x / 19,2 %`, `top = y / 10,8 %`, `width = w / 19,2 %` y `height = h / 10,8 %`). Por debajo de 1180 px, los visuales se apilan en una columna en el orden de lectura de las tablas, cada gráfico con un alto mínimo de 280 px y cada segmentador con su alto natural. Por debajo de 640 px, el gráfico de columnas y las barras con muchas categorías se desplazan de lado dentro de su propia región, que es enfocable, tiene nombre y nunca desplaza la página. Desde el arreglo del 2026-12-11, solo entonces hay barra de lado: con el lienzo ancho la región no la tiene, y el gráfico mide el ancho y el alto que deja libre la región, sin sus barras, así que nunca la desborda por un píxel ni queda debajo de una barra. La barra apilada al 100 % tiene un alto mínimo de 14 px por fila (8 px de barra y 6 de aire) más 24 px si lleva eje: si la caja es más baja, la región se desplaza hacia abajo y la barra no se recorta. La consulta es de contenedor (`@container`), no de la ventana, y la página no se desplaza de lado a ningún ancho.

Dos cajas del `.pbix` se pisan: «CURSO» entra 27 px en la caja del PI en «Resumen Curso» y «AÑO, CICLO» entra 10 px en la del curso en «Histórico por Profesor». Con los datos de las capturas no se nota, pero con varios cursos o varios años abiertos el contenido de una tapaba el título de la otra, así que esas dos cajas terminan donde empieza la de abajo. Ninguna otra medida cambia.

P8 «Resumen Curso».

| Visual | x | y | w | h |
| --- | --- | --- | --- | --- |
| Segmentador jerárquico «AÑO, CICLO» | 24 | 41 | 446 | 109 |
| Segmentador de lista «CURSO» | 24 | 160 | 426 | 81 (108 en el `.pbix`) |
| Segmentador de mosaico «PI» | 24 | 241 | 426 | 180 (77 en el `.pbix`) |
| Segmentador de mosaico «PROFESOR» | 24 | 449 (346 en el `.pbix`) | 426 | 284 (387 en el `.pbix`) |
| Segmentador de mosaico «SECCIÓN» | 24 | 755 | 426 | 164 |
| Segmentador de mosaico «Nivel» | 24 | 942 | 207 | 101 |
| Segmentador de mosaico «Competencia» | 241 | 942 | 193 | 101 |
| Gráfico de columnas agrupadas | 460 | 27 | 1460 | 481 |
| Tarjeta «% Profesores Aprobados» | 460 | 507 | 233 | 142 |
| Tarjeta «Promedio Nota» | 460 | 649 | 233 | 144 |
| Gráfico circular | 693 | 507 | 694 | 573 |
| Tabla de secciones con fila Total | 1387 | 507 | 533 | 370 |
| Barra apilada al 100 % | 1387 | 877 | 533 | 203 |

P9 «Histórico por Profesor».

| Visual | x | y | w | h |
| --- | --- | --- | --- | --- |
| Segmentador jerárquico «AÑO, CICLO» | 8 | 41 | 515 | 120 (130 en el `.pbix`) |
| Segmentador de mosaico «CURSO» | 16 | 161 | 499 | 80 |
| Segmentador de mosaico «PI» | 16 | 251 | 499 | 180 (76 en el `.pbix`) |
| Segmentador de mosaico «PROFESOR» | 16 | 447 (343 en el `.pbix`) | 499 | 351 (455 en el `.pbix`) |
| Segmentador de texto «Competencia» | 16 | 813 | 499 | 141 |
| Segmentador de mosaico «Nivel» | 32 | 966 | 250 | 74 |
| Gráfico de área | 531 | 40 | 1390 | 672 |
| Gráfico de líneas con marcadores | 531 | 712 | 1390 | 342 |

P10 «Resumen Competencias - Nivel».

| Visual | x | y | w | h |
| --- | --- | --- | --- | --- |
| Segmentador de mosaico «Periodo» | 31 | 57 | 334 | 90 |
| Segmentador de mosaico «SO» | 31 | 161 | 334 | 89 |
| Segmentador de mosaico «PI» | 31 | 274 | 333 | 180 (86 en el `.pbix`) |
| Segmentador de mosaico «Nivel Asignatura» | 31 | 490 (396 en el `.pbix`) | 333 | 116 |
| Segmentador de mosaico «Competencia» | 32 | 634 (540 en el `.pbix`) | 333 | 313 |
| Gráfico de área | 416 | 57 | 1447 | 455 |
| Barras horizontales apiladas | 416 | 512 | 736 | 329 |
| Barra apilada al 100 % por periodo | 416 | 841 | 736 | 173 |
| Tabla de secciones con fila Total | 1152 | 512 | 712 | 501 |

## 4. Piezas por su nombre

| Pieza | Nombre | Cómo se ve | Cómo se usa |
| --- | --- | --- | --- |
| Segmentador de mosaico | Tile slicer | Encabezado arriba a la izquierda y mosaicos blancos con borde de 1 px, 8 px de separación y el texto centrado, que se parte en hasta dos líneas (`line-clamp-2`) y deja el nombre completo en el nombre accesible del botón. El elegido se oscurece con `tablero-elegido` y texto blanco. En el lienzo fijo sigue al segmentador de botones de Power BI sin formato propio, como los del `.pbix`: tantas columnas como valores, hasta 3, y tantas filas a la vista como hagan falta, hasta 3, que se reparten el alto de la caja con un mínimo de 24 px (un PI solo ocupa todo el ancho y 18 profesores van en 3 columnas con 3 filas a la vista). Si desborda, una barra de desplazamiento gris de 8 px dentro de su caja | Un clic elige ese mosaico solo, un clic en el elegido vuelve a todos, y Ctrl o Cmd con clic suma o quita uno. Cada mosaico es un `button` con `aria-pressed` y responde a Enter y Espacio |
| Segmentador de lista | List slicer | Encabezado y una fila por valor con un cuadrito de 14 px, lleno de `tablero-tinta` si está elegido | Las mismas reglas del mosaico, con un `button` y `aria-pressed` por fila |
| Segmentador jerárquico | Hierarchy slicer | El año con un chevrón que abre sus ciclos, y un cuadrito por año y por ciclo | Marcar el año elige sus ciclos y desmarcar un ciclo deja los demás. Cada cuadrito es un `role="checkbox"` con `aria-checked`, que vale `mixed` en un año con parte de sus ciclos. El chevrón es un `button` con `aria-expanded`. Todos los años nacen abiertos |
| Segmentador de texto | Text slicer | Un recuadro con título «Competencia», un campo con el texto de ayuda «Escriba la competencia» y una flecha a la derecha | Filtra al pulsar Enter o la flecha, por «contiene» y sin distinguir mayúsculas. Un campo vacío vuelve a todos. Una región `aria-live` dice cuántas filas quedan |
| Contenedor de un visual | Visual container | Caja con fondo `tablero-fondo`, borde de 1 px `tablero-borde` y esquinas de 4 px, con el título y el subtítulo arriba a la izquierda y 16 px de margen, como cada visual de las capturas | Solo lectura |
| Gráfico de columnas agrupadas | Clustered column chart | Una columna por PI dentro de cada profesor, eje desde 0 hasta el máximo de los datos con marcas en los enteros, como Power BI, nombres de dos líneas cortados con puntos suspensivos y leyenda con puntos abajo a la izquierda | Las categorías se ordenan por el promedio de mayor a menor |
| Tarjeta | KPI card | Rótulo arriba y cifra de 28 px debajo, alineados a la izquierda, dentro de su contenedor | Solo lectura |
| Gráfico circular | Pie chart | Dos tajadas, serie uno para aprobadas y serie dos para no aprobadas, con etiquetas «3 (16,67 %)» unidas por una línea guía y la leyenda a la derecha. El radio sale del ancho del rótulo más largo, para que ninguno se corte. Si a la torta le quedan menos de 320 px con la leyenda al lado, la leyenda pasa debajo. Con la leyenda al lado solo ella se centra en alto; la región de la torta se estira al alto de la caja | Solo lectura |
| Tabla con fila Total | Data table with conditional formatting | Cabecera sin fondo con línea inferior de 1 px de tinta, filas sin bordes, el porcentaje con fondo de color en toda la celda y la fila Total en negrita con línea superior | Se desplaza dentro de su caja, con la cabecera fija |
| Barra apilada al 100 % | 100% stacked bar chart | Una barra delgada, de 6 a 10 px de alto como en las capturas, con un tramo de la serie uno y otro de la serie dos y leyenda abajo. En P8 lleva eje 0 %, 50 % y 100 %; en P10, cuyo visual del tablero tiene el eje apagado, no (`conEje` falso) | Solo lectura |
| Gráfico de área | Area chart | Línea de la serie uno con el área bajo ella en la misma serie al 40 %, marcadores de 6 px y eje y que no parte de 0 sino del mínimo menos un margen, como Power BI | Los periodos se ordenan por el promedio de mayor a menor |
| Gráfico de líneas | Line chart with markers | Dos líneas con marcadores, serie uno para aprobados y serie dos para desaprobados, eje y de conteo que parte de 0 con paso entero (el tramo dibujado, de 0 al máximo, fija el paso, así 30 y 28 dan marcas de 5 en 5), y leyenda abajo | Los periodos se ordenan por los aprobados de mayor a menor |
| Barras horizontales apiladas | Stacked bar chart | Una barra por periodo con el tramo de aprobadas y el de no aprobadas, eje de conteo abajo | Los periodos se ordenan por las secciones aprobadas de mayor a menor |
| Leyenda | Legend | Punto de 8 px y nombre de la serie en `tablero-tinta-suave` | Solo lectura |

Con un solo periodo, el área y las líneas dibujan solo sus marcadores, como en el tablero.

## 5. Cifras y formato

| Medida | Dónde | Cómo se calcula | Redondeo y formato |
| --- | --- | --- | --- |
| Promedio Nota | Tarjeta, tabla, columnas, área | Suma de cada nivel por su conteo entre la suma de los conteos | Centésimos enteros con la mitad hacia arriba, «2,90» |
| % Alumnos 3-4 | Tabla | Suma de logrados entre suma de calificados, nulo si el nivel esperado difiere | Décimos enteros con la mitad hacia arriba, «70,0 %», como el R-17 y la ruta 20 |
| Alumnos Aprobados y Desaprobados | Tabla de P10, líneas, barra al 100 % | Suma de logrados, y calificados menos logrados | Entero |
| Secciones Aprobadas y No Aprobadas | Torta, barras apiladas | Una sección aprobada tiene su porcentaje, sumado sobre sus PI visibles, mayor o igual que la meta | Entero, y la torta rotula «3 (16,67 %)» |
| % Profesores Aprobados | Tarjeta | Secciones aprobadas entre secciones con veredicto, como la medida del tablero | Centésimos enteros con la mitad hacia arriba, «16,67 %» |

- Los ejes usan coma decimal.
- El paso de un eje sale solo de las bases 1, 2 y 5 por una potencia de diez, la mayor que no pasa del paso calculado (0,233 da 0,2), y cada marca es el mínimo más i por el paso, sin acumular. Los decimales de la marca salen del paso («3,2» con 0,2). Así el eje de P9 con un promedio cerca de 3,1 va de 0,2 en 0,2 con un decimal, como el del tablero.
- Los ejes de conteo (alumnos y secciones) empiezan en 0 y su paso es un entero de 1 o más, así que nunca rotulan medio alumno. El máximo de un eje ajustado no sube más allá del dato cuando el dato ya cae en una marca (30 y 5 terminan en 30, no en 40).
- La tabla de P8 trae las columnas «SECCIÓN», «PROFESOR», «Promedio Nota» y «% Alumnos 3-4», y la de P10 «SECCIÓN», «PROFESOR», «Alumnos Aprobados», «Promedio Nota» y «% Alumnos 3-4», como el `.pbix`. La flecha de orden va bajo «PROFESOR» en P8 y bajo «% Alumnos 3-4» en P10.
- Una sección se nombra solo con su número, «701», cuando todas las filas visibles son de un mismo curso, y con «5674 · 401» cuando hay más de uno, en la tabla y en los mosaicos de «SECCIÓN».
- Los nombres de profesores y cursos se escriben como están guardados, aunque el tablero de las capturas los traiga en mayúsculas.
- Los títulos son los automáticos de Power BI en español, «Promedio de CALIFICACIÓN» con el subtítulo «por PROFESOR y PI» o «por Periodo», «Secciones Aprobadas y Secciones No Aprobadas» y «Alumnos Aprobados y Alumnos Desaprobados».
- Un valor sin dato se escribe «(En blanco)» en un segmentador, como Power BI, y «Sin dato» en una celda. Nunca se dibuja como 0.
- El color de la tabla de P8 sigue `en_meta` con la meta del R-17 sobre el porcentaje de la sección, y el de P10 el rango de los porcentajes visibles, con el corte en el mínimo más el 80 % de la diferencia. Con una sola fila o con todos iguales, el corte es el mínimo y todas van en el tramo alto, como en Power BI. Una celda sin meta o sin porcentaje va sin fondo y P8 escribe «Sin meta definida».
- El estado de los segmentadores vive en memoria y nunca en `localStorage` ni en `sessionStorage`.
- Un clic en una columna, una tajada o una fila no filtra los demás visuales, que es lo único del tablero que no se replica (AD-252). Para filtrar se usan los segmentadores.

## 6. Accesibilidad

- Cada visual es un `figure` con su título como `figcaption`. Cada gráfico es un `svg` con `role="img"` y `aria-labelledby`, y lleva debajo una tabla `sr-only` con las mismas cifras que dibuja.
- Cada segmentador es un `role="group"` nombrado por su encabezado. Cada color de la tabla tiene su texto `sr-only`, «En la meta», «Debajo de la meta», «Tramo alto del rango» o «Tramo bajo del rango».
- El foco se ve con un anillo de 2 px de `foco` en mosaicos, filas de lista, chevrones, el campo de texto y la región desplazable de la tabla, que es enfocable y tiene nombre.
- Con `forced-colors: active`, el mosaico elegido conserva un borde de 2 px y los tramos de las barras, las columnas y las tajadas, también los de la serie uno, un contorno de 1 px en el color del texto del sistema.
- Agregado de accesibilidad que no está en el tablero original (WCAG 1.4.1). Las celdas «Debajo de la meta» de P8 y «Tramo bajo del rango» de P10 llevan además del color un borde izquierdo de 3 px en `tablero-tinta`, porque #67A897 y #DA9C8B dan solo 1,19 a 1 entre sí y con daltonismo rojo-verde se confunden. Cada celda con color lleva también un `title` con el mismo texto que el `sr-only`. La cifra no cambia.
- En la tabla de secciones, la primera celda de cada fila y la del Total son `th scope="row"`, con el mismo estilo, para que el lector de pantalla diga a qué sección pertenece cada valor.
- Nada se anima. El cambio de un segmentador redibuja al instante.

## 7. Lo que no se hace

- Pedir a la API una respuesta nueva al cambiar un segmentador.
- Escalar el texto con el lienzo, o bajar de 12 px para que algo quepa. El rótulo de un mosaico o de una casilla que no cabe en una línea se parte en hasta dos líneas y conserva su nombre completo en el nombre accesible.
- Usar los tokens `tablero-` fuera del lienzo, o los colores de la universidad dentro de él.
- Ordenar la tabla de P8 por porcentaje o la de P10 por profesor, porque cada una sigue a su página.
- Un tooltip como único lugar de una cifra.
- Meter la leyenda de competencias y SO dentro del lienzo, o agrandar la caja «Competencia» para que quepa. Va debajo del lienzo y con los tokens del sistema.
- Escribir «Sin Student Outcome asociado.» para todas las competencias cuando el Back no manda `nombre` ni `so`. Sin esas claves no hay leyenda.

## Cambio del 2026-12-10, la leyenda de competencias y SO

Fuera del lienzo rige `MASTER.md`. La pieza se llama **leyenda de definiciones** (definition list, `dl`) y va debajo del lienzo de P8, una sola vez, con el ancho de lectura de `max-w-3xl` y a la izquierda del marco, como las demás piezas de fuera del lienzo.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Título | `h2` «Competencias y Student Outcomes» | `font-titulo`, `text-seccion`, semibold, `tinta`, con `aria-labelledby` en la sección. Es la glosa del SO de la pantalla |
| Término | `dt` «G4 · Trabajo colaborativo» | Una por cada competencia que ofrece el segmentador «Competencia» en ese momento, en su orden y sin «(En blanco)». Semibold, `tinta`. Sin `nombre` en la ruta 28 se escribe solo «G4» |
| Definición | `dd` «SO 5. Habilidad para trabajar efectivamente…» | Un `dd` por SO, un SO por renglón, en orden de número, en `tinta-suave` y `text-sm`. Un SO cuya descripción no llega se escribe solo «SO 5». Una competencia sin SO dice «Sin Student Outcome asociado.» |
| Ausencia | Sin pieza | Si ninguna competencia de la respuesta trae `nombre` ni `so` (un Back anterior), no se escribe ni el título |

Las filas siguen al segmentador: si el periodo o la carrera dejan menos competencias, la leyenda trae menos. Los pares de color son `tinta` y `tinta-suave` sobre el fondo de la página, ya medidos por `paresDeTexto`. A 375 px la leyenda ocupa el ancho de la página y no la desplaza a lo ancho.

## Cambio del 2026-12-10, las cajas del PI y de PROFESOR

El segmentador de botones reparte el alto de su caja entre las filas a la vista, hasta 3, con un mínimo de 24 px por fila. Con 77 de los 1080 del lienzo, la caja del PI no daba dos filas de 24 px ni a 1920 px de ancho, y un curso con 6 PI (3 columnas y 2 filas) quedaba cortado. La caja del PI pasa a 180 y da 3 filas enteras desde el lienzo más angosto, con 1180 px de contenedor; la prueba lo mide con una ventana de 1240 px. PROFESOR cede ese alto: empieza en 449, 28 por debajo del PI, como antes, y mide 284, que todavía da 3 filas de profesores a la vista. SECCIÓN sigue en 755.

La prueba de navegador `e2e/p8_cajas_pi_y_profesor.spec.ts` lo comprueba a 1240, 1366 y 1920 px con 6 y con 9 PI: cada mosaico del PI cabe entero en su caja, ninguna fila queda escondida, las cajas PI, PROFESOR y SECCIÓN no se pisan y SECCIÓN no se mueve. Con las medidas anteriores fallan sus 6 primeras pruebas.

## Cambio del 2026-12-11, la caja del PI de P9 y P10

La caja del PI de P9 medía 76 de los 1080 del lienzo y la de P10, 86. Ninguna daba dos filas de mosaicos de 24 px ni a 1920 px de ancho, así que un curso con 6 PI (3 columnas y 2 filas) mostraba la segunda fila cortada, igual que P8 antes del 2026-12-10. Las dos pasan a 180, la medida de P8, que da 3 filas enteras desde el lienzo más angosto, con 1180 px de contenedor.

En P9, PROFESOR cede ese alto: empieza en 447, 16 por debajo del PI, como en el `.pbix`, y mide 351, que todavía da 3 filas de profesores a la vista. Competencia sigue en 813. En P10 la columna de segmentadores tenía 227 libres debajo de Competencia, así que Nivel Asignatura y Competencia bajan 94 con su alto y su separación de siempre, y Competencia termina en 947. Los gráficos y la tabla no se mueven.

La prueba de navegador `e2e/p9_p10_cajas_pi.spec.ts` lo comprueba a 1240, 1366 y 1920 px con 6 y con 9 PI en las dos pantallas: cada mosaico del PI cabe entero en su caja y ninguna fila queda escondida. En P9, PI, PROFESOR y Competencia no se pisan y Competencia no se mueve; en P10, PI, Nivel Asignatura y Competencia no se pisan, las dos de abajo conservan su alto y Competencia termina dentro del lienzo. Con las medidas anteriores fallan sus 12 pruebas de mosaicos y las 3 de PROFESOR.

## Cambio del 2026-12-17, el tablero por rol (spec 026)

Esta sección manda sobre las secciones 3, 4 y 5 (AD-449 de la spec 026 y ADR-015). Las secciones 2, 6 y 7 siguen, con los tokens `tablero-` que se usan, y lo de las cajas del 2026-12-10 y del 2026-12-11 queda como historia. Las piezas salen del prototipo aprobado el 2026-12-17 (`prototipos_tablero/por_rol/`, fuera de los repos), con el marco ULIMA y el aspecto del tablero de Stefanny. Donde la spec decide distinto del prototipo, manda la spec, como en las metas distintas (AD-445), el globo de SO y PI (AD-451) y el título que cambia con las filas filtradas (AD-441 y AD-453). Fuera del lienzo sigue rigiendo `MASTER.md`.

### Disposición

- **Riel de mosaicos a la izquierda.** Los segmentadores son Tile slicers apilados en un riel. En un contenedor de menos de 1180 px se reparten en columnas de 240 px, y en uno de menos de 768 px se pliegan tras un botón que resume lo elegido. La página nunca se desplaza de lado.
- **Lienzo en grilla de 12 columnas.** Bajo el título van la línea de contexto y la leyenda del estado, una sola vez. La tarjeta de la meta ocupa 5 columnas y la primera pieza 7, con el mismo alto en su fila, y las demás piezas ocupan las 12. En un contenedor de menos de 900 px todas ocupan las 12.
- **Sin el lienzo fijo de 16:9.** Las cajas con alto fijo del `.pbix` y sus medidas de las secciones 3 y de los cambios del 2026-12-10 y del 2026-12-11 dejan de regir, porque las piezas crecen con sus filas.

### Qué ve cada cuenta

| Cuenta | Pantalla y título | Piezas, en orden | Mosaicos del riel |
| --- | --- | --- | --- |
| Profesor | P8 «Resumen de mis secciones», o «Resumen de mi sección» con una sola | Bullet chart de la meta, con «N de M secciones llegaron a la meta.» si hay más de una, salvo cuando otra pieza ya dice que todas llegaron con tantos elementos o más («Sin cuenta repetida»). Horizontal bar chart with target line por sección, solo con más de una. Horizontal bar chart with target line por PI con sus faltantes, solo con más de un PI | AÑO, CICLO y PI |
| Profesor | P9 «Histórico de mis secciones», o «Histórico de mi sección» | Line chart with data labels de su resultado con la meta, o una frase con un solo periodo | AÑO, CICLO y PI |
| Coordinación del curso con varios profesores | P8 «Resumen del curso» | Bullet chart de la meta con la línea de secciones, salvo cuando otra pieza ya dice que todos llegaron con tantos elementos o más («Sin cuenta repetida»). Horizontal bar chart with target line por PI con sus faltantes, solo con más de un PI. Nested bar list «Por profesor y sección», con las secciones de cada profesor debajo y con sangría | AÑO, CICLO, PI, PROFESOR y SECCIÓN |
| Coordinación del curso con varios profesores | P9 «Histórico por profesor» | Small multiples, un gráfico pequeño por profesor con la misma escala y la meta, en dos columnas. Todos tienen el mismo ancho y el mismo alto. El último de un número impar ocupa una sola columna. Los de un solo periodo van debajo, en filas compactas | AÑO, CICLO, PI y PROFESOR |
| Coordinación de un curso con un solo profesor | P8 «Resumen del curso» | Como el profesor, con la línea de contexto que nombra al profesor una vez | AÑO, CICLO, PI y SECCIÓN |
| Coordinación de un curso con un solo profesor | P9 «Histórico del curso» | Line chart with data labels del curso, con «El curso…» en el título | AÑO, CICLO y PI |
| Coordinación del curso con más de un curso en la respuesta (cambio del 2026-12-24, US-399) | P8 y P9 del curso, con el mismo título | Sin curso elegido, las piezas de la coordinación del curso con las filas de todos sus cursos. Con uno elegido, solo las de ese curso, y P8 ofrece «Ver el R-18 del curso» si el único periodo a la vista es el de la cabecera. Quitar el curso limpia PROFESOR y SECCIÓN | CURSO primero, y después los de la coordinación del curso |
| Coordinación de la carrera sin curso elegido | P8 «Resumen de la carrera» | Bullet chart de la meta con las líneas de cursos y de secciones; cada una se calla según la regla «Sin cuenta repetida». Horizontal bar chart with target line por curso. Nested bar list «SO y sus indicadores», con los PI de cada SO debajo, solo con más de un PI | CURSO, AÑO, CICLO, PI, Nivel del curso en el plan y Competencia, sin PROFESOR ni SECCIÓN |
| Coordinación de la carrera sin curso elegido | P9 «Histórico por curso» | Small multiples, uno por curso | CURSO, AÑO, CICLO y PI |
| Coordinación de la carrera con un curso elegido | P8 y P9 del curso | Las piezas de la coordinación del curso, con varios profesores o con uno, y «SO y sus indicadores» en lugar de las barras por PI | Los de la carrera más PROFESOR, y SECCIÓN en P8 |
| Coordinación de la carrera | P10 «Competencias por nivel del curso en el plan» | Un solo Horizontal bar chart with target line por nivel del curso en el plan y competencia, sin tabla. Una combinación sin datos queda como fila con «Ningún curso de ese nivel midió esta competencia» | AÑO, CICLO, Nivel del curso en el plan y Competencia |

El profesor y la coordinación del curso que abren P10 leen «Las competencias son de la coordinación de la carrera.». Un curso es de un solo profesor cuando las secciones del curso y del periodo que dejan los filtros tienen un solo nombre, y una sección sin profesor forma «Sin profesor asignado» y cuenta como uno más (AD-441). Con un solo PI no hay pieza por indicador ni por SO, porque la tarjeta ya es ese indicador y dice cuántos alumnos faltan.

### Piezas por su nombre

| Pieza | Nombre | Cómo se ve | Cómo se usa |
| --- | --- | --- | --- |
| Tarjeta de la meta | Bullet chart | Título que nombra la medida («Alumnos con nivel 3 o 4» solo con un PI y un curso, «Calificaciones con nivel 3 o 4» en otro caso), la cifra una vez, el denominador, una barra con la marca de la meta, el estado y la distancia en puntos | Solo lectura. Con metas distintas dice «Los resultados elegidos tienen metas distintas. Elija un curso o un periodo.» y no dibuja marca ni estado |
| Barras por sección, por PI, por curso o por combinación | Horizontal bar chart with target line | Una fila por elemento, de menor a mayor porcentaje, o sea de más lejos a más cerca de la meta, con la barra en `tablero-serie-1` sobre una pista de `tablero-marco`, la cifra a la derecha, el estado con ícono y texto, y una línea vertical en la meta. En las filas de PI bajo la meta, «faltan N alumnos con nivel 3 o 4» al final | Solo lectura. Un clic no filtra las demás piezas |
| Barras con filas hijas | Nested bar list | La fila del profesor o del SO con barra gruesa y sus secciones o PI debajo, con sangría y barra fina. Un profesor con una sola sección o un SO con un solo PI es una sola fila, como «SO 4 (PI 4.1)» | Solo lectura |
| Histórico de una línea | Line chart with data labels | Una línea con marcadores, la cifra sobre cada punto y la meta como línea discontinua de 2 px en `tablero-tinta`. Un periodo sin resultados no aparece en el eje | Solo lectura |
| Históricos comparados | Small multiples | Un gráfico pequeño por profesor o por curso con su nombre como título, la misma escala en todos, que el subtítulo dice según cuántos gráficos hay (ver «Escala de los gráficos pequeños») y la meta | Solo lectura. Uno con un solo periodo, o sin datos, no ocupa una caja de la grilla y va debajo en una fila compacta de una línea |
| Segmentador | Tile slicer | El de la sección 4, en el riel. El mosaico del PI lleva su descripción en un Tooltip | Las reglas de la sección 4 |
| Descripción de SO y PI | Tooltip | Globo propio con la descripción oficial de `indicadores`, sin cifras, que aparece con el puntero y con el foco y se cierra con Escape, como pide WCAG 1.4.13. Sin descripción, la etiqueta queda sola | Nunca es el único lugar de una cifra (sección 7) |
| Estado de cada fila | Status badge | Ícono y texto, «✓ En la meta» o «✕ Debajo de la meta», con `tablero-en-meta` y `tablero-bajo-meta`, más el contorno de la sección 6 | Solo lectura |
| Leyenda del estado | Legend | «✓ En la meta, 80 % o más» y «✕ Debajo de la meta», una vez bajo la línea de contexto. En el histórico usa los puntos de las líneas | Solo lectura |

Los títulos dicen la conclusión sin la cifra de su pieza, como «El PI 4.1 es el más bajo», y cambian con los filtros. Una cifra va en el título solo si no aparece en la pieza, como el cambio en puntos del histórico. Los textos exactos son R26-001 a R26-037 de `specs/020-textos-sin-ia/textos.md` del Back.

### Revisión del 2026-12-18 (spec 026, tercer PR)

- **Rótulos del riel.** El texto de un mosaico del riel y de una casilla del segmentador de curso se parte en hasta dos líneas (`line-clamp-2`), sin puntos suspensivos cuando cabe en dos, y el nombre completo queda en el nombre accesible del control. La página no se desplaza de lado a 375 ni a 1366 px. Las secciones 4 y 7 ya lo dicen así.
- **Menú de la carrera.** Sus rótulos fijos son «Resumen de la carrera» e «Histórico por curso», los del título sin curso elegido (AD-453). La coordinación de un curso conserva «Resumen del curso» e «Histórico por profesor», y el profesor los suyos.
- **Orden y subtítulo.** Las barras van de menor a mayor porcentaje, y el subtítulo dice «De menor a mayor porcentaje».
- **Small multiples.** Todos los gráficos miden lo mismo, y el último de un número impar ocupa una sola columna. Los de un solo periodo no ocupan una caja de la grilla (ver «Un solo periodo» más abajo).
- **Sin cuenta repetida.** La línea «todos llegaron» de N unidades en la tarjeta no se escribe cuando otra pieza de secciones, cursos o profesores tiene su título en la forma «todos llegaron» con M elementos y M es mayor o igual que N. Esa pieza cubre unidades iguales o más finas. Con M menor que N, como 3 cursos y 5 secciones en la meta, la línea de secciones dice algo que ninguna pieza dice y se queda. Si la línea de cursos y la de secciones tienen el mismo total y el mismo número que llega, como con una sección por curso, la tarjeta escribe solo la de cursos.
- **Tarjeta de la meta.** La fila de la tabla oculta se llama «Distancia a la meta», el término del glosario de la spec.
- **Alumnos o calificaciones.** La tarjeta de la meta, el subtítulo de la línea de P9, el de los gráficos pequeños y el de P10 dicen «Alumnos con nivel 3 (Satisfactorio) o 4 (Sobresaliente)» solo si las filas con calificados de la vista son de un PI y un curso. En otro caso dicen «Calificaciones…». Una fila sin calificados no cuenta como otro curso ni como otro PI. El subtítulo de los gráficos pequeños decide la unidad por gráfico, que es de un solo curso o de un solo profesor. El denominador de la tarjeta agrega «cada alumno cuenta una vez por indicador», «por curso» o «por curso e indicador» según lo que se repite. La cola «, N alumnos más con nivel 3 o 4» de la distancia va solo con un PI y un curso.
- **Faltantes con su nivel.** La fila de la pieza por indicador dice «faltan N alumnos con nivel 3 o 4» y «falta 1 alumno con nivel 3 o 4» si sus filas son de un curso, y «faltan N calificaciones con nivel 3 o 4» y «falta 1 calificación con nivel 3 o 4» si suman varios cursos, porque dos jueces leyeron «faltan N alumnos» como alumnos por inscribir. Su subtítulo vuelve a «De menor a mayor porcentaje», sin la explicación.
- **Títulos por entidad.** Si alguna fila de la pieza no tiene datos, «todos llegaron» y «empatan» dicen «con datos» también en las secciones y en los PI y SO («Los 3 cursos con datos llegaron a la meta», «Las 2 secciones con datos empatan», «Todos los PI con datos llegaron a la meta y el más bajo es el PI 4.1», «Las 4 combinaciones con datos empatan»). Sin filas vacías queda la forma de antes, y en P10 el sustantivo corto vuelve en «{a} es la combinación más lejana de la meta» y «{a} y {b} son las combinaciones más lejanas de la meta».
- **Un solo periodo.** En Small multiples, el curso o el profesor con un solo periodo, o sin datos, va debajo de la grilla en una fila compacta de una línea. Con un solo periodo la fila dice «{nombre} solo tiene datos en {periodo}, con {cifra}.» y su estado escrito con el punto de la leyenda de P9 y su texto, «En la meta» o «Debajo de la meta». El estado no usa el Status badge cuadrado de las barras. Sin datos la fila dice «{nombre} · Sin datos». Las filas siguen el orden de los gráficos, y sin ningún gráfico la pieza son solo esas filas, con el título de siempre.
- **Escala de los gráficos pequeños.** El piso de la escala sale solo de los gráficos que se dibujan y no de las filas compactas. El subtítulo dice «todos con la misma escala de {ymin} % a 100 %» con dos gráficos o más y «con la escala de {ymin} % a 100 %» con uno. Si la escala parte de cero calla el rango, como la línea de P9, y dice «todos con la misma escala» con dos gráficos o más y nada con uno. Sin ningún gráfico no habla de escala.
- **Contexto de la carrera.** La línea «Cubre los {n} cursos con resultados, con {s} secciones y {p} profesores» cuenta solo los cursos, las secciones y los profesores de filas con calificados, como la tarjeta y las piezas. Las demás líneas de contexto, la del curso y la de la carrera con un curso elegido, cuentan todas las secciones y sus profesores, como la pieza por sección, que muestra la sección vacía con «Sin datos».
- **Histórico con un solo periodo.** En P9 con un solo periodo, la frase marca el estado de su valor con el mismo punto y texto de las filas compactas, para que la leyenda de puntos se use y el estado se vea.

### Lo que no se hace en el tablero por rol

- Repetir una medida en dos piezas de una pantalla. Solo la meta del 80 % aparece en la tarjeta y en la marca de cada barra.
- Las tarjetas «% Profesores Aprobados» y «Promedio Nota», el gráfico de columnas, la torta, la tabla con fila Total, la barra al 100 %, el área, las líneas de aprobados y las barras apiladas.
- Mostrar SO o competencias fuera de la vista de la carrera, o un nombre de docente en la vista del profesor.
- Escribir «faltan N alumnos con nivel 3 o 4» o «faltan N calificaciones con nivel 3 o 4» fuera de las filas de un PI, o sumar los faltantes de cada sección.
- Escribir «alumnos» como unidad de una cifra que suma filas de varios cursos o de varios PI, porque un mismo alumno cuenta una vez por cada uno. Vale para la tarjeta, los subtítulos y también para las filas de faltantes de la pieza por indicador.
- Una caja de la grilla de Small multiples con la frase de un solo periodo.
- Escribir «No hay datos para lo elegido.» en cada pieza. Va una sola vez en el lienzo, y una cuenta sin resultados lee su frase sin piezas vacías.
- Un estado que dependa solo del color, o un gráfico sin su tabla `sr-only`.
- Animar las barras o las líneas. El cambio de un mosaico redibuja al instante.
- La leyenda «Competencias y Student Outcomes» fuera de las pantallas de la carrera con el mosaico «Competencia» (J-209, valor provisional).
