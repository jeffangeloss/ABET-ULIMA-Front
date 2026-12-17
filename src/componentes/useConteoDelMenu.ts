import { useEffect, useState } from "react";
import { alInvalidar } from "../servicios/api";
import { contarLoPendiente } from "../servicios/pendientes";
import { alOlvidarLoPendiente } from "../servicios/precarga";
import type { Usuario } from "../servicios/tipos";

/**
 * Spec 025, FR-289 y FR-290. El conteo de «Mi siguiente paso» en el menú, con la ruta 4 del periodo vigente de la memoria de la pestaña
 * y la 29 de cada curso de la cuenta. Se vuelve a calcular cuando sube la época de los datos (subir, declarar, otro ingreso) y cuando el
 * primer guardado con cambios olvida la ruta 4. Null mientras no se sabe o sin `r17` en la ruta 4, y entonces el menú no lo dibuja. Un
 * error deja el último conteo, porque el menú no es el lugar para avisarlo.
 */
export function useConteoDelMenu(usuario: Usuario | null | undefined, vigente: string | undefined, activo: boolean): number | null {
  const [conteo, setConteo] = useState<{ correo: string; n: number | null } | null>(null);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    const otraVuelta = () => setVuelta((v) => v + 1);
    const quitarA = alInvalidar(otraVuelta);
    const quitarB = alOlvidarLoPendiente(otraVuelta);
    return () => {
      quitarA();
      quitarB();
    };
  }, []);

  const correo = usuario?.correo;
  useEffect(() => {
    if (!usuario || !activo) return;
    let vigenteAun = true;
    contarLoPendiente(usuario, vigente)
      .then((n) => vigenteAun && setConteo({ correo: usuario.correo, n }))
      .catch(() => undefined);
    return () => {
      vigenteAun = false;
    };
    // El usuario cambia de objeto con cada ingreso, y el correo basta para saber si es otra cuenta.
  }, [correo, vigente, activo, vuelta]);

  return activo && conteo !== null && conteo.correo === correo ? conteo.n : null;
}
