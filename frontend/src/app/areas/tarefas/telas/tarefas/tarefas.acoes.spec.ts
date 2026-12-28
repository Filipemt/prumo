import { abrirTarefas } from '../../testes/tela';
import { DIA, URL_DAS_TAREFAS as URL, avulsa, diaria } from '../../dados/testes/tarefas';

async function aberta() {
  const t = await abrirTarefas();
  await t.responder();
  const editar = async (titulo: string) =>
    t.acionar(t.linha(titulo).querySelector<HTMLElement>(`[aria-label="Editar “${titulo}”"]`)!);
  const doDialogo = <T extends HTMLElement>(seletor: string) =>
    t.dialogo()!.querySelector<T>(seletor)!;
  return { ...t, editar, doDialogo };
}

describe('Tarefas: marcar, editar, remover e ordenar', () => {
  afterEach(() => sessionStorage.clear());

  it('CA4: marcar e desmarcar muda o estado sem mudar a posição', async () => {
    const t = await aberta();

    await t.acionar(t.linha('Alongar').querySelector('input')!);

    expect(t.linha('Alongar').querySelector('input')!.checked).toBe(true);
    expect(t.titulos('Diárias')).toEqual(['Beber água', 'Alongar', 'Ler 10 páginas']);
    expect(t.texto()).toContain('2 de 3 feitas');
    t.app.http
      .expectOne({ method: 'PUT', url: `${URL}/2/conclusoes/${DIA}` })
      .flush(diaria(2, 'Alongar', true));
    await t.app.assentar();

    await t.acionar(t.linha('Alongar').querySelector('input')!);
    expect(t.linha('Alongar').querySelector('input')!.checked).toBe(false);
    t.app.http.expectOne({ method: 'DELETE', url: `${URL}/2/conclusoes/${DIA}` });
  });

  it('falha ao marcar volta ao que era e avisa', async () => {
    const t = await aberta();
    await t.acionar(t.linha('Alongar').querySelector('input')!);

    await t.falhar(`${URL}/2/conclusoes/${DIA}`);
    await t.responder();

    expect(t.linha('Alongar').querySelector('input')!.checked).toBe(false);
    expect(t.texto()).toContain('Não foi possível marcar “Alongar”.');
  });

  it('CA5: na avulsa, muda título e prazo e o foco volta ao lápis', async () => {
    const t = await aberta();
    await t.editar('Pagar o aluguel');
    expect(t.doDialogo<HTMLInputElement>('input[name="prazo"]').value).toBe('2026-12-29');

    await t.digitar(t.doDialogo<HTMLTextAreaElement>('textarea'), 'Pagar a luz');
    await t.digitar(t.doDialogo<HTMLInputElement>('input[name="prazo"]'), '');
    await t.enviar(t.dialogo()!);
    const pedido = t.app.http.expectOne({ method: 'PUT', url: `${URL}/4` });
    expect(pedido.request.body).toEqual({ titulo: 'Pagar a luz', prazo: null });
    pedido.flush(avulsa(4, 'Pagar a luz'));
    await t.app.assentar();

    expect(t.dialogo()).toBeNull();
    expect(t.titulos('Avulsas')).toEqual(['Pagar a luz', 'Comprar lâmpada']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Editar “Pagar a luz”');
  });

  it('CA5: na diária não há prazo, e a falha mantém o que foi digitado', async () => {
    const t = await aberta();
    await t.editar('Alongar');
    expect(t.dialogo()!.querySelector('input[type="date"]')).toBeNull();

    await t.digitar(t.doDialogo<HTMLTextAreaElement>('textarea'), 'Alongar mais');
    await t.enviar(t.dialogo()!);
    await t.falhar(`${URL}/2`);
    await t.responder();

    expect(t.doDialogo<HTMLTextAreaElement>('textarea').value).toBe('Alongar mais');
    expect(t.dialogo()!.textContent).toContain('Não foi possível salvar a tarefa');
  });

  it('CA6: remover pede confirmação e tira a tarefa da lista', async () => {
    const t = await aberta();
    await t.editar('Alongar');

    await t.acionar(t.botao('Remover tarefa'));
    expect(t.dialogo()!.textContent).toContain('“Alongar” deixa de repetir a partir de hoje.');
    t.app.http.expectNone(`${URL}/2`);

    await t.acionar(t.botao('Remover'));
    t.app.http
      .expectOne({ method: 'DELETE', url: `${URL}/2` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await t.app.assentar();

    expect(t.dialogo()).toBeNull();
    expect(t.titulos('Diárias')).toEqual(['Beber água', 'Ler 10 páginas']);
    expect(document.activeElement).toBe(t.campo('Diárias'));
  });

  it('a tarefa que já não existe só oferece fechar', async () => {
    const t = await aberta();
    await t.editar('Alongar');
    await t.enviar(t.dialogo()!);

    await t.falhar(`${URL}/2`, 404, { detail: 'Tarefa não encontrada.' });
    await t.responder();

    expect(t.dialogo()!.textContent).toContain('Tarefa não encontrada.');
    expect(t.botao('Salvar')).toBeUndefined();
    await t.acionar(t.botao('Fechar'));
    expect(t.dialogo()).toBeNull();
  });

  it('CA7: a seta na alça reordena, envia a seção inteira e anuncia', async () => {
    const t = await aberta();
    const alca = t.linha('Ler 10 páginas').querySelector<HTMLElement>('.alca')!;

    alca.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await t.app.assentar();

    expect(t.titulos('Diárias')).toEqual(['Beber água', 'Ler 10 páginas', 'Alongar']);
    const pedido = t.app.http.expectOne({ method: 'PUT', url: `${URL}/ordem` });
    expect(pedido.request.body).toEqual({ tipo: 'DIARIA', ids: [1, 3, 2] });
    expect(t.secao('Diárias').textContent).toContain('movida para a posição 2 de 3');
    expect(document.activeElement?.getAttribute('aria-label')).toContain('Ler 10 páginas');
  });

  it('CA7: na ponta, a seta não faz nada', async () => {
    const t = await aberta();

    t.linha('Beber água')
      .querySelector('.alca')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await t.app.assentar();

    t.app.http.expectNone(`${URL}/ordem`);
  });
});
