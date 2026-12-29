# ABET-ULIMA-Front

Aplicación web del sistema de medición ABET de la Universidad de Lima. El profesorado carga el export de Blackboard, revisa el resultado de la carga y declara y descarga el R-17 de su sección. La coordinación consulta el avance de los cursos y declara y descarga el R-18 según su rol.

El Front se ejecuta con React, TypeScript y Vite y consume la API de [ABET-ULIMA-Back](https://github.com/jeffangeloss/ABET-ULIMA-Back). La [documentación del sistema](docs/README.md) reúne la arquitectura y el contrato de la API. Las especificaciones de cada funcionalidad viven en `specs/` del Back.

## Versión publicada

El Front y el Back 0.24.0 están en Production desde el 2026-12-28 a las 19:48 (Lima). La versión incorpora el ingreso con código por correo, los avisos con la fecha límite y los recordatorios, y «Mensajes» entre docentes y coordinación del curso.

[Release del Front](https://github.com/jeffangeloss/ABET-ULIMA-Front/releases/tag/v0.24.0) · [Release del Back](https://github.com/jeffangeloss/ABET-ULIMA-Back/releases/tag/v0.24.0)

Cada rama registra su versión en [VERSION](VERSION) y sus cambios en [CHANGELOG.md](CHANGELOG.md). El «Punto actual» de [MEMORIA.md](MEMORIA.md) registra la versión publicada y el estado del trabajo en curso.

## Ejecución local

Lea [AGENTS.md](AGENTS.md) y el «Punto actual» de [MEMORIA.md](MEMORIA.md) antes de trabajar. Use Node.js 24, la versión de la integración continua, y active el hook de revisión una vez por clon.

```bash
git config core.hooksPath scripts/hooks
npm ci --ignore-scripts
npm run dev
```

Abra la dirección que imprime Vite, normalmente `http://localhost:5173`. Vite reenvía `/api` a `http://127.0.0.1:8000`. Para usar las funciones que dependen de la API, inicie `bash scripts/api_local.sh --sin-https` desde el repositorio del Back, que prepara un clúster desechable con datos inventados.

## Pruebas

Desde la raíz del Front, compile antes de ejecutar Vitest porque parte de la suite revisa los archivos de `dist/`.

```bash
npm run build
npm test
bash scripts/probar_preflight.sh
bash scripts/preflight.sh
```

La suite de `probar_preflight.sh` comprueba casos que deben pasar y casos que deben rechazarse. Para revisar el diff de una solicitud de incorporación de cambios (PR) a `develop`, ejecute `bash scripts/preflight.sh --pr origin/develop` desde la rama de trabajo.

Playwright se ejecuta con `npm run e2e`. Para la prueba de humo desde el ingreso hasta el detalle de la carga, instale Chromium con `npx playwright install chromium` e inicie la API local y Vite en el puerto 5173. Ejecute `bash scripts/e2e.sh --project=humo` con `ABET_CLAVES_ARCHIVO` apuntando al archivo temporal que indica el guion del Back.

## Datos y contribuciones

La decisión D-10 autoriza los datos reales solo en Neon y Vercel desde el 2026-11-19. Use datos inventados en el repositorio, las pruebas y las capturas, con códigos de estudiante en el rango de la regla 6. Esa regla prohíbe versionar exports reales y guardar o mostrar nombres de estudiantes. [Reglas del repositorio](AGENTS.md#reglas-para-agentes-y-personas)

Mantenga las credenciales fuera del repositorio, del código que llega al navegador y de los registros.

Cada cambio actualiza `MEMORIA.md` y entra a `develop` mediante un PR. Consulte el flujo de ramas, versiones y entornos en [docs/devops.md](docs/devops.md).
