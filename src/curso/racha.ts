/**
 * La racha de días seguidos con su día de gracia (plan-tecnico.md, 6.5; Bolt 023). Los días son
 * cadenas locales AAAA-MM-DD y se cuentan sin depender de la zona horaria.
 */
export type EstadoRacha = {
  racha_actual: number;
  racha_maxima: number;
  ultima_actividad: string | null;
  gracia_usada_semana: string | null;
};

const MS_DIA = 86_400_000;

/** Días desde el 1 de enero de 1970 para un día AAAA-MM-DD, en UTC (sin zona horaria). */
function numeroDeDia(dia: string): number {
  const [a, m, d] = dia.split("-").map(Number);
  return Math.round(Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1) / MS_DIA);
}

function diaDeNumero(n: number): string {
  return new Date(n * MS_DIA).toISOString().slice(0, 10);
}

/** La semana ISO 8601 de un día, como «2027-W01» (la semana empieza el lunes). */
export function semanaIso(dia: string): string {
  const n = numeroDeDia(dia);
  const diaSemana = (new Date(n * MS_DIA).getUTCDay() + 6) % 7; // lunes = 0
  const jueves = n - diaSemana + 3; // el año de la semana es el de su jueves
  const anio = new Date(jueves * MS_DIA).getUTCFullYear();
  const semana = Math.floor((jueves - numeroDeDia(`${anio}-01-01`)) / 7) + 1;
  return `${anio}-W${String(semana).padStart(2, "0")}`;
}

/**
 * Actualiza la racha con una actividad de `hoy`. `subio`: hoy cuenta como un día nuevo (la primera
 * actividad del día). Si el reloj retrocede, nada cambia.
 */
export function actualizarRacha(
  e: EstadoRacha,
  hoy: string,
): EstadoRacha & { subio: boolean; usoGracia: boolean } {
  const quieto = { ...e, subio: false, usoGracia: false };
  if (e.ultima_actividad !== null) {
    const dias = numeroDeDia(hoy) - numeroDeDia(e.ultima_actividad);
    if (dias < 0) return quieto;
    // Sin racha (un perfil de antes del lote C, o un valor raro de un respaldo) empieza en 1, sin
    // gastar la gracia: no hay racha que salvar.
    if (e.racha_actual <= 0) return con(e, hoy, 1, e.gracia_usada_semana, false);
    if (dias === 0) return quieto;
    if (dias === 1) return con(e, hoy, e.racha_actual + 1, e.gracia_usada_semana, false);
    if (dias === 2) {
      const semana = semanaIso(diaDeNumero(numeroDeDia(hoy) - 1));
      if (e.gracia_usada_semana !== semana) return con(e, hoy, e.racha_actual + 1, semana, true);
    }
  }
  return con(e, hoy, 1, e.gracia_usada_semana, false);
}

function con(
  e: EstadoRacha,
  hoy: string,
  racha: number,
  gracia: string | null,
  usoGracia: boolean,
): EstadoRacha & { subio: boolean; usoGracia: boolean } {
  return {
    racha_actual: racha,
    racha_maxima: Math.max(e.racha_maxima, racha),
    ultima_actividad: hoy,
    gracia_usada_semana: gracia,
    subio: true,
    usoGracia,
  };
}

/** La racha que se muestra hoy: 0 si ya no se puede salvar leyendo hoy. */
export function rachaVisible(e: EstadoRacha, hoy: string): number {
  if (e.ultima_actividad === null) return 0;
  const dias = numeroDeDia(hoy) - numeroDeDia(e.ultima_actividad);
  if (dias <= 1) return e.racha_actual;
  if (dias === 2) {
    const semana = semanaIso(diaDeNumero(numeroDeDia(hoy) - 1));
    return e.gracia_usada_semana !== semana ? e.racha_actual : 0;
  }
  return 0;
}
