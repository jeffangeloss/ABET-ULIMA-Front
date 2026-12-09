import { defineConfig } from "@playwright/test";

// Prueba de humo contra el Front de Vite (5173), que reenvía /api a la API local (8000), o contra la vista previa de
// Vercel de URL_FRONT (T075). Solo Chromium. Las contraseñas no entran aquí: viajan por ABET_CLAVES_ARCHIVO. La clave
// de omisión de la protección de Vercel la agrega e2e/humo.spec.ts a las peticiones del navegador. DIR_RESULTADOS
// manda los resultados a una carpeta temporal, porque el error-context.md de un fallo copia lo que muestra la página,
// también el valor del campo de contraseña.
// Spec 008, T048. Los escenarios de e2e/visual.spec.ts usan la API simulada de e2e/api_simulada.ts y su propio Vite en
// PUERTO_VISUAL, que Playwright levanta y apaga, para no reutilizar un servidor de otro proyecto en el 5173. Contra una
// vista previa de Vercel no se levanta nada.
const PUERTO_VISUAL = Number(process.env.PUERTO_VISUAL ?? 5199);
const VISTA_PREVIA = (process.env.URL_FRONT ?? "").startsWith("https://");

// e2e/humo.spec.ts y e2e/humo_csv.spec.ts suben los dos a la sección 410. El orden de los archivos no lo fija Playwright,
// así que el proyecto «csv» depende del «humo»: humo.spec.ts corre primero sobre la API recién arrancada y humo_csv
// acepta después la pregunta de reemplazo. Para correr solo el de texto sobre una API recién arrancada, --no-deps.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 1,
  reporter: "list",
  outputDir: process.env.DIR_RESULTADOS ?? "test-results",
  webServer: VISTA_PREVIA
    ? undefined
    : {
        command: `npx vite --port ${PUERTO_VISUAL} --strictPort`,
        url: `http://localhost:${PUERTO_VISUAL}`,
        reuseExistingServer: false,
        timeout: 60_000,
      },
  projects: [
    { name: "humo", testMatch: /humo\.spec\.ts$/ },
    { name: "csv", testMatch: /humo_csv\.spec\.ts$/, dependencies: ["humo"] },
    // Spec 018, T055. El humo de la activación necesita la API local y Vite en el 5173, y genera sus propios enlaces, así que
    // va en su propio proyecto y no entre «otros», que corre sin API.
    { name: "activacion", testMatch: /humo_activacion\.spec\.ts$/ },
    { name: "otros", testIgnore: /humo(_csv|_activacion)?\.spec\.ts$/ },
  ],
  use: {
    baseURL: process.env.URL_FRONT ?? "http://localhost:5173",
    browserName: "chromium",
    viewport: { width: 1100, height: 900 },
  },
});
