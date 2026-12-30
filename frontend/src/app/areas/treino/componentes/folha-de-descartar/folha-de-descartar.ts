import { Component, computed, inject, input, output } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { FUSO } from '@nucleo/formato/fuso';
import { horaDe } from '../../dados/tempo';

/** A confirmação antes de descartar o treino em andamento. */
@Component({
  selector: 'app-folha-de-descartar',
  imports: [Alerta, Botao, FolhaInferior],
  templateUrl: './folha-de-descartar.html',
  styleUrl: './folha-de-descartar.css',
})
export class FolhaDeDescartar {
  readonly inicio = input.required<string>();
  readonly enviando = input(false);
  readonly aviso = input<Aviso | null>(null);
  readonly confirmar = output<void>();
  readonly voltar = output<void>();

  private readonly fuso = inject(FUSO);

  protected readonly texto = computed(
    () =>
      `O treino iniciado às ${horaDe(this.inicio(), this.fuso())} é apagado, com o que foi marcado. ` +
      'Não dá para desfazer.',
  );
}
