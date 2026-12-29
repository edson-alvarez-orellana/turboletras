// @QA Bolt 014: motor del lector, parte 1. Peso de palabra, agrupación por peso y composición fija
// de renglones (motor-lector.md, secciones 2.1, 2.2 y 2.4; D-40). Escritas antes de implementar (D-31).
import { describe, expect, it } from "vitest";
import { agrupar, pesoDePalabra } from "../motor/agrupar";
import * as modFuncionales from "../motor/palabras-funcionales";
import { CARACTERES_POR_RENGLON, componerRenglones } from "../motor/renglones";
import type { Grupo, PreferenciaLetra, Renglon, Salto } from "../motor/tipos";

// ---------------------------------------------------------------------------------------------
// Datos y ayudas
// ---------------------------------------------------------------------------------------------

/** Tope duro de caracteres por grupo (espacios y puntuación incluidos), sección 2.1. */
const TOPE: Record<Salto, number> = { 2: 18, 3: 22, 4: 26 };
const SALTOS: Salto[] = [2, 3, 4];
const LETRAS: PreferenciaLetra[] = ["pequena", "normal", "grande"];
const R_BASE: Record<PreferenciaLetra, number> = { pequena: 40, normal: 32, grande: 26 };
const rEfectivo = (salto: Salto, letra: PreferenciaLetra) => Math.max(R_BASE[letra], TOPE[salto]);

/** Copia propia del cuento de docs/contenido.md (no depende de textoDePrueba.ts). */
const CUENTO = [
  "Mateo llegó al colegio con las zapatillas empapadas y una sola idea en la cabeza: el reloj de la plaza se había detenido otra vez. Pero esta vez era distinto. Las manecillas marcaban las 3:17, la misma hora en que, hacía exactamente un año, la biblioteca del barrio se había quedado sin su libro más antiguo.",
  "—No es casualidad —susurró Lucía, su mejor amiga, mientras sacaba una libreta con la tapa llena de estrellas—. Alguien quiere que lo notemos.",
  "Los dos cruzaron la plaza corriendo. Al pie del reloj, medio escondido entre las hojas mojadas, brillaba un sobre pequeño. No tenía remitente. Solo una frase escrita con tinta plateada: «Si buscas la respuesta, mira donde el tiempo termina».",
  "Mateo y Lucía se miraron. Arriba, el reloj dio un chasquido, como si respirara.",
];

const PRIMERA_ORACION =
  "Mateo llegó al colegio con las zapatillas empapadas y una sola idea en la cabeza: el reloj de la plaza se había detenido otra vez.";

const REFERENCIA_SALTO_2 = [
  "Mateo llegó",
  "al colegio",
  "con las zapatillas",
  "empapadas",
  "y una sola",
  "idea en",
  "la cabeza:",
  "el reloj",
  "de la plaza",
  "se había",
  "detenido",
  "otra vez.",
];

/** Otros textos fijos: diálogo, punto y coma, puntos suspensivos, comillas, horas y números. */
const OTROS_TEXTOS: string[][] = [
  [
    "—¿Vienes? —preguntó Ana desde la puerta; nadie le contestó.",
    "Esperó un rato… Luego salió a la calle con su paraguas rojo, aunque ya no llovía.",
    "«Volveré a las 12:30», escribió en la pizarra de la cocina, y cerró con llave.",
  ],
  [
    "El tren de las 7:45 llegó tarde: había nieve en las vías. Los pasajeros, cansados y con frío, bajaron en silencio; algunos se quedaron mirando el andén vacío.",
  ],
  [
    "Sí.",
    "—¡Ya voy!",
    "Era extraordinariamente difícil explicar la responsabilidad que sentía por sus compañeros.",
  ],
  ["Corre, salta. Sí, claro. ¿Y tú? No sé… Tal vez mañana, o el lunes, cuando vuelva papá."],
];

type EsFuncional = (palabra: string) => boolean;

/** Letras y números de la palabra, en minúsculas (sin puntuación). */
const nucleo = (p: string) => p.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * La lista cerrada de src/motor/palabras-funcionales.ts. El contrato no fija el nombre de la
 * exportación: se toma el Set o arreglo de textos más grande (el módulo puede exportar otras listas
 * más chicas, como las conjunciones de la regla 3) o, en su defecto, una función de una palabra.
 */
function cargarFuncionales(): { lista: Set<string> | null; es: EsFuncional } {
  const valores = Object.values(modFuncionales as Record<string, unknown>);
  const listas = valores
    .map((v) =>
      v instanceof Set
        ? [...v].map(String)
        : Array.isArray(v) && v.every((x) => typeof x === "string")
          ? (v as string[])
          : null,
    )
    .filter((v): v is string[] => v !== null && v.length > 0)
    .sort((a, b) => b.length - a.length);
  if (listas[0]) {
    const lista = new Set(listas[0].map((x) => nucleo(x)));
    return { lista, es: (p) => lista.has(nucleo(p)) };
  }
  for (const v of valores) {
    if (typeof v === "function" && v.length === 1) {
      const f = v as (p: string) => unknown;
      return { lista: null, es: (p) => f(p) === true };
    }
  }
  throw new Error("palabras-funcionales.ts no exporta la lista (Set o arreglo de textos)");
}

const SIN_CIERRES = (p: string) => p.replace(/[»"”’')\]—]+$/u, "");
/** La palabra termina una oración (`.`, `?`, `!`, `…`), aunque después vengan comillas o raya. */
const terminaOracion = (p: string) => /[.?!…]$/u.test(SIN_CIERRES(p));
/** Después de la palabra hay una frontera dura propia (fin de oración, dos puntos, punto y coma). */
const terminaEnDura = (p: string) => terminaOracion(p) || /[:;]$/u.test(SIN_CIERRES(p));
/** Conjunciones y relativos de la regla 3: la regla 8 no se los lleva (D-41). */
const ANTES_DE_CERRAR_DOC = new Set(["y", "o", "pero", "que", "porque", "cuando", "mientras"]);
/** Para exigir la regla 8 se es tolerante: tampoco se exige llevarse otras conjunciones. */
const CONJUNCIONES_AMPLIAS = new Set([...ANTES_DE_CERRAR_DOC, "e", "u", "ni", "sino"]);
/** Termina en letra o cifra: sin puntuación final (condición de la regla 8). */
const sinPuntuacionFinal = (p: string) => /[\p{L}\p{N}]$/u.test(p);

/** La palabra empieza con raya (`—`), con o sin signos de apertura delante. */
const empiezaConRaya = (p: string) => /^[«"“¿¡(]*—/u.test(p);

const palabrasDe = (parrafo: string) => parrafo.split(/\s+/u).filter((p) => p.length > 0);
const pesoEsperado = (p: string) => {
  const n = nucleo(p).length;
  if (n === 0) return 0;
  if (n <= 3) return 0.5;
  if (n <= 8) return 1;
  if (n <= 11) return 1.5;
  return 2;
};

/** Generador con semilla (mulberry32): mismos textos "al azar" en cada corrida. */
function generador(semilla: number) {
  let a = semilla >>> 0;
  const azar = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const de = <T>(lista: readonly T[]): T => lista[Math.floor(azar() * lista.length)] as T;
  return { azar, de };
}

const FUNCIONALES_DOC = [
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "de",
  "del",
  "al",
  "en",
  "con",
  "por",
  "para",
  "a",
  "y",
  "o",
  "que",
  "se",
  "su",
  "sus",
  "lo",
  "le",
  "me",
  "te",
  "mi",
  "sin",
  "pero",
  "porque",
  "cuando",
  "mientras",
] as const;
const CORTAS = ["sol", "mar", "pan", "luz", "voz", "sí", "ya", "hoy", "ojo", "río", "año"] as const;
const MEDIAS = [
  "casa",
  "perro",
  "llegó",
  "árbol",
  "niño",
  "mañana",
  "reloj",
  "plaza",
  "libro",
  "Mateo",
  "Lucía",
  "corría",
  "miró",
  "pequeño",
  "ñandú",
  "pingüino",
  "cuaderno",
] as const;
const LARGAS = ["mariposas", "zapatillas", "biblioteca", "escondido", "exactamente"] as const;
const PESADAS = [
  "electricidad",
  "extraordinario",
  "desafortunadamente",
  "responsabilidad",
] as const;
const ENORMES = ["anticonstitucionalisimamente", "supercalifragilisticoespialidoso"] as const;
const NUMEROS = ["3:17", "12:30", "2026", "7"] as const;
const SEPARADORES = [" ", " ", " ", "  ", "\n", " \t ", "\n\n "] as const;

/** Un texto armado al azar (con semilla), con párrafos vacíos, diálogo, comillas y signos. */
function textoAlAzar(semilla: number): string[] {
  const { azar, de } = generador(semilla);
  const parrafos: string[] = [];
  const cuantos = 1 + Math.floor(azar() * 4);
  for (let i = 0; i < cuantos; i++) {
    const largo = azar() < 0.1 ? 0 : 1 + Math.floor(azar() * 45);
    const palabras: string[] = [];
    for (let j = 0; j < largo; j++) {
      const r = azar();
      let p: string;
      let funcional = false;
      if (r < 0.38) {
        p = de(FUNCIONALES_DOC);
        funcional = true;
      } else if (r < 0.5) p = de(CORTAS);
      else if (r < 0.78) p = de(MEDIAS);
      else if (r < 0.88) p = de(LARGAS);
      else if (r < 0.94) p = de(PESADAS);
      else if (r < 0.97) p = de(NUMEROS);
      else p = de(ENORMES);
      if (j === 0 && azar() < 0.5) p = p[0]?.toUpperCase() + p.slice(1);
      if (azar() < 0.05) p = `—${p}`;
      else if (azar() < 0.03) p = `«${p}`;
      if (!funcional) {
        const s = azar();
        if (s < 0.14) p += ",";
        else if (s < 0.22) p += ".";
        else if (s < 0.24) p += "?";
        else if (s < 0.26) p += "!";
        else if (s < 0.28) p += "…";
        else if (s < 0.31) p += ":";
        else if (s < 0.33) p += ";";
        else if (s < 0.35) p += "»";
        else if (s < 0.36) p += "».";
        else if (s < 0.37) p += "—";
      }
      palabras.push(p);
    }
    let texto = azar() < 0.2 ? de(SEPARADORES) : "";
    palabras.forEach((p, k) => {
      texto += (k > 0 ? de(SEPARADORES) : "") + p;
    });
    if (azar() < 0.2) texto += de(SEPARADORES);
    parrafos.push(texto);
  }
  return parrafos;
}

const SEMILLAS = Array.from({ length: 80 }, (_, i) => 1000 + i * 7919);

/** Todos los textos con los que se comprueban las propiedades. */
const CORPUS: { nombre: string; parrafos: string[] }[] = [
  { nombre: "el cuento de Mateo", parrafos: CUENTO },
  ...OTROS_TEXTOS.map((parrafos, i) => ({ nombre: `texto fijo ${i + 1}`, parrafos })),
  { nombre: "solo palabras funcionales", parrafos: ["de la con el y la que se en un por a los"] },
  ...SEMILLAS.map((s) => ({ nombre: `al azar (semilla ${s})`, parrafos: textoAlAzar(s) })),
];

/** Para cada palabra del texto, el índice de su párrafo de origen. */
function palabrasConParrafo(parrafos: string[]) {
  return parrafos.flatMap((t, i) => palabrasDe(t).map((p) => ({ p, parrafo: i })));
}

/**
 * Comprueba las propiedades de la sección 2.2 y devuelve la lista de fallas (vacía si todo bien).
 * «Imposible evitar» terminar en palabra funcional se define así: el grupo termina en una frontera
 * dura (o es el último de su párrafo), o no hay forma de juntar las funcionales del final con la
 * siguiente palabra de contenido: la siguiente está pasada una frontera dura (o empieza con raya),
 * no existe, es pesada (regla 5) o el tramo «funcionales + esa palabra» supera N + 0,5 de peso o
 * el tope de caracteres. También se admite el final que pide la regla 8 (D-41): una palabra de
 * contenido que se llevó funcionales del grupo siguiente (ver `formaDeRegla8`).
 * Además exige la regla 8: una palabra de contenido sola no se queda así si podía llevarse la
 * primera funcional del grupo siguiente (ver `regla8Pendiente`).
 */
function fallasDeAgrupacion(
  parrafos: string[],
  salto: Salto,
  grupos: Grupo[],
  esFuncional: EsFuncional,
): string[] {
  const fallas: string[] = [];
  const origen = palabrasConParrafo(parrafos);
  const todas = grupos.flatMap((g) => g.palabras);
  if (JSON.stringify(todas) !== JSON.stringify(origen.map((o) => o.p))) {
    fallas.push("las palabras no aparecen todas, una sola vez y en orden");
    return fallas;
  }
  const hayVacios = parrafos.some((t) => palabrasDe(t).length === 0);
  let k = 0;
  const parrafoDe: number[] = []; // párrafo de origen de cada grupo
  const inicioDe: number[] = []; // posición (en `origen`) de la primera palabra de cada grupo
  grupos.forEach((g, i) => {
    const nombre = `grupo ${i} «${g.texto}»`;
    if (g.indice !== i) fallas.push(`${nombre}: indice ${g.indice}, se esperaba ${i}`);
    if (g.palabras.length === 0) fallas.push(`${nombre}: no tiene palabras`);
    if (g.texto !== g.palabras.join(" "))
      fallas.push(`${nombre}: el texto no es las palabras unidas por un espacio`);
    const peso = g.palabras.reduce((s, p) => s + pesoEsperado(p), 0);
    if (Math.abs(g.peso - peso) > 1e-9)
      fallas.push(`${nombre}: peso ${g.peso}, se esperaba ${peso}`);
    const ps = new Set(g.palabras.map((_, j) => origen[k + j]?.parrafo));
    if (ps.size !== 1) fallas.push(`${nombre}: cruza un cambio de párrafo`);
    parrafoDe.push(origen[k]?.parrafo ?? -1);
    inicioDe.push(k);
    k += g.palabras.length;
    if (g.palabras.length > 1 && g.texto.length > TOPE[salto])
      fallas.push(`${nombre}: ${g.texto.length} caracteres, supera el tope ${TOPE[salto]}`);
    if (g.palabras.length > 1 && g.peso > salto + 0.5 + 1e-9)
      fallas.push(`${nombre}: peso ${g.peso}, supera N + 0,5 = ${salto + 0.5}`);
    g.palabras.forEach((p, j) => {
      if (g.palabras.length > 1 && (pesoEsperado(p) >= salto || p.length > TOPE[salto]))
        fallas.push(`${nombre}: «${p}» es pesada o más larga que el tope y debía ir sola`);
      if (j < g.palabras.length - 1 && terminaEnDura(p))
        fallas.push(`${nombre}: cruza la frontera dura de «${p}»`);
      if (j > 0 && empiezaConRaya(p)) fallas.push(`${nombre}: la raya de «${p}» no inicia grupo`);
    });
  });
  // Párrafo de cada grupo: el mismo número para un mismo párrafo, creciente.
  grupos.forEach((g, i) => {
    if (i === 0) return;
    const antes = grupos[i - 1] as Grupo;
    const mismo = parrafoDe[i] === parrafoDe[i - 1];
    if (mismo && g.parrafo !== antes.parrafo)
      fallas.push(`grupo ${i}: el campo parrafo cambia dentro de un mismo párrafo`);
    if (!mismo && !(g.parrafo > antes.parrafo))
      fallas.push(`grupo ${i}: el campo parrafo no avanza al cambiar de párrafo`);
  });
  if (!hayVacios)
    grupos.forEach((g, i) => {
      if (g.parrafo !== parrafoDe[i])
        fallas.push(`grupo ${i}: parrafo ${g.parrafo}, se esperaba ${parrafoDe[i]}`);
    });
  // Banderas.
  grupos.forEach((g, i) => {
    const ultimo = g.palabras[g.palabras.length - 1] ?? "";
    const ultimoDelParrafo = i === grupos.length - 1 || parrafoDe[i + 1] !== parrafoDe[i];
    if (g.finDeParrafo !== ultimoDelParrafo)
      fallas.push(`grupo ${i} «${g.texto}»: finDeParrafo debería ser ${ultimoDelParrafo}`);
    if (terminaOracion(ultimo) && !g.finDeOracion)
      fallas.push(`grupo ${i} «${g.texto}»: termina una oración y finDeOracion es false`);
    if (!terminaOracion(ultimo) && !ultimoDelParrafo && g.finDeOracion)
      fallas.push(`grupo ${i} «${g.texto}»: finDeOracion es true sin fin de oración`);
    if (/,$/u.test(ultimo) && !g.fronteraBlanda)
      fallas.push(`grupo ${i} «${g.texto}»: termina en coma y fronteraBlanda es false`);
  });
  // Palabra funcional al final, salvo imposible o regla 8.
  grupos.forEach((g, i) => {
    const ultimo = g.palabras[g.palabras.length - 1] ?? "";
    if (!esFuncional(ultimo) || terminaEnDura(ultimo) || g.finDeParrafo) return;
    if (formaDeRegla8(g, grupos[i + 1], salto, esFuncional)) return;
    // Funcionales seguidas al final del grupo.
    let desde = g.palabras.length - 1;
    while (
      desde > 0 &&
      esFuncional(g.palabras[desde - 1] ?? "") &&
      !terminaEnDura(g.palabras[desde - 1] ?? "")
    )
      desde--;
    const tramo = g.palabras.slice(desde);
    let pos = (inicioDe[i] ?? 0) + g.palabras.length;
    let posible = false;
    while (pos < origen.length && origen[pos]?.parrafo === parrafoDe[i]) {
      const p = origen[pos]?.p ?? "";
      if (empiezaConRaya(p)) break;
      tramo.push(p);
      if (!esFuncional(p)) {
        const peso = tramo.reduce((s, x) => s + pesoEsperado(x), 0);
        posible =
          pesoEsperado(p) < salto && peso <= salto + 0.5 && tramo.join(" ").length <= TOPE[salto];
        break;
      }
      if (terminaEnDura(p)) break;
      pos++;
    }
    if (posible)
      fallas.push(
        `grupo ${i} «${g.texto}»: termina en palabra funcional y se podía evitar («${tramo.join(" ")}» cabe en un grupo)`,
      );
  });
  // Regla 8: ninguna palabra de contenido sola que podía llevarse funcionales del grupo siguiente.
  grupos.forEach((g, i) => {
    const siguiente = grupos[i + 1];
    if (
      siguiente &&
      siguiente.parrafo === g.parrafo &&
      regla8Pendiente(g, siguiente, salto, esFuncional)
    )
      fallas.push(
        `grupo ${i} «${g.texto}»: palabra de contenido sola; la regla 8 debía llevarse «${siguiente.palabras[0]}» de «${siguiente.texto}»`,
      );
  });
  return fallas;
}

/** La palabra puede ser la palabra de contenido de la regla 8: no funcional, no pesada, sin signo final. */
const contenidoDeRegla8 = (p: string, salto: Salto, esFuncional: EsFuncional) =>
  !esFuncional(p) && pesoEsperado(p) < salto && p.length <= TOPE[salto] && sinPuntuacionFinal(p);

/**
 * Un grupo que termina en funcional por la regla 8: una palabra de contenido seguida solo de
 * funcionales (la primera no es una conjunción o relativo de la regla 3), sin pasar de N ni del tope,
 * y que deja al menos una funcional al grupo siguiente o cierra en una funcional con coma.
 */
function formaDeRegla8(
  g: Grupo,
  siguiente: Grupo | undefined,
  salto: Salto,
  esFuncional: EsFuncional,
): boolean {
  const [primera, segunda] = g.palabras;
  if (!primera || !segunda || !contenidoDeRegla8(primera, salto, esFuncional)) return false;
  if (ANTES_DE_CERRAR_DOC.has(nucleo(segunda)) || empiezaConRaya(segunda)) return false;
  const resto = g.palabras.slice(1);
  if (!resto.every((p) => esFuncional(p))) return false;
  // Si se llevó una funcional con coma, ahí cerró: la coma solo puede ir en la última.
  if (g.palabras.slice(0, -1).some((p) => p.endsWith(","))) return false;
  if (g.peso > salto + 1e-9 || g.texto.length > TOPE[salto]) return false;
  const ultimo = g.palabras[g.palabras.length - 1] ?? "";
  if (ultimo.endsWith(",")) return true;
  return !!siguiente && siguiente.parrafo === g.parrafo && esFuncional(siguiente.palabras[0] ?? "");
}

/**
 * La regla 8 debía actuar y no actuó: `g` es una palabra de contenido sola y el grupo siguiente (del
 * mismo párrafo) empieza con una funcional que no es conjunción ni raya, que cabe con ella sin pasar
 * de N ni del tope, y que se puede llevar dejando otra funcional (o porque termina en coma).
 */
function regla8Pendiente(g: Grupo, h: Grupo, salto: Salto, esFuncional: EsFuncional): boolean {
  const c = g.palabras[0] ?? "";
  if (g.palabras.length !== 1 || !contenidoDeRegla8(c, salto, esFuncional)) return false;
  const [f, despues] = h.palabras;
  if (!f || !esFuncional(f) || CONJUNCIONES_AMPLIAS.has(nucleo(f)) || empiezaConRaya(f))
    return false;
  if (terminaEnDura(f)) return false;
  const dejaUna = f.endsWith(",") || (!!despues && esFuncional(despues));
  if (!dejaUna) return false;
  // Tolerancia con la regla 7: no se exige si el resto quedaría como una palabra suelta de cierre.
  if (!f.endsWith(",") && h.palabras.length === 2 && terminaOracion(despues ?? "")) return false;
  return pesoEsperado(c) + pesoEsperado(f) <= salto && `${c} ${f}`.length <= TOPE[salto];
}

const textos = (gs: Grupo[]) => gs.map((g) => g.texto);

// ---------------------------------------------------------------------------------------------
// Peso de palabra (sección 2.1)
// ---------------------------------------------------------------------------------------------

describe("pesoDePalabra: por letras y números, sin contar la puntuación", () => {
  it.each([
    ["a", 0.5],
    ["sol", 0.5],
    ["año", 0.5],
    ["luna", 1],
    ["niño", 1],
    ["árbol", 1],
    ["pingüino", 1],
    ["cuaderno", 1],
    ["mariposas", 1.5],
    ["zapatillas", 1.5],
    ["exactamente", 1.5],
    ["electricidad", 2],
    ["responsabilidad", 2],
    ["anticonstitucionalisimamente", 2],
  ])("«%s» pesa %s", (palabra, peso) => {
    expect(pesoDePalabra(palabra)).toBe(peso);
  });

  it.each([
    ["cabeza:", 1],
    ["Mateo,", 1],
    ["vez.", 0.5],
    ["—No", 0.5],
    ["—susurró", 1],
    ["«Si", 0.5],
    ["termina».", 1],
    ["estrellas—.", 1.5],
    ["¿Qué?", 0.5],
    ["¡Ya!", 0.5],
    ["mañana…", 1],
    ["(dijo)", 1],
  ])("«%s» pesa %s (la puntuación no cuenta)", (palabra, peso) => {
    expect(pesoDePalabra(palabra)).toBe(peso);
  });

  it.each([
    ["3:17", 0.5],
    ["3:17,", 0.5],
    ["12:30", 1],
    ["2026", 1],
    ["7", 0.5],
  ])("el número «%s» pesa %s (cuentan las cifras, no los dos puntos)", (palabra, peso) => {
    expect(pesoDePalabra(palabra)).toBe(peso);
  });

  it("las mayúsculas pesan igual que las minúsculas", () => {
    expect(pesoDePalabra("ÁRBOL")).toBe(pesoDePalabra("árbol"));
    expect(pesoDePalabra("Ñandú")).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// Agrupación: referencia (sección 2.2)
// ---------------------------------------------------------------------------------------------

describe("agrupar: ejemplo de referencia de la sección 2.2", () => {
  it("la primera oración del cuento con salto 2 da exactamente el ejemplo", () => {
    expect(textos(agrupar([PRIMERA_ORACION], 2))).toEqual(REFERENCIA_SALTO_2);
  });

  it("el cuento completo con salto 2 empieza con el ejemplo de referencia", () => {
    const gs = agrupar(CUENTO, 2);
    expect(textos(gs).slice(0, REFERENCIA_SALTO_2.length)).toEqual(REFERENCIA_SALTO_2);
    // Después del ejemplo empieza la segunda oración en un grupo nuevo.
    expect(gs[REFERENCIA_SALTO_2.length]?.palabras[0]).toBe("Pero");
  });

  it("los campos de cada grupo de la referencia son coherentes", () => {
    const gs = agrupar([PRIMERA_ORACION], 2);
    expect(gs.map((g) => g.indice)).toEqual(gs.map((_, i) => i));
    expect(gs.map((g) => g.peso)).toEqual([2, 1.5, 2.5, 1.5, 2, 1.5, 1.5, 1.5, 2, 1.5, 1, 1.5]);
    expect(gs.every((g) => g.parrafo === 0)).toBe(true);
    expect(gs.map((g) => g.finDeOracion)).toEqual(gs.map((_, i) => i === gs.length - 1));
    expect(gs.map((g) => g.finDeParrafo)).toEqual(gs.map((_, i) => i === gs.length - 1));
    expect(gs[2]?.palabras).toEqual(["con", "las", "zapatillas"]);
    expect(gs[5]?.palabras).toEqual(["idea", "en"]);
    expect(gs[6]?.palabras).toEqual(["la", "cabeza:"]);
  });

  it("frontera blanda: «empapadas» va antes de «y»; los grupos sin coma ni conjunción después no lo son", () => {
    const gs = agrupar([PRIMERA_ORACION], 2);
    expect(gs[3]?.texto).toBe("empapadas");
    expect(gs[3]?.fronteraBlanda).toBe(true);
    // Mateo llegó | al colegio | con las zapatillas | y una sola | idea en | el reloj | de la plaza | se había | detenido
    for (const i of [0, 1, 2, 4, 5, 7, 8, 9, 10])
      expect(gs[i]?.fronteraBlanda, gs[i]?.texto).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
// Regla 8 (D-41): sin palabra de contenido suelta si puede llevarse a sus vecinas
// ---------------------------------------------------------------------------------------------

/** Salida de los saltos 3 y 4 con las reglas 1 a 7 (aprobada a ojo por Edson); la regla 8 no la cambia. */
const CUENTO_SALTO_3 = [
  "Mateo llegó al colegio",
  "con las zapatillas",
  "empapadas y una sola",
  "idea en la cabeza:",
  "el reloj de la plaza",
  "se había detenido",
  "otra vez.",
  "Pero esta vez",
  "era distinto.",
  "Las manecillas",
  "marcaban las 3:17,",
  "la misma hora",
  "en que, hacía",
  "exactamente un año,",
  "la biblioteca",
  "del barrio se había",
  "quedado sin su libro",
  "más antiguo.",
  "—No es casualidad",
  "—susurró Lucía,",
  "su mejor amiga,",
  "mientras sacaba",
  "una libreta",
  "con la tapa llena",
  "de estrellas—.",
  "Alguien quiere",
  "que lo notemos.",
  "Los dos cruzaron",
  "la plaza corriendo.",
  "Al pie del reloj,",
  "medio escondido",
  "entre las hojas",
  "mojadas, brillaba",
  "un sobre pequeño.",
  "No tenía remitente.",
  "Solo una frase",
  "escrita con tinta",
  "plateada:",
  "«Si buscas",
  "la respuesta,",
  "mira donde el tiempo",
  "termina».",
  "Mateo y Lucía",
  "se miraron.",
  "Arriba, el reloj dio",
  "un chasquido,",
  "como si respirara.",
];
const CUENTO_SALTO_4 = [
  "Mateo llegó al colegio",
  "con las zapatillas",
  "empapadas y una sola",
  "idea en la cabeza:",
  "el reloj de la plaza",
  "se había detenido",
  "otra vez.",
  "Pero esta vez",
  "era distinto.",
  "Las manecillas marcaban",
  "las 3:17,",
  "la misma hora",
  "en que, hacía exactamente",
  "un año,",
  "la biblioteca del barrio",
  "se había quedado",
  "sin su libro más antiguo.",
  "—No es casualidad",
  "—susurró Lucía,",
  "su mejor amiga,",
  "mientras sacaba",
  "una libreta con la tapa",
  "llena de estrellas—.",
  "Alguien quiere",
  "que lo notemos.",
  "Los dos cruzaron la plaza",
  "corriendo.",
  "Al pie del reloj,",
  "medio escondido",
  "entre las hojas mojadas,",
  "brillaba un sobre pequeño.",
  "No tenía remitente.",
  "Solo una frase escrita",
  "con tinta plateada:",
  "«Si buscas la respuesta,",
  "mira donde el tiempo",
  "termina».",
  "Mateo y Lucía se miraron.",
  "Arriba, el reloj dio",
  "un chasquido,",
  "como si respirara.",
];

/** Los grupos `tramo` aparecen seguidos en `lista`. */
function contieneSeguidos(lista: string[], tramo: string[]): boolean {
  return lista.some((_, i) => tramo.every((t, j) => lista[i + j] === t));
}

describe("agrupar: regla 8 en el texto de Mateo (salto 2)", () => {
  const gs = textos(agrupar(CUENTO, 2));
  it.each([
    [["y una sola", "idea en", "la cabeza:"]],
    [["la misma", "hora en que,", "hacía", "exactamente", "un año,"]],
    [["quedado sin", "su libro", "más antiguo."]],
    [["mira donde", "el tiempo", "termina»."]],
    [["con las zapatillas", "empapadas", "y una sola"]],
  ])("aparece %j", (tramo) => {
    expect(gs.join(" | ")).toContain(tramo.join(" | "));
    expect(contieneSeguidos(gs, tramo)).toBe(true);
  });

  it("los saltos 3 y 4 no cambian respecto de las reglas 1 a 7", () => {
    expect(textos(agrupar(CUENTO, 3))).toEqual(CUENTO_SALTO_3);
    expect(textos(agrupar(CUENTO, 4))).toEqual(CUENTO_SALTO_4);
  });
});

describe("agrupar: regla 8 con casos armados a mano (salto 2)", () => {
  it("se lleva la funcional con que empieza el grupo siguiente", () => {
    expect(textos(agrupar(["Mateo llegó tarde en la noche."], 2))).toEqual([
      "Mateo llegó",
      "tarde en",
      "la noche.",
    ]);
  });

  it("deja al menos una funcional con la palabra de contenido que sigue", () => {
    // «lejos desde» pesa 2: cabe, pero «la» se queda con «ventana.».
    expect(textos(agrupar(["Ana miró lejos desde la ventana."], 2))).toEqual([
      "Ana miró",
      "lejos desde",
      "la ventana.",
    ]);
    // Una sola funcional antes de la palabra de contenido: no se lleva nada.
    expect(textos(agrupar(["Mateo llegó tarde la madrugada."], 2))).toEqual([
      "Mateo llegó",
      "tarde",
      "la madrugada.",
    ]);
  });

  it("se lleva las funcionales hasta la que termina en coma, y ahí cierra", () => {
    const gs = textos(agrupar(["Vimos la misma hora en que, hacía un año, todo empezó."], 2));
    expect(gs).toContain("hora en que,");
    expect(gs[0]).toBe("Vimos la misma");
    const g = agrupar(["Vimos la misma hora en que, hacía un año, todo empezó."], 2).find(
      (x) => x.texto === "hora en que,",
    );
    expect(g?.fronteraBlanda).toBe(true);
  });

  it("después de llevarse la funcional con coma no se lleva nada más", () => {
    expect(textos(agrupar(["Mateo llegó tarde en, de la noche, a casa."], 2))).toEqual([
      "Mateo llegó",
      "tarde en,",
      "de la noche,",
      "a casa.",
    ]);
  });

  it("no se lleva una conjunción o relativo de la regla 3 («y», «pero», «que»)", () => {
    expect(textos(agrupar(["Mateo llegó tarde y con frío."], 2))).toEqual([
      "Mateo llegó",
      "tarde",
      "y con frío.",
    ]);
    expect(textos(agrupar(["Lucía corrió rápido pero sin ganas."], 2))).toEqual([
      "Lucía corrió",
      "rápido",
      "pero sin ganas.",
    ]);
  });

  it("no se lleva nada si el grupo siguiente empieza con raya", () => {
    const gs = agrupar(["Mateo llegó tarde —de la mano— al colegio."], 2);
    const t = textos(gs);
    expect(t[1]).toBe("tarde");
    expect(gs[2]?.palabras[0]).toBe("—de");
  });

  it("no pasa de N (sin el margen de 0,5): «mariposas desde» pesaría 2,5", () => {
    const gs = textos(agrupar(["Lucía guardaba mariposas desde la ventana."], 2));
    expect(gs).toContain("mariposas");
    expect(gs.some((g) => g.startsWith("mariposas "))).toBe(false);
  });

  it("no se aplica a una palabra con puntuación final ni a una palabra pesada", () => {
    expect(textos(agrupar(["Mateo llegó tarde, en la noche."], 2))).toEqual([
      "Mateo llegó",
      "tarde,",
      "en la noche.",
    ]);
    const gs = textos(agrupar(["Vimos electricidad en la casa."], 2));
    expect(gs).toContain("electricidad");
  });

  it("no cruza párrafos", () => {
    const gs = agrupar(["Mateo llegó tarde", "en la noche."], 2);
    expect(gs.filter((g) => g.parrafo === 0).map((g) => g.texto)).toEqual(["Mateo llegó", "tarde"]);
    expect(gs.filter((g) => g.parrafo === 1).map((g) => g.texto)).toEqual(["en la noche."]);
  });

  it.each(SALTOS)(
    "salto %s: los grupos de la regla 8 respetan N y el tope en todo el corpus",
    (salto) => {
      const { es } = cargarFuncionales();
      for (const { parrafos } of CORPUS) {
        const gs = agrupar(parrafos, salto);
        for (const [i, g] of gs.entries()) {
          if (!formaDeRegla8(g, gs[i + 1], salto, es)) continue;
          expect(g.peso, g.texto).toBeLessThanOrEqual(salto);
          expect(g.texto.length, g.texto).toBeLessThanOrEqual(TOPE[salto]);
        }
      }
    },
  );
});

// ---------------------------------------------------------------------------------------------
// Agrupación: propiedades con muchos textos y los tres saltos
// ---------------------------------------------------------------------------------------------

describe("agrupar: propiedades para cualquier texto y salto", () => {
  const { es } = cargarFuncionales();
  for (const salto of SALTOS) {
    it.each(CORPUS)(`salto ${salto}: $nombre`, ({ parrafos }) => {
      const gs = agrupar(parrafos, salto);
      expect(fallasDeAgrupacion(parrafos, salto, gs, es)).toEqual([]);
    });
  }

  it("el generador de textos al azar produce los casos que interesan", () => {
    // Autocomprobación de la prueba: si el generador cambia, que siga cubriendo lo difícil.
    const todo = SEMILLAS.flatMap((s) => textoAlAzar(s)).join(" ");
    for (const marca of ["—", "«", "»", "…", ":", ";", "?", "!", ",", "3:17", ...ENORMES])
      expect(todo, marca).toContain(marca);
    expect(SEMILLAS.some((s) => textoAlAzar(s).some((t) => palabrasDe(t).length === 0))).toBe(true);
    expect(textoAlAzar(1234)).toEqual(textoAlAzar(1234));
  });

  it("es determinista y no modifica los párrafos recibidos", () => {
    for (const salto of SALTOS) {
      const copia = [...CUENTO];
      expect(agrupar(copia, salto)).toEqual(agrupar(CUENTO, salto));
      expect(copia).toEqual(CUENTO);
    }
  });

  it("con más salto, los grupos no son más que con menos salto (el cuento)", () => {
    const n = SALTOS.map((s) => agrupar(CUENTO, s).length);
    expect(n[0]).toBeGreaterThan(n[2] as number);
    expect(n[1]).toBeGreaterThanOrEqual(n[2] as number);
  });
});

// ---------------------------------------------------------------------------------------------
// Agrupación: reglas puntuales
// ---------------------------------------------------------------------------------------------

describe("agrupar: palabra pesada o más larga que el tope", () => {
  it("con salto 2, una palabra de 12 letras o más (peso 2) forma un grupo sola", () => {
    const gs = agrupar(["La electricidad llegó tarde al pueblo."], 2);
    expect(textos(gs)).toContain("electricidad");
    const gs2 = agrupar(["Fue extraordinario verlo."], 2);
    expect(textos(gs2)).toContain("extraordinario");
  });

  it.each(SALTOS)("salto %s: una palabra más larga que el tope queda sola", (salto) => {
    const palabra = "anticonstitucionalisimamente"; // 28 letras, más que 18, 22 y 26
    const gs = agrupar([`Eso es ${palabra} raro.`], salto);
    const g = gs.find((x) => x.palabras.includes(palabra));
    expect(g?.palabras).toEqual([palabra]);
    expect(gs.flatMap((x) => x.palabras)).toEqual(["Eso", "es", palabra, "raro."]);
  });

  it("una palabra con puntuación que supera el tope también queda sola, con su puntuación", () => {
    const gs = agrupar(["Dijo: «supercalifragilisticoespialidoso»."], 2);
    expect(gs.map((g) => g.palabras)).toEqual([["Dijo:"], ["«supercalifragilisticoespialidoso»."]]);
  });
});

describe("agrupar: sin palabra suelta al final de la oración (regla 7)", () => {
  it("si cabe, la última palabra se une al grupo anterior", () => {
    expect(textos(agrupar(["Sí, claro."], 2))).toEqual(["Sí, claro."]);
    expect(textos(agrupar(["Corre, salta."], 2))).toEqual(["Corre, salta."]);
  });

  it("si no cabe, se reequilibra pasando una palabra (como «detenido | otra vez.»)", () => {
    expect(textos(agrupar(["Ana pinta casas viejas hoy."], 2))).toEqual([
      "Ana pinta",
      "casas",
      "viejas hoy.",
    ]);
  });

  it("el reequilibrio no deja una palabra funcional al final del grupo anterior", () => {
    // Pasar «puerta» dejaría «la» colgando: se queda «la puerta | despacio.».
    expect(textos(agrupar(["Lucía abrió la puerta despacio."], 2))).toEqual([
      "Lucía abrió",
      "la puerta",
      "despacio.",
    ]);
  });

  it("una oración de una sola palabra («Sí.») se acepta tal cual (regla 6)", () => {
    expect(textos(agrupar(["Sí. No."], 2))).toEqual(["Sí.", "No."]);
  });
});

describe("agrupar: puntuación, diálogo, comillas y horas", () => {
  it("cada grupo conserva la puntuación original y el texto es fiel al párrafo", () => {
    for (const salto of SALTOS) {
      const gs = agrupar(CUENTO, salto);
      CUENTO.forEach((parrafo, i) => {
        const unido = gs
          .filter((g) => g.parrafo === i)
          .map((g) => g.texto)
          .join(" ");
        expect(unido).toBe(palabrasDe(parrafo).join(" "));
      });
    }
  });

  it.each(SALTOS)(
    "salto %s: «3:17,» queda entera en un grupo (sus dos puntos no son frontera)",
    (salto) => {
      const gs = agrupar(CUENTO, salto);
      const g = gs.find((x) => x.palabras.includes("3:17,"));
      expect(g).toBeDefined();
      // «las 3:17,» no se separa: el dos puntos de la hora no cierra el grupo.
      expect(g?.palabras.indexOf("3:17,")).toBeGreaterThan(0);
    },
  );

  it.each(SALTOS)("salto %s: el diálogo empieza grupo con «—No» y con «—susurró»", (salto) => {
    const gs = agrupar(CUENTO, salto);
    const del2 = gs.filter((g) => g.parrafo === 1);
    expect(del2[0]?.palabras[0]).toBe("—No");
    expect(gs.some((g) => g.palabras[0] === "—susurró")).toBe(true);
    // El párrafo de diálogo termina en «notemos.» y «estrellas—.» cierra oración.
    expect(gs.find((g) => g.palabras.includes("estrellas—."))?.finDeOracion).toBe(true);
  });

  it.each(SALTOS)("salto %s: dos puntos y punto y coma cierran grupo", (salto) => {
    const gs = agrupar(["El tren llegó tarde: había nieve; nadie se quejó."], salto);
    const cierres = gs.map((g) => g.palabras[g.palabras.length - 1]);
    expect(cierres).toContain("tarde:");
    expect(cierres).toContain("nieve;");
  });

  it.each(SALTOS)("salto %s: comillas angulares y puntos suspensivos se conservan", (salto) => {
    const gs = agrupar(
      ["«Si buscas la respuesta, mira donde el tiempo termina». Esperó… Nada."],
      salto,
    );
    expect(gs[0]?.palabras[0]).toBe("«Si");
    expect(gs.map((g) => g.palabras[g.palabras.length - 1])).toContain("termina».");
    expect(gs.map((g) => g.palabras[g.palabras.length - 1])).toContain("Esperó…");
    expect(gs.find((g) => g.palabras.includes("Esperó…"))?.finDeOracion).toBe(true);
  });

  it("un grupo que termina en coma es frontera blanda", () => {
    const gs = agrupar(CUENTO, 2);
    const conComa = gs.filter((g) => g.texto.endsWith(","));
    expect(conComa.length).toBeGreaterThan(0);
    for (const g of conComa) expect(g.fronteraBlanda, g.texto).toBe(true);
  });
});

describe("agrupar: casos borde", () => {
  it.each(SALTOS)("salto %s: texto de una sola palabra", (salto) => {
    expect(agrupar(["Hola"], salto)).toEqual([
      {
        indice: 0,
        palabras: ["Hola"],
        texto: "Hola",
        peso: 1,
        parrafo: 0,
        finDeOracion: expect.any(Boolean),
        finDeParrafo: true,
        fronteraBlanda: expect.any(Boolean),
      },
    ]);
  });

  it.each(SALTOS)("salto %s: sin texto o solo con espacios no hay grupos", (salto) => {
    expect(agrupar([], salto)).toEqual([]);
    expect(agrupar([""], salto)).toEqual([]);
    expect(agrupar(["   \n\t  ", ""], salto)).toEqual([]);
  });

  it.each(SALTOS)("salto %s: un párrafo vacío no crea grupos ni junta los vecinos", (salto) => {
    const parrafos = ["Uno dos.", "", "Tres cuatro."];
    const gs = agrupar(parrafos, salto);
    expect(gs.flatMap((g) => g.palabras)).toEqual(["Uno", "dos.", "Tres", "cuatro."]);
    expect(gs.every((g) => g.palabras.length > 0)).toBe(true);
    const primero = gs.filter((g) => g.palabras.includes("dos."))[0] as Grupo;
    const segundo = gs.filter((g) => g.palabras.includes("Tres"))[0] as Grupo;
    expect(primero).not.toBe(segundo);
    expect(primero.finDeParrafo).toBe(true);
    expect(segundo.parrafo).toBeGreaterThan(primero.parrafo);
  });

  it.each(SALTOS)(
    "salto %s: muchos espacios y saltos de línea seguidos no cambian nada",
    (salto) => {
      const sucio = [
        "  Mateo   llegó\n\n al   colegio\t\tcon  las zapatillas  ",
        "\n Pero   no.  ",
      ];
      const limpio = ["Mateo llegó al colegio con las zapatillas", "Pero no."];
      expect(textos(agrupar(sucio, salto))).toEqual(textos(agrupar(limpio, salto)));
      for (const g of agrupar(sucio, salto)) expect(g.texto).not.toMatch(/\s{2}|^\s|\s$|\n|\t/);
    },
  );

  it.each(SALTOS)(
    "salto %s: un texto solo de palabras funcionales se agrupa sin perder palabras",
    (salto) => {
      const parrafo = "de la con el y la que se en un por a los";
      const gs = agrupar([parrafo], salto);
      expect(gs.flatMap((g) => g.palabras)).toEqual(palabrasDe(parrafo));
      for (const g of gs) {
        expect(g.texto.length).toBeLessThanOrEqual(TOPE[salto]);
        expect(g.peso).toBeLessThanOrEqual(salto + 0.5);
      }
    },
  );
});

describe("palabras funcionales: lista cerrada", () => {
  const { lista, es } = cargarFuncionales();

  it("es una lista cerrada de unas 60 palabras", () => {
    expect(lista).not.toBeNull();
    expect(lista?.size ?? 0).toBeGreaterThanOrEqual(40);
    expect(lista?.size ?? 0).toBeLessThanOrEqual(100);
  });

  it.each([
    "el",
    "la",
    "los",
    "las",
    "un",
    "una",
    "de",
    "del",
    "al",
    "a",
    "en",
    "con",
    "por",
    "para",
    "sin",
    "y",
    "o",
    "que",
    "pero",
    "se",
    "me",
    "te",
    "lo",
    "le",
    "su",
    "sus",
    "mi",
    "tu",
  ])("incluye «%s»", (p) => {
    expect(es(p)).toBe(true);
  });

  it("no depende de mayúsculas ni de la puntuación pegada", () => {
    expect(es("De")).toBe(true);
    expect(es("Y")).toBe(true);
  });

  it.each(["Mateo", "reloj", "sola", "idea", "otra", "había", "detenido", "plaza", "vez"])(
    "no incluye «%s» (palabra de contenido del ejemplo)",
    (p) => {
      expect(es(p)).toBe(false);
    },
  );
});

// ---------------------------------------------------------------------------------------------
// Renglones (sección 2.4)
// ---------------------------------------------------------------------------------------------

/** Arma grupos a mano para probar la composición sin depender de `agrupar`. */
function armarGrupos(
  lista: { texto: string; parrafo?: number; oracion?: boolean; blanda?: boolean }[],
): Grupo[] {
  return lista.map((g, i) => {
    const parrafo = g.parrafo ?? 0;
    const siguiente = lista[i + 1];
    const palabras = g.texto.split(" ");
    return {
      indice: i,
      palabras,
      texto: g.texto,
      peso: palabras.reduce((s, p) => s + pesoEsperado(p), 0),
      parrafo,
      finDeOracion: g.oracion ?? /[.?!…]$/u.test(g.texto),
      finDeParrafo: !siguiente || (siguiente.parrafo ?? 0) !== parrafo,
      fronteraBlanda: g.blanda ?? g.texto.endsWith(","),
    };
  });
}

function fallasDeRenglones(grupos: Grupo[], rs: Renglon[], R: number): string[] {
  const fallas: string[] = [];
  const indices = rs.flatMap((r) => r.grupos);
  if (JSON.stringify(indices) !== JSON.stringify(grupos.map((g) => g.indice)))
    fallas.push("los grupos no están todos, enteros, una vez y en orden");
  rs.forEach((r, i) => {
    const nombre = `renglón ${i} «${r.texto}»`;
    const gs = r.grupos.map((n) => grupos[n] as Grupo);
    if (gs.length === 0) fallas.push(`${nombre}: vacío`);
    if (r.texto !== gs.map((g) => g?.texto).join(" "))
      fallas.push(`${nombre}: el texto no es la unión de sus grupos`);
    if (r.largo !== r.texto.length) fallas.push(`${nombre}: largo ${r.largo} ≠ ${r.texto.length}`);
    const unGrupoGrande = gs.length === 1 && (gs[0]?.texto.length ?? 0) > R;
    if (r.largo > R && !unGrupoGrande)
      fallas.push(`${nombre}: ${r.largo} caracteres, supera R = ${R}`);
    if (new Set(gs.map((g) => g?.parrafo)).size > 1) fallas.push(`${nombre}: junta dos párrafos`);
  });
  const palabras = rs.flatMap((r) => r.texto.split(" "));
  if (JSON.stringify(palabras) !== JSON.stringify(grupos.flatMap((g) => g.palabras)))
    fallas.push("la unión de los renglones no reproduce el texto palabra por palabra");
  return fallas;
}

/** Renglones finales de párrafo de menos del 35 % de R que se podían repartir con el anterior. */
function suelosEvitables(grupos: Grupo[], rs: Renglon[], R: number): string[] {
  const fallas: string[] = [];
  rs.forEach((r, i) => {
    const ultimo = grupos[r.grupos[r.grupos.length - 1] as number] as Grupo;
    const anterior = rs[i - 1];
    if (!ultimo.finDeParrafo || !anterior || r.largo >= 0.35 * R) return;
    const primero = grupos[r.grupos[0] as number] as Grupo;
    const previo = grupos[anterior.grupos[anterior.grupos.length - 1] as number] as Grupo;
    if (previo.parrafo !== primero.parrafo || anterior.grupos.length < 2) return;
    const nuevo = previo.texto.length + 1 + r.largo;
    if (nuevo <= R && nuevo >= 0.35 * R)
      fallas.push(`renglón ${i} «${r.texto}» queda suelto y se podía repartir con el anterior`);
  });
  return fallas;
}

describe("componerRenglones: perfiles de renglón", () => {
  it("R es 40, 32 y 26 para letra pequeña, normal y grande", () => {
    expect(CARACTERES_POR_RENGLON).toEqual({ pequena: 40, normal: 32, grande: 26 });
  });

  it("con salto 4 y letra grande, un grupo del tope (26 caracteres) cabe solo en un renglón", () => {
    const gs = armarGrupos([{ texto: "abcdefghijkl mnopqrstuvwx." }, { texto: "Fin." }]);
    expect(gs[0]?.texto.length).toBe(26);
    const rs = componerRenglones(gs, 4, "grande");
    expect(rs[0]?.grupos).toEqual([0]);
    expect(fallasDeRenglones(gs, rs, rEfectivo(4, "grande"))).toEqual([]);
  });
});

describe("componerRenglones: propiedades para cualquier texto, salto y letra", () => {
  for (const salto of SALTOS)
    for (const letra of LETRAS) {
      it.each(CORPUS)(`salto ${salto}, letra ${letra}: $nombre`, ({ parrafos }) => {
        const gs = agrupar(parrafos, salto);
        const copia = structuredClone(gs);
        const rs = componerRenglones(gs, salto, letra);
        expect(componerRenglones(gs, salto, letra)).toEqual(rs);
        expect(gs).toEqual(copia);
        expect(fallasDeRenglones(gs, rs, rEfectivo(salto, letra))).toEqual([]);
      });
    }

  it("cada párrafo del cuento empieza en un renglón nuevo", () => {
    for (const salto of SALTOS)
      for (const letra of LETRAS) {
        const gs = agrupar(CUENTO, salto);
        const rs = componerRenglones(gs, salto, letra);
        const primeros = rs.map((r) => r.texto.split(" ")[0]);
        for (const p of CUENTO) expect(primeros).toContain(palabrasDe(p)[0]);
      }
  });

  it("el cuento no deja renglones sueltos evitables al final de un párrafo", () => {
    for (const salto of SALTOS)
      for (const letra of LETRAS) {
        const gs = agrupar(CUENTO, salto);
        const R = rEfectivo(salto, letra);
        expect(suelosEvitables(gs, componerRenglones(gs, salto, letra), R)).toEqual([]);
      }
  });

  it("los textos fijos no dejan renglones sueltos evitables", () => {
    for (const parrafos of OTROS_TEXTOS)
      for (const salto of SALTOS)
        for (const letra of LETRAS) {
          const gs = agrupar(parrafos, salto);
          const R = rEfectivo(salto, letra);
          expect(suelosEvitables(gs, componerRenglones(gs, salto, letra), R)).toEqual([]);
        }
  });

  it("cambiar la letra cambia la composición del cuento; el texto sigue siendo el mismo", () => {
    const gs = agrupar(CUENTO, 2);
    const p = componerRenglones(gs, 2, "pequena");
    const g = componerRenglones(gs, 2, "grande");
    expect(p.length).toBeLessThan(g.length);
    expect(p.map((r) => r.texto).join(" ")).toBe(g.map((r) => r.texto).join(" "));
  });

  it("sin grupos no hay renglones", () => {
    expect(componerRenglones([], 2, "normal")).toEqual([]);
  });
});

describe("componerRenglones: dónde se cierra cada renglón (casos armados a mano)", () => {
  it("un fin de oración con al menos el 60 % de R cierra el renglón aunque quepa el siguiente", () => {
    // R = 32 (salto 2, normal); «Mateo llegó muy tarde.» = 22 caracteres (69 %).
    const gs = armarGrupos([
      { texto: "Mateo llegó" },
      { texto: "muy tarde." },
      { texto: "Lucía" },
      { texto: "corría por" },
      { texto: "la plaza" },
      { texto: "con su libreta." },
    ]);
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs[0]?.grupos).toEqual([0, 1]);
    expect(rs[0]?.texto).toBe("Mateo llegó muy tarde.");
    expect(fallasDeRenglones(gs, rs, 32)).toEqual([]);
  });

  it("un fin de oración por debajo del 60 % no cierra si el siguiente grupo cabe", () => {
    // «Sí.» = 3 caracteres (9 %): sigue el renglón.
    const gs = armarGrupos([
      { texto: "Sí." },
      { texto: "Mateo llegó" },
      { texto: "muy tarde" },
      { texto: "a la casa" },
      { texto: "de su abuela" },
      { texto: "con el perro." },
    ]);
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs[0]?.grupos.slice(0, 2)).toEqual([0, 1]);
    expect(fallasDeRenglones(gs, rs, 32)).toEqual([]);
  });

  it("el 60 % se cuenta incluido: con R = 40, un renglón de 24 caracteres en fin de oración cierra", () => {
    const gs = armarGrupos([
      { texto: "aaaaaaaaaa" },
      { texto: "bbbbbbbbbbbb." },
      { texto: "cc" },
      { texto: "dddddddddd eeeee" },
      { texto: "ffffffff gggggggg" },
    ]);
    const rs = componerRenglones(gs, 2, "pequena");
    expect(rs[0]?.largo).toBe(24);
    expect(rs[0]?.grupos).toEqual([0, 1]);
  });

  it("una frontera blanda con al menos el 70 % de R cierra el renglón aunque quepa el siguiente", () => {
    // «Los dos cruzaron la plaza,» = 26 caracteres (81 % de 32).
    const gs = armarGrupos([
      { texto: "Los dos cruzaron" },
      { texto: "la plaza," },
      { texto: "muy" },
      { texto: "contentos y" },
      { texto: "con prisa" },
      { texto: "hasta el reloj." },
    ]);
    const rs = componerRenglones(gs, 4, "normal");
    expect(rs[0]?.grupos).toEqual([0, 1]);
    expect(fallasDeRenglones(gs, rs, 32)).toEqual([]);
  });

  it("una frontera blanda por debajo del 70 % no cierra si el siguiente grupo cabe", () => {
    // «Corrieron,» = 10 caracteres (31 %).
    const gs = armarGrupos([
      { texto: "Corrieron," },
      { texto: "los dos" },
      { texto: "por la plaza" },
      { texto: "hasta el viejo" },
      { texto: "reloj de la torre." },
    ]);
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs[0]?.grupos.slice(0, 2)).toEqual([0, 1]);
  });

  it("el 70 % se cuenta incluido: con R = 40, 28 caracteres en frontera blanda cierran", () => {
    const gs = armarGrupos([
      { texto: "aaaaaaaaaaaaa" },
      { texto: "bbbbbbbbbbbbb," },
      { texto: "cc" },
      { texto: "dddddddddd eeeee" },
      { texto: "ffffffff gggggggg." },
    ]);
    const rs = componerRenglones(gs, 2, "pequena");
    expect(rs[0]?.largo).toBe(28);
    expect(rs[0]?.grupos).toEqual([0, 1]);
  });

  it("si no hay fronteras, el renglón se cierra cuando el siguiente grupo ya no cabe", () => {
    const gs = armarGrupos([
      { texto: "aaaaaaaaaa" },
      { texto: "bbbbbbbbbb" },
      { texto: "cccccccccc" },
      { texto: "dddddddddd" },
      { texto: "eeeeeeeeee" },
      { texto: "ffffffffff" },
      { texto: "gggggggggg" },
    ]);
    // 10 + 1 + 10 + 1 + 10 = 32 caben en R = 32; el cuarto ya no.
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs[0]?.grupos).toEqual([0, 1, 2]);
    expect(rs[0]?.largo).toBe(32);
    expect(fallasDeRenglones(gs, rs, 32)).toEqual([]);
  });

  it("un cambio de párrafo siempre cierra el renglón", () => {
    const gs = armarGrupos([
      { texto: "Uno", parrafo: 0 },
      { texto: "Dos", parrafo: 1 },
      { texto: "Tres", parrafo: 2 },
    ]);
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs.map((r) => r.grupos)).toEqual([[0], [1], [2]]);
    expect(rs.map((r) => r.texto)).toEqual(["Uno", "Dos", "Tres"]);
  });

  it("evita un renglón final de párrafo de menos del 35 % repartiendo con el anterior", () => {
    // Sin repartir: «aaa… bbb…» (27) y «cc dd.» (6 < 11,2). Repartiendo: 13 y 20.
    const gs = armarGrupos([
      { texto: "aaaaaaaaaaaaa" },
      { texto: "bbbbbbbbbbbbb" },
      { texto: "cc dd." },
    ]);
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs).toHaveLength(2);
    expect(rs[1]?.largo).toBeGreaterThanOrEqual(0.35 * 32);
    expect(fallasDeRenglones(gs, rs, 32)).toEqual([]);
    expect(suelosEvitables(gs, rs, 32)).toEqual([]);
  });

  it("si no se puede repartir (un solo grupo antes), el renglón corto se acepta", () => {
    const gs = armarGrupos([{ texto: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" }, { texto: "Sí." }]);
    const rs = componerRenglones(gs, 2, "normal");
    expect(rs.map((r) => r.grupos)).toEqual([[0], [1]]);
  });

  it("un grupo más largo que R ocupa su propio renglón", () => {
    const enorme = "supercalifragilisticoespialidoso."; // 33 caracteres > 32 y > 26
    const gs = armarGrupos([{ texto: "Dijo" }, { texto: enorme }, { texto: "y se fue." }]);
    for (const letra of ["normal", "grande"] as const) {
      const rs = componerRenglones(gs, 2, letra);
      const r = rs.find((x) => x.grupos.includes(1));
      expect(r?.grupos).toEqual([1]);
      expect(fallasDeRenglones(gs, rs, rEfectivo(2, letra))).toEqual([]);
    }
  });

  it("el mismo texto compone exactamente igual dos veces (determinismo)", () => {
    for (const letra of LETRAS) {
      const a = componerRenglones(agrupar(CUENTO, 3), 3, letra);
      const b = componerRenglones(agrupar([...CUENTO], 3), 3, letra);
      expect(a).toEqual(b);
    }
  });
});
