// T053 de la spec 018 del Back. Escenario «Las cabeceras de seguridad cubren toda ruta del Front» de pantalla_activar.feature.
import { describe, expect, it } from "vitest";
import texto from "../../vercel.json?raw";

interface Cabecera {
  key: string;
  value: string;
}
interface Regla {
  source: string;
  headers: Cabecera[];
}

const configuracion = JSON.parse(texto) as { headers?: Regla[]; rewrites?: { source: string; destination: string }[] };

describe("US-162 · vercel.json cubre la pantalla que fija una contraseña", () => {
  it("Las cabeceras de seguridad cubren toda ruta del Front", () => {
    const paraTodaRuta = (configuracion.headers ?? []).filter((r) => r.source === "/(.*)");
    expect(paraTodaRuta).toHaveLength(1);
    const cabeceras = Object.fromEntries(paraTodaRuta[0].headers.map((c) => [c.key, c.value]));
    expect(cabeceras["Referrer-Policy"]).toBe("no-referrer");
    expect(cabeceras["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
    // La segunda no restringe scripts ni estilos: solo impide enmarcar la pantalla.
    expect(cabeceras["Content-Security-Policy"]).not.toMatch(/script-src|style-src|default-src/);
  });

  it("la reescritura de /api/:path* hacia el Back no cambia", () => {
    const reglas = configuracion.rewrites ?? [];
    expect(reglas).toHaveLength(2);
    expect(reglas.map((r) => r.source)).toEqual(["/api/:path*", "/api/:path*"]);
    expect(reglas[0].destination).toBe("https://abet-ulima-back-gray.vercel.app/api/:path*");
    expect(reglas[1].destination).toBe("https://abet-ulima-back-git-develop-jeffangeloss-projects.vercel.app/api/:path*");
  });

  it("ninguna cabecera nueva queda fuera de las dos que pide el contrato", () => {
    const todas = (configuracion.headers ?? []).flatMap((r) => r.headers.map((c) => c.key)).sort();
    expect(todas).toEqual(["Content-Security-Policy", "Referrer-Policy"]);
  });
});
