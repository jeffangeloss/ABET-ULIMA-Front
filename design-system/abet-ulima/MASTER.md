# Sistema de diseño de ABET-ULIMA-Front

> **Cambio del 2026-12-11, al mediodía (enmienda de la spec 014, J-184).** La pestaña del navegador deja el globo genérico y muestra un ícono propio, `public/icono-abet.svg`, de barras con la meta sobre el naranja `institucional`. Se agregan la sección «Cambio del 2026-12-11, el ícono de la pestaña» y una regla a «Lo que no se hace». Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max`, cuya base no trae una guía de íconos de pestaña ni de títulos (las búsquedas «favicon page title browser tab» y «unique page title» del dominio `ux` dieron reglas de otro tema), así que el ícono sigue las reglas de este archivo. No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-11, por la tarde (spec 021, J-182 y AD-327).** En el panel de cada PI de P4, lo que mide el PI pasa a ser un subtítulo. El rótulo «Qué mide el PI 4.1» va encima de la descripción en `text-sm`, `font-medium` y `tinta-suave`, como los rótulos de lo declarado, y la descripción pasa a `text-base` en `tinta`, más grande que el hallazgo. Los dos van en párrafos, así que el panel sigue con un solo encabezado. El bloque de cifras empieza con el texto provisional de la leyenda de la tabla, que dice el motivo, en lugar de un texto fijo sin él. Cambia la fila «Panel del PI». Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, regla *Heading Hierarchy*, que pide no usar un encabezado para dar estilo). No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-11 (spec 021, J-181, enmienda de J-161).** «Cómo va su sección» de P4 vuelve a tener una tarjeta por PI antes de la tabla de niveles, y es la tarjeta del logro de P6 (`TarjetaDelLogro` de `componentes/LogroDelPi.tsx`), con la barra del logro y la marca de la meta, la frase de alumnos, el instrumento y el reparto por nivel, sin la sección en su primera línea porque toda la página es de una sola. La rejilla de cuadritos no vuelve. Jefferson lo pidió el 2026-12-11 con las capturas de P4 y de P6 («cambiar por esto»). Se agrega la fila «Tarjeta del logro» a la sección de la spec 021, cambian la fila «Esqueleto» de esa sección, la fila «Barra» y dos reglas de «Lo que no se hace», y las dos barras llevan `forced-colors:forced-color-adjust-none` para que el alto contraste de Windows no borre sus colores. No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`. Con la revisión del mismo día, la tarjeta de P4 escribe el estado con las palabras del semáforo de su fila, así que un PI en ámbar dice «Cerca de la meta» como su fila y la leyenda, y P6 no cambia.

> **Cambio del 2026-12-10 (enmienda de la spec 014, US-288).** P1 pasa a una tarjeta centrada, como el ingreso de IQBF que mandó Jefferson («cambia el login, por algo así»), sin la cabecera común ni el borde naranja de la página. Se agregan la sección «Cambio del 2026-12-10, P1 como el ingreso de IQBF», una excepción en «el ancho estable de la página» y dos reglas a «Lo que no se hace». No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`; la franja de la tarjeta usa `marca` sobre blanco, como el borde de la página.

> **Cambio del 2026-12-10 (spec 021, J-160 a J-162).** P4 deja de dibujar la tarjeta de la meta, la rejilla de alumnos y su leyenda, y «Cómo va su sección» queda con el aviso de rechazos, la tabla de niveles, el texto provisional bajo la tabla y la leyenda del semáforo (J-161). «Análisis por indicador» pasa a una pestaña por PI con la pieza «Pestañas» (J-160), y la columna de lectura de P1 a P7 y P11 vuelve a ir centrada (J-162), así que sale la regla que la pegaba al borde izquierdo. Se reemplaza la sección «Spec 015, la respuesta de la meta en P4» por «Cambio del 2026-12-10, P4 con la tabla sola y una pestaña por PI (spec 021)», y cambian la fila de la franja provisional, la de la columna de lectura, la distribución de P11, dos usos de los tokens, el lugar del Esqueleto de lista a 1100 px, la columna de dónde se aplican J-151, J-155 y J-157 y dos reglas de «Lo que no se hace». Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, reglas *Keyboard Navigation* y *Container Width*). No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-10 (enmienda de la spec 011, P8).** P8 suma, fuera del lienzo y debajo de él, la leyenda «Competencias y Student Outcomes» (`pages/tableros.md`, sección «Cambio del 2026-12-10, la leyenda de competencias y SO»), que sigue este archivo fuera del lienzo. No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-10 (arreglo del Esqueleto de P2, hallazgo O2 de la spec 020).** La tarjeta del profesor deja de partir el título, el paso 1, el paso 2 y lo que falta en anchos distintos entre 393 y 589 px, y el esqueleto partía todo junto en 640 px, así que quedaba hasta 116 px más alto. Desde este cambio esas piezas del esqueleto de P2 toman su alto de su propio texto, invisible, con la clase `esqueleto-texto` de `src/index.css`, y las barras de siempre se recortan a ese alto. Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, regla *Content Jumping*). No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-10 (ancho estable, enmienda de AD-243 de la spec 011).** La cabecera y el contenedor de la página miden hasta 1920 px en todas las pantallas, y las pantallas que no son tableros ponen su contenido en una columna de `max-w-3xl` alineada a la izquierda del marco. Antes el marco pasaba de 768 px centrados a 1920 px al abrir P8, P9 o P10, y a 1100 px el logo, el menú y el título saltaban 162 px. Se agregan la sección «Cambio del 2026-12-10, el ancho estable de la página», una regla a «Lo que no se hace» y una línea a la lista de chequeo. No se agrega ningún token ni ningún color.

> **Cambio del 2026-12-10 (spec 020, US-232).** Se agrega la sección «Cambio del 2026-12-10, los textos del sistema (spec 020)» con una fila por decisión J-150 a J-158 y su maestro, las señales T01 a T16 en la lista de chequeo de la sección 5 y los cuatro textos nuevos en las filas de la rejilla y de la leyenda. La leyenda pasa de «Lleno, llegó al nivel esperado», «Con borde doble, le faltó para la meta», «Vacío, no llegó» y «Borde grueso, ahí se cumple la meta» a «Alumno que llegó al nivel esperado», «Alumno que a la sección le faltó para llegar a la meta», «Otro alumno que no llegó al nivel esperado» y «Alumno con el que la sección llega a la meta». Ningún token de color, tipografía ni espaciado cambia.

> **Cambio del 2026-12-10 (spec 019, US-195 y US-196).** La pieza Esqueleto deja de ser solo la de P4 y se generaliza a las pantallas de lista. P2, P5, P6 y P7 esperan su primera respuesta con el Esqueleto de su forma en lugar de `Espera`, que queda en P4, P8 a P10 y P11. Se agrega la sección «Cambio del 2026-12-10, el Esqueleto de las pantallas de lista» con la forma de cada pantalla, y una regla a «Lo que no se hace». Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, con las reglas *Content Jumping* y *Reduced Motion*). No se agrega ningún token, ningún color, ninguna sombra ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-09 (T013 de la spec 018).** Se agrega la sección «Cambio del 2026-12-09, P11 Activar cuenta» con la tarjeta del formulario, los dos campos de contraseña, el `Mensaje` de error, el estado del enlace que no sirve, los estados de espera y de red, y el orden del foco, y cuatro reglas a «Lo que no se hace». No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

> **Cambio del 2026-12-08 (T014 de la spec 017).** Se agrega la sección «Cambio del 2026-12-08, la clasificación de la causa y de la acción en P4», con el grupo de casillas con su ayuda, la insignia de categoría con su nombre escrito y el aviso de la declaración sin clasificar, y tres reglas a «Lo que no se hace». No se agrega ningún token, ningún color ni ninguna clase nueva de `estilos.ts`.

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
| Borde de campo | `borde-campo` | #767676 | Campos y PI sin dato, con 4,5 a 1 sobre blanco |
| Acción | `institucional` | #C93C0C | Botón principal, con `sobre-institucional` |
| Marca | `marca` | #FF5117 | Solo decora, en la franja de la página y el subrayado del menú |
| Datos | `dato` | #1E3A8A | Barras, nunca una acción |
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
| Franja provisional | Inline banner de aviso, una por pantalla. En P4 es un párrafo bajo la tabla de niveles, sin recuadro (J-161) | `MisLogros.tsx` y `ComoVaSuSeccion.tsx` |
| Mensaje | Inline alert con `role="status"` o `role="alert"` | `Mensaje.tsx` |
| Espera | Skeleton loader o texto de espera con `aria-busy` | `Espera.tsx` |
| Esqueleto de lista | Skeleton loader con la forma de las tarjetas de P2, P5, P6 y P7 (spec 019) | `Esqueleto.tsx` |
| Tabla de datos | Data table con cabecera de fondo propio y región desplazable con nombre | `ComoVaSuSeccion.tsx`, `MisLogros.tsx` y `ResumenCurso.tsx` |
| Barra | Bullet bar de HTML con el ancho en `style` y `aria-hidden`, con la cifra escrita al lado. En la tarjeta del logro de P4 y P6 el contenedor lleva `forced-colors:forced-color-adjust-none`, porque sus colores van en `style` y el modo de colores forzados los quitaría (J-181) | P4, P6 y P8 |

Nota del 2026-12-10 (spec 019). Desde este cambio `Espera` queda solo en P4, P8 a P10 y P11, y P2, P5, P6 y P7 esperan con el Esqueleto de lista.

### Cambio del 2026-12-10, P4 con la tabla sola y una pestaña por PI (spec 021)

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, regla *Keyboard Navigation*, que pide el orden del tabulador igual al orden visual y cada acción posible sin el puntero). Las pestañas siguen el patrón de pestañas de WAI-ARIA APG con activación automática. Se descarta el acordeón, porque con varios bloques abiertos la página vuelve a crecer (J-160).

Cambio del 2026-12-11 (J-181). Antes de la tabla vuelve una tarjeta por PI, la del logro de P6, y la rejilla de cuadritos no vuelve. La revisión con `ui-ux-pro-max` toma la regla *Reserve space* (dominio `ux`, CLS menor que 0,1), así que el esqueleto reserva también las tarjetas.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Aviso de rechazos | Inline alert de aviso, una vez antes de la tabla de niveles | Usa el estilo de `Mensaje` de aviso, sin botón ni orden al profesor, y remite a «Rechazos» por su nombre |
| Tarjeta del logro | Card con bullet bar y stacked bar, una por PI en una lista antes de la tabla de niveles (J-181) | Es `TarjetaDelLogro` de `LogroDelPi.tsx`, la misma de P6, sin la sección en su primera línea. La primera línea dice el PI, el logro sobre los calificados con su fracción y el estado escrito con las palabras del semáforo de su fila («En la meta», «Cerca de la meta», «Debajo de la meta» o «Sin meta definida»), así que un PI en ámbar no contradice la tabla ni la leyenda. P6 no tiene semáforo y decide el estado con `en_meta`, sin «Cerca de la meta». Debajo van la frase de alumnos cuando a la sección le faltan, el instrumento, la barra del logro con la marca de la meta y «Meta» con su porcentaje, y el reparto por nivel con su barra apilada cuando hay calificados. Un PI sin calificaciones, sin nivel esperado o sin meta escribe su texto y no dibuja una barra de 0 %. La lista se llama «El logro de cada Indicador de Desempeño (PI) frente a la meta» y va en el orden de la ruta 13. A 375 px la línea se parte y la página no se desplaza a lo ancho |
| Texto provisional | Párrafo de nota bajo la tabla de niveles, sin recuadro (J-161) | En `tinta-suave`, encima de la leyenda del semáforo, solo cuando la carga es provisional. No lleva borde, fondo ni icono |
| Esqueleto | Skeleton loader de tres tarjetas y una caja (J-181) | `EsqueletoDeComoVa` reserva tres cajas con el alto de la tarjeta del logro que lleva la frase de alumnos (274 px a 375 px, 226 px desde 400 px y 210 px desde 540 px), separadas como la lista real, y después una caja `papel` sobre `superficie` con el alto de la cabecera de la tabla y tres filas, sin parpadeo cuando `prefers-reduced-motion` lo pide, con el texto accesible «Cargando cómo va su sección». La misma regla vale para las pantallas de lista, con una forma por pantalla (sección «Cambio del 2026-12-10, el Esqueleto de las pantallas de lista») |
| Pestañas | Tabs de WAI-ARIA APG, una por PI, como botones con borde `borde-campo` en una fila que se parte en renglones | La lista se llama «Indicadores de Desempeño (PI) del análisis». Cada pestaña mide al menos 44 px de alto (`min-h-11`) y dice el código del PI en `font-semibold` y su estado escrito, «Pendiente», «Completo», «Muy largo» o «Sin dato», en un ancho fijo (`w-18`) para que la fila no salte al cambiar el estado. La elegida va sobre `superficie` y subrayada con 2 px bajo su texto, y las demás van sin subrayado, así que con colores forzados la elegida sigue marcada. Las flechas, Inicio y Fin mueven la selección y el foco, solo la elegida entra en el orden del tabulador y el foco se ve con el anillo `foco`. A 375 px la fila se parte en renglones y la página no se desplaza a lo ancho. Con un solo PI no hay pestañas |
| Panel del PI | Tab panel con el bloque del PI | Lleva el título del PI, el subtítulo de lo que mide el PI, el hallazgo, la lista de términos y valores de su fila (niveles 1 a 4, alumnos en el nivel esperado o más y estado), la frase de alumnos, la nota de los sin evidencia y los campos, en ese orden de lectura. El subtítulo es el párrafo del rótulo «Qué mide el PI 4.1» en `text-sm`, `font-medium` y `tinta-suave`, como los rótulos de lo declarado, y debajo el párrafo de la descripción en `text-base` y `tinta`, más grande que el hallazgo en `text-sm`, sin otro encabezado que el título (J-182). Las cifras usan el mismo texto que las celdas de la tabla y van entre dos bordes `linea`, y cuando son provisionales empiezan con el texto provisional de la leyenda de la tabla, que dice el motivo (AD-327). Los paneles ocultos quedan montados con `hidden` |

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

### Cambio del 2026-12-08, la clasificación de la causa y de la acción en P4

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, con una búsqueda por cada concepto, el grupo de casillas, la insignia que no parte su nombre y el tamaño del objetivo). Ninguna pieza pide un color, un icono ni una fuente nueva, y ninguna pareja de colores sale de `paresDeTexto` ni de `paresDeComponente`. El catálogo de las cuatro categorías y su ayuda llegan de la clave `categorias` de la ruta 14, así que el Front no escribe ninguna de las dos listas.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Grupo de casillas | Checkbox group dentro de un `fieldset` con su `legend`, uno por campo y por PI, debajo del textarea que clasifica | La leyenda dice «Categorías de la causa de 5.1» o «Categorías de la acción de 5.1», sin «Causa probable» ni «Acción de mejora», porque `getByLabel` busca por subcadena y los humos usan `.last()`. Sin borde ni fondo propios, para que no compita con la tarjeta del PI. Orden del foco por grupo, leyenda, resumen del disclosure y cuatro casillas en el orden del catálogo, en una columna a 375 px y en dos desde 640 px |
| Casilla | Checkbox nativa con solo su nombre escrito en el `label` | La fila entera es el objetivo y mide 44 px de alto como mínimo. La casilla usa el color de acento `institucional` y el foco usa `focus-visible` con el anillo `foco`, como `botonSecundario`. Con colores forzados el navegador pinta la casilla con los colores del sistema, así que el estado marcado se distingue sin otro recurso |
| Ayuda de la categoría | Helper text en un disclosure nativo `<details>` cerrado, uno por grupo, debajo de la leyenda y antes de las casillas | El `<summary>` dice «Ver qué cubre cada categoría», mide 44 px de alto como mínimo, se alcanza con el teclado, se abre con Enter o con la barra espaciadora y lleva foco visible. Un «+» y un «−» con `aria-hidden` dicen si abre o cierra, sin icono decorativo, y el estado nunca depende solo de ellos. Dentro va una description list en `text-sm`, con el nombre de cada categoría en el `dt` y la `ayuda` de la ruta 14, sin reescribir, en el `dd`, en el orden del catálogo y en dos columnas desde 640 px. Cada casilla enlaza su `dd` con `aria-describedby`, y la descripción accesible incluye ese nodo aunque el disclosure esté cerrado (accname 1.2, un nodo oculto referenciado directamente), así que el lector de pantalla la anuncia sin que la persona abra nada. Va en un disclosure y no a la vista, porque con seis PI la ayuda visible repetía 48 párrafos y la región «Análisis por indicador» medía 7536 px a 1100 px y 12 584 px a 375 px, y con el disclosure mide 4472 px y 5708 px. Tampoco va en un tooltip, porque un globo que sale al pasar el mouse no existe en el teléfono ni con teclado |
| Texto de lo que falta | Helper text de `text-sm` y `tinta` dentro de una región `role="status"` que existe desde el primer dibujo, vacía cuando nada falta, como la región de la spec 016, junto al botón «Guardar declaración», que la enlaza con `aria-describedby` mientras tenga texto | Mientras falte una categoría con el catálogo presente dice qué indicador y qué campo falta, por ejemplo «Falta clasificar la acción de 5.3.». Nombra hasta tres campos y cuenta el resto («y 9 campos más»), porque el lector de pantalla vuelve a leer la región entera en cada cambio y con seis PI y nada marcado serían doce campos. No usa el color de error, porque todavía nadie se equivocó, y queda vacío al marcar la última. Sin el catálogo no existe |
| Insignia de categoría | Badge de texto, no un chip de color, con el nombre escrito («Alumnos», «Articulación curricular») | `rounded-sm`, borde `borde-campo`, fondo `superficie`, `text-sm` y `font-medium` en `tinta`, con `whitespace-nowrap`, para que el nombre no se parta. La categoría nunca es solo un color, porque las cuatro insignias se ven iguales y se distinguen por su texto. Van en una línea que baja de renglón entre insignias y no dentro de una |
| Insignia «Sin clasificar» | El mismo badge con fondo `pendiente-fondo` | Una sola por PI cuando las dos listas están vacías, en lugar de las insignias de la causa y de la acción. El fondo la separa de una categoría, y su texto sigue siendo lo que la dice |
| Bloque de lo declarado | Description list pequeña, en dos filas, «Causa» y «Acción», bajo el hallazgo del PI | En edición muestra lo que la declaración vigente dice, que puede diferir de las casillas, que muestran el borrador. En lectura para la coordinación va entre el hallazgo y los textos. Sin la clave de las listas en la declaración, el bloque no existe |
| Aviso de la declaración sin clasificar | `Mensaje tipo="aviso"`, una vez por pantalla, antes de los bloques | Dice «Su declaración no tiene clasificación. Clasifique y declare de nuevo.» y solo lo ve quien puede editar la sección. La coordinación ve «Sin clasificar» en cada PI y no ve el aviso, porque no puede declarar. Convive con el aviso de cambios sin declarar, que dice otra cosa |

La región de estado de P4, la que dice «Guardando…» y «Borrador guardado», reserva el alto de una línea (`min-h-5`) aunque esté vacía, porque el guardado sale al sacar el foco de un grupo y, sin ese alto, el mensaje empujaba los controles de abajo entre el mousedown y el mouseup del clic siguiente, que no cambiaba la casilla. Por la misma razón el mensaje de error o de rechazo del guardado anterior se mantiene en pantalla mientras sale el guardado siguiente y lo quita solo la respuesta del Back.

A 375 px los grupos se apilan, las insignias bajan de renglón entre una y otra y la página no se desplaza a lo ancho. A 1100 px las casillas van en dos columnas dentro del ancho de la tarjeta y la ayuda abierta se lee sin recortes.

### Cambio del 2026-12-09, P11 Activar cuenta (spec 018)

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, con una búsqueda por cada concepto, el error pegado al campo, el foco tras un envío fallido, conservar lo escrito y el botón en vuelo). Ninguna pieza pide un color, un icono ni una fuente nueva, y ninguna pareja de colores sale de `paresDeTexto` ni de `paresDeComponente`. P11 vive fuera de la sesión, así que no lleva el correo de la cuenta abierta, el menú ni «Salir»: solo la marca del sistema de la cabecera. No hay portada ni titular de bienvenida, y el `h1` es «Activar cuenta», alineado a la izquierda como el de las demás pantallas.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Distribución | Single column con la tarjeta centrada, `mx-auto max-w-sm` (J-162) | Título y tarjeta en una sola columna, sin split screen ni ilustración al lado. A 1100 px la tarjeta mide `max-w-sm` y queda al centro de la columna de lectura. A 375 px ocupa el ancho de la página y no se desplaza a lo ancho |
| Tarjeta del formulario | Form card, `tarjeta` de `estilos.ts`, con `space-y-4` | Una por pantalla, con una sola acción principal. Los seis estados (comprobando, vigente, no sirve, error de red, sin token y activando) usan esta misma tarjeta, para que nada salte de sitio al pasar de uno a otro |
| Cuenta del enlace | Read-only field, texto y no campo, con la leyenda «Cuenta» en `text-sm` y `font-semibold` y el correo en `tinta` con `break-all` | El correo no se edita ni se pide, y un `input` deshabilitado se leería como un campo roto. `break-all` evita el desborde de un correo largo a 375 px. Sin rótulo de «ya tenía contraseña», porque la pantalla es la misma con o sin contraseña anterior |
| Campos de contraseña | Password field, «Contraseña nueva» y «Repita la contraseña», con su rótulo visible encima y la clase `campo` | `type="password"`, `autoComplete="new-password"` en los dos para que el gestor de contraseñas ofrezca guardar la nueva y no rellene la vieja, y `required`. Sin texto de ayuda con el largo, porque el Front no valida el largo ni el correo y D-86 cambia en un solo lugar, el Back. Sin botón de «mostrar contraseña», porque pediría un icono o un control nuevo y el campo de repetición ya cubre el error de tecleo |
| Error del formulario | Inline alert, `Mensaje tipo="error"` con `role="alert"`, dentro de la tarjeta, entre los campos y el botón | Escribe el `detail` de un 422 sin reescribirlo, «Las dos contraseñas no coinciden.» o «No se pudo activar la cuenta. Intente de nuevo.». Los dos campos llevan `aria-invalid` y «Contraseña nueva» lo enlaza con `aria-describedby`, así que el error no depende del color. Los dos campos quedan vacíos tras un 422 o tras una discrepancia, y tras un fallo de red o un 500 conservan lo escrito, porque el enlace no se gastó |
| Botón de activar | Primary button, `boton` a todo el ancho de la tarjeta | Dice «Activar cuenta». Mientras la ruta 27 responde dice «Activando», queda `disabled` y un segundo clic no envía nada, como «Ingresando» en P1. Nunca está deshabilitado de antemano: pulsarlo con los campos vacíos no envía nada y cada campo `required` lo dice por sí mismo |
| Espera | Loading state con `Espera`, sin spinner propio | «Comprobando el enlace», sin campos ni botón mientras la ruta 26 responde. La tarjeta no reserva el alto del formulario, porque la espera dura una consulta |
| Enlace que no sirve | Inline alert de error más Primary button «Ir a ingresar», sin campos | El texto del 410 es una constante del Front con las palabras del contrato, porque el 410 es único y la pantalla no puede decir por qué. El botón lleva a «#/ingreso». Desaparecen los campos y el botón de activar, así que no queda ninguna acción que gaste un enlace muerto. El foco vuelve al `h1`, que es lo que lee el lector de pantalla al llegar |
| Error de red | Inline alert de error más Primary button «Intentar de nuevo» | Cubre un fallo de red, un 404 de un Back sin la ruta 26 y un 500, con el texto «No se pudo comprobar el enlace. Intente de nuevo.». Nunca dice que el enlace no sirve, porque no se sabe |
| Sin token | Inline alert de error más un enlace «Ir a ingresar» con el estilo de `boton` | Es un `<a href="#/ingreso">` y no un botón, porque navega. Sin correos, sin pistas de qué enlace era |

Foco. Al abrir, el foco va al `h1` «Activar cuenta» y no se mueve cuando el estado pasa de «Comprobando» a «Vigente». Tras un 422 o dos contraseñas distintas, va a «Contraseña nueva». Tras un 410 de la ruta 27 o un «Intentar de nuevo» que funciona, va al `h1`, porque el botón que tenía el foco desaparece. El orden de Tab en el estado vigente es «Contraseña nueva», «Repita la contraseña» y «Activar cuenta», y `focus-visible` usa el anillo `foco` de `campo` y de `boton`.

A 375 px la tarjeta y el título se apilan, los dos campos y el botón ocupan el ancho de la tarjeta, el correo parte la línea donde haga falta y la página no se desplaza a lo ancho. A 1100 px la tarjeta no se estira, queda a la izquierda con `max-w-sm` y deja el resto de la página vacía, sin columna de relleno. Desde el 2026-12-10 P1 es una tarjeta centrada (US-288) y P11 no cambia.

### Cambio del 2026-12-10, el Esqueleto de las pantallas de lista (spec 019)

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`). Del generador se toman dos reglas, «reservar el espacio de lo que llega después para que el contenido no salte» (Layout, *Content Jumping*) y «respetar `prefers-reduced-motion`» (Animation, *Reduced Motion*). Ninguna pide un color, un icono ni una fuente nueva, y las cajas no se leen, así que no entran a `paresDeTexto`.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Región de espera | Skeleton loader con `role="status"` y `data-componente="esqueleto"` | Es la única región de estado de la pantalla mientras espera. Lleva el texto de espera de siempre en `sr-only` («Cargando secciones», «Cargando las cargas», el de `esperaDeLogros` según el rol y «Cargando el avance del registro»), y sus cajas van dentro de un contenedor `aria-hidden` que lleva `aria-busy="true"`. La región que anuncia la espera no lleva `aria-busy`, porque un lector que lo respeta podría callarla hasta que se desmonta. Desaparece entera cuando llega la respuesta, sin aviso del cambio |
| Caja | Bloque `rounded-sm` de `bg-papel` sobre la `superficie` de la tarjeta, y de `bg-linea` cuando va fuera de una tarjeta, sobre el `papel` de la página | Papel sobre papel no se ve, así que las líneas que van sobre la página (el encabezado de la sección de P5, el periodo, «Secciones», la asignatura y el SO de P6, y la casilla del filtro de P7) usan `linea`, un token que ya existe. Con `forced-colors: active` toda caja lleva `forced-color-adjust: none` y el color del sistema `GrayText`, como la marca de la meta usa `CanvasText`, para que la espera no quede como marcos vacíos. Late solo con `motion-safe:animate-pulse`, la única clase de animación que admite la prueba de identidad visual, y queda quieta con `prefers-reduced-motion`. Cada línea de texto se reserva con una fila del alto de la línea real (16, 20 o 24 px) y una barra de 12 px centrada en ella, y cada botón con una caja de 40 px |
| Tarjeta | `tarjeta` de `estilos.ts`, con su borde `linea`, `rounded-tarjeta` y `p-tarjeta` | Las mismas tarjetas que dibuja la pantalla, sin sombra. P2, P5 y P6 ocupan el mismo lugar y el mismo alto que sus tarjetas con datos, y en P7 lo ocupan el resumen, el encabezado del curso y cada fila |
| Forma de P2 del profesor | Dos tarjetas de sección | Título, PI del plan, estado, el camino de dos pasos bajo un borde `linea`, la línea de lo que falta y la fila de dos botones. Desde el arreglo del 2026-12-10, el título, cada paso y lo que falta toman su alto de su propio texto, puesto con `esqueleto-texto` como contenido generado, invisible y sin nodo de texto, con la tipografía de la pieza real. Sus barras se recortan a ese alto, así que muestran tantas filas como líneas tiene la tarjeta a cada ancho. Los pasos y lo que falta copian una sección publicada, con «Hecho» y «Ahora», y el título copia el de la tarjeta que mide el humo, porque el esqueleto no conoce la asignatura. Un rótulo más largo, como los de Ambiental, puede ocupar una línea más que el esqueleto en algunos anchos |
| Forma de P2 de la coordinación | Dos tarjetas de sección sin camino | Título, PI del plan, estado y la fila de botones, sin camino ni línea de lo que falta, porque la coordinación no las recibe. El título se reserva con su texto, como en la forma del profesor |
| Forma de P5 | El encabezado de una sección y dos tarjetas de carga | Cada tarjeta reserva número, estado, hora, filas, archivo, huella, quién la subió y el botón de la constancia. La primera reserva además la marca «Vigente», porque la carga más reciente de una sección suele ser la publicada |
| Forma de P6 | La línea del periodo, la tarjeta de una sección y la de un SO | La de la sección reserva el nombre, «Publicada», la franja provisional bajo un borde `linea` y el botón de la carga. La del SO reserva el PI, la frase de alumnos, el instrumento, la barra con su meta y el reparto por nivel. Por debajo de 640 px suma con `sm:hidden` la tercera línea del periodo, dos líneas de la franja y la segunda línea del PI |
| Forma de P7 | La tarjeta del resumen, la casilla del filtro y un curso con tres secciones | El encabezado del curso reserva el nombre y los dos botones, que a 375 px bajan uno debajo del otro. Sigue una línea para el R-17 del curso y tres filas separadas por `divide-linea`, con el punto de la etapa como un círculo de 12 px, y la primera con el botón «Ver resultado» |

A 375 px las tarjetas del esqueleto ocupan el ancho de la página, las barras se miden en fracciones del ancho y la página no se desplaza a lo ancho. A 1100 px quedan en la columna de `max-w-3xl` de las demás pantallas, al centro del marco desde la spec 021 (J-162). El humo `e2e/precarga.spec.ts` lo comprueba a los dos anchos con capturas, y mide con una tolerancia de 2 px la posición y el alto de la primera tarjeta de P2, de las dos tarjetas de carga de P5 y de las tarjetas de la sección y del SO de P6, y en P7 el resumen, la posición del curso, su encabezado y el alto de la primera fila. El alto entero de la tarjeta de un curso de P7 no se reserva, porque depende del número de secciones y del bloque del R-17 de cada curso. Un caso más del humo emula `forced-colors: active` y comprueba que las cajas se distinguen de su tarjeta. Desde el arreglo del 2026-12-10, el humo mide además el alto de la tarjeta de P2 a 400, 480, 560 y 639 px y en cada ancho de 360 a 640 px, sin desplazamiento lateral.

### Cambio del 2026-12-10, los textos del sistema (spec 020)

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominios `ux` y `style`, 2026-12-10). Ninguna pieza pide un color, un icono ni una fuente nueva, y ningún token cambia. La sección fija el término de cada concepto y de dónde sale, y la lista de chequeo de la sección 5 nombra las señales que la revisión de un texto busca. Un texto nuevo copia la construcción de un maestro o edita el texto actual con la edición mínima que define la spec, y lo que ningún maestro trae se dice como «sin maestro».

| Decisión | Término o regla | Maestro | Dónde se ve |
| --- | --- | --- | --- |
| J-150 | «nivel» para el valor de 1 a 4. «nota» queda para la nota sobre 20 y la del instrumento | sin maestro. Cambio de término del glosario, con las palabras del consejo «Escriba un nivel entero de 1 a 4.» de P4 | P3, P4, P6, los avisos y la Constancia |
| J-151 | «llega» o «no llega» a la meta, con la sección como sujeto en P4 y P6 y con el logro como sujeto en el semáforo | Maestro (Jefferson). «si llegó a la meta y cuántos alumnos le faltaron», `specs/015-alumnos-para-la-meta/spec.md`, línea 6, campo Input | La frase de alumnos de P4 y P6 y la leyenda del semáforo |
| J-152 | La franja provisional de P4, P6, P8 a P10 y del R-17 no lleva el código del conjunto ni la orden de no usar. La de P7 no cambia | sin maestro. «provisional» y «evidencia oficial» son huecos del glosario, así que el texto solo se acorta | `Franja.tsx`, `formato.ts` y el R-17 |
| J-153 | El código del conjunto de reglas queda en la Constancia y en la hoja Constancia del R-17 como dato de trazabilidad | sin maestro. Lo fija BR-R17-09, y no es un texto de la pantalla | P4, constancia y R-17 |
| J-154 | La frase del excedente y la cifra que pedía la meta se quitan. La frase de alumnos sale solo cuando a la sección le faltan alumnos | sin maestro. El excedente no tiene maestro, y quitar es la edición mínima | `meta.ts`, P4 y P6 |
| J-155 | «faltar» tiene como sujeto a la sección o a los alumnos como lo que falta, nunca a un alumno que «faltó» | Maestro (Jefferson). Misma cita que J-151 | La frase de alumnos |
| J-156 | «sin evidencia» con «no ha sido considerado» o «no han sido considerados», y la unidad «alumno» o «alumnos» junto a cada conteo | Maestro (R-17 llenado por un profesor). «no han sido considerados debido a que no presentaron DTI.», R-17 de PIA II, hoja I_y_II, celda B80 | P4, P6 y el R-17 |
| J-157 | Las leyendas dicen qué significa cada muestra, sirven para cualquier meta y se entienden solas | Maestro (plantilla oficial). «Número de alumnos que obtuvieron 3 y 4», `plantillas/R017_ambiental_general.xlsx`, hoja Cursos de Carrera, celda K25, para las muestras de alumnos. Sin maestro para el semáforo y para la marca de la meta | La leyenda del semáforo |
| J-158 | La glosa de PI y de SO va una vez por pantalla, con la forma de la plantilla del R-17. El menú, los botones, los títulos de las tarjetas, los consejos y P2 no la llevan | Maestro (plantilla oficial). «Indicador de Desempeño (PI)», hoja Cursos de Carrera, celda B23, y «Student Outcome (SO)», celda B15 | P3, P4 y P6 |

### Cambio del 2026-12-10, el ancho estable de la página

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, regla *Container Width*, que limita el texto a una columna de lectura). La medición previa, con la API simulada y la cuenta de la coordinación, da a 1100 px el logo y el título en 186 px en Avance, Secciones, Cargas y Logros, y en 24 px en Resumen e Histórico, y a 1920 px la diferencia sube a 572 px.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Marco de la página | App shell de ancho fijo | La cabecera (logo, cuenta, menú y periodo) y el contenedor de `App.tsx` miden hasta 1920 px, con `mx-auto` y `px-pagina`, en todas las pantallas, con sesión, mientras la sesión se resuelve y en P11. El logo, el menú y el título quedan en el mismo lugar al pasar de una pantalla a otra. Desde el 2026-12-10 P1 no usa este marco (US-288) |
| Columna de lectura | Single column centrada (J-162) | P2 a P7 y P11 ponen su contenido en un `main` de `mx-auto max-w-3xl`, al centro del marco, y la tarjeta `max-w-sm` de P11 lleva `mx-auto`. P1 va fuera del marco, con su tarjeta centrada de hasta 480 px (US-288). P8, P9 y P10 usan todo el ancho del marco para su lienzo, con las reglas de `pages/tableros.md` |

A 375 px nada cambia, porque el marco y la columna ya ocupaban el ancho de la ventana. A 1100 px las pantallas que no son tableros van al centro del marco, con el mismo espacio libre a cada lado, y el título solo se mueve al entrar a un tablero. `html` no reserva el canal de la barra vertical (`scrollbar-gutter`), porque el navegador de las pruebas oculta la barra y aun así resta su canal, y el lienzo de P8 a 1280 px perdía 15 px. Con las barras clásicas de Windows, la barra de una pantalla larga solo corre el borde derecho, y el logo, el menú y el título siguen en su lugar. El humo `e2e/ancho_estable.spec.ts` recorre el menú de la coordinación a 375, 1100 y 1920 px y comprueba que la cabecera, el menú, el `main` y el título no se mueven.

### Cambio del 2026-12-10, P1 como el ingreso de IQBF (spec 014, US-288)

Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, reglas *Password Visibility*, *Never Block Paste* y *Accessible Authentication*), contra la captura del ingreso de IQBF. P1 es la única pantalla sin cabecera: nadie llega a ella desde el menú, así que el logo y el título no saltan entre pantallas de la sesión. Con una cookie compañera vencida, la cabecera de la espera da paso a la tarjeta.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Distribución | Centered card sobre el papel | `main` de hasta 480 px (`max-w-[30rem]`) en un contenedor `flex min-h-screen items-center justify-center` con `px-pagina` y `py-8`. Sin cabecera común ni borde `marca` de la página. A 375 px la tarjeta mide 343 px y a 1280 px queda centrada en los dos ejes |
| Cabecera de la tarjeta | Brand lockup | El logo (36 px de alto por debajo de 360 px, 40 px desde 360 px y 48 px desde 640 px), una línea vertical `linea` del mismo alto y la sigla «ABET» en `font-titulo` negrita (24 px, 28 px desde 640 px), en una fila que no se parte desde 320 px. Debajo, la frase «Carga del R-17» en negrita de 16 px. Sigla y frase salen del nombre que tuvo el sistema hasta el 2026-12-11, «ABET ULIMA, carga del R-17». Desde J-183 la cabecera de la sesión y la pestaña del navegador dicen solo «ABET ULIMA», y la tarjeta conserva la frase |
| Franja | Divider de marca | `h-1` en `marca`, de lado a lado de la tarjeta, con `aria-hidden` y sin texto |
| Título | Visually hidden heading | El `h1` «Ingreso» con `Titulo oculto` (`sr-only`), que recibe el foco al montarse |
| Campos | Text field con label visible | «Correo institucional» y «Contraseña», con `campo` y 44 px de alto, sin texto de ejemplo. Se puede pegar y el administrador de contraseñas los llena (`autocomplete` `username` y `current-password`) |
| Ver la contraseña | Password visibility toggle | `botonSecundario` de 44 px junto al campo, con el texto «Mostrar» u «Ocultar», el nombre «Mostrar contraseña» u «Ocultar contraseña» y `aria-controls`. Cada envío vuelve a esconder la contraseña |
| Ingresar | Primary button a todo el ancho | `boton` de 44 px, en `institucional` con texto blanco como el resto del sistema (J-89), con «Ingresando» y `disabled` mientras la ruta 1 responde |
| Mensajes | Inline alert | El aviso de la sesión vencida va antes del correo y el error antes de «Ingresar», los dos dentro de la tarjeta |
| Orientación | Helper text | El párrafo de D-85 en `text-sm` `tinta-suave`, bajo el formulario y dentro de la tarjeta, alineado a la izquierda porque ocupa varias líneas |

### Cambio del 2026-12-11, el ícono de la pestaña (spec 014, J-184)

Jefferson eligió, de tres opciones dibujadas (la estrella de la universidad, barras con la meta y un monograma «A»), las barras con la meta. El ícono dice lo que muestra el sistema, el logro de cada sección frente a la meta, y separa la pestaña de las otras páginas de la universidad. La estrella queda fuera por C-14 y AD-158 de la spec 014.

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Ícono de la pestaña | Favicon en SVG, en una cuadrícula de 16 px | `public/icono-abet.svg`, enlazado una sola vez desde `index.html` con `rel="icon"` y `type="image/svg+xml"`, del mismo origen y sin PNG ni ICO. Cuadrado `institucional` de esquinas de 2 unidades; tres barras de `superficie` de 2 unidades de ancho en x 3, 7 y 11, de 4, 6 y 10 de alto desde la base 13; la línea de la meta en `tinta` de 12 por 1 en y 5, dibujada al final. Todo cae en píxeles enteros, así que a 16 px no se ve borroso |
| Contraste | Non-text contrast | La superficie da 5,08 a 1 contra `institucional` y la tinta 3,32 a 1, los dos sobre el 3 a 1 de los componentes. El fondo naranja hace que el ícono se vea igual en una barra de pestañas clara y en una oscura |

## 4. Lo que no se hace

- Tres tarjetas iguales en fila con un número grande, el cliché de tablero. P4 dice el resultado en la tarjeta del logro de cada PI, una debajo de otra, en la tabla de niveles y en las cifras de cada pestaña, con la frase de alumnos y sin un porcentaje gigante.
- Colores nuevos, sombras, degradados, iconos decorativos o emojis.
- Un estado que dependa solo del color. Todo estado tiene su texto, y toda marca su borde o su relleno.
- Hero, titular de bienvenida o fotos de stock. El sistema no tiene portada.
- Fuentes de Google Fonts o de cualquier otro dominio (ADR-013, invariante 3).
- Bibliotecas de gráficos. Las barras son HTML y Tailwind (J-24).
- Marcar el R-18 como propuesta con un chip de color, un badge «Beta» o una franja nueva. La marca es la palabra «propuesta» en el nombre del botón y su aviso de texto, y A1 del propio libro.
- Distinguir a la coordinación que dicta una sección con un estilo propio de «Subir export». La pantalla no explica por qué puede subir y no repite la regla del Back, solo obedece `puede_subir`.
- Un tooltip, un `title` o un globo al pasar el mouse como único lugar de la ayuda de una categoría, porque no existe con el teclado ni en el teléfono.
- Una insignia de categoría que se distinga solo por su color, o una lista desplegable múltiple en lugar de las cuatro casillas visibles (AD-198).
- Un texto de error rojo para lo que falta clasificar antes de que la persona intente declarar.
- Mostrar el token del enlace en pantalla, en un mensaje o en el título del documento, o escribirlo en el almacenamiento del navegador. El token vive solo en memoria y sale de la barra antes de cualquier petición.
- Decir por qué un enlace no sirve (vencido, usado, anulado o desconocido), o que la cuenta ya tenía contraseña. El 410 es único y la pantalla es la misma con o sin contraseña anterior.
- Un medidor de fuerza, una lista de reglas con marcas o un botón de «mostrar contraseña» en P11, porque el Front no valida el largo ni el correo y no agrega controles que el contrato no pide.
- Mostrar en P11 la cabecera de la sesión, el menú o «Salir», aunque el navegador tenga una sesión abierta de otra cuenta.
- Mostrar en el primer dibujo de una pantalla datos de otra sesión o de antes de una escritura. Lo recordado en la pestaña se vacía al salir, al ingresar, al activar, con cada escritura y con cada 401, y sin lo recordado la pantalla espera con su esqueleto y no con lo que vio otra cuenta.
- Reservar el título, un paso o lo que falta del esqueleto de P2 con un solo corte de ancho, como `sm:hidden`, porque la tarjeta real parte cada una de esas piezas en un ancho distinto. Tampoco se escribe el texto de una reserva como nodo de texto, porque lo leería quien busca en la página y la región de espera dejaría de tener solo su texto.
- Un spinner, un recuadro naranja o el texto «Cargando» a la vista en P2, P5, P6 o P7, o el Esqueleto de lista en P4, P8 a P10 o P11, que siguen con `Espera` (D-89 y D-90). P4 conserva además su esqueleto propio, `EsqueletoDeComoVa` (spec 021, J-181), que no es el Esqueleto de lista.
- Cambiar el ancho o la posición de la cabecera o del contenedor según la pantalla, porque el logo, el menú y el título se moverían al pasar de una pantalla a otra. La única excepción es P1, que va sin cabecera (US-288).
- Mostrar «¿Olvidó su contraseña?» o cualquier enlace en P1 mientras la recuperación por correo (US-20) siga pendiente. Quien olvidó su contraseña lee el párrafo de D-85.
- Pintar «Ingresar» con `marca` o con texto oscuro sobre naranja para parecerse más a IQBF: la acción del sistema es `institucional` con texto blanco en todas las pantallas (J-89).
- Usar la estrella de la universidad, el logo recortado o el naranja `marca` como ícono de la pestaña, o sumar otro ícono, un PNG o un ICO junto al de J-184.

## 5. Lista de chequeo antes de entregar una pantalla

- Cada texto llega a 4,5 a 1 y cada borde, anillo o marca a 3 a 1, y su par está en `estilos.ts`.
- La pantalla se ve a 375 px sin desplazar la página a lo ancho y a 1100 px sin huecos.
- Al pasar de una pantalla a otra, el logo, el menú y el título no se mueven a 375, 1100 ni 1920 px.
- El foco se ve con `focus-visible` en todo lo que se enfoca, y el orden de lectura sigue el visual.
- Con `forced-colors: active` cada estado se distingue.
- Con `prefers-reduced-motion: reduce` nada se anima.
- Ningún texto dice «undefined», «NaN» ni «null», y un nulo nunca se dibuja como 0.
- Ningún texto trae una de las señales siguientes, y la revisión de cada pantalla las busca por su nombre.
- T01. Dos puntos que explican o revelan dentro de una oración.
- T02. Sujeto inanimado con verbo de persona.
- T03. Rótulo que describe la forma del dibujo y no su significado.
- T04. Fragmento telegráfico, sin verbo o con una coma en lugar del verbo.
- T05. Jerga o código interno a la vista.
- T06. Descargo en imperativo seco.
- T07. Calco o giro poco natural en el español de Lima.
- T08. Redundancia o «este» repetido en una oración.
- T09. Metadiscurso o relleno.
- T10. Varios nombres para lo mismo.
- T11. Sigla o anglicismo sin glosa en su primera aparición.
- T12. Tríada o negación en cola por efecto.
- T13. Tono de asistente, exclamación o celebración.
- T14. Guion largo, negrita en la prosa o mayúscula de título.
- T15. Nominalización que esconde la acción.
- T16. Frase que no se entiende sin leer el código o que pierde la idea.
