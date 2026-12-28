import { URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import { Aplicacao } from '@testes/montar';
import { textoDe } from '@testes/texto';
import { EstadoDoPainel } from '../../componentes/conteudo-do-painel/conteudo-do-painel';
import { Hoje } from './hoje';

/*
 * Os estados comuns aos painéis, exercitados num que ainda não busca dados: a carga e a falha são
 * simuladas escrevendo no estado. Os do painel Dinheiro estão em `painel-dinheiro.spec.ts`.
 */
async function abrirHoje() {
  const app = new Aplicacao();
  app.abrir('/');
  await app.comSessao();
  // Um dia sem tarefas, para o painel delas ficar parado enquanto os outros mudam.
  (await app.chamada(URL_DAS_TAREFAS)).flush({ dia: '2026-12-27', diarias: [], avulsas: [] });
  await app.assentar();
  const paineis = app.componente(Hoje)['paineis'];
  const painelDe = (area: string) => app.elemento(`section.${area}`)!;
  const mudar = async (area: string, estado: EstadoDoPainel) => {
    paineis.find((painel) => painel.area === area)!.estado.set(estado);
    await app.assentar();
  };
  const outros = () => ['agenda', 'tarefas'].map((area) => textoDe(painelDe(area)));
  return { app, paineis, painelDe, mudar, outros };
}

/** Uma falha que ninguém repete, para os casos que só olham a tela. */
const FALHA: EstadoDoPainel = { tentarDeNovo: () => undefined };

const INTACTOS = [
  'Agenda Em breve',
  'Tarefas Tarefas: nada por aqui Nenhuma tarefa para hoje Ver tarefas',
];
const botaoDeRepetir = (painel: HTMLElement) => painel.querySelector('button');

describe('Hoje: estados de cada painel', () => {
  afterEach(() => sessionStorage.clear());

  it('CA4: com falha num painel, só ele mostra erro e "Tentar de novo"', async () => {
    const { app, painelDe, mudar, outros } = await abrirHoje();

    await mudar('treino', FALHA);

    expect(textoDe(painelDe('treino'))).toContain(
      'Treino de hoje: Não foi possível carregar. Tentar de novo',
    );
    expect(botaoDeRepetir(painelDe('treino'))?.textContent?.trim()).toBe('Tentar de novo');
    expect(outros()).toEqual(INTACTOS);
    expect(app.tela.querySelectorAll('section button')).toHaveLength(1);
    expect(app.tela.querySelectorAll('[role=alert]')).toHaveLength(1);
  });

  it('carregando: mostra o esqueleto e anuncia, sem "Em breve", vazio nem erro', async () => {
    const { painelDe, mudar, outros } = await abrirHoje();

    await mudar('treino', 'carregando');

    const painel = painelDe('treino');
    expect(painel.querySelectorAll('app-esqueleto').length).toBeGreaterThan(0);
    expect(textoDe(painel)).toBe('Treino de hoje Carregando Treino de hoje');
    expect(textoDe(painel.querySelector('[role=status]'))).toBe('Carregando Treino de hoje');
    expect(outros()).toEqual(INTACTOS);
  });

  it('erro: "Em breve" some no painel com falha', async () => {
    const { painelDe, mudar } = await abrirHoje();

    await mudar('treino', FALHA);

    expect(textoDe(painelDe('treino'))).not.toContain('Em breve');
  });

  it('erro: não mostra "nada por aqui" nem esqueleto', async () => {
    const { painelDe, mudar } = await abrirHoje();

    await mudar('treino', FALHA);

    expect(textoDe(painelDe('treino'))).not.toMatch(/Nada por aqui|nenhum/i);
    expect(painelDe('treino').querySelector('app-vazio-compacto, app-esqueleto')).toBeNull();
  });

  it('sucesso vazio: mostra o Vazio compacto e anuncia, sem erro', async () => {
    const { painelDe, mudar, outros } = await abrirHoje();

    await mudar('treino', 'vazio');

    const painel = painelDe('treino');
    expect(textoDe(painel.querySelector('app-vazio-compacto'))).toBe('Nada por aqui');
    expect(textoDe(painel.querySelector('[role=status]'))).toBe('Treino de hoje: nada por aqui');
    expect(painel.querySelector('[role=alert], button')).toBeNull();
    expect(outros()).toEqual(INTACTOS);
  });

  it('"Tentar de novo" age só no painel dele', async () => {
    const { painelDe, mudar } = await abrirHoje();
    const chamadas: string[] = [];
    await mudar('treino', { tentarDeNovo: () => chamadas.push('treino') });
    await mudar('agenda', { tentarDeNovo: () => chamadas.push('agenda') });

    botaoDeRepetir(painelDe('treino'))!.click();

    expect(chamadas).toEqual(['treino']);
  });

  it('não há como pôr um painel em erro sem a ação de tentar de novo', async () => {
    const { paineis } = await abrirHoje();

    // Guarda de tipo: se o texto solto voltar a ser um estado, a compilação dos testes falha.
    // @ts-expect-error a falha é um objeto com `tentarDeNovo`
    const semAcao: EstadoDoPainel = 'erro';
    // @ts-expect-error a ação é obrigatória
    const vazia: EstadoDoPainel = {};

    expect([paineis.length, semAcao, vazia]).toHaveLength(3);
  });

  for (const [nome, fim] of [
    ['com sucesso', 'vazio'],
    ['com nova falha', 'erro'],
  ] as const) {
    it(`nova tentativa ${nome}: passa por carregando e o foco continua no painel`, async () => {
      const { app, paineis, painelDe, mudar, outros } = await abrirHoje();
      const treino = paineis.find((painel) => painel.area === 'treino')!;
      const falha: EstadoDoPainel = { tentarDeNovo: () => treino.estado.set('carregando') };
      await mudar('treino', falha);
      const painel = painelDe('treino');

      botaoDeRepetir(painel)!.focus();
      botaoDeRepetir(painel)!.click();
      await app.assentar();

      expect(painel.querySelector('app-esqueleto')).not.toBeNull();
      expect(painel.contains(document.activeElement)).toBe(true);

      await mudar('treino', fim === 'erro' ? falha : fim);

      expect(painel.querySelector('[role=alert]') !== null).toBe(fim === 'erro');
      expect(botaoDeRepetir(painel) !== null).toBe(fim === 'erro');
      expect(painel.querySelector('app-vazio-compacto') !== null).toBe(fim === 'vazio');
      expect(painel.querySelector('app-vazio-compacto[role=alert]')).toBeNull();
      expect(painel.contains(document.activeElement)).toBe(true);
      expect(outros()).toEqual(INTACTOS);
    });
  }
});
