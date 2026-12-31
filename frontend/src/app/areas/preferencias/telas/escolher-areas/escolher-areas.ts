import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AREAS_OPCIONAIS, DESCRICAO_DAS_AREAS } from '@estrutura/areas';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { Halo } from '@componentes/halo/halo';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { retirarRotaPedida } from '@nucleo/sessao/rota-pedida';
import { AreasLigadas, ChaveDeArea } from '@nucleo/sessao/usuario';
import { CartaoDeArea } from '../../componentes/cartao-de-area/cartao-de-area';

/** Primeiro acesso: a pessoa desmarca o que não usa e continua. Contas antigas veem uma vez. */
@Component({
  selector: 'app-escolher-areas',
  imports: [Alerta, Botao, CartaoDeArea, Halo],
  templateUrl: './escolher-areas.html',
  styleUrl: './escolher-areas.css',
})
export class EscolherAreas {
  private readonly conta = inject(AreasDaConta);
  private readonly router = inject(Router);

  protected readonly opcoes = AREAS_OPCIONAIS.map((area) => ({
    ...area,
    descricao: DESCRICAO_DAS_AREAS[area.chave],
  }));
  /** Começa tudo marcado: quem só quer continuar não precisa fazer nada. */
  protected readonly marcadas = signal<AreasLigadas>({
    financas: true,
    treino: true,
    tarefas: true,
    agenda: true,
  });
  protected readonly salvando = signal(false);
  protected readonly falhou = signal(false);

  protected alternar(chave: ChaveDeArea, marcada: boolean): void {
    this.marcadas.update((atuais) => ({ ...atuais, [chave]: marcada }));
  }

  protected continuar(): void {
    this.salvando.set(true);
    this.falhou.set(false);
    this.conta.salvar(this.marcadas()).subscribe({
      next: () => void this.router.navigateByUrl(retirarRotaPedida() ?? '/'),
      error: () => {
        this.salvando.set(false);
        this.falhou.set(true);
      },
    });
  }
}
