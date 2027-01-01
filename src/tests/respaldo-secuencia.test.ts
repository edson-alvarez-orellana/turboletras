// @QA Bolt 010: secuencia leer -> armar -> validar -> entregar -> marcar (useGuardarRespaldo.ts).
// Se prueba la funcion pura `guardarRespaldo` que exporta ese archivo (la usa el hook); ver nota de firmas.
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Perfil, RepositorioProgreso } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { crearRepositorio } from "../datos/repositorio";

vi.mock("../respaldo/entregar", () => ({ entregarArchivo: vi.fn() }));

import { guardarRespaldo } from "../features/respaldo/useGuardarRespaldo";
import { entregarArchivo } from "../respaldo/entregar";
import { esquemaRespaldo } from "../respaldo/formato";
import { verificarHuella } from "../respaldo/huella";

type Repo = RepositorioProgreso & { cerrar(): void };
const entregar = vi.mocked(entregarArchivo);

let n = 0;
const nombreUnico = () => `seq-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const cierres: (() => void)[] = [];
beforeEach(() => {
  entregar.mockClear();
  entregar.mockImplementation(async () => "descargado");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const c of cierres.splice(0)) c();
});

function repo(nombreBase: string): Repo {
  const r = crearRepositorio({ nombreBase });
  cierres.push(() => r.cerrar());
  return r;
}
async function crear(r: Repo, apodo: string): Promise<Perfil> {
  const res = await r.crearPerfil({ apodo, avatar: "zorro" });
  if (!res.ok) throw new Error(`no se pudo crear ${apodo}`);
  return res.valor;
}
async function respaldos(r: Repo) {
  const l = await r.listarPerfiles();
  if (!l.ok) throw new Error("no se pudo listar");
  return Object.fromEntries(l.valor.map((p) => [p.apodo, p.ultimo_respaldo]));
}

const AHORA = new Date("2026-12-07T15:30:00.000Z");
const NOMBRE = "lectura-respaldo-todos-2026-12-07.json";
const opciones = (r: Repo, perfilIds: string[]) => ({
  repositorio: r,
  perfilIds,
  nombre: NOMBRE,
  ahora: AHORA,
  versionApp: "0.1.0",
});

describe("guardarRespaldo: la secuencia", () => {
  it("entrega un archivo valido y recien despues marca ultimo_respaldo SOLO de los incluidos", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    const beto = await crear(r, "Beto");
    await crear(r, "Carla");
    let marcasAlEntregar: Record<string, string | null> = {};
    entregar.mockImplementation(async () => {
      marcasAlEntregar = await respaldos(r);
      return "descargado";
    });

    const res = await guardarRespaldo(opciones(r, [ana.id, beto.id]));
    expect(res.estado).toBe("guardado");

    // Al entregar todavia no se habia marcado nada (se marca solo despues).
    expect(marcasAlEntregar).toEqual({ Ana: null, Beto: null, Carla: null });
    expect(await respaldos(r)).toEqual({
      Ana: AHORA.toISOString(),
      Beto: AHORA.toISOString(),
      Carla: null,
    });

    // El archivo entregado: nombre, JSON valido segun el esquema, solo los perfiles pedidos y huella ok.
    expect(entregar).toHaveBeenCalledTimes(1);
    const [nombre, texto] = entregar.mock.calls[0] ?? [];
    expect(nombre).toBe(NOMBRE);
    const archivo = JSON.parse(texto as string);
    expect(esquemaRespaldo.safeParse(archivo).success).toBe(true);
    expect(archivo.perfiles.map((p: { perfil: { apodo: string } }) => p.perfil.apodo)).toEqual([
      "Ana",
      "Beto",
    ]);
    expect(archivo.exportado_en).toBe(AHORA.toISOString());
    expect(archivo.app).toBe("0.1.0");
    expect(await verificarHuella(archivo)).toBe(true);
    expect(texto as string).not.toContain("apodo_normalizado");
  });

  it("la fecha de la marca es la misma del archivo (un solo instante)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    entregar.mockResolvedValue("compartido");
    await guardarRespaldo(opciones(r, [ana.id]));
    const archivo = JSON.parse((entregar.mock.calls[0] ?? [])[1] as string);
    expect((await respaldos(r)).Ana).toBe(archivo.exportado_en);
  });

  it("entrega cancelada: no marca, no es error y el estado lo dice", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    entregar.mockResolvedValue("cancelado");
    const res = await guardarRespaldo(opciones(r, [ana.id]));
    expect(res.estado).toBe("cancelado");
    expect(await respaldos(r)).toEqual({ Ana: null });
  });

  it("entrega con error: no marca y el estado es error (permite «Reintentar»)", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    entregar.mockImplementation(async () => {
      throw new DOMException("sin permiso", "NotAllowedError");
    });
    const res = await guardarRespaldo(opciones(r, [ana.id]));
    expect(res.estado).toBe("error");
    expect(await respaldos(r)).toEqual({ Ana: null });
  });

  it("un reintento tras un error entrega de nuevo y ahora si marca", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    let intento = 0;
    entregar.mockImplementation(async () => {
      intento++;
      if (intento === 1) throw new Error("falla");
      return "descargado";
    });
    expect((await guardarRespaldo(opciones(r, [ana.id]))).estado).toBe("error");
    expect((await guardarRespaldo(opciones(r, [ana.id]))).estado).toBe("guardado");
    expect((await respaldos(r)).Ana).toBe(AHORA.toISOString());
  });

  it("perfil sin datos: funciona y el archivo trae el perfil con listas vacias", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    entregar.mockResolvedValue("descargado");
    expect((await guardarRespaldo(opciones(r, [ana.id]))).estado).toBe("guardado");
    const archivo = JSON.parse((entregar.mock.calls[0] ?? [])[1] as string);
    expect(archivo.perfiles).toHaveLength(1);
    expect(archivo.perfiles[0]).toMatchObject({
      progreso_leccion: [],
      sesiones: [],
      respuestas: [],
      medallas_perfil: [],
      resultados_juego: [],
    });
  });

  it("sin crypto.subtle (contexto no seguro): error, no entrega nada y no marca", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    vi.stubGlobal("crypto", {});
    const res = await guardarRespaldo(opciones(r, [ana.id]));
    expect(res.estado).toBe("error");
    expect(entregar).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    expect(await respaldos(r)).toEqual({ Ana: null });
  });

  it("si la base falla al leer: error, no entrega nada y no marca", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    vi.spyOn(r, "leerParaRespaldo").mockResolvedValue({ ok: false, error: "no_disponible" });
    const marcar = vi.spyOn(r, "marcarRespaldo");
    const res = await guardarRespaldo(opciones(r, [ana.id]));
    expect(res.estado).toBe("error");
    expect(entregar).not.toHaveBeenCalled();
    expect(marcar).not.toHaveBeenCalled();
  });

  it("si el archivo armado no pasa el esquema (dato corrupto en la base): error y no se entrega", async () => {
    const nombre = nombreUnico();
    const r = repo(nombre);
    const ana = await crear(r, "Ana");
    const db = abrirBase(nombre);
    cierres.push(() => db.close());
    await db.table("sesiones").add({ id: "s1", perfil_id: ana.id, texto_id: "x".repeat(100_000) });
    const marcar = vi.spyOn(r, "marcarRespaldo");
    const res = await guardarRespaldo(opciones(r, [ana.id]));
    expect(res.estado).toBe("error");
    expect(entregar).not.toHaveBeenCalled();
    expect(marcar).not.toHaveBeenCalled();
  });

  it("si marcar falla despues de entregar, no lanza: el archivo ya se entrego y se informa", async () => {
    const r = repo(nombreUnico());
    const ana = await crear(r, "Ana");
    entregar.mockResolvedValue("descargado");
    vi.spyOn(r, "marcarRespaldo").mockResolvedValue({ ok: false, error: "cuota_llena" });
    await expect(guardarRespaldo(opciones(r, [ana.id]))).resolves.toBeDefined();
    expect(entregar).toHaveBeenCalledTimes(1);
  });

  it("sin IndexedDB nunca lanza hacia la pantalla", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("acceso denegado", "SecurityError");
    });
    const r = repo(nombreUnico());
    const res = await guardarRespaldo(opciones(r, ["x"]));
    expect(res.estado).toBe("error");
    expect(entregar).not.toHaveBeenCalled();
  });
});
