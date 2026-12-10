// Spec 011, AD-242 y AD-243. Los segmentadores del lienzo (design-system/abet-ulima/pages/tableros.md, sección 4): de mosaico, de
// lista, jerárquico de año y ciclo, y de texto. Ninguno guarda estado: lo que está elegido lo trae `opciones` y cada gesto llama a
// su función, que arma la acción de `transicion`. Un clic elige solo ese valor y Ctrl o Cmd con clic suma o quita uno; con el
// teclado, Ctrl, Cmd o Mayús con Enter o Espacio hacen lo mismo, y una instrucción y un aviso de estado se lo dicen al lector de pantalla.
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { Opcion } from "../../servicios/segmentadores";
import { estadoDeAnio } from "../../servicios/segmentadores";

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco";

/** Si el gesto lleva Ctrl (Windows y Linux) o Cmd (Mac), que suma o quita un valor sin soltar los demás. */
export const sumaConTecla = (e: MouseEvent) => e.ctrlKey || e.metaKey;

/** La instrucción que oye el lector de pantalla, porque un toque o VoiceOver no mandan Ctrl ni Cmd con el clic. */
export const AYUDA_DE_SELECCION =
  "Un clic elige solo ese valor. Ctrl o Cmd con clic, o Mayús con Enter o Espacio, suma o quita un valor.";

/** Lo que dice el aviso de estado de un segmentador tras cada cambio. */
export function textoDeElegidos(n: number): string {
  if (n === 0) return "Ningún valor elegido: se muestran todos.";
  return n === 1 ? "1 valor elegido." : `${n} valores elegidos.`;
}

const conModificador = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.shiftKey;
/** Un Espacio con modificador que ya sumó en keydown no debe volver a disparar el clic nativo en keyup. */
let espacioQueSumo = false;

/**
 * Cuando se quita el botón que tiene el foco (un valor elegido que ya no encaja y se desmarca), el navegador deja el foco en el
 * documento. Este gancho recuerda el orden de las claves y, en el mismo render en que el botón desaparece, pasa el foco a su vecino
 * (el siguiente y, si no hay, el anterior) o, si no queda ninguno, al grupo. Solo actúa sobre el botón que el propio gesto activó.
 */
function useFocoQueSobrevive(claves: readonly string[]) {
  const grupo = useRef<HTMLDivElement>(null);
  const previas = useRef<readonly string[]>(claves);
  const activada = useRef<string | null>(null);
  useLayoutEffect(() => {
    const clave = activada.current;
    activada.current = null;
    const el = grupo.current;
    if (clave !== null && el !== null && !claves.includes(clave) && document.activeElement === document.body) {
      const i = previas.current.indexOf(clave);
      const vecinas = [...previas.current.slice(i + 1), ...previas.current.slice(0, Math.max(i, 0)).reverse()].filter((c) => claves.includes(c));
      const botones = [...el.querySelectorAll<HTMLElement>("[data-clave]")];
      const vecino = vecinas.map((c) => botones.find((b) => b.dataset.clave === c)).find((b) => b !== undefined);
      (vecino ?? el).focus();
    }
    previas.current = claves;
  });
  return { grupo, activar: (clave: string) => (activada.current = clave) };
}

/** Los gestos de un botón que elige: el clic con Ctrl o Cmd, y Enter o Espacio con Ctrl, Cmd o Mayús, que suman. */
function gestos(clave: string, alElegir: (clave: string, suma: boolean) => void, activar: (clave: string) => void) {
  return {
    "data-clave": clave,
    onClick: (e: MouseEvent) => {
      activar(clave);
      alElegir(clave, sumaConTecla(e));
    },
    onKeyDown: (e: KeyboardEvent) => {
      if ((e.key !== "Enter" && e.key !== " ") || !conModificador(e)) return;
      e.preventDefault();
      if (e.key === " ") espacioQueSumo = true;
      activar(clave);
      alElegir(clave, true);
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (e.key !== " " || !espacioQueSumo) return;
      espacioQueSumo = false;
      e.preventDefault();
    },
  };
}

function Grupo({
  titulo,
  children,
  clase = "",
  refGrupo,
  elegidos,
}: {
  titulo: string;
  children: (id: string, idAyuda?: string) => ReactNode;
  clase?: string;
  refGrupo?: RefObject<HTMLDivElement | null>;
  /** Cuántos valores quedan elegidos: con él, el grupo trae su instrucción y su aviso de estado para el lector de pantalla. */
  elegidos?: number;
}) {
  const id = useId();
  const idAyuda = useId();
  return (
    <div
      ref={refGrupo}
      tabIndex={refGrupo === undefined ? undefined : -1}
      role="group"
      aria-labelledby={id}
      className={`flex h-full min-h-0 flex-col text-tablero-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foco ${clase}`}
      data-segmentador={titulo}
    >
      <div id={id} className="mb-2 shrink-0 text-[14px] font-normal leading-tight @min-[1180px]:mb-1">
        {titulo}
      </div>
      {elegidos !== undefined && (
        <>
          <p id={idAyuda} className="sr-only">
            {AYUDA_DE_SELECCION}
          </p>
          <p role="status" className="sr-only">
            {textoDeElegidos(elegidos)}
          </p>
        </>
      )}
      {children(id, elegidos === undefined ? undefined : idAyuda)}
    </div>
  );
}

export interface PropsDeSegmentador {
  titulo: string;
  opciones: readonly Opcion[];
  alElegir: (clave: string, suma: boolean) => void;
}

/**
 * El segmentador de mosaico: un `button` con `aria-pressed` por valor. Apilado, con `columnas` va en esa rejilla y con `anchoMinimo`
 * (en píxeles) los mosaicos pasan a otra fila cuando no caben, y cada mosaico mide 44 px. En el lienzo fijo sigue al segmentador de
 * botones de Power BI sin formato propio, como los del `.pbix`: tantas columnas como valores, hasta 3, y tantas filas a la vista como
 * hagan falta, hasta 3, que se reparten el alto de la caja (con un mínimo de 24 px). Las filas que sobran se alcanzan desplazando la
 * caja por dentro.
 */
/** Lo más que muestra el segmentador de botones de Power BI sin formato propio: 3 columnas y 3 filas a la vista. */
const MAXIMO_DE_LA_REJILLA = 3;

/**
 * La rejilla del segmentador de botones en el lienzo fijo: tantas columnas como valores, hasta 3, y tantas filas a la vista como
 * hagan falta, hasta 3. Así lo dibujan las tres páginas del tablero: un PI solo ocupa todo el ancho, 3 niveles van en una fila y 18
 * profesores en 3 columnas con 3 filas a la vista.
 */
export function rejillaDeBotones(valores: number): { columnas: number; filas: number } {
  const columnas = Math.min(Math.max(valores, 1), MAXIMO_DE_LA_REJILLA);
  return { columnas, filas: Math.min(Math.max(Math.ceil(valores / columnas), 1), MAXIMO_DE_LA_REJILLA) };
}

export function SegmentadorDeMosaicos({
  titulo,
  opciones,
  alElegir,
  columnas = 1,
  anchoMinimo,
}: PropsDeSegmentador & { columnas?: number; anchoMinimo?: number }) {
  const foco = useFocoQueSobrevive(opciones.map((o) => o.clave));
  const { columnas: columnasFijas, filas: filasFijas } = rejillaDeBotones(opciones.length);
  return (
    <Grupo titulo={titulo} refGrupo={foco.grupo} elegidos={opciones.filter((o) => o.elegida).length}>
      {(_, idAyuda) => (
        <div
          data-columnas={columnasFijas}
          data-filas={filasFijas}
          className="tablero-desplazable tablero-mosaicos grid min-h-0 flex-1 content-start gap-2 pr-2"
          style={
            {
              "--rejilla-apilada":
                anchoMinimo === undefined ? `repeat(${columnas}, minmax(0, 1fr))` : `repeat(auto-fit, minmax(${anchoMinimo}px, 1fr))`,
              "--columnas-fijas": columnasFijas,
              "--filas-fijas": filasFijas,
            } as CSSProperties
          }
        >
          {opciones.map((o) => (
            <button
              key={o.clave}
              type="button"
              aria-pressed={o.elegida}
              aria-describedby={idAyuda}
              {...gestos(o.clave, alElegir, foco.activar)}
              className={`tablero-mosaico min-h-11 min-w-0 truncate rounded-sm border border-tablero-borde px-2 text-center text-[13px] font-normal @min-[1180px]:min-h-6 ${FOCO} ${
                o.elegida ? "bg-tablero-elegido text-superficie" : "bg-tablero-mosaico text-tablero-tinta"
              }`}
            >
              {o.etiqueta}
            </button>
          ))}
        </div>
      )}
    </Grupo>
  );
}

/** El segmentador de lista: una fila por valor con un cuadrito de 14 px, lleno de tinta si está elegido. */
export function SegmentadorDeLista({ titulo, opciones, alElegir }: PropsDeSegmentador) {
  const foco = useFocoQueSobrevive(opciones.map((o) => o.clave));
  return (
    <Grupo titulo={titulo} refGrupo={foco.grupo} elegidos={opciones.filter((o) => o.elegida).length}>
      {(_, idAyuda) => (
        <ul className="tablero-desplazable min-h-0 flex-1 pr-2">
          {opciones.map((o) => (
            <li key={o.clave}>
              <button
                type="button"
                aria-pressed={o.elegida}
                aria-describedby={idAyuda}
                {...gestos(o.clave, alElegir, foco.activar)}
                className={`flex min-h-11 w-full items-center gap-2 text-left text-[13px] font-normal @min-[1180px]:min-h-6 ${FOCO}`}
              >
                <Cuadrito marcado={o.elegida} />
                <span className="min-w-0 truncate">{o.etiqueta}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Grupo>
  );
}

function Cuadrito({ marcado, mixto = false }: { marcado: boolean; mixto?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <rect x="0.5" y="0.5" width="13" height="13" className="fill-tablero-mosaico stroke-tablero-tinta" />
      {marcado && <rect x="2.5" y="2.5" width="9" height="9" className="fill-tablero-tinta" />}
      {mixto && <rect x="3" y="6" width="8" height="2" className="fill-tablero-tinta" />}
    </svg>
  );
}

function Chevron({ abierto }: { abierto: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <path d={abierto ? "M2 5l5 5 5-5" : "M5 2l5 5-5 5"} fill="none" strokeWidth="1.5" className="stroke-tablero-tinta-suave" />
    </svg>
  );
}

/**
 * El segmentador jerárquico de año y ciclo. Cada año abre sus ciclos, con un cuadrito por año y por ciclo, un `role="checkbox"` con
 * `aria-checked` que vale «mixed» en un año con parte de sus ciclos. Marcar el año elige todos sus ciclos y desmarcar un ciclo deja
 * los demás. Todos los años nacen abiertos.
 */
export function SegmentadorJerarquico({
  titulo,
  opciones,
  alMarcar,
}: {
  titulo: string;
  /** Los periodos AAAA-C que se ofrecen, con su estado elegido. */
  opciones: readonly Opcion[];
  alMarcar: (periodos: readonly string[], marcar: boolean) => void;
}) {
  const [cerrados, setCerrados] = useState<ReadonlySet<string>>(new Set());
  const anios = new Map<string, string[]>();
  for (const o of opciones) {
    const anio = o.clave.split("-")[0];
    anios.set(anio, [...(anios.get(anio) ?? []), o.clave]);
  }
  const elegidos = opciones.filter((o) => o.elegida).map((o) => o.clave);
  const foco = useFocoQueSobrevive([...anios].flatMap(([anio, ciclos]) => [`anio:${anio}`, ...(cerrados.has(anio) ? [] : ciclos)]));
  return (
    <Grupo titulo={titulo} refGrupo={foco.grupo}>
      {() => (
        <ul className="tablero-desplazable min-h-0 flex-1 pr-2">
          {[...anios].map(([anio, ciclos]) => {
            const estado = estadoDeAnio(ciclos, elegidos);
            const abierto = !cerrados.has(anio);
            return (
              <li key={anio}>
                <div className="flex min-h-9 items-center gap-1 text-[14px] @min-[1180px]:min-h-6">
                  <button
                    type="button"
                    aria-expanded={abierto}
                    aria-label={`Ciclos de ${anio}`}
                    onClick={() =>
                      setCerrados((previo) => {
                        const siguiente = new Set(previo);
                        if (siguiente.has(anio)) siguiente.delete(anio);
                        else siguiente.add(anio);
                        return siguiente;
                      })
                    }
                    className={`flex size-8 items-center justify-center @min-[1180px]:size-6 ${FOCO}`}
                  >
                    <Chevron abierto={abierto} />
                  </button>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={estado === "mixto" ? "mixed" : estado === "marcado"}
                    data-clave={`anio:${anio}`}
                    onClick={() => {
                      foco.activar(`anio:${anio}`);
                      alMarcar(ciclos, estado !== "marcado");
                    }}
                    className={`flex min-h-8 items-center gap-2 @min-[1180px]:min-h-6 ${FOCO}`}
                  >
                    <Cuadrito marcado={estado === "marcado"} mixto={estado === "mixto"} />
                    {anio}
                  </button>
                </div>
                {abierto && (
                  <ul className="ml-9">
                    {ciclos.map((periodo) => {
                      const marcado = elegidos.includes(periodo);
                      return (
                        <li key={periodo}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={marcado}
                            aria-label={periodo}
                            data-clave={periodo}
                            onClick={() => {
                              foco.activar(periodo);
                              alMarcar([periodo], !marcado);
                            }}
                            className={`flex min-h-8 items-center gap-2 text-[14px] @min-[1180px]:min-h-6 ${FOCO}`}
                          >
                            <Cuadrito marcado={marcado} />
                            {periodo.split("-")[1]}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Grupo>
  );
}

/**
 * El segmentador de texto «contiene», sin distinguir mayúsculas. Se aplica con Enter o con la flecha, y un campo vacío vuelve a todos.
 * Una región `aria-live` dice cuántas filas quedan.
 */
export function SegmentadorDeTexto({
  titulo,
  ayuda,
  aplicado,
  filas,
  alAplicar,
}: {
  titulo: string;
  ayuda: string;
  /** El texto ya aplicado. */
  aplicado: string;
  /** Cuántas filas dejan los segmentadores. */
  filas: number;
  alAplicar: (texto: string) => void;
}) {
  const [borrador, setBorrador] = useState(aplicado);
  return (
    <Grupo titulo={titulo} clase="rounded border border-tablero-borde p-3">
      {() => (
        <>
          <div className="flex items-center gap-1 rounded-sm border border-tablero-borde bg-tablero-mosaico text-tablero-tinta">
            <input
              type="text"
              value={borrador}
              placeholder={ayuda}
              aria-label={`Texto de ${titulo}`}
              onChange={(e) => setBorrador(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") alAplicar(borrador);
              }}
              className={`min-h-11 min-w-0 flex-1 bg-transparent px-2 text-[13px] ${FOCO}`}
            />
            <button type="button" aria-label={`Aplicar el texto de ${titulo}`} onClick={() => alAplicar(borrador)} className={`flex size-11 items-center justify-center ${FOCO}`}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 8h11M9 4l4 4-4 4" fill="none" strokeWidth="1.5" className="stroke-tablero-tinta-suave" />
              </svg>
            </button>
          </div>
          <p aria-live="polite" role="status" className="sr-only">
            {filas === 1 ? "1 fila" : `${filas} filas`}
          </p>
        </>
      )}
    </Grupo>
  );
}
