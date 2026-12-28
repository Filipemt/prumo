import { textoDe } from '@testes/texto';
import {
  FICHAS,
  SEMANA,
  URL_DAS_FICHAS,
  URL_DA_SEMANA,
  URL_DOS_EXERCICIOS,
} from '../../dados/testes/treino';
import { abrirTreino } from '../../testes/tela';

const URL_A = `${URL_DAS_FICHAS}/1`;

async function abrir(url = '/treino/fichas/1') {
  const t = await abrirTreino(url);
  const linhas = () => [...t.app.tela.querySelectorAll<HTMLElement>('li')];
  const nomes = () =>
    linhas().map((li) => li.querySelector('input')?.value ?? textoDe(li.querySelector('.nome')));
  const campo = (nome: string) => t.um<HTMLInputElement>(`input[name="${nome}"]`);
  const daLinha = (rotulo: string) => t.um<HTMLInputElement>(`li.aberta input[name^="${rotulo}-"]`);
  const editar = (nome: string) => t.acionar(t.um(`[aria-label="Editar “${nome}”"]`));
  const salvar = () => t.acionar(t.botao('Salvar'));
  const carregar = async () => {
    await t.responder(URL_A, FICHAS[0]);
    await t.responder(URL_DA_SEMANA, SEMANA);
  };
  /** Responde a busca de sugestões feita pelo último texto digitado. */
  const sugerir = async (nomesAchados: string[]) => {
    const pedido = await t.app.chamada((r) => r.url === URL_DOS_EXERCICIOS);
    pedido.flush({ exercicios: nomesAchados.map((nome, id) => ({ id, nome })) });
    await t.app.assentar();
    return pedido;
  };
  const opcoes = () => [...t.app.tela.querySelectorAll<HTMLElement>('[role="option"]')];
  return { ...t, linhas, nomes, campo, daLinha, editar, salvar, carregar, sugerir, opcoes };
}

const ORIGINAL = ['Supino reto', 'Crucifixo', 'Mergulho no banco'];

describe('Ficha: edição', () => {
  it('CA3: nada é gravado antes de "Salvar", que manda a ficha inteira', async () => {
    const t = await abrir();
    await t.carregar();

    await t.digitar(t.campo('nome'), '  Treino A+  ');
    await t.digitar(t.campo('descricao'), '   ');
    await t.editar('Supino reto');
    await t.digitar(t.daLinha('series'), '5');
    await t.acionar(t.um('li.aberta input[role="switch"]'));
    await t.editar('Crucifixo');
    await t.acionar(t.botao('Remover'));
    await t.acionar(t.botao('Adicionar exercício'));
    await t.digitar(t.daLinha('exercicio'), 'Flexão');
    await t.digitar(t.daLinha('series'), '3');
    await t.digitar(t.daLinha('repeticoes'), '15');
    await t.digitar(t.daLinha('descanso'), '0');
    t.app.http.expectNone((r) => r.method !== 'GET');

    await t.salvar();
    const pedido = t.app.http.expectOne(URL_A);
    expect(pedido.request.method).toBe('PUT');
    const base = { pesoDoCorpo: false };
    expect(pedido.request.body).toEqual({
      nome: 'Treino A+',
      descricao: null,
      exercicios: [
        {
          ...base,
          nome: 'Supino reto',
          series: 5,
          repeticoes: 10,
          descansoSegundos: 90,
          pesoDoCorpo: true,
        },
        {
          ...base,
          nome: 'Mergulho no banco',
          series: 3,
          repeticoes: 12,
          descansoSegundos: 60,
          pesoDoCorpo: true,
        },
        { ...base, nome: 'Flexão', series: 3, repeticoes: 15, descansoSegundos: 0 },
      ],
    });
    pedido.flush(FICHAS[0]);
    await t.app.assentar();
    expect(t.app.router.url).toBe('/treino/fichas');
  });

  it('CA3: ficha nova é criada com POST', async () => {
    const t = await abrir('/treino/fichas/nova');

    await t.digitar(t.campo('nome'), 'Treino C');
    await t.salvar();

    const pedido = t.app.http.expectOne(URL_DAS_FICHAS);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual({ nome: 'Treino C', descricao: null, exercicios: [] });
    expect(t.texto()).not.toContain('Excluir ficha');
  });

  it('CA3: "Cancelar" descarta', async () => {
    const t = await abrir();
    await t.carregar();
    await t.digitar(t.campo('nome'), 'Outro nome');

    await t.acionar(t.botao('Cancelar'));

    expect(t.app.router.url).toBe('/treino/fichas');
    t.app.http.expectNone((r) => r.method !== 'GET');
  });

  it('CA3: campos inválidos não são enviados; cada um diz o que falta e a linha abre', async () => {
    const t = await abrir();
    await t.carregar();
    await t.editar('Crucifixo');
    await t.digitar(t.daLinha('series'), '0');
    await t.digitar(t.daLinha('repeticoes'), '2,5');
    await t.digitar(t.daLinha('descanso'), '');
    await t.editar('Supino reto');

    await t.salvar();

    t.app.http.expectNone(URL_A);
    expect(textoDe(t.um('li.aberta'))).toContain('Use 1 ou mais.');
    expect(textoDe(t.um('li.aberta'))).toContain('Use 0 ou mais.');
    expect(document.activeElement).toBe(t.daLinha('series'));
  });

  it('CA4: as setas na alça mudam a ordem, que vai no "Salvar"', async () => {
    const t = await abrir();
    await t.carregar();

    await t.teclar(t.linhas()[0].querySelector<HTMLElement>('.alca')!, 'ArrowDown');

    expect(t.nomes()).toEqual(['Crucifixo', 'Supino reto', 'Mergulho no banco']);
    expect(document.activeElement).toBe(t.linhas()[1].querySelector('.alca'));
    await t.salvar();
    const corpo = t.app.http.expectOne(URL_A).request.body as { exercicios: { nome: string }[] };
    expect(corpo.exercicios.map((e) => e.nome)).toEqual(t.nomes());
  });

  it('CA4: na primeira linha, a seta para cima não muda nada', async () => {
    const t = await abrir();
    await t.carregar();

    await t.teclar(t.linhas()[0].querySelector<HTMLElement>('.alca')!, 'ArrowUp');

    expect(t.nomes()).toEqual(ORIGINAL);
  });

  it('CA5: sugere os cadastrados; Enter escolhe o ativo sem salvar a ficha', async () => {
    const t = await abrir();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));
    const nome = t.daLinha('exercicio');

    await t.digitar(nome, 'Sup');
    expect(t.opcoes()).toHaveLength(0);
    const pedido = await t.sugerir(['Supino reto', 'Supino inclinado']);
    expect(pedido.request.params.get('trecho')).toBe('Sup');
    expect(t.opcoes().map(textoDe)).toEqual(['Supino reto', 'Supino inclinado', 'Criar “Sup”']);

    await t.teclar(nome, 'ArrowDown');
    const enter = await t.teclar(nome, 'Enter');

    expect(nome.value).toBe('Supino inclinado');
    expect(enter.defaultPrevented).toBe(true);
    expect(t.opcoes()).toHaveLength(0);
  });

  it('CA5: "Criar" mantém o digitado; nome igual a um cadastrado não oferece criar', async () => {
    const t = await abrir();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));
    const nome = t.daLinha('exercicio');

    await t.digitar(nome, 'Rosca');
    await t.sugerir([]);
    await t.acionar(t.opcoes()[0]);
    expect(nome.value).toBe('Rosca');
    expect(t.opcoes()).toHaveLength(0);

    await t.digitar(nome, 'supino reto');
    await t.sugerir(['Supino reto']);
    expect(t.opcoes().map(textoDe)).toEqual(['Supino reto']);
  });

  it('CA5: se a busca falha, avisa e deixa criar o digitado', async () => {
    const t = await abrir();
    await t.carregar();
    await t.acionar(t.botao('Adicionar exercício'));

    await t.digitar(t.daLinha('exercicio'), 'Rosca');
    (await t.app.chamada((r) => r.url === URL_DOS_EXERCICIOS)).flush(null, {
      status: 500,
      statusText: 'Falha',
    });
    await t.app.assentar();

    expect(t.texto()).toContain('Não foi possível buscar as sugestões.');
    expect(t.opcoes().map(textoDe)).toEqual(['Criar “Rosca”']);
  });

  it('CA6: excluir pede confirmação, diz os dias afetados e "Voltar" não apaga', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.botao('Excluir ficha'));
    expect(t.texto()).toContain(
      'Treino A é apagado, e segunda e domingo ficam como descanso. O histórico de treinos não muda.',
    );
    await t.acionar(t.botao('Voltar'));
    expect(t.app.tela.querySelector('dialog')).toBeNull();
    t.app.http.expectNone(URL_A);

    await t.acionar(t.botao('Excluir ficha'));
    await t.acionar(t.botao('Excluir'));
    const pedido = t.app.http.expectOne(URL_A);
    expect(pedido.request.method).toBe('DELETE');
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await t.app.assentar();
    expect(t.app.router.url).toBe('/treino/fichas');
  });

  it('CA6: se excluir falha, a confirmação fica e avisa', async () => {
    const t = await abrir();
    await t.carregar();

    await t.acionar(t.botao('Excluir ficha'));
    await t.acionar(t.botao('Excluir'));
    await t.falhar(URL_A);

    expect(t.texto()).toContain('Não foi possível excluir a ficha');
    expect(t.app.router.url).toBe('/treino/fichas/1');
  });

  it('CA7: carregando e erro não mostram a ficha vazia; "Tentar de novo" relê', async () => {
    const t = await abrir();
    const semDados = () => {
      for (const texto of ['Nenhum', 'Sem dia', 'Salvar']) {
        expect(t.texto()).not.toContain(texto);
      }
    };
    expect(t.texto()).toContain('Carregando ficha');
    semDados();

    await t.falhar(URL_DA_SEMANA);
    expect(t.texto()).toContain('Não foi possível carregar a ficha');
    semDados();

    t.app.http.match(URL_A);
    await t.acionar(t.botao('Tentar de novo'));
    await t.carregar();
    expect(t.nomes()).toEqual(ORIGINAL);
  });

  it('CA7: ficha que não existe diz isso, sem "Tentar de novo"', async () => {
    const t = await abrir();
    await t.falhar(URL_A, 404);

    expect(t.texto()).toContain('Ficha não encontrada');
    expect(t.texto()).not.toContain('Tentar de novo');
  });

  it('CA7: falha ao salvar não perde o digitado e permite repetir', async () => {
    const t = await abrir();
    await t.carregar();
    await t.digitar(t.campo('nome'), 'Meu nome novo');

    await t.salvar();
    expect(t.botao('Salvando…')).toBeDefined();
    await t.acionar(t.botao('Salvando…'));
    await t.falhar(URL_A);

    expect(t.texto()).toContain('Não foi possível salvar a ficha');
    expect(t.campo('nome').value).toBe('Meu nome novo');
    await t.salvar();
    t.app.http.expectOne(URL_A);
  });

  it('CA7: criação sem resposta manda conferir antes de repetir', async () => {
    const t = await abrir('/treino/fichas/nova');
    await t.digitar(t.campo('nome'), 'Treino C');

    await t.salvar();
    await t.falhar(URL_DAS_FICHAS);

    expect(t.texto()).toContain('confira em Fichas antes de salvar de novo');
  });

  it('a recusa da API aparece no campo da linha enviada naquela posição', async () => {
    const t = await abrir();
    await t.carregar();

    await t.salvar();
    await t.falhar(URL_A, 400, {
      detail: 'Confira os campos.',
      erros: { 'exercicios[1].series': 'Use 1 ou mais.' },
    });

    expect(textoDe(t.um('li.aberta'))).toContain('Use 1 ou mais.');
    expect(t.daLinha('exercicio').value).toBe('Crucifixo');
  });
});
