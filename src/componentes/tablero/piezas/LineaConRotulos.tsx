// Spec 026, T794 (US-347). Line chart with data labels: el histórico de una sola línea del profesor y del curso con un solo profesor.
// Marcadores, la cifra sobre cada punto y la meta como línea discontinua de 2 px en `tablero-tinta`. Un periodo sin resultados no se
// dibuja ni aparece en el eje ni en la tabla oculta. El estado de cada punto llega decidido y se dice con relleno, contorno y texto.
import { GraficaDeLinea } from "./GraficaDeLinea";
import { COLUMNA_DE_CIFRA, COLUMNA_DE_ESTADO, COLUMNA_DE_PERIODO, Medida, TablaOculta, textoDeEstado } from "./comun";
import type { PropsDeLineaConRotulos, PuntoDeLinea } from "./tipos";

/** La tabla oculta de una serie: periodo, cifra y, si algún punto tiene estado, su estado. Solo los periodos con resultados. */
export function filasOcultasDeLinea(puntos: readonly PuntoDeLinea[]): { columnas: string[]; filas: string[][] } {
  const conResultado = puntos.filter((p) => p.decimas !== null);
  const conEstado = conResultado.some((p) => p.estado !== null);
  return {
    columnas: [COLUMNA_DE_PERIODO, COLUMNA_DE_CIFRA, ...(conEstado ? [COLUMNA_DE_ESTADO] : [])],
    filas: conResultado.map((p) => [p.periodo, p.cifra, ...(conEstado ? [p.estado === null ? "" : textoDeEstado(p.estado)] : [])]),
  };
}

export function LineaConRotulos({ idTitulo, nombre, puntos, meta, marcasDeY, alto = 230 }: PropsDeLineaConRotulos) {
  const conResultado = puntos.filter((p) => p.decimas !== null);
  if (conResultado.length === 0) return null;
  const { columnas, filas } = filasOcultasDeLinea(conResultado);
  return (
    <div data-pieza-html="linea-con-rotulos">
      <Medida>
        {(ancho) => (
          <GraficaDeLinea
            ancho={ancho}
            alto={alto}
            idTitulo={idTitulo}
            periodos={conResultado.map((p) => p.periodo)}
            valores={conResultado}
            meta={meta}
            marcasDeY={marcasDeY}
            halo="stroke-tablero-fondo"
          />
        )}
      </Medida>
      <TablaOculta nombre={nombre} columnas={columnas} filas={filas} />
    </div>
  );
}
