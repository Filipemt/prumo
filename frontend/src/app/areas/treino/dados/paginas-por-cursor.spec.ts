import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { Pagina } from './historico';
import { PaginasPorCursor } from './paginas-por-cursor';

describe('PaginasPorCursor', () => {
  let pedidos: { antes: number | null; resposta: Subject<Pagina<number>> }[];
  let paginas: PaginasPorCursor<number>;

  beforeEach(() => {
    pedidos = [];
    paginas = new PaginasPorCursor<number>((antes) => {
      const resposta = new Subject<Pagina<number>>();
      pedidos.push({ antes, resposta });
      return resposta;
    }, TestBed.inject(DestroyRef));
  });

  const responder = (itens: number[], proximo: number | null = null) =>
    pedidos.at(-1)!.resposta.next({ itens, proximo });
  const falhar = () => pedidos.at(-1)!.resposta.error(new Error());

  it('começa carregando e só diz vazio depois de uma resposta', () => {
    paginas.carregar();
    expect(paginas.estado()).toBe('carregando');

    responder([]);
    expect(paginas.estado()).toBe('vazio');
  });

  it('na falha mostra erro, e carregar de novo repete o começo', () => {
    paginas.carregar();
    falhar();
    expect(paginas.estado()).toBe('erro');

    paginas.carregar();
    expect(paginas.estado()).toBe('carregando');
    responder([1]);
    expect(paginas.estado()).toBe('conteudo');
    expect(pedidos.map((p) => p.antes)).toEqual([null, null]);
  });

  it('não repete o pedido que já está em curso, nem o que já respondeu', () => {
    paginas.carregar();
    paginas.carregar();
    responder([1]);
    paginas.carregar();

    expect(pedidos).toHaveLength(1);
  });

  it('junta as páginas pelo cursor, um pedido por vez, sem repetição nem falta', () => {
    const chegadas: number[] = [];
    paginas.carregar();
    responder([5, 4], 4);
    paginas.carregarMais((i) => chegadas.push(i));
    paginas.carregarMais((i) => chegadas.push(i));
    expect(paginas.carregandoMais()).toBe(true);
    responder([3, 2], 2);
    paginas.carregarMais((i) => chegadas.push(i));
    responder([1]);
    paginas.carregarMais((i) => chegadas.push(i));

    expect(paginas.itens()).toEqual([5, 4, 3, 2, 1]);
    expect(pedidos.map((p) => p.antes)).toEqual([null, 4, 2]);
    expect(chegadas).toEqual([2, 4]);
    expect(paginas.temMais()).toBe(false);
  });

  it('se a próxima página falhar, mantém as lidas e pede o mesmo trecho de novo', () => {
    paginas.carregar();
    responder([2], 2);
    paginas.carregarMais(() => undefined);
    falhar();

    expect(paginas.falhouMais()).toBe(true);
    expect(paginas.itens()).toEqual([2]);
    paginas.carregarMais(() => undefined);
    expect(paginas.falhouMais()).toBe(false);
    responder([1]);
    expect(paginas.itens()).toEqual([2, 1]);
    expect(pedidos.map((p) => p.antes)).toEqual([null, 2, 2]);
  });
});
