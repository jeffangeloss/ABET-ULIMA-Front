import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { olvidarAvisos } from "../src/servicios/avisos";
import { olvidarPrecarga } from "../src/servicios/precarga";
import { ponerCookieCompanera, quitarCookieCompanera } from "./ayudas";

// findBy y waitFor esperan hasta 1 s por omisión, y con la máquina cargada una pantalla que pide tres rutas simuladas
// tardaba más. Solo alarga la espera de lo que debe aparecer, porque queryBy y getBy siguen sin esperar.
configure({ asyncUtilTimeout: 10_000 });

// Spec 005, US-52. App guarda la pantalla en el fragmento de la dirección, así que cada prueba empieza sin fragmento y sin
// estado en la entrada actual del historial.
// ADR-004, enmienda del 2026-12-07. Cada prueba empieza también con la cookie compañera, como el navegador de quien ya
// ingresó, así que App pide la ruta 2 al arrancar, como antes. Las pruebas del arranque sin sesión la quitan.
beforeEach(() => {
  window.history.replaceState(null, "", window.location.pathname);
  ponerCookieCompanera();
});

// Spec 019. La memoria de la pestaña vive en un módulo, que sobrevive entre las pruebas de un mismo archivo, así que se vacía
// después de cada una.
afterEach(() => {
  olvidarPrecarga();
  olvidarAvisos();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
  quitarCookieCompanera();
});
