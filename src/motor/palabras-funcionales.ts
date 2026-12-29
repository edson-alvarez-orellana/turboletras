/**
 * Lista cerrada de palabras funcionales del español (motor-lector.md, 2.2, regla 4): artículos,
 * preposiciones, conjunciones, pronombres átonos y posesivos átonos. Un grupo no termina en una de
 * ellas: van con la palabra que sigue («de la plaza», «con las zapatillas»). En minúsculas.
 * Quedan fuera las que suelen ser también sustantivo o adjetivo («sobre», «bajo»): en «un sobre
 * pequeño», tratarlas como funcionales rompería el grupo.
 */
export const PALABRAS_FUNCIONALES: ReadonlySet<string> = new Set([
  // Artículos y contracciones
  "el",
  "la",
  "los",
  "las",
  "lo",
  "un",
  "una",
  "unos",
  "unas",
  "al",
  "del",
  // Preposiciones
  "a",
  "ante",
  "con",
  "contra",
  "de",
  "desde",
  "en",
  "entre",
  "hacia",
  "hasta",
  "para",
  "por",
  "según",
  "sin",
  "tras",
  // Conjunciones y relativos
  "y",
  "e",
  "o",
  "u",
  "ni",
  "pero",
  "sino",
  "que",
  "porque",
  "pues",
  "si",
  "cuando",
  "mientras",
  "como",
  "donde",
  // Pronombres átonos
  "me",
  "te",
  "se",
  "nos",
  "os",
  "le",
  "les",
  // Posesivos átonos
  "mi",
  "mis",
  "tu",
  "tus",
  "su",
  "sus",
  "nuestro",
  "nuestra",
]);

/** Conjunciones y relativos antes de los que se prefiere cerrar un grupo (regla 3). */
export const ANTES_DE_CERRAR: ReadonlySet<string> = new Set([
  "y",
  "e",
  "o",
  "u",
  "pero",
  "que",
  "porque",
  "cuando",
  "mientras",
]);
