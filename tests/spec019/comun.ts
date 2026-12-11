// Ayudas comunes de las pruebas de la spec 019 (precarga y esqueleto). Solo datos inventados de tests/respuestas.ts.
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { json, ponerCookieCompanera, type Respuesta } from "../ayudas";
import { seccionPublicada } from "../respuestas";

export const UN_PERIODO = { vigente: "2026-2", periodos: ["2026-2"] };
export const VENCIDA = { detail: "La sesión venció. Ingrese otra vez." };

/** Una respuesta que tarda hasta que la prueba la suelta, y cuántas veces se pidió. */
export function tardia() {
  const soltadores: ((r: Respuesta) => void)[] = [];
  return {
    ruta: () => new Promise<Respuesta>((ok) => soltadores.push(ok)),
    /** Suelta la pedida número n (desde 0), o la última. */
    soltar: (r: Respuesta, n = soltadores.length - 1) => soltadores[n](r),
    get pedidas() {
      return soltadores.length;
    },
  };
}

/** La ruta 1 que hace lo que hace el Back: responde el usuario y pone la cookie compañera. */
export function ingresoQuePoneLaCookie(usuario: unknown) {
  return () => {
    ponerCookieCompanera();
    return json(200, usuario);
  };
}

/**
 * Observa el documento desde ya y anota si en algún momento hubo un nodo que cumple el selector, aunque desaparezca
 * enseguida. Sirve para afirmar que un estado no se dibujó nunca, no solo que no está al final.
 */
export function vigilar(selector: string) {
  let visto = document.querySelector(selector) !== null;
  // Se revisan los nodos agregados de cada registro, así que cuenta aunque ya no estén cuando el observador despierta.
  const observador = new MutationObserver((registros) => {
    for (const r of registros) {
      for (const n of r.addedNodes) {
        if (n instanceof Element && (n.matches(selector) || n.querySelector(selector) !== null)) visto = true;
      }
    }
  });
  observador.observe(document.body, { childList: true, subtree: true });
  return {
    get visto() {
      return visto;
    },
    parar: () => observador.disconnect(),
  };
}

/** Las claves de las llamadas, en orden. */
export const claves = (llamadas: { clave: string }[]) => llamadas.map((l) => l.clave);
export const contar = (llamadas: { clave: string }[], clave: string) => llamadas.filter((l) => l.clave === clave).length;

/** La sección 410 de 450002 en 2026-2 sin carga, con plan, para las líneas del profesor. */
export const sinCarga410 = {
  ...seccionPublicada,
  estado: "SIN_CARGA" as const,
  carga_id: null,
  filas_leidas: null,
  filas_aceptadas: null,
};

/** La sección inventada 411 de 450002 en 2026-1. */
export const seccion411 = { ...seccionPublicada, seccion_id: 5, numero: "411", periodo: "2026-1" };

/** El rótulo de cada tarjeta de P2 y de cada encabezado de P5 (etiquetaSeccion). */
export const P2_410 = "450002 Principios de Ingeniería Sostenible, sección 410, 2026-2";
export const P2_411 = "450002 Principios de Ingeniería Sostenible, sección 411, 2026-1";
export const FALTA_SUBIR = "Falta subir el export de Blackboard de esta sección.";
export const VER_RECHAZO = "Ver por qué se rechazó";

/** Las cuentas inventadas de los escenarios de la spec 019. */
export const docente411 = { correo: "docente411@example.invalid", rol: "PROFESOR" as const };
export const coordinacion = {
  correo: "coordinacion@example.invalid",
  rol: "COORDINADOR" as const,
  alcance: { tipo: "CARRERA" as const, carreras: ["AMB"], asignaturas: [] },
};
export const coordinacionCurso = {
  correo: "coordinacion.curso@example.invalid",
  rol: "COORDINADOR" as const,
  alcance: { tipo: "CURSO" as const, carreras: [], asignaturas: ["450002"] },
};

/** Escribe el correo y una contraseña inventada en P1 y pulsa «Ingresar». */
export async function ingresar(correo: string) {
  const u = userEvent.setup();
  await u.type(await screen.findByLabelText("Correo institucional"), correo);
  await u.type(screen.getByLabelText("Contraseña"), "clave-de-prueba");
  await u.click(screen.getByRole("button", { name: "Ingresar" }));
}

/** Pega un enlace en la pestaña abierta: solo cambia el fragmento y el navegador avisa con hashchange. */
export function pegarEnlace(fragmento: string) {
  act(() => {
    window.history.pushState(null, "", fragmento);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

/** Activa la cuenta de P11 con una contraseña inventada. */
export async function activar() {
  const u = userEvent.setup();
  await u.type(screen.getByLabelText("Contraseña nueva"), "Frase-larga-de-ejemplo-2026");
  await u.type(screen.getByLabelText("Repita la contraseña"), "Frase-larga-de-ejemplo-2026");
  await u.click(screen.getByRole("button", { name: "Activar cuenta" }));
}

/** Un turno de la cola de tareas, para que las promesas pendientes terminen dentro de act. */
export const unTurno = () => act(async () => new Promise((r) => setTimeout(r, 0)));

/** Como vigilar, pero por un texto exacto: anota si algún nodo agregado lo tuvo en algún momento. */
export function vigilarTexto(texto: string) {
  const tiene = (n: Node) => (n.textContent ?? "").includes(texto);
  let visto = tiene(document.body);
  const observador = new MutationObserver((registros) => {
    for (const r of registros) {
      for (const n of r.addedNodes) if (tiene(n)) visto = true;
      if (r.type === "characterData" && tiene(r.target)) visto = true;
    }
  });
  observador.observe(document.body, { childList: true, subtree: true, characterData: true });
  return {
    get visto() {
      return visto;
    },
    parar: () => observador.disconnect(),
  };
}

/** Las llamadas GET de las rutas que recuerda la memoria de la pestaña: 4, 8 sin seccion_id, 12 y 17. */
export const deLaMemoria = (llamadas: { clave: string }[]) =>
  claves(llamadas).filter((c) => /^GET \/api\/(secciones|cargas|resultados|avance)(\?|$)/.test(c));

/** Todas las clases de un elemento y de sus descendientes. */
export const clasesDe = (raiz: Element) => [raiz, ...Array.from(raiz.querySelectorAll("*"))].flatMap((e) => Array.from(e.classList));

/** Las cajas que laten del esqueleto, una por barra o círculo. */
export const cajasQueLaten = (raiz: Element) => Array.from(raiz.querySelectorAll(".motion-safe\\:animate-pulse"));

/**
 * Enmienda del 2026-12-10 (revisión de la spec 019). Las clases de color de una lista que no son un token de src/index.css. Mira
 * toda clase de fondo, borde, división, texto, anillo, contorno, relleno, trazo o degradado, con número o con valor arbitrario
 * (bg-gray-200, border-slate-200, text-red-600, bg-[#…]), sin importar su variante (sm:, motion-safe:). Solo descarta los
 * sufijos que no son color, como los lados y los grosores del borde o los tamaños de letra del sistema. Bajo forced-colors admite
 * únicamente los colores del sistema del navegador (GrayText, CanvasText y Canvas), que no son tokens.
 */
export function coloresFueraDelSistema(clases: readonly string[], css: string): string[] {
  const colores = new Set(Array.from(css.matchAll(/--color-([a-z0-9-]+):/g), (m) => m[1]));
  const tamanos = new Set(Array.from(css.matchAll(/--text-([a-z0-9]+):/g), (m) => m[1]));
  const noEsColor = (prefijo: string, sufijo: string) =>
    /^\d+$/.test(sufijo) ||
    /^[tblrxyse](-\d+)?$/.test(sufijo) ||
    ["solid", "dashed", "dotted", "double", "hidden", "none"].includes(sufijo) ||
    (prefijo === "text" &&
      (tamanos.has(sufijo) ||
        /^(xs|sm|base|lg|\d?xl)$/.test(sufijo) ||
        ["left", "center", "right", "justify", "start", "end", "wrap", "nowrap", "balance", "pretty", "ellipsis", "clip"].includes(sufijo))) ||
    (prefijo === "outline" && /^offset-\d+$/.test(sufijo)) ||
    (prefijo === "ring" && /^(inset|offset-\d+)$/.test(sufijo));
  return clases.filter((clase) => {
    const partes = clase.split(":");
    const base = partes[partes.length - 1];
    const variantes = partes.slice(0, -1);
    const m = /^(bg|border|divide|text|ring|outline|fill|stroke|from|via|to)-(.+)$/.exec(base);
    if (!m) return false;
    const [, prefijo, sufijo] = m;
    if (variantes.includes("forced-colors")) return !/^\[(GrayText|CanvasText|Canvas)\]$/.test(sufijo);
    if (noEsColor(prefijo, sufijo)) return false;
    return !colores.has(sufijo);
  });
}
