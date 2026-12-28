import { Component, computed, input } from '@angular/core';

/** Componente "Barra de progresso" do design: quanto do total já foi feito. */
@Component({
  selector: 'app-barra-de-progresso',
  templateUrl: './barra-de-progresso.html',
  styleUrl: './barra-de-progresso.css',
})
export class BarraDeProgresso {
  readonly rotulo = input.required<string>();
  readonly feitas = input.required<number>();
  readonly total = input.required<number>();

  protected readonly contagem = computed(() => `${this.feitas()} de ${this.total()}`);
  protected readonly largura = computed(() =>
    this.total() ? (100 * this.feitas()) / this.total() : 0,
  );
}
