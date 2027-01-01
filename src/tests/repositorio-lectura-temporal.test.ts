// @QA Bolt 018, historia 2: en el modo temporal (sin guardar), guardarLectura y
// obtenerPuntoDePartida funcionan en la memoria de la pestaña y la ruta avanza. Este archivo NO
// carga fake-indexeddb/auto: el único IndexedDB es el que crea crearRepositorioTemporal.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { CURSO } from "../contenido/curso";
import { estadoDeLaRuta } from "../curso/ruta";
import type { Sesion } from "../datos/contratos";
import type { Repositorio } from "../datos/repositorio";
import { crearRepositorioTemporal } from "../datos/temporal";

const cierres: (() => void)[] = [];
afterEach(() => {
  for (const c of cierres.splice(0)) c();
});

beforeAll(() => {
  expect((globalThis as { indexedDB?: unknown }).indexedDB).toBeUndefined();
});

async function temporal(): Promise<Repositorio> {
  const r = await crearRepositorioTemporal();
  cierres.push(() => r.cerrar());
  return r;
}

const SESION: Omit<Sesion, "id" | "perfil_id"> = {
  texto_id: "test-inicial",
  leccion_id: "u0-l1",
  palabras: 372,
  tiempo_ms: 120_000,
  ppm: 186,
  comprension_pct: 60,
  ppm_efectiva: 111.6,
  modo: "libre",
  tamano_salto: null,
  palabras_por_grupo_media: null,
  con_guia: false,
  ppm_configurada: null,
  es_test: true,
  fiable: true,
  creado_en: "2027-01-03T15:00:00.000Z",
};
const RESPUESTAS = [1, 2, 3, 4, 5].map((i) => ({
  pregunta_id: `test-inicial-${i}`,
  opcion_elegida: 0,
  correcta: i <= 3,
}));

describe("lectura del test en el modo temporal", () => {
  it("guarda en la memoria: punto de partida, respuestas en el respaldo y la ruta avanza", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;

    expect(await r.obtenerPuntoDePartida(id)).toEqual({ ok: true, valor: null });
    const res = await r.guardarLectura(id, SESION, RESPUESTAS, "u0-l1");
    if (!res.ok) throw new Error(res.error);
    // Bolt 023: guardarLectura devuelve { sesion, premio }.
    expect(res.valor.sesion).toMatchObject({ ...SESION, perfil_id: id });
    expect(await r.obtenerPuntoDePartida(id)).toEqual({ ok: true, valor: res.valor.sesion });

    const prog = await r.obtenerProgreso(id);
    if (!prog.ok) throw new Error(prog.error);
    // Bolt 020: después vienen las 4 lecciones de la Unidad 1, bloqueadas.
    expect(estadoDeLaRuta(CURSO, prog.valor).map((x) => x.estado)).toEqual([
      "hecha",
      "actual",
      "bloqueada",
      "bloqueada",
      "bloqueada",
      "bloqueada",
      "bloqueada",
    ]);

    // El respaldo del modo temporal (la única forma de conservarlo) lleva la sesión y sus respuestas.
    const leidos = await r.leerParaRespaldo([id]);
    if (!leidos.ok) throw new Error(leidos.error);
    expect(leidos.valor[0]?.sesiones).toEqual([res.valor.sesion]);
    expect(leidos.valor[0]?.respuestas).toHaveLength(5);
    expect(leidos.valor[0]?.respuestas.every((x) => x.sesion_id === res.valor.sesion.id)).toBe(
      true,
    );
  });

  it("Bolt 020: una lección no aprobada queda en curso en la memoria; aprobarla después la completa", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    const sesion = {
      ...SESION,
      texto_id: "practica-1",
      leccion_id: "u1-l1",
      palabras: 250,
      tiempo_ms: 75_000,
      ppm: 200,
      comprension_pct: 40,
      ppm_efectiva: 80,
      modo: "manual" as const,
      tamano_salto: 2,
      palabras_por_grupo_media: 1.8,
      con_guia: true,
      es_test: false,
    };
    const fallo = await r.guardarLectura(id, sesion, RESPUESTAS, { id: "u1-l1", aprobada: false });
    expect(fallo.ok).toBe(true);
    const tras = async () => {
      const p = await r.obtenerProgreso(id);
      if (!p.ok) throw new Error(p.error);
      return p.valor.find((x) => x.leccion_id === "u1-l1");
    };
    expect(await tras()).toMatchObject({
      estado: "en_curso",
      intentos: 1,
      mejor_comprension: 40,
      completada_en: null,
    });
    const bien = await r.guardarLectura(
      id,
      { ...sesion, comprension_pct: 80, creado_en: "2027-01-04T15:00:00.000Z" },
      RESPUESTAS,
      { id: "u1-l1", aprobada: true },
    );
    expect(bien.ok).toBe(true);
    expect(await tras()).toMatchObject({
      estado: "completada",
      intentos: 2,
      mejor_comprension: 80,
      completada_en: "2027-01-04T15:00:00.000Z",
    });
  });

  it("perfil inexistente: perfil_inexistente también en la memoria", async () => {
    const r = await temporal();
    expect(await r.guardarLectura("no-existe", SESION, RESPUESTAS, "u0-l1")).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
  });

  it("cada memoria nueva empieza sin punto de partida", async () => {
    const a = await temporal();
    const creado = await a.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    await a.guardarLectura(creado.valor.id, SESION, RESPUESTAS, "u0-l1");
    const b = await temporal();
    const res = await b.obtenerPuntoDePartida(creado.valor.id);
    if (res.ok) expect(res.valor).toBeNull();
    else expect(res.error).toBe("perfil_inexistente");
  });
  it("checkpoint 2 del lote B: obtenerUltimaLectura funciona en la memoria y cada memoria empieza vacía", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    expect(await r.obtenerUltimaLectura(id, "u1-l4")).toEqual({ ok: true, valor: null });
    const capitulo = {
      ...SESION,
      texto_id: "cap1-misterio",
      leccion_id: "u1-l4",
      comprension_pct: 40,
      modo: "manual" as const,
      tamano_salto: 2,
      con_guia: true,
      es_test: false,
    };
    const viejo = await r.guardarLectura(
      id,
      { ...capitulo, creado_en: "2027-01-05T15:00:00.000Z" },
      RESPUESTAS,
      { id: "u1-l4", aprobada: false },
    );
    if (!viejo.ok) throw new Error(viejo.error);
    // Guardada después, pero con fecha anterior: no es la más reciente.
    await r.guardarLectura(
      id,
      { ...capitulo, texto_id: "cap1-aventura", creado_en: "2027-01-04T15:00:00.000Z" },
      RESPUESTAS,
      { id: "u1-l4", aprobada: false },
    );
    await r.guardarLectura(id, SESION, RESPUESTAS, "u0-l1");
    expect(await r.obtenerUltimaLectura(id, "u1-l4")).toEqual({
      ok: true,
      valor: viejo.valor.sesion,
    });

    const otra = await temporal();
    const res = await otra.obtenerUltimaLectura(id, "u1-l4");
    if (res.ok) expect(res.valor).toBeNull();
    else expect(res.error).toBe("perfil_inexistente");
  });

  it("Bolt 023: XP y racha en la memoria: el test da 10, Luciérnaga 4 de 5 da 15 y un fallo 0", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    const test = await r.guardarLectura(id, SESION, RESPUESTAS, "u0-l1");
    if (!test.ok) throw new Error(test.error);
    expect(test.valor.premio).toEqual({
      xp_ganado: 10,
      xp_total: 10,
      racha_actual: 1,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: ["primera-lectura"],
    });
    const luciernaga = {
      ...SESION,
      texto_id: "practica-1",
      leccion_id: "u1-l1",
      comprension_pct: 80,
      modo: "manual" as const,
      tamano_salto: 2,
      con_guia: true,
      es_test: false,
      creado_en: "2027-01-04T15:00:00.000Z",
    };
    const bien = await r.guardarLectura(id, luciernaga, RESPUESTAS, {
      id: "u1-l1",
      aprobada: true,
    });
    if (!bien.ok) throw new Error(bien.error);
    expect(bien.valor.premio).toEqual({
      xp_ganado: 15,
      xp_total: 25,
      racha_actual: 2,
      racha_subio: true,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: [],
    });
    const mal = await r.guardarLectura(
      id,
      { ...luciernaga, comprension_pct: 20, creado_en: "2027-01-04T16:00:00.000Z" },
      RESPUESTAS,
      { id: "u1-l1", aprobada: false },
    );
    if (!mal.ok) throw new Error(mal.error);
    expect(mal.valor.premio).toEqual({
      xp_ganado: 0,
      xp_total: 25,
      racha_actual: 2,
      racha_subio: false,
      uso_gracia: false,
      meta: expect.objectContaining({ cumplida_ahora: false }),
      medallas_nuevas: [],
    });
    const p = await r.obtenerPerfil(id);
    if (!p.ok || !p.valor) throw new Error("no se pudo leer el perfil");
    expect(p.valor).toMatchObject({ xp_total: 25, racha_actual: 2, racha_maxima: 2 });
    const otra = await temporal();
    const q = await otra.obtenerPerfil(id);
    if (q.ok) expect(q.valor).toBeNull();
    else expect(q.error).toBe("perfil_inexistente");
  });

  it("Bolt 023: una lectura no fiable en la memoria tampoco cuenta para la mejor comprensión", async () => {
    const r = await temporal();
    const creado = await r.crearPerfil({ apodo: "Ana", avatar: "zorro" });
    if (!creado.ok) throw new Error(creado.error);
    const id = creado.valor.id;
    const res = await r.guardarLectura(
      id,
      {
        ...SESION,
        texto_id: "practica-1",
        leccion_id: "u1-l1",
        comprension_pct: 100,
        ppm: 3000,
        fiable: false,
        es_test: false,
      },
      RESPUESTAS,
      { id: "u1-l1", aprobada: false },
    );
    expect(res.ok).toBe(true);
    const prog = await r.obtenerProgreso(id);
    if (!prog.ok) throw new Error(prog.error);
    expect(prog.valor.find((x) => x.leccion_id === "u1-l1")).toMatchObject({
      estado: "en_curso",
      mejor_comprension: null,
    });
  });
});
