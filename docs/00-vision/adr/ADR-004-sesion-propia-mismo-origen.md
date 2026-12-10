# ADR-004: La sesión es propia, viaja en una cookie HttpOnly y el Front y la API comparten origen

| | |
|---|---|
| **Estado** | Propuesta, pendiente de Jefferson (solo la fusión en `develop`, porque confirma J-03 el 2026-10-28) |
| **Fecha** | 2026-10-28 |
| **Enmienda** | 2026-12-07, la cookie compañera `abet_hay_sesion`, que el Front lee al arrancar para no esperar `GET /api/sesion` (sección «Enmienda del 2026-12-07»). Los invariantes 1 a 6 no cambian |
| **Ámbito** | `app/sesion.py` y `app/permisos.py` del Back, esquema `acceso` (V1_09), `vercel.json` del Front, `src/servicios/api.ts` del Front |

## Decisión

El sistema maneja su propia sesión. En la semana 1 el usuario entra con una contraseña que asigna Jefferson por comando (decisión J-03), guardada como hash Argon2id en `acceso.credencial`. Jefferson confirma J-03 con la aprobación del plan el 2026-10-28, así que el corte 1 usa la contraseña asignada. En el corte 2 se suma el código de 6 dígitos enviado al correo institucional (US-20), sin cambiar el resto de la capa.

Al iniciar sesión, la API crea un token aleatorio, guarda solo su hash en `acceso.sesion` con su vencimiento y lo entrega en la cookie `abet_sesion`, con HttpOnly, Secure, SameSite=Lax y 12 horas de vida (Max-Age 43200). En cada petición la API lee la cookie, busca la sesión vigente y lee el rol y las secciones del usuario desde la base. El Front nunca ve el token y nunca guarda nada de la sesión en `localStorage`.

La cookie es de primera parte porque el Front y la API comparten origen. El `vercel.json` del Front reescribe `/api/:path*` hacia la URL del proyecto del Back (una reescritura de rutas, rewrite en Vercel), de modo que el navegador solo habla con el dominio del Front. Sin esa reescritura, dos subdominios de `vercel.app` serían sitios distintos y una cookie SameSite=Lax del Back no viajaría en las peticiones del Front.

Se descarta Neon Auth para el MVP. Sus cookies viven en el dominio de Neon Auth, su hoja de ruta declara no soportados el frontend y el backend en despliegues separados, y su token web JSON (JSON Web Token, JWT) de 15 minutos no reemplaza la sesión del navegador. El inicio con cuenta Microsoft queda para después del MVP.

## Invariantes

1. Ningún archivo de `src/` del Front lee ni escribe `localStorage` o `sessionStorage` para la sesión.
2. `POST /api/sesion` responde 401 con «Correo o contraseña incorrectos.» para un correo desconocido, un usuario inactivo y una contraseña errada.
3. La base guarda el hash del token y el hash de la contraseña, nunca sus valores.
4. El rol y las secciones del usuario se leen de la base en cada petición, nunca del cliente.
5. El límite de intentos de ingreso corre en la API por correo, con 5 intentos fallidos en 15 minutos contados en `acceso.intento_fallido` exista o no el usuario, y no bloquea a otro correo que entra desde el mismo origen.
6. El Front llama siempre a rutas relativas `/api/...`, nunca a una URL absoluta del Back.

## Alternativas consideradas

**Token Bearer en `localStorage`, como IQBF-ULIMA_Front.** Se descarta porque cualquier script que corra en la página puede leerlo, y la crítica de arquitectura lo marca como lo que no se copia de IQBF.

**CORS con cookie entre dominios.** Exigiría SameSite=None y depender de que el navegador acepte cookies de terceros, que los navegadores bloquean cada vez más.

**Código por correo desde el primer día.** Se descarta para la semana 1 porque depende de un dominio propio con SPF, DKIM y DMARC, de un proveedor de correo y de la entrega hacia la pasarela de correo de la universidad, plazos que no controla el proyecto. Queda en el corte 2 (US-20, decisión J-04).

## Consecuencias

- Jefferson asigna y entrega las contraseñas del piloto por un canal aparte y nunca por el repositorio.
- El Back del entorno Preview (vista previa) de Vercel necesita su propio destino de reescritura, y la protección de despliegues de Vercel puede interponerse entre los dos proyectos (`05-operacion/entornos-y-despliegue.md`).
- Esta decisión depende de J-02. Un solo rol de base para la aplicación deja la regla de visibilidad en el código de `app/permisos.py`, con pruebas que cubren el 403 «La sección no está a su cargo.» de una sección ajena.

## Criterios de aceptación

```bash
# 1. El Front no guarda la sesión en el navegador (raíz del Front).
#    Esperado: sin salida (código 1 de grep).
grep -rnE 'localStorage|sessionStorage' src/
```

```bash
# 2. El Front no llama a una URL absoluta del Back (raíz del Front).
#    Esperado: sin salida (código 1 de grep).
grep -rnE 'https?://[^"'"'"' ]*abet-ulima-back' src/
```

```bash
# 3. La cookie sale con sus banderas (entorno Preview de Vercel o local con HTTPS).
#    El correo es de prueba y la contraseña se lee de una variable local, nunca escrita aquí.
#    Esperado: una línea Set-Cookie con abet_sesion, HttpOnly, Secure, SameSite=Lax y Max-Age=43200 y, desde la
#    enmienda del 2026-12-07, otra con abet_hay_sesion=1, sin HttpOnly y con Secure, SameSite=Lax y Max-Age=43200.
curl -si -X POST "$URL_FRONT/api/sesion" -H 'Content-Type: application/json' \
  -d "{\"correo\":\"docente410@example.invalid\",\"contrasena\":\"$CLAVE_PRUEBA\"}" | grep -i '^set-cookie'
```

```sql
-- 4. La base no guarda tokens en claro.
-- Esperado: 0 columnas.
SELECT count(*) FROM information_schema.columns
WHERE table_schema = 'acceso' AND table_name = 'sesion' AND column_name IN ('token', 'valor');
```

```bash
# 5. El mismo 401 para correo desconocido, usuario sin contraseña y contraseña errada (raíz del Back).
#    Esperado: las pruebas pytest de los criterios escritos de acceso.feature (US-05) pasan.
#    Comando (propuesta), hasta que T051 fije el suyo.
pytest tests/unit -k sesion
```

## Lo que todavía NO está

1. **La prueba de que la reescritura conserva la cookie.** Pide 15 minutos con el primer despliegue.
2. **Las cifras del límite de intentos.** El valor provisional de `acceso.feature` es 5 intentos fallidos por correo en 15 minutos, con 429 y «Demasiados intentos. Espere 15 minutos.», y la regla BR-ACCESO-05 de la spec viva `acceso` las conserva como propuesta hasta su revisión.
3. **Una comprobación de la cabecera `Origin`** en las rutas que escriben, que reforzaría SameSite=Lax y queda como propuesta.

## Enmienda del 2026-12-07

Como `abet_sesion` es HttpOnly, el Front no sabe al abrir la página si hay sesión. Sin esta enmienda espera `GET /api/sesion` detrás de un recuadro «Cargando» que después salta a P1, y esa espera crece con la función del Back en frío. Desde ahora, la API acompaña `abet_sesion` con la cookie compañera `abet_hay_sesion`, de valor `1`, sin HttpOnly y con los mismos Secure, SameSite=Lax, `Path=/` y Max-Age. `POST /api/sesion` la fija con un ingreso correcto, y `DELETE /api/sesion` y el 401 de `GET /api/sesion` la borran (BR-ACCESO-03 y BR-ACCESO-06 del Back).

La cookie compañera no lleva el token ni datos personales y no da acceso, porque cada ruta sigue leyendo `abet_sesion` (invariante 4). `src/App.tsx` la lee con `haySesionMarcada()` y nunca la escribe. Sin ella, P1 sale en el primer render sin pedir nada a la API, y con ella el Front pide `GET /api/sesion` y la ruta 18 a la vez, sin texto de espera. Una cookie compañera que queda tras una sesión cerrada en el servidor solo cuesta un 401 que la borra. Quien tiene una sesión anterior a esta enmienda no trae la cookie compañera y ve P1 una vez.

> **Nota del 2026-12-10 (spec 019, US-190 y US-193).** La lectura de la cookie compañera vive desde ahora en `src/servicios/cookie_companera.ts`, y `src/App.tsx` reexporta `haySesionMarcada()`. Con la cookie, el arranque pide además las rutas de la pantalla del fragmento junto con `GET /api/sesion` y la ruta 18 (la 4 y la 8 para `#/secciones` y `#/cargas`, la 12 para `#/logros` y la 17 para `#/avance`), en silencio y sin cambiar ninguna ruta. Una cookie compañera vieja cuesta entonces, además del 401 de `GET /api/sesion`, el 401 de cada ruta precargada. Ninguno de esos 401 avisa de sesión vencida, y todos vacían la memoria de la pestaña. `main` sigue vacío mientras responden la ruta 2 y la 18, como fija esta enmienda. La memoria de la pestaña tampoco se lee sin la cookie compañera, por si otra pestaña cerró la sesión.
