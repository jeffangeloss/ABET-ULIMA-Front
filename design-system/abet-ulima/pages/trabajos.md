# P14, Trabajos de los alumnos

> **Origen (2026-12-18, spec 027 del Back).** Nace P14 en `#/secciones/{seccion_id}/trabajos`, donde el profesor junta en su navegador los trabajos de sus evaluados, dice de quién es cada archivo y descarga un paquete ordenado con su índice (ADR-016). Esta página manda sobre `MASTER.md` solo en lo que dice; en lo demás rige `MASTER.md`. Revisión hecha con `ui-con-nombre` y con `ui-ux-pro-max` (dominio `ux`, reglas *Dragging Movements*, *Contextual Live Badge Updates*, *Submit Feedback*, *Bulk Actions*, *Table Handling* y *Unsaved Changes Warning*). No se agrega ningún token, color, sombra, icono ni fuente. `estilos.ts` no suma clases, y los pares nuevos de texto y fondo, si aparecen, entran en `paresDeTexto`.

## 1. Para quién y qué resuelve

| Dato | Valor |
| --- | --- |
| Para quién | El profesor de la sección y la coordinación que la dicta (AD-455), una o dos veces por periodo |
| Qué resuelve | Juntar los trabajos que bajó de Blackboard, decir a qué evaluados respalda cada archivo, ver a quién le falta y descargar el paquete para el Portafolio, sin que los archivos salgan de su computadora |
| Diales | Los del `MASTER.md`, variación 2, movimiento 2 y densidad 8. P14 es una pantalla de trabajo, no un tablero |

## 2. Disposición

Una columna de lectura de `max-w-3xl`, centrada como las demás pantallas que no son tableros (J-162), con la cabecera común y su ancho estable. El orden de lectura y del tabulador es el orden visual, de arriba abajo.

1. Título h1 «Trabajos de los alumnos» y la línea de la sección (R27-002).
2. El aviso fijo de privacidad (R27-003) y el aviso de salida (R27-022).
3. «Qué pide su curso», las piezas de la plantilla.
4. «Archivos», la zona para elegir o soltar y «Recuperar con el índice».
5. La lista de archivos, una tarjeta por archivo con su pieza y sus evaluados.
6. «Cómo va», la cuenta, el estado y quién falta, en una región de estado.
7. Las acciones, «Descargar los trabajos ordenados» y «Guardar el avance», con sus mensajes.

No hay split screen ni bento grid. A 1100 px la asignación de 40 evaluados por archivo cabe en la columna con las casillas en varias filas, y partir la pantalla en dos dejaría la cuenta lejos de las casillas que la cambian.

## 3. Piezas por su nombre

| Pieza | Nombre | Regla |
| --- | --- | --- |
| Botón de P2 | Secondary button `botonSecundario`, después de los botones de hoy de la tarjeta | «Trabajos de los alumnos» (R27-001). Aparece solo con `carga_id` y `puede_subir`, y abre `#/secciones/{id}/trabajos`. No es un quinto paso del Camino ni lleva marca, badge ni color propio (AD-466) |
| Línea de la sección | Párrafo `text-base` en `tinta-suave` bajo el título | «{codigo} {nombre}, sección {numero}, {periodo}.» (R27-002), como `etiquetaSeccion` de P2 |
| Aviso de privacidad | Inline note `text-sm` en `tinta-suave`, sin fondo ni borde | «Los archivos no salen de su computadora. El sistema guarda solo cuántos evaluados tienen su trabajo.» (R27-003). Siempre a la vista, antes de la zona de archivos |
| Aviso de salida | Inline note `text-sm` en `tinta-suave`, debajo del aviso de privacidad | «Lo asignado vive solo en esta pestaña. Si sale sin descargar los trabajos ordenados, se pierde.» (R27-022). Se dice antes de que haga falta, no como error |
| Espera | `Espera` con `aria-busy`, como P4 y P12 | «Cargando los evaluados de la sección…» (R27-004). Sin el Esqueleto de lista, que es de P2, P5, P6 y P7 |
| Errores de la ruta 32 | `Mensaje tipo="aviso"` para el 409 y `Mensaje tipo="error"` con `role="alert"` para el 403 y la red | El 409 dice R27-005 y ofrece el Secondary button «Ir a Mis secciones». El 403 escribe el `detail` tal como llega (R27-006). Sin la lista de piezas ni la zona de archivos |
| Piezas del curso | Description list, un término por pieza | El término es el `rotulo` en `font-semibold` y la definición dice los tipos en minúsculas con punto («.pdf, .doc o .docx») y «Obligatoria» u «Opcional» escrito. El modo no se muestra con su nombre interno, sino como «Un archivo por alumno», «Un archivo por grupo» o «Libre» |
| Zona de archivos | La zona punteada de `SubirExport.tsx:115`, `border-dashed border-borde-campo`, con el `input type="file" multiple` oculto a la vista y con su foco | El botón visible «Elegir archivos» abre el diálogo, y la zona acepta además soltar archivos y .zip (R27-007). Soltar nunca es la única vía (*Dragging Movements*). Al arrastrar encima, el borde pasa a `foco` y vuelve al salir, sin animación. `accept` no filtra, porque un .zip de Blackboard trae otros tipos, y el control lo hace la lectura |
| Lectura | Región `role="status"` con texto, sin spinner | «Leyendo los archivos…» (R27-025) mientras se calculan las huellas. Los controles de la zona quedan activos y la lista crece archivo por archivo |
| Rechazos de la lectura | Un solo `Mensaje tipo="error"` con `role="alert"` y una lista `ul` dentro | Cada ítem dice el nombre abreviado y su motivo de R27-008. Los archivos que sí se leyeron siguen en la lista. El navegador sin `crypto.subtle` recibe R27-009 en lugar de la zona |
| «Recuperar con el índice» | Secondary button junto a «Elegir archivos», con su propio `input` oculto | Lee el `indice.csv` junto con los archivos ya elegidos y escribe el resultado con R27-017 en un `Mensaje` de estado o de error. Un índice de otra sección se rechaza como error y uno de otra carga como aviso |
| Tarjeta de archivo | Card `tarjeta`, una por archivo, en una lista `ul` sin viñetas y con `space-y-3` | Lleva en orden el nombre abreviado (las primeras 6 letras, «…» y la extensión, como `etiquetaAbreviada` de la prueba del paquete, así que «Diseño_final.pdf» se ve «Diseño….pdf»; nunca el nombre entero), la huella abreviada a 8 cifras con `tabular-nums`, el selector de pieza, el grupo de casillas de evaluados, sus avisos de coherencia y «Quitar archivo» como enlace de texto en `institucional`. Su encabezado es un h3 con el nombre abreviado |
| Selector de pieza | `select` nativo con la clase `campo` y su `label` visible «Pieza» | Una opción por pieza de la plantilla con su `rotulo`. Con una sola pieza va elegida desde el inicio |
| Casillas de evaluados | Fieldset con `legend` visible «Evaluados de este archivo» y una casilla por evaluado, en una grilla que se parte en filas (`flex flex-wrap gap-2`) | Cada casilla es un `input type="checkbox"` de al menos 24 px con su código como `label`, de 44 px de alto en total, y su nombre accesible dice el código y el archivo abreviado (US-378). Solo aparecen los evaluados de la ruta 32. Debajo del grupo va «{n} marcados» en `text-sm` y `tinta-suave`. No hay arrastrar, solo casillas (*Bulk Actions*) |
| Avisos de coherencia | `Mensaje tipo="aviso"` dentro de la tarjeta del archivo, debajo de las casillas | Los textos de R27-013. No impiden descargar ni guardar, y no van en rojo |
| «Cómo va» | Sección con encabezado h2 y una región `role="status"` y `aria-atomic="true"` que existe vacía desde el primer dibujo | La cuenta «{l} de {e} evaluados con su trabajo» (R27-010) en `text-base` y `font-semibold`, el badge del estado y, debajo, quién falta (R27-011) y la nota de AD-456 (R27-024). Se actualiza al marcar o desmarcar, como un solo mensaje y sin mover el foco (*Contextual Live Badge Updates*) |
| Badge del estado | Badge `rounded-full`, `text-xs` y `font-semibold`, como el de las pestañas de P4 | «Completo» en `hecho-texto` sobre `hecho-fondo` e «Incompleto» en `ahora-texto` sobre `ahora-fondo`, con la frase de R27-012 al lado en `text-sm`. La palabra dice el estado sin el color. Nunca dice «Revisado» |
| Descargar | Primary button `boton`, el único de P14 | «Descargar los trabajos ordenados» (R27-014). Mientras arma el paquete dice «Preparando los trabajos ordenados…» (R27-026), queda `disabled` y una región `role="status"` con `sr-only` dice lo mismo. Al terminar, el foco vuelve al botón. Está habilitado siempre que haya evaluados, también con evaluados sin trabajo |
| Guardar el avance | Secondary button `botonSecundario`, a la derecha de Descargar o debajo a 375 px | «Guardar el avance» (R27-014). Mientras espera dice «Guardando el avance…» (R27-027). El 201 escribe R27-015 en un `Mensaje` de estado junto al botón, y el 409 y el 422 escriben el `detail` en un `Mensaje` de error, con «Volver a abrir la pantalla» como Secondary button en el 409 (*Submit Feedback*) |
| Sección sin evaluados | `Mensaje tipo="aviso"` en lugar de la zona, la lista, «Cómo va» y las acciones | «La sección no tiene alumnos evaluados, así que no hay trabajos que juntar.» (R27-023) |
| Línea de P7 | Texto `text-sm` en `tinta-suave` dentro del ítem de la sección, debajo de la línea del R-17 | Los textos de R27-018 a R27-021 según `trabajos.estado`, sin columna, color, badge ni icono. Sin el campo o con `null`, la línea no se dibuja |

## 4. Estados que se revisan

Cada estado se revisa a 375 y a 1100 px con la API simulada y con archivos inventados: la espera, el 403, el 409, el error de red, la sección sin evaluados, la sección sin archivos, la lectura en curso, un rechazo, la asignación incompleta, la completa, un aviso de coherencia, la recuperación correcta y la de otra sección, la descarga en curso, el avance guardado y el 409 al guardar. Ningún estado muestra un nombre de alumno, un correo ni el nombre original entero de un archivo.

## 5. Lo que no se hace

- Mostrar el nombre original entero de un archivo, en la tarjeta, en un mensaje, en el `title` ni en el nombre accesible, porque puede traer el nombre del alumno.
- Guardar lo asignado en `localStorage`, `sessionStorage` o IndexedDB, o mandar en una petición un archivo, una huella, un nombre de archivo o un código. La ruta 33 lleva solo cuentas.
- Un toast, un modal propio o una ventana de confirmación para avisar que se pierde lo asignado. El aviso va escrito en la pantalla desde el inicio, y al cerrar la pestaña con cambios sin descargar decide el diálogo nativo de `beforeunload`.
- Arrastrar como única forma de elegir archivos o de asignar un archivo a un alumno.
- Un spinner, una barra de progreso o un porcentaje como única señal de la lectura o del armado del paquete. El estado se escribe.
- Un segundo Primary button. «Guardar el avance» es secundario, porque lo que se entrega es el paquete.
- Deshabilitar «Descargar los trabajos ordenados» como pista de que falta un trabajo. La cuenta y quién falta se escriben, y el paquete con evaluados sin trabajo es válido.
- Un estado que se distinga solo por su color, o la palabra «Revisado», porque el sistema no revisa el contenido de los trabajos.
- Un control para la rúbrica de medición. Desde la enmienda del 2026-12-18 la arma el sistema al descargar (US-380), así que P14 no suma botón, casilla ni pieza para ella, «Qué pide su curso» no la nombra con la plantilla general y un archivo con el nombre de una rúbrica del sistema se rechaza como cualquier otro rechazo, con «La arma el sistema al descargar.» (R27-031).
- Una fecha, un plazo o un «vence», porque el sistema no guarda fechas de entrega.
- Un quinto paso del Camino de P2, un badge o una marca «Ahora» para los trabajos (AD-466).
