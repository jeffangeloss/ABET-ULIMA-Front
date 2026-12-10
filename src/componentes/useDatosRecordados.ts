import { useEffect, useRef, useState } from "react";
import { ErrorApi } from "../servicios/api";
import { leer, obtener, type Recurso, type ValorDe } from "../servicios/precarga";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

export type Valores = { [R in Recurso]?: ValorDe[R] };

/** Un error que no cambia lo que la API dijo antes: la red, el límite de pedidos o una falla del servidor. */
function esPasajero(e: unknown): boolean {
  const status = e instanceof ErrorApi ? e.status : 0;
  return status === 0 || status === 429 || status >= 500;
}

/**
 * Spec 019, US-192. Los datos de una pantalla de lista. En el primer dibujo combina lo que la memoria de la pestaña recuerda de
 * todos sus recursos en la misma época; si falta alguno, null y la pantalla muestra su esqueleto. Después pide siempre sus rutas a
 * través de la memoria y reemplaza lo dibujado con la respuesta nueva, sin mover el foco. Si la actualización falla con algo
 * dibujado, un error pasajero lo mantiene sin mensaje y cualquier otro lo borra y deja el detail, como antes de la spec. Un recurso
 * opcional que falla llega como undefined (la ruta 8 de P2 del profesor, FR-002 de la spec 007).
 */
export function useDatosRecordados<T>(
  recursos: readonly Recurso[],
  periodo: string | undefined,
  combinar: (valores: Valores) => T,
  opcionales: readonly Recurso[] = [],
): { datos: T | null; error: string | null } {
  const [datos, setDatos] = useState<T | null>(() => {
    const valores: Valores = {};
    for (const r of recursos) {
      const v = leer(r, periodo);
      if (v === undefined) return null;
      (valores as Record<Recurso, unknown>)[r] = v;
    }
    return combinar(valores);
  });
  const [error, setError] = useState<string | null>(null);
  const datosRef = useRef(datos);
  datosRef.current = datos;
  const combinarRef = useRef(combinar);
  combinarRef.current = combinar;
  const llave = recursos.join(",");
  const llaveOpcionales = opcionales.join(",");

  useEffect(() => {
    let vigente = true;
    const lista = llave.split(",") as Recurso[];
    const opcional = new Set(llaveOpcionales.split(","));
    Promise.all(lista.map((r) => (opcional.has(r) ? obtener(r, periodo).catch(() => undefined) : obtener(r, periodo))))
      .then((respuestas) => {
        if (!vigente) return;
        const valores: Valores = {};
        lista.forEach((r, i) => ((valores as Record<Recurso, unknown>)[r] = respuestas[i]));
        setDatos(combinarRef.current(valores));
        setError(null);
      })
      .catch((e: unknown) => {
        if (!vigente) return;
        if (datosRef.current !== null && esPasajero(e)) return;
        setDatos(null);
        setError(e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE);
      });
    return () => {
      vigente = false;
    };
  }, [llave, llaveOpcionales, periodo]);

  return { datos, error };
}
