# P9 «Evolución del curso», override del MASTER.md

> **Estado al 2026-12-08.** Diseño previo a T040, T041, T044 y T045 de la spec 011 del Back (`specs/011-historico-y-competencias/`), hecho con `ui-con-nombre` y `ui-ux-pro-max` sobre `design-system/abet-ulima/MASTER.md`. Las reglas de esta página mandan sobre las del MASTER.md solo en P9. Lo que esta página no dice, lo dice el MASTER.md. Las piezas que comparte con P10 (gráficos, tabla por rango, selector «Profesor») se definen aquí y `p10-competencias.md` las cita.

## 1. Qué justifica la pantalla

| Fuente | Qué pide |
| --- | --- |
| US-101 y `pantalla_evolucion_del_curso.feature` | Filas por periodo, área del promedio, barras de aprobados y desaprobados, detalle de secciones con profesor, filtro «Profesor», franja provisional, selector «Curso», menú y enlaces desde P7 y P8, 375 px y teclado |
| FR-011 | «Profesor» con «Todos», área y barras, tabla de sección, profesor, aprobados, promedio y porcentaje, color de coral a verde azulado relativo al rango, valores y leyendas en texto, rótulo «alumnos» |
| AD-109 | Área por promedio descendente, barras por aprobados descendentes, tabla por porcentaje descendente, nulos al final y año y ciclo como desempate |
| J-114 | Gráficos en SVG dibujados en el Front, sin dependencias nuevas |
| Contrato, sección 17.3 y 17.6 | Ruta 23, lista cerrada, nulos, mensajes 422 |
| D-59 y J-76 | Se construye con D-59 abierta y con la franja provisional |

Lo que ninguna historia pide no se muestra (AGENTS.md, regla 3). P9 no tiene botón «Intentar de nuevo», ni exportación, ni paso de un periodo a P8 (C-08 queda fuera de alcance).

## 2. Layout

**Single-column report layout**, la columna `max-w-3xl` de `App.tsx` que ya usan P7 y P8, sin tarjetas en fila ni bento grid. De arriba abajo:

1. `Titulo` con «Evolución del curso».
2. **Línea del curso**, un párrafo `text-sm text-tinta-suave`: «5643 Química General, todos los periodos de su cuenta». Sin nombre (`asignatura.nombre` nulo) queda «5643, todos los periodos de su cuenta».
3. **Filter bar**, una fila `flex flex-wrap items-end gap-x-4 gap-y-3 mb-5` con el selector «Curso» (si aplica) y el selector «Profesor». A 375 px cada selector ocupa su propia línea al ancho completo.
4. **Franja provisional**, una sola por pantalla (MASTER, «Piezas comunes»), debajo de la filter bar y antes del primer PI.
5. **Leyenda del rango**, una sola vez, antes del primer PI (sección 6.3).
6. Un **bloque por PI** (`section` con `border-t border-linea pt-5 mb-8`, como `BloqueDelPi` de P8), en el orden de la respuesta (SO y PI):
   1. `h2` «PI 6.1 del SO 6» (`font-titulo text-seccion font-semibold`).
   2. **Gráfico de área** del promedio (sección 5.1).
   3. **Gráfico de barras agrupadas** de aprobados y desaprobados (sección 5.2).
   4. **Stacked list de periodos**, cada uno con su **disclosure** de secciones (sección 6).

Los dos gráficos van uno debajo del otro también a 1100 px. Una cuadrícula de dos columnas deja cada gráfico en 360 px y obliga a desplazar con cuatro periodos o más.

## 3. Tokens que usa

| Uso | Token o constante | Par verificado |
| --- | --- | --- |
| Fondo, superficie y texto | `papel`, `superficie`, `tinta`, `tinta-suave` | `paresDeTexto` ya los tiene |
| Ejes, rejilla y separadores | `linea` (rejilla), `borde-campo` (línea base y eje) | `borde-campo` sobre `superficie`, 4,54 a 1 |
| Área, puntos y barra de aprobados | `dato` (`var(--color-dato)`) | `dato` sobre `superficie`, 10,36 a 1 |
| Barra de desaprobados | `TRAMOS.debajo` (#64748b) de `ResumenCurso.tsx`, el mismo tramo «Debajo del nivel esperado» de P8 | 4,76 a 1 sobre `superficie` |
| Franja | `aviso-borde`, `aviso-fondo`, `aviso-texto` | Ya en los pares |
| Foco | `foco` con `focus-visible:outline-2 outline-offset-2` | Ya en los pares |
| Fondo del porcentaje | Tokens nuevos `rango-bajo` (#f4a68c, coral) y `rango-alto` (#8fcfc6, verde azulado), y `pendiente-fondo` como neutro | Sección 3.1 |
| Tipografía | `font-titulo` en `h1` y `h2`, `font-sans` en el resto, `text-seccion`, cuerpo de 16 px, notas `text-sm`; el texto de los SVG en 14 px, nunca menos de 12 px | |
| Forma | `rounded-tarjeta`, bordes de 1 px, sin sombras | |

### 3.1 Excepción del MASTER.md: dos colores nuevos

El MASTER.md prohíbe colores nuevos (sección 4), pero FR-011 exige «una escala de coral a verde azulado», y ningún token existente es coral ni verde azulado. Esta página los agrega como tokens con nombre de función y no como valores sueltos en el código.

| Token | Valor | `tinta` encima | Por qué ese valor |
| --- | --- | --- | --- |
| `--color-rango-bajo` | #f4a68c | 8,59 a 1 | Coral claro, el extremo inferior de la tabla |
| `--color-rango-alto` | #8fcfc6 | 9,57 a 1 | Verde azulado claro, el extremo superior |
| Centro de la escala | `pendiente-fondo` (existente, #ededed) en la posición 50 | 14,42 a 1 | Neutro claro del MASTER.md: la mezcla directa de coral con verde azulado caía en un beige pardo (#c9bdaa), más oscuro que el neutro |
| `pendiente-fondo` (existente) | #ededed | 14,42 a 1 | Fondo neutro cuando la tabla tiene un solo valor |

- Encima va solo `tinta`, nunca `tinta-suave` (3,56 a 1 sobre el coral).
- Se suman a `@theme` de `src/index.css` y los pares `["tinta", "rango-bajo"]` y `["tinta", "rango-alto"]` a `paresDeTexto` de `src/componentes/estilos.ts`, para que la prueba de contraste los recorra.
- **Escala divergente de tres paradas** (`dataviz`, «dos tonos y un neutro de gris en el centro, con pasos iguales por brazo»): `rango-bajo`, `pendiente-fondo` y `rango-alto`. La posición P es `(valor − mínimo) / (máximo − mínimo) × 100`, redondeada a entero. P 0 usa `var(--color-rango-bajo)`, P 100 `var(--color-rango-alto)` y P 50 `var(--color-pendiente-fondo)`. Entre 1 y 49 se escribe en `style` `color-mix(in oklab, var(--color-rango-bajo), var(--color-pendiente-fondo) 2P%)`, y entre 51 y 99 `color-mix(in oklab, var(--color-pendiente-fondo), var(--color-rango-alto) 2(P−50)%)`. Ningún valor hexadecimal entra a los componentes.
- La luminosidad sube de forma monótona hacia el centro en cada brazo, y `tinta` conserva al menos 7 a 1 en toda la escala (8,59 a 1 sobre coral, el peor caso, y 14,42 a 1 en el centro). `tests/spec011/tokens_de_rango.test.ts` recorre las 101 posiciones con la mezcla de oklab y lo comprueba.
- El color no dice si la sección cumple la meta. Eso lo dice el texto «En la meta» o «Debajo de la meta» de la misma fila (FR-011, «la meta absoluta conserva su texto»).

## 4. Piezas por su nombre

| Pieza | Nombre | Archivo | Regla |
| --- | --- | --- | --- |
| Título | `Titulo` | `src/componentes/Titulo.tsx`, reutilizado | Recibe el foco al montarse |
| Selector de curso | `SelectorDeCurso`, select nativo con label visible | `src/pantallas/ResumenCurso.tsx`, se exporta | Aparece solo con más de un curso, como en P8 |
| Selector de profesor | `SelectorDeProfesor`, select nativo con label visible «Profesor» | `src/componentes/SelectorDeProfesor.tsx`, nuevo, compartido con P10 | Sección 4.1 |
| Franja provisional | `Franja`, inline banner de aviso | `src/pantallas/ResumenCurso.tsx`, se exporta | Su texto empieza con «Cifras provisionales.» y no cambia |
| Gráfico de área | `GraficoDeArea`, area chart en SVG | `src/componentes/Graficos.tsx`, nuevo | Sección 5.1 |
| Gráfico de barras | `GraficoDeBarras`, grouped bar chart en SVG con etiquetas directas | `src/componentes/Graficos.tsx`, nuevo | Sección 5.2 |
| Leyenda de series | `LeyendaDeSeries`, legend con muestras dibujadas y texto | `src/componentes/Graficos.tsx`, nuevo | Sección 5.3 |
| Lista de periodos | Stacked list (`ol`) de filas de periodo | `src/pantallas/EvolucionCurso.tsx`, nuevo | Sección 6.1 |
| Secciones de un periodo | Disclosure nativo, `details` y `summary` (accordion de apertura múltiple) | `src/pantallas/EvolucionCurso.tsx` | Sección 6.2 |
| Tabla de secciones | `TablaPorRango`, data table con región desplazable con nombre | `src/componentes/TablaPorRango.tsx`, nuevo, compartido con P10 | Sección 6.3 |
| Leyenda del rango | `LeyendaDelRango`, legend de una muestra en degradado y texto | `src/componentes/TablaPorRango.tsx` | Sección 6.3 |
| Espera | `Espera`, loading state por texto con `role="status"` | `src/componentes/Espera.tsx`, reutilizado | Sección 7 |
| Mensaje | `Mensaje tipo="error"`, inline alert con `role="alert"` | `src/componentes/Mensaje.tsx`, reutilizado | Sección 7 |
| Estado vacío | Empty state, párrafo con `rounded-tarjeta border border-dashed border-borde-campo bg-superficie p-tarjeta font-medium` | El mismo de P8 | Sección 7 |

Ayudas de servicio, sin recalcular cifras (BR-RESULTADOS-11):

- `src/servicios/formato.ts` suma `enumerar(lista)`, que da «A», «A y B» o «A, B y C», para los profesores de una sección y los PI de P10.
- `src/servicios/evolucion.ts`, nuevo, con `ordenDescendente(elementos, valor)` (nulos al final y desempate por periodo `AAAA-C` ascendente, que como texto ya ordena bien) y `posicionEnRango(valor, visibles)`, que devuelve `null` para un nulo, `"neutro"` si el mínimo y el máximo coinciden y un entero de 0 a 100 en otro caso.
- Se mueven a `formato.ts` y se exportan `alumnos(n)`, `estadoDelCurso(curso, meta)` y `estadoDeLaSeccion(enMeta)` de `ResumenCurso.tsx`, para que P8, P9 y P10 escriban las mismas frases. Las pruebas de P8 cuidan que nada cambie.
- `src/servicios/rotulos.ts` suma `ROTULO_EVOLUCION = "Evolución del curso"`.

### 4.1 `SelectorDeProfesor`

- Select nativo, no un combobox propio, porque el teclado y el lector de pantalla ya funcionan y la lista es corta.
- Label visible «Profesor» encima del select a 375 px y a la izquierda desde 640 px, con las mismas clases del select de `SelectorDeCurso` (`min-h-10 rounded-sm border border-borde-campo bg-superficie px-2 py-1 text-tinta` y el anillo de `foco`).
- Primera opción «Todos», con valor vacío, que omite el parámetro `profesor` (contrato, sección 17.2). Después, los nombres de `profesores` de la raíz en el orden de la respuesta, que ya es alfabético. El Front no los reordena.
- `w-full sm:w-auto sm:max-w-md`, para que un nombre de 120 caracteres no ensanche la página a 375 px.
- Las opciones se guardan en un estado propio de la pantalla y no se borran mientras llega la respuesta filtrada, así que el select no se desmonta y el foco no se pierde. La raíz ya trae las opciones previas al filtro (FR-010).
- Si `profesores` llega vacío, el selector no se muestra, porque «Todos» sería la única opción.
- Al cambiar de valor, la pantalla vuelve a pedir la ruta 23 con o sin `profesor` y reemplaza gráficos y lista con la respuesta nueva.

## 5. Gráficos (FR-011, AD-109 y J-114)

Reglas comunes de `Graficos.tsx`:

- Cada gráfico es un `figure` con su `figcaption` visible arriba: el título en `text-sm font-semibold text-tinta` y, debajo, el orden en `text-sm text-tinta-suave`.
- El SVG lleva `aria-hidden="true"` y `focusable="false"`. Su equivalente de texto es una lista `sr-only` dentro del mismo `figure`, en el orden del dibujo, y además la lista de periodos de la sección 6 escribe todas las cifras a la vista (MASTER, «un gráfico siempre con su tabla o texto equivalente»).
- Eje x categórico, no temporal: los periodos van en el orden de valor de AD-109 y no en orden cronológico. El `figcaption` lo dice para que nadie lea una tendencia.
- Cada categoría mide 88 px. El ancho del SVG es `48 + 88 × periodos`, sin estirarse ni deformar el texto. Con tres periodos mide 312 px y cabe en los 343 px útiles de 375 px. Si no cabe, el SVG va dentro de una región desplazable con nombre (`role="region"`, `aria-label`, `tabIndex={0}`, `overflow-x-auto`, el mismo patrón de `TablaDeSecciones` de P8) y la página no se desplaza.
- El texto del SVG hereda `font-sans`, mide 14 px y usa `fill="var(--color-tinta)"` para los valores (peso 600) y `var(--color-tinta-suave)` para los periodos.
- Sin animación de entrada, sin tooltip y sin hover. Todo valor ya está escrito (MASTER, `--motion` 2 de 10).
- Con `forced-colors: active`, las series se distinguen por su forma y no por su color (sección 5.2), y la línea del área y los bordes usan `CanvasText`.
- Ningún nulo se dibuja como 0 (MASTER, sección 5).

### 5.1 `GraficoDeArea`, promedio de calificación por periodo

| Aspecto | Regla |
| --- | --- |
| `figcaption` | «Promedio de calificación por periodo» y «Periodos ordenados de mayor a menor promedio.» |
| Orden | `promedio_nivel` del curso descendente, nulos al final y año y ciclo ascendente como desempate (AD-109) |
| Eje y | De 1 a 4, las líneas de rejilla en 1, 2, 3 y 4 en `linea` y sus rótulos «1» a «4» en `tinta-suave` a la izquierda. El área baja hasta la línea de 1 |
| Área | Relleno `dato` con `fill-opacity` 0,12 y borde superior de 2 px en `dato` |
| Puntos | Círculos de radio 4 en `dato` con 2 px de borde `superficie` |
| Valor | Encima de cada punto, «3,07» con `promedio()` de `formato.ts` |
| Rótulo de categoría | Debajo del eje, «2026-1» |
| Nulo | Sin punto, sin área sobre esa categoría y el texto «Sin dato» en `tinta-suave` en lugar del valor. Como los nulos van al final, el hueco queda a la derecha del último punto (FR-011, «Un periodo con promedio nulo deja un hueco en el área») |
| Un solo periodo con dato | Solo el punto y su valor, sin área, porque un área de un punto no dice nada |
| Lista `sr-only` | «2026-1, promedio 3,07 de 4», o «2025-1, sin promedio» |

Con las cifras de la demostración el área escribe 3,07, 2,75 y 2,70, en ese orden (escenario «P9 dibuja el área…»).

### 5.2 `GraficoDeBarras`, alumnos aprobados y desaprobados por periodo

| Aspecto | Regla |
| --- | --- |
| `figcaption` | «Alumnos aprobados y desaprobados por periodo» y «Periodos ordenados de mayor a menor número de aprobados.» |
| Orden | `curso.logrados` descendente, nulos al final y año y ciclo ascendente (AD-109). Cuenta como nulo un periodo con `calificados` 0, `nivel_esperado` nulo o `logrados` nulo |
| Barras | Dos barras verticales de 28 px por periodo con 4 px entre ellas. Aprobados, relleno sólido `dato`. Desaprobados, relleno `superficie` con borde de 2 px en `TRAMOS.debajo`, así que la serie se distingue por la forma también en escala de grises y con colores forzados |
| Altura | Proporcional a la cifra entre 0 y el mayor conteo del gráfico, sobre una línea base de 1 px en `borde-campo`. Sin eje y, porque cada barra lleva su cifra |
| Valor | Encima de cada barra, «12» y «3». Una barra de 0 se dibuja como la línea base sola con su «0» encima, porque 0 desaprobados es un dato y no un nulo |
| Nulo | Sin barras, con «Sin carga publicada» (`conteo_secciones.publicadas` 0), «Sin calificados» o «Sin nivel esperado» en `tinta-suave` sobre la línea base |
| Origen de las cifras | `curso.logrados` y `curso.desaprobados` de la ruta 23, sin restar en el Front (FR-011) |
| Lista `sr-only` | «2026-1, 12 aprobados y 3 desaprobados», o «2025-1, sin carga publicada» |

Con la demostración escribe 12 y 3, 8 y 4 y 6 y 4, en ese orden.

### 5.3 `LeyendaDeSeries`

Debajo del gráfico de barras, una `ul` en `text-sm text-tinta-suave` con dos ítems, cada uno con una muestra de 12 px dibujada como la barra que nombra (sólida `dato` y hueca con borde `TRAMOS.debajo`) y su texto:

- «Aprobados, en el nivel esperado o superior»
- «Desaprobados, debajo del nivel esperado»

El área no lleva leyenda, porque tiene una sola serie y su `figcaption` la nombra.

## 6. Periodos y secciones

### 6.1 Stacked list de periodos

Una `ol` con `aria-label="Periodos del PI 6.1, de mayor a menor porcentaje"`, en el orden de la respuesta (FR-003, porcentaje del curso descendente), sin reordenar. Cada `li` lleva `border-b border-linea py-4` y contiene, en este orden de lectura:

1. `h3` con el periodo, «2025-2», en `font-titulo font-semibold text-tinta`.
2. Una `ul` con las frases de P8 y sus mismas clases (`CifrasDelCursoBloque`):
   - «8 de 12 alumnos en el nivel esperado o superior (66,7 %)», en `font-semibold text-tinta`.
   - «Promedio de calificación 2,75 de 4».
   - «1 de 3 secciones publicadas en la meta» (con «1 de 1 sección publicada en la meta» en singular).
   - «1 sección sin carga publicada», solo si `total − publicadas` es mayor que 0.
   - «1 alumno sin evidencia, que no entra en el porcentaje ni en el promedio», solo si hay, en `text-sm text-tinta-suave`.
3. La línea de estado con `estadoDelCurso`, «Debajo de la meta, meta 80 %», o «Sin meta definida» si `meta_pct` o `en_meta` es nulo, en `text-sm font-medium text-tinta`.
4. «Nivel esperado 3 de 4», en `text-sm text-tinta-suave`.
5. El disclosure de las secciones (sección 6.2).

Un periodo con `conteo_secciones.publicadas` 0 escribe solo «Sin carga publicada» en lugar de las frases y del estado, sin porcentaje, sin punto en el área y sin barras (escenario «Un periodo sin cargas publicadas no dibuja una barra de 0 %»). Con cargas publicadas y `calificados` 0 escribe «Las cargas publicadas no tienen estudiantes calificados.», la frase de P8. Con `pct_sobre_calificados` nulo y calificados, «Sin nivel esperado definido».

Cada fila no lleva barra propia. La cifra ya está escrita y las dos gráficas ya la dibujan.

### 6.2 Disclosure de las secciones

- `details` y `summary` nativos, cerrados al cargar, varios abiertos a la vez. El `summary` dice «Secciones de 2025-2 (3)» con el número de `secciones`.
- El `summary` mide al menos 40 px de alto, lleva `text-sm font-semibold text-tinta`, el anillo de `foco` con `focus-visible` y un signo dibujado con CSS a su izquierda (más cerrado, menos abierto, `aria-hidden`), y oculta el triángulo del navegador con `list-none` y `[&::-webkit-details-marker]:hidden`.
- Abierto, muestra la `TablaPorRango` del periodo.

### 6.3 `TablaPorRango`

Data table dentro de una región desplazable con nombre, con el patrón de `TablaDeSecciones` de P8: `role="region"`, `aria-label="Secciones de 2025-2 del PI 6.1"`, `tabIndex={0}`, `overflow-x-auto rounded-tarjeta border border-linea bg-superficie` y el anillo de `foco`. La cabecera tiene fondo `pendiente-fondo` y borde inferior `borde-campo`, y las filas se separan con `border-b border-linea`, como en P8.

Encima de la tabla, dentro del disclosure, una nota `text-sm text-tinta-suave`: «Meta 80 %.» con `meta()` de `formato.ts`, u omitida si `meta_pct` es nulo.

| Columna | Contenido | Nulo |
| --- | --- | --- |
| Sección | `numero`, como `th scope="row"` | No aplica |
| Profesor | `enumerar(profesores)`, con salto de línea libre y `min-w-40` | «Sin profesor asignado» en `tinta-suave` |
| Aprobados | «4 de 5 alumnos» con `fraccion()`; si `sin_evidencia` es mayor que 0, debajo «1 sin evidencia» en `text-xs text-tinta-suave`, como en P8 | Ver abajo |
| Promedio | «3,20» con `promedio()` | «Sin dato» |
| Porcentaje | «80,0 %» con `porcentaje()`, `font-semibold text-tinta`, con el fondo del rango en la celda | Sin fondo |
| Estado | `estadoDeLaSeccion`, «En la meta», «Debajo de la meta» o «Sin meta definida» | Ver abajo |

- Orden: el de la respuesta, que ya es porcentaje descendente con nulos al final y número ascendente (FR-003). El Front no reordena.
- Cada cifra de una sección publicada se escribe según su propia disponibilidad: sin nivel esperado, «Aprobados» dice «Sin nivel esperado» y «Porcentaje» «Sin porcentaje», pero el promedio y el estado siguen a la vista si existen. Solo una sección sin ninguna cifra ni calificados usa la celda de `colSpan={4}` con los textos de abajo.
- Una sección `SIN_CARGA` escribe el número, el profesor (o «Sin profesor asignado») y, en una celda con `colSpan={4}`, «Sin carga publicada», sin fondo de rango. Una sección publicada sin calificados reutiliza los textos de `FilaDeSeccion` de P8 («Sin nivel esperado, sin porcentaje» o «Sin calificaciones (N sin evidencia)»).
- Fondo del rango: `posicionEnRango` sobre los porcentajes no nulos de esa tabla, después del filtro. El mínimo usa `var(--color-rango-bajo)`, el máximo `var(--color-rango-alto)`, el intermedio la mezcla en oklab por tramos de arriba y un solo valor (o todos iguales) `bg-pendiente-fondo`. Con la demostración, en 2025-2 el 80,0 % toma el extremo superior y el 33,3 % el inferior, y en 2026-1 el mismo 80,0 % queda hacia el centro, casi neutro (escenario «El detalle de un periodo ordena…»).
- `data-rango` en la celda del porcentaje con `bajo`, `alto`, `neutro`, `ninguno` o el entero, para que Vitest compruebe el color sin leer estilos calculados.

`LeyendaDelRango`, una sola vez antes del primer PI: una muestra de 48 por 12 px con `linear-gradient(to right, var(--color-rango-bajo), var(--color-rango-alto))`, `aria-hidden`, y el texto `text-sm text-tinta-suave` «Color del porcentaje en cada tabla de secciones: coral el menor y verde azulado el mayor. No indica la meta.».

## 7. Estados y textos exactos

| Estado | Qué se ve | Texto |
| --- | --- | --- |
| Carga inicial | `Espera` en lugar de gráficos y lista | «Cargando la evolución del curso…» |
| Carga tras elegir profesor o curso | La filter bar sigue igual y con el foco donde estaba. Gráficos y lista se reemplazan por `Espera` | «Cargando la evolución del curso…» |
| Respuesta tras un cambio de filtro | Un párrafo `role="status"` `sr-only` que existe desde el primer dibujo | «Cifras actualizadas para Todos.» o «Cifras actualizadas para Profesor Inventado Setecientos Uno.» |
| Sin periodo en la cabecera | Empty state | «Elija un periodo para ver la evolución del curso.» |
| Sin cursos en la ruta 21 y sin curso en el fragmento | Empty state | «No hay cursos con plan de medición en este periodo para su cuenta.», el de P8 |
| `indicadores` vacío con «Todos» | Empty state | «No hay cifras de este curso en los periodos de su cuenta.» |
| `indicadores` vacío con un profesor | Empty state, y el selector sigue visible para volver a «Todos» | «No hay cifras de este curso para el profesor elegido.» |
| 422 | `Mensaje tipo="error"` con el `detail` sin reescribir | «La asignatura no tiene la forma de un código de 4 o 6 cifras.» o «El nombre del profesor no es válido.» (contrato, sección 17.6) |
| 403 | `Mensaje tipo="error"` con el `detail` | «Esta página es de la Coordinación.» (contrato, sección 17.1). El profesor no llega a P9 por el menú ni por el fragmento, así que solo se ve si la sesión cambia de rol |
| Sin red o respuesta que no es JSON | `Mensaje tipo="error"` | «El servicio no respondió. Intente de nuevo.» |
| 401 | Lo resuelve `alSesionVencida` de `api.ts`, como en el resto | Sin texto propio |
| Error de la ruta 21 con curso en el fragmento | P9 sigue sin selector «Curso», como P8 | Sin texto |

El error no borra la filter bar. Con un 422 del filtro, el usuario vuelve a «Todos» sin recargar.

## 8. Navegación

- Menú: «Evolución del curso» después de «Resumen del curso», solo con `rol` COORDINADOR, con `aria-current` como los demás botones del menú.
- Fragmento `#/evolucion?asignatura=CODIGO`, con la expresión `/^#\/evolucion(?:\?asignatura=([0-9]{1,12}))?$/` de `RUTA_RESUMEN`. P9 se monta con `key` por asignatura. El profesor que abre el fragmento va a su pantalla de llegada.
- P8: un `botonSecundario` «Ver la evolución del curso» debajo de la línea del curso y antes del bloque del R-18, en su propia línea, sin icono.
- P7: el mismo botón «Ver la evolución del curso» al lado de «Ver el resumen del curso» en la cabecera de cada curso, en el mismo `flex-wrap`, con `aria-describedby` al título del curso como su vecino.
- «Atrás» del navegador vuelve a la pantalla de origen, porque `ir()` de `App.tsx` ya empuja el historial.
- El selector «Curso» cambia el fragmento con `alCambiarCurso`, como P8.

## 9. 375 px, teclado y lector de pantalla

- A 375 px la página no se desplaza a lo ancho. Gráficos con más de tres periodos y tablas se desplazan dentro de sus regiones con nombre.
- Todo control mide al menos 24 px (prueba `controlesDe24` de `e2e/visual.spec.ts`) y los propios de P9 llegan a 40 px.
- Orden de tabulación: «Curso», «Profesor», la región de cada gráfico que desborda, cada `summary` y cada región de tabla, igual al orden visual.
- Los `h2` por PI y `h3` por periodo dan los saltos por encabezado.
- Con `prefers-reduced-motion: reduce` nada se anima. El único movimiento es el pulso de `Espera`, que ya respeta `motion-safe`.
- Con `forced-colors: active`, las barras huecas y sólidas siguen distintas, el área conserva su borde y el texto del estado dice la meta.

## 10. Lo que no se hace

- Tres stat cards en fila con el porcentaje del último periodo, el cliché de tablero.
- Un gráfico de líneas cronológico en lugar del orden por valor de AD-109.
- Tooltips como única forma de leer un valor.
- Una biblioteca de gráficos (J-114) o un canvas.
- Colores nuevos fuera de `rango-bajo` y `rango-alto`, degradados fuera de la leyenda del rango, sombras o iconos decorativos.
- Distinguir aprobados y desaprobados solo por el color.
- Reordenar en el Front lo que la API ya ordena (periodos de la lista y secciones), o recalcular porcentajes, promedios o desaprobados.
- Mostrar nombres de docentes fuera de la columna «Profesor» y del selector (SC-004).

## 11. Dudas abiertas

Lo que la spec 011 no resuelve y esta página fija con un valor provisional.

1. **Eje x por valor.** AD-109 ordena el área por promedio y las barras por aprobados, así que las dos gráficas de un mismo PI ponen los periodos en órdenes distintos y ninguna se lee como tendencia. La página lo dice en cada `figcaption`. Si la coordinación pide leer la evolución en el tiempo, hace falta cambiar AD-109.
2. **Área con menos de cuatro puntos.** La guía de gráficos de `ui-ux-pro-max` sugiere no usar área con menos de cuatro puntos, y la demostración tiene tres periodos. Se respeta FR-011, que pide el área, y un solo periodo con dato se dibuja como punto.
3. **Una franja por pantalla.** P8 pone una franja por PI y el MASTER.md pide una por pantalla. P9 sigue al MASTER.md con una sola, porque FR-011 la pide «si alguna cifra de la respuesta es provisional».
4. **D-59.** Si Claudia León pide otra cosa que el curso y sus secciones por periodo, esta página cambia.
