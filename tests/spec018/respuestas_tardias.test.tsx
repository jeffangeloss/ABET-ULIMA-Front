// Revisión externa de la spec 018 (2026-12-09). Dos respuestas tardías que no deben decidir la pantalla: la sesión previa
// que seguía cargando cuando llegó un enlace, y la activación de un enlace que ya dejó la pantalla. Solo datos inventados.
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { json, ponerCookieCompanera, quitarCookieCompanera } from "../ayudas";
import { avanceAmbiental, seccionPublicada, usuarioProfesor } from "../respuestas";
import { abrirEnlace, claves, CONTRASENA, CORREO, CORREO_COORDINACION, cuerpoDe, tardia } from "./comun";

afterEach(() => {
  quitarCookieCompanera();
  vi.restoreAllMocks();
});

const PERIODOS = json(200, { vigente: "2026-2", periodos: ["2026-2"] });

/** Pega un enlace en la pestaña abierta: solo cambia el fragmento y el navegador avisa con hashchange. */
function pegarEnlace(fragmento: string) {
  act(() => {
    window.history.pushState(null, "", fragmento);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

async function activar() {
  const u = userEvent.setup();
  await u.type(screen.getByLabelText("Contraseña nueva"), CONTRASENA);
  await u.type(screen.getByLabelText("Repita la contraseña"), CONTRASENA);
  await u.click(screen.getByRole("button", { name: "Activar cuenta" }));
}

describe("Revisión externa de la spec 018 · respuestas tardías", () => {
  it("Un enlace pegado mientras carga la sesión previa no reutiliza sus periodos después de activar otra cuenta", async () => {
    ponerCookieCompanera();
    const previa = tardia();
    let sesiones = 0;
    const { llamadas, montar } = await abrirEnlace("#/secciones", {
      // La ruta 2 de la sesión previa no vuelve antes del enlace; la segunda es la de la cuenta recién activada.
      "GET /api/sesion": () => (++sesiones === 1 ? previa.respuesta() : json(200, { correo: CORREO_COORDINACION, rol: "COORDINADOR" })),
      "GET /api/periodos": PERIODOS,
      "POST /api/activacion/consulta": json(200, { correo: CORREO_COORDINACION }),
      "POST /api/activacion": json(200, { correo: CORREO_COORDINACION, rol: "COORDINADOR" }),
      "GET /api/avance?periodo=2026-2": json(200, avanceAmbiental),
    });
    montar();
    pegarEnlace("#/activar/T2");
    await screen.findByText(CORREO_COORDINACION);
    await activar();
    expect(await screen.findByRole("heading", { level: 1, name: "Mi siguiente paso" })).toBeInTheDocument();
    // Los periodos de la cuenta nueva salen con su propia sesión, no con la petición que acompañó a la sesión previa.
    const orden = claves(llamadas);
    expect(orden.filter((c) => c === "GET /api/periodos")).toHaveLength(2);
    expect(orden.lastIndexOf("GET /api/periodos")).toBeGreaterThan(orden.indexOf("POST /api/activacion"));
  });

  it("La activación de un enlace que ya dejó la pantalla no reemplaza la pantalla del enlace nuevo", async () => {
    const espera = tardia();
    const { montar } = await abrirEnlace("#/activar/T1", {
      "POST /api/activacion/consulta": (init) => json(200, { correo: cuerpoDe(init).token === "T1" ? CORREO : CORREO_COORDINACION }),
      "POST /api/activacion": espera.respuesta,
      "GET /api/sesion": json(200, usuarioProfesor),
      "GET /api/periodos": PERIODOS,
      "GET /api/secciones?periodo=2026-2": json(200, [seccionPublicada]),
    });
    montar();
    await screen.findByText(CORREO);
    await activar();
    pegarEnlace("#/activar/T2");
    await screen.findByText(CORREO_COORDINACION);
    await act(async () => espera.soltar(json(200, { correo: CORREO, rol: "PROFESOR" })));
    // La respuesta del primer enlace llega con su pantalla ya desmontada: P11 sigue con el enlace nuevo.
    await act(async () => new Promise((listo) => setTimeout(listo, 20)));
    expect(screen.getByRole("heading", { level: 1, name: "Activar cuenta" })).toBeInTheDocument();
    expect(screen.getByText(CORREO_COORDINACION)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Mis secciones" })).toBeNull();
  });
});
