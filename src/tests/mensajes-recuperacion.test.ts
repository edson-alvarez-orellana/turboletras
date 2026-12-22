// @QA Bolt 012: mensajes de cuota llena y de base bloqueada, claros y sin texto técnico.
import { describe, expect, it } from "vitest";
import type { ErrorRepositorio } from "../datos/contratos";
import { mensajeDeError } from "../features/perfiles/mensajes";
import { mensajeDeRespaldo } from "../features/respaldo/mensajes";
import { mensajeDeImportacion } from "../features/respaldo/mensajesImportar";

const CUOTA = "No queda espacio para guardar en este dispositivo";
const BLOQUEADO = "Cierra las otras pestañas de TurboLetras y prueba de nuevo";

/** Nombres técnicos, códigos internos y restos de plantillas que nunca deben verse. */
const TECNICO =
  /undefined|null|NaN|Error:|Exception|Quota|DOMException|VersionError|IndexedDB|IDB|Dexie|cuota_llena|bloqueado|base_danada|version_desconocida|desconocido|no_disponible|\$\{/;

const TODOS: ErrorRepositorio[] = [
  "no_disponible",
  "cuota_llena",
  "base_danada",
  "version_desconocida",
  "apodo_repetido",
  "limite_perfiles",
  "perfil_inexistente",
  "conflicto_ids",
  "apodo_invalido",
  "avatar_invalido",
  "desconocido",
  "bloqueado",
];

describe("cuota llena", () => {
  it("dice que no queda espacio y sugiere guardar un respaldo y borrar perfiles o liberar espacio", () => {
    const m = mensajeDeError("cuota_llena");
    expect(m).toContain(CUOTA);
    expect(m).toMatch(/respaldo/i);
    expect(m).toMatch(/borra\w* (los )?perfiles/i);
    expect(m).toMatch(/liberar? espacio/i);
  });

  it("al importar: el mismo aviso, con «No se cambió nada»", () => {
    const m = mensajeDeImportacion("cuota_llena");
    expect(m).toContain(CUOTA);
    expect(m).toContain("No se cambió nada");
  });

  it("al guardar un respaldo: el mismo aviso de espacio", () => {
    expect(mensajeDeRespaldo("cuota_llena")).toContain(CUOTA);
  });
});

describe("bloqueado (otra pestaña impide borrar la base)", () => {
  it("pide cerrar las otras pestañas y probar de nuevo", () => {
    expect(mensajeDeError("bloqueado")).toContain(BLOQUEADO);
  });

  it("no usa el mensaje genérico", () => {
    expect(mensajeDeError("bloqueado")).not.toBe(mensajeDeError("desconocido"));
  });
});

describe("ningún mensaje muestra texto técnico", () => {
  it.each(TODOS)("mensajeDeError(%s)", (error) => {
    const m = mensajeDeError(error);
    expect(m.trim().length).toBeGreaterThan(10);
    expect(m).not.toMatch(TECNICO);
  });

  it.each(["cuota_llena", "bloqueado", "desconocido"] as ErrorRepositorio[])(
    "mensajeDeImportacion(%s)",
    (error) => {
      expect(mensajeDeImportacion(error)).not.toMatch(TECNICO);
    },
  );

  it("mensajeDeRespaldo(cuota_llena)", () => {
    expect(mensajeDeRespaldo("cuota_llena")).not.toMatch(TECNICO);
  });
});
