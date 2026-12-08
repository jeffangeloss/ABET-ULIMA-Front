import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { describe, expect, it } from "vitest";
import { Competencias } from "../../src/pantallas/Competencias";
import { json, simularApi, type Respuesta } from "../ayudas";
import { competenciasAmb2026_2, evolucionG4, PROFESOR_UNO } from "../respuestas_competencias";

// Revisión final de la spec 011, segunda vuelta. P10 se monta en StrictMode (src/main.tsx): los dos efectos devuelven su limpieza,
// así que en desarrollo la primera ejecución se invalida y solo cuenta la respuesta de la segunda. Y las props que cambian dentro
// del mismo montaje (`deCurso`, `periodo`) también crean token: el aviso solo se anuncia con un resultado visible.

const RUTA = "GET /api/resumen-carrera/competencias?periodo=2026-2";
const RUTA_G4 = "GET /api/resumen-carrera/competencias/evolucion?competencia=G4";
const MATRIZ = { name: "Matriz de competencias" };

interface Pedida {
  n: number;
  soltar: (r: Respuesta) => void;
}

/** Una ruta que deja cada petición pendiente hasta que la prueba la suelta. */
function diferida() {
  const pedidas: Pedida[] = [];
  const ruta = () => new Promise<Respuesta>((ok) => pedidas.push({ n: pedidas.length, soltar: ok }));
  return { pedidas, ruta };
}

const falla = (n: number) => json(500, { detail: `Falla simulada ${n}` });
const aviso = () => document.querySelector("[data-componente='cifras-actualizadas']")?.textContent ?? "";
const pausa = () => new Promise((r) => setTimeout(r, 40));

describe("P10 · StrictMode: solo cuenta la respuesta de la ejecución viva del efecto", () => {
  // Qué llamada trae el 200 y cuál llega primero. La viva es la segunda (n = 1): su resultado es lo único que se ve.
  it.each([
    ["la primera trae 200 y llega primero", 0, [0, 1]],
    ["la primera trae 200 y llega después", 0, [1, 0]],
    ["la segunda trae 200 y llega primero", 1, [1, 0]],
    ["la segunda trae 200 y llega después", 1, [0, 1]],
  ] as const)("ruta 24, %s", async (_nombre, conDosCientos, orden) => {
    const { pedidas, ruta } = diferida();
    simularApi({ [RUTA]: ruta });
    render(
      <StrictMode>
        <Competencias periodo="2026-2" />
      </StrictMode>,
    );
    await waitFor(() => expect(pedidas.length).toBe(2));
    await pausa();
    // Al montar en StrictMode: exactamente dos llamadas de la 24, una por cada ejecución del efecto.
    expect(pedidas.length).toBe(2);
    // Se resuelven una por una y se comprueba lo visible después de cada una: la primera llamada (la invalidada) nunca dibuja nada.
    const visible = (n: number) => {
      if (conDosCientos === 1) {
        expect(screen.getByRole("region", MATRIZ), `tras la llamada ${n}`).toBeInTheDocument();
        expect(screen.queryByText(/Falla simulada/), `tras la llamada ${n}`).toBeNull();
      } else {
        expect(screen.getByText("Falla simulada 1"), `tras la llamada ${n}`).toBeInTheDocument();
        expect(screen.queryByText("Falla simulada 0"), `tras la llamada ${n}`).toBeNull();
        expect(screen.queryByRole("region", MATRIZ), `tras la llamada ${n}`).toBeNull();
      }
    };
    for (const [i, n] of orden.entries()) {
      pedidas[n].soltar(n === conDosCientos ? json(200, competenciasAmb2026_2) : falla(n));
      await pausa();
      if (n === 0 && i === 0) {
        expect(screen.queryByRole("region", MATRIZ)).toBeNull();
        expect(screen.queryByText(/Falla simulada/)).toBeNull();
        expect(screen.getByText("Cargando las competencias por estadío…")).toBeInTheDocument();
      } else {
        visible(n);
      }
    }
    expect(pedidas.length, "ninguna llamada nueva tras las respuestas").toBe(2);
  });

  it.each([
    ["con 200", json(200, evolucionG4)],
    ["con 500", falla(0)],
  ] as const)("ruta 25 al elegir una competencia: exactamente una llamada y, %s, se ve su resultado", async (_nombre, respuesta) => {
    const { pedidas, ruta } = diferida();
    simularApi({ [RUTA]: json(200, competenciasAmb2026_2), [RUTA_G4]: ruta });
    const u = userEvent.setup();
    render(
      <StrictMode>
        <Competencias periodo="2026-2" />
      </StrictMode>,
    );
    await screen.findByRole("region", MATRIZ);
    await u.selectOptions(screen.getByRole("combobox", { name: "Competencia" }), "G4");
    await waitFor(() => expect(pedidas.length).toBe(1));
    await pausa();
    // StrictMode solo repite los efectos al montar: elegir una competencia pide la 25 exactamente una vez.
    expect(pedidas.length).toBe(1);
    expect(screen.getByText("Cargando la evolución de la competencia…")).toBeInTheDocument();
    pedidas[0].soltar(respuesta);
    await pausa();
    expect(pedidas.length).toBe(1);
    if (respuesta.status === 200) {
      expect(screen.getByRole("region", { name: "Valores por periodo de G4" })).toBeInTheDocument();
      expect(screen.queryByText(/Falla simulada/)).toBeNull();
    } else {
      expect(screen.getByText("Falla simulada 0")).toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "Valores por periodo de G4" })).toBeNull();
    }
  });
});

describe("P10 · props que cambian en el mismo montaje", () => {
  it("de deCurso a carrera pide la ruta 24, y de carrera a deCurso retira la matriz", async () => {
    const { falso } = simularApi({ [RUTA]: json(200, competenciasAmb2026_2) });
    const { rerender } = render(<Competencias periodo="2026-2" deCurso />);
    await pausa();
    expect(falso).not.toHaveBeenCalled();
    rerender(<Competencias periodo="2026-2" deCurso={false} />);
    expect(await screen.findByRole("region", MATRIZ)).toBeInTheDocument();
    expect(falso).toHaveBeenCalledTimes(1);
    rerender(<Competencias periodo="2026-2" deCurso />);
    expect(screen.queryByRole("region", MATRIZ)).toBeNull();
    expect(screen.getByText("Las competencias son de la coordinación de la carrera.")).toBeInTheDocument();
  });

  it("de carrera a deCurso retira también el error de la ruta 24", async () => {
    simularApi({ [RUTA]: json(500, { detail: "Falla simulada 0" }) });
    const { rerender } = render(<Competencias periodo="2026-2" />);
    expect(await screen.findByText("Falla simulada 0")).toBeInTheDocument();
    rerender(<Competencias periodo="2026-2" deCurso />);
    expect(screen.queryByText("Falla simulada 0")).toBeNull();
  });

  it("cargar un periodo, retirarlo y cambiar «Profesor» no anuncia cifras: no hay ninguna petición ni resultado visible", async () => {
    const filtrada = `${RUTA}&profesor=Profesor+Inventado+Uno`;
    const { falso } = simularApi({ [RUTA]: json(200, { ...competenciasAmb2026_2, profesores: [PROFESOR_UNO] }), [filtrada]: json(200, competenciasAmb2026_2) });
    const u = userEvent.setup();
    const { rerender } = render(<Competencias periodo="2026-2" />);
    await screen.findByRole("region", MATRIZ);
    rerender(<Competencias periodo={undefined} />);
    await u.selectOptions(screen.getByRole("combobox", { name: "Profesor" }), PROFESOR_UNO);
    await pausa();
    expect(aviso()).toBe("");
    expect(falso).toHaveBeenCalledTimes(1);
  });
});
