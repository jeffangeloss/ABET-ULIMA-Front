// Ayudas comunes de las pruebas de P11 de la spec 018 (US-162 a US-165 y US-173). App lee el fragmento
// «#/activar/<token>» al cargar su módulo, así que cada prueba pone la dirección, vuelve a cargar el módulo y recién
// entonces monta la aplicación. Solo datos inventados: los tokens son T1, T2 y T3, y ninguna contraseña es real.
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { json, simularApi, type Respuesta } from "../ayudas";

export const CORREO = "docente410@example.invalid";
export const CORREO_COORDINACION = "coordinacion@example.invalid";
export const CONTRASENA = "Frase-larga-de-ejemplo-2026";
export const OTRA_CONTRASENA = "Otra-frase-distinta-2026";

export const MSG_NO_SIRVE =
  "Este enlace ya no sirve. Si ya activó su cuenta, ingrese con su contraseña. Si no, responda al correo con el enlace para pedir uno nuevo.";
export const MSG_NO_COMPROBO = "No se pudo comprobar el enlace. Intente de nuevo.";
export const MSG_NO_ACTIVO = "No se pudo activar la cuenta. Intente de nuevo.";
export const MSG_SIN_TOKEN = "Para activar su cuenta, abra otra vez el enlace desde su correo.";
export const MSG_NO_COINCIDEN = "Las dos contraseñas no coinciden.";
export const ENLACE_NO_SIRVE = json(410, { detail: "ENLACE_NO_SIRVE" });
export const CONSULTA_VIGENTE = json(200, { correo: CORREO });

type Ruta = Respuesta | ((init: RequestInit | undefined) => Respuesta | Promise<Respuesta>);

/**
 * Pone la dirección (o deja la que hay, para simular una recarga), carga el módulo de App desde cero y simula la API.
 * `hashes` guarda la dirección que tenía la barra en cada petición, para probar que el token ya no estaba.
 * `replaceState` y `pushState` quedan espiados desde antes de cargar el módulo.
 */
export async function abrirEnlace(fragmento: string | undefined, rutas: Record<string, Ruta>) {
  if (fragmento !== undefined) window.history.replaceState(null, "", `${window.location.pathname}${fragmento}`);
  const reemplazos = vi.spyOn(window.history, "replaceState");
  const entradas = vi.spyOn(window.history, "pushState");
  const hashes: string[] = [];
  const registradas: Record<string, Ruta> = {};
  for (const [clave, ruta] of Object.entries(rutas)) {
    registradas[clave] = (init) => {
      hashes.push(window.location.hash);
      return typeof ruta === "function" ? ruta(init) : ruta;
    };
  }
  const api = simularApi(registradas);
  vi.resetModules();
  const { App } = await import("../../src/App");
  const hashAlCargar = window.location.hash;
  const montar = () => render(<App />);
  return { ...api, hashes, reemplazos, entradas, hashAlCargar, montar };
}

/** Las claves de las llamadas a la API, en el orden en que salieron. */
export const claves = (llamadas: { clave: string }[]) => llamadas.map((l) => l.clave);

/** Un cuerpo JSON ya leído de una llamada. */
export const cuerpoDe = (init: RequestInit | undefined) => JSON.parse(String(init!.body)) as Record<string, string>;

/** Una respuesta que tarda hasta que la prueba la suelta. */
export function tardia() {
  let soltar!: (r: Respuesta) => void;
  const respuesta = new Promise<Respuesta>((ok) => (soltar = ok));
  return { respuesta: () => respuesta, soltar };
}
