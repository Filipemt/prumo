import { Component, computed, input } from '@angular/core';
import { EstadoDeErro } from '@componentes/estados/estado-de-erro';
import { Halo } from '@componentes/paineis/halo';
import { Icone } from '@componentes/botoes/icone';
import { URL_DO_LOGIN } from '@nucleo/sessao/auth-api';
import { mensagemDeLogin } from './mensagens-de-login';
import { Previa } from './previa';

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
