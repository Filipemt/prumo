import { abrirComLancamentos } from '../../testes/formulario';
import { lancamento } from '../../dados/testes/resumo';

async function falharDepoisDeFechado(
  f: Awaited<ReturnType<typeof abrirComLancamentos>>,
  valores: string[],
) {
  const envios = [];
  for (const valor of valores) {
    await f.lancar();
    await f.preencher({ valor, categoriaId: '1' });
    await f.salvar();
    envios.push(...f.escritas());
    await f.acionar(f.botaoDe('Cancelar'));
  }
  for (const envio of envios) {
    envio.error(new ProgressEvent('error'));
    await f.app.assentar();
  }
}

describe('Finanças: falha de envio já fechado', () => {
  afterEach(() => sessionStorage.clear());

  it('diz qual envio falhou, e duas falhas ficam juntas', async () => {
    const f = await abrirComLancamentos();

    await falharDepoisDeFechado(f, ['10', '20']);

    const linhas = f.textoDos('app-alerta li').map((linha) => linha.replace(/\s/g, ' '));
    expect(linhas).toEqual([
      'Gasto de R$ 10,00 em 23 dez: não houve confirmação ao salvar.',
      'Gasto de R$ 20,00 em 23 dez: não houve confirmação ao salvar.',
    ]);
  });

  it('não some ao sair de Finanças e voltar, nem ao gravar outro', async () => {
    const f = await abrirComLancamentos();
    await falharDepoisDeFechado(f, ['10']);
    await f.lancar();
    await f.preencher({ valor: '5', categoriaId: '1' });
    await f.salvar();
    f.escritas()[0].flush({});
    await f.app.assentar();
    expect(f.textoDos('app-alerta li')).toHaveLength(1);

    f.app.abrir('/treino');
    (await f.app.chamada('/api/auth/me')).flush({});
    await f.app.assentar();
    f.app.abrir('/financas');
    (await f.app.chamada('/api/auth/me')).flush({});
    await f.app.assentar();

    expect(f.textoDos('app-alerta li')).toHaveLength(1);
  });

  it('com outra folha aberta, o aviso fica nela, e uma vez só', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();
    const [envio] = f.escritas();
    await f.acionar(f.botaoDe('Cancelar'));
    await f.lancar();

    envio.error(new ProgressEvent('error'));
    await f.app.assentar();

    expect(f.tela().querySelectorAll('app-alerta')).toHaveLength(1);
    expect(f.dialogo()!.querySelector('app-alerta li')).not.toBeNull();
  });

  it('"Dispensar" tira o aviso', async () => {
    const f = await abrirComLancamentos();
    await falharDepoisDeFechado(f, ['10']);

    await f.acionar(
      [...f.tela().querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Dispensar')!,
    );

    expect(f.tela().querySelector('app-alerta')).toBeNull();
  });

  it('"Dispensar" com um ajuste aberto deixa o foco no "Fechar" da folha', async () => {
    const ajuste = lancamento(51, 'AJUSTE_SALDO', -12.5, -12.5, '', '2026-12-15');
    const f = await abrirComLancamentos({ ultimos: [ajuste] });
    await falharDepoisDeFechado(f, ['10']);
    await f.acionar(f.tela().querySelector<HTMLElement>('li[appLinhaDeLancamento] button')!);

    await f.acionar(f.botaoDe('Dispensar'));

    expect(f.dialogo()!.querySelector('app-alerta')).toBeNull();
    expect(document.activeElement).toBe(f.botaoDe('Fechar'));
  });
});
