// Spec 026, T795 a T797. Dibuja una pieza del modelo de la pantalla (`piezas_del_tablero.ts`) con el componente SVG que le toca. Aquí no se calcula
// ninguna medida ni se decide ningún estado: el modelo ya trae cada cifra escrita, cada fila ordenada y cada estado decidido, y esta capa solo
// los pasa a las props de las piezas. Las piezas sin filas no se dibujan (devuelven nulo), y el vacío de la pantalla lo escribe `TableroPorRol` una vez.
import { meta as textoMeta } from "../../servicios/formato";
import type { FilaDePieza, Pieza, PiezaDeLinea, PiezaDePequenos } from "../../servicios/piezas_del_tablero";
import { enMeta } from "../../servicios/tablero";
import { BarrasConMeta } from "./piezas/BarrasConMeta";
import { EstadoConPunto } from "./piezas/EstadoDeLaMeta";
import { GraficosPequenos } from "./piezas/GraficosPequenos";
import { LineaConRotulos } from "./piezas/LineaConRotulos";
import { ListaDeBarrasAnidada } from "./piezas/ListaDeBarrasAnidada";
import { TarjetaDeLaMeta } from "./piezas/TarjetaDeLaMeta";
import { TablaOculta } from "./piezas/comun";
import type { EstadoDeMeta, FilaDeBarra, GrupoDeBarras, MarcaDeEje, MetaDeLaPieza, PuntoDeLinea } from "./piezas/tipos";
import { Visual } from "./Visual";

const estadoDe = (e: boolean | null): EstadoDeMeta | null => (e === null ? null : e ? "en-meta" : "bajo-meta");

/** «80 %» y su posición, o nula con metas distintas (AD-445). */
const metaDe = (decimas: number | null): MetaDeLaPieza | null => (decimas === null ? null : { decimas, texto: textoMeta(decimas / 10) });

/** La escala del eje y de la marca más baja a 100 %, con una marca en medio: 50, 75 y 100 si el piso es 50. */
function marcasDeY(ymin: number): MarcaDeEje[] {
  const medio = (ymin + 100) / 2;
  return [ymin, medio, 100].map((p) => ({ decimas: p * 10, texto: `${p} %` }));
}

const filaDeBarra = (f: FilaDePieza): FilaDeBarra => ({
  clave: f.clave,
  etiqueta: f.etiqueta,
  nivel: f.nivel,
  decimas: f.decimas,
  cifra: f.cifra,
  estado: estadoDe(f.enMeta),
  nota: f.nota ?? undefined,
  derecha: f.faltan ?? undefined,
  descripcion: f.descripcion.length > 0 ? f.descripcion.join("\n") : null,
});

function gruposDe(filas: readonly FilaDePieza[]): GrupoDeBarras[] {
  const grupos: { madre: FilaDeBarra; hijas: FilaDeBarra[] }[] = [];
  for (const f of filas) {
    if (f.nivel === 0 || grupos.length === 0) grupos.push({ madre: filaDeBarra(f), hijas: [] });
    else grupos[grupos.length - 1].hijas.push(filaDeBarra(f));
  }
  return grupos;
}

const COLUMNA_DE: Record<string, string> = {
  "por-seccion": "Sección",
  "por-pi": "PI",
  "por-curso": "Curso",
  competencias: "Nivel del curso en el plan y competencia",
  "por-profesor-y-seccion": "Profesor y sección",
  "so-y-pi": "SO y PI",
};

const puntosDe = (periodos: readonly string[], valores: readonly (number | null)[], etiquetas: readonly string[], metaDecimas: number | null): PuntoDeLinea[] =>
  periodos.map((periodo, i) => ({ periodo, decimas: valores[i], cifra: etiquetas[i], estado: estadoDe(enMeta(valores[i], metaDecimas)) }));

function Linea({ p }: { p: PiezaDeLinea }) {
  const estado = estadoDe(p.enMeta);
  return (
    <Visual titulo={p.titulo} subtitulo={p.subtitulo} tipo="linea">
      {(id) =>
        p.frase !== null ? (
          <div className="flex flex-col items-start gap-2 text-[13px] leading-[1.4]">
            {estado !== null && <EstadoConPunto estado={estado} />}
            <p>{p.frase}</p>
          </div>
        ) : (
          <LineaConRotulos idTitulo={id} nombre={p.titulo} puntos={puntosDe(p.periodos, p.valores, p.etiquetas, p.metaDecimas)} meta={metaDe(p.metaDecimas)} marcasDeY={marcasDeY(p.ymin)} />
        )
      }
    </Visual>
  );
}

function Pequenos({ p }: { p: PiezaDePequenos }) {
  return (
    <Visual titulo={p.titulo} subtitulo={p.subtitulo} tipo="pequenos">
      {() => (
        <GraficosPequenos
          nombre={p.titulo}
          periodos={p.periodos}
          graficos={p.graficos.map((g) => ({ clave: g.nombre, nombre: g.nombre, puntos: puntosDe(p.periodos, g.valores, g.etiquetas, p.metaDecimas) }))}
          compactas={p.compactas.map((c) => ({ clave: c.nombre, texto: c.texto, estado: estadoDe(c.enMeta) }))}
          meta={metaDe(p.metaDecimas)}
          marcasDeY={marcasDeY(p.ymin)}
        />
      )}
    </Visual>
  );
}

export function PiezaDelModelo({ pieza }: { pieza: Pieza }) {
  switch (pieza.tipo) {
    case "meta":
      return (
        <Visual titulo={pieza.titulo} tipo="meta">
          {(id) =>
            pieza.decimas === null || pieza.denominador === null ? (
              <div className="flex flex-col gap-1 text-[13px] leading-[1.4]">
                <p className="text-[28px]">{pieza.cifra}</p>
                {pieza.metasDistintas ? <p>{pieza.metasDistintas}</p> : null}
                <TablaOculta nombre={pieza.titulo} columnas={["Medida", "Valor"]} filas={[["Con nivel 3 o 4", pieza.cifra]]} />
              </div>
            ) : (
              <TarjetaDeLaMeta
                idTitulo={id}
                nombre={pieza.titulo}
                decimas={pieza.decimas}
                cifra={pieza.cifra}
                denominador={pieza.denominador}
                meta={metaDe(pieza.metaDecimas)}
                estado={estadoDe(pieza.enMeta)}
                distancia={pieza.distancia}
                lineas={pieza.lineas}
                avisoDeMetas={pieza.metasDistintas}
              />
            )
          }
        </Visual>
      );
    case "barras":
      return (
        <Visual titulo={pieza.titulo} subtitulo={pieza.subtitulo} rotulo={pieza.nombre} tipo={pieza.id}>
          {(id) => <BarrasConMeta idTitulo={id} nombre={pieza.titulo} columna={COLUMNA_DE[pieza.id]} filas={pieza.filas.map(filaDeBarra)} meta={metaDe(pieza.metaDecimas)} />}
        </Visual>
      );
    case "anidada":
      return (
        <Visual titulo={pieza.titulo} subtitulo={pieza.subtitulo} rotulo={pieza.nombre} tipo={pieza.id}>
          {(id) => <ListaDeBarrasAnidada idTitulo={id} nombre={pieza.titulo} columna={COLUMNA_DE[pieza.id]} grupos={gruposDe(pieza.filas)} meta={metaDe(pieza.metaDecimas)} />}
        </Visual>
      );
    case "linea":
      return <Linea p={pieza} />;
    case "pequenos":
      return <Pequenos p={pieza} />;
  }
}
