// Spec 011, US-101 y FR-011. El filtro «Profesor» de P9, que P10 comparte. Es un select nativo, porque el teclado y el lector de
// pantalla ya lo resuelven y la lista es corta. «Todos», con valor vacío, es no pasar el parámetro profesor (contrato, sección
// 17.2), y los nombres van en el orden de la API, que ya es alfabético. Sin opciones no se dibuja, porque «Todos» sería la única.

/** El select «Profesor». Con `opciones` vacías no dibuja nada. El valor vacío es «Todos». */
export function SelectorDeProfesor({
  opciones,
  valor,
  alCambiar,
}: {
  opciones: readonly string[];
  valor: string;
  alCambiar: (profesor: string) => void;
}) {
  if (opciones.length === 0) return null;
  return (
    <label className="flex w-full flex-col gap-1 text-sm font-medium sm:w-auto sm:flex-row sm:items-center sm:gap-2">
      Profesor
      <select
        className="min-h-10 w-full rounded-sm border border-borde-campo bg-superficie px-2 py-1 text-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco sm:w-auto sm:max-w-md"
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
      >
        <option value="">Todos</option>
        {opciones.map((nombre) => (
          <option key={nombre} value={nombre}>
            {nombre}
          </option>
        ))}
      </select>
    </label>
  );
}
