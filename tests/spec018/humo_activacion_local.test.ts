// T055 y US-174 de la spec 018 del Back. Las funciones puras del humo de la activación (e2e/humo_activacion_local.ts), sin
// Playwright: el humo se niega a correr contra una dirección que no es local, ni usa los puertos 8765 y 5183, y lee el
// enlace del archivo que deja generar_enlaces.py. Solo datos inventados, y el token de estas pruebas no es real.
import { describe, expect, it } from "vitest";
import { archivoDeCorreo, exigirDireccionLocal, fragmentoDelArchivo } from "../../e2e/humo_activacion_local";

const TOKEN = "A".repeat(43);
const CORREO = "docente410@example.invalid";
const archivo = (correo: string, enlace = `http://localhost:5173/#/activar/${TOKEN}`) =>
  `Para: ${correo}\nAsunto: Active su cuenta de ABET ULIMA\n\nEstimado(a) docente,\n\n${enlace}\n\nEl enlace vence el 16/12/2026 10:00 y sirve una sola vez.\n`;

describe("El humo se niega a correr contra una dirección que no es local", () => {
  it.each(["http://localhost:5173", "http://127.0.0.1:5173", "http://[::1]:5173", "http://localhost:5173/"])("acepta %s", (base) => {
    expect(() => exigirDireccionLocal(base)).not.toThrow();
  });

  it.each(["https://abet-ulima-front.vercel.app", "http://localhost.evil.example:5173", "https://127.0.0.1.nip.io", "http://10.0.0.5:5173", "no es una dirección", ""])(
    "se detiene con %j y dice que solo corre en local",
    (base) => {
      expect(() => exigirDireccionLocal(base)).toThrow(/solo corre en local/);
    },
  );

  it.each(["http://localhost:8765", "http://localhost:5183", "http://127.0.0.1:8765"])("no usa el puerto de la demostración de la sesión madre en %s", (base) => {
    expect(() => exigirDireccionLocal(base)).toThrow(/8765|5183/);
  });

  it("el mensaje no repite una dirección con credenciales ni un fragmento", () => {
    expect(() => exigirDireccionLocal("https://usuario:clave-inventada@abet-ulima-front.vercel.app/#/activar/T1")).toThrow(/^(?!.*(clave-inventada|T1)).*$/s);
  });
});

describe("fragmentoDelArchivo", () => {
  it("devuelve el fragmento y el token de la línea del enlace", () => {
    expect(fragmentoDelArchivo(archivo(CORREO))).toEqual({ fragmento: `#/activar/${TOKEN}`, token: TOKEN });
  });

  it("lee solo el fragmento aunque la dirección base cambie", () => {
    expect(fragmentoDelArchivo(archivo(CORREO, `https://abet-ulima-front.vercel.app/#/activar/${TOKEN}`)).fragmento).toBe(`#/activar/${TOKEN}`);
  });

  it.each(["sin enlace", "http://localhost:5173/?token=" + "A".repeat(43), "http://localhost:5173/#/activar/corto", `http://localhost:5173/#/activar/${"A".repeat(44)}`])(
    "rechaza un archivo sin un enlace con 43 caracteres: %s",
    (enlace) => {
      expect(() => fragmentoDelArchivo(archivo(CORREO, enlace))).toThrow(/enlace/);
    },
  );

  it("el error no copia el contenido del archivo", () => {
    expect(() => fragmentoDelArchivo(archivo(CORREO, "sin enlace"))).toThrow(/^(?!.*docente410).*$/s);
  });
});

describe("archivoDeCorreo", () => {
  it("encuentra el .txt cuya primera línea es «Para: <correo>» entre los de la corrida", () => {
    const archivos = [
      { ruta: "corrida_1/a.txt", texto: archivo("docente411@example.invalid") },
      { ruta: "corrida_1/b.txt", texto: archivo(CORREO) },
    ];
    expect(archivoDeCorreo(archivos, CORREO)).toBe("corrida_1/b.txt");
  });

  it("no toma un archivo que solo nombra el correo en el cuerpo", () => {
    const archivos = [{ ruta: "corrida_1/a.txt", texto: archivo("docente411@example.invalid").replace("Estimado(a)", CORREO) }];
    expect(() => archivoDeCorreo(archivos, CORREO)).toThrow(CORREO);
  });

  it("falla con un mensaje que nombra el correo si la corrida no lo trae", () => {
    expect(() => archivoDeCorreo([], CORREO)).toThrow(CORREO);
  });
});
