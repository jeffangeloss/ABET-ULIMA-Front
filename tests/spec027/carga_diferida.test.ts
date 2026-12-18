// T891 de la spec 027 (AD-461). @zip.js/zip.js pesa más que toda la aplicación de hoy, así que solo se carga con import() cuando P14 lo
// necesita. Esta prueba revisa el código fuente (ningún import estático de la biblioteca en src/) y, si existe, la construcción de dist/.
import { describe, expect, it } from "vitest";

const leidos = import.meta.glob<string>("../../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const construidos = import.meta.glob<string>(["../../dist/index.html", "../../dist/assets/*.js"], { query: "?raw", import: "default", eager: true });
const fuentes = Object.entries(leidos).map(([ruta, texto]) => ({ ruta: ruta.replace("../../", ""), texto }));
const BIBLIOTECA = "@zip.js/zip.js";

describe("T891 · La biblioteca de .zip se carga solo cuando P14 la necesita", () => {
  it("ningún archivo de src/ importa @zip.js/zip.js de forma estática", () => {
    const estaticos = fuentes.filter(({ texto }) => /^\s*(import|export)\s(?!type\b)[^;]*from\s+["']@zip\.js\/zip\.js["']/m.test(texto) || new RegExp(`^\\s*import\\s+["']${BIBLIOTECA}["']`, "m").test(texto));
    expect(estaticos.map((f) => f.ruta)).toEqual([]);
  });

  it("solo los módulos de paquetes y de rúbricas la piden, con import() dentro de una función", () => {
    const dinamicos = fuentes.filter(({ texto }) => texto.includes(`import("${BIBLIOTECA}")`)).map((f) => f.ruta).sort();
    expect(dinamicos).toEqual(["src/servicios/paquete_trabajos.ts", "src/servicios/rubricas_trabajos.ts"]);
    const paquete = fuentes.find((f) => f.ruta === "src/servicios/paquete_trabajos.ts")!.texto;
    expect(paquete).toMatch(/import type \{ FileEntry \} from "@zip\.js\/zip\.js"/);
    expect(paquete).toMatch(/zipJs \?\?= import\("@zip\.js\/zip\.js"\)/);
  });

  it("el paquete de entrada de dist/ no trae la biblioteca, que va en su propio archivo", () => {
    const html = construidos["../../dist/index.html"];
    // Sin construcción no hay nada que revisar: las pruebas de recursos de la spec 008 exigen dist/ y avisan.
    if (html === undefined) return;
    const entrada = /src="\/assets\/([^"]+\.js)"/.exec(html)?.[1];
    expect(entrada, "dist/index.html sin su archivo de entrada").toBeTruthy();
    const js = Object.entries(construidos).filter(([ruta]) => ruta.endsWith(".js"));
    // Una marca de la biblioteca: sus nombres de ZIP64 y de lectura de entradas.
    const conZip = js.filter(([, texto]) => texto.includes("getEntries") && texto.includes("Zip64")).map(([ruta]) => ruta.split("/").pop());
    expect(conZip.length).toBeGreaterThan(0);
    expect(conZip).not.toContain(entrada);
    expect(construidos[`../../dist/assets/${entrada}`]).not.toContain("Zip64");
  });
});
