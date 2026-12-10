# ADR-011: P8, P9 y P10 idénticas al tablero de Power BI

| | |
|---|---|
| Estado | Decisión aceptada para la enmienda de la spec 011 por Jefferson el 2026-12-09. Reemplaza la decisión del 2026-12-07, que queda como historia. Implementación en curso, con J-130 y J-131 provisionales |
| Fecha | 2026-12-09 |
| Enmienda | [ADR-010](ADR-010-resumen-del-curso.md#decisión) y la [sección 16.4 del contrato](../../03-api/contrato.md#164-lo-que-esta-sección-no-cubre), en la exclusión de nombres de docentes |
| Ámbito | [Ruta 28](../../03-api/contrato.md#17-ruta-de-la-spec-011-las-filas-del-tablero-para-p8-p9-y-p10), [P8, P9 y P10](../../01-arquitectura/frontend.md#17-spec-011-p8-p9-y-p10-idénticas-al-tablero), `design-system/abet-ulima/pages/tableros.md`, US-180 a US-189 y BR-RESULTADOS-16 a BR-RESULTADOS-19 |

## Contexto

Jefferson pide el 2026-12-09 que P8, P9 y P10 aparezcan «IDENTICO PARA AYUDAR AL PROFESOR» al tablero de Power BI de Stefanny Montaño. Ese tablero filtra con segmentadores que se afectan entre sí, muestra los nombres de los profesores y suma sus medidas en el visor. La decisión del 2026-12-07 daba a P9 y P10 tres rutas propias (23 a 25) con un filtro de profesor que el Back aplicaba antes de agregar, y dejaba a P8 sin nombres y con la ruta 20. Con ese diseño cada segmentador exigiría una petición nueva, y un segmentador cruzado multiplicaría las combinaciones que el Back tendría que resolver.

## Decisión

1. **Una lectura.** P8, P9 y P10 leen una sola vez la ruta 28, `GET /api/tablero`, que entrega una fila por PI de cada carga PUBLICADA del alcance de la coordinación, con los profesores de cada sección y la competencia y el estadío de cada fila. Ningún segmentador pide otra respuesta (AD-240).
2. **Sumas en el navegador.** `src/servicios/tablero.ts` suma con enteros, con promedio en centésimos, porcentaje en décimos y la mitad hacia arriba, y `enMeta` compara décimos. Los vectores de `tests/tablero/vectores_redondeo.json` los corren el Front en Vitest y el Back contra PostgreSQL con `ABET_FRONT_RAIZ`, de modo que las dos mitades no discrepan (AD-241).
3. **Tokens Frontier solo en el lienzo.** Los tokens `tablero-*` del tema Frontier de Power BI viven en `@theme` y se usan únicamente dentro del lienzo de las tres pantallas, ancho y de proporción 16:9 desde 1180 px. El título, la franja provisional y el botón del R-18 siguen el `MASTER.md` (AD-243).
4. **Segmentadores que se filtran entre sí.** Cada segmentador es una función pura sobre un estado en memoria, que nunca pasa a `localStorage` ni a `sessionStorage`, y cada uno ofrece solo los valores que dejan los demás (AD-242).
5. **El clic en un visual no filtra.** Una columna, una tajada o una fila no filtra los demás visuales. Es la única diferencia con el tablero, y se informa a Jefferson como J-131 (AD-252).
6. **Color.** P8 colorea el porcentaje de cada sección con `en_meta` y la meta del R-17, sin color si es nulo y con «Sin meta definida». P10 colorea por rango, con el corte en el mínimo más el 80 % de la diferencia y todo en el tramo alto si el rango es cero. El tablero usa cortes fijos en 0,79 y 0,8, y esa diferencia queda como J-130 (AD-244).
7. **Nombres de docentes.** La excepción de D-57 y BR-RESULTADOS-10 alcanza a P8, P9 y P10 y a la ruta 28. P6 conserva la omisión de nombres. En el libro R-17 los nombres aparecen solo en D10 (AD-251).
8. **Retiro.** Las rutas 23 a 25 se retiran antes de publicarse, y las rutas 20 y 21 siguen publicadas (AD-245).

## Invariantes

1. La ruta 28 requiere sesión y rol COORDINADOR, responde con `Cache-Control: no-store` y no trae correos, identificadores de cuenta ni datos de estudiantes.
2. Los nombres de docentes solo aparecen bajo `profesores` de cada sección. Una sección cuenta una sola vez, con cualquier selección de segmentadores.
3. Una sección suma sus filas visibles. Su porcentaje es nulo si sus PI traen niveles esperados distintos o algún `logrados` nulo, y su meta es nula si difieren. «% Profesores Aprobados» cuenta secciones, como la medida del tablero (AD-248).
4. Un valor sin dato se escribe «(En blanco)» en un segmentador y «Sin dato» en una celda, y nunca se dibuja como 0.
5. Cada gráfico lleva debajo una tabla `sr-only` con las mismas cifras que dibuja.

## Alternativas consideradas

- **Mantener las rutas 23 a 25 con filtro en el Back.** Se descarta porque cada combinación de segmentadores cruzados pediría una respuesta distinta y el Back tendría que resolver el filtrado cruzado.
- **Pedir al Back las medidas ya sumadas.** Se descarta porque las medidas dependen de la selección del segmentador, y repetir la lógica en dos lados duplica el riesgo de redondeos distintos. Los vectores compartidos cubren ese riesgo en la opción elegida.
- **Una biblioteca de gráficos.** Se descarta porque las tablas `sr-only`, los tokens propios y los visuales de caja fija se dibujan con SVG y Tailwind sin dependencias nuevas (J-24 de ADR-008, J-114).
- **Que un clic en un visual filtre, como el tablero.** Se pospone, porque duplica el estado de filtros y exige foco y teclado propios. Queda como J-131.
- **Usar los cortes fijos del tablero en P8.** Se descarta porque el sistema ya calcula la meta de cada sección con el R-17, y J-130 lo deja para decisión de Jefferson.

## Consecuencias

- El Front lee una sola respuesta, con tope de 10 000 filas y un 413 si lo supera, y calcula todo en memoria. Un cambio de segmentador redibuja al instante y no toca la red.
- La respuesta incluye nombres de docentes. La excepción de BR-RESULTADOS-10 y la omisión en P6 se verifican con pruebas de lista cerrada.
- Los tokens `tablero-*` tienen pares de contraste en `src/componentes/estilos.ts`. La serie dos conserva su relleno y lleva un borde de 1 px para llegar a 3 a 1 (AD-243).
- La ruta `#/evolucion` desaparece y la reemplaza `#/historico`. Los menús dicen «Resumen del curso», «Histórico por profesor» y «Competencias por nivel». Los diseños `p9-evolucion.md` y `p10-competencias.md` se eliminan y `tableros.md` los reemplaza.
- La versión prevista es la 0.8.0, después de la 0.7.0 de la spec 018 (J-132).

## Criterios de aceptación

Las pruebas usan las secciones y los docentes inventados de la spec 011.

```bash
# Front, con la API simulada de e2e/api_simulada.ts.
npx vitest run tests/tablero
# Humo y capturas lado a lado con el tablero (T045 ampliada).
npx playwright test e2e/humo_tablero.spec.ts
```

## Historia, decisión del 2026-12-07 (reemplazada)

La decisión «idéntica con profesor» del 2026-12-07 extendía la visibilidad de nombres de FR-012 de la spec 010 solo a P9 y P10 y a sus rutas 23 a 25 (D-57 y BR-RESULTADOS-10), y P6 y P8 conservaban el orden por sección y la omisión de nombres. P9 usaba la ruta 23 para el histórico y la 21 para elegir curso (J-73), y P10 la ruta 24 para la matriz y la 25 para la evolución, con el filtro «Profesor» aplicado por el Back a las secciones visibles antes de agregar. La tabla ordenaba por porcentaje y los gráficos por promedio, aprobados o secciones en la meta (AD-109), y J-114 dibujaba el área y las barras con gráficos vectoriales escalables (Scalable Vector Graphics, SVG). Ese diseño no llegó a publicarse. La enmienda del 2026-12-09 lo sustituye entero, y de él sobreviven D-57 ampliada a P8, J-114 sin biblioteca de gráficos y las rutas 20 y 21.

## Lo que todavía queda pendiente

J-130 (color de P8 con la meta del R-17), J-131 (el clic en un visual no filtra) y J-132 (versión 0.8.0) conservan sus valores provisionales. D-32, D-38, D-59, D-60, J-73, J-74, J-76 y J-77 conservan los de la spec 011. La autorización para empujar y fusionar corresponde a T054.
