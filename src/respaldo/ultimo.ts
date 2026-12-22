/** Texto de «Último respaldo»: «Nunca», «Hoy», «Ayer» o «Hace N días» (por fecha local). */
export function textoUltimoRespaldo(iso: string | null, ahora: Date): string {
  if (!iso) return "Nunca";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Nunca";
  const dia = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const dias = Math.round((dia(ahora) - dia(fecha)) / 86_400_000);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return `Hace ${dias} días`;
}
