// @QA Bolt 010: entregarArchivo (hoja de compartir o descarga directa) con simulacros del navegador.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entregarArchivo } from "../respaldo/entregar";

const TEXTO = '{"formato":"lectura-respaldo"}';
const NOMBRE = "lectura-respaldo-ana-2026-12-07.json";

type Enlace = {
  href: string;
  download: string;
  click: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  style: Record<string, string>;
};
let enlaces: Enlace[];
let crear: ReturnType<typeof vi.fn>;
let revocar: ReturnType<typeof vi.fn>;

function enlace(i = 0): Enlace {
  const e = enlaces[i];
  if (!e) throw new Error(`no se creo el enlace ${i}`);
  return e;
}
function archivoDe(dato: unknown): File {
  const f = (dato as { files: File[] }).files[0];
  if (!f) throw new Error("no se envio ningun archivo");
  return f;
}

beforeEach(() => {
  // Temporizadores simulados: la liberacion diferida de la URL no contamina otras pruebas.
  vi.useFakeTimers();
  enlaces = [];
  crear = vi.fn(() => "blob:simulado-1");
  revocar = vi.fn();
  vi.spyOn(URL, "createObjectURL").mockImplementation(crear as never);
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(revocar as never);
  const cuerpo = { appendChild: vi.fn(), removeChild: vi.fn(), append: vi.fn() };
  vi.stubGlobal("document", {
    body: cuerpo,
    createElement: vi.fn(() => {
      const e: Enlace = { href: "", download: "", click: vi.fn(), remove: vi.fn(), style: {} };
      enlaces.push(e);
      return e;
    }),
  });
});
afterEach(() => {
  vi.clearAllTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function simularNavegador(nav: Record<string, unknown>) {
  vi.stubGlobal("navigator", nav);
}

describe("entregarArchivo: compartir", () => {
  it("si canShare acepta el archivo, abre la hoja de compartir con un File .json y devuelve «compartido»", async () => {
    const share = vi.fn(async () => undefined);
    const canShare = vi.fn(() => true);
    simularNavegador({ share, canShare });
    expect(await entregarArchivo(NOMBRE, TEXTO)).toBe("compartido");

    expect(canShare).toHaveBeenCalledTimes(1);
    const dato = (canShare.mock.calls[0] as unknown[])[0] as { files: File[] };
    expect(dato.files).toHaveLength(1);
    const f = archivoDe(dato);
    expect(f.name).toBe(NOMBRE);
    expect(f.type).toMatch(/^application\/json/);
    expect(await f.text()).toBe(TEXTO);

    expect(share).toHaveBeenCalledTimes(1);
    const enviado = archivoDe((share.mock.calls[0] as unknown[])[0]);
    expect(enviado.name).toBe(NOMBRE);
    expect(await enviado.text()).toBe(TEXTO);
    // No descarga nada cuando comparte.
    expect(enlaces.some((e) => e.click.mock.calls.length > 0)).toBe(false);
  });

  it("AbortError (el usuario cancelo la hoja) es «cancelado», no un error, y no descarga", async () => {
    const share = vi.fn(async () => {
      throw new DOMException("cancelado", "AbortError");
    });
    simularNavegador({ share, canShare: () => true });
    expect(await entregarArchivo(NOMBRE, TEXTO)).toBe("cancelado");
    expect(enlaces.some((e) => e.click.mock.calls.length > 0)).toBe(false);
  });

  it("otro error al compartir (p. ej. NotAllowedError) es un error: rechaza y no se da por entregado", async () => {
    const share = vi.fn(async () => {
      throw new DOMException("sin permiso", "NotAllowedError");
    });
    simularNavegador({ share, canShare: () => true });
    await expect(entregarArchivo(NOMBRE, TEXTO)).rejects.toBeDefined();
  });

  it("un error comun (no DOMException) tambien es error", async () => {
    simularNavegador({
      share: vi.fn(async () => {
        throw new Error("fallo raro");
      }),
      canShare: () => true,
    });
    await expect(entregarArchivo(NOMBRE, TEXTO)).rejects.toBeDefined();
  });
});

describe("entregarArchivo: descarga directa", () => {
  it("si canShare no acepta archivos, descarga con un enlace download y devuelve «descargado»", async () => {
    const share = vi.fn();
    simularNavegador({ share, canShare: () => false });
    expect(await entregarArchivo(NOMBRE, TEXTO)).toBe("descargado");
    expect(share).not.toHaveBeenCalled();
    expect(enlaces).toHaveLength(1);
    expect(enlace().download).toBe(NOMBRE);
    expect(enlace().href).toBe("blob:simulado-1");
    expect(enlace().click).toHaveBeenCalledTimes(1);
    const blob = (crear.mock.calls[0] as unknown[])[0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toMatch(/^application\/json/);
    expect(await blob.text()).toBe(TEXTO);
  });

  it("si el navegador no tiene share ni canShare, descarga", async () => {
    simularNavegador({});
    expect(await entregarArchivo(NOMBRE, TEXTO)).toBe("descargado");
    expect(enlace().click).toHaveBeenCalledTimes(1);
  });

  it("si canShare no existe pero share si, descarga (no se puede comprobar que acepte archivos)", async () => {
    const share = vi.fn();
    simularNavegador({ share });
    expect(await entregarArchivo(NOMBRE, TEXTO)).toBe("descargado");
    expect(share).not.toHaveBeenCalled();
  });

  it("libera la URL del blob (revokeObjectURL) con la misma URL que creo", async () => {
    simularNavegador({});
    await entregarArchivo(NOMBRE, TEXTO);
    vi.runAllTimers();
    expect(revocar).toHaveBeenCalledWith("blob:simulado-1");
    expect(revocar).toHaveBeenCalledTimes(1);
    vi.runAllTimers();
    expect(revocar).toHaveBeenCalledTimes(1);
  });

  it("no deja el enlace en la pagina: lo quita del documento", async () => {
    simularNavegador({});
    await entregarArchivo(NOMBRE, TEXTO);
    const cuerpo = (
      document as unknown as {
        body: { appendChild: ReturnType<typeof vi.fn>; removeChild: ReturnType<typeof vi.fn> };
      }
    ).body;
    const agregado = cuerpo.appendChild.mock.calls.length > 0;
    if (agregado) {
      expect(
        cuerpo.removeChild.mock.calls.length + enlace().remove.mock.calls.length,
      ).toBeGreaterThan(0);
    }
  });

  it("si la descarga falla (createObjectURL lanza), es un error y no se da por entregado", async () => {
    simularNavegador({});
    crear.mockImplementation(() => {
      throw new Error("sin memoria");
    });
    await expect(entregarArchivo(NOMBRE, TEXTO)).rejects.toBeDefined();
  });
});
