// Valida los textos del curso (src/contenido/textos.json): largo, párrafos y preguntas.
// Sin argumentos revisa el contenido real; con la ruta de un JSON revisa ese archivo (lo usan las
// pruebas para comprobar que rechaza textos inválidos). Informa todos los problemas, no solo el primero.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ruta = process.argv[2] ?? join(process.cwd(), "src", "contenido", "textos.json");
let textos;
try {
  textos = JSON.parse(readFileSync(ruta, "utf8"));
} catch (e) {
  console.error(`No se pudo leer ${ruta}: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
if (!Array.isArray(textos)) {
  console.error("El archivo debe ser una lista de textos.");
  process.exit(1);
}
const errores = [];
for (const t of textos) {
  const id = typeof t?.id === "string" ? t.id : "(sin id)";
  const mal = (m) => errores.push(`${id}: ${m}`);
  const parrafos = Array.isArray(t?.parrafos) ? t.parrafos : [];
  if (!parrafos.every((p) => typeof p === "string")) mal("hay párrafos que no son texto");
  const ps = parrafos.filter((p) => typeof p === "string");
  const n = ps.join(" ").split(/\s+/u).filter(Boolean).length;
  if (ps.length < 2) mal("necesita al menos 2 párrafos");
  if (ps.some((p) => p.trim() === "")) mal("hay un párrafo vacío");
  const preguntas = Array.isArray(t?.preguntas) ? t.preguntas : [];
  if (t?.es_test) {
    if (n < 300 || n > 600) mal(`tiene ${n} palabras (debe tener entre 300 y 600)`);
    if (preguntas.length !== 5) mal(`tiene ${preguntas.length} preguntas (deben ser 5)`);
    const c = (tipo) => preguntas.filter((p) => p?.tipo === tipo).length;
    if (c("literal") !== 2 || c("inferencia") !== 2 || c("idea_principal") !== 1)
      mal("los tipos de pregunta deben ser 2 literal, 2 inferencia y 1 idea_principal");
  }
  const ids = new Set();
  for (const p of preguntas) {
    const pid = p?.id ?? "?";
    if (ids.has(pid)) mal(`id de pregunta repetido: ${pid}`);
    ids.add(pid);
    const ops = Array.isArray(p?.opciones) ? p.opciones : [];
    if (ops.length !== 4) mal(`la pregunta ${pid} tiene ${ops.length} opciones (deben ser 4)`);
    if (ops.some((o) => typeof o !== "string" || o.trim() === ""))
      mal(`la pregunta ${pid} tiene una opción vacía`);
    const norm = ops.map((o) => String(o).trim().toLocaleLowerCase("es"));
    if (new Set(norm).size !== norm.length) mal(`la pregunta ${pid} tiene opciones repetidas`);
    if (!Number.isInteger(p?.correcta) || p.correcta < 0 || p.correcta > 3)
      mal(`la pregunta ${pid} tiene una correcta inválida`);
  }
  if (!errores.some((e) => e.startsWith(`${id}:`)))
    console.log(
      `${id}: ${n} palabras, ${ps.length} párrafos, ${preguntas.length} preguntas. Bien.`,
    );
}
if (errores.length) {
  for (const e of errores) console.error(e);
  process.exit(1);
}
