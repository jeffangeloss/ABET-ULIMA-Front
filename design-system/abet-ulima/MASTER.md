# Sistema de diseño de ABET-ULIMA-Front

> **Cambio del 2026-12-07 (T015 de la spec 016).** Se agregan la sección «Spec 016» de piezas (el botón secundario del R-18 de P8 con su aviso de propuesta y el «Subir export» de P2 según `puede_subir`) y dos reglas a «Lo que no se hace». No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-06 (T039 de la spec 015).** La marca de la meta pasa de un borde derecho de `tinta` sobre el cuadrito a una barra en el hueco de su derecha, porque sobre un cuadrito lleno la `tinta` da 1,63 a 1 contra `dato` y con colores forzados se perdía, y la separación entre columnas sube de 4 a 10 px para que la barra tenga blanco a cada lado.
>
> **Estado al 2026-12-06.** Nace con T014 de la spec 015 del Back (`specs/015-alumnos-para-la-meta/`), desde ADR-013 y sin cambiar ningún token. Toda pantalla nueva lee primero este archivo y, si existe, su `pages/<pantalla>.md`, cuyas reglas mandan sobre las de aquí. Si este archivo y ADR-013 discrepan, manda ADR-013.

## 1. Contexto

| Dato | Valor |
| --- | --- |
| Para quién | Profesores y coordinaciones de la Universidad de Lima que miden los resultados del estudiante (student outcomes, SO) de ABET |
| Qué resuelve | Subir el export de Blackboard, entender el resultado de la sección frente a la meta y registrar el análisis por indicador de desempeño (performance indicator, PI) |
| Estilo | Panel interno sobrio, Minimalism & Swiss Style, con la identidad de la Universidad de Lima de ADR-013 |
| Tecnologías | React 19, Vite 8 y Tailwind 4 con los tokens de `@theme` en `src/index.css`, sin biblioteca de componentes ni de gráficos (J-24) |

Diales del generador de `ui-ux-pro-max`, corrido el 2026-12-06 con «university internal dashboard education data accessible».

| Dial | Valor | Por qué |
| --- | --- | --- |
| `--variance` | 2 de 10 | Un panel interno que se usa pocas veces por periodo pide que cada pantalla se lea igual que la anterior |
| `--motion` | 2 de 10 | Sin animaciones de entrada, solo transiciones de 150 a 250 ms en hover y foco, y nada con `prefers-reduced-motion` |
| `--density` | 8 de 10 | Tablas de niveles y cifras por PI, con una escala de espaciado de 8 a 32 px |

Del generador se toman el estilo, Minimalism & Swiss Style, los diales y la guía de su lista de chequeo. Se descartan su paleta azul con acento ámbar y su par Fira Code y Fira Sans de Google Fonts, porque ADR-013 fija los colores de la universidad y su invariante 3 prohíbe declarar fuentes y cargar recursos de otro dominio.

## 2. Tokens (ADR-013, sin cambios)

Los colores se usan solo por su nombre de función, nunca por su valor, y cada par que se lee está en `paresDeTexto` o en `paresDeComponente` de `src/componentes/estilos.ts`, que la prueba de contraste recorre.

| Función | Token | Valor | Uso |
| --- | --- | --- | --- |
| Fondo de la página | `papel` | #F4F4F4 | Detrás de las tarjetas |
| Superficie | `superficie` | #FFFFFF | Tarjetas, tablas y formularios |
| Texto | `tinta` | #1D1D1B | Texto principal |
| Texto secundario | `tinta-suave` | #595959 | Cifras de apoyo, leyendas y notas |
| Línea | `linea` | #DEDEDE | Separadores y borde de la tarjeta, nunca una marca que deba leerse |
| Borde de campo | `borde-campo` | #767676 | Campos, cuadritos vacíos y PI sin dato, con 4,5 a 1 sobre blanco |
| Acción | `institucional` | #C93C0C | Botón principal, con `sobre-institucional` |
| Marca | `marca` | #FF5117 | Solo decora, en la franja de la página y el subrayado del menú |
| Datos | `dato` | #1E3A8A | Barras y cuadritos llenos, nunca una acción |
| Foco | `foco` | #1A5FD0 | Anillo de `focus-visible` |
| Estados | `confirmacion-*`, `aviso-*`, `error-*` | ADR-013 | Mensajes y luces del semáforo, siempre con su texto |

Tipografía. `font-titulo` en los títulos de pantalla y de sección y `font-sans` en el resto, las dos con la pila DIN Next LT Pro, Bahnschrift y la fuente del sistema, sin descargar archivos (J-59 y J-88). La jerarquía sale del tamaño y del peso, con `text-titulo` (30 px), `text-seccion` (18 px), el cuerpo de 16 px y las notas en `text-sm` (14 px), nunca menos de 12 px.

Forma. `rounded-tarjeta` de 2 px, `p-tarjeta` de 20 px, bordes de 1 px y sin sombras, porque el sistema separa con fondo y contraste y no con elevación.

## 3. Piezas por su nombre

### Comunes

| Pieza | Nombre | Dónde vive |
| --- | --- | --- |
| Botón principal | Primary button, uno por tarjeta o pantalla | `boton` de `estilos.ts` |
| Botón secundario | Secondary button con borde de tinta | `botonSecundario` de `estilos.ts` |
| Tarjeta | Card plana sobre el papel | `tarjeta` y `tarjetaConBorde()` de `estilos.ts` |
| Franja provisional | Inline banner de aviso, una por pantalla | `ComoVaSuSeccion.tsx` y `MisLogros.tsx` |
| Mensaje | Inline alert con `role="status"` o `role="alert"` | `Mensaje.tsx` |
| Espera | Skeleton loader o texto de espera con `aria-busy` | `Espera.tsx` |
| Tabla de datos | Data table con cabecera de fondo propio y región desplazable con nombre | `ComoVaSuSeccion.tsx`, `MisLogros.tsx` y `ResumenCurso.tsx` |
| Barra | Bullet bar de HTML con el ancho en `style` y `aria-hidden`, con la cifra escrita al lado | P4, P6 y P8 |

### Spec 015, la respuesta de la meta en P4

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Tarjeta de la meta | Stat card por PI, en una lista vertical y no en tres columnas iguales | Lleva el PI como título corto, el estado, la cifra, la frase de alumnos y, si aplica, la nota de los sin evidencia, en ese orden de lectura. El estado es el texto más fuerte (`font-titulo`, semibold, `tinta`), la cifra y la frase van en `tinta` y la nota en `tinta-suave`. El borde de la tarjeta es `linea` y el estado no se pinta con color, porque la tabla de niveles ya lleva la luz del semáforo |
| Rejilla de alumnos | Waffle chart o unit chart de 10 columnas, un cuadrito por calificado | Cuadritos de 16 px en una CSS grid con 10 px entre columnas y 8 px entre filas, `aria-hidden` en el contenedor y la frase de la tarjeta como su equivalente de texto. Lleno es fondo y borde `dato`, faltante es `border-double` de 4 px en `dato` sobre `superficie` y vacío es borde de 1 px `borde-campo` sobre `superficie`. La marca de la meta es una barra de 4 px en `tinta` en el hueco a la derecha del cuadrito de la meta, con 3 px de blanco a cada lado y 3 px más alta que el cuadrito arriba y abajo, así que nunca toca un relleno. Con colores forzados, el lleno se dibuja con un borde de 8 px que lo rellena, la barra con `CanvasText` y `forced-color-adjust: none`, y los tres estados siguen distintos por su borde. Desde 61 calificados no hay rejilla |
| Leyenda de la rejilla | Legend con muestras dibujadas y texto, una vez antes de las tarjetas | Cuatro muestras del mismo tamaño que los cuadritos, cada una con su texto, «Lleno, llegó al nivel esperado», «Con borde doble, le faltó para la meta», «Vacío, no llegó» y «Borde grueso, ahí se cumple la meta» |
| Aviso de rechazos | Inline alert de aviso, una vez antes de las tarjetas | Usa el estilo de `Mensaje` de aviso, sin botón ni orden al profesor, y remite a «Rechazos» por su nombre |
| Esqueleto | Skeleton loader con el alto de las tarjetas | Cajas `papel` sobre `superficie` sin parpadeo cuando `prefers-reduced-motion` lo pide, con el texto accesible «Cargando cómo va su sección» |

### Spec 016, el R-18 propuesto en P8 y «Subir export» en P2

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, 2026-12-07). Del generador se toman dos reglas, «deshabilitar el botón solo mientras la petición está en curso y cambiar su texto» (Forms, *Submit Button Not Pre-Disabled*) y «un solo mensaje de estado atómico y con contexto, sin mover el foco» (Accessibility, *Contextual Live Badge Updates*). Ninguna pide un color, un icono ni una fuente nueva.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Botón del R-18 | Secondary button con borde de `tinta`, `botonSecundario`, uno en P8 | Va debajo de la línea del curso y antes del primer PI, porque descarga el curso entero y no un PI. Dice «Descargar el R-18 del curso (propuesta)», con la palabra «propuesta» dentro del nombre para que el lector de pantalla la oiga. No es el botón principal, porque P8 no tiene una acción principal. Sin icono de descarga ni de documento |
| Espera del botón | Loading state por texto, sin spinner | Mientras la ruta 22 no responde, el botón dice «Preparando el R-18…», queda `disabled` y el resto de la pantalla sigue activo. Una región `role="status"` con `sr-only` que existe desde el primer dibujo dice el mismo texto, porque un botón deshabilitado pierde el foco y su cambio de nombre no se anuncia |
| Aviso de propuesta | Inline note en `text-sm` y `tinta-suave`, enlazada al botón por `aria-describedby` | Una frase fija, «Este formato es una propuesta y no es la plantilla oficial del R-18 de la carrera.», debajo del botón y sin fondo ni borde. No es una Franja provisional, que en P8 ya significa «cifras provisionales» por cada PI, y no lleva el color de aviso, para que no compita con ella. El par `tinta-suave` sobre `superficie` o `papel` ya está en `paresDeTexto` |
| Error de la descarga | Inline alert de `Mensaje tipo="error"`, con `role="alert"` | Escribe el `detail` de la API sin reescribirlo, o «El servicio no respondió. Intente de nuevo.», debajo del botón. Al fallar, el botón vuelve a quedar habilitado |
| Botón «Subir export» en P2 | Primary button o Secondary button según el paso, como hoy | Aparece en una sección cuando la ruta 4 dice `puede_subir`, y si la ruta no trae el campo, solo para el profesor, como hasta ahora. Una cuenta de coordinación que dicta una sección la ve con el mismo botón y el mismo texto que el profesor, sin una variante, un badge «Dicta» ni un color propio. Si esa sección ya tiene carga publicada, «Ver resultado» es el botón principal y «Subir export» el secundario, como en el paso 2 del profesor |

A 375 px el botón y su aviso se apilan en una columna, con el botón al ancho de su texto o de la pantalla si no cabe, y la página no se desplaza a lo ancho. A 1100 px quedan en la misma columna que la línea del curso, alineados a la izquierda.

### Cambio del 2026-12-08, el tope por campo del R-17 en P4

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, formularios, ayuda antes del error). Ninguna pieza pide un color, un icono ni una fuente nueva.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Contador del campo | Character counter bajo cada textarea, «N de {tope} caracteres» | `text-xs` en `tinta-suave`. Pasado el tope pasa a `font-semibold` en `error-texto`, junto a `aria-invalid`, así que el estado nunca depende solo del color. El tope sale de `tope_por_campo` de la ruta 14 y, sin él, vale 800 |
| Línea de ayuda del tope | Helper text una vez por pantalla, bajo la nota de datos y antes de los bloques | `text-sm` y `tinta-suave`, sin fondo ni borde, porque no es un aviso de error. Solo existe con un tope menor de 800 y dice cuántos indicadores hay, el tope y que cada salto de línea ocupa un renglón. No se repite en cada campo |

## 4. Lo que no se hace

- Tres tarjetas iguales en fila con un número grande, el cliché de tablero. Las tarjetas de la meta van una debajo de otra, con la frase como protagonista y no un porcentaje gigante.
- Colores nuevos, sombras, degradados, iconos decorativos o emojis.
- Un estado que dependa solo del color. Todo estado tiene su texto, y toda marca su borde o su relleno.
- Hero, titular de bienvenida o fotos de stock. El sistema no tiene portada.
- Fuentes de Google Fonts o de cualquier otro dominio (ADR-013, invariante 3).
- Bibliotecas de gráficos. Barras y rejillas son HTML y Tailwind (J-24).
- Marcar el R-18 como propuesta con un chip de color, un badge «Beta» o una franja nueva. La marca es la palabra «propuesta» en el nombre del botón y su aviso de texto, y A1 del propio libro.
- Distinguir a la coordinación que dicta una sección con un estilo propio de «Subir export». La pantalla no explica por qué puede subir y no repite la regla del Back, solo obedece `puede_subir`.

## 5. Lista de chequeo antes de entregar una pantalla

- Cada texto llega a 4,5 a 1 y cada borde, anillo o marca a 3 a 1, y su par está en `estilos.ts`.
- La pantalla se ve a 375 px sin desplazar la página a lo ancho y a 1100 px sin huecos.
- El foco se ve con `focus-visible` en todo lo que se enfoca, y el orden de lectura sigue el visual.
- Con `forced-colors: active` cada estado se distingue.
- Con `prefers-reduced-motion: reduce` nada se anima.
- Ningún texto dice «undefined», «NaN» ni «null», y un nulo nunca se dibuja como 0.
