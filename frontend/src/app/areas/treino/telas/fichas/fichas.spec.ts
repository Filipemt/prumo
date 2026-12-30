import { FUSO } from '@nucleo/formato/fuso';
import type { Provider } from '@angular/core';
import { textoDe } from '@testes/texto';
import { FICHAS, SEMANA, URL_DAS_FICHAS, URL_DA_SEMANA, semana } from '../../dados/testes/treino';
import { abrirTreino } from '../../testes/tela';

async function abrir(dubles: Provider[] = []) {
  const t = await abrirTreino('/treino/fichas', dubles);
  const dia = (nome: string) =>
    [...t.app.tela.querySelectorAll<HTMLButtonElement>('app-dia-da-semana button')].find((b) =>
      textoDe(b).includes(nome),
    )!;
  const opcao = (nome: string) =>
    [...t.app.tela.querySelectorAll<HTMLButtonElement>('app-opcao-de-ficha button')].find(
      (b) => textoDe(b.querySelector('.nome')) === nome,
    )!;
  const carregar = async (fichas = FICHAS, daSemana = SEMANA) => {
    await t.responder(URL_DAS_FICHAS, { fichas });
    await t.responder(URL_DA_SEMANA, daSemana);
  };
  return { ...t, dia, opcao, carregar };
}

describe('Fichas: semana e lista', () => {
  it('CA1: mostra os sete dias e cada ficha com a quantidade de exercícios e os dias', async () => {
    const t = await abrir();
    await t.carregar();

    const linhas = [...t.app.tela.querySelectorAll('app-dia-da-semana')].map(textoDe);
    expect(linhas).toHaveLength(7);
    expect(linhas[0]).toBe('SEG Segunda Treino A Peito e tríceps');
    expect(linhas[1]).toBe('TER Terça Descanso');
    expect(linhas[6]).toBe('DOM Domingo Hoje Treino A Peito e tríceps');
    const fichas = [...t.app.tela.querySelectorAll('app-item-de-ficha')].map(textoDe);
    expect(fichas).toEqual([
      'Treino A Peito e tríceps 3 exercícios segunda e domingo',
      'Treino B 1 exercício quarta',
    ]);
  });

  it('o "Hoje" é o dia da semana do fuso do aparelho', async () => {
    // Domingo 23h30 em São Paulo, já segunda 11h30 em Tóquio.
    const t = await abrir([{ provide: FUSO, useValue: () => 'Asia/Tokyo' }]);
    await t.carregar();

    const linhas = [...t.app.tela.querySelectorAll('app-dia-da-semana')].map(textoDe);
    expect(linhas[0]).toBe('SEG Segunda Hoje Treino A Peito e tríceps');
    expect(linhas[6]).toBe('DOM Domingo Treino A Peito e tríceps');
  });

  it('CA7: carregando, não mostra vazio nem "Descanso"', async () => {
    const t = await abrir();

    expect(t.texto()).toContain('Carregando Fichas');
    expect(t.app.tela.querySelector('app-carregando-fichas')).not.toBeNull();
    expect(t.texto()).not.toContain('Nenhuma');
    expect(t.texto()).not.toContain('Descanso');
  });

  for (const [consulta, outra] of [
    [URL_DAS_FICHAS, URL_DA_SEMANA],
    [URL_DA_SEMANA, URL_DAS_FICHAS],
  ]) {
    it(`CA7: se ${consulta} falha, mostra o erro e "Tentar de novo" relê`, async () => {
      const t = await abrir();
      const pendente = await t.app.chamada(outra);
      await t.falhar(consulta);

      expect(t.texto()).toContain('Não foi possível carregar suas fichas');
      expect(t.texto()).not.toContain('Nenhuma');
      expect(t.texto()).not.toContain('Descanso');
      expect(pendente.cancelled).toBe(true);

      await t.acionar(t.botao('Tentar de novo'));
      await t.carregar();
      expect(t.texto()).toContain('Treino B');
    });
  }

  it('CA7: sem nenhuma ficha, convida a criar a primeira e mantém a semana', async () => {
    const t = await abrir();
    await t.carregar([], semana({}));

    expect(t.texto()).toContain('Nenhuma ficha cadastrada');
    expect(t.app.tela.querySelectorAll('app-dia-da-semana')).toHaveLength(7);

    await t.acionar(t.botao('Criar primeira ficha'));
    expect(t.app.router.url).toBe('/treino/fichas/nova');
  });

  it('CA2: escolher uma ficha grava no toque, fecha e devolve o foco ao dia', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.dia('Terça'));
    expect(t.opcao('Descanso').getAttribute('aria-pressed')).toBe('true');
    await t.acionar(t.opcao('Treino B'));
    const pedido = t.app.http.expectOne(`${URL_DA_SEMANA}/TERCA`);
    expect(pedido.request.method).toBe('PUT');
    expect(pedido.request.body).toEqual({ fichaId: 2 });
    pedido.flush(semana({ SEGUNDA: 1, TERCA: 2, QUARTA: 2, DOMINGO: 1 }));
    await t.app.assentar();

    expect(t.app.tela.querySelector('dialog')).toBeNull();
    expect(textoDe(t.dia('Terça'))).toContain('Treino B');
    expect(t.texto()).toContain('terça e quarta');
    expect(document.activeElement).toBe(t.dia('Terça'));
  });

  it('CA2: escolher "Descanso" apaga o dia', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.dia('Segunda'));
    await t.acionar(t.opcao('Descanso'));
    const pedido = t.app.http.expectOne(`${URL_DA_SEMANA}/SEGUNDA`);
    expect(pedido.request.method).toBe('DELETE');
    pedido.flush(semana({ QUARTA: 2, DOMINGO: 1 }));
    await t.app.assentar();

    expect(textoDe(t.dia('Segunda'))).toContain('Descanso');
  });

  it('CA2: tocar no que já está escolhido fecha sem gravar', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.dia('Segunda'));
    await t.acionar(t.opcao('Treino A'));

    expect(t.app.tela.querySelector('dialog')).toBeNull();
    t.app.http.expectNone(`${URL_DA_SEMANA}/SEGUNDA`);
  });

  it('CA7: se gravar o dia falha, a folha fica e a semana não muda', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.dia('Terça'));
    await t.acionar(t.opcao('Treino B'));
    await t.falhar(`${URL_DA_SEMANA}/TERCA`);

    expect(t.texto()).toContain('Não foi possível salvar o dia');
    expect(t.app.tela.querySelector('dialog')).not.toBeNull();
    expect(textoDe(t.dia('Terça'))).toContain('Descanso');

    await t.acionar(t.opcao('Treino B'));
    t.app.http.expectOne(`${URL_DA_SEMANA}/TERCA`);
  });

  it('ficha que sumiu ao gravar o dia: avisa e relê a tela', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.dia('Terça'));
    await t.acionar(t.opcao('Treino B'));
    await t.falhar(`${URL_DA_SEMANA}/TERCA`, 404, { detail: 'Ficha não encontrada.' });
    await t.carregar([FICHAS[0]], semana({ SEGUNDA: 1 }));

    expect(t.texto()).toContain('Ficha não encontrada.');
    expect(t.opcao('Treino B')).toBeUndefined();
  });

  it('CA2: com o dia sendo gravado, Esc não fecha e outro toque não envia', async () => {
    const t = await abrir();
    await t.carregar();
    await t.acionar(t.dia('Terça'));
    await t.acionar(t.opcao('Treino B'));

    await t.teclar(t.um('dialog'), 'Escape');
    await t.acionar(t.opcao('Treino A'));

    expect(t.app.tela.querySelector('dialog')).not.toBeNull();
    const pedido = t.app.http.expectOne(`${URL_DA_SEMANA}/TERCA`);
    expect(pedido.request.body).toEqual({ fichaId: 2 });
    pedido.flush(semana({ TERCA: 2 }));
    await t.app.assentar();
    expect(textoDe(t.dia('Terça'))).toContain('Treino B');
  });
});
