import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { abrirTarefas } from '../../testes/tela';
import { DIA, TAREFAS, URL_DAS_TAREFAS as URL, avulsa, diaria } from '../../dados/testes/tarefas';

const VAZIA = { dia: DIA, diarias: [], avulsas: [] };

describe('Tarefas: a tela e o campo rápido', () => {
  afterEach(() => sessionStorage.clear());

  // 00h30 do dia 30 em São Paulo, 22h30 do dia 29 em Nova York.
  const SP_JA_NO_30 = new Date('2026-12-30T03:30:00Z');

  it('a data, antes da resposta, é a do fuso do aparelho; depois, a do servidor', async () => {
    const t = await abrirTarefas([
      { provide: RELOGIO, useValue: () => SP_JA_NO_30 },
      { provide: FUSO, useValue: () => 'America/New_York' },
    ]);

    expect(t.texto()).toContain('terça-feira, 29 de dezembro');
    expect(t.texto()).not.toContain('30 de dezembro');

    await t.responder({ ...VAZIA, dia: '2026-12-29' });
    expect(t.texto()).toContain('terça-feira, 29 de dezembro');
  });

  it('a data do servidor vale como está, qualquer que seja o fuso do aparelho', async () => {
    for (const fuso of [
      'America/New_York',
      'America/Sao_Paulo',
      'Asia/Tokyo',
      'Pacific/Auckland',
    ]) {
      const t = await abrirTarefas([{ provide: FUSO, useValue: () => fuso }]);
      await t.responder({ ...VAZIA, dia: '2026-12-29' });

      expect(t.texto(), fuso).toContain('terça-feira, 29 de dezembro');
    }
  });

  it('CA1: seções "Diárias" e "Avulsas", cada uma com um campo rápido', async () => {
    const t = await abrirTarefas();
    await t.responder();

    expect(t.titulos('Diárias')).toEqual(['Beber água', 'Alongar', 'Ler 10 páginas']);
    expect(t.titulos('Avulsas')).toEqual(['Pagar o aluguel', 'Comprar lâmpada']);
    expect(t.campo('Diárias')).not.toBeNull();
    expect(t.campo('Avulsas')).not.toBeNull();
    expect(t.texto()).toContain('1 de 3 feitas');
    expect(t.texto()).toContain('domingo, 27 de dezembro');
    expect(t.linha('Pagar o aluguel').textContent).toContain('até 29 dez');
  });

  it('CA2: Enter cria no fim da seção e o campo fica vazio, com o foco', async () => {
    const t = await abrirTarefas();
    await t.responder();
    t.campo('Diárias').focus();
    await t.digitar(t.campo('Diárias'), '  Meditar  ');

    await t.enviar(t.secao('Diárias'));
    const pedido = t.app.http.expectOne({ method: 'POST', url: URL });
    expect(pedido.request.body).toEqual({ tipo: 'DIARIA', titulo: 'Meditar', prazo: null });
    pedido.flush(diaria(9, 'Meditar'));
    await t.app.assentar();

    expect(t.titulos('Diárias').at(-1)).toBe('Meditar');
    expect(t.campo('Diárias').value).toBe('');
    expect(document.activeElement).toBe(t.campo('Diárias'));
  });

  it('CA3: só a avulsa tem prazo, e ele vai quando informado', async () => {
    const t = await abrirTarefas();
    await t.responder();
    expect(t.secao('Diárias').querySelector('input[type="date"]')).toBeNull();

    await t.digitar(t.campo('Avulsas'), 'Ligar');
    await t.digitar(t.prazo(), '2026-12-30');
    await t.enviar(t.secao('Avulsas'));
    const pedido = t.app.http.expectOne({ method: 'POST', url: URL });
    expect(pedido.request.body).toEqual({ tipo: 'AVULSA', titulo: 'Ligar', prazo: '2026-12-30' });
    pedido.flush(avulsa(9, 'Ligar', '2026-12-30'));
    await t.app.assentar();
    expect(t.prazo().value).toBe('');

    await t.digitar(t.campo('Avulsas'), 'Sem prazo');
    await t.enviar(t.secao('Avulsas'));
    expect(t.app.http.expectOne(URL).request.body.prazo).toBeNull();
  });

  for (const [titulo, prazo, mensagem] of [
    ['   ', '', 'Escreva o título da tarefa.'],
    ['a'.repeat(201), '', 'Use até 200 caracteres.'],
    ['Ok', '2026-12-26', 'O prazo não pode ser uma data passada.'],
  ]) {
    it(`não envia e mostra "${mensagem}"`, async () => {
      const t = await abrirTarefas();
      await t.responder();
      await t.digitar(t.campo('Avulsas'), titulo);
      await t.digitar(t.prazo(), prazo);

      await t.enviar(t.secao('Avulsas'));

      expect(t.secao('Avulsas').textContent).toContain(mensagem);
      t.app.http.expectNone(URL);
    });
  }

  it('CA9: carregando não mostra vazio nem erro', async () => {
    const t = await abrirTarefas();

    expect(t.tela().querySelector('app-carregando-tarefas')).not.toBeNull();
    expect(t.texto()).not.toContain('Nenhuma');
    expect(t.tela().querySelector('app-estado-de-erro')).toBeNull();
  });

  it('CA9: falha ao carregar mostra o erro com "Tentar de novo", sem vazio', async () => {
    const t = await abrirTarefas();
    await t.falhar();

    expect(t.texto()).toContain('Não foi possível carregar suas tarefas');
    expect(t.texto()).not.toContain('Nenhuma');
    expect(t.tela().querySelector('input')).toBeNull();

    await t.acionar(t.botao('Tentar de novo'));
    await t.responder(TAREFAS);
    expect(t.titulos('Diárias')).toHaveLength(3);
  });

  it('CA9: sem tarefas, cada seção diz que não há e mantém o campo', async () => {
    const t = await abrirTarefas();
    await t.responder(VAZIA);

    expect(t.secao('Diárias').textContent).toContain('Nenhuma tarefa diária');
    expect(t.secao('Avulsas').textContent).toContain('Nenhuma tarefa avulsa para hoje');
    expect(t.texto()).not.toContain('feita');
    expect(t.campo('Diárias')).not.toBeNull();
  });

  it('CA9: falha ao salvar mantém o texto e o prazo, e o Enter tenta de novo', async () => {
    const t = await abrirTarefas();
    await t.responder();
    await t.digitar(t.campo('Avulsas'), 'Ligar para o dentista');
    await t.digitar(t.prazo(), '2026-12-30');
    await t.enviar(t.secao('Avulsas'));

    await t.falhar(URL);
    await t.responder();

    expect(t.campo('Avulsas').value).toBe('Ligar para o dentista');
    expect(t.prazo().value).toBe('2026-12-30');
    expect(t.secao('Avulsas').textContent).toContain('Não foi possível salvar a tarefa');
    await t.enviar(t.secao('Avulsas'));
    expect(t.app.http.expectOne(URL).request.method).toBe('POST');
  });

  it('CA9: a recusa de um campo pela API aparece junto dele, sem aviso geral', async () => {
    const t = await abrirTarefas();
    await t.responder();
    await t.digitar(t.campo('Avulsas'), 'x');
    await t.enviar(t.secao('Avulsas'));

    await t.falhar(URL, 400, { erros: { titulo: 'O título tem caracteres inválidos.' } });

    expect(t.secao('Avulsas').textContent).toContain('O título tem caracteres inválidos.');
    expect(t.secao('Avulsas').querySelector('app-alerta')).toBeNull();
    expect(t.campo('Avulsas').value).toBe('x');
  });

  it('o 401 leva a Entrar', async () => {
    const t = await abrirTarefas();
    await t.falhar(URL, 401);

    expect(t.app.router.url).toBe('/entrar');
  });
});
