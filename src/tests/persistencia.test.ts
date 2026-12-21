// @QA Bolt 009: pedir almacenamiento persistente nunca lanza ni cambia nada para el usuario.
import { afterEach, describe, expect, it, vi } from "vitest";
import { pedirAlmacenamientoPersistente } from "../datos/persistencia";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pedirAlmacenamientoPersistente", () => {
  it("llama a navigator.storage.persist una sola vez", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    vi.stubGlobal("navigator", { storage: { persist } });
    await pedirAlmacenamientoPersistente();
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("si el navegador lo niega (false), no pasa nada", async () => {
    const persist = vi.fn().mockResolvedValue(false);
    vi.stubGlobal("navigator", { storage: { persist } });
    await expect(pedirAlmacenamientoPersistente()).resolves.toBeUndefined();
  });

  it("si persist rechaza la promesa, no lanza", async () => {
    const persist = vi.fn().mockRejectedValue(new Error("no"));
    vi.stubGlobal("navigator", { storage: { persist } });
    await expect(pedirAlmacenamientoPersistente()).resolves.toBeUndefined();
  });

  it("si persist lanza de forma sincrona, no lanza", async () => {
    const persist = vi.fn(() => {
      throw new Error("no");
    });
    vi.stubGlobal("navigator", { storage: { persist } });
    await expect(pedirAlmacenamientoPersistente()).resolves.toBeUndefined();
  });

  it("si navigator.storage no existe, no lanza", async () => {
    vi.stubGlobal("navigator", {});
    await expect(pedirAlmacenamientoPersistente()).resolves.toBeUndefined();
  });

  it("si storage no tiene persist, no lanza", async () => {
    vi.stubGlobal("navigator", { storage: {} });
    await expect(pedirAlmacenamientoPersistente()).resolves.toBeUndefined();
  });

  it("si navigator no existe, no lanza", async () => {
    vi.stubGlobal("navigator", undefined);
    await expect(pedirAlmacenamientoPersistente()).resolves.toBeUndefined();
  });
});
