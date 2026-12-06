/** Cuánto espera la dirección temporal del blob antes de soltarse. Safari y algunas versiones de Firefox cancelan la descarga si se suelta en la vuelta del clic. */
const SUELTA_LA_DIRECCION_TRAS_MS = 60_000;

/** Entrega un archivo ya leído al navegador con el nombre que fijó la API y suelta la dirección temporal del blob un rato después. */
export function guardarArchivo(blob: Blob, nombre: string): void {
  const direccion = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = direccion;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(direccion), SUELTA_LA_DIRECCION_TRAS_MS);
}
