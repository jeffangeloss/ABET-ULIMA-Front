import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Ingreso } from "../../src/pantallas/Ingreso";
import { json, simularApi } from "../ayudas";
import { usuarioProfesor } from "../respuestas";

const PEDIDO = "POST /api/sesion/codigo";
const AVISO = "Si el correo está autorizado, recibirá un código en unos minutos.";
const CORREO = "docente410@example.invalid";
const CODIGO = "012304";

async function elegirCodigo(correo: string) {
  const alIngresar = vi.fn();
  const u = userEvent.setup();
  render(<Ingreso alIngresar={alIngresar} />);
  await u.click(screen.getByRole("button", { name: "Usar código por correo" }));
  const campo = screen.getByLabelText("Correo institucional");
  if (correo) await u.type(campo, correo);
  return { u, alIngresar, campo };
}

async function pedirCodigo(u: ReturnType<typeof userEvent.setup>) {
  await u.click(screen.getByRole("button", { name: "Pedir código" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(AVISO));
  return screen.getByLabelText("Código de acceso");
}

describe("P1 con código por correo (T085, US-20)", () => {
  it.each([
    ["autorizado", CORREO],
    ["desconocido", "desconocido@example.invalid"],
    ["inactivo", "docente411@example.invalid"],
    ["mal formado", "sin-arroba.example.invalid"],
    ["con límite de pedidos", CORREO],
  ])("muestra el mismo aviso 202 para un correo %s sin abrir sesión", async (_situacion, correo) => {
    const { llamadas } = simularApi({ [PEDIDO]: json(202, { detail: AVISO }) });
    const { u, alIngresar } = await elegirCodigo(correo);
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    await u.click(screen.getByRole("button", { name: "Pedir código" }));
    await waitFor(() => expect(region).toHaveTextContent(AVISO));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Código de acceso")).toBeVisible();
    expect(llamadas.map((llamada) => llamada.clave)).toEqual([PEDIDO]);
    expect(llamadas[0].init).toMatchObject({
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo }),
    });
    expect(alIngresar).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("omite el pedido vacío y evita una segunda petición mientras espera", async () => {
    let soltar!: () => void;
    const espera = new Promise<void>((resolver) => { soltar = resolver; });
    const { llamadas } = simularApi({
      [PEDIDO]: async () => {
        await espera;
        return json(202, { detail: AVISO });
      },
    });
    const { u, campo } = await elegirCodigo("");
    const pedir = screen.getByRole("button", { name: "Pedir código" });
    await u.click(pedir);
    expect(llamadas).toHaveLength(0);
    await u.type(campo, CORREO);
    await u.dblClick(pedir);
    expect(pedir).toBeDisabled();
    expect(pedir).toHaveTextContent("Pidiendo código");
    expect(llamadas).toHaveLength(1);
    soltar();
    await waitFor(() => expect(pedir).toBeEnabled());
    expect(pedir).toHaveFocus();
  });

  it.each([404, 200])("ofrece reintentar si el pedido devuelve %s en lugar de 202", async (estado) => {
    let pedidos = 0;
    const { llamadas } = simularApi({
      [PEDIDO]: () => {
        pedidos++;
        return pedidos === 1 ? json(estado, { detail: "Respuesta ajena al contrato" }) : json(202, { detail: AVISO });
      },
    });
    const { u, campo, alIngresar } = await elegirCodigo(CORREO);
    const pedir = screen.getByRole("button", { name: "Pedir código" });
    await u.click(pedir);
    expect(await screen.findByRole("alert")).toHaveTextContent("El servicio no respondió. Intente de nuevo.");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(campo).toHaveValue(CORREO);
    expect(alIngresar).not.toHaveBeenCalled();
    await u.click(pedir);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(AVISO));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(llamadas.map((llamada) => llamada.clave)).toEqual([PEDIDO, PEDIDO]);
  });

  it("canjea el código pegado como texto y consulta el usuario de la sesión", async () => {
    const usuario = { ...usuarioProfesor, dicta_en_periodo_vigente: true };
    const { llamadas } = simularApi({
      [PEDIDO]: json(202, { detail: AVISO }),
      "POST /api/sesion": json(200, usuarioProfesor),
      "GET /api/sesion": json(200, usuario),
    });
    const { u, alIngresar } = await elegirCodigo(CORREO);
    const codigo = await pedirCodigo(u);
    expect(codigo).toHaveAttribute("autocomplete", "one-time-code");
    expect(codigo).toHaveAttribute("inputmode", "numeric");
    expect(screen.queryByLabelText("Contraseña")).not.toBeInTheDocument();
    await u.click(codigo);
    await u.paste(CODIGO);
    await u.keyboard("{Enter}");
    await waitFor(() => expect(alIngresar).toHaveBeenCalledExactlyOnceWith(usuario));
    expect(llamadas.map((llamada) => llamada.clave)).toEqual([PEDIDO, "POST /api/sesion", "GET /api/sesion"]);
    expect(JSON.parse(String(llamadas[1].init?.body))).toEqual({ correo: CORREO, codigo: CODIGO });
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it.each([
    "El código venció. Pida uno nuevo.",
    "El código ya se usó. Pida uno nuevo.",
    "El código ya no es válido. Pida uno nuevo.",
    "Correo o contraseña incorrectos.",
  ])("muestra el 401 «%s» y permite pedir otro código", async (detail) => {
    const { llamadas } = simularApi({
      [PEDIDO]: json(202, { detail: AVISO }),
      "POST /api/sesion": json(401, { detail }),
    });
    const { u, campo, alIngresar } = await elegirCodigo(CORREO);
    const codigo = await pedirCodigo(u);
    await u.type(codigo, CODIGO);
    await u.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(campo).toHaveValue(CORREO);
    expect(codigo).toHaveValue("");
    expect(alIngresar).not.toHaveBeenCalled();
    await u.click(screen.getByRole("button", { name: "Pedir otro código" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(AVISO));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(llamadas.map((llamada) => llamada.clave)).toEqual([PEDIDO, "POST /api/sesion", PEDIDO]);
  });

  it("conserva el correo pero descarta el código al editarlo o volver a la contraseña", async () => {
    const { llamadas } = simularApi({ [PEDIDO]: json(202, { detail: AVISO }) });
    const { u, campo, alIngresar } = await elegirCodigo(CORREO);
    const codigo = await pedirCodigo(u);
    const ingresar = screen.getByRole("button", { name: "Ingresar" });
    for (const incompleto of ["12", "012a04", "0123045"]) {
      await u.clear(codigo);
      await u.type(codigo, incompleto);
      await u.click(ingresar);
    }
    await u.clear(campo);
    await u.type(campo, "docente411@example.invalid");
    expect(screen.queryByLabelText("Código de acceso")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await pedirCodigo(u);
    await u.click(screen.getByRole("button", { name: "Usar contraseña" }));
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
    expect(screen.getByLabelText("Correo institucional")).toHaveValue("docente411@example.invalid");
    expect(screen.queryByLabelText("Código de acceso")).not.toBeInTheDocument();
    expect(alIngresar).not.toHaveBeenCalled();
    expect(llamadas.map((llamada) => llamada.clave)).toEqual([PEDIDO, PEDIDO]);
  });
});
