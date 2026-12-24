import type { ReactNode } from "react";

type Tipo = "error" | "aviso" | "confirmacion";

const clases: Record<Tipo, string> = {
  error: "border-error-borde bg-error-fondo text-error-texto",
  aviso: "border-aviso-borde bg-aviso-fondo text-aviso-texto",
  confirmacion: "border-confirmacion-borde bg-confirmacion-fondo text-confirmacion-texto",
};

/**
 * Muestra el texto que devuelve la API sin reescribirlo. El error se anuncia como alerta. Con `nota` es un texto fijo que no se anuncia
 * solo (spec 028, `pages/mensajes.md`), y su `id` deja que un campo lo describa.
 */
export function Mensaje({ tipo, nota = false, id, children }: { tipo: Tipo; nota?: boolean; id?: string; children: ReactNode }) {
  return (
    <div
      id={id}
      role={nota ? "note" : tipo === "error" ? "alert" : "status"}
      data-componente={tipo}
      className={`${nota ? "" : "my-3 "}rounded-sm border px-3 py-2 text-sm ${clases[tipo]}`}
    >
      {children}
    </div>
  );
}
