// PRUEBA TEMPORAL del Bolt 008: esta prueba falla a propósito para ver el CI en rojo.
// La rama `prueba/ci-rojo` NUNCA se fusiona; se borra después de la comprobación.
import { expect, it } from "vitest";

it("falla a propósito para comprobar que el CI sale en rojo", () => {
  expect(1 + 1).toBe(3);
});
