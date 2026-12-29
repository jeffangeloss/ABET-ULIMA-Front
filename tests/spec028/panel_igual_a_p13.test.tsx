// SC-180 de la spec 028 (FR-368 y FR-369): con el mismo mundo inventado, los documentos de «Mi siguiente paso» son los primeros del
// panel, en el mismo orden y con la misma fecha y el mismo recordatorio. Recorre los mundos de los casos de tests/spec025 (llegada por
// cuenta, coordinación del curso, Director con tres papeles, la carrera y el orden de los pasos) y uno con cuatro pendientes. Solo datos
// inventados. La ruta 34 simulada copia la forma del contrato (sección 26.2).
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  abrir,
  abrirPanel,
  ajena,
  analisisDe,
  AVISOS_VACIOS,
  avanceConR17,
  avisosCon,
  coordinacionCurso,
  cursoCon,
  directorDeTresPapeles,
  direccionAmb,
  documentosDeP13,
  documentosDelPanel,
  declarada,
  esperarP13,
  fechaDe,
  listaLa,
  pendiente,
  profesor902,
  publicada,
  R17_LISTO,
  R17_SIN_CARGA,
  R17_SIN_DECLARAR,
  recordatorioDe,
  rutaDeAvisos,
  sinExport,
  type Mundo,
} from "./comun";

const SIN_LECTURA = { "POST /api/avisos/lectura": () => new Response(null, { status: 204 }) };

/** La ruta 34 con una fecha por curso del mundo y un recordatorio sin leer de cada sección de la lista. */
const conAvisos = (secciones: string[]) =>
  avisosCon({
    fechas: [fechaDe("999001", "CERCA", 2), fechaDe("999002", "EN_PLAZO", 9, "2027-01-06")],
    recordatorios: secciones.map((s, i) => recordatorioDe(s, 20 + i)),
  });

/** Las frases de fecha y de recordatorio que dibuja una región, sin el resto del texto. */
const FRASES = /fecha límite del registro|le recordó este paso|ve si abrió/;
function avisosDe(raiz: Element, clave: string, atributo: "data-documento" | "data-aviso") {
  const documento = raiz.querySelector(`[${atributo}='${clave}']`)!;
  return Array.from(documento.querySelectorAll("p")).map((p) => p.textContent ?? "").filter((t) => FRASES.test(t));
}

interface Caso {
  nombre: string;
  mundo: Mundo;
  recordadas: string[];
}

const CASOS: Caso[] = [
  {
    nombre: "profesor con el paso 1 y el paso 3",
    mundo: { usuario: profesor902, secciones: [sinExport("999001/902"), publicada("999001/903")], analisis: { 503: analisisDe("999001/903", ["1.1", "2.1"]) } },
    recordadas: ["999001/902", "999001/903"],
  },
  {
    nombre: "profesor con cuatro pasos de R-17 distintos",
    mundo: {
      usuario: profesor902,
      secciones: [sinExport("999001/901"), publicada("999001/902"), publicada("999001/903"), declarada("999002/901")],
      analisis: { 502: analisisDe("999001/902", []), 503: analisisDe("999001/903", ["1.1", "2.1"]) },
    },
    recordadas: ["999001/901", "999001/902", "999001/903"],
  },
  {
    nombre: "coordinación del curso que dicta",
    mundo: {
      usuario: coordinacionCurso(),
      secciones: [sinExport("999001/902")],
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "SIN_CARGA_PUBLICADA"), listaLa("903")]) },
    },
    recordadas: ["999001/902"],
  },
  {
    nombre: "Director con sus tres papeles",
    mundo: {
      usuario: directorDeTresPapeles,
      secciones: [ajena(declarada("999001/901")), publicada("999001/902"), ajena(declarada("999001/903"))],
      analisis: { 502: analisisDe("999001/902", ["1.1", "2.1"]) },
      cursos: { "999001": cursoCon([listaLa("901"), pendiente("902", "DECLARACION_PENDIENTE"), listaLa("903")]) },
      avance: avanceConR17({
        "999001/901": ["PUBLICADA", R17_LISTO],
        "999001/902": ["PUBLICADA", R17_SIN_DECLARAR],
        "999001/903": ["PUBLICADA", R17_LISTO],
        "999002/901": ["SIN_CARGA", R17_SIN_CARGA],
      }),
    },
    recordadas: ["999001/902"],
  },
  {
    nombre: "la carrera, que solo ve R-17 ajenos",
    mundo: { usuario: direccionAmb, avance: avanceConR17({ "999002/901": ["SIN_CARGA", R17_SIN_CARGA] }) },
    recordadas: [],
  },
];

describe("SC-180 · El panel dice lo mismo que «Mi siguiente paso»", () => {
  it.each(CASOS)("SC-180 · $nombre", async ({ mundo, recordadas }) => {
    abrir({ ...mundo, rutas: { ...rutaDeAvisos(conAvisos(recordadas)), ...SIN_LECTURA } });
    await esperarP13();
    await waitFor(() => expect(screen.getByRole("banner")).toBeInTheDocument());
    // Espera a que la ruta 34 llegue a la pantalla antes de comparar fechas.
    if (recordadas.length > 0) await screen.findAllByText(/le recordó este paso/);
    const deP13 = documentosDeP13().filter((d): d is string => d !== undefined && d.startsWith("r17-"));
    const region = await abrirPanel();
    const delPanel = documentosDelPanel(region).filter((d): d is string => d !== undefined && d.startsWith("r17-"));
    expect(delPanel.slice(0, deP13.length)).toEqual(deP13);
    const main = screen.getByRole("main");
    for (const clave of deP13) {
      const enP13 = avisosDe(main, clave, "data-documento");
      const enPanel = avisosDe(region, clave, "data-aviso");
      expect(enPanel).toEqual(enP13);
    }
  });

  it("SC-180 · Con cuatro pendientes el cuarto sale solo en el panel", async () => {
    const cuatro = ["999001/901", "999001/902", "999001/903", "999002/901"];
    abrir({ usuario: profesor902, secciones: cuatro.map((s) => sinExport(s)), rutas: { ...rutaDeAvisos(conAvisos(cuatro)), ...SIN_LECTURA } });
    await esperarP13();
    await screen.findAllByText(/le recordó este paso/);
    const deP13 = documentosDeP13();
    expect(deP13).toEqual(["r17-41", "r17-42", "r17-43"]);
    const region = await abrirPanel();
    const delPanel = documentosDelPanel(region);
    expect(delPanel).toEqual(["r17-41", "r17-42", "r17-43", "r17-44"]);
    for (const clave of deP13) expect(avisosDe(region, clave!, "data-aviso")).toEqual(avisosDe(screen.getByRole("main"), clave!, "data-documento"));
    expect(avisosDe(region, "r17-44", "data-aviso")[0]).toBe("La fecha límite del registro es el 06/01/2027.");
  });

  it("SC-180 · Sin la ruta 34 los dos dicen los mismos pasos", async () => {
    abrir({ usuario: profesor902, secciones: [sinExport("999001/902"), publicada("999001/903")], rutas: { ...rutaDeAvisos(AVISOS_VACIOS), ...SIN_LECTURA } });
    await esperarP13();
    const deP13 = documentosDeP13();
    const region = await abrirPanel();
    expect(documentosDelPanel(region)).toEqual(deP13);
  });
});
