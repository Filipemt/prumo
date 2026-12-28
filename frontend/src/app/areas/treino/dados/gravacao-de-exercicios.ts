import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, Subject, filter, map, take } from 'rxjs';
import { lerCarga, textoDaCarga } from './carga';
import { SessaoApi } from './sessao-api';
import { ExercicioDoTreino, RegistroDeExercicio } from './sessao-de-treino';

/** Quais campos o usuário mudou. A releitura muda valores, mas não conta aqui. */
export interface Campos {
  feito?: boolean;
  carga?: boolean;
}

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
  mudou: Campos;
  /** O que ele mudou depois do último envio: só isso o envio em curso não leva. */
  depois: Campos;
  /** Ficou sem sair com um envio em curso: o sucesso dele não o dá por salvo. */
  retida?: true;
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
  anotar(sessao: number, posicao: number, valores: Valores, mudou: Campos): void {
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
      depois: { ...anterior?.depois, ...mudou },
      retida: anterior?.retida,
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
    const confirmada: Marcacao = {
      ...marcacao,
      situacao: 'salvando',
      erro: undefined,
      retida: undefined,
    };
    if (this.enviando.has(chave)) {
      this.guardar(chave, confirmada);
      this.aReenviar.add(chave);
      return;
    }
    const enviada: Marcacao = { ...confirmada, depois: {} };
    this.guardar(chave, enviada);
    this.enviando.add(chave);
    this.gravar(chave, enviada, { feito: enviada.feito, carga: lida.valor });
  }

  /** Sem ter lido o servidor, não se envia: fica como não salvo, para tentar de novo. */
  naoEnviar(sessao: number, posicao: number): void {
    const chave = chaveDe(sessao, posicao);
    const marcacao = this.fila.value.get(chave);
    if (marcacao && marcacao.situacao !== 'salvando') {
      const retida = this.enviando.has(chave) || undefined;
      this.guardar(chave, { ...marcacao, naoSalvou: true, retida });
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
    const reenviar = this.aReenviar.delete(chave);
    const atual = this.fila.value.get(chave);
    if (!atual) {
      return;
    }
    // Nada fica "salvando" sem um pedido em curso.
    const situacao = atual.situacao === 'salvando' ? 'parada' : atual.situacao;
    if (erro) {
      // Depois de uma falha nada sai sozinho: o reenvio lê o servidor antes.
      this.guardar(chave, { ...atual, situacao, naoSalvou: true, retida: undefined });
      return;
    }
    const mudou = {
      feito: !!atual.depois.feito && atual.feito !== enviada.feito,
      carga: !!atual.depois.carga && atual.carga !== enviada.carga,
    };
    if (!mudou.feito && !mudou.carga) {
      this.guardar(chave, null);
      return;
    }
    // O que o usuário não mudou desde o envio está no servidor como foi enviado.
    this.guardar(chave, {
      ...atual,
      feito: mudou.feito ? atual.feito : enviada.feito,
      carga: mudou.carga ? atual.carga : enviada.carga,
      mudou,
      depois: mudou,
      // Com reenvio na fila segue "salvando": quem espera o envio terminar não pode ver um intervalo.
      situacao: reenviar ? atual.situacao : situacao,
      naoSalvou: atual.retida,
      retida: undefined,
    });
    if (reenviar) {
      this.enviar(atual.sessao, atual.posicao);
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
