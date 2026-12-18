# ADR-015: P8, P9 y P10 muestran a cada cuenta la vista de su rol, con cada medida una sola vez

| | |
|---|---|
| **Estado** | Propuesta, pendiente de Jefferson (spec 026 del Back, auditada el 2026-12-17), vigente con la fusión del PR de la spec. J-209 y J-210 siguen con su valor provisional |
| **Fecha** | 2026-12-17 |
| **Reemplaza** | En parte a [ADR-011](ADR-011-evolucion-y-competencias.md), en el contenido del lienzo de P8, P9 y P10 (la réplica idéntica del tablero de Power BI) y en el rol de la ruta 28. Sus decisiones 1, 2, 4 y 5 siguen |
| **Ámbito** | [Ruta 28](../../03-api/contrato.md#175-cambio-del-2026-12-17-el-tablero-por-rol-spec-026-propuesta), `src/servicios/rotulos.ts`, `src/servicios/tablero.ts`, `src/servicios/tablero_vistas.ts`, el módulo puro de piezas por vista de `src/servicios/`, `src/App.tsx`, `src/pantallas/ResumenCurso.tsx` (P8), `src/pantallas/HistoricoPorProfesor.tsx` (P9), `src/pantallas/CompetenciasPorNivel.tsx` (P10), `src/componentes/tablero/`, `tests/tablero/vectores_redondeo.json`, `design-system/abet-ulima/pages/tableros.md`, US-343 a US-361 y BR-RESULTADOS-23 a BR-RESULTADOS-25 |

## Decisión

ADR-011 hizo de P8, P9 y P10 una réplica idéntica del tablero de Power BI de Stefanny Montaño para la coordinación. El 2026-12-17 Jefferson revisa los gráficos por rol y decide tres cosas. El profesor ve el tablero solo de sus secciones. Un curso con un solo profesor se ve como curso y no como comparación de profesores. La coordinación de la carrera ve barras por curso, entra a un curso para ver a sus profesores y secciones, y es la única que ve los SO y las competencias. Pide además que el tablero se entienda con solo verlo, sin ruido y sin que dos gráficos digan lo mismo.

1. **Una vista por cuenta.** `vistaDelTablero(usuario)` de `src/servicios/rotulos.ts` da PROFESOR, CURSO o CARRERA a partir del rol y del alcance de la sesión, sin un campo nuevo en la ruta 28 (AD-440). La coordinación que también dicta ve la vista de su alcance. La tabla «Qué ve cada cuenta» de `pages/tableros.md` fija las piezas de cada vista.
2. **La ruta 28 atiende al profesor.** El guardián pasa a `puede_ver_tablero()`, que deja pasar a una cuenta activa PROFESOR o COORDINADOR, y el PROFESOR recibe sus secciones en todos sus periodos con `profesores` vacía (AD-436 y AD-437). `puede_ver_avance()` y las rutas 17, 19 a 22 y 29 no cambian.
3. **Piezas como datos.** Un módulo puro de `src/servicios/` arma las piezas de cada vista (tipo, título, subtítulo y filas con cifra, estado y nivel), y P8, P9 y P10 solo las dibujan (FR-314). La prueba de que ninguna medida se repite corre sobre ese modelo y no sobre el DOM (AD-448).
4. **Cada medida una sola vez.** Ninguna medida aparece en dos piezas de una pantalla, salvo la meta del 80 %. Salen Promedio Nota, % Profesores Aprobados y Alumnos Aprobados y Desaprobados, con la torta, la barra al 100 %, el gráfico de columnas, la tabla con fila Total, el área, las líneas de aprobados y las barras apiladas (AD-443).
5. **La meta en puntos y en alumnos.** La tarjeta de la meta es una barra con marca (bullet chart) que dice la distancia en puntos, y cada PI bajo la meta dice cuántos alumnos faltaron con la regla del R-17 sobre sus calificaciones sumadas (AD-442). El vector compartido `faltan_para_la_meta` lo corren Vitest y el Back.
6. **Orden por lejanía.** Profesores, secciones, cursos, SO y PI van de más lejos a más cerca de la meta, con el empate por nombre (AD-444). Para P8 enmienda el orden sin resultado de J-28, y queda como J-210 con ese valor provisional.
7. **Tres componentes en SVG propio.** Barras horizontales con fila de nivel 0 o 1 y marca de la meta, línea con marcadores y rótulo de dato, y gráficos pequeños (small multiples), sin dependencias nuevas (J-24 y J-114). Los componentes de hoy se borran cuando quedan sin usos.
8. **Descripción oficial a la vista.** Cada SO y PI lleva su descripción de `indicadores` en un globo propio que aparece con el puntero y con el foco y no lleva cifras (AD-451).

## Invariantes

1. La ruta 28 responde 200 solo a una cuenta activa PROFESOR o COORDINADOR, con `Cache-Control: no-store`, y no trae correos, identificadores de cuenta ni datos de estudiantes.
2. El profesor nunca ve un nombre de docente, tampoco el de quien comparte su sección, y su línea de contexto no lleva su propio nombre (AD-454).
3. Solo la vista CARRERA dibuja SO y competencias, y solo ella abre P10. El profesor y la coordinación del curso que abren P10 leen «Las competencias son de la coordinación de la carrera.».
4. Una cifra aparece una sola vez por pantalla, salvo la meta del 80 %, y la leyenda del estado va una sola vez bajo la línea de contexto.
5. Ningún estado depende solo del color. Cada fila dice «En la meta» o «Debajo de la meta», y cada gráfico lleva su tabla `sr-only` con las mismas cifras.
6. Un conteo que suma varios PI dice calificaciones, y uno de un solo PI dice alumnos.
7. El Front y el Back dan los mismos faltantes, porque los dos corren el vector `faltan_para_la_meta`.

## Alternativas consideradas

- **Mantener la réplica idéntica y solo abrirla al profesor.** Se descarta porque el profesor vería nombres de otros docentes y una torta, una tabla y una tarjeta que repiten la misma medida, lo contrario del pedido de Jefferson del 2026-12-17 de que ningún gráfico diga lo mismo que otro.
- **Un campo de vista en la ruta 28.** Se descarta porque la sesión ya separa PROFESOR, CURSO y CARRERA con `cuentaDe`, y un campo nuevo duplicaría esa regla en el Back (AD-440).
- **Dejar el tope de 10 000 filas.** Se descarta porque con las descripciones reales 10 000 filas pesan unos 5,8 MB, por encima de los 4,5 MB de Vercel (AD-439).
- **Sumar los faltantes de cada sección.** Se descarta porque 6 de 10 y 9 de 10 darían 2 faltantes, y el PI sumado, 15 de 20, pide solo 1 (AD-442).
- **El `title` nativo para la descripción de SO y PI.** Se descarta porque no aparece con el foco del teclado (AD-451).
- **Una biblioteca de gráficos.** Se descarta por J-24 y J-114, como en ADR-011.

## Consecuencias

- La versión se arma en cuatro PR con el mismo nombre de rama (AD-447). El primero, del Front, trae el contrato y el vector sin quitar nada. El segundo, del Back, el guardián, `profesores` vacía, `indicadores` y el tope. El tercero, del Front, las pantallas sin las medidas viejas. El cuarto, del Back, los `.feature` de pantallas de la spec 011 con los títulos nuevos y sin `filas[].so_descripcion`. El tercero y el cuarto se fusionan seguidos, porque la CI del Back exige títulos de pruebas del Front.
- `pages/tableros.md` suma la sección del tablero por rol, que manda sobre sus secciones 3 a 5, y conserva los tokens `tablero-` que se siguen usando (AD-449).
- El humo cruza el porcentaje con nivel 3 o 4 de la ruta 20 en vez de «Promedio Nota» (AD-450).
- Las direcciones `#/resumen`, `#/historico` y `#/competencias`, la lectura única de la ruta 28, los segmentadores cruzados y la entrada al R-18 no cambian.

## Criterios de aceptación

Las pruebas usan solo datos inventados.

```bash
# Front, con la API simulada. Esperado: los vectores, incluido faltan_para_la_meta, y las pruebas de la spec 026 en verde.
npx vitest run tests/tablero tests/spec026
# Humo de las tres vistas. Esperado: el profesor ve sus secciones sin nombres y la carrera ve SO y competencias.
npx playwright test e2e/humo_026.spec.ts
```

## Lo que todavía NO está

1. J-209 (la leyenda «Competencias y Student Outcomes» solo bajo el lienzo de P8 y P10 de la carrera) y J-210 (el orden de los profesores por lejanía en P8) esperan la palabra de Jefferson.
2. El código de los cuatro PR, que empieza con T780 de la spec 026 después de la aprobación.
3. El clic en una barra sigue sin filtrar las demás piezas (AD-252 de la spec 011).
