import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { abrirFinancas } from '../../testes/financas';
import { HOJE, abrirComLancamentos } from '../../testes/formulario';
import { RESUMO, URL_DO_RESUMO } from '../../dados/testes/resumo';

describe('Finanças: datas, envio e leitor de tela', () => {
  afterEach(() => sessionStorage.clear());

  it('depois da virada do dia, o dia novo é aceito e o seletor o oferece', async () => {
    let agora = new Date('2026-12-24T02:59:00Z');
    const financas = await abrirFinancas('/financas', true, [
      { provide: RELOGIO, useValue: () => agora },
    ]);
    await financas.responder(RESUMO);
    financas.tela().querySelector<HTMLElement>('.lancar-no-cabecalho')!.click();
    await financas.app.assentar();
    const data = financas.tela().querySelector<HTMLInputElement>('[name="data"]')!;
    expect(data.max).toBe('2026-12-23');

    agora = new Date('2026-12-24T03:01:00Z');
    data.focus();
    await financas.app.assentar();
    expect(data.max).toBe('2026-12-24');

    data.value = '2026-12-24';
    data.dispatchEvent(new Event('input'));
    financas.tela().querySelector<HTMLElement>('button[type="submit"]')!.click();
    await financas.app.assentar();
    expect(data.getAttribute('aria-invalid')).toBeNull();
  });

  it('o dia máximo é o do fuso do aparelho, e não o de São Paulo', async () => {
    // 00h30 do dia 30 em São Paulo, ainda 22h30 do dia 29 em Nova York.
    const agora = new Date('2026-12-30T03:30:00Z');
    const financas = await abrirFinancas('/financas', true, [
      { provide: RELOGIO, useValue: () => agora },
      { provide: FUSO, useValue: () => 'America/New_York' },
    ]);
    await financas.responder(RESUMO);

    financas.tela().querySelector<HTMLElement>('.lancar-no-cabecalho')!.click();
    await financas.app.assentar();

    const data = financas.tela().querySelector<HTMLInputElement>('[name="data"]')!;
    expect(data.max).toBe('2026-12-29');
    expect(data.value).toBe('2026-12-29');
  });

  it('a virada do dia vale na conferência, mesmo sem tocar na data', async () => {
    let agora = new Date('2026-12-24T02:59:00Z');
    const financas = await abrirFinancas('/financas', true, [
      { provide: RELOGIO, useValue: () => agora },
    ]);
    await financas.responder(RESUMO);
    financas.tela().querySelector<HTMLElement>('.lancar-no-cabecalho')!.click();
    await financas.app.assentar();
    const data = financas.tela().querySelector<HTMLInputElement>('[name="data"]')!;
    data.value = '2026-12-24';
    data.dispatchEvent(new Event('input'));

    agora = new Date('2026-12-24T03:01:00Z');
    financas.tela().querySelector<HTMLElement>('button[type="submit"]')!.click();
    await financas.app.assentar();

    expect(data.getAttribute('aria-invalid')).toBeNull();
  });

  for (const [data, erro] of [
    ['1899-12-31', 'Informe uma data a partir de 1900-01-01.'],
    ['1900-01-01', ''],
  ]) {
    it(`CA4: a data ${data} ${erro ? 'é recusada' : 'é aceita'}`, async () => {
      const f = await abrirComLancamentos();
      await f.lancar();
      await f.preencher({ valor: '10', categoriaId: '1', data });

      await f.salvar();

      expect(f.erroDe('data')).toBe(erro);
      expect(f.escritas()).toHaveLength(erro ? 0 : 1);
    });
  }

  it('CA7: durante o envio os campos ficam parados', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });

    await f.salvar();

    for (const nome of ['tipo', 'valor', 'categoriaId', 'descricao', 'data']) {
      expect(f.campo(nome).matches(':disabled'), nome).toBe(true);
    }
  });

  it('CA3: enquanto busca de novo depois de gravar, a tela continua desenhada', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();

    f.escritas()[0].flush({});
    await f.app.assentar();

    expect(f.app.http.match(URL_DO_RESUMO)).toHaveLength(1);
    expect(f.tela().querySelector('app-carregando-financas')).toBeNull();
    expect(f.textoDos('li[appLinhaDeLancamento]')).toHaveLength(4);
  });

  it('o leitor de tela ouve que salvou e que excluiu', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1', data: HOJE });
    await f.salvar();
    f.escritas()[0].flush({});
    await f.app.assentar();
    expect(f.anuncio()).toBe('Lançamento salvo');

    await f.editar();
    expect(f.anuncio()).not.toBe('Lançamento salvo');
    await f.acionar(f.botaoDe('Excluir lançamento'));
    await f.acionar(f.botaoDe('Excluir'));
    f.escritas()[0].flush({});
    await f.app.assentar();

    expect(f.anuncio()).toBe('Lançamento excluído');
  });

  it('a confirmação liga o que será excluído aos botões e à folha', async () => {
    const f = await abrirComLancamentos();
    await f.editar();

    await f.acionar(f.botaoDe('Excluir lançamento'));

    const texto = f.dialogo()!.querySelector('#folha-texto')!;
    expect(texto.textContent).toContain('Não dá para desfazer');
    for (const alvo of [f.dialogo()!, f.botaoDe('Voltar'), f.botaoDe('Excluir')]) {
      expect(alvo.getAttribute('aria-describedby')).toBe('folha-texto');
    }
  });

  it('CA6: "Voltar" durante a exclusão mostra que é uma exclusão em curso', async () => {
    const f = await abrirComLancamentos();
    await f.editar();
    await f.acionar(f.botaoDe('Excluir lançamento'));
    await f.acionar(f.botaoDe('Excluir'));

    await f.acionar(f.botaoDe('Voltar'));

    const principal = f.dialogo()!.querySelector('button[type="submit"]')!;
    expect(principal.textContent!.trim()).toBe('Excluindo…');
    expect(f.escritas()).toHaveLength(1);
  });

  for (const [tamanho, erro] of [
    [201, 'Use até 200 caracteres.'],
    [200, ''],
  ] as const) {
    it(`CA4: descrição com ${tamanho} caracteres ${erro ? 'é recusada' : 'é enviada'}`, async () => {
      const f = await abrirComLancamentos();
      await f.lancar();
      await f.preencher({ valor: '10', categoriaId: '1', descricao: 'x'.repeat(tamanho) });

      await f.salvar();

      expect(f.erroDe('descricao')).toBe(erro);
      expect(f.campo('descricao').value).toHaveLength(tamanho);
      expect(f.escritas()).toHaveLength(erro ? 0 : 1);
    });
  }
});
