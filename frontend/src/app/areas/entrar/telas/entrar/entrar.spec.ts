import { Aplicacao } from '../../../../testes/montar';

async function abrirEntrar(url = '/entrar'): Promise<Aplicacao> {
  const app = new Aplicacao();
  app.abrir(url);
  await app.semSessao();
  return app;
}

describe('Tela Entrar', () => {
  afterEach(() => sessionStorage.clear());

  it('o botão leva ao início do login por navegação de página inteira', async () => {
    const app = await abrirEntrar();

    const botao = app.elemento<HTMLAnchorElement>('a.google');
    expect(botao?.getAttribute('href')).toBe('/api/auth/login/google');
    expect(botao?.textContent).toContain('Continuar com Google');
  });

  it('sem problema no login, não mostra mensagem', async () => {
    const app = await abrirEntrar();

    expect(app.elemento('[role=alert]')).toBeNull();
  });

  for (const [codigo, titulo] of [
    ['cancelado', 'Login cancelado'],
    ['nao_autorizado', 'Conta não autorizada'],
    ['falha', 'Não foi possível entrar'],
    ['indisponivel', 'Login indisponível'],
    ['limite', 'Muitas tentativas'],
    ['desconhecido', 'Não foi possível entrar'],
    ['toString', 'Não foi possível entrar'],
  ]) {
    it(`CA4: com erro=${codigo} mostra "${titulo}" e posso tentar de novo`, async () => {
      const app = await abrirEntrar(`/entrar?erro=${codigo}`);

      expect(app.elemento('[role=alert] h2')?.textContent?.trim()).toBe(titulo);
      expect(app.elemento('a.google')?.getAttribute('href')).toBe('/api/auth/login/google');
    });
  }

  it('CA9: os números ilustrativos são fixos e não vêm da API', async () => {
    const app = await abrirEntrar();

    const linhas = [...app.tela.querySelectorAll('.indice li')].map((linha) =>
      [...linha.children].map((parte) => parte.textContent?.trim()).join(' '),
    );
    expect(linhas).toEqual([
      '01 · Agenda 12:30',
      '02 · Tarefas 3',
      '03 · Treino A',
      '04 · Dinheiro 4.280',
    ]);
    app.http.verify();
  });
});
