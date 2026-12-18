# ADR-016: El paquete de los trabajos de los alumnos se arma en el navegador

| | |
|---|---|
| **Estado** | Propuesta (spec 027 del Back), hasta la aprobación de Jefferson y el código de la spec |
| **Fecha** | 2026-12-18 |
| **Enmienda** | Ninguna. ADR-012 sigue gobernando el .zip de los R-17, que se arma en el Back, y esta decisión explica por qué el paquete de los trabajos va por el camino contrario |
| **Ámbito** | Las rutas 32 y 33 y el campo `trabajos` de la ruta 17 de `docs/03-api/contrato.md` (sección 25), `src/pantallas/TrabajosDeLosAlumnos.tsx` (P14), `src/servicios/paquete_trabajos.ts`, `src/servicios/cuentas_trabajos.ts`, `src/pantallas/MisSecciones.tsx` (P2), `src/pantallas/Avance.tsx` (P7) y la dependencia `@zip.js/zip.js` |

## Decisión

La coordinación de Ambiental pide que el Portafolio de Medición lleve, junto al R-17 de cada sección, el trabajo de cada alumno evaluado, ordenado y con su nivel. Hoy el profesor descarga los trabajos de Blackboard, los renombra a mano y los sube a la carpeta de su sección. El sistema conoce a los evaluados y sus niveles, porque vienen del export publicado, pero no conoce los archivos.

Los archivos no viajan al servidor. P14 los lee en el navegador del profesor, sueltos o dentro del .zip de «Descargar todo» de Blackboard, calcula la huella SHA-256 de cada uno con Web Crypto, deja que el profesor diga de quién es cada archivo y arma un paquete con los archivos renombrados y un `indice.csv` con el código, el grupo, los archivos, el nivel de cada PI del export publicado, el estado y las huellas. El paquete se descarga con una URL de Blob, sin petición. El servidor recibe solo cuentas, en la ruta 33, y la coordinación ve en la ruta 17 cuántos evaluados tienen su trabajo, sin códigos.

Las razones son tres. Los trabajos traen el nombre del alumno y, en algunos cursos, su cara y su voz, y la autorización de datos reales del 2026-11-19 (D-10) cubre los datos del export y no esos documentos. Vercel corta cada petición en 4,5 MB, y un ciclo de cinco cursos de Industrial pesa unos 388 MB, con 24 de sus 133 archivos por encima de ese corte. Los archivos ya viven en Blackboard, así que guardarlos en el sistema los duplicaría y gastaría el cupo de transferencia del plan gratuito de Neon.

El paquete usa `@zip.js/zip.js` 2.25.1 exacta, sin dependencias y con licencia BSD-3-Clause, cargada con `import()` solo al abrir P14, para no sumar su peso a las demás pantallas. Con `passThrough`, un archivo que vino de un .zip entra al paquete con su método y su CRC sin volver a comprimirse, y un archivo suelto entra sin comprimir. La prueba técnica `prueba_paquete_027/` pasó 33 de 33 comprobaciones con esa versión, también con nombres en cp437 y con ZIP64. Las versiones 2.26.0 y 2.27.0 no cumplen la regla de 14 días de antigüedad de las dependencias.

Las decisiones de la spec 027 que esta decisión recoge son AD-459 (cuentas en lugar de códigos), AD-461 (zip.js), AD-462 (nombres del paquete), AD-463 (forma del índice), AD-464 (huella y tope) y AD-467 (la única ruta con códigos), con J-212 (tope de 100 MB por archivo) y J-213 (separador del índice).

Enmienda del 2026-12-18. Claudia León eligió como valor provisional de D-123 que el sistema arme la rúbrica de medición (US-380 de la spec 027). P14 la escribe en el navegador, al descargar, como un libro .xlsx por trabajo con el código y el nivel por PI de sus evaluados, junto al descriptor de su estadío (AD-473), y suma una sola rúbrica general por paquete con los descriptores de `abet.rubrica_nivel` en la hoja del estadío de cada PI, las dos con zip.js y sin otra dependencia (AD-469 a AD-474). Los datos llegan en la ruta 32, así que el armado no hace ninguna petición nueva.

## Invariantes

1. Ningún archivo de un alumno sale del navegador. P14 no hace ninguna petición con un archivo, una huella, un nombre de archivo ni un código, salvo la lectura de la ruta 32.
2. Lo asignado vive solo en la memoria de la pestaña, sin `localStorage`, `sessionStorage` ni IndexedDB. Al salir se pierde, y P14 lo avisa en la pantalla y con `beforeunload` mientras haya cambios sin descargar.
3. El servidor guarda solo cuentas por pieza, de 0 a 5000, y calcula por su cuenta los evaluados y si la revisión está completa. El Front repite la regla con la misma prueba.
4. La ruta 32 es la única ruta JSON que trae códigos de estudiante, y solo para el profesor asignado o la coordinación que dicta la sección (sección 25.5 del contrato).
5. El nombre de cada archivo del paquete sale del número de sección, del código o del número de grupo y de la pieza en ASCII, nunca del nombre original, que puede traer el nombre del alumno. El número de grupo sale del menor código de sus integrantes, así que no cambia entre sesiones.
6. Un archivo de más de 100 MB, cifrado, con un método distinto de STORE o DEFLATE o con una ruta que sale de la carpeta se rechaza con su motivo antes de leerlo entero, y la pantalla nunca muestra entero el nombre original.
7. Ningún trabajo, paquete ni índice real entra al repositorio. Las pruebas usan archivos inventados que crean en memoria.
8. Las rúbricas del sistema son derivadas. Sus nombres terminan en `_Rubrica_de_medicion.xlsx` o `_Rubrica_general.xlsx`, ninguna pieza de una plantilla empieza con «Rubrica», no cuentan en la ruta 33 ni en «completa», el índice las nombra sin huella y la lectura rechaza un archivo con su nombre (enmienda del 2026-12-18).

## Alternativas consideradas

**Subir los trabajos al Back y armar el paquete allí, como el .zip de los R-17 (ADR-012).** Se descarta por las tres razones de la decisión. El .zip de los R-17 se arma en el Back porque cada R-17 sale de la base y pesa unos 30 KB, y los trabajos no salen de la base y pesan cientos de MB.

**Guardar los trabajos en Vercel Blob o en otro almacenamiento.** Se descarta porque los documentos con nombre, cara y voz quedarían fuera de la autorización D-10 y porque sumaría un costo mensual que el proyecto no tiene.

**Guardar en la base la lista de códigos con trabajo.** Se descarta porque la coordinación necesita cuántos faltan y no quiénes, y una lista de códigos abriría una segunda ruta con datos de alumnos (AD-459).

**Recordar lo asignado en el almacenamiento del navegador.** Se descarta porque quedaría en una computadora compartida. «Recuperar con el índice» rearma lo asignado desde el `indice.csv` del paquete descargado, por la huella de cada archivo (US-377).

**Escribir el formato .zip a mano.** Se descarta porque zip.js ya resuelve `passThrough`, los nombres en cp437 y ZIP64, como mostró la prueba técnica, y el formato a mano repetiría ese trabajo sin una prueba propia. No se probó otra biblioteca.

## Consecuencias

- El contrato suma la sección 25 con las rutas 32 y 33, el campo `trabajos` de la ruta 17 y la excepción de la sección 25.5.
- La base suma cuatro tablas inmutables en V1_23 y `abet_app` gana SELECT en ellas e INSERT por columnas solo en las dos de revisión.
- El Front suma una dependencia de producción, `@zip.js/zip.js` 2.25.1, que se instala con `--save-exact --ignore-scripts` y se carga solo en P14.
- La huella usa `crypto.subtle.digest`, que necesita el archivo entero en memoria, así que con 100 MB de entrada la prueba midió de 340 a 514 MB de memoria del navegador. Por eso el tope de J-212 se aplica antes de leer el archivo.
- Si el profesor cierra la pestaña sin descargar, pierde lo asignado. La ruta 33 guarda solo las cuentas, y el paquete descargado sirve para recuperar.
- Las plantillas de cada curso, el paquete por SO y la marca de que el paquete llegó al Portafolio quedan para después (D-126 de la spec 027).
- Desde la enmienda del 2026-12-18, cada libro .xlsx se escribe a mano con sus cinco partes y relaciones, así que su apertura sin aviso de reparación se comprueba en LibreOffice Calc y en Microsoft Excel con datos inventados (SC-174). El tipo del instrumento espera a D-129, y los criterios con peso no van, porque Claudia León cerró D-128 con las rúbricas de cada SO según el estadío. La unión del nivel con su descriptor sigue la equivalencia de las rúbricas oficiales por estadío (AD-473), que cerró D-130, y la rúbrica general muestra la hoja del estadío de cada PI (AD-474).
