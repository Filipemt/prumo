import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AREAS, Area } from './areas';
import { Icone } from '../componentes/icone';

/** Navegação do celular. Tarefas fica fora: é acessada por Hoje (decisão do dono). */
@Component({
  selector: 'app-barra-inferior',
  imports: [RouterLink, RouterLinkActive, Icone],
  templateUrl: './barra-inferior.html',
  styleUrl: './barra-inferior.css',
})
export class BarraInferior {
  /** Os dois grupos ficam um de cada lado do botão Adicionar. */
  protected readonly grupos: Area[][] = [
    [AREAS.hoje, AREAS.financas],
    [AREAS.treino, AREAS.agenda],
  ];
}
