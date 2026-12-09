# ADR-014: Cada persona activa su cuenta con un enlace personal de un solo uso que Jefferson genera

| | |
|---|---|
| **Estado** | Propuesta, pendiente de Jefferson (spec 018 del Back, auditada el 2026-12-09), vigente con el código de la spec 018 cuando su PR se fusione |
| **Fecha** | 2026-12-09 |
| **Enmienda** | Ninguna. Retoma la contraseña asignada de ADR-004 sin cambiar sus invariantes 1 a 6, y suma cambios fechados a BR-ACCESO-10, BR-ACCESO-16 y BR-ACCESO-19 de la spec viva `acceso` |
| **Ámbito** | Las rutas 26 y 27 de `docs/03-api/contrato.md` (sección 21), `app/activacion.py`, `app/rutas/activacion.py`, `db/migration/V1_18__enlace_de_activacion.sql`, `db/herramientas/generar_enlaces.py` y `generar_enlaces.sql`, `db/herramientas/asignar_claves.py`, `src/App.tsx`, `src/pantallas/ActivarCuenta.tsx` (P11), `src/pantallas/Ingreso.tsx`, `src/servicios/api.ts` y `vercel.json` |

## Decisión

Hoy Jefferson escribe la contraseña de cada persona real con `asignar_claves.py` y se la comunica, así que conoce la contraseña de cada profesor y de la coordinación. En Production, las cinco cuentas reales activas, cuatro de PROFESOR y una de COORDINADOR, ya tienen una contraseña asignada de esa manera. Jefferson pide que cada persona escriba su propia contraseña desde un enlace personal que él le pasa, y que el sistema siga sin enviar correos.

Cada cuenta activa recibe un enlace personal de un solo uso con la forma `<dirección del Front>/#/activar/<token>`. Jefferson lo genera con `db/herramientas/generar_enlaces.py` desde su Windows de la casa, que es la única máquina que escribe en Neon, y lo envía él por correo desde los archivos que la herramienta deja fuera de git (D-83). El token nace en la Mac con `secrets.token_urlsafe(32)` y a la base solo llega su hash, el SHA-256 (Secure Hash Algorithm de 256 bits) en hexadecimal, en la tabla `acceso.enlace_activacion` (J-122). El enlace vale 7 días por defecto y 14 como tope, sirve una sola vez, y cada cuenta tiene a lo más un enlace pendiente, porque un enlace nuevo anula los pendientes en la misma transacción (J-121).

La API suma dos rutas públicas. La ruta 26, `POST /api/activacion/consulta`, dice si el enlace sirve y devuelve el correo de su cuenta sin escribir nada, y la ruta 27, `POST /api/activacion`, fija la contraseña que la persona escribe, gasta el enlace y abre la sesión en una sola transacción. Las dos rutas llaman a funciones de la base que corren con los privilegios de su dueño (SECURITY DEFINER), `acceso.consultar_enlace(p_token)` y `acceso.activar_cuenta(p_token, p_hash_clave)`, que reciben el token y calculan adentro el hash, y `abet_app` solo recibe permiso de ejecutarlas. La ruta 27 comprueba primero el enlace y calcula el Argon2id solo si el enlace está vigente. La contraseña tiene de 15 a 128 caracteres y no puede ser el correo (D-86). El enlace que no sirve, sea por vencido, usado, anulado, desconocido o de una cuenta dada de baja, recibe siempre el mismo 410 con el mismo texto (J-125). Quien ya tiene contraseña recibe un enlace solo con `--incluir-con-clave`, y su contraseña vieja vale hasta que use el enlace, que la reemplaza y cierra sus sesiones (J-123 y D-84). Un enlace vencido o perdido se reenvía volviendo a correr la herramienta con ese correo (J-124).

El Front lee `#/activar/<token>` al cargar el módulo, antes de pedir `GET /api/sesion`, y otra vez con cada `hashchange`, porque pegar el enlace en una pestaña abierta no vuelve a cargar el módulo; guarda el token solo en memoria, reemplaza el fragmento por `#/activar` con `history.replaceState` antes de cualquier petición y muestra P11 «Activar cuenta» fuera del árbol de la sesión, aunque haya una sesión abierta (AD-225). `vercel.json` suma las cabeceras `Referrer-Policy` con el valor `no-referrer` y `Content-Security-Policy` con el valor `frame-ancestors 'none'` (AD-226). La línea de P1 manda a quien recibió un enlace a abrirlo desde su correo y a quien no tiene contraseña a escribir a la coordinación de su carrera, que pedirá un enlace nuevo (D-85). Cuando los profesores escriben su propia contraseña, la carga que Jefferson sube con el export de la coordinación se registra con la cuenta del profesor según el procedimiento de D-87, que sigue con su valor provisional.

Las decisiones de la spec 018 que esta decisión recoge son D-83 a D-87 y J-121 a J-125, con las historias US-157 a US-174. Las decisiones de arquitectura son AD-204 a AD-235, entre ellas AD-219 (el orden de publicación) y AD-224 (el Argon2id solo con un enlace vigente).

## Invariantes

1. La base guarda solo el SHA-256 del token, nunca el token. Ninguna tabla guarda una contraseña, un token ni un código en claro, y ningún registro de la aplicación ni salida de herramienta muestra uno, salvo el archivo de enlaces de Jefferson fuera de git.
2. Un enlace sirve una sola vez. Vence a los 7 días por defecto y nunca pasa de 14, y una cuenta tiene un solo enlace pendiente.
3. El token viaja en el fragmento de la dirección y en el cuerpo de un POST, nunca en la ruta ni en la consulta de la dirección. El Front lo quita de la barra con `history.replaceState` antes de cualquier petición y no lo guarda en el almacenamiento del navegador.
4. Las rutas 26 y 27 son públicas, no leen ni escriben `acceso.intento_fallido`, no fijan ninguna cookie ante un enlace que no sirve y llevan `Cache-Control: no-store`.
5. Todo enlace que no sirve recibe el mismo 410 con `ENLACE_NO_SIRVE`, en las dos rutas.
6. El Argon2id se calcula solo con un enlace vigente.
7. La activación cambia la contraseña, gasta el enlace, vence las sesiones de la cuenta, vence la sesión de la cookie previa del navegador y abre la sesión nueva en una sola transacción. Un fallo en cualquier paso deja el enlace sin usar.
8. `abet_app` ejecuta las dos funciones y no tiene SELECT ni INSERT ni UPDATE sobre `acceso.enlace_activacion` ni escritura sobre `acceso.credencial`. Las funciones son del dueño de `acceso.credencial`, nunca de `abet_app`.
9. Los enlaces los genera Jefferson, con `generar_enlaces.py` desde su Windows, y el sistema no envía correos.
10. P11 se muestra fuera del árbol de la sesión, y la ruta 2 no decide si aparece.

## Alternativas consideradas

**El token en la consulta de la dirección, `?token=…`.** Se descarta porque la consulta viaja al servidor, queda en los registros de Vercel y puede salir en la cabecera Referer. El fragmento nunca viaja al servidor.

**Que la coordinación genere los enlaces desde la app.** Se descarta en esta spec y queda diferida. Obliga a que `abet_app` inserte en `acceso`, y deja el token a la vista de la coordinación, que podría fijar una contraseña ajena y entrar como esa persona (AD-204). Si un día se retoma, pide una función emisora propia con su rastro `generado_por`.

**Un 404 para el enlace desconocido y un 410 con un texto para el vencido y otro para el usado.** Es la propuesta del crítico (AD-227) y queda registrada como alternativa de J-125. Se descarta porque un 410 único no revela si un enlace existió ni por qué dejó de servir, y su texto cubre a quien ya activó su cuenta.

**Que la función reciba el hash del token y no el token.** Se descarta porque el hash se volvería una credencial al portador, que leen el rol `abet_respaldo` y el respaldo diario. Quien tuviera una copia y un rol con permiso de ejecutar la función podría fijar la contraseña de cualquier cuenta con un enlace pendiente (AD-208).

**Calcular el Argon2id con cualquier token para igualar los tiempos de respuesta.** Se descarta porque las rutas no reciben el correo, así que el tiempo solo revelaría si un token de 256 bits existe, y porque convertiría una ruta pública sin sesión en un hash de 64 MiB por petición de cualquiera (AD-224).

## Consecuencias

- Production tiene hoy cinco cuentas reales con contraseña asignada, así que su primer enlace exige `--incluir-con-clave`. Esa contraseña vieja sigue valiendo hasta que la persona use su enlace, porque D-84 no la borra en ninguna fecha.
- `asignar_claves.py` queda solo para cuentas `@example.invalid` y pierde `--produccion`. La copia de `herramientas_neon/` se retira y los guiones que la usan pasan a la versionada.
- `abet_app` gana permiso de ejecutar dos funciones y ninguno sobre tablas, y `crear_rol_app.sql`, `crear_roles_lectura.sql` y `probar_rol_app.sql` lo comprueban. La tabla de enlaces queda fuera de los datos del respaldo diario.
- El control Q24 de la base vigila los enlaces pendientes de cuentas dadas de baja y los usados de cuentas sin credencial, y Q25, informativa, cuenta las contraseñas que Jefferson aún conoce.
- El orden de publicación es fijo (AD-219). V1_18 en la rama develop de Neon, el Back en develop, el Front en develop, el humo en local, V1_18 en la rama principal, el Back en Production, el Front en Production y, recién después, `generar_enlaces.py` en la principal.
- Los lectores de correo que revisan enlaces, como Safe Links de Microsoft, pueden abrir el enlace y reescribir su dirección con el fragmento. Abrirlo no lo gasta, porque la consulta no escribe, aunque Microsoft vea el token.
- `history.replaceState` no borra la visita del historial global del navegador ni de su sincronización. Un registro de sentencias de Neon guardaría el token como parámetro si alguien lo activa. Los archivos de enlaces entran a Time Machine hasta que `--limpiar` los borra.
- Las rutas públicas no tienen límite de peticiones. La consulta cuesta una búsqueda por índice y el Argon2id corre solo con un enlace vigente.
- Copiar develop desde la principal traería enlaces pendientes a la vista previa, y reactivar una cuenta dada de baja revive su enlace vigente, que Q24 muestra.
- El texto nuevo de P1 cambia lo que ven los profesores de Química en la vista previa congelada de `develop` hasta el 2026-12-12.
- La coordinación no genera ni reenvía enlaces, y Jefferson envía cada correo. Las historias de la coordinación quedan diferidas.

## Criterios de aceptación

```bash
# 1. El Front no guarda el token ni la sesión en el navegador (raíz del Front).
#    Esperado: sin salida (código 1 de grep).
grep -rnE 'localStorage|sessionStorage' src/
```

```bash
# 2. El Front no manda el token en la consulta de la dirección (raíz del Front).
#    Esperado: sin salida (código 1 de grep).
grep -rnE "activacion[^'\"\`]*\?" src/
```

```bash
# 3. vercel.json trae las dos cabeceras de seguridad (raíz del Front).
#    Esperado: 1 y 1.
grep -c "Referrer-Policy" vercel.json
grep -c "frame-ancestors 'none'" vercel.json
```

```bash
# 4. Un enlace desconocido recibe el 410 único, sin cookies (API local con scripts/api_local.sh --sin-https del Back).
#    Esperado: un 410, Cache-Control con no-store, el detail de ENLACE_NO_SIRVE y ninguna línea Set-Cookie.
curl -si -X POST "http://127.0.0.1:8000/api/activacion/consulta" \
  -H 'Content-Type: application/json' -d '{"token":"token-inventado"}'
```

```sql
-- 5. La base no guarda tokens en claro.
-- Esperado: 0 columnas.
SELECT count(*) FROM information_schema.columns
WHERE table_schema = 'acceso' AND table_name = 'enlace_activacion' AND column_name IN ('token', 'valor');
```

```sql
-- 6. abet_app ejecuta la activación y no lee los enlaces ni escribe credenciales (base local de pruebas con V1_18).
-- Esperado: una fila con f, f y t.
SELECT has_table_privilege('abet_app', 'acceso.enlace_activacion', 'SELECT') AS lee_enlaces,
       has_table_privilege('abet_app', 'acceso.credencial', 'INSERT') AS escribe_credencial,
       has_function_privilege('abet_app', 'acceso.activar_cuenta(text, text)', 'EXECUTE') AS ejecuta_activar;
```

## Lo que todavía NO está

1. **El código.** Las rutas 26 y 27, V1_18, la herramienta, P11 y las cabeceras esperan la aprobación de la spec 018 por Jefferson, y sus criterios 2 a 6 esperan ese código.
2. **El largo mínimo de la contraseña.** D-86 deja 15 caracteres como valor provisional, con 10 o 12 como alternativas, y el cliente puede bajarlo.
3. **La carga en nombre del profesor.** D-87 deja un procedimiento provisional. Sus alternativas son una cuenta COORDINADOR de Jefferson con filas en `acceso.docente_seccion`, la peor según la lente de la carga, o que el Director suba sin fila, que cambiaría D-11, BR-ACCESO-08 y BR-ACCESO-17.
4. **La emisión por la coordinación y el reenvío desde la app.** Quedan diferidos, con su función emisora propia y su rastro `generado_por`.
