import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LinhaDeTarefa } from '../linha-de-tarefa/linha-de-tarefa';
import { LinhaDeTarefaEditavel } from './linha-de-tarefa-editavel';

@Component({
  imports: [LinhaDeTarefa, LinhaDeTarefaEditavel],
  template: `<ul>
      <li
        appLinhaDeTarefaEditavel
        titulo="Alongar"
        [concluida]="concluida()"
        (alternar)="pedidos = pedidos + 1"
        (mover)="passos.push($event)"
      ></li>
    </ul>
    <ul>
      <li appLinhaDeTarefa titulo="Ler" [concluida]="false" (alternar)="pedidos = pedidos + 1"></li>
    </ul>`,
})
class Hospede {
  readonly concluida = signal(false);
  pedidos = 0;
  passos: number[] = [];
}

async function montar() {
  const fixture = TestBed.createComponent(Hospede);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const tela = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    hospede: fixture.componentInstance,
    tela,
    caixas: [...tela.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')],
  };
}

describe('Linhas de tarefa', () => {
  it('o toque no título pede a marcação e não muda o círculo sozinho', async () => {
    const { hospede, caixas, tela, fixture } = await montar();

    for (const titulo of tela.querySelectorAll<HTMLElement>('.titulo')) {
      titulo.click();
    }
    await fixture.whenStable();

    expect(hospede.pedidos).toBe(2);
    expect(caixas.map((caixa) => caixa.checked)).toEqual([false, false]);
  });

  it('o círculo mostra o estado informado, também depois de um toque', async () => {
    const { hospede, caixas, fixture } = await montar();

    caixas[0].click();
    hospede.concluida.set(true);
    await fixture.whenStable();

    expect(caixas[0].checked).toBe(true);
  });

  it('as setas na alça pedem para mover', async () => {
    const { hospede, tela } = await montar();
    const alca = tela.querySelector<HTMLElement>('.alca')!;

    for (const key of ['ArrowUp', 'ArrowDown', 'Enter']) {
      alca.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }

    expect(hospede.passos).toEqual([-1, 1]);
  });
});
