// Spec 022, T356. La hora de Lima del humo del R-18 oficial, sin Node ni Playwright, para que una prueba de Vitest la compruebe
// (tests/spec022/humo_libro_y_guarda.test.ts). P12 escribe «Declarado el dd/mm/yyyy HH:MM» con la hora de Lima.

/** «HH:MM» de Lima para un instante, en 24 horas y sin pasar a «24:00» a medianoche. */
export function horaEnLima(instante: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(instante);
}

const minutosDelDia = (hora: string): number | null => {
  const m = /^(\d{2}):(\d{2})$/.exec(hora);
  if (m === null || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
};

/**
 * Si `mostrada` («HH:MM») cae entre `antes` y `despues`, con `tolerancia` minutos a cada lado, porque la hora que muestra la pantalla
 * se redondea al minuto. Vale al cruzar la medianoche, cuando `despues` es menor que `antes`. Una hora que no es «HH:MM» da false.
 */
export function horaEntre(mostrada: string, antes: string, despues: string, tolerancia = 1): boolean {
  const [m, a, d] = [mostrada, antes, despues].map(minutosDelDia);
  if (m === null || a === null || d === null) return false;
  const DIA = 1440;
  const tramo = ((d - a + DIA) % DIA) + 2 * tolerancia;
  return (((m - (a - tolerancia)) % DIA) + DIA) % DIA <= tramo;
}
