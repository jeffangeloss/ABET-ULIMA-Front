# ADR-011: Evolución del curso y competencias por estadío

| | |
|---|---|
| Estado | Decisión aceptada para la spec 011 por Jefferson el 2026-12-07. Implementación pendiente, con J-114 provisional |
| Fecha | 2026-12-07 |
| Enmienda | [ADR-010](ADR-010-resumen-del-curso.md#decisión) y la [sección 16.4 del contrato](../../03-api/contrato.md#164-lo-que-esta-sección-no-cubre), en la exclusión de las vistas por profesor |
| Ámbito | [Rutas 23 a 25](../../03-api/contrato.md#17-rutas-de-la-spec-011-evolución-del-curso-y-competencias-por-estadío), [P9 y P10](../../01-arquitectura/frontend.md#17-spec-011-evolución-del-curso-y-competencias-por-estadío), US-100 a US-104 y BR-RESULTADOS-16 a BR-RESULTADOS-19 |

## Decisión

La coordinación consulta la evolución de un curso en P9 y las competencias por estadío en P10. La decisión «idéntica con profesor» del 2026-12-07 extiende la visibilidad de nombres prevista por FR-012 de la spec 010 solo a P9 y P10 y sus rutas 23 a 25 (D-57 y BR-RESULTADOS-10). P6 y P8 conservan el orden por número de sección y la omisión de nombres. En el libro R-17 los nombres aparecen solo en D10.

P9 usa la ruta 23 para el histórico y la 21 para seleccionar curso (J-73). P10 usa la ruta 24 para la matriz y el detalle y la 25 para la evolución. Las tres rutas aplican el filtro de profesor a las secciones visibles antes de agregar. La consulta de las competencias en `abet_carga/resultados.py` es el valor provisional de J-74.

La tabla ordena por porcentaje y los gráficos por promedio, aprobados o secciones en la meta, según AD-109. J-114 propone dibujar el área y las barras en el Front con gráficos vectoriales escalables (Scalable Vector Graphics, SVG), sin dependencias nuevas. Las pantallas muestran las cifras y las leyendas en texto y toman los indicadores del Back.

## Invariantes

1. Las rutas 23 a 25 requieren sesión y rol COORDINADOR. Las rutas 24 y 25 entregan mediciones dentro del alcance CARRERA.
2. Los nombres de docentes solo aparecen bajo `profesores` y proceden de las secciones visibles. Con cualquier selección, cada sección aporta una sola vez. Las listas cerradas excluyen datos de estudiantes y de cuenta.
3. P9 trabaja con alumnos por indicador de desempeño (performance indicator, PI). P10 trabaja con mediciones de estudiante por PI dentro de cada celda y su matriz conserva el orden de competencia y estadío.
4. Las tablas ordenan el porcentaje de mayor a menor, con nulos al final. El color depende del rango visible de cada tabla y la meta absoluta conserva su texto.
5. Cada gráfico sigue su propio orden descendente de FR-011. Los nulos quedan al final y el año y el ciclo desempatan en orden ascendente. El área deja un hueco si falta el promedio. Un periodo sin calificados o sin nivel esperado queda sin barra de alumnos o mediciones.

## Alternativas consideradas

J-73 contempla un modo de varios periodos en la ruta 20 o una pestaña en P8. La propuesta da al histórico una ruta y una pantalla propias, con enlaces desde el menú, P7 y P8.

J-114 deja disponible una biblioteca de gráficos si la revisión identifica una necesidad que el SVG sin dependencias nuevas no cubre.

## Consecuencias

- El Front representa las respuestas filtradas de las rutas 23 a 25. El selector «Profesor» empieza en «Todos» y P10 aplica la misma selección a la matriz, al detalle y a la evolución.
- La franja «Cifras provisionales.» acompaña cualquier respuesta que contenga cifras provisionales (J-76).
- Con D-60 abierta, P10 muestra el mapeo de Ambiental y comunica la falta de mapeo en Industrial.

## Criterios de aceptación

Los criterios corresponden a T030 a T032 y T040 a T045. Las pruebas usan las secciones y los docentes inventados de la spec 011.

```bash
# Front, después de implementar T040 a T045.
# Esperado en el clúster desechable de la spec 011, P9 muestra 80,0 %, 66,7 % y 60,0 %.
# P10 muestra 60,0 %, 80,0 % y 90,0 % para G4. Ambas verifican filtro, orden y gráficos.
npx playwright test e2e/humo_evolucion.spec.ts e2e/humo_competencias.spec.ts
```

Los escenarios `evolucion_del_curso.feature` y `competencias_por_estadio.feature` verifican el alcance, los errores y las listas cerradas de las tres rutas. Los escenarios `pantalla_evolucion_del_curso.feature` y `pantalla_competencias.feature` verifican que la pantalla refleje el filtro, los gráficos y las tablas conforme a FR-011.

## Lo que todavía queda pendiente

D-32, D-38, D-59 y D-60 conservan los valores provisionales de la spec 011. D-57 queda decidida para P9 y P10, con la decisión general todavía provisional. J-73, J-74, J-76, J-77 y J-114 conservan sus valores provisionales. J-77 sitúa la construcción después de la spec 010 y fuera de la ventana congelada de capacitación. La autorización para empujar y fusionar corresponde a T054.
