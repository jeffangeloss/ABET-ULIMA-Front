/** Spec 028, `pages/mensajes.md`, sección 6. El Esqueleto de lista de tres filas de la lista de conversaciones y de una conversación. */
export function EsqueletoDeFilas() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Cargando</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 rounded-sm bg-linea motion-safe:animate-pulse forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]" />
      ))}
    </div>
  );
}
