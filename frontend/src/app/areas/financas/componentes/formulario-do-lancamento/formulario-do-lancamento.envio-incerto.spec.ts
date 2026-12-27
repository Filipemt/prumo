import { abrirComLancamentos } from '../../testes/formulario';
import { RESUMO, URL_DO_RESUMO, gasto } from '../../dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';

const INCERTAS = [
  { status: 0, statusText: 'Unknown Error' },
  { status: 408, statusText: 'Request Timeout' },
  { status: 500, statusText: 'Internal Server Error' },
  { status: 504, statusText: 'Gateway Timeout' },
];
const CERTAS = [
  { status: 400, statusText: 'Bad Request' },
  { status: 409, statusText: 'Conflict' },
];
const GRAVADO = {
  ...RESUMO,
  ultimosLancamentos: [gasto(90, 10, 'gravado sem resposta'), ...RESUMO.ultimosLancamentos],
};

type Acao = 'criar' | 'editar' | 'excluir';

describe('Finanças: envio que falha sem certeza', () => {
  afterEach(() => sessionStorage.clear());

  /** Abre o formulário, manda o pedido da ação e o devolve sem resposta. */
  async function enviar(acao: Acao) {
    const f = await abrirComLancamentos();
    if (acao === 'criar') {
      await f.lancar();
      await f.preencher({ valor: '10', categoriaId: '1' });
      await f.salvar();
    } else {
      await f.editar();
      if (acao === 'editar') {
        await f.salvar();
      } else {
        await f.acionar(f.botaoDe('Excluir lançamento'));
        await f.acionar(f.botaoDe('Excluir'));
      }
    }
    const [envio] = f.escritas();
    const falhar = async (falha: { status: number; statusText: string }) => {
      envio.flush(null, falha);
      await f.app.assentar();
    };
    const fechar = async () => {
      f.dialogo()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await f.app.assentar();
      // Na confirmação, o primeiro Esc volta ao formulário.
      if (f.dialogo()) {
        f.dialogo()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await f.app.assentar();
      }
      expect(f.dialogo()).toBeNull();
    };
    const buscas = () => f.app.http.match(URL_DO_RESUMO);
    return { f, falhar, fechar, buscas };
  }

  for (const acao of ['criar', 'editar', 'excluir'] as const) {
    for (const falha of INCERTAS) {
      it(`${acao} com ${falha.status}: ao fechar, busca o mês de novo e mostra o que foi gravado`, async () => {
        const { f, falhar, fechar, buscas } = await enviar(acao);
        await falhar(falha);
        expect(f.alerta()).toContain('Não houve confirmação');
        expect(f.alerta()).not.toContain('Não foi possível');
        expect(buscas()).toHaveLength(0);

        await fechar();

        const [busca, ...outras] = buscas();
        expect(outras).toHaveLength(0);
        busca.flush(GRAVADO);
        await f.app.assentar();
        expect(textoDe(f.tela())).toContain('gravado sem resposta');
      });
    }

    for (const falha of CERTAS) {
      it(`${acao} recusado com ${falha.status}: fechar não busca de novo`, async () => {
        const { falhar, fechar, buscas } = await enviar(acao);
        await falhar(falha);

        await fechar();

        expect(buscas()).toHaveLength(0);
      });
    }

    it(`${acao} que falha depois de fechado: busca de novo e manda conferir a lista`, async () => {
      const { f, falhar, fechar, buscas } = await enviar(acao);
      await fechar();

      await falhar(INCERTAS[0]);

      expect(buscas()).toHaveLength(1);
      expect(f.alerta()).toContain('não houve confirmação ao');
      expect(f.alerta()).not.toContain('não foi possível');
      expect(f.alerta()).toContain('Confira a lista');
    });
  }

  for (const [acao, status] of [
    ['criar', 201],
    ['editar', 200],
    ['excluir', 200],
  ] as const) {
    it(`${acao}: sucesso com o corpo cortado é falta de confirmação, e a lista é buscada`, async () => {
      const f = await abrirComLancamentos();
      if (acao === 'criar') {
        await f.lancar();
        await f.preencher({ valor: '10', categoriaId: '1' });
        await f.salvar();
      } else {
        await f.editar();
        if (acao === 'editar') {
          await f.salvar();
        } else {
          await f.acionar(f.botaoDe('Excluir lançamento'));
          await f.acionar(f.botaoDe('Excluir'));
        }
      }

      // O que o `HttpClient` entrega quando o JSON de um 2xx chega pela metade.
      f.escritas()[0].error(new ProgressEvent('error'), { status });
      await f.app.assentar();

      expect(f.alerta()).toContain('Não houve confirmação');
      f.dialogo()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await f.app.assentar();
      if (f.dialogo()) {
        f.dialogo()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await f.app.assentar();
      }
      expect(f.app.http.match(URL_DO_RESUMO)).toHaveLength(1);
    });
  }

  it('a recusa que chega depois de fechado continua dizendo que não foi possível', async () => {
    const { f, falhar, fechar } = await enviar('criar');
    await fechar();

    await falhar(CERTAS[1]);

    expect(f.alerta()).toContain('não foi possível salvar.');
  });

  it('uma recusa depois da falha incerta não apaga a dúvida: fechar ainda busca', async () => {
    const { f, falhar, fechar, buscas } = await enviar('criar');
    await falhar(INCERTAS[0]);
    await f.salvar();
    f.escritas()[0].flush(null, CERTAS[1]);
    await f.app.assentar();

    await fechar();

    expect(buscas()).toHaveLength(1);
  });

  it('se a nova busca também falhar, mostra o erro da tela com "Tentar de novo"', async () => {
    const { f, falhar, fechar, buscas } = await enviar('editar');
    await falhar(INCERTAS[0]);
    await fechar();

    buscas()[0].flush(null, INCERTAS[2]);
    await f.app.assentar();

    expect(textoDe(f.tela())).toContain('Não foi possível carregar suas finanças');
    const tentar = [...f.tela().querySelectorAll('button')].find(
      (botao) => textoDe(botao) === 'Tentar de novo',
    )!;
    tentar.click();
    await f.app.assentar();
    expect(buscas()).toHaveLength(1);
  });
});
