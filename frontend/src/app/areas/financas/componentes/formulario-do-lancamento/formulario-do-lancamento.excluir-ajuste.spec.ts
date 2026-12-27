import { abrirComLancamentos, URL_DOS_LANCAMENTOS } from '../../testes/formulario';
import { abrirLista, DEZEMBRO } from '../../testes/lista';
import { lancamento, URL_DO_RESUMO } from '../../dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';

const SALDO = lancamento(51, 'AJUSTE_SALDO', -12.5, -12.5, '', '2026-12-15');
const RENDIMENTO = lancamento(52, 'AJUSTE_INVESTIDO', 30, 0, '', '2026-12-14');
const NEGATIVO = 'O saldo investido ficaria negativo em 05/12/2026.';

/** O `Intl` separa o "R$" com espaço inseparável. */
const corrido = (texto: string) => texto.replace(/\s+/g, ' ');

async function abrir(ajuste = SALDO) {
  const f = await abrirComLancamentos({ ultimos: [ajuste] });
  await f.acionar(f.tela().querySelector<HTMLElement>('li[appLinhaDeLancamento] button')!);
  const dados = () =>
    [...f.dialogo()!.querySelectorAll('li[appLinhaDeDetalhe]')].map((linha) =>
      corrido([...linha.querySelectorAll('span')].map(textoDe).join(': ')),
    );
  const titulo = () => textoDe(f.dialogo()!.querySelector('h2'));
  return { ...f, dados, titulo };
}

async function confirmarExclusao(f: Awaited<ReturnType<typeof abrir>>) {
  await f.acionar(f.botaoDe('Excluir lançamento'));
  await f.acionar(f.botaoDe('Excluir'));
  return f.escritas();
}

describe('Finanças: ver e excluir um ajuste', () => {
  afterEach(() => sessionStorage.clear());

  for (const [ajuste, titulo, valor, data] of [
    [SALDO, 'Ajuste de saldo', '− R$ 12,50', '15 dez'],
    [RENDIMENTO, 'Ajuste do saldo investido', '+ R$ 30,00', '14 dez'],
  ] as const) {
    it(`CA6: ${titulo}: mostra os dados e não deixa editar`, async () => {
      const f = await abrir(ajuste);

      expect(f.titulo()).toBe(titulo);
      expect(f.dados()).toEqual([`Diferença: ${valor}`, `Data: ${data}`]);
      expect(f.dialogo()!.querySelector('form, input, select, textarea')).toBeNull();
      expect(f.botaoDe('Salvar')).toBeUndefined();
      expect(document.activeElement).toBe(f.botaoDe('Fechar'));
      // Sem formulário, as categorias não são pedidas.
      expect(f.app.http.match((p) => p.url.endsWith('/categorias'))).toHaveLength(0);
    });
  }

  it('CA6: excluir pede confirmação e só então apaga', async () => {
    const f = await abrir();

    await f.acionar(f.botaoDe('Excluir lançamento'));
    expect(f.titulo()).toBe('Excluir lançamento?');
    expect(corrido(textoDe(f.dialogo()!.querySelector('#folha-texto')))).toBe(
      'Ajuste de saldo · -R$ 12,50 · 15 dez. Não dá para desfazer.',
    );
    expect(f.escritas()).toHaveLength(0);
    await f.acionar(f.botaoDe('Excluir'));

    const [envio] = f.escritas();
    expect(envio.request.method).toBe('DELETE');
    expect(envio.request.url).toBe(`${URL_DOS_LANCAMENTOS}/51`);
    envio.flush({});
    await f.app.assentar();
    expect(f.dialogo()).toBeNull();
    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(1);
  });

  it('CA6: "Voltar" na confirmação volta aos dados sem apagar', async () => {
    const f = await abrir();
    await f.acionar(f.botaoDe('Excluir lançamento'));

    await f.acionar(f.botaoDe('Voltar'));

    expect(f.dados()).toHaveLength(2);
    expect(f.escritas()).toHaveLength(0);
    expect(document.activeElement).toBe(f.botaoDe('Excluir lançamento'));
  });

  it('CA7: a recusa por saldo investido negativo mostra a mensagem da API e nada muda', async () => {
    const f = await abrir(RENDIMENTO);
    const [envio] = await confirmarExclusao(f);

    envio.flush({ detail: NEGATIVO }, { status: 409, statusText: 'Conflict' });
    await f.app.assentar();

    expect(textoDe(f.dialogo()!.querySelector('app-alerta'))).toBe(NEGATIVO);
    expect(f.titulo()).toBe('Excluir lançamento?');
    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(0);
    expect(f.tela().querySelectorAll('li[appLinhaDeLancamento]')).toHaveLength(1);
  });

  it('CA8: a falha ao excluir um ajuste mostra o erro e deixa tentar de novo', async () => {
    const f = await abrir();
    const [envio] = await confirmarExclusao(f);

    envio.flush(null, { status: 500, statusText: 'Falha' });
    await f.app.assentar();

    expect(textoDe(f.dialogo()!.querySelector('app-alerta'))).toContain(
      'Não houve confirmação ao excluir.',
    );
    await f.acionar(f.botaoDe('Excluir'));
    expect(f.escritas()[0].request.url).toBe(`${URL_DOS_LANCAMENTOS}/51`);
  });

  it('CA6: na lista do mês, o ajuste também abre com os dados', async () => {
    const f = await abrirLista(DEZEMBRO);
    await f.responder([SALDO]);

    await f.acionar(f.linhas()[0].querySelector('button')!);

    expect(textoDe(f.dialogo()!.querySelector('h2'))).toBe('Ajuste de saldo');
    expect(f.dialogo()!.querySelector('form')).toBeNull();
  });
});
