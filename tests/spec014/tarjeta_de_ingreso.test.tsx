// Spec 014 del Back, enmienda del 2026-12-10. Escenarios @delegado_a_vitest de tarjeta_de_ingreso.feature (US-288 y FR-014):
// P1 como el ingreso de IQBF. Solo datos inventados; la contraseña es un texto de prueba que no pertenece a ninguna cuenta.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { Ingreso } from "../../src/pantallas/Ingreso";
import { abrirMisSecciones, json, quitarCookieCompanera, simularApi } from "../ayudas";
import { seccion701, usuarioDocente701 } from "../respuestas";

const PARRAFO =
  "Si recibió un enlace para activar su cuenta, ábralo desde ese correo. " +
  "Si no tiene contraseña o la olvidó, escriba a la coordinación de su carrera, que pedirá un enlace nuevo.";
const CLAVE = "clave-prueba-1";

const tarjeta = () => document.querySelector<HTMLElement>('[data-componente="tarjeta-de-ingreso"]')!;
const franja = () => document.querySelector<HTMLElement>('[data-componente="franja-de-ingreso"]')!;
const antes = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("US-288 · P1 en una tarjeta centrada, como el ingreso de IQBF", () => {
  it("La tarjeta muestra el logo, la sigla, la frase y la franja", async () => {
    quitarCookieCompanera();
    simularApi({});
    render(<App />);
    const titulo = await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    const enTarjeta = within(tarjeta());
    const logo = enTarjeta.getByRole("img", { name: "Universidad de Lima" });
    expect(logo).toHaveAttribute("src", "/logo-ulima.svg");
    expect(logo).toHaveAttribute("width");
    expect(logo).toHaveAttribute("height");
    const sigla = enTarjeta.getByText("ABET");
    const frase = enTarjeta.getByText("Carga del R-17");
    // La sigla va al lado del logo, en la misma fila, y la frase debajo.
    expect(sigla.parentElement).toBe(logo.parentElement);
    expect(antes(sigla, frase)).toBe(true);
    // La franja separa la cabecera del formulario, decora con marca y el lector de pantalla no la lee.
    const correo = screen.getByLabelText("Correo institucional");
    expect(antes(frase, franja())).toBe(true);
    expect(antes(franja(), correo)).toBe(true);
    expect(franja()).toHaveAttribute("aria-hidden", "true");
    expect(franja()).toHaveClass("bg-marca", "h-1");
    expect(franja().textContent).toBe("");
    // El h1 se lee y recibe el foco, pero no se ve.
    expect(titulo).toHaveFocus();
    expect(titulo).toHaveClass("sr-only");
    // Lo que no debe pasar: el logo no es un enlace ni toma el foco.
    expect(logo.closest("a")).toBeNull();
    expect(logo).not.toHaveAttribute("tabindex");
  });

  // Cambio del 2026-12-17 (spec 025, T648/FR-301): la llegada del profesor es P13 «Mi siguiente paso» (FR-291); la prueba abre P2 desde el menú antes de mirarla.
  it("P1 no muestra el encabezado común ni el borde de la página", async () => {
    quitarCookieCompanera();
    simularApi({
      "POST /api/sesion": json(200, usuarioDocente701),
      "GET /api/sesion": json(200, usuarioDocente701),
      "GET /api/periodos": json(200, { vigente: "2026-1", periodos: ["2026-1"] }),
      "GET /api/secciones?periodo=2026-1": json(200, [seccion701]),
      "GET /api/cargas?periodo=2026-1": json(200, []),
      "GET /api/resultados?periodo=2026-1": json(200, { secciones: [] }),
    });
    const { container } = render(<App />);
    await screen.findByRole("heading", { level: 1, name: "Ingreso" });
    const raiz = container.firstElementChild!;
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByText("ABET ULIMA")).toBeNull();
    expect(raiz).not.toHaveClass("border-marca");
    expect(raiz.className).not.toMatch(/border-(t|l)-/);

    // Lo que no debe pasar: que el encabezado común no vuelva con la sesión.
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("Correo institucional"), usuarioDocente701.correo);
    await u.type(screen.getByLabelText("Contraseña"), CLAVE);
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    await abrirMisSecciones();
    const encabezado = within(screen.getByRole("banner"));
    expect(encabezado.getByRole("img", { name: "Universidad de Lima" })).toBeInTheDocument();
    expect(encabezado.getByText("ABET ULIMA")).toBeInTheDocument();
    expect(encabezado.getByRole("button", { name: "Salir" })).toBeInTheDocument();
    expect(raiz).toHaveClass("border-marca", "border-t-4", "md:border-l-8");
    expect(tarjeta()).toBeNull();
  });

  it("Los campos llevan su rótulo y el foco sigue el orden visual", async () => {
    render(<Ingreso alIngresar={vi.fn()} />);
    const correo = screen.getByLabelText("Correo institucional");
    const contrasena = screen.getByLabelText("Contraseña");
    // El rótulo es un <label> a la vista, encima de su campo.
    for (const [campo, texto] of [[correo, "Correo institucional"], [contrasena, "Contraseña"]] as const) {
      const rotulo = screen.getByText(texto, { selector: "label" });
      expect(rotulo).toHaveAttribute("for", campo.id);
      expect(rotulo).not.toHaveClass("sr-only");
      expect(antes(rotulo, campo)).toBe(true);
    }
    const u = userEvent.setup();
    expect(screen.getByRole("heading", { level: 1, name: "Ingreso" })).toHaveFocus();
    await u.tab();
    expect(correo).toHaveFocus();
    await u.tab();
    expect(contrasena).toHaveFocus();
    await u.tab();
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole("button", { name: "Ingresar" })).toHaveFocus();
    // Lo que no debe pasar: un texto de ejemplo en lugar del rótulo.
    expect(correo).not.toHaveAttribute("placeholder");
    expect(contrasena).not.toHaveAttribute("placeholder");
  });

  it("«Mostrar» deja ver la contraseña y «Ocultar» la vuelve a esconder", async () => {
    const { falso } = simularApi({});
    const alIngresar = vi.fn();
    render(<Ingreso alIngresar={alIngresar} />);
    const u = userEvent.setup();
    const contrasena = screen.getByLabelText("Contraseña");
    await u.type(contrasena, CLAVE);
    const mostrar = screen.getByRole("button", { name: "Mostrar contraseña" });
    expect(mostrar).toHaveTextContent("Mostrar");
    expect(mostrar).toHaveAttribute("aria-controls", "contrasena");
    expect(mostrar).toHaveAttribute("type", "button");

    await u.click(mostrar);
    expect(contrasena).toHaveAttribute("type", "text");
    expect(contrasena).toHaveValue(CLAVE);
    expect(mostrar).toHaveTextContent("Ocultar");
    expect(mostrar).toHaveAccessibleName("Ocultar contraseña");

    await u.click(mostrar);
    expect(contrasena).toHaveAttribute("type", "password");
    expect(mostrar).toHaveTextContent("Mostrar");
    expect(mostrar).toHaveAccessibleName("Mostrar contraseña");
    // Lo que no debe pasar: que el botón envíe el formulario.
    expect(falso).not.toHaveBeenCalled();
    expect(alIngresar).not.toHaveBeenCalled();
  });

  it("Un ingreso fallido esconde otra vez la contraseña y conserva el correo", async () => {
    simularApi({ "POST /api/sesion": json(401, { detail: "Correo o contraseña incorrectos." }) });
    const alIngresar = vi.fn();
    render(<Ingreso alIngresar={alIngresar} />);
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("Correo institucional"), usuarioDocente701.correo);
    await u.type(screen.getByLabelText("Contraseña"), CLAVE);
    await u.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "text");
    await u.click(screen.getByRole("button", { name: "Ingresar" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Correo o contraseña incorrectos.");
    expect(tarjeta()).toContainElement(alerta);
    expect(screen.getByLabelText("Correo institucional")).toHaveValue(usuarioDocente701.correo);
    // Lo que no debe pasar: la contraseña a la vista o conservada después del fallo.
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toHaveTextContent("Mostrar");
    expect(alIngresar).not.toHaveBeenCalled();
  });

  it("El aviso de la sesión vencida va dentro de la tarjeta", () => {
    const { unmount } = render(<Ingreso alIngresar={vi.fn()} aviso="La sesión venció. Ingrese otra vez." />);
    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent("La sesión venció. Ingrese otra vez.");
    expect(tarjeta()).toContainElement(aviso);
    expect(antes(franja(), aviso)).toBe(true);
    expect(antes(aviso, screen.getByLabelText("Correo institucional"))).toBe(true);
    // Lo que no debe pasar: un aviso vacío cuando la sesión no venció.
    unmount();
    render(<Ingreso alIngresar={vi.fn()} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("P1 no ofrece «¿Olvidó su contraseña?» ni ningún enlace", () => {
    render(<Ingreso alIngresar={vi.fn()} />);
    expect(screen.queryByText(/¿Olvidó su contraseña\?/i)).toBeNull();
    expect(screen.queryAllByRole("link")).toEqual([]);
    expect(document.querySelector("a")).toBeNull();
    const parrafo = screen.getByText(PARRAFO);
    expect(tarjeta()).toContainElement(parrafo);
    expect(antes(screen.getByRole("button", { name: "Ingresar" }).closest("form")!, parrafo)).toBe(true);
  });
});
