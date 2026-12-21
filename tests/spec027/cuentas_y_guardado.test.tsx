// T893 y T895 de la spec 027. Las cuentas puras de P14 (src/servicios/cuentas_trabajos.ts) y «Guardar el avance» (ruta 33): el cuerpo
// lleva solo enteros y nunca un código, un nombre ni una huella. Solo datos inventados.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { avisosDeCoherencia, calcularCuentas, cuerpoDeLaRevision, numerarGrupos, type Asignacion } from "../../src/servicios/cuentas_trabajos";
import { abrirP14, asignar, CODIGOS, codigo, datos410, errorJsonDe, evaluadosDe410, GUARDAR, observarGuardado, pdf, plantilla450002, plantillaGeneral, respuestaJson } from "./comun";

observarGuardado();

const archivoDe = (id: string, orden: number, codigos: string[], huella = id): Asignacion => ({ id, extension: "pdf", huella, orden, codigos });
const ev = evaluadosDe410();

describe("T893 · Las cuentas puras", () => {
  it("cuenta ligados, trabajos distintos y la cuenta de cada pieza", () => {
    const c = calcularCuentas(ev, plantilla450002().piezas, [
      archivoDe("a", 1, CODIGOS.slice(0, 5)),
      archivoDe("b", 1, CODIGOS.slice(5, 10)),
      archivoDe("c", 2, CODIGOS.slice(0, 5)),
    ]);
    expect([c.evaluados, c.ligados, c.trabajos]).toEqual([11, 10, 2]);
    expect(c.piezas).toEqual([{ orden: 1, cuenta: 10 }, { orden: 2, cuenta: 5 }]);
    expect(c.sinTrabajo).toEqual([codigo(11)]);
    expect(c.completa).toBe(false);
    expect(c.piezasQueFaltan).toEqual([{ orden: 1, rotulo: "Trabajo", faltan: 1 }]);
  });

  it("un código que no es evaluado, un archivo sin códigos y un conjunto repetido no suman", () => {
    const c = calcularCuentas(ev, plantillaGeneral().piezas, [
      archivoDe("a", 1, [codigo(12), codigo(13)]),
      archivoDe("b", 1, []),
      archivoDe("c", 1, [codigo(2), codigo(1)]),
      archivoDe("d", 1, [codigo(1), codigo(2)], "otra"),
    ]);
    expect([c.ligados, c.trabajos]).toEqual([2, 1]);
    expect(c.completa).toBe(false);
  });

  it("es completa solo si cada pieza obligatoria cubre a todos, y la opcional no cuenta", () => {
    const piezas = plantilla450002().piezas;
    expect(calcularCuentas(ev, piezas, [archivoDe("a", 1, CODIGOS)]).completa).toBe(true);
    expect(calcularCuentas(ev, piezas, [archivoDe("a", 2, CODIGOS)]).completa).toBe(false);
    expect(calcularCuentas(ev, piezas, [archivoDe("a", 1, CODIGOS.slice(0, 10))]).completa).toBe(false);
  });

  it("los grupos se numeran por su menor código sin importar el orden en que se marcan", () => {
    const grupos = numerarGrupos([archivoDe("b", 1, [codigo(6), codigo(5)]), archivoDe("a", 1, [codigo(2), codigo(1)]), archivoDe("c", 1, [codigo(9)])], ev);
    expect(grupos.get(`${codigo(1)},${codigo(2)}`)).toBe(1);
    expect(grupos.get(`${codigo(5)},${codigo(6)}`)).toBe(2);
    expect(grupos.size).toBe(2);
  });

  it("dos grupos con el mismo menor código y el mismo tamaño se numeran igual en cualquier orden de marcado", () => {
    const x = archivoDe("x", 1, [codigo(1), codigo(3)]);
    const y = archivoDe("y", 1, [codigo(2), codigo(1)]);
    for (const entrada of [[x, y], [y, x]]) {
      const grupos = numerarGrupos(entrada, ev);
      expect(grupos.get(`${codigo(1)},${codigo(2)}`)).toBe(1);
      expect(grupos.get(`${codigo(1)},${codigo(3)}`)).toBe(2);
    }
  });

  it("con una plantilla sin piezas obligatorias, completa exige que todos los evaluados tengan archivo", () => {
    const piezas = [{ ...plantillaGeneral().piezas[0], obligatoria: false }];
    const unSoloEvaluado = calcularCuentas(ev, piezas, [archivoDe("a", 1, [codigo(1)])]);
    expect(unSoloEvaluado.piezasQueFaltan).toEqual([]);
    expect(unSoloEvaluado.completa).toBe(false);
    expect(calcularCuentas(ev, piezas, [archivoDe("a", 1, CODIGOS)]).completa).toBe(true);
  });

  it("el cuerpo de la ruta 33 trae solo los cinco enteros pedidos", () => {
    const c = calcularCuentas(ev, plantillaGeneral().piezas, [archivoDe("a", 1, CODIGOS.slice(0, 4))]);
    const cuerpo = cuerpoDeLaRevision(4101, 1, c);
    expect(Object.keys(cuerpo).sort()).toEqual(["carga_id", "ligados", "piezas", "plantilla_id", "trabajos"]);
    expect(JSON.stringify(cuerpo)).toBe('{"carga_id":4101,"plantilla_id":1,"ligados":4,"trabajos":1,"piezas":[{"orden":1,"cuenta":4}]}');
  });

  it("los avisos de una asignación sana están vacíos", () => {
    expect(avisosDeCoherencia(ev, plantillaGeneral().piezas, [archivoDe("a", 1, CODIGOS)])).toEqual([]);
  });
});

describe("T895 · Guardar el avance", () => {
  const revision = (ligados: number) => ({
    revision_id: 7, carga_id: 4101, plantilla_id: 1, evaluados: 11, ligados, trabajos: 3, completa: ligados === 11, guardada_en: "2026-12-18T10:15:00-05:00", piezas: [{ orden: 1, cuenta: ligados }],
  });

  it("manda solo cuentas: ningún código, huella ni nombre sale en la petición", async () => {
    const a = await abrirP14(datos410(), { "POST /api/secciones/410/trabajos/revision": respuestaJson(201, revision(11)) });
    await asignar(a, [{ archivo: pdf("Alumno_Inventado_Uno.pdf", "neutro"), codigos: CODIGOS.slice(0, 5) }, { archivo: pdf("b.pdf"), codigos: CODIGOS.slice(5) }]);
    await a.usuario.click(screen.getByRole("button", { name: GUARDAR }));
    expect(await screen.findByText("Avance guardado. La coordinación ve 11 de 11 evaluados con su trabajo.")).toBeInTheDocument();
    const [post] = a.de("POST", "/api/secciones/410/trabajos/revision");
    expect(JSON.parse(String(post.init?.body))).toEqual({ carga_id: 4101, plantilla_id: 1, ligados: 11, trabajos: 2, piezas: [{ orden: 1, cuenta: 11 }] });
    expect(String(post.init?.body)).not.toMatch(/9900|Alumno|[0-9a-f]{16}|\.pdf/);
    expect(post.init?.body).not.toBeInstanceOf(Blob);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("un 409 dice el detalle como alerta y ofrece volver a abrir la pantalla, que pide la ruta 32 otra vez", async () => {
    let vez = 0;
    const a = await abrirP14(() => respuestaJson(200, datos410({ carga_id: 4101 + vez++ })), {
      "POST /api/secciones/410/trabajos/revision": errorJsonDe(409, "La carga ya no es la vigente."),
    });
    await asignar(a, [{ archivo: pdf("a.pdf"), codigos: CODIGOS.slice(0, 3) }]);
    await a.usuario.click(screen.getByRole("button", { name: GUARDAR }));
    expect(await screen.findByRole("alert")).toHaveTextContent("La carga ya no es la vigente.");
    await a.usuario.click(screen.getByRole("button", { name: "Volver a abrir la pantalla" }));
    await screen.findByText("3 marcados");
    expect(a.de("GET", "/api/secciones/410/trabajos")).toHaveLength(2);
  });

  it("«Guardar el avance» es el botón secundario y el principal es «Descargar los trabajos ordenados»", async () => {
    await abrirP14();
    expect(screen.getByRole("button", { name: GUARDAR })).toHaveClass("border-tinta");
    expect(screen.getByRole("button", { name: "Descargar los trabajos ordenados" })).toHaveClass("bg-institucional");
  });
});
