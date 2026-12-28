import type { Evento } from '../evento';

export const URL_DA_SITUACAO = '/api/conta/agenda';
export const URL_DOS_EVENTOS = '/api/agenda/eventos';

/** Evento fictício com horário; os campos não informados ficam vazios. */
export function evento(campos: Partial<Evento> & Pick<Evento, 'id' | 'titulo'>): Evento {
  return {
    diaInteiro: false,
    inicio: '2026-12-21T09:00:00-03:00',
    fim: '2026-12-21T10:00:00-03:00',
    cor: null,
    local: null,
    descricao: null,
    linkMeet: null,
    repetido: false,
    repeticao: 'NAO_REPETE',
    somenteLeitura: false,
    ...campos,
  };
}

const no = (dia: string, hora: string) => `${dia}T${hora}:00-03:00`;

/** A semana de 20 a 26 de dezembro de 2026, de domingo a sábado. */
export const SEMANA: Evento[] = [
  evento({
    id: 'reuniao',
    titulo: 'Reunião de alinhamento',
    inicio: no('2026-12-20', '09:00'),
    fim: no('2026-12-20', '09:45'),
    cor: '7',
    linkMeet: 'https://meet.example.com/abc',
  }),
  evento({
    id: 'viagem',
    titulo: 'Viagem para a praia',
    diaInteiro: true,
    inicio: '2026-12-21',
    fim: '2026-12-23',
    cor: '2',
  }),
  evento({
    id: 'dentista',
    titulo: 'Dentista',
    inicio: no('2026-12-21', '15:00'),
    fim: no('2026-12-21', '16:00'),
    cor: '4',
  }),
  evento({
    id: 'entrega',
    titulo: 'Entrega do relatório',
    inicio: no('2026-12-23', '10:00'),
    fim: no('2026-12-23', '11:30'),
    cor: '11',
  }),
  evento({
    id: 'ligacao',
    titulo: 'Ligação com o contador',
    inicio: no('2026-12-23', '10:30'),
    fim: no('2026-12-23', '11:00'),
  }),
  evento({
    id: 'natal',
    titulo: 'Natal',
    diaInteiro: true,
    inicio: '2026-12-25',
    fim: '2026-12-25',
    cor: '6',
  }),
  evento({
    id: 'plantao',
    titulo: 'Plantão',
    inicio: no('2026-12-25', '22:00'),
    fim: no('2026-12-26', '02:00'),
    cor: '9',
  }),
];
