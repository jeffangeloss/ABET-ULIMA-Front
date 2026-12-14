# ADR-012: El .zip de los R-17 se arma en el Back

| | |
|---|---|
| **Estado** | Aceptada (spec 012 del Back, aprobada por Jefferson en el chat el 2026-12-02, «Apruebo la 012»), vigente con el código de la spec 012, que no se fusiona a `develop` antes del 2026-12-12 (J-81) |
| **Fecha** | 2026-12-02 |
| **Enmienda** | La reserva de la ruta 19 de las secciones 15.1 y 15.7 del contrato (J-55 de la spec 008), que pasa a la sección 18 sin cerrar D-53. No cambia ningún ADR anterior, y ADR-005 sigue gobernando cada libro |
| **Ámbito** | La ruta 19 y el campo `r17` de la ruta 17 de `docs/03-api/contrato.md` (sección 18), `app/rutas/resumen_curso.py`, `abet_carga/r17.py`, `abet_carga/r17_zip.py` (propuesta), `abet_carga/avance.py`, `src/pantallas/Avance.tsx` (P7), `src/servicios/api.ts` y `src/servicios/tipos.ts` |

## Decisión

Claudia León, de la coordinación de Ambiental, pide que cada R-17 llegue a una carpeta del Portafolio de Medición de la Colección de contenido institucional de Blackboard. Hoy cada profesor sube su archivo a mano a la carpeta que la Secretaría Académica crea por profesor y sección. La API REST pública de Blackboard solo lee la Colección y WebDAV exige contraseñas que el proyecto no guarda, así que el sistema no puede escribir en ella. La vía que queda es un .zip con la estructura de carpetas lista, que la coordinación sube una vez con «Cargar paquete ZIP». El 2026-11-26 Jefferson comprueba en Staging que esa acción crea las carpetas anidadas, conserva las tildes y, con la casilla de sobrescribir, fusiona una segunda subida sin duplicar carpetas.

El .zip se arma en el Back, en la ruta 19, `GET /api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643` (J-78 y J-79). La ruta atiende solo a la cuenta COORDINADOR con el guardián de la ruta 20, abre una sola transacción de solo lectura con REPEATABLE READ, toma la carga PUBLICADA de cada sección de la asignatura y llama a `r17.generar()` por cada una, sin copiar su lógica, de modo que cada entrada es el mismo R-17 que la ruta 7 entrega a esa cuenta. Una función pura da la ruta de cada entrada, `AAAA-C/CODIGO Nombre de la asignatura/Sección NNN/` más el nombre del archivo de la ruta 7, y limpia los caracteres que una carpeta no admite. Las secciones cuyo R-17 todavía no está listo se omiten, y si ninguna queda la ruta responde un 409 con un solo mensaje, nunca un .zip vacío.

La ruta 17 suma a cada sección el objeto `r17`, con `listo`, `motivo` y `provisional`. Estos campos permiten que P7 indique qué secciones faltan, por qué y si el .zip incluye R-17 provisionales. Los dos lados leen una sola función del Back, `r17.disponibilidad()` (propuesta), que `_generar()` también llama antes de armar el libro, así que la pantalla, la ruta 7 y el .zip no se contradicen. P7 cuenta las secciones con R-17 listo, ofrece el botón «Descargar los R-17 del curso (.zip)» solo si hay al menos una, explica dónde y cómo subir el archivo y pide borrar de Blackboard el archivo con sufijo `_PROVISIONAL` cuando se publica el definitivo, porque el definitivo tiene otro nombre y Blackboard conserva ambos archivos. La franja aparece cuando algún R-17 listo del curso trae `provisional` verdadero o un Back anterior omite ese campo en algún R-17 listo. El filtro de P7 no altera esta comprobación. El .zip se descomprime en la carpeta donde la persona lo sube. Si elige otra carpeta, Blackboard crea una copia que se debe borrar a mano.

Los R-17 provisionales entran con su sufijo `_PROVISIONAL`, porque hoy todos los conjuntos de reglas están en BORRADOR y sin ellos el .zip quedaría vacío (D-64). La decisión de que el .zip vaya por curso y no por carrera, los nombres de las carpetas, el enlace del Portafolio y quién ve en la Colección los R-17 subidos siguen con su valor provisional (D-61 a D-65).

Las decisiones de arquitectura de la spec 012 que esta decisión recoge son AD-120 (el .zip se arma en el Back), AD-121 (por curso, con `asignatura` obligatoria), AD-122 y AD-128 (estructura y limpieza de los nombres), AD-123 (omitir y un solo 409), AD-124 (el campo `r17` y no un LEEME ni una cabecera), AD-126 (una línea del registro y no una tabla), AD-127 (mismos nombres y no mismos bytes), AD-129 (una transacción que reutiliza `r17.generar()`) y AD-130 (descarga con `fetch` y `blob`).

## Invariantes

1. El .zip se arma solo en el Back, con `r17.generar()` y sin copiar su lógica. El navegador no arma el archivo ni llama a la ruta 7 sección por sección para armarlo.
2. Cada entrada es el R-17 que la ruta 7 entrega a la misma cuenta. El .zip no suma datos de personas, y ningún nombre de carpeta o de archivo trae un correo, un nombre de persona ni un código de estudiante.
3. La ruta 19 atiende solo a la cuenta COORDINADOR, por curso y periodo con `asignatura` obligatoria, dentro de `secciones_visibles()`. Responde 401, 403 y 422 en ese orden y sin leer la base.
4. Una sección sin R-17 listo se omite. Si ninguna queda, la ruta responde el mismo 409 para el curso fuera del alcance, el curso sin secciones y el curso sin R-17 listo, y nunca un .zip vacío. Un error de la base aborta toda la respuesta, sin un .zip parcial.
5. `r17.disponibilidad()` es la única fuente de `listo` y `motivo`. Las secciones con `listo` verdadero de la ruta 17 son exactamente las del .zip, y P7 las cuenta sin recalcularlas.
6. Un .zip de más de 4 000 000 bytes responde 413, por debajo de los 4,5 MB que Vercel admite como cuerpo de una respuesta.
7. La ruta es de solo lectura. No hay migraciones, `abet_app` no gana permisos y cada descarga deja una sola línea del registro `abet.api` sin datos de personas.
8. Ningún .zip de R-17 entra al repositorio. Las pruebas lo arman en una carpeta temporal y leen sus entradas con `zipfile`.

## Alternativas consideradas

**Armar el .zip en el navegador con una llamada a la ruta 7 por sección.** Se descarta porque llevaría la estructura de carpetas al Front y cada llamada vería una foto distinta de la base (AD-120). Un solo lugar decide los nombres, el alcance y la foto.

**Un comando de línea para la Secretaría.** Se descarta porque la coordinación no lo pide (C-17), y envolvería la misma función si algún día hiciera falta.

**Un archivo LEEME dentro del .zip, o una cabecera de la respuesta, con las secciones que faltan.** Se descartan porque el LEEME terminaría subido a la Colección, y la cabecera pide `Access-Control-Expose-Headers` y tiene tope de tamaño (AD-124). El campo `r17` de la ruta 17 da la misma información antes de descargar.

**Una tabla con el registro de cada descarga.** Se descarta porque escribiría dentro de una ruta de solo lectura, pediría migración y permisos del rol, y la evidencia ABET es el R-17 subido (AD-126). Basta una línea del registro.

**Un .zip idéntico byte a byte entre descargas.** Se descarta porque `created` y `modified` del libro llevan la hora que escribe openpyxl, y Blackboard sobrescribe por nombre (AD-127).

**La subida automática a la Colección, por la API REST o por SharePoint con Microsoft Graph.** Se descarta porque la API REST pública solo lee la Colección y nadie pide la escritura con Graph (C-23 y C-24).

**Dejar fuera los R-17 provisionales, o nombrar la entrada sin el sufijo.** Se descarta porque hoy todos son provisionales y el .zip quedaría vacío, y porque quitar el sufijo se aparta de BR-R17-05 (AD-125). Pasa a D-64 con el valor de incluirlos y avisar.

**Un .zip de toda la carrera.** Queda fuera mientras D-61 siga abierta, porque unas 150 secciones de unos 30 KB rozan los 4,5 MB de Vercel y sin `asignatura` la ruta devolvería todo el alcance (AD-121). Vuelve con una respuesta por partes si D-61 lo pide y T060 mide que cabe en el tiempo.

## Consecuencias

- El contrato suma la sección 18 con la ruta 19 y el campo `r17` de la ruta 17, y la ruta 19 deja de estar reservada en las secciones 15.1 y 15.7. El esquema OpenAPI suma el camino `/api/resumen-curso/r17.zip` cuando llega su código.
- Las specs vivas del Back suman BR-R17-15 y BR-R17-16 en `r17` y BR-AVANCE-06 en `avance`, todas propuestas hasta su Verification.
- `abet_app` no gana permisos y no hay migraciones.
- Cada descarga arma un libro por sección con openpyxl dentro de una función de Vercel, así que el tamaño y el tiempo tienen tope. Sin `maxDuration` hasta que T060 mida un curso de 30 secciones inventadas (J-80).
- Si D-62 cambia los nombres de las carpetas después de las primeras subidas, quedan ramas duplicadas en la Colección que alguien borra a mano.
- Un R-17 provisional subido queda en Blackboard cuando se publica el definitivo, porque el definitivo se llama distinto, y la coordinación lo borra a mano (D-64).
- Los permisos que heredan las carpetas creadas por el .zip siguen sin comprobarse, y deciden si el .zip puede usarse con R-17 que traen códigos de estudiante, los nombres de los profesores en D10 y el correo de quien subió la carga (D-65 y T005).

## Criterios de aceptación

Los criterios se corren cuando exista el código, contra la base desechable de las pruebas o contra la API local de `scripts/api_local.sh` con la siembra de Química, nunca contra Production. Los .zip que bajan los criterios van a una carpeta temporal fuera de todo repositorio.

```bash
# 1. El .zip de 5643 trae los R-17 listos y nada más (API local, sesión de coordinador.quimica@example.invalid,
#    con la 701 y la 702 con su R-17 listo y la 703 sin declaración).
#    Esperado: «HTTP/… 200», «content-type: application/zip», un Content-Disposition con filename="R017_5643_2026-1.zip",
#    «cache-control: no-store», «x-content-type-options: nosniff» y dos entradas, la 701 y la 702, bajo «2026-1/5643 Química General/».
CARPETA="$(mktemp -d)"
curl -s -b "$COOKIES_PRUEBA" -D "$CARPETA/cabeceras.txt" -o "$CARPETA/curso.zip" \
  "$URL_FRONT/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643"
grep -i -E '^HTTP|^content-type|^content-disposition|^cache-control|^x-content-type-options' "$CARPETA/cabeceras.txt"
python3 -I -c "import sys, zipfile; print('\n'.join(zipfile.ZipFile(sys.argv[1]).namelist()))" "$CARPETA/curso.zip"
```

```bash
# 2. Ninguna entrada trae datos de personas (mismo .zip del criterio 1).
#    Esperado: «0 códigos» y «0 correos».
python3 -I - "$CARPETA/curso.zip" <<'PY'
import re, sys, zipfile
nombres = "\n".join(zipfile.ZipFile(sys.argv[1]).namelist())
print(len(re.findall(r"(?<![0-9])[0-9]{8}(?![0-9])", nombres)), "códigos")
print(nombres.count("@"), "correos")
PY
```

```bash
# 3. Sin sesión no hay .zip (API local).
#    Esperado: una línea con 401 y otra con «cache-control: no-store».
curl -s -o /dev/null -D - "$URL_FRONT/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=5643" | grep -i -E '^HTTP|^cache-control'
```

```bash
# 4. Un curso fuera del alcance de la cuenta responde el mismo 409 que un curso sin R-17 listo (API local, sesión de
#    coordinador.quimica@example.invalid, curso 450002 fuera de su alcance).
#    Esperado: «Ninguna sección del curso tiene R-17 listo en el periodo.» en el detail y el código 409.
curl -s -b "$COOKIES_PRUEBA" -w '\n%{http_code}\n' "$URL_FRONT/api/resumen-curso/r17.zip?periodo=2026-1&asignatura=450002"
```

```bash
# 5. La ruta 17 y el .zip coinciden (API local, sesión de coordinador.quimica@example.invalid).
#    Esperado: las secciones con listo verdadero de la primera línea son las de las entradas del .zip del criterio 1.
curl -s -b "$COOKIES_PRUEBA" "$URL_FRONT/api/avance?periodo=2026-1" \
  | python3 -I -c "import json, sys; print([s['numero'] for s in json.load(sys.stdin)['secciones'] if s['r17']['listo']])"
```

```bash
# 6. Ningún .zip entra al repositorio (raíz del Front y del Back).
#    Esperado: «0».
git ls-files '*.zip' | wc -l
```

## Lo que todavía NO está

1. **Las decisiones de la carrera.** D-61 (curso o carrera), D-62 (estructura y nombres de las carpetas), D-63 (enlace del Portafolio), D-64 (los provisionales) y D-65 (quién ve los R-17 subidos) siguen con su valor provisional, y Jefferson las lleva a Claudia León y a la Secretaría Académica (T003).
2. **Los permisos de las carpetas que crea el .zip y el borrado de un archivo dentro de ellas**, que Jefferson revisa en Staging (T005). Hasta entonces el borrado del provisional sigue sin verificar.
3. **El código del Back y del Front.** La ruta 19, el campo `r17` y el botón de P7 se construyen en `feat/012-zip-r17-coordinacion` (T020 a T031), y los criterios 1 a 5 esperan ese código.
4. **La medición del curso grande.** El tope de 4 000 000 bytes y la ausencia de `maxDuration` esperan a T060, con 30 secciones inventadas en la vista previa de Vercel (SC-003 y J-80).
5. **La subida del .zip inventado en Staging** (T070, SC-004), de Jefferson.
6. **La guía de la coordinación con capturas del .zip inventado**, que escribe T040 en `docs/capacitacion/`.
