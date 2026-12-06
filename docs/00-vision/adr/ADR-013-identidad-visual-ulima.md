# ADR-013: El Front toma la identidad visual de la Universidad de Lima con tokens, fuentes del sistema y el logo del mismo origen

| | |
|---|---|
| **Estado** | Aceptada (spec 014 del Back, aprobada por Jefferson en el chat el 2026-12-05, «Apruebo la spec 014»), vigente con el código de la spec 014 cuando su PR se fusione después del 12-12-2026 |
| **Fecha** | 2026-12-05 |
| **Enmienda** | Los valores de los tokens de la sección 12.4 de `docs/01-arquitectura/frontend.md` (FR-017 de la spec 008). Sus nombres, la función de contraste y J-59 no cambian |
| **Ámbito** | `src/index.css`, `src/componentes/estilos.ts`, `Titulo.tsx`, `Mensaje.tsx`, `Espera.tsx`, `ComoVaSuSeccion.tsx`, `src/App.tsx`, `src/pantallas/ResultadoCarga.tsx`, `MisLogros.tsx`, `ResumenCurso.tsx` y `public/logo-ulima.svg` |

## Decisión

El sistema de medición se ve como un sistema de la Universidad de Lima. Los tokens del bloque `@theme` toman los valores medidos en ulima.edu.pe el 2026-12-05 y conservan sus nombres, porque cada nombre dice la función del color y no su tono (AD-145). El naranja de la marca, #FF5117, solo decora sobre blanco, en la franja del borde de la página y en el subrayado del menú, porque con texto blanco da 3,26 a 1. La acción lleva un naranja más hondo, #C93C0C, que da 5,08 a 1 con el texto blanco (J-89).

La letra DIN de la universidad es comercial, así que la pila nombra DIN Next LT Pro para el equipo que la tenga y sigue con Bahnschrift, la DIN de Windows, y en los títulos con DIN Alternate de macOS, sin declarar ni descargar fuentes (J-59 y J-88).

El logo oficial es una copia saneada en `public/logo-ulima.svg`, sin código, sin referencias y sin metadatos de Inkscape, que el encabezado muestra como `<img>` con el nombre «Universidad de Lima», sin enlace y sin foco (J-90). Su uso en `develop` espera la confirmación de D-71.

Las mayúsculas son de CSS y quedan en el nombre del sistema, el menú, el título de cada pantalla y las cabeceras de tabla, así que el texto del DOM y el nombre accesible no cambian (J-91). Los colores de los datos, el verde y el ámbar de la meta y los azules de P6 y P8, no cambian, porque el gris ya significa «pendiente» en el sistema (J-92), y el paso actual conserva su ámbar para no confundirse con el botón (J-93).

## Invariantes

1. Ningún par de texto y fondo en uso queda bajo 4,5 a 1, ni un borde, anillo o marca bajo 3 a 1.
2. `marca` nunca es color de texto ni va sobre el papel.
3. El Front no declara fuentes, no sirve archivos de fuentes y no carga recursos de otro dominio.
4. El logo no es un enlace, no toma el foco y no trae código ni referencias.
5. Ningún texto que muestra una pantalla cambia con la identidad.

## Alternativas consideradas

**El naranja #FF5117 en los botones, como en el sitio de la universidad.** Se descarta porque el texto blanco no llega a AA.

**Alojar una DIN libre, como D-DIN.** Se descarta en esta spec porque exige cambiar J-59 y la prueba de recursos de la spec 008. Queda para una spec aparte.

**El logo como componente de React o pedido a ulima.edu.pe.** Se descarta, porque el componente suma sus 11 KB al JavaScript y el pedido expone a cada profesor a otro dominio.

**Franja como nodo con posición absoluta.** Se descarta, porque a 768 px tapa el contenido y suma un nodo (AD-152). La franja es un borde del contenedor de la página.

## Consecuencias

- `tests/spec014/identidad_visual.test.tsx` y `e2e/identidad_ulima.spec.ts` prueban los 21 escenarios de la spec 014.
- La rama `feat/012-zip-r17-coordinacion` hereda el estilo nuevo en P7 por los tokens y por `botonSecundario`, sin conflicto en `Avance.tsx`.
- El logo entra al historial del repositorio público al empujar la rama, y su retiro posterior no lo borra de git.
