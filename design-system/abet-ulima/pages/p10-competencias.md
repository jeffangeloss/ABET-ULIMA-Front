# P10 «Competencias por estadío», override del MASTER.md

> **Estado al 2026-12-08.** Diseño previo a T042, T043, T044 y T045 de la spec 011 del Back (`specs/011-historico-y-competencias/`), hecho con `ui-con-nombre` y `ui-ux-pro-max` sobre `design-system/abet-ulima/MASTER.md`. Las reglas de esta página mandan sobre las del MASTER.md solo en P10. Los gráficos (`GraficoDeArea`, `GraficoDeBarras`, `LeyendaDeSeries`), la `TablaPorRango` con su `LeyendaDelRango`, el `SelectorDeProfesor`, los tokens `rango-bajo` y `rango-alto` y las ayudas de servicio se definen en `p9-evolucion.md` y aquí solo se dice en qué cambian.

## 1. Qué justifica la pantalla

| Fuente | Qué pide |
| --- | --- |
| US-103 y `pantalla_competencias.feature` | Matriz de competencia por estadío con la cifra escrita, fila con SO y PI, detalle por celda con asignatura, sección, profesor y PI, celdas sin medición sin barra, filas sin SO, rótulo «mediciones», franja, carrera sin mapeo, coordinación del curso, menú de alcance CARRERA, 375 px y teclado |
| US-104 | Selector «Competencia», gráficos por estadío y tabla de valores por periodo |
| FR-011 | «Profesor» con «Todos» compartido, área del promedio, barras al 100 % de mediciones, barras de secciones en la meta y debajo de la meta, tabla por rango con la asignatura |
| AD-109 | Área por promedio descendente, barras de mediciones por logradas descendentes, barras de secciones por secciones en la meta descendentes, tabla por porcentaje descendente |
| D-32, D-38 y D-60 | Unidad «mediciones» provisional, un solo nivel esperado por celda, Industrial sin mapeo |
| Contrato, secciones 17.4 a 17.6 | Rutas 24 y 25, lista cerrada, nulos, mensajes 422 |

## 2. Layout

**Single-column report layout** en la columna `max-w-3xl`, con un **master-detail** vertical: la matriz arriba y el detalle de la celda elegida debajo, no en un panel lateral, porque la columna mide 768 px y a 375 px no hay lado. De arriba abajo:

1. `Titulo` con «Competencias por estadío».
2. **Línea de la carrera**, `text-sm text-tinta-suave`: «AMB Ingeniería Ambiental, periodo 2026-2». Sin nombre, solo el código.
3. **Nota de la unidad**, `text-sm text-tinta-suave`: «Cada medición es el nivel de un estudiante en un PI.».
4. **Filter bar** con el `SelectorDeProfesor`.
5. **Franja provisional**, una por pantalla, si la ruta 24 o la 25 trae alguna celda provisional.
6. `h2` «Matriz de competencias» y la **matriz** (sección 5).
7. **Panel de detalle** de la celda elegida (sección 6), solo si hay una elegida.
8. `h2` «Evolución de una competencia», el selector «Competencia» y los **small multiples** por estadío con su **tabla de valores** (sección 7).

## 3. Tokens que usa

Los de `p9-evolucion.md`, sección 3, y además:

| Uso | Token o constante | Par verificado |
| --- | --- | --- |
| Barra de cada celda de la matriz, en la meta y debajo | `COLORES.enMeta` (#047857) y `COLORES.debajo` (#b45309) de `MisLogros.tsx`, con `LineaDeMeta` en `COLORES.meta`, como la barra de sección de P8 | 5,48 y 5,02 a 1 sobre `superficie` |
| Barras de secciones en la meta y debajo de la meta | Las mismas `COLORES.enMeta` (sólida) y `COLORES.debajo` (hueca con borde de 2 px). Entre sí dan 1,09 a 1, así que la forma, la cifra y la leyenda llevan la diferencia | Ídem |
| Barra al 100 % de mediciones | `dato` (logradas) y `TRAMOS.debajo` (desaprobadas), con 2 px de `superficie` entre los tramos, como `BarraDelCurso` de P8 | 10,36 y 4,76 a 1 |
| Celda elegida de la matriz | Anillo interior de 2 px en `tinta` (`ring-2 ring-inset ring-tinta`) | `tinta` sobre `superficie` ya está en `paresDeComponente` |
| Hover de una celda | `bg-papel`, como `botonSecundario` | `tinta` sobre `papel` |

La matriz no lleva el fondo del rango. Solo lo llevan las tablas de detalle (escenario «P10 ordena y colorea el detalle sin reordenar la matriz»).

## 4. Piezas por su nombre

| Pieza | Nombre | Archivo | Regla |
| --- | --- | --- | --- |
| Pantalla | P10 | `src/pantallas/Competencias.tsx`, nuevo | |
| Selector de profesor | `SelectorDeProfesor` | `src/componentes/SelectorDeProfesor.tsx`, de P9 | Sección 4.1 |
| Selector de competencia | `SelectorDeCompetencia`, select nativo con label visible «Competencia» | En `Competencias.tsx` | Sección 7.1 |
| Matriz | Data table con encabezados de fila y de columna, dentro de una región desplazable con nombre «Matriz de competencias» | En `Competencias.tsx` | Sección 5 |
| Celda con secciones | Toggle button (disclosure) con `aria-expanded` y `aria-controls` | En `Competencias.tsx` | Sección 5.2 |
| Barra de la celda | Bullet bar de HTML con `aria-hidden` y la línea de la meta, la de `BarraDeLaSeccion` de P8 | Se extrae de `ResumenCurso.tsx` o se repite con sus mismas clases | Sección 5.2 |
| Detalle | Panel de detalle con `h3` enfocable, lista de cifras, lista de PI y `TablaPorRango` con la columna «Asignatura» | En `Competencias.tsx` y `TablaPorRango.tsx` | Sección 6 |
| Gráfico de área | `GraficoDeArea` | `Graficos.tsx` | Sección 7.2 |
| Barra al 100 % | `BarraAlCien`, stacked bar horizontal en SVG, una por periodo | `Graficos.tsx`, nuevo | Sección 7.2 |
| Barras de secciones | `GraficoDeBarras` con la serie hueca en `COLORES.debajo` | `Graficos.tsx` | Sección 7.2 |
| Tabla de valores | Data table con región desplazable con nombre | En `Competencias.tsx` | Sección 7.3 |
| Franja, Espera, Mensaje y empty state | Los de P9 | | Sección 8 |

`src/servicios/rotulos.ts` suma `ROTULO_COMPETENCIAS = "Competencias por estadío"`.

### 4.1 Un solo «Profesor» para las rutas 24 y 25

- Un solo `SelectorDeProfesor` filtra la matriz, el detalle y la evolución (FR-011, escenario «P10 aplica el mismo filtro de profesor a las rutas 24 y 25»). Al cambiarlo, P10 pide la ruta 24 y, si hay competencia elegida, la 25, las dos con el mismo `profesor` o las dos sin él con «Todos».
- El estado de P10 se mueve por transiciones explícitas: una función pura `transicion(estado, accion)` que termina siempre en `claves` y después en `cerrarAviso`. Las **elecciones** son `profesor` («» es «Todos») y `competencia` («» es ninguna), y solo las cambian el usuario o una normalización dentro de una transición. Las **props vistas** son `periodo` y `deCurso`, y se aplican en el mismo dibujo si cambian. Ninguna clave de petición se deriva en el dibujo de las listas que traen las respuestas.
- Cada ruta tiene un **token** y una **clave**. La clave de la ruta 24 es `{periodo, profesor}` y es null si no aplica (sin periodo o con `deCurso`). La de la ruta 25 es `{competencia, profesor}` y es null sin competencia, sin periodo o con `deCurso`. `claves` las recalcula en cada transición y, en cada ruta cuya clave cambió por valor, sube el token, retira su resultado y su error y vacía el aviso; se ve la `Espera` de P9. Cambiar solo la competencia no retira la matriz. Con la clave null el efecto no pide nada. Una respuesta con otro token no cambia nada.
- Las **listas confirmadas** (`opciones24` con su periodo, `selector` y `opciones25` con su competencia) solo las cambia un 200 vigente. Un 500 no toca las elecciones ni las listas: se conserva el profesor, se conserva la competencia y la ruta 25 de la elección vigente sigue con su clave. Un 200 de la ruta 24 quita primero la competencia si el selector ya no la ofrece y después normaliza el profesor. Quitar la competencia normaliza el profesor contra la ruta 24. Elegir una competencia no normaliza nada hasta el 200 de su ruta 25.
- **El profesor se normaliza a «Todos» solo si están confirmadas todas las listas del contexto vigente**: la de la ruta 24 del periodo vigente y, con competencia, la de la ruta 25 de esa competencia. Si falta alguna, decide el 200 de la ruta que falta, y si esa ruta termina en error el profesor se queda. Las listas de un contexto anterior pueden seguir dibujándose mientras recargan, pero nunca sirven para normalizar. Elegir el mismo profesor no hace nada.
- Por qué la normalización no espera al token vigente de la otra ruta: las listas `profesores` de las rutas 24 y 25 no dependen del filtro (la raíz `profesores` de la 24 «reúne las opciones visibles antes del filtro», contrato línea 1114, y `_leer_competencias` del Back la arma con `profesores_por_seccion` del plan sin el argumento `profesor`). La 24 `{periodo, X}` traería la misma lista que la 24 `{periodo, Todos}`, así que la lista confirmada del periodo y la de la competencia vigentes valen para cualquier filtro, aunque la 24 del token vigente haya fallado o siga pendiente. Al pasar a «Todos» el error de esa 24 se retira porque ya no es del contexto vigente.
- Foco: `SelectorDeProfesor` (compartido con P9) no dibuja nada sin opciones. Si «Profesor» deja de dibujarse mientras tiene el foco, porque una normalización a «Todos» dejó la lista vacía, P10 pasa el foco al select «Competencia» en lugar de dejarlo caer al `body`. Lo hace con un `useLayoutEffect` que, cuando la lista queda vacía, comprueba si el último elemento enfocado estaba dentro de «Profesor» y ya no está conectado (no usa `onBlur`, que los navegadores no disparan igual al quitar un elemento enfocado). Con el foco en otro control no se mueve. Si el foco sale de «Profesor» a una zona no enfocable, cae al `body` sin `focusin`: un listener `focusout` del documento, cuando el elemento que pierde el foco está dentro de «Profesor», programa una comprobación con `setTimeout(0)` que, si el elemento sigue conectado y el foco activo no está dentro de «Profesor», olvida el último foco; así un 200 vacío posterior no lleva el foco a «Competencia» y el foco sigue en el `body`. La comprobación es diferida porque algunos navegadores disparan `focusout` también al quitar un elemento enfocado: el efecto del commit de React corre antes, restaura el foco y la comprobación, con el elemento ya desconectado, no hace nada. El listener y los temporizadores se limpian al desmontar. No cambia nada visual.
- «Cifras actualizadas para …» se arma al elegir un profesor distinto o al normalizarlo, y se anuncia cuando terminan todas las rutas que tienen clave y ninguna falló. Con algún error se desarma sin anunciar, y sin ninguna clave (sin periodo o con `deCurso`) no hay resultado visible y no se anuncia nada.
- La sección «Evolución de una competencia» se ve con clave de la ruta 24, sin error de la ruta 24 y con selector confirmado: mientras la 24 recarga la mantiene el selector confirmado, y un 500 de la 24 la oculta sin vaciar el selector.
- Los dos efectos dependen solo de su token, piden con la clave de ese token y devuelven su limpieza (`vigente`). En desarrollo StrictMode ejecuta cada efecto dos veces y solo cuenta la respuesta de la segunda. Cada resultado es exclusivo: un 200 deja el error en nulo y un 500 deja el resultado en nulo.
- `tests/spec011/revision_secuencias.test.tsx` es el oráculo independiente: un modelo escrito a partir de estas reglas recorre secuencias con respuestas diferidas y comprueba, con la marca ‹n› de cada llamada, que lo visible es del token vigente, que no queda un error viejo y que el éxito solo se anuncia con las rutas vigentes terminadas sin errores.
- Opciones: la unión sin repetidos y en orden alfabético (`localeCompare` con `"es"`) de `profesores` de la ruta 24 y de la ruta 25. FR-010 da a la 24 las opciones del periodo y a la 25 las de la competencia en todos sus periodos, así que un docente que solo dictó en 2024-2 aparece en la 25 y no en la 24. Con la unión, nada que la evolución pueda filtrar queda fuera del selector. Si el profesor elegido no figura en la unión, también se ofrece, así que el selector nunca queda en blanco. Elegirlo deja la matriz con celdas sin mediciones, que es la respuesta correcta de la ruta 24.

## 5. Matriz de competencias

### 5.1 Estructura

Una `table` con `aria-label="Competencias por estadío de 2026-2"`, dentro de la región `role="region"`, `aria-label="Matriz de competencias"`, `tabIndex={0}`, `overflow-x-auto rounded-tarjeta border border-linea bg-superficie` y el anillo de `foco`.

- Cabecera con fondo `pendiente-fondo`: una celda vacía «Competencia» y tres `th scope="col"` con «INICIAL», «REFUERZO» y «LOGRADO», el valor de `estadio` tal como llega.
- Una fila por competencia, en el orden de la respuesta (G1 a G8 y E1 a E3, FR-006). El Front no reordena filas ni columnas.
- Encabezado de fila `th scope="row"` de 176 px, con dos líneas:
  - «G4 · SO 5 · PI 5.1, 5.2 y 5.3», en `font-semibold text-tinta`, con `enumerar()` de los `pis` de la competencia. Sin PI en el periodo queda «G4 · SO 5».
  - El `nombre` de la competencia en `text-sm text-tinta-suave`.
- Competencia sin SO (`so` nulo): el encabezado dice solo «G1» y su nombre, y una celda con `colSpan={3}` dice «Sin SO asociado» en `tinta-suave`, sin cifra ni botón.
- Las celdas tienen `min-w-44`, `p-3` y `align-top`. Con tres estadíos la tabla mide unos 704 px y cabe en los 734 px de la región a 1100 px, sin cortar LOGRADO, y a 375 px se desplaza dentro de su región y la página no (escenario de 375 px de P10).

### 5.2 Celda

| Caso | Contenido | Interacción |
| --- | --- | --- |
| Con mediciones (`calificados` mayor que 0 y porcentaje no nulo) | 1. «12 de 15 mediciones en el nivel esperado o superior (80,0 %)» en `text-sm font-medium text-tinta`. 2. La barra de la celda con su línea de meta, coloreada por `en_meta`. 3. «En la meta», «Debajo de la meta» o «Sin meta definida» en `text-sm font-semibold text-tinta` | Toggle button que abre el detalle |
| Con secciones y sin mediciones (`conteo_secciones.total` mayor que 0 y `calificados` 0), como E2 en REFUERZO | «Sin medición en el periodo» y debajo «2 secciones sin carga publicada» en `text-sm text-tinta-suave`. Sin barra ni porcentaje | Toggle button, porque el detalle lista esas secciones |
| Sin secciones (`conteo_secciones.total` 0), como G3 en REFUERZO | «Sin medición en el periodo» en `text-sm text-tinta-suave`. Sin barra ni porcentaje | Ninguna, es texto |
| Con mediciones y sin nivel esperado | «Sin nivel esperado definido» en lugar de la frase, sin barra | Toggle button |

El toggle button ocupa toda la celda (`block w-full text-left`), tiene `aria-expanded`, `aria-controls` hacia el panel de detalle solo mientras está abierta (cerrada, el panel no existe y el atributo no se escribe) y un prefijo `sr-only` «Ver el detalle de G4 en REFUERZO: », de modo que su nombre accesible empieza con la acción y sigue con la cifra. Dentro solo lleva `span` con `block`, nunca `div`. Hover `bg-papel`, foco con el anillo de `foco` y, si está abierta, el anillo interior de 2 px en `tinta`. Una sola celda abierta a la vez. Pulsar la celda abierta la cierra.

La palabra «alumnos» no aparece en ninguna celda ni en el detalle (escenario «P10 rotula mediciones…»).

## 6. Panel de detalle

Una `section` con `id` fijo, `aria-labelledby` a su `h3` y `mt-5`, debajo de la región de la matriz. Al abrirse, el foco pasa a su `h3` (`tabIndex={-1}`) y la página lo trae a la vista con `scrollIntoView({ block: "nearest" })`, sin desplazamiento suave si `prefers-reduced-motion` lo pide. Al cerrarse con «Cerrar el detalle» o pulsando de nuevo la celda, el foco vuelve a la celda que lo abrió.

Contenido, en orden de lectura:

1. `h3` «G4 en REFUERZO, 2026-2», en `font-titulo text-seccion font-semibold`.
2. Una `ul` con las frases de P8 en unidad de mediciones:
   - «12 de 15 mediciones en el nivel esperado o superior (80,0 %)», o «Sin medición en el periodo».
   - «Promedio de calificación 3,07 de 4», si no es nulo.
   - «1 de 1 sección publicada en la meta», con el plural «secciones publicadas».
   - «5 secciones sin carga publicada», con `total − publicadas`, solo si es mayor que 0.
   - «N mediciones sin evidencia, que no entran en el porcentaje ni en el promedio», solo si `sin_evidencia` es mayor que 0, en `text-sm text-tinta-suave`.
3. «Debajo de la meta, meta 80 %» o su variante, con `estadoDelCurso`, y «Nivel esperado 3 de 4».
4. `h4` «Indicadores de la celda» (`text-sm font-semibold text-tinta-suave`) y una `ul` con una línea por PI en el orden de `pis`: «PI 5.1, 4 de 5 (80,0 %)». Un PI sin calificados dice «PI 5.1, sin medición», y uno con calificados y sin `logrados` (el estadío no tiene un solo nivel esperado) dice «PI 5.1, sin nivel esperado definido».
5. La `TablaPorRango` de la celda, con nota «Meta 80 %.» encima.
6. Un `botonSecundario` «Cerrar el detalle».

### 6.1 Diferencias de la `TablaPorRango` en P10

- Región con `aria-label="Secciones de G4 en REFUERZO"`.
- Primera columna «Asignatura» con «450002» y, debajo, el nombre en `text-xs text-tinta-suave`. La sección deja de ser el `th scope="row"`: lo es la asignatura, y la sección es la segunda columna.
- «Aprobadas» en lugar de «Aprobados», con «12 de 15 mediciones».
- Siete columnas en los 734 px de la columna a 1100 px: esta variante usa `px-2` en vez de `px-3`, deja que «12 de 15 mediciones» baje de línea y da a Asignatura y Profesor `min-w-32` (128 px). Las celdas de Asignatura y Profesor llevan `wrap-anywhere` (`overflow-wrap: anywhere`), así que un nombre válido de 120 letras sin espacios se corta en vez de ensanchar la tabla. A 1100 px la tabla se ve entera, con «Porcentaje» y «Estado», sin desplazarse (`e2e/visual.spec.ts`), y a 375 px se desplaza dentro de su región con nombre.
- El color del porcentaje sigue la escala divergente de tres paradas de `p9-evolucion.md`, sección 3.1: coral, el neutro `pendiente-fondo` en el centro y verde azulado, mezclados en oklab por tramos, con `tinta` a 7 a 1 o más en toda la escala. El texto de la fila dice si cumple la meta y las cifras nunca dependen del relleno.
- Una sola tabla con todas las secciones de todas las asignaturas de la celda. El Front aplana `asignaturas[].secciones[]` y ordena por porcentaje descendente, nulos al final y empate por código de asignatura y número de sección (FR-011). Es el único orden que el Front calcula en P10, porque la ruta 24 ordena las secciones dentro de cada asignatura y no entre asignaturas.
- El rango se toma entre todos los porcentajes no nulos de esa tabla. Con un solo porcentaje visible, como al filtrar por «Profesor Inventado Uno», el fondo es neutro (`pendiente-fondo`).
- El detalle se dibuja solo si la celda elegida sigue siendo interactiva, es decir, si tiene secciones. Una celda que el filtro deja sin secciones no tiene botón: no hay detalle ni `aria-controls` hacia él, y el foco del filtro no se mueve. La elección se conserva, así que al volver a «Todos» o a un filtro con secciones el detalle vuelve con las cifras vigentes, sin robar el foco. «Ninguna sección aporta a esta celda con el filtro elegido.» solo aparece en una celda interactiva cuya tabla queda vacía.

## 7. Evolución de una competencia (US-104)

### 7.1 `SelectorDeCompetencia`

- Select nativo con label visible «Competencia», las clases del `SelectorDeCurso` y `w-full sm:w-auto sm:max-w-md`.
- Primera opción «Elija una competencia», con valor vacío. Después, las competencias de la ruta 24 con `so` no nulo, en su orden, como «G4 · SO 5 · Nombre de la competencia».
- Con la primera opción, la sección dice «Elija una competencia para ver su evolución por periodo.» y no pide la ruta 25. Al elegir una, pide la ruta 25 con el `profesor` vigente.
- Cambiar de periodo en la cabecera vuelve a montar P10 y la competencia vuelve a «Elija una competencia».

### 7.2 Small multiples por estadío

Tres bloques, INICIAL, REFUERZO y LOGRADO, uno debajo de otro, cada uno con su `h3` («REFUERZO») y estos tres gráficos, también uno debajo de otro:

| Gráfico | `figcaption` | Orden (AD-109) | Regla |
| --- | --- | --- | --- |
| `GraficoDeArea` | «Promedio de calificación por periodo» y «Periodos ordenados de mayor a menor promedio.» | `promedio_nivel` descendente | El de P9. Con G4 en REFUERZO escribe 3,07 y 2,73, en ese orden |
| `BarraAlCien` | «Mediciones logradas y desaprobadas por periodo» y «Cada barra suma el 100 % de las mediciones calificadas. Periodos ordenados de mayor a menor número de logradas.» | `logrados` descendente | Sección 7.2.1 |
| `GraficoDeBarras` | «Secciones en la meta y debajo de la meta por periodo» y «Periodos ordenados de mayor a menor número de secciones en la meta.» | `conteo_secciones.en_meta` descendente | Barras sólidas `COLORES.enMeta` y huecas `COLORES.debajo`. Un periodo con `publicadas` 0 no lleva barras y dice «Sin carga publicada». Con G4 en REFUERZO escribe 1 y 0 y 0 y 1 |

Nulos al final y año y ciclo ascendente como desempate en los tres. La leyenda de las barras de secciones dice «Secciones en la meta» y «Secciones debajo de la meta».

#### 7.2.1 `BarraAlCien`

- Una fila por periodo: el periodo en `text-sm font-semibold text-tinta` a la izquierda (64 px) y, a su derecha, un SVG de 16 px de alto al ancho disponible, con el tramo de logradas en `dato` y el de desaprobadas en `TRAMOS.debajo`, separados por 2 px de `superficie`, y la línea de la meta en `COLORES.meta` si `meta_pct` no es nulo. El SVG usa `viewBox="0 0 100 16"` y `preserveAspectRatio="none"`, porque solo dibuja rectángulos y nunca texto.
- Debajo del SVG, en HTML y `text-sm text-tinta`: «12 logradas (80,0 %) y 3 desaprobadas (20,0 %) de 15 mediciones». El porcentaje de logradas es `pct_sobre_calificados` y el de desaprobadas sale de `porcentajeDeConteos(desaprobados, calificados)`, la misma regla de P8 (BR-RESULTADOS-15).
- Con meta, «Meta 80 %» en `text-xs text-tinta-suave`.
- Un periodo sin calificados o sin nivel esperado no lleva barra y dice «Sin medición en el periodo» o «Sin nivel esperado definido» (FR-011).
- Con colores forzados, el tramo de desaprobadas pasa a hueco con borde `CanvasText` y el de logradas a `CanvasText` sólido.
- Con G4 en REFUERZO escribe primero 2026-2 con 12 logradas y 3 desaprobadas y después 2024-2 con 9 logradas y 6 desaprobadas.

### 7.3 Tabla de valores por periodo

Después de los tres bloques, `h3` «Valores por periodo» y una data table en región desplazable con nombre («Valores por periodo de G4»). Es el texto equivalente de los nueve gráficos.

- Filas: los periodos en el orden de la respuesta, cronológico ascendente (FR-009), con el periodo como `th scope="row"`. No es una tabla de secciones, así que no lleva el orden por porcentaje ni el color del rango de AD-109.
- Columnas: «Periodo», «INICIAL», «REFUERZO» y «LOGRADO».
- Cada celda: «9 de 15 mediciones en el nivel esperado o superior (60,0 %)», debajo «Promedio 2,73 · Debajo de la meta» y «0 de 1 sección publicada en la meta», en `text-sm`. Sin mediciones, «Sin medición en el periodo».
- Con la demostración, la fila de 2024-2 dice en REFUERZO «9 de 15 mediciones en el nivel esperado o superior (60,0 %)» y en INICIAL «Sin medición en el periodo», y la de 2026-2 dice en REFUERZO «12 de 15 mediciones en el nivel esperado o superior (80,0 %)».

## 8. Estados y textos exactos

| Estado | Qué se ve | Texto |
| --- | --- | --- |
| Cuenta con alcance CURSO | Empty state, sin pedir las rutas 24 ni 25, sin filter bar ni matriz | «Las competencias son de la coordinación de la carrera.» |
| Sin periodo en la cabecera | Empty state | «Elija un periodo para ver las competencias por estadío.» |
| Carga de la ruta 24 | `Espera` en lugar de la matriz | «Cargando las competencias por estadío…» |
| Carga de la ruta 25 | `Espera` en lugar de los bloques por estadío | «Cargando la evolución de la competencia…» |
| Respuesta tras un cambio de profesor | Párrafo `role="status"` `sr-only` que existe desde el primer dibujo | «Cifras actualizadas para Todos.» o «Cifras actualizadas para Profesor Inventado Uno.» |
| `competencias` vacía con `carrera.codigo` presente | Empty state, sin matriz ni evolución | «La carrera aún no tiene el mapeo de competencias por estadío.» (D-60) |
| `competencias` vacía con `carrera.codigo` nulo (carrera fuera del alcance) | Empty state | «Las competencias son de la coordinación de la carrera.» |
| `periodos` vacío en la ruta 25 | Empty state dentro de la evolución | «Esta competencia no tiene periodos con secciones para su cuenta.» |
| 422 de la ruta 24 | `Mensaje tipo="error"` en lugar de la matriz, con el `detail` sin reescribir | «El periodo no tiene la forma AAAA-C.», «La carrera no tiene la forma de un código de 2 a 10 letras mayúsculas.» o «El nombre del profesor no es válido.» |
| 422 de la ruta 25 | `Mensaje tipo="error"` debajo del selector «Competencia», sin tocar la matriz | «La competencia no tiene la forma de una letra G o E seguida de su número.» o «El nombre del profesor no es válido.» |
| 403 | `Mensaje tipo="error"` con el `detail` | «Esta página es de la Coordinación.» |
| Sin red o respuesta que no es JSON | `Mensaje tipo="error"` donde iba lo que falló | «El servicio no respondió. Intente de nuevo.» |
| 401 | Lo resuelve `alSesionVencida` de `api.ts` | Sin texto propio |

Un error de la ruta 24 deja fuera también la evolución, porque las opciones de «Competencia» salen de ella. Un error de la ruta 25 no borra la matriz.

## 9. Navegación

- Menú: «Competencias por estadío» después de «Evolución del curso», solo para `rol` COORDINADOR con alcance CARRERA (`alcance.tipo` distinto de CURSO, el mismo criterio de `cuentaDe` en `rotulos.ts`).
- Fragmento `#/competencias`, con el periodo de la cabecera. El profesor que lo abre va a su pantalla de llegada. La coordinación del curso que lo abre ve el empty state de la sección 8.
- P10 no pasa `carrera` a las rutas 24 y 25. La API toma la primera carrera del alcance por código (contrato, sección 17.4).

## 10. 375 px, teclado y lector de pantalla

- A 375 px la página no se desplaza a lo ancho. La matriz, la tabla del detalle, la tabla de valores y los gráficos que desbordan se desplazan dentro de sus regiones con nombre.
- Orden de tabulación: «Profesor», la región de la matriz, cada celda con botón (por fila, de INICIAL a LOGRADO), el detalle abierto con sus regiones y «Cerrar el detalle», «Competencia», las regiones de gráficos que desbordan y la tabla de valores.
- La matriz conserva la semántica de tabla, así que el lector de pantalla anuncia la competencia y el estadío de cada celda por sus encabezados.
- Cada gráfico tiene su lista `sr-only` y la tabla de valores repite todas sus cifras.
- Con `forced-colors: active`, la celda abierta conserva su anillo (`ring` pasa a `outline` con `CanvasText`), las barras huecas y sólidas siguen distintas y todo estado tiene su texto.

## 11. Lo que no se hace

- Un heatmap de la matriz con el porcentaje solo como color. La matriz escribe cada cifra y no lleva fondo de rango.
- Reordenar filas o columnas de la matriz por resultado (US-103, escenario 9).
- Un modal o un drawer para el detalle de la celda. El detalle va en la página, debajo de la matriz.
- Tabs para los estadíos de la evolución. Los tres bloques se ven a la vez.
- Escribir «alumnos» en cualquier parte de P10.
- Sumar filas de competencias distintas (AD-85).
- Un selector de carrera, que ninguna historia pide. La cuenta con varias carreras queda como duda abierta de la spec.

## 12. Dudas abiertas

Lo que la spec 011 no resuelve y esta página fija con un valor provisional.

1. **Opciones de «Profesor».** FR-010 da opciones distintas a la ruta 24 (celdas del periodo) y a la 25 (la competencia en todos sus periodos), y FR-011 pide un solo selector. La página usa la unión de las dos listas.
2. **Orden de la tabla de valores por periodo.** AD-109 ordena por porcentaje las tablas de secciones, pero la tabla de valores tiene un porcentaje por estadío en cada fila. La página la deja en el orden cronológico de la ruta 25.
3. **Cuenta con varias carreras.** Las rutas 24 y 25 aceptan `carrera`, pero ninguna historia pide un selector de carrera, así que P10 muestra solo la primera por código.
4. **Rótulo de la columna.** FR-011 dice «aprobados» para las dos tablas. En P10 la columna dice «Aprobadas», concordando con «mediciones».
5. **Competencia con varios SO.** La sección 17.6 del contrato la trae con `so` nulo y estadíos con datos, un caso que ningún catálogo vigente tiene. Si llega, la fila dice el código sin SO y muestra sus celdas, porque `estadios` no viene vacío, y no dice «Sin SO asociado».
6. **Foco al abrir el detalle.** Ninguna historia lo fija. La página mueve el foco al `h3` del detalle y lo devuelve a la celda al cerrar.
