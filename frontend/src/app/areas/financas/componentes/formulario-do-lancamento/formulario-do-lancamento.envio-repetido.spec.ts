import { abrirComLancamentos } from '../../testes/formulario';
import { URL_DO_RESUMO } from '../../dados/testes/resumo';

const REDE = { status: 0, statusText: 'Unknown Error' };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

describe('Finanças: repetir um lançamento novo', () => {
  afterEach(() => sessionStorage.clear());

  async function abrirELancar() {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    /** Salva, confere que saiu um pedido só e responde com a falha dada. */
    const salvarComFalha = async (falha = REDE, corpo: object | null = null) => {
      await f.salvar();
      const [envio, ...outros] = f.escritas();
      expect(outros).toHaveLength(0);
      envio.flush(corpo, falha);
      await f.app.assentar();
      return envio.request.headers.get('Idempotency-Key');
    };
    return { f, salvarComFalha };
  }

  it('CA12: a mesma chave vai em toda nova tentativa do mesmo formulário', async () => {
    const { f, salvarComFalha } = await abrirELancar();

    const primeira = await salvarComFalha();
    await f.preencher({ valor: '11' });
    const segunda = await salvarComFalha();

    expect(primeira).toMatch(UUID);
    expect(segunda).toBe(primeira);
  });

  it('CA12: a tela não reenvia sozinha', async () => {
    const { f, salvarComFalha } = await abrirELancar();

    await salvarComFalha();

    expect(f.escritas()).toHaveLength(0);
  });

  it('CA12: outro formulário leva outra chave', async () => {
    const { f, salvarComFalha } = await abrirELancar();
    const primeira = await salvarComFalha();

    await f.acionar(f.botaoDe('Cancelar'));
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });

    expect(await salvarComFalha()).not.toBe(primeira);
  });

  it('CA13: avisado de que já estava gravado, atualiza os valores e mantém o digitado', async () => {
    const { f, salvarComFalha } = await abrirELancar();
    await salvarComFalha();
    await f.preencher({ valor: '11' });
    const detail = 'Este lançamento já tinha sido gravado, e a mudança não foi salva.';

    await salvarComFalha(
      { status: 409, statusText: 'Conflict' },
      {
        detail,
        codigo: 'LANCAMENTO_JA_GRAVADO',
      },
    );

    expect(f.alerta()).toBe(detail);
    expect(f.campo('valor').value).toBe('11');
    f.app.http.expectOne(URL_DO_RESUMO);
  });
});
