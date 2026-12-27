import { Directive, input } from '@angular/core';
import { NomeDoIcone } from '../botoes/icone';

/**
 * O que "Estado de erro" e "Estado vazio" têm em comum: ícone no selo, título, texto e, se houver,
 * uma ação. A estrutura e o estilo estão em `estado.html` e `estado.css`.
 */
@Directive()
export abstract class Estado {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
  abstract readonly icone: () => NomeDoIcone;
}
