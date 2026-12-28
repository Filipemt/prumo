import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ListaDeTarefas } from './lista-de-tarefas';
import { DIA, TAREFAS, URL_DAS_TAREFAS as URL, avulsa, diaria } from './testes/tarefas';

const FALHA = { status: 500, statusText: 'Erro' };

let lista: ListaDeTarefas;
let http: HttpTestingController;

function preparar(): void {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), ListaDeTarefas],
  });
  lista = TestBed.inject(ListaDeTarefas);
  http = TestBed.inject(HttpTestingController);
}

/** Devolve cópias: a lista não pode mudar o que o teste usa como base. */
const hoje = () => structuredClone(TAREFAS);
const ler = () => http.expectOne({ method: 'GET', url: URL });

function carregada(): void {
  lista.carregar();
  ler().flush(hoje());
}

const ids = (secao: 'diarias' | 'avulsas') => lista[secao]().map(({ id }) => id);
const tarefa = (id: number) => [...lista.diarias(), ...lista.avulsas()].find((t) => t.id === id)!;

describe('Lista de tarefas: leitura', () => {
  beforeEach(preparar);
  afterEach(() => http.verify());

  it('fica em carregando até a resposta e então tem as duas seções e o dia', () => {
    lista.carregar();
    expect(lista.estado()).toBe('carregando');

    ler().flush(hoje());

    expect(lista.estado()).toBe('conteudo');
    expect(lista.dia()).toBe(DIA);
    expect(ids('diarias')).toEqual([1, 2, 3]);
    expect(ids('avulsas')).toEqual([4, 5]);
  });

  it('com falha fica em erro, e carregar de novo volta a carregando', () => {
    lista.carregar();
    ler().flush(null, FALHA);
    expect(lista.estado()).toBe('erro');

    lista.carregar();
    expect(lista.estado()).toBe('carregando');
    ler().flush(hoje());
    expect(lista.estado()).toBe('conteudo');
  });

  it('uma releitura que falha não apaga o que já estava na tela', () => {
    carregada();

    lista.carregar();
    expect(lista.estado()).toBe('conteudo');
    ler().flush(null, FALHA);

    expect(lista.estado()).toBe('conteudo');
    expect(ids('diarias')).toEqual([1, 2, 3]);
  });
});

describe('Lista de tarefas: criar, editar e remover', () => {
  beforeEach(() => {
    preparar();
    carregada();
  });
  afterEach(() => http.verify());

  it('CA2: a tarefa criada entra no fim da própria seção', () => {
    lista.criar({ tipo: 'DIARIA', titulo: 'Meditar', prazo: null }).subscribe();
    const pedido = http.expectOne({ method: 'POST', url: URL });
    expect(pedido.request.body).toEqual({ tipo: 'DIARIA', titulo: 'Meditar', prazo: null });
    pedido.flush(diaria(9, 'Meditar'));

    expect(ids('diarias')).toEqual([1, 2, 3, 9]);
    expect(ids('avulsas')).toEqual([4, 5]);
  });

  it('CA5: a edição troca a tarefa sem mudar a posição', () => {
    lista.editar(tarefa(4), { titulo: 'Pagar a luz', prazo: null }).subscribe();
    const pedido = http.expectOne({ method: 'PUT', url: `${URL}/4` });
    expect(pedido.request.body).toEqual({ titulo: 'Pagar a luz', prazo: null });
    pedido.flush(avulsa(4, 'Pagar a luz'));

    expect(ids('avulsas')).toEqual([4, 5]);
    expect(tarefa(4)).toEqual(avulsa(4, 'Pagar a luz'));
  });

  it('CA6: a removida sai da lista só depois da resposta', () => {
    lista.remover(tarefa(2)).subscribe();
    expect(ids('diarias')).toEqual([1, 2, 3]);
    http
      .expectOne({ method: 'DELETE', url: `${URL}/2` })
      .flush(null, { status: 204, statusText: 'No Content' });

    expect(ids('diarias')).toEqual([1, 3]);
  });

  it('gravar durante uma leitura relê, para a resposta antiga não desfazer a gravação', () => {
    lista.carregar();
    const antiga = ler();

    lista.criar({ tipo: 'AVULSA', titulo: 'Nova', prazo: null }).subscribe();
    http.expectOne({ method: 'POST', url: URL }).flush(avulsa(9, 'Nova'));

    expect(antiga.cancelled).toBe(true);
    const nova = hoje();
    nova.avulsas.push(avulsa(9, 'Nova'));
    ler().flush(nova);
    expect(ids('avulsas')).toEqual([4, 5, 9]);
  });

  for (const status of [0, 404, 409, 500]) {
    it(`uma gravação que falha com ${status} relê a lista e repassa o erro`, () => {
      let recebido = 0;
      lista
        .editar(tarefa(4), { titulo: 'x', prazo: null })
        .subscribe({ error: (erro) => (recebido = erro.status) });
      const pedido = http.expectOne(`${URL}/4`);
      if (status) {
        pedido.flush(null, { status, statusText: 'Erro' });
      } else {
        pedido.error(new ProgressEvent('error'));
      }

      expect(recebido).toBe(status);
      ler().flush(hoje());
    });
  }

  it('um campo recusado (400) não relê', () => {
    lista.criar({ tipo: 'AVULSA', titulo: '', prazo: null }).subscribe({ error: () => undefined });
    http.expectOne(URL).flush(null, { status: 400, statusText: 'Bad Request' });

    expect(ids('avulsas')).toEqual([4, 5]);
  });
});

describe('Lista de tarefas: marcar', () => {
  beforeEach(() => {
    preparar();
    carregada();
  });
  afterEach(() => http.verify());

  it('CA4: marcar muda o estado na hora, com o dia do servidor, sem mudar a posição', () => {
    lista.alternar(tarefa(2));

    expect(tarefa(2).concluida).toBe(true);
    expect(ids('diarias')).toEqual([1, 2, 3]);
    const pedido = http.expectOne({ method: 'PUT', url: `${URL}/2/conclusoes/${DIA}` });
    pedido.flush(diaria(2, 'Alongar', true));
    expect(tarefa(2).concluida).toBe(true);
  });

  it('CA4: desmarcar apaga a conclusão do dia', () => {
    lista.alternar(tarefa(1));

    expect(tarefa(1).concluida).toBe(false);
    http
      .expectOne({ method: 'DELETE', url: `${URL}/1/conclusoes/${DIA}` })
      .flush(diaria(1, 'Beber água'));
    expect(ids('diarias')).toEqual([1, 2, 3]);
  });

  it('um segundo toque antes da resposta não manda outro pedido', () => {
    lista.alternar(tarefa(2));
    lista.alternar(tarefa(2));

    http.expectOne(`${URL}/2/conclusoes/${DIA}`).flush(diaria(2, 'Alongar', true));
    expect(tarefa(2).concluida).toBe(true);
  });

  it('com falha, volta ao que era e avisa', () => {
    lista.alternar(tarefa(2));
    http.expectOne(`${URL}/2/conclusoes/${DIA}`).flush(null, FALHA);

    expect(tarefa(2).concluida).toBe(false);
    expect(lista.falha()?.titulo).toBe('Não foi possível marcar “Alongar”.');
    ler().flush(hoje());
  });

  it('se o dia mudou, avisa com o texto da API e relê', () => {
    lista.alternar(tarefa(2));
    http
      .expectOne(`${URL}/2/conclusoes/${DIA}`)
      .flush(
        { detail: 'O dia mudou. Atualize a lista.', codigo: 'DIA_ENCERRADO' },
        { status: 409, statusText: 'Conflict' },
      );

    expect(lista.falha()?.titulo).toBe('O dia mudou. Atualize a lista.');
    ler().flush({ ...hoje(), dia: '2026-12-28' });
    expect(lista.dia()).toBe('2026-12-28');
  });
});

describe('Lista de tarefas: reordenar', () => {
  beforeEach(() => {
    preparar();
    carregada();
  });
  afterEach(() => http.verify());

  const ordens = () => http.match({ method: 'PUT', url: `${URL}/ordem` });

  it('CA7: mostra a ordem nova na hora e a envia com a seção inteira', () => {
    lista.reordenar('DIARIA', [3, 1, 2]);

    expect(ids('diarias')).toEqual([3, 1, 2]);
    const [pedido] = ordens();
    expect(pedido.request.body).toEqual({ tipo: 'DIARIA', ids: [3, 1, 2] });
    pedido.flush(hoje());
    expect(ids('diarias')).toEqual([3, 1, 2]);
  });

  it('CA7: duas trocas seguidas são enviadas em ordem, uma depois da outra', () => {
    lista.reordenar('DIARIA', [2, 1, 3]);
    lista.reordenar('DIARIA', [3, 2, 1]);

    const primeiras = ordens();
    expect(primeiras.map((p) => p.request.body.ids)).toEqual([[2, 1, 3]]);
    primeiras[0].flush(hoje());

    const [segunda] = ordens();
    expect(segunda.request.body.ids).toEqual([3, 2, 1]);
    segunda.flush(hoje());
    expect(ids('diarias')).toEqual([3, 2, 1]);
  });

  it('CA7: se a primeira da fila falha, as seguintes da seção não são enviadas', () => {
    lista.reordenar('DIARIA', [2, 1, 3]);
    lista.reordenar('DIARIA', [3, 2, 1]);

    ordens()[0].flush(null, FALHA);

    expect(ordens()).toHaveLength(0);
    expect(ids('diarias')).toEqual([1, 2, 3]);
    // Mesmo sem conseguir reler, a tela fica como o servidor.
    ler().flush(null, FALHA);
    expect(ids('diarias')).toEqual([1, 2, 3]);
  });

  it('CA7: a falha numa seção não descarta a ordem na fila da outra', () => {
    lista.reordenar('DIARIA', [2, 1, 3]);
    lista.reordenar('AVULSA', [5, 4]);

    ordens()[0].flush(null, FALHA);

    const [avulsas] = ordens();
    expect(avulsas.request.body).toEqual({ tipo: 'AVULSA', ids: [5, 4] });
    ler().flush(hoje());
    avulsas.flush(hoje());
  });

  it('CA7: depois de uma falha, uma nova troca é enviada', () => {
    lista.reordenar('DIARIA', [2, 1, 3]);
    ordens()[0].flush(null, FALHA);
    ler().flush(hoje());

    lista.reordenar('DIARIA', [3, 1, 2]);

    ordens()[0].flush(hoje());
    expect(ids('diarias')).toEqual([3, 1, 2]);
  });

  it('com falha, volta à ordem anterior e avisa', () => {
    lista.reordenar('AVULSA', [5, 4]);
    ordens()[0].flush(null, FALHA);

    expect(ids('avulsas')).toEqual([4, 5]);
    expect(lista.falha()?.titulo).toBe('Não foi possível salvar a nova ordem.');
    ler().flush(hoje());
  });
});
