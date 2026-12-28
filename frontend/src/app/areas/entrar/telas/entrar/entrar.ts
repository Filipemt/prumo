import { Component, computed, input } from '@angular/core';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { Halo } from '@componentes/halo/halo';
import { Icone } from '@componentes/icone/icone';
import { URL_DO_LOGIN } from '@nucleo/sessao/auth-api';
import { mensagemDeLogin } from './mensagens-de-login';
import { Previa } from '../../componentes/previa/previa';

@Component({
  selector: 'app-entrar',
  imports: [Halo, EstadoDeErro, Icone, Previa],
  templateUrl: './entrar.html',
  styleUrl: './entrar.css',
})
export class Entrar {
  /** Parâmetro `?erro=` com que o backend devolve o navegador. */
  readonly erro = input<string>();

  protected readonly mensagem = computed(() => mensagemDeLogin(this.erro()));
  protected readonly urlDoLogin = URL_DO_LOGIN;
}
