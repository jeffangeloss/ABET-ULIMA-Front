// Spec 022, T351 (J-176). Lo que P4 y P12 comparten desde src/componentes/analisis/: el guardado automático con versión, el campo con
// su contador y la insignia de categoría. El comportamiento de P4 lo prueban sus propias pruebas, que no cambiaron. Solo datos inventados.
import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Campo } from "../../../src/componentes/analisis/Campo";
import { Insignia } from "../../../src/componentes/analisis/Insignia";
import { MAXIMO_MS, PAUSA_MS, useGuardadoConVersion } from "../../../src/componentes/analisis/useGuardadoConVersion";
import { ErrorApi } from "../../../src/servicios/api";
import type { Borrador } from "../../../src/servicios/tipos";

type Textos = Record<string, string>;
interface Cuerpo {
  version: number;
  textos: Textos;
}

const VIGENTE: Borrador = { version: 5, actualizado_en: null, indicadores: [] };

function montar(opciones: {
  enviar?: (cuerpo: Cuerpo, o: { keepalive: boolean }) => Promise<{ version: number; actualizado_en: string | null }>;
  excede?: (t: Textos) => boolean;
  descartaAlSalir?: () => boolean;
  alCambiarPendiente?: (p: boolean) => void;
  guardarAlMontar?: boolean;
  avisarTope?: boolean;
}) {
  const enviar = vi.fn(opciones.enviar ?? (async (c: Cuerpo) => ({ version: c.version + 1, actualizado_en: "2026-12-10T19:32:00Z" })));
  const vista = renderHook(() =>
    useGuardadoConVersion<Textos, Cuerpo, Borrador>({
      textosIniciales: () => ({ "5.1": "" }),
      versionInicial: 0,
      armar: (textos, version) => ({ version, textos }),
      claveDe: (c) => JSON.stringify(c.textos),
      enviar,
      excede: opciones.excede ?? (() => false),
      tope: 800,
      avisarTope: opciones.avisarTope,
      borradorDelConflicto: (e) => e.borrador,
      guardarAlMontar: opciones.guardarAlMontar,
      descartaAlSalir: opciones.descartaAlSalir,
      alCambiarPendiente: opciones.alCambiarPendiente,
    }),
  );
  const escribir = (valor: string) => act(() => vista.result.current.cambiar((t) => ({ ...t, "5.1": valor })));
  return { vista, enviar, escribir };
}

const avanzar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useGuardadoConVersion, el guardado de P4 y de P12", () => {
  it("guarda tras la pausa de 2,5 s y no antes, con la versión leída, y dice la hora", async () => {
    const { vista, enviar, escribir } = montar({});
    expect(PAUSA_MS).toBe(2500);
    escribir("Falta práctica guiada en clase.");
    await avanzar(PAUSA_MS - 1);
    expect(enviar).not.toHaveBeenCalled();
    await avanzar(1);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0][0]).toEqual({ version: 0, textos: { "5.1": "Falta práctica guiada en clase." } });
    expect(vista.result.current.guardado).toMatchObject({ tipo: "guardado" });
    escribir("Falta práctica guiada en clase y talleres.");
    await avanzar(PAUSA_MS);
    expect(enviar.mock.calls[1][0].version).toBe(1);
  });

  it("escribir sin pausa guarda a lo sumo a los 15 s", async () => {
    const { enviar, escribir } = montar({});
    expect(MAXIMO_MS).toBe(15_000);
    for (let t = 0; t < 14_000; t += 2000) {
      escribir(`texto ${t}`);
      await avanzar(2000);
    }
    expect(enviar).not.toHaveBeenCalled();
    escribir("texto final");
    await avanzar(1000);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("al salir del campo guarda sin esperar la pausa, y sin cambios no envía nada", async () => {
    const { vista, enviar, escribir } = montar({});
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).not.toHaveBeenCalled();
    escribir("Agregar dos talleres.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("un texto que pasa el tope no se envía y dice el tope", async () => {
    const { vista, enviar, escribir } = montar({ excede: (t) => t["5.1"].length > 800 });
    escribir("x".repeat(801));
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).not.toHaveBeenCalled();
    expect(vista.result.current.fallo).toEqual({ tipo: "rechazo", detalle: "Cada campo admite hasta 800 caracteres." });
  });

  it("con avisarTope apagado (P4) el texto que pasa el tope no se envía y el guardado no dice nada, porque el campo ya lo dice", async () => {
    const { vista, enviar, escribir } = montar({ excede: (t) => t["5.1"].length > 800, avisarTope: false });
    escribir("x".repeat(801));
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).not.toHaveBeenCalled();
    expect(vista.result.current.fallo).toBeNull();
    expect(vista.result.current.guardado.tipo).toBe("nada");
  });

  it("guardarPendiente envía lo sucio al cambiar de pestaña, espera al PUT en vuelo, y sin cambios no envía nada", async () => {
    const { vista, enviar, escribir } = montar({});
    act(() => vista.result.current.guardarPendiente());
    await avanzar(0);
    expect(enviar).not.toHaveBeenCalled();
    escribir("abc");
    act(() => vista.result.current.guardarPendiente());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(vista.result.current.guardado.tipo).toBe("guardado");
  });

  it("guardarPendiente con un PUT en vuelo no lo duplica y envía después solo lo que quedó sucio", async () => {
    let soltar: (() => void) | null = null;
    const { vista, enviar, escribir } = montar({
      enviar: (c) => new Promise((res) => { soltar = () => res({ version: c.version + 1, actualizado_en: null }); }),
    });
    escribir("a");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
    escribir("ab");
    act(() => vista.result.current.guardarPendiente());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
    await act(async () => soltar!());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("guardarPendiente no envía si la salida descarta el texto", async () => {
    let soltar: (() => void) | null = null;
    const { vista, enviar, escribir } = montar({
      descartaAlSalir: () => true,
      enviar: (c) => new Promise((res) => { soltar = () => res({ version: c.version + 1, actualizado_en: null }); }),
    });
    escribir("a");
    act(() => vista.result.current.salir());
    await avanzar(0);
    escribir("ab");
    act(() => vista.result.current.guardarPendiente());
    await act(async () => soltar!());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("un PUT en vuelo que responde después de dejar la pantalla con «Salir» u otro usuario no programa otro guardado", async () => {
    let soltar: (() => void) | null = null;
    let otroUsuario = false;
    const { vista, enviar, escribir } = montar({
      descartaAlSalir: () => otroUsuario,
      enviar: (c) => new Promise((res) => { soltar = () => res({ version: c.version + 1, actualizado_en: null }); }),
    });
    escribir("a");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
    escribir("ab");
    otroUsuario = true;
    vista.unmount();
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
    await act(async () => soltar!());
    await avanzar(PAUSA_MS);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("un PUT en vuelo que responde después de dejar la pantalla con la misma cuenta sí envía lo pendiente", async () => {
    let soltar: (() => void) | null = null;
    const { vista, enviar, escribir } = montar({
      descartaAlSalir: () => false,
      enviar: (c) => new Promise((res) => { soltar = () => res({ version: c.version + 1, actualizado_en: null }); }),
    });
    escribir("a");
    act(() => vista.result.current.salir());
    await avanzar(0);
    escribir("ab");
    vista.unmount();
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
    await act(async () => soltar!());
    await avanzar(PAUSA_MS);
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(enviar.mock.calls[1][0]).toEqual({ version: 1, textos: { "5.1": "ab" } });
  });

  it("mientras la pantalla sigue montada, el descarte no frena el guardado pendiente (la pantalla oculta bajo el ingreso)", async () => {
    let soltar: (() => void) | null = null;
    const { vista, enviar, escribir } = montar({
      descartaAlSalir: () => true,
      enviar: (c) => new Promise((res) => { soltar = () => res({ version: c.version + 1, actualizado_en: null }); }),
    });
    escribir("a");
    act(() => vista.result.current.salir());
    await avanzar(0);
    escribir("ab");
    await act(async () => soltar!());
    await avanzar(PAUSA_MS);
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("versionGuardada dice la versión que quedó guardada", async () => {
    const { vista, escribir } = montar({});
    expect(vista.result.current.versionGuardada()).toBe(0);
    escribir("a");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(vista.result.current.versionGuardada()).toBe(1);
  });

  it("un 422 conserva el texto y no repite el PUT mientras el texto no cambie", async () => {
    const { vista, enviar, escribir } = montar({ enviar: async () => Promise.reject(new ErrorApi(422, "Complete la causa.")) });
    escribir("Reforzar con el alumno.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    act(() => vista.result.current.salir());
    await avanzar(PAUSA_MS);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(vista.result.current.fallo).toEqual({ tipo: "rechazo", detalle: "Complete la causa." });
    expect(vista.result.current.textos["5.1"]).toBe("Reforzar con el alumno.");
    escribir("Reforzar con una guía.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("una falta de respuesta dice error y deja el texto en pantalla", async () => {
    const { vista, escribir } = montar({ enviar: async () => Promise.reject(new ErrorApi(0, "El servicio no respondió. Intente de nuevo.")) });
    escribir("Falta práctica.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(vista.result.current.fallo).toEqual({ tipo: "error" });
    expect(vista.result.current.textos["5.1"]).toBe("Falta práctica.");
  });

  it("un 409 con borrador detiene el guardado, y «conservar» sigue con la versión vigente", async () => {
    let vez = 0;
    const { vista, enviar, escribir } = montar({
      enviar: async (c) => {
        vez += 1;
        if (vez === 1) throw new ErrorApi(409, "Otra pestaña guardó un texto más reciente.", false, null, { borrador: VIGENTE });
        return { version: c.version + 1, actualizado_en: null };
      },
    });
    escribir("Mi texto.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(vista.result.current.guardado).toEqual({ tipo: "conflicto", detalle: "Otra pestaña guardó un texto más reciente.", borrador: VIGENTE });
    escribir("Mi texto corregido.");
    await avanzar(PAUSA_MS * 2);
    expect(enviar).toHaveBeenCalledTimes(1);
    act(() => vista.result.current.conservarPantalla(VIGENTE.version));
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(enviar.mock.calls[1][0]).toEqual({ version: 5, textos: { "5.1": "Mi texto corregido." } });
  });

  it("un 409 con borrador y «usar el texto guardado» toma los textos y la versión vigentes sin enviar nada", async () => {
    const { vista, enviar, escribir } = montar({
      enviar: async () => Promise.reject(new ErrorApi(409, "Otra pestaña guardó un texto más reciente.", false, null, { borrador: VIGENTE })),
    });
    escribir("Mi texto.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    act(() => vista.result.current.usarGuardado(VIGENTE.version, { "5.1": "Texto de la otra pestaña." }));
    expect(vista.result.current.textos["5.1"]).toBe("Texto de la otra pestaña.");
    expect(vista.result.current.guardado).toEqual({ tipo: "nada" });
    await avanzar(PAUSA_MS * 2);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("un 409 sin borrador es un rechazo y no detiene el guardado", async () => {
    const { vista, escribir } = montar({ enviar: async () => Promise.reject(new ErrorApi(409, "El curso tiene una sola sección.")) });
    escribir("Mi texto.");
    act(() => vista.result.current.salir());
    await avanzar(0);
    expect(vista.result.current.fallo).toEqual({ tipo: "rechazo", detalle: "El curso tiene una sola sección." });
    expect(vista.result.current.guardado.tipo).toBe("rechazo");
  });

  it("asegurarGuardado envía lo pendiente y devuelve la versión, o null si el guardado falla", async () => {
    const buena = montar({});
    buena.escribir("Mi texto.");
    let version: number | null = -1;
    await act(async () => {
      version = await buena.vista.result.current.asegurarGuardado();
    });
    expect(version).toBe(1);
    expect(buena.enviar).toHaveBeenCalledTimes(1);

    const mala = montar({ enviar: async () => Promise.reject(new ErrorApi(0, "x")) });
    mala.escribir("Mi texto.");
    await act(async () => {
      version = await mala.vista.result.current.asegurarGuardado();
    });
    expect(version).toBeNull();
  });

  it("al salir de la pantalla con texto sin guardar lo envía con keepalive, salvo que la salida lo descarte", async () => {
    const sale = montar({});
    sale.escribir("Mi texto.");
    sale.vista.unmount();
    await avanzar(0);
    expect(sale.enviar).toHaveBeenCalledTimes(1);
    expect(sale.enviar.mock.calls[0][1]).toEqual({ keepalive: true });

    const descarta = montar({ descartaAlSalir: () => true });
    descarta.escribir("Mi texto.");
    descarta.vista.unmount();
    await avanzar(0);
    expect(descarta.enviar).not.toHaveBeenCalled();
  });

  it("un PUT que responde después de dejar la pantalla no vuelve a avisar a App, que ya puede tener otra pantalla con texto pendiente", async () => {
    let soltar: (() => void) | null = null;
    const alCambiarPendiente = vi.fn();
    const { vista, escribir } = montar({
      alCambiarPendiente,
      enviar: (c) => new Promise((res) => { soltar = () => res({ version: c.version + 1, actualizado_en: null }); }),
    });
    escribir("a");
    await avanzar(PAUSA_MS);
    vista.unmount();
    alCambiarPendiente.mockClear();
    await act(async () => soltar!());
    await avanzar(PAUSA_MS);
    expect(alCambiarPendiente).not.toHaveBeenCalled();
  });

  it("avisa que hay texto pendiente al escribir y que ya no lo hay al guardar", async () => {
    const avisos: boolean[] = [];
    const { escribir } = montar({ alCambiarPendiente: (p) => avisos.push(p) });
    escribir("Mi texto.");
    await avanzar(PAUSA_MS);
    expect(avisos).toEqual([true, false]);
  });

  it("el texto traído se guarda al montar sin esperar a que la persona escriba", async () => {
    const { enviar } = montar({ guardarAlMontar: true });
    await avanzar(0);
    expect(enviar).toHaveBeenCalledTimes(1);
  });
});

describe("Campo", () => {
  it("cuenta puntos de código, marca el exceso con aria-invalid y en negrita, y sin él no", () => {
    const { rerender } = render(<Campo id="c" rotulo="Causa probable" tope={5} valor="abc" alCambiar={() => undefined} alSalir={() => undefined} />);
    expect(screen.getByText("3 de 5 caracteres")).not.toHaveClass("font-semibold");
    expect(screen.queryByText("Cada campo admite hasta 5 caracteres.")).toBeNull();
    expect(screen.getByLabelText("Causa probable")).toHaveAttribute("aria-invalid", "false");
    rerender(<Campo id="c" rotulo="Causa probable" tope={5} valor="abcdef" alCambiar={() => undefined} alSalir={() => undefined} />);
    expect(screen.getByText(/6 de 5 caracteres/)).toHaveClass("font-semibold");
    expect(screen.getByText("Cada campo admite hasta 5 caracteres.")).toBeInTheDocument();
    expect(screen.getByLabelText("Causa probable")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Causa probable")).not.toHaveAttribute("maxlength");
  });
});

describe("Insignia", () => {
  it("escribe el nombre y marca «sin clasificar» con otro fondo", () => {
    render(
      <>
        <Insignia>Metodología</Insignia>
        <Insignia sinClasificar>Sin clasificar</Insignia>
      </>,
    );
    expect(screen.getByText("Metodología")).toHaveClass("bg-superficie");
    expect(screen.getByText("Sin clasificar")).toHaveClass("bg-pendiente-fondo");
  });
});
