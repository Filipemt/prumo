import { Component, ElementRef, computed, input, model, output, viewChild } from '@angular/core';
import { diaEMes } from '@nucleo/formato/datas';
import { ErroDeCampo } from '../erro-de-campo/erro-de-campo';
import { Icone } from '../icone/icone';

let campos = 0;

/**
 * Componente "Campo rápido" do design: o título, o "Prazo" opcional e os erros. Enter envia. O
 * "Estado" segue o foco e `erroDoTitulo`.
 */
@Component({
  selector: 'app-campo-rapido',
  imports: [ErroDeCampo, Icone],
  templateUrl: './campo-rapido.html',
  styleUrl: './campo-rapido.css',
})
export class CampoRapido {
  /** O nome do campo para quem usa leitor de tela. */
  readonly rotulo = input.required<string>();
  readonly valor = model.required<string>();
  readonly prazo = model('');
  readonly comPrazo = input(false);
  /** A primeira data que o seletor oferece. */
  readonly primeiroDia = input<string>();
  readonly erroDoTitulo = input<string>();
  readonly erroDoPrazo = input<string>();
  /** Enquanto envia, o texto fica parado e um segundo Enter não grava de novo. */
  readonly enviando = input(false);
  readonly enviar = output<void>();

  protected readonly id = `campo-rapido-${++campos}`;
  protected readonly rotuloDoPrazo = computed(() =>
    this.prazo() ? diaEMes(this.prazo()) : 'Prazo',
  );

  private readonly titulo = viewChild.required<ElementRef<HTMLInputElement>>('titulo');

  focar(): void {
    this.titulo().nativeElement.focus();
  }

  protected submeter(evento: Event): void {
    evento.preventDefault();
    if (!this.enviando()) {
      this.enviar.emit();
    }
  }

  protected digitar(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }

  protected escolher(evento: Event): void {
    this.prazo.set((evento.target as HTMLInputElement).value);
  }

  /** O campo de data é transparente: o clique nele abre o seletor. */
  protected abrirSeletor(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    try {
      campo.showPicker?.();
    } catch {
      // Sem seletor próprio, o campo continua aceitando a data digitada.
    }
  }
}
