/**
 * ADR-004, enmienda del 2026-12-07. El Back pone la cookie abet_hay_sesion=1 junto a abet_sesion al ingresar y la borra al
 * salir o con el 401 de la ruta 2. No lleva el token y el Front solo la lee. Sin ella no hay sesión que preguntar. Spec 019.
 * Vive en un servicio porque también la lee la memoria de la pestaña (precarga.ts), y App.tsx la reexporta.
 */
export function haySesionMarcada(): boolean {
  return document.cookie.split(";").some((c) => c.trim() === "abet_hay_sesion=1");
}
