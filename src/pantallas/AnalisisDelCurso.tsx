import { useCallback, useEffect, useId, useState } from "react";
import { AnalisisDelCursoPorIndicador } from "../componentes/AnalisisDelCursoPorIndicador";
import { CaminoDePasos, LineaDelPaso } from "../componentes/CaminoDePasos";
import { botonSecundarioLegible } from "../componentes/estilos";
import { DescargaDelR18 } from "../componentes/DescargaDelR18";
import { Espera } from "../componentes/Espera";
import { Mensaje } from "../componentes/Mensaje";
import { Titulo } from "../componentes/Titulo";
import { ErrorApi } from "../servicios/api";
import { horaDeLima } from "../servicios/formato";
import { faltaUnaSeccionPropia } from "../servicios/pendientes";
import { obtenerR18, type BloqueoR18, type DeclaracionR18, type R18DelCurso } from "../servicios/r18";
import {
  avisoTrasDeclararR18,
  conteoR17,
  IR_A_MI_SIGUIENTE_PASO,
  lineaDelPaso,
  marcasDelCamino,
  pasoDelCurso,
  type NumeroDePaso,
} from "../servicios/siguiente_paso";
import { MOTIVO } from "./Avance";

const MSG_NO_RESPONDE = "El servicio no respondió. Intente de nuevo.";

/**
 * Spec 022, US-280. Los avisos de bloqueo. Los dos primeros salen de p12_entrada_y_estados.feature (propuestas que pasan por
 * specs/020-textos-sin-ia/textos.md, R22-028 y R22-029) y el tercero es el texto del Back (AD-355), que P12 escribe tal cual.
 */
const AVISO_DE_BLOQUEO: Record<BloqueoR18, string> = {
  REGLAS_DISTINTAS: "Las secciones del curso tienen reglas distintas de meta o de nivel esperado. Iguálelas para armar el R-18.",
  MAS_DE_44_SECCIONES: "El curso tiene más de 44 secciones y el R-18 admite hasta 44.",
  CURSO_DE_VARIAS_CARRERAS: "El curso tiene cargas de más de una carrera en el periodo, y el sistema no las mezcla en un R-18.",
};

const SIN_LISTAS = "Ninguna sección del curso tiene R-17 listo.";

/** La plantilla de la ruta 22 para R-17 pendientes (contrato, sección 22.2), con las cifras de la respuesta y no un ejemplo fijo. */
const avisoDePendientes = (listas: number, total: number) => `Faltan R-17 del curso en el periodo (completos ${listas} de ${total}).`;

/** Lo que el curso admite de la ruta 29. El mismo cálculo decide si la ruta 22 daría 200 y si hay análisis que mostrar. */
function sinBloqueo(c: R18DelCurso): boolean {
  return c.listo && c.bloqueo === null;
}

/** El botón de la descarga existe solo con el curso listo, sin bloqueo y con la declaración al día. */
function descargable(c: R18DelCurso): boolean {
  return sinBloqueo(c) && c.declaracion !== null && !c.desactualizada;
}

type Estado =
  | { clave: string; tipo: "error"; detalle: string }
  | { clave: string; tipo: "listo"; curso: R18DelCurso };

/**
 * Spec 022, US-279 a US-281 y US-286. P12 «R-18 del curso», solo de la coordinación, en `#/r18?asignatura=NNNNNN` y con el periodo
 * de la cabecera. Lee la ruta 29 una vez y dice cuántas secciones tienen el R-17 listo, cuáles faltan y por qué, el bloqueo si lo
 * hay, el curso de una sección y lo declarado, y ofrece la descarga del R-18 oficial (ruta 22) solo cuando daría 200. El análisis
 * por PI lo monta `AnalisisDelCursoPorIndicador`. Sin el nombre ni el correo de ninguna persona (J-174) ni el plan de acción
 * (AD-352). App la monta con una `key` por periodo y curso, y el estado guarda su clave para no mostrar nunca lo del periodo anterior.
 */
export function AnalisisDelCurso({
  periodo,
  asignatura,
  sesion,
  alCambiarPendiente,
  descartaAlSalir,
  hayOtroPendiente,
  alIrAMiSiguientePaso,
}: {
  periodo: string | undefined;
  asignatura: string;
  /** Spec 025, FR-296. Responde si la cuenta tiene otro pendiente además de este curso, para el aviso tras declarar. */
  hayOtroPendiente?: (asignatura: string) => Promise<boolean>;
  /** Spec 025, FR-296. Vuelve a P13 desde el aviso tras declarar. */
  alIrAMiSiguientePaso?: () => void;
  /** AD-22. Los tres los da App, igual que a P4: el 401 con texto sin guardar deja P12 oculta bajo el ingreso y el guardado se reintenta. */
  sesion?: number;
  alCambiarPendiente?: (pendiente: boolean) => void;
  descartaAlSalir?: () => boolean;
}) {
  const clave = `${periodo ?? ""}|${asignatura}`;
  const [guardado, setEstado] = useState<Estado | null>(null);
  const estado = guardado !== null && guardado.clave === clave ? guardado : null;

  useEffect(() => {
    if (periodo === undefined) return;
    let vigente = true;
    obtenerR18(periodo, asignatura)
      .then((curso) => vigente && setEstado({ clave, tipo: "listo", curso }))
      .catch((e: unknown) => vigente && setEstado({ clave, tipo: "error", detalle: e instanceof ErrorApi ? e.detail : MSG_NO_RESPONDE }));
    return () => {
      vigente = false;
    };
  }, [periodo, asignatura, clave]);

  // Sin periodo la ruta 29 no puede salir, y la pantalla no deja el título solo.
  const sinPeriodo = periodo === undefined;
  const curso = estado?.tipo === "listo" ? estado.curso : null;

  // Spec 025, FR-297. El paso del R-18: el de la ruta 29 al llegar, y el que dice el análisis mientras se escribe. El paso 1 lleva
  // «Ahora» solo si una de las secciones que faltan es de la cuenta y el curso no tiene bloqueo.
  const [pasoDelAnalisis, setPasoDelAnalisis] = useState<{ clave: string; paso: 2 | 3 | 4 } | null>(null);
  const alCambiarPaso = useCallback((paso: 2 | 3 | 4) => setPasoDelAnalisis({ clave, paso }), [clave]);
  const [propia, setPropia] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ clave: string; otro: boolean | null } | null>(null);
  const paso: NumeroDePaso | null =
    curso === null ? null : sinBloqueo(curso) && pasoDelAnalisis?.clave === clave ? pasoDelAnalisis.paso : pasoDelCurso(curso).paso;
  const faltantes = curso === null ? "" : curso.secciones.filter((s) => !s.listo).map((s) => s.numero).join(",");
  const esperaASuSeccion = curso !== null && periodo !== undefined && paso === 1 && curso.puede_editar && curso.bloqueo === null;
  useEffect(() => {
    if (!esperaASuSeccion || periodo === undefined) return;
    let vigente = true;
    faltaUnaSeccionPropia(periodo, asignatura, faltantes.split(","))
      .then((suya) => vigente && suya && setPropia(clave))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [esperaASuSeccion, periodo, asignatura, faltantes, clave]);
  const conAhora = curso !== null && curso.puede_editar && (paso !== 1 || (esperaASuSeccion && propia === clave));
  const conAviso = aviso?.clave === clave && paso === 4;

  /** La declaración nueva reemplaza a la anterior y el análisis queda al día, sin pedir otra vez la ruta 29. */
  function alDeclarar(declaracion: DeclaracionR18) {
    // Spec 025, FR-305. La declaración nueva no se descargó: `descargado` pasa a falso, y sin la clave (AD-492) sigue sin ella.
    setEstado((e) =>
      e?.clave === clave && e.tipo === "listo"
        ? {
            ...e,
            curso: {
              ...e.curso,
              declaracion,
              desactualizada: false,
              ...(typeof e.curso.descargado === "boolean" ? { descargado: false } : {}),
            },
          }
        : e,
    );
    // Spec 025, FR-296. El aviso tras declarar, con la vuelta a P13 si queda otro pendiente.
    setAviso({ clave, otro: hayOtroPendiente ? null : false });
    hayOtroPendiente?.(asignatura).then(
      (otro) => setAviso((a) => (a?.clave === clave ? { ...a, otro } : a)),
      () => setAviso((a) => (a?.clave === clave ? { ...a, otro: false } : a)),
    );
  }

  // La región de la descarga existe desde el primer dibujo de P12. Tras declarar va dentro del aviso, junto al botón (FR-296).
  const descarga = !sinPeriodo && (
    <DescargaDelR18 key={clave} periodo={periodo} asignatura={asignatura} disponible={curso !== null && descargable(curso)} enAviso={conAviso} />
  );

  return (
    <>
      <Titulo>R-18 del curso</Titulo>
      {curso !== null && paso !== null && (
        <>
          <LineaDelPaso texto={lineaDelPaso("R18", asignatura, paso)} />
          <CaminoDePasos tipo="R18" marcas={marcasDelCamino(paso, conAhora, false, paso === 4 ? curso.descargado : undefined)} />
        </>
      )}
      {sinPeriodo && <Mensaje tipo="error">{MSG_NO_RESPONDE}</Mensaje>}
      {!sinPeriodo && estado === null && <Espera>Cargando el R-18 del curso</Espera>}
      {estado?.tipo === "error" && <Mensaje tipo="error">{estado.detalle}</Mensaje>}
      {curso !== null && periodo !== undefined && <EstadoDelCurso curso={curso} />}
      {/*
        Spec 025, FR-348 (enmienda del 2026-12-18, AD-478). La región de la descarga va después del estado del curso y antes del
        análisis por indicador, en este mismo lugar del árbol desde el primer dibujo, también durante la espera y con un error de la
        ruta 29, así que no se remonta al llegar la respuesta.
      */}
      {!conAviso && descarga}
      {curso !== null && periodo !== undefined && sinBloqueo(curso) && (
        <AnalisisDelCursoPorIndicador
          periodo={periodo}
          asignatura={asignatura}
          curso={curso}
          alDeclarar={alDeclarar}
          sesion={sesion}
          alCambiarPendiente={alCambiarPendiente}
          descartaAlSalir={descartaAlSalir}
          alCambiarPaso={alCambiarPaso}
          aviso={
            conAviso && (
              // FR-349 y AD-479. Sin otro pendiente el aviso no trae frase de vuelta, porque P2 no tiene el R-18.
              <Mensaje tipo="confirmacion">
                <p className="text-base">{avisoTrasDeclararR18(asignatura)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {descarga}
                  {aviso.otro === true && alIrAMiSiguientePaso && (
                    <button type="button" className={botonSecundarioLegible} onClick={alIrAMiSiguientePaso}>
                      {IR_A_MI_SIGUIENTE_PASO}
                    </button>
                  )}
                </div>
              </Mensaje>
            )
          }
        />
      )}
    </>
  );
}

/** El conteo, la línea de lo declarado, el aviso y la tabla de las secciones que faltan. */
function EstadoDelCurso({ curso }: { curso: R18DelCurso }) {
  const idConteo = useId();
  const listas = curso.total - curso.faltan;
  const faltantes = curso.secciones.filter((s) => !s.listo);
  const aviso = curso.bloqueo !== null ? AVISO_DE_BLOQUEO[curso.bloqueo] : curso.faltan > 0 ? avisoDePendientes(listas, curso.total) : null;
  return (
    <section aria-labelledby={idConteo} className="mb-6">
      <p id={idConteo} className="font-semibold text-tinta">
        {listas === 0 ? SIN_LISTAS : conteoR17(listas, curso.total)}
      </p>
      {sinBloqueo(curso) && (
        // Existe vacía desde el primer dibujo del análisis, para que el lector de pantalla oiga la hora de una declaración nueva.
        <p role="status" data-componente="linea-declarada" className="mt-1 min-h-5 text-sm font-medium text-tinta">
          {curso.declaracion === null ? "" : `Declarado el ${horaDeLima(curso.declaracion.declarada_en)}`}
        </p>
      )}
      {aviso !== null && <Mensaje tipo="aviso">{aviso}</Mensaje>}
      {faltantes.length > 0 && <SeccionesQueFaltan idConteo={idConteo} secciones={faltantes} />}
    </section>
  );
}

/** Las secciones sin R-17 listo y su motivo, con el mapa de P7. Las que están listas no se repiten. */
function SeccionesQueFaltan({ idConteo, secciones }: { idConteo: string; secciones: R18DelCurso["secciones"] }) {
  return (
    <div className="mt-3 overflow-hidden rounded-tarjeta border border-linea bg-superficie">
      <table aria-labelledby={idConteo} className="w-full border-collapse text-left text-sm">
        <thead className="bg-pendiente-fondo text-tinta">
          <tr className="border-b border-borde-campo">
            <th scope="col" className="px-3 py-2 font-semibold">
              Sección
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              Motivo
            </th>
          </tr>
        </thead>
        <tbody>
          {secciones.map((s) => (
            <tr key={s.numero} className="border-b border-linea align-top last:border-b-0">
              <th scope="row" className="whitespace-nowrap px-3 py-2 font-semibold">
                {s.numero}
              </th>
              <td className="px-3 py-2">{s.motivo === null ? "" : (MOTIVO[s.motivo] ?? s.motivo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
