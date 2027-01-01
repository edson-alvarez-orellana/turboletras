// Valida los textos del curso (src/contenido/textos.json): uso, largo, párrafos y preguntas; el
// cuestionario de hábitos, y que los textos de cada lección de src/contenido/curso.json existan.
// Sin argumentos revisa el contenido real; con la ruta de un JSON revisa ese archivo (lo usan las
// pruebas para comprobar que rechaza textos inválidos). Informa todos los problemas, no solo el primero.
import { readFileSync } from "node:fs";
import { join } from "node:path";

function leer(ruta) {
  try {
    return JSON.parse(readFileSync(ruta, "utf8"));
  } catch (e) {
    console.error(`No se pudo leer ${ruta}: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  }
}
const errores = [];
const CLAVES = [
  "perder_renglon",
  "regresiones",
  "palabra_a_palabra",
  "vocalizacion",
  "distraccion",
  "olvidar_lo_leido",
  "palabras_dificiles",
  "mismo_ritmo",
];
function validarHabitos(c) {
  if (!c || typeof c !== "object" || !Array.isArray(c.habitos) || !Array.isArray(c.preguntas)) {
    errores.push("habitos: el archivo debe tener las listas habitos y preguntas");
    return;
  }
  const vistos = new Set();
  for (const h of c.habitos) {
    const k = typeof h?.habito === "string" ? h.habito : "(sin hábito)";
    if (!CLAVES.includes(k)) errores.push(`${k}: hábito desconocido`);
    if (vistos.has(k)) errores.push(`${k}: hábito repetido`);
    vistos.add(k);
    if (typeof h?.frase !== "string" || !h.frase.trim()) errores.push(`${k}: frase vacía`);
    if (!Number.isInteger(h?.unidad) || h.unidad < 0 || h.unidad > 8)
      errores.push(`${k}: unidad inválida`);
    if (!c.preguntas.some((p) => p?.habito === k)) errores.push(`${k}: hábito sin preguntas`);
  }
  if (c.preguntas.length !== 9)
    errores.push(`habitos: tiene ${c.preguntas.length} preguntas (deben ser 9)`);
  const ids = new Set();
  for (const p of c.preguntas) {
    const id = typeof p?.id === "string" && p.id ? p.id : "(sin id)";
    if (id === "(sin id)") errores.push(`${id}: pregunta sin id`);
    if (ids.has(id)) errores.push(`${id}: id de pregunta repetido`);
    ids.add(id);
    if (!CLAVES.includes(p?.habito) || !vistos.has(p?.habito))
      errores.push(`${id}: hábito ${p?.habito} desconocido o fuera de la lista`);
    if (typeof p?.enunciado !== "string" || !p.enunciado.trim())
      errores.push(`${id}: enunciado vacío`);
    const r = p?.respuestas;
    if (!Array.isArray(r) || r.length !== 3 || r.some((x) => typeof x !== "string" || !x.trim()))
      errores.push(`${id}: debe tener 3 respuestas no vacías`);
  }
  if (!errores.length)
    console.log(`habitos: ${c.preguntas.length} preguntas, ${c.habitos.length} hábitos. Bien.`);
}
/** Palabras permitidas según el uso del texto (Bolt 020). */
const LARGOS = { test: [330, 420], practica: [200, 300], capitulo: [300, 600] };
const GENEROS = ["misterio", "aventura", "ciencia_ficcion"];
let textos = [];
let curso = null;
if (process.argv[2]) {
  const d = leer(process.argv[2]);
  if (Array.isArray(d)) textos = d;
  else if (d && typeof d === "object") validarHabitos(d);
  else {
    console.error("El archivo debe ser una lista de textos o un cuestionario.");
    process.exit(1);
  }
} else {
  textos = leer(join(process.cwd(), "src", "contenido", "textos.json"));
  curso = leer(join(process.cwd(), "src", "contenido", "curso.json"));
  validarHabitos(leer(join(process.cwd(), "src", "contenido", "habitos.json")));
}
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
  const largo = LARGOS[t?.uso];
  if (!largo) mal(`uso inválido: ${t?.uso} (debe ser test, practica o capitulo)`);
  else {
    if (n < largo[0] || n > largo[1])
      mal(`tiene ${n} palabras (un texto de ${t.uso} debe tener entre ${largo[0]} y ${largo[1]})`);
    if ((t.uso === "test") !== (t?.es_test === true))
      mal("es_test debe ser verdadero solo en los textos de uso test");
    if (t.uso === "capitulo" && !GENEROS.includes(t?.genero))
      mal(`un capítulo necesita un género válido (${GENEROS.join(", ")})`);
    if (t.uso !== "capitulo" && t?.genero !== null) mal("solo los capítulos tienen género");
  }
  if (preguntas.length !== 5) mal(`tiene ${preguntas.length} preguntas (deben ser 5)`);
  const c = (tipo) => preguntas.filter((p) => p?.tipo === tipo).length;
  if (c("literal") !== 2 || c("inferencia") !== 2 || c("idea_principal") !== 1)
    mal("los tipos de pregunta deben ser 2 literal, 2 inferencia y 1 idea_principal");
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
if (curso) {
  const antes = errores.length;
  // Cada género tiene su historia (Bolt 022): al menos un capítulo por género.
  for (const g of GENEROS)
    if (!textos.some((t) => t?.uso === "capitulo" && t?.genero === g))
      errores.push(`capitulos: falta un capítulo de ${g}`);
  const porId = new Map(textos.map((t) => [t?.id, t]));
  const vistas = new Set();
  for (const u of Array.isArray(curso) ? curso : []) {
    for (const l of Array.isArray(u?.lecciones) ? u.lecciones : []) {
      if (vistas.has(l?.id)) errores.push(`${l?.id}: lección repetida en curso.json`);
      vistas.add(l?.id);
      for (const tid of Array.isArray(l?.textos) ? l.textos : []) {
        const t = porId.get(tid);
        if (!t) errores.push(`${l.id}: el texto ${tid} no existe en textos.json`);
        else if (t.uso === "test")
          errores.push(`${l.id}: un texto de test no se usa como práctica`);
      }
    }
  }
  if (errores.length === antes) console.log(`curso: ${vistas.size} lecciones. Bien.`);
}
if (errores.length) {
  for (const e of errores) console.error(e);
  process.exit(1);
}
