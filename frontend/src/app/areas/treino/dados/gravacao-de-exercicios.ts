import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, Subject, filter, map, take } from 'rxjs';
import { lerCarga, textoDaCarga } from './carga';
import { SessaoApi } from './sessao-api';
import { ExercicioDoTreino, RegistroDeExercicio } from './sessao-de-treino';

/** O que o usuário mudou num exercício e a API ainda não confirmou. */
export interface Marcacao {
  sessao: number;
  posicao: number;
  feito: boolean;
  /** O texto do campo, como foi digitado. */
  carga: string;
  /** `parada`: nenhum envio em curso nem carga recusada no campo. */
  situacao: 'parada' | 'salvando' | 'invalida';
  /** O último envio falhou. Só um que dê certo apaga, mesmo que o usuário volte a digitar. */
  naoSalvou?: true;
  /** O que o usuário mudou. O outro campo acompanha o servidor, para não voltar atrás. */
  mudou: { feito?: boolean; carga?: boolean };
  /** A mensagem do campo, quando inválida. */
  erro?: string;
}

/** O treino mudou no servidor sem a tela saber; `detalhe` é o que a API disse ao recusar. */
export interface Mudanca {
  detalhe?: string;
}

export interface Gravado {
  sessao: number;
  exercicio: ExercicioDoTreino;
}

type Valores = Pick<Marcacao, 'feito' | 'carga'>;

const chaveDe = (sessao: number, posicao: number) => `${sessao}/${posicao}`;

/**
 * As marcações ainda não salvas e o envio delas. É global para que nada se perca ao sair da tela
 * com um envio em curso ou que falhou.
 */
@Injectable({ providedIn: 'root' })
export class GravacaoDeExercicios {
  private readonly api = inject(SessaoApi);

  private readonly fila = new BehaviorSubject<ReadonlyMap<string, Marcacao>>(new Map());
  private readonly confirmados = new Subject<Gravado>();
  private readonly mudancas = new Subject<Mudanca>();
  /** As que mudaram e foram confirmadas enquanto o envio anterior não respondia. */
  private readonly aReenviar = new Set<string>();
  private readonly enviando = new Set<string>();

  readonly pendentes = toSignal(this.fila, { requireSync: true });
  /** Cada exercício que a API aceitou, como ficou. */
  readonly gravados = this.confirmados.asObservable();

  /** A tela precisa reler o treino. */
  readonly desatualizado = this.mudancas.asObservable();

  /** Uma ação terminou depois de a tela que a pediu ter saído. */
  avisarMudanca(mudanca: Mudanca = {}): void {
    this.mudancas.next(mudanca);
  }

  pendente(sessao: number, posicao: number): Marcacao | undefined {
    return this.pendentes().get(chaveDe(sessao, posicao));
  }

  /** Traz do servidor, lido agora, o que o usuário não mudou. */
  rebasear(sessao: number, exercicios: ExercicioDoTreino[]): void {
    for (const { posicao, feito, carga } of exercicios) {
      const chave = chaveDe(sessao, posicao);
      const marcacao = this.fila.value.get(chave);
      if (marcacao) {
        this.guardar(chave, {
          ...marcacao,
          feito: marcacao.mudou.feito ? marcacao.feito : feito,
          carga: marcacao.mudou.carga ? marcacao.carga : textoDaCarga(carga),
        });
      }
    }
  }

  /** Guarda sem enviar: o usuário ainda está digitando. */
  anotar(sessao: number, posicao: number, valores: Valores, mudou: Marcacao['mudou']): void {
    const chave = chaveDe(sessao, posicao);
    this.aReenviar.delete(chave);
    const anterior = this.fila.value.get(chave);
    this.guardar(chave, {
      sessao,
      posicao,
      ...valores,
      situacao: 'parada',
      naoSalvou: anterior?.naoSalvou,
      mudou: { ...anterior?.mudou, ...mudou },
    });
  }

  /** Envia o que estiver guardado. Um envio por vez em cada exercício. */
  enviar(sessao: number, posicao: number): void {
    const chave = chaveDe(sessao, posicao);
    const marcacao = this.fila.value.get(chave);
    if (!marcacao) {
      return;
    }
    const lida = lerCarga(marcacao.carga);
    if ('erro' in lida) {
      this.guardar(chave, { ...marcacao, situacao: 'invalida', erro: lida.erro });
      return;
    }
    this.guardar(chave, { ...marcacao, situacao: 'salvando', erro: undefined });
    if (this.enviando.has(chave)) {
      this.aReenviar.add(chave);
      return;
    }
    this.enviando.add(chave);
    this.gravar(chave, marcacao, { feito: marcacao.feito, carga: lida.valor });
  }

  /** Sem ter lido o servidor, não se envia: fica como não salvo, para tentar de novo. */
  naoEnviar(sessao: number, posicao: number): void {
    const chave = chaveDe(sessao, posicao);
    const marcacao = this.fila.value.get(chave);
    if (marcacao && marcacao.situacao !== 'salvando') {
      this.guardar(chave, { ...marcacao, naoSalvou: true });
    }
  }

  /** Envia tudo o que falta do treino; emite `true` se nada ficou sem salvar. */
  enviarTudo(sessao: number): Observable<boolean> {
    const doTreino = (fila: ReadonlyMap<string, Marcacao>) =>
      [...fila.values()].filter((marcacao) => marcacao.sessao === sessao);
    for (const { posicao, situacao } of doTreino(this.fila.value)) {
      if (situacao !== 'salvando') {
        this.enviar(sessao, posicao);
      }
    }
    return this.fila.pipe(
      map(doTreino),
      filter((marcacoes) => marcacoes.every((marcacao) => marcacao.situacao !== 'salvando')),
      take(1),
      map((marcacoes) => marcacoes.length === 0),
    );
  }

  esquecer(sessao: number): void {
    const fila = [...this.fila.value].filter(([, marcacao]) => marcacao.sessao !== sessao);
    this.fila.next(new Map(fila));
  }

  private gravar(chave: string, enviada: Marcacao, registro: RegistroDeExercicio): void {
    const { sessao, posicao } = enviada;
    // Sem cancelar ao sair da tela: o pedido pode já ter sido gravado.
    this.api.registrar(sessao, posicao, registro).subscribe({
      next: (treino) => {
        const exercicio = treino.exercicios.find((e) => e.posicao === posicao)!;
        this.confirmados.next({ sessao, exercicio });
        this.concluirEnvio(chave, enviada, null);
      },
      error: (erro: HttpErrorResponse) => {
        this.concluirEnvio(chave, enviada, erro);
        if (erro.status === 404 || erro.status === 409) {
          const corpo = erro.error as { detail?: string } | null;
          this.avisarMudanca({ detalhe: corpo?.detail });
        }
      },
    });
  }

  private concluirEnvio(chave: string, enviada: Marcacao, erro: HttpErrorResponse | null): void {
    this.enviando.delete(chave);
    const atual = this.fila.value.get(chave);
    if (!atual) {
      return;
    }
    const mudou = atual.feito !== enviada.feito || atual.carga !== enviada.carga;
    if (erro) {
      // Mesmo que já se digite outro valor, o que está na tela não foi salvo.
      const situacao = mudou ? atual.situacao : 'parada';
      this.guardar(chave, { ...atual, situacao, naoSalvou: true });
    } else if (mudou) {
      // O que já foi gravado deixa de contar como mudança do usuário.
      const pendente = {
        feito: atual.feito !== enviada.feito,
        carga: atual.carga !== enviada.carga,
      };
      this.guardar(chave, { ...atual, naoSalvou: undefined, mudou: pendente });
    }
    if (this.aReenviar.delete(chave)) {
      this.enviar(atual.sessao, atual.posicao);
    } else if (!erro && !mudou) {
      this.guardar(chave, null);
    }
  }

  private guardar(chave: string, marcacao: Marcacao | null): void {
    const fila = new Map(this.fila.value);
    if (marcacao) {
      fila.set(chave, marcacao);
    } else {
      fila.delete(chave);
    }
    this.fila.next(fila);
  }
}
