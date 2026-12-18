// Valida los textos del curso (longitud, preguntas, equivalencia de los tests).
// Todavía no hay contenido: esta es la versión vacía del arnés (Bolt 006).
// La validación real se añade con la skill `validar-contenido` al empezar el curso (fase 6).
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const carpeta = join(process.cwd(), "src", "contenido");
const archivos = existsSync(carpeta) ? readdirSync(carpeta) : [];

if (archivos.length === 0) {
  console.log("Sin contenido todavía: no hay textos que validar.");
  process.exit(0);
}

console.error(
  `Hay ${archivos.length} archivo(s) en src/contenido pero el validador aún no sabe revisarlos.`,
);
process.exit(1);
