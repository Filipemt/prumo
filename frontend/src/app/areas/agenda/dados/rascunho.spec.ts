import { evento } from './testes/eventos';
import { Rascunho, conferir, mudarDataInicial, rascunhoDe, rascunhoNovo } from './rascunho';

const valido: Rascunho = {
  titulo: 'Aula',
  diaInteiro: false,
  dataInicial: '2026-12-21',
  dataFinal: '2026-12-21',
  horaInicial: '19:00',
  horaFinal: '20:00',
  repeticao: 'NAO_REPETE',
  cor: '',
  local: '',
  descricao: '',
};

const erros = (mudanca: Partial<Rascunho>) => {
  const resultado = conferir({ ...valido, ...mudanca }, null);
  return 'erros' in resultado ? resultado.erros : {};
};

describe('rascunho do evento', () => {
  it('o novo começa na próxima hora cheia e dura uma hora', () => {
    expect(rascunhoNovo('2026-12-22', 10 * 60 + 40)).toMatchObject({
      dataInicial: '2026-12-22',
      horaInicial: '11:00',
      dataFinal: '2026-12-22',
      horaFinal: '12:00',
    });
    expect(rascunhoNovo('2026-12-31', 23 * 60 + 30)).toMatchObject({
      horaInicial: '23:00',
      dataFinal: '2027-01-01',
      horaFinal: '00:00',
    });
  });

  it('lê o horário do evento em São Paulo, com as datas de quem vira a noite', () => {
    const plantao = evento({
      id: 'p',
      titulo: 'Plantão',
      inicio: '2026-12-26T01:00:00Z',
      fim: '2026-12-26T05:00:00Z',
    });

    expect(rascunhoDe(plantao)).toMatchObject({
      dataInicial: '2026-12-25',
      horaInicial: '22:00',
      dataFinal: '2026-12-26',
      horaFinal: '02:00',
    });
  });

  it('envia horário sem fuso, campos vazios como nulos e a cor escolhida', () => {
    expect(conferir({ ...valido, titulo: '  Aula  ', cor: '1', local: ' ' }, null)).toEqual({
      pedido: {
        titulo: 'Aula',
        diaInteiro: false,
        inicio: '2026-12-21T19:00',
        fim: '2026-12-21T20:00',
        cor: '1',
        local: null,
        descricao: null,
        repeticao: 'NAO_REPETE',
      },
    });
  });

  it('no dia inteiro envia só as datas', () => {
    expect(conferir({ ...valido, diaInteiro: true, dataFinal: '2026-12-23' }, null)).toMatchObject({
      pedido: { inicio: '2026-12-21', fim: '2026-12-23' },
    });
  });

  it('aponta título vazio, datas e horas em branco', () => {
    expect(erros({ titulo: '   ', dataInicial: '', horaFinal: '' })).toEqual({
      titulo: 'Informe o título.',
      dataInicial: 'Informe a data.',
      horaFinal: 'Informe o horário.',
    });
  });

  it('aponta o fim antes do começo, no campo que está errado', () => {
    const mensagem = 'O fim não pode ser antes do início.';

    expect(erros({ horaFinal: '18:00' })).toEqual({ horaFinal: mensagem });
    expect(erros({ dataFinal: '2026-12-20' })).toEqual({ dataFinal: mensagem });
    expect(erros({ diaInteiro: true, dataFinal: '2026-12-20' })).toEqual({ dataFinal: mensagem });
    expect(erros({ horaFinal: '19:00' })).toEqual({});
    expect(erros({ dataFinal: '2026-12-22', horaFinal: '01:00' })).toEqual({});
  });

  it('sem mudar a repetição, a edição a envia nula; mudando, envia a nova', () => {
    for (const repeticao of ['SEMANAL', 'PERSONALIZADA'] as const) {
      const original = evento({ id: 'a', titulo: 'Aula', repetido: true, repeticao });
      const rascunho = rascunhoDe(original);

      expect(conferir(rascunho, original)).toMatchObject({ pedido: { repeticao: null } });
      expect(conferir({ ...rascunho, repeticao: 'DIARIA' }, original)).toMatchObject({
        pedido: { repeticao: 'DIARIA' },
      });
    }
  });

  it('sem mexer na descrição em HTML, devolve a original ao Google', () => {
    const original = evento({ id: 'a', titulo: 'Aula', descricao: '<b>Levar</b> o livro' });
    const rascunho = rascunhoDe(original);

    expect(rascunho.descricao).toBe('Levar o livro');
    expect(conferir(rascunho, original)).toMatchObject({
      pedido: { descricao: '<b>Levar</b> o livro' },
    });
    expect(conferir({ ...rascunho, descricao: 'Outra' }, original)).toMatchObject({
      pedido: { descricao: 'Outra' },
    });
  });

  it('a data final acompanha a inicial, mantendo quantos dias o evento dura', () => {
    const tresDias = { ...valido, dataFinal: '2026-12-23' };

    expect(mudarDataInicial(tresDias, '2026-12-28')).toMatchObject({
      dataInicial: '2026-12-28',
      dataFinal: '2026-12-30',
    });
    expect(mudarDataInicial(tresDias, '')).toMatchObject({ dataFinal: '2026-12-23' });
  });
});
