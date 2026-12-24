// Ajustes del Gerente al PR 209 (2026-12-24), sobre P7 de la spec 028 (FR-371): la cuenta con carrera y curso, el periodo que no es el
// vigente y la carga de la ruta 36. Las rutas 36, 37 y 38 simuladas copian la forma de las secciones 26.4 a 26.6 del contrato. Solo datos
// inventados.
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Usuario } from "../../src/servicios/tipos";
import { errorJson, tardia } from "../spec022/comun";
import { abrirP7, avanceConR17, coordinacionCurso, direccionAmb, fecha36, R17_LISTO, R17_SIN_CARGA, recordatorios36, respuestaJson, seccion36, tarjetaDelCurso, ultimo } from "./comun";

const GET36 = "GET /api/recordatorios";
const GET38 = "GET /api/fecha-limite";
const DOS_CURSOS = () => avanceConR17({ "999001/901": ["PUBLICADA", R17_LISTO], "999001/902": ["SIN_CARGA", R17_SIN_CARGA], "999002/901": ["PUBLICADA", R17_LISTO] });
const DEL_CURSO = () => recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902", { ultimo: ultimo(1, 0) })], fecha36("EN_PLAZO", 6));
/** Una cuenta con filas de carrera y de curso: la ruta 2 le da el tipo CARRERA (BR-ACCESO-13) y coordina 999001 en el periodo vigente. */
const carreraYCurso: Usuario = { ...direccionAmb, coordina_en_periodo_vigente: ["999001"] };
/** La cabecera abre en 2026-1 porque el vigente, 2026-2, no está entre sus periodos. */
const PERIODOS_VIEJOS = { "GET /api/periodos": respuestaJson(200, { vigente: "2026-2", periodos: ["2026-1"] }) };
const avanceViejo = () => ({ ...DOS_CURSOS(), periodo: "2026-1" });
const botones = (raiz: HTMLElement) => within(raiz).queryAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);

describe("FR-371 · La cuenta con carrera y curso", () => {
  it("Una cuenta con filas de carrera y de curso envía recordatorios en el curso que coordina", async () => {
    const api = abrirP7({
      usuario: carreraYCurso,
      avance: DOS_CURSOS(),
      rutas: { [GET36]: respuestaJson(200, DEL_CURSO()), [GET38]: respuestaJson(200, { fecha_limite: null }) },
    });
    const curso = await tarjetaDelCurso("999001");
    expect(await within(curso).findByRole("button", { name: "Enviar recordatorio a 1 sección" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Fijar fecha límite" })).toBeInTheDocument();
    // El otro curso de la cuenta conserva la tabla de hoy y no pide la ruta 36.
    const otro = await tarjetaDelCurso("999002");
    await waitFor(() => expect(otro.textContent).toContain("901 · Publicada"));
    expect(botones(otro)).not.toContain("Enviar recordatorio");
    expect(api.de("GET", "/api/recordatorios").map((p) => p.url)).toEqual(["/api/recordatorios?periodo=2026-2&asignatura=999001"]);
  });
});

describe("FR-371 · El periodo que no es el vigente", () => {
  it("En otro periodo P7 dice la lectura sin ofrecer el envío", async () => {
    abrirP7({
      usuario: coordinacionCurso(),
      avance: avanceViejo(),
      rutas: { ...PERIODOS_VIEJOS, [GET36]: respuestaJson(200, recordatorios36([seccion36("999001/901", { pendiente: false }), seccion36("999001/902", { ultimo: ultimo(1, 0) })], fecha36("EN_PLAZO", 6))) },
    });
    const curso = await tarjetaDelCurso("999001");
    await waitFor(() => expect(curso.querySelector("[data-lectura]")?.textContent).toContain("Recordatorio enviado el 23/12/2026."));
    expect(within(curso).getByText("30/12/2026")).toBeInTheDocument();
    expect(botones(curso).filter((b) => /Enviar recordatorio/.test(String(b)))).toEqual([]);
  });

  it("En otro periodo la tarjeta de la fecha de la carrera no ofrece fijarla, cambiarla ni quitarla", async () => {
    abrirP7({
      usuario: direccionAmb,
      avance: avanceViejo(),
      rutas: { ...PERIODOS_VIEJOS, [GET38]: respuestaJson(200, { fecha_limite: { fecha: "2026-12-30", estado: "EN_PLAZO", dias: 6 } }) },
    });
    expect(await screen.findByText("30/12/2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Fijar fecha límite|Cambiar fecha límite|Quitar fecha/ })).toBeNull();
  });
});

describe("US-388 · La carga de la ruta 36", () => {
  it("Mientras responde la ruta 36 P7 muestra el esqueleto de 4 filas y no la tabla de hoy", async () => {
    const espera = tardia<Response>();
    abrirP7({ usuario: coordinacionCurso(), avance: DOS_CURSOS(), rutas: { [GET36]: () => espera.promesa } });
    const curso = await tarjetaDelCurso("999001");
    const esqueleto = await waitFor(() => {
      const e = curso.querySelector<HTMLElement>("[data-forma='p7-filas']");
      expect(e).not.toBeNull();
      return e!;
    });
    expect(esqueleto.querySelectorAll("[data-reserva='seccion']")).toHaveLength(4);
    expect(curso.textContent).not.toContain("901 · Publicada");
    espera.soltar(respuestaJson(200, DEL_CURSO()));
    await within(curso).findByRole("button", { name: "Enviar recordatorio a 1 sección" });
    expect(curso.querySelector("[data-forma='p7-filas']")).toBeNull();
  });

  it("Con un 404 de la ruta 36 vuelve la tabla de hoy", async () => {
    abrirP7({ usuario: coordinacionCurso(), avance: DOS_CURSOS(), rutas: { [GET36]: errorJson(404, "No existe.") } });
    const curso = await tarjetaDelCurso("999001");
    await waitFor(() => expect(curso.textContent).toContain("901 · Publicada"));
    expect(curso.querySelector("[data-forma='p7-filas']")).toBeNull();
  });
});
