// Valida los textos del curso (longitud, preguntas, equivalencia de los tests).
// Todavía no hay contenido: esta es la versión vacía del arnés (Bolt 006).
// La validación real se añade con la skill `validar-contenido` al empezar el curso (fase 6).
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const carpeta = join(process.cwd(), "src", "contenido");
// La estructura del curso (curso.ts) no es un texto: la prueban src/tests/curso-ruta.test.ts.
const NO_SON_TEXTOS = new Set(["curso.ts"]);
const archivos = existsSync(carpeta)
  ? readdirSync(carpeta).filter((a) => !NO_SON_TEXTOS.has(a))
  : [];

if (archivos.length === 0) {
  console.log("Sin contenido todavía: no hay textos que validar.");
  process.exit(0);
}

console.error(
  `Hay ${archivos.length} archivo(s) en src/contenido pero el validador aún no sabe revisarlos.`,
);
process.exit(1);
