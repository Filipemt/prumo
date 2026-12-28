import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CampoNumerico } from '@componentes/campo-numerico/campo-numerico';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { ReservaNoTopo } from '@componentes/reserva-no-topo/reserva-no-topo';
import { emReais, lerValorReal } from '@nucleo/formato/dinheiro';
import { EnvioDaFolha } from '../../envios/envio-da-folha';
import { EnviosFalhos } from '../envios-falhos/envios-falhos';
import { nomeDoTipo } from '../../dados/lancamento-na-tela';
import { LancamentosApi, TipoDeAjuste } from '../../dados/lancamentos-api';

const TEXTOS = {
  AJUSTE_SALDO: { saldo: 'saldo', ajustado: 'Saldo ajustado' },
  AJUSTE_INVESTIDO: { saldo: 'saldo investido', ajustado: 'Saldo investido ajustado' },
};

/**
 * Informar quanto há de verdade no saldo ou no saldo investido. A diferença é a API que calcula.
 * Quem o usa o cria para abrir e o remove quando ele avisa `fechado`.
 */
@Component({
  selector: 'app-folha-do-ajuste',
  imports: [Alerta, Botao, CampoNumerico, EnviosFalhos, FolhaInferior, ReservaNoTopo],
  templateUrl: './folha-do-ajuste.html',
  styleUrl: '../formulario-do-lancamento/formulario-do-lancamento.css',
})
export class FolhaDoAjuste {
  readonly tipo = input.required<TipoDeAjuste>();
  /** O valor que a API diz haver agora. */
  readonly atual = input.required<number>();
  readonly fechado = output();
  /** Diz o que foi gravado, antes de `fechado`. */
  readonly gravado = output<string>();

  private readonly api = inject(LancamentosApi);
  private readonly envio = new EnvioDaFolha();

  /** Por valor informado, o atual que a folha mostrava na primeira vez que ele foi enviado. */
  private readonly atualNoPrimeiroEnvio = new Map<number, number>();

  protected readonly falhas = this.api.falhasTardias;
  protected readonly aviso = this.envio.aviso;
  protected readonly enviando = this.envio.enviando;
  protected readonly valor = signal('');
  protected readonly erro = signal<string | undefined>(undefined);
  /** O valor informado, quando ele já era o atual e nada foi criado. */
  private readonly semDiferenca = signal<number | null>(null);
  protected readonly nada = computed(() => this.semDiferenca() !== null);

  protected readonly titulo = computed(() =>
    this.nada() ? 'Nada a ajustar' : `Ajustar ${TEXTOS[this.tipo()].saldo}`,
  );
  protected readonly texto = computed(() => {
    const { saldo } = TEXTOS[this.tipo()];
    const igual = this.semDiferenca();
    if (igual !== null) {
      return `O ${saldo} já é ${emReais(igual)}. Nenhum ajuste foi criado.`;
    }
    const nome = saldo.replace('s', 'S');
    return `${nome} atual: ${emReais(this.atual())}. Informe quanto há de verdade.`;
  });

  protected mudar(valor: string): void {
    this.valor.set(valor);
    this.erro.set(undefined);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) {
      return;
    }
    this.aviso.set(null);
    const lido = lerValorReal(this.valor());
    if ('erro' in lido) {
      this.apontar(lido.erro);
      return;
    }
    const tipo = this.tipo();
    const { valor } = lido;
    if (tipo === 'AJUSTE_INVESTIDO' && valor < 0) {
      this.apontar('O saldo investido não pode ser negativo.');
      return;
    }
    // O resumo pode ser lido de novo entre um envio e outro, já com o que o primeiro gravou.
    const antes = this.atualNoPrimeiroEnvio.get(valor) ?? this.atual();
    this.atualNoPrimeiroEnvio.set(valor, antes);
    this.envio.enviar(this.api.ajustar({ tipo, valorReal: valor }), {
      acao: 'salvar',
      qual: `${nomeDoTipo(tipo)} para ${emReais(valor)}`,
      campos: ['valorReal'],
      gravado: ({ lancamento }, repetido) => {
        // "Nada a criar" ao repetir um envio sem resposta, com um valor que não era o atual, é o
        // ajuste que já tinha sido gravado.
        if (!lancamento && !(repetido && valor !== antes)) {
          this.semDiferenca.set(valor);
          this.envio.focar('.fechar');
          return;
        }
        this.gravado.emit(TEXTOS[tipo].ajustado);
        this.fechado.emit();
      },
      recusado: ({ valorReal }) => this.apontar(valorReal),
    });
  }

  /** O botão do aviso sumiu: o foco segue dentro da folha. */
  protected focarNaFolha(): void {
    this.envio.focar('[name="valorReal"]:enabled, .principal, .fechar');
  }

  private apontar(erro: string | undefined): void {
    this.erro.set(erro);
    this.envio.focar('[name="valorReal"]');
  }
}
