# Registros de decisiones de arquitectura (Architecture Decision Records, ADR) del sistema de medición ABET

> **Estado 2026-10-28.** Los seis ADR del producto mínimo viable (MVP) están en estado «Propuesta, pendiente de Jefferson». Pasan a «Aceptada y vigente» con el merge (la fusión del PR) que los trae a `develop`, y su fecha de cabecera se actualiza ese día.

Un ADR se escribe aquí cuando la decisión (a) es difícil de revertir, (b) condiciona código que todavía no existe o (c) responde a una obligación legal o de la universidad. Las decisiones pequeñas y reversibles van en la spec o en el plan.

## Índice

| ADR | Decisión | Decisión abierta que cierra | Historias que la exigen |
|---|---|---|---|
| [ADR-001](ADR-001-base-fuente-de-verdad.md) | La base de datos es la única fuente de verdad y su esquema solo cambia por migraciones de Flyway | J-06 (traslado de `bd/` al Back) | US-01, US-07, US-15 |
| [ADR-002](ADR-002-neon-us-east-1-datos-inventados.md) | La base vive en Neon en us-east-1, la aplicación entra con un solo rol y solo admite códigos inventados hasta la autorización | J-02 (un solo rol `abet_app`); D-10 sigue en espera de la universidad | US-01, US-02, US-03, US-08 |
| [ADR-003](ADR-003-backend-python-fastapi.md) | El Back es Python 3.12 con FastAPI y la biblioteca `abet_carga` | J-01 | US-07 a US-16 |
| [ADR-004](ADR-004-sesion-propia-mismo-origen.md) | La sesión es propia, viaja en una cookie HttpOnly y el Front y la API comparten origen | J-03 (depende de J-02) | US-05, US-06, US-20 |
| [ADR-005](ADR-005-r17-desde-la-vista.md) | El R-17 se genera desde `v_r17_por_pi` con valores calculados, sin fórmulas ni personas | D-08 y D-12 quedan abiertas | US-15, US-16 |
| [ADR-006](ADR-006-historias-gherkin-auditadas.md) | Ninguna historia entra a la spec sin Gherkin en español y sin pasar la auditoría de refutación | J-09 (dónde corre la prueba de humo) | Todas |
| [ADR-008](ADR-008-logros-por-pi-en-el-sistema.md) | Los logros por PI se muestran en el sistema desde `v_r17_por_pi`, con el alcance de cada usuario (spec 004) | J-21 a J-26 de la spec 004 | US-37 a US-44 (spec 004) |
| [ADR-009](ADR-009-declaracion-de-mejora-en-el-sistema.md) | Las causas y las acciones de mejora se declaran en el sistema y el R-17 las escribe desde la base (spec 005; enmienda ADR-005 y el invariante 8 de ADR-008) | J-29 a J-41 de la spec 005 | US-45 a US-54 (spec 005) |
| [ADR-010](ADR-010-resumen-del-curso.md) | El resumen del curso se muestra a la coordinación en el sistema, desde la ruta 20 (spec 009; enmienda dos frases de ADR-008) | J-60 a J-63 de la spec 009 | US-91 a US-94 |
| [ADR-011](ADR-011-evolucion-y-competencias.md) | P8, P9 y P10 idénticas al tablero de Power BI con la ruta 28 (spec 011, enmienda ADR-010, reemplaza la decisión del 2026-12-07) | D-57 para P8, P9 y P10. J-130 y J-131 siguen provisionales | US-180 a US-189 |
| [ADR-012](ADR-012-zip-de-los-r17-se-arma-en-el-back.md) | El .zip con los R-17 listos de un curso se arma en el Back, en la ruta 19, y la ruta 17 dice qué secciones están listas desde la misma función (spec 012; retoma la ruta 19 reservada por J-55) | J-78 a J-81 de la spec 012 | US-109 a US-112 |
| [ADR-013](ADR-013-identidad-visual-ulima.md) | El Front toma la identidad visual de la Universidad de Lima con tokens, fuentes del sistema y el logo del mismo origen (spec 014; enmienda los valores de la sección 12.4 de la arquitectura) | J-88 a J-93 de la spec 014; D-71 sigue abierta | US-119 a US-123 |
| [ADR-014](ADR-014-activacion-por-enlace.md) | Cada persona activa su cuenta con un enlace personal de un solo uso que Jefferson genera, con el token en el fragmento de la dirección, solo su hash en la base y un 410 único para el enlace que no sirve (spec 018; retoma la contraseña asignada de ADR-004) | D-83 a D-87 y J-121 a J-125 de la spec 018 | US-157 a US-174 (spec 018) |
| [ADR-015](ADR-015-tablero-por-rol.md) | P8, P9 y P10 muestran a cada cuenta la vista de su rol, con cada medida una sola vez, y la ruta 28 atiende al profesor sin nombres (spec 026; reemplaza en parte a ADR-011) | Las tres decisiones de Jefferson del 2026-12-17. J-209 y J-210 siguen provisionales | US-343 a US-361 (spec 026) |
| [ADR-016](ADR-016-paquete-de-trabajos-en-el-navegador.md) | El paquete de los trabajos de los alumnos se arma en el navegador del profesor con zip.js, sin subir los archivos, y el servidor guarda solo cuentas (spec 027; camino contrario al de ADR-012, que sigue vigente) | DA-01 del crítico de arquitectura y J-212 y J-213 de la spec 027 | US-362 a US-379 (spec 027) |

ADR-007 queda para la spec 002 de Capstone, en revisión en la rama `docs/002-capstone`, y pasa a «Aceptada y vigente» con la fusión de su spec. ADR-008 está aceptado y vigente desde el 2026-11-18, con la aprobación de la spec 004. ADR-009 está aceptado y vigente desde el 2026-11-18, con la aprobación de la spec 005, y su enmienda de ADR-005 y de ADR-008 entra en esos documentos con la tarea T011 del 2026-11-24, junto con el cambio del 2026-11-21 a un registro por indicador.

La autoridad final está en las migraciones de la base y en la spec aprobada. Si un ADR contradice a una de las dos, el ADR está mal y se corrige con un ADR nuevo que lo reemplaza.

## Cómo se lee un ADR de este proyecto

Cada ADR sigue el formato de IQBF-ULIMA_Front, en este orden.

1. Título con la decisión como frase.
2. Tabla de cabecera con **Estado**, **Fecha** y **Ámbito** (los archivos y carpetas que la decisión gobierna).
3. `## Decisión`, con el contexto y el porqué dentro, sin sección de contexto aparte.
4. `## Invariantes`, numeradas para citarlas en un PR o en una spec («ADR-002, invariante 3»).
5. `## Alternativas consideradas`, cada una con el motivo del descarte.
6. `## Consecuencias`, con el precio y las deudas conocidas.
7. `## Criterios de aceptación`, con bloques bash o SQL que dicen en un comentario qué se espera.
8. `## Lo que todavía NO está`, con lo que la decisión deja pendiente.

## Comprobarlos todos de una vez

Los criterios se corren cuando exista el código. Los de bash se corren desde la raíz del repositorio que indica el comentario, y los de SQL contra la base local de pruebas, nunca contra Production.

```bash
# Extrae todos los bloques de criterios para revisarlos antes de un PR de versión.
# Esperado: un bloque por criterio, con su línea «Esperado».
grep -n "Esperado" docs/00-vision/adr/ADR-*.md
```

## Deudas registradas en estos ADR

- ADR-001. El traslado de `bd/` al Back está hecho con su historia (T022 y T023), y falta archivar `ABET_ULIMA` en solo lectura.
- ADR-002. La guardia evita guardar un código real, pero no evita que el archivo llegue a la función de Vercel.
- ADR-003. Falta la prueba de que la función de Python arranca a tiempo en Vercel sin pandas.
- ADR-004. Falta probar que la reescritura de rutas de Vercel conserva la cookie de primera parte.
- ADR-005. La plantilla oficial del R-17 (D-08) sigue abierta, así que la plantilla vaciada es provisional.
- ADR-006. Falta la prueba de 30 minutos de pytest-bdd con `# language: es`.
- ADR-008. Sus criterios 1 a 3 esperan el código de la spec 004.
- ADR-009. Sus criterios 1 a 3 esperan el código del Back de la spec 005, y su enmienda a ADR-005 y a ADR-008 ya está escrita en esos documentos (T011, 2026-11-24).

## Lo que todavía NO está

1. **El principio de la constitución en el índice.** IQBF liga cada ADR a un principio de su constitución. La constitución de ABET ya existe en `.specify/memory/constitution.md` del Back y espera la ratificación de Jefferson, así que mientras tanto la columna equivalente es la decisión abierta que el ADR cierra.
2. **Un campo de ADR reemplazado.** Cuando un ADR reemplace a otro, la cabecera suma la fila **Reemplaza**.
