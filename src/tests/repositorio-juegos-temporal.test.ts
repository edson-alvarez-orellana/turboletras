// @QA Bolt 024, historia 2: en el modo temporal los resultados de los juegos y la meta del día
// viven solo en la memoria (mismo repositorio sobre una base en memoria): nada en el dispositivo.
process.env.TZ = "America/La_Paz";

import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ResultadoJuego } from "../datos/contratos";
import { NOMBRE_BASE, type Repositorio } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";

const cierres: (() => void)[] = [];
afterEach(() => {
  vi.useRealTimers();
  for (const c of cierres.splice(0)) c();
});
async function temporal(): Promise<Repositorio> {
  const r = await crearRepositorioTemporal();
  cierres.push(() => r.cerrar());
  return r;
}
function relojEn(iso: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

const D1 = "2027-01-04T12:00:00.000Z";
const DEDO: Omit<ResultadoJuego, "id" | "perfil_id"> = {
  leccion_id: "u1-l2",
  juego: "dedo_y_lapiz",
  puntaje: 12,
  total: null,
  duracion_ms: 120_000,
  creado_en: D1,
};

/** ¿Existe la base real `lectura_datos` en el IndexedDB «del dispositivo» (el global simulado)? */
async function existeBaseReal(): Promise<boolean> {
  const bases = await indexedDB.databases();
  return bases.some((b) => b.name === NOMBRE_BASE);
}

describe("modo temporal: guardarJuego y obtenerHoy", () => {
  it("guarda el juego en la memoria: XP, racha, lección completada y minutos de hoy", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    relojEn(D1);
    expect(await r.guardarJuego(id, DEDO)).toEqual({
      ok: true,
      valor: {
        xp_ganado: 10,
        xp_total: 10,
        racha_actual: 1,
        racha_subio: true,
        uso_gracia: false,
        meta: { minutos_hoy: 2, meta_min: 5, cumplida_ahora: false },
        medallas_nuevas: [],
      },
    });
    expect(await r.obtenerHoy(id)).toEqual({ ok: true, valor: { minutos_hoy: 2, meta_min: 5 } });
    const progreso = await r.obtenerProgreso(id);
    expect(progreso.ok && progreso.valor.map((p) => [p.leccion_id, p.estado])).toEqual([
      ["u1-l2", "completada"],
    ]);
    const respaldo = await r.leerParaRespaldo([id]);
    if (!respaldo.ok) throw new Error(respaldo.error);
    expect(respaldo.valor[0]?.resultados_juego).toEqual([
      expect.objectContaining({ ...DEDO, perfil_id: id }),
    ]);
  });

  it("la meta se cumple en la memoria con sus 10 XP", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    relojEn(D1);
    const res = await r.guardarJuego(creado.valor.id, { ...DEDO, duracion_ms: 5 * 60_000 });
    expect(res.ok && res.valor).toMatchObject({
      xp_total: 20,
      meta: { minutos_hoy: 5, meta_min: 5, cumplida_ahora: true },
    });
    const p = await r.obtenerPerfil(creado.valor.id);
    expect(p.ok && p.valor?.meta_cumplida_dia).toBe("2027-01-04");
  });

  it("nada llega al dispositivo y otra memoria empieza vacía", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    relojEn(D1);
    expect((await r.guardarJuego(creado.valor.id, DEDO)).ok).toBe(true);
    expect(await existeBaseReal()).toBe(false);
    const otra = await temporal();
    expect(await otra.listarPerfiles()).toEqual({ ok: true, valor: [] });
    const hoy = await otra.obtenerHoy(creado.valor.id);
    expect(hoy).toEqual({ ok: false, error: "perfil_inexistente" });
  });
});
