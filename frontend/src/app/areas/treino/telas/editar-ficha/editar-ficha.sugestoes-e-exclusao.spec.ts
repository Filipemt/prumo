import { textoDe } from '@testes/texto';
import { URL_DOS_EXERCICIOS } from '../../dados/testes/treino';
import { URL_A, abrirFicha } from '../../testes/ficha';

describe('Ficha: sugestões e exclusão', () => {
  it('CA5: sugere os cadastrados; Enter escolhe o ativo sem salvar a ficha', async () => {
    const t = await abrirFicha();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));
    const nome = t.daLinha('exercicio');

    await t.digitar(nome, 'Sup');
    expect(t.opcoes()).toHaveLength(0);
    const pedido = await t.sugerir(['Supino reto', 'Supino inclinado']);
    expect(pedido.request.params.get('trecho')).toBe('Sup');
    expect(t.opcoes().map(textoDe)).toEqual(['Supino reto', 'Supino inclinado', 'Criar “Sup”']);

    await t.teclar(nome, 'ArrowDown');
    const enter = await t.teclar(nome, 'Enter');

    expect(nome.value).toBe('Supino inclinado');
    expect(enter.defaultPrevented).toBe(true);
    expect(t.opcoes()).toHaveLength(0);
  });

  it('CA5: "Criar" mantém o digitado; nome igual a um cadastrado não oferece criar', async () => {
    const t = await abrirFicha();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));
    const nome = t.daLinha('exercicio');

    await t.digitar(nome, 'Rosca');
    await t.sugerir([]);
    await t.acionar(t.opcoes()[0]);
    expect(nome.value).toBe('Rosca');
    expect(t.opcoes()).toHaveLength(0);

    await t.digitar(nome, 'supino reto');
    await t.sugerir(['Supino reto']);
    expect(t.opcoes().map(textoDe)).toEqual(['Supino reto']);
  });

  it('CA5: se a busca falha, avisa e deixa criar o digitado', async () => {
    const t = await abrirFicha();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));

    await t.digitar(t.daLinha('exercicio'), 'Rosca');
    (await t.app.chamada((r) => r.url === URL_DOS_EXERCICIOS)).flush(null, {
      status: 500,
      statusText: 'Falha',
    });
    await t.app.assentar();

    expect(t.texto()).toContain('Não foi possível buscar as sugestões.');
    expect(t.opcoes().map(textoDe)).toEqual(['Criar “Rosca”']);
  });

  it('CA6: excluir pede confirmação, diz os dias afetados e "Voltar" não apaga', async () => {
    const t = await abrirFicha();
    await t.carregar();

    await t.acionar(t.botao('Excluir ficha'));
    expect(t.texto()).toContain(
      'Treino A é apagado, e segunda e domingo ficam como descanso. O histórico de treinos não muda.',
    );
    await t.acionar(t.botao('Voltar'));
    expect(t.app.tela.querySelector('dialog')).toBeNull();
    t.app.http.expectNone(URL_A);

    await t.acionar(t.botao('Excluir ficha'));
    await t.acionar(t.botao('Excluir'));
    const pedido = t.app.http.expectOne(URL_A);
    expect(pedido.request.method).toBe('DELETE');
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await t.app.assentar();
    expect(t.app.router.url).toBe('/treino/fichas');
  });

  it('CA6: se excluir falha, a confirmação fica e avisa', async () => {
    const t = await abrirFicha();
    await t.carregar();

    await t.acionar(t.botao('Excluir ficha'));
    await t.acionar(t.botao('Excluir'));
    await t.falhar(URL_A);

    expect(t.texto()).toContain('Não foi possível excluir a ficha');
    expect(t.app.router.url).toBe('/treino/fichas/1');
  });

  it('CA6: com a exclusão em curso, "Voltar" e Esc não fecham a confirmação', async () => {
    const t = await abrirFicha();
    await t.carregar();
    await t.acionar(t.botao('Excluir ficha'));
    await t.acionar(t.botao('Excluir'));

    await t.acionar(t.botao('Voltar'));
    await t.teclar(t.um('dialog'), 'Escape');

    expect(t.app.tela.querySelector('dialog')).not.toBeNull();
    expect(t.botao('Voltar').getAttribute('aria-disabled')).toBe('true');
    t.app.http.expectOne(URL_A).flush(null, { status: 204, statusText: 'No Content' });
    await t.app.assentar();
    expect(t.app.router.url).toBe('/treino/fichas');
  });

  it('CA6: ficha que já não existe conta como excluída', async () => {
    const t = await abrirFicha();
    await t.carregar();
    await t.acionar(t.botao('Excluir ficha'));
    await t.acionar(t.botao('Excluir'));

    await t.falhar(URL_A, 404, { detail: 'Ficha não encontrada.' });

    expect(t.app.router.url).toBe('/treino/fichas');
  });

  it('CA5: consulta só depois de uma pausa, e a letra seguinte cancela a anterior', async () => {
    const t = await abrirFicha();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));
    const nome = t.daLinha('exercicio');
    const busca = (r: { url: string }) => r.url === URL_DOS_EXERCICIOS;

    await t.digitar(nome, 'S');
    await t.digitar(nome, 'Su');
    t.app.http.expectNone(busca);
    const primeira = await t.app.chamada(busca);
    expect(primeira.request.params.get('trecho')).toBe('Su');

    await t.digitar(nome, 'Sup');
    expect(primeira.cancelled).toBe(true);
    await t.sugerir(['Supino reto']);
    expect(t.opcoes().map(textoDe)).toEqual(['Supino reto', 'Criar “Sup”']);
  });
});
