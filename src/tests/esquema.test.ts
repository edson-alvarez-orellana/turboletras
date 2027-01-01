// @QA Bolt 009: esquema v1 con las cinco tablas del modelo, sus indices y los nombres fijados.
// Bolt 024 (D-44): el esquema pasa a la version 2 y agrega la tabla resultados_juego (id, perfil_id).
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { MAX_PERFILES, VERSION_ESQUEMA } from "../datos/contratos";
import { abrirBase } from "../datos/esquema";
import { NOMBRE_BASE } from "../datos/repositorio";

let n = 0;
const nombreUnico = () => `esquema-${Date.now()}-${n++}-${Math.random().toString(36).slice(2)}`;
const abiertas: { close(): void }[] = [];
afterEach(() => {
  for (const b of abiertas.splice(0)) b.close();
});

describe("constantes del contrato", () => {
  it("VERSION_ESQUEMA es 2, MAX_PERFILES es 8 y la base se llama lectura_datos", () => {
    expect(VERSION_ESQUEMA).toBe(2);
    expect(MAX_PERFILES).toBe(8);
    expect(NOMBRE_BASE).toBe("lectura_datos");
  });
});

describe("abrirBase (esquema v2)", () => {
  async function abrir() {
    const db = abrirBase(nombreUnico());
    abiertas.push(db);
    await db.open();
    return db;
  }

  it("declara exactamente las seis tablas", async () => {
    const db = await abrir();
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      [
        "medallas_perfil",
        "perfiles",
        "progreso_leccion",
        "respuestas",
        "resultados_juego",
        "sesiones",
      ].sort(),
    );
  });

  it("resultados_juego: clave id e indice perfil_id", async () => {
    const t = (await abrir()).table("resultados_juego");
    expect(t.schema.primKey.keyPath).toBe("id");
    expect(t.schema.indexes.map((i) => i.name)).toContain("perfil_id");
  });

  it("perfiles: clave id e indices apodo_normalizado y creado_en", async () => {
    const t = (await abrir()).table("perfiles");
    expect(t.schema.primKey.keyPath).toBe("id");
    const indices = t.schema.indexes.map((i) => i.name);
    expect(indices).toContain("apodo_normalizado");
    expect(indices).toContain("creado_en");
  });

  it("progreso_leccion: clave compuesta [perfil_id+leccion_id]", async () => {
    const t = (await abrir()).table("progreso_leccion");
    expect(t.schema.primKey.keyPath).toEqual(["perfil_id", "leccion_id"]);
  });

  it("sesiones: clave id e indice perfil_id", async () => {
    const t = (await abrir()).table("sesiones");
    expect(t.schema.primKey.keyPath).toBe("id");
    expect(t.schema.indexes.map((i) => i.name)).toContain("perfil_id");
  });

  it("respuestas: clave id e indice sesion_id", async () => {
    const t = (await abrir()).table("respuestas");
    expect(t.schema.primKey.keyPath).toBe("id");
    expect(t.schema.indexes.map((i) => i.name)).toContain("sesion_id");
  });

  it("medallas_perfil: clave compuesta [perfil_id+medalla_id]", async () => {
    const t = (await abrir()).table("medallas_perfil");
    expect(t.schema.primKey.keyPath).toEqual(["perfil_id", "medalla_id"]);
  });

  it("la version de Dexie es 2 y las tablas arrancan vacias", async () => {
    const db = await abrir();
    expect(db.verno).toBe(VERSION_ESQUEMA);
    for (const t of db.tables) expect(await t.count()).toBe(0);
  });

  it("usa el nombre de base recibido", async () => {
    const nombre = nombreUnico();
    const db = abrirBase(nombre);
    abiertas.push(db);
    expect(db.name).toBe(nombre);
  });
});
