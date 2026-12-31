/**
 * El día local (AAAA-MM-DD) de una fecha-hora ISO, según el reloj del dispositivo. Todas las
 * comparaciones por día (actividad, respaldo, racha) usan esta función: mezclar el día local con el
 * día UTC de `toISOString()` corre la fecha en la noche (en Bolivia, desde las 20:00).
 */
export function diaLocal(iso: string): string {
  const f = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
}
