import { eventosDoDia, faixaDeHorario, faixas, horariosDoDia, linhasDoMes } from './organizar';
import { SEMANA, evento } from './testes/eventos';

const DIAS = ['20', '21', '22', '23', '24', '25', '26'].map((dia) => `2026-12-${dia}`);
const ids = (lista: { evento: { id: string } }[]) => lista.map((item) => item.evento.id);
const no = (dia: string, hora: string) => `${dia}T${hora}:00-03:00`;

describe('Organização dos eventos', () => {
  it('CA4: eventos simultâneos ficam lado a lado; os demais usam a largura toda', () => {
    const quarta = horariosDoDia(SEMANA, '2026-12-23');

    expect(quarta.map(({ evento, coluna, colunas }) => [evento.id, coluna, colunas])).toEqual([
      ['entrega', 0, 2],
      ['ligacao', 1, 2],
    ]);
    expect(horariosDoDia(SEMANA, '2026-12-20')[0]).toMatchObject({ coluna: 0, colunas: 1 });
  });

  it('CA4: quem só encosta no fim do outro não conta como simultâneo', () => {
    const lista = [
      evento({ id: 'a', titulo: 'A' }),
      evento({
        id: 'b',
        titulo: 'B',
        inicio: no('2026-12-21', '10:00'),
        fim: no('2026-12-21', '11:00'),
      }),
    ];

    expect(horariosDoDia(lista, '2026-12-21').map((item) => item.colunas)).toEqual([1, 1]);
  });

  it('CA4: três simultâneos dividem a coluna em três', () => {
    const lista = ['a', 'b', 'c'].map((id) => evento({ id, titulo: id }));

    expect(horariosDoDia(lista, '2026-12-21').map((item) => [item.coluna, item.colunas])).toEqual([
      [0, 3],
      [1, 3],
      [2, 3],
    ]);
  });

  it('CA4: o evento que cruza a meia-noite aparece nos dois dias', () => {
    expect(horariosDoDia(SEMANA, '2026-12-25')).toMatchObject([{ inicio: 1320, fim: 1440 }]);
    expect(horariosDoDia(SEMANA, '2026-12-26')).toMatchObject([{ inicio: 0, fim: 120 }]);
  });

  it('CA4: no fim do dia, quem é desenhado sobre o outro divide a largura com ele', () => {
    const lista = [
      evento({
        id: 'a',
        titulo: 'A',
        inicio: no('2026-12-21', '23:00'),
        fim: no('2026-12-21', '23:40'),
      }),
      evento({
        id: 'b',
        titulo: 'B',
        inicio: no('2026-12-21', '23:45'),
        fim: no('2026-12-21', '23:59'),
      }),
    ];

    expect(horariosDoDia(lista, '2026-12-21').map((item) => item.colunas)).toEqual([2, 2]);
  });

  it('o que termina à meia-noite não ocupa o dia seguinte', () => {
    const festa = evento({
      id: 'festa',
      titulo: 'Festa',
      inicio: no('2026-12-21', '22:00'),
      fim: no('2026-12-22', '00:00'),
    });

    expect(eventosDoDia([festa], '2026-12-22')).toEqual([]);
  });

  it('usa o horário de São Paulo, qualquer que seja o fuso que a API mande', () => {
    const tarde = evento({
      id: 'utc',
      titulo: 'UTC',
      inicio: '2026-12-22T01:00:00Z',
      fim: '2026-12-22T02:00:00Z',
    });

    expect(horariosDoDia([tarde], '2026-12-21')).toMatchObject([{ inicio: 1320, fim: 1380 }]);
  });

  it('CA4: dia inteiro, vários dias e 24 h ou mais vão para a faixa, sem repetir na grade', () => {
    const congresso = evento({
      id: 'congresso',
      titulo: 'Congresso',
      inicio: no('2026-12-22', '08:00'),
      fim: no('2026-12-23', '18:00'),
    });
    const barras = faixas([...SEMANA, congresso], DIAS);

    expect(barras.map((b) => [b.evento.id, b.coluna, b.dias, b.linha])).toEqual([
      ['viagem', 1, 3, 0],
      ['congresso', 2, 2, 1],
      ['natal', 5, 1, 0],
    ]);
    expect(ids(horariosDoDia([congresso], '2026-12-22'))).toEqual([]);
  });

  it('CA4: a barra que passa da semana é cortada nas bordas e diz que continua', () => {
    const ferias = evento({
      id: 'ferias',
      titulo: 'Férias',
      diaInteiro: true,
      inicio: '2026-12-18',
      fim: '2026-12-30',
    });

    expect(faixas([ferias], DIAS)).toMatchObject([
      { coluna: 0, dias: 7, continuaAntes: true, continuaDepois: true },
    ]);
  });

  it('o mês mostra até três por dia; passando disso, dois e quantos faltam', () => {
    const quatro = ['a', 'b', 'c', 'd'].map((id) => evento({ id, titulo: id }));

    const semana = linhasDoMes(quatro, DIAS);

    expect(ids(semana.horarios[1])).toEqual(['a', 'b']);
    expect(semana.ocultos[1]).toBe(2);
    expect(linhasDoMes(quatro.slice(1), DIAS).ocultos[1]).toBe(0);
    expect(ids(linhasDoMes(quatro.slice(1), DIAS).horarios[1])).toEqual(['b', 'c', 'd']);
  });

  it('no mês, a barra escondida num dia cheio conta em todos os dias dela', () => {
    const barras = ['x', 'y', 'z'].map((id) =>
      evento({ id, titulo: id, diaInteiro: true, inicio: '2026-12-21', fim: '2026-12-22' }),
    );
    const extra = evento({ id: 'h', titulo: 'h' });

    const semana = linhasDoMes([...barras, extra], DIAS);

    expect(ids(semana.barras)).toEqual(['x', 'y']);
    expect([semana.ocultos[1], semana.ocultos[2]]).toEqual([2, 1]);
  });

  it('escreve o horário de cada tipo de evento', () => {
    const [reuniao, viagem, , , , natal, plantao] = SEMANA;

    expect(faixaDeHorario(reuniao)).toBe('09:00 – 09:45');
    expect(faixaDeHorario(natal)).toBe('Dia todo');
    expect(faixaDeHorario(viagem)).toBe('21 dez – 23 dez');
    expect(faixaDeHorario(plantao)).toBe('22:00 – 02:00');
  });
});
