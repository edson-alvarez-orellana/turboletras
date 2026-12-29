/** Tamaño del salto: capacidad de peso visual de un grupo (motor-lector.md, 2.1; D-40). */
export type Salto = 2 | 3 | 4;

/** Preferencia de letra del perfil: decide los caracteres por renglón (2.4). */
export type PreferenciaLetra = "pequena" | "normal" | "grande";

/** Un grupo de palabras que se lee de un vistazo. */
export type Grupo = {
  /** Posición en el texto, desde 0. */
  indice: number;
  /** Con su puntuación original. */
  palabras: string[];
  /** Las palabras unidas por un espacio. */
  texto: string;
  /** Suma del peso visual de sus palabras. */
  peso: number;
  /** Índice del párrafo en el texto recibido. */
  parrafo: number;
  finDeOracion: boolean;
  finDeParrafo: boolean;
  /** Termina en coma, raya de inciso o justo antes de una conjunción o un relativo. */
  fronteraBlanda: boolean;
};

/** Un renglón: grupos completos, nunca partidos. */
export type Renglon = { grupos: number[]; texto: string; largo: number };

/** Rectángulo en píxeles, como lo da getBoundingClientRect. */
export type Caja = { izquierda: number; derecha: number; arriba: number; abajo: number };

/** Posición del punto rojo relativa al contenedor del texto. */
export type Punto = { x: number; y: number };
