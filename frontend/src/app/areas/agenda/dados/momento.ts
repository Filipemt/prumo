const PARTES = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** O dia e os minutos desde a meia-noite, em São Paulo, de um instante ISO. */
export function momento(instante: string | Date): { data: string; minutos: number } {
  const partes = Object.fromEntries(
    PARTES.formatToParts(new Date(instante)).map(({ type, value }) => [type, value]),
  );
  return {
    data: `${partes['year']}-${partes['month']}-${partes['day']}`,
    minutos: Number(partes['hour']) * 60 + Number(partes['minute']),
  };
}

/** `570` vira "09:30". */
export function relogio(minutos: number): string {
  const doisDigitos = (numero: number) => String(numero).padStart(2, '0');
  return `${doisDigitos(Math.floor(minutos / 60))}:${doisDigitos(minutos % 60)}`;
}
