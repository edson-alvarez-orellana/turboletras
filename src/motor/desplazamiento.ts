/** Franja cómoda para el renglón actual, en proporción del alto visible. */
const DESDE = 0.2;
const HASTA = 0.6;

/**
 * Cuánto desplazar para que el renglón actual quede dentro de la franja cómoda (del 20 % al 60 %
 * del alto visible). Devuelve el desplazamiento nuevo, absoluto y nunca negativo, o null si no
 * hace falta moverse. Al moverse, el renglón queda al principio de la franja: así la página se
 * desplaza pocas veces y de a varios renglones.
 */
export function desplazamientoParaVer(opciones: {
  arribaRenglon: number;
  abajoRenglon: number;
  altoVisible: number;
  desplazamientoActual: number;
}): number | null {
  const { arribaRenglon, abajoRenglon, altoVisible, desplazamientoActual } = opciones;
  const arribaFranja = desplazamientoActual + DESDE * altoVisible;
  const abajoFranja = desplazamientoActual + HASTA * altoVisible;
  const cabe = abajoRenglon - arribaRenglon <= (HASTA - DESDE) * altoVisible;
  const dentro = cabe
    ? arribaRenglon >= arribaFranja && abajoRenglon <= abajoFranja
    : arribaRenglon >= arribaFranja && arribaRenglon <= abajoFranja;
  if (dentro) return null;
  const nuevo = Math.max(0, arribaRenglon - DESDE * altoVisible);
  return nuevo === desplazamientoActual ? null : nuevo;
}
