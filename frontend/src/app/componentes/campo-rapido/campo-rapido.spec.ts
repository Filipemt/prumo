import { TestBed } from '@angular/core/testing';
import { CampoRapido } from './campo-rapido';

async function montar(dados: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(CampoRapido);
  for (const [nome, valor] of Object.entries({ rotulo: 'Nova diária', valor: '', ...dados })) {
    fixture.componentRef.setInput(nome, valor);
  }
  let envios = 0;
  fixture.componentInstance.enviar.subscribe(() => envios++);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const tela = fixture.nativeElement as HTMLElement;
  return {
    tela,
    envios: () => envios,
    submeter: () =>
      tela.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })),
    campo: tela.querySelector<HTMLInputElement>('input[name="titulo"]')!,
  };
}

describe('Campo rápido', () => {
  it('envia pelo formulário, que o Enter submete, também com o prazo ao lado', async () => {
    const { tela, envios, submeter } = await montar({ comPrazo: true });

    submeter();

    expect(envios()).toBe(1);
    // Com dois campos, o Enter só submete se houver um botão de envio.
    expect(tela.querySelector('form button[type="submit"]')).not.toBeNull();
  });

  it('enquanto envia, não envia de novo e o texto fica parado', async () => {
    const { envios, submeter, campo } = await montar({ enviando: true });

    submeter();

    expect(envios()).toBe(0);
    expect(campo.readOnly).toBe(true);
  });

  it('o prazo só existe quando pedido, e mostra a data escolhida', async () => {
    expect((await montar()).tela.querySelector('input[type="date"]')).toBeNull();

    const { tela } = await montar({ comPrazo: true, prazo: '2026-12-24' });

    expect(tela.querySelector('.prazo span')!.textContent).toBe('24 dez');
  });

  it('o erro é anunciado e ligado ao campo', async () => {
    const { tela, campo } = await montar({ erroDoTitulo: 'Escreva o título da tarefa.' });

    const erro = tela.querySelector('[role="alert"]')!;
    expect(erro.textContent?.trim()).toBe('Escreva o título da tarefa.');
    expect(campo.getAttribute('aria-describedby')).toBe(erro.id);
  });
});
