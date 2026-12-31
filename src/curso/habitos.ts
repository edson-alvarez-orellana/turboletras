import { HABITOS, type Habito, PREGUNTAS_HABITOS } from "../contenido/habitos";

/**
 * Los hábitos que más frenan según el cuestionario (Bolt 019). Función pura: suma los puntos de cada
 * hábito (0, 1 o 2 por respuesta), devuelve hasta dos, los de más puntos, desempata por el orden de
 * HABITOS e ignora los que suman 0. Si ninguno llega a 2, no hay nada que trabajar: lista vacía.
 */
export function perfilDeHabitos(respuestas: Record<string, 0 | 1 | 2>): Habito[] {
  const suma = new Map<Habito, number>(HABITOS.map((h) => [h.habito, 0]));
  for (const p of PREGUNTAS_HABITOS) {
    const v = respuestas[p.id];
    if (v === undefined) continue;
    suma.set(p.habito, (suma.get(p.habito) ?? 0) + v);
  }
  const orden = HABITOS.map((h, i) => ({ h: h.habito, i, s: suma.get(h.habito) ?? 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i);
  if (!orden.length || (orden[0]?.s ?? 0) < 2) return [];
  return orden.slice(0, 2).map((x) => x.h);
}
