// Spec 022, T351 (J-176). La insignia de categoría de P4, extraída de AnalisisPorIndicador.tsx para que P12 la comparta sin cambiar P4.

/** Badge de texto, con el nombre escrito. La categoría nunca es solo un color, y el nombre no se parte (MASTER.md, spec 017). */
const insignia =
  "inline-flex items-center whitespace-nowrap rounded-sm border border-borde-campo px-2 py-0.5 text-sm font-medium text-tinta";

export function Insignia({ children, sinClasificar = false }: { children: string; sinClasificar?: boolean }) {
  return <span className={`${insignia} ${sinClasificar ? "bg-pendiente-fondo" : "bg-superficie"}`}>{children}</span>;
}
