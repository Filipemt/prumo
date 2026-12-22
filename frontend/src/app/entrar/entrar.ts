import { Halo } from '../componentes/halo';
import { Component, computed, input } from '@angular/core';
import { EstadoDeErro } from '../componentes/estado-de-erro';
import { Icone } from '../componentes/icone';
import { URL_DO_LOGIN } from '../sessao/auth-api';
import { mensagemDeLogin } from './mensagens-de-login';

@Component({
  selector: 'app-entrar',
  imports: [Halo, EstadoDeErro, Icone],
  templateUrl: './entrar.html',
  styleUrls: ['./entrar.css', './entrar-indice.css'],
})
export class Entrar {
  /** Parâmetro `?erro=` com que o backend devolve o navegador. */
  readonly erro = input<string>();

  protected readonly mensagem = computed(() => mensagemDeLogin(this.erro()));
  protected readonly urlDoLogin = URL_DO_LOGIN;

  /** Ilustração da tela, fixa e fictícia: nada aqui vem da API. */
  protected readonly indice = [
    { area: 'Agenda', valor: '12:30' },
    { area: 'Tarefas', valor: '3' },
    { area: 'Treino', valor: 'A' },
    { area: 'Dinheiro', valor: '4.280' },
  ];
}
