import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Icone } from '../componentes/icone';
import { textoDe } from '../testes/texto';
import { ConteudoDoPainel, EstadoDoPainel } from './conteudo-do-painel';

/** Como uma área vai usar: o conteúdo dela projetado e o estado vindo da carga. */
@Component({
  imports: [ConteudoDoPainel],
  template: `
    <app-conteudo-do-painel titulo="Dinheiro" icone="financas" [estado]="estado()">
      <strong>saldo fictício</strong>
    </app-conteudo-do-painel>
  `,
})
class AreaDeTeste {
  readonly estado = signal<EstadoDoPainel>('carregando');
}

describe('Conteúdo do painel', () => {
  it('o conteúdo da área só aparece depois da carga com sucesso', async () => {
    const fixture = TestBed.createComponent(AreaDeTeste);
    const tela = fixture.nativeElement as HTMLElement;
    const visivel = async (estado: EstadoDoPainel) => {
      fixture.componentInstance.estado.set(estado);
      await fixture.whenStable();
      return tela.querySelector('strong') !== null;
    };

    const falha = { tentarDeNovo: () => undefined };
    for (const estado of ['carregando', falha, 'vazio', 'em-breve'] as const) {
      expect(await visivel(estado)).toBe(false);
    }
    expect(await visivel('conteudo')).toBe(true);
    expect(textoDe(tela.querySelector('[role=status]'))).toBe('Dinheiro: carregado');
  });

  it('"Tentar de novo" tem o ícone do design', async () => {
    const fixture = TestBed.createComponent(AreaDeTeste);
    fixture.componentInstance.estado.set({ tentarDeNovo: () => undefined });
    await fixture.whenStable();

    const icone = fixture.debugElement.query(By.css('button')).query(By.directive(Icone));

    expect((icone.componentInstance as Icone).nome()).toBe('tentar-de-novo');
  });
});
