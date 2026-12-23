import { Aplicacao } from '../testes/montar';
import { textoDe } from '../testes/texto';
import { EstadoDoPainel } from './conteudo-do-painel';
import { Hoje } from './hoje';

/*
 * Nenhuma área busca dados ainda: a carga e a falha são simuladas aqui, escrevendo no estado que
 * cada história vai ligar ao próprio serviço.
 */
async function abrirHoje() {
  const app = new Aplicacao();
  app.abrir('/');
  await app.comSessao();
  const paineis = app.componente(Hoje)['paineis'];
  const painelDe = (area: string) => app.elemento(`section.${area}`)!;
  const mudar = async (area: string, estado: EstadoDoPainel) => {
    paineis.find((painel) => painel.area === area)!.estado.set(estado);
    await app.assentar();
  };
  const outros = () => ['agenda', 'tarefas', 'treino'].map((area) => textoDe(painelDe(area)));
  return { app, paineis, painelDe, mudar, outros };
}

const INTACTOS = ['Agenda Em breve', 'Tarefas Ver tarefas Em breve', 'Treino de hoje Em breve'];
const botaoDeRepetir = (painel: HTMLElement) => painel.querySelector('button');

describe('Hoje: estados de cada painel', () => {
  afterEach(() => sessionStorage.clear());

  it('CA4: com falha num painel, só ele mostra erro e "Tentar de novo"', async () => {
    const { app, painelDe, mudar, outros } = await abrirHoje();

    await mudar('dinheiro', 'erro');

    expect(textoDe(painelDe('dinheiro'))).toContain(
      'Não foi possível carregar o painel Dinheiro Verifique a conexão e tente de novo.',
    );
    expect(botaoDeRepetir(painelDe('dinheiro'))?.textContent?.trim()).toBe('Tentar de novo');
    expect(outros()).toEqual(INTACTOS);
    expect(app.tela.querySelectorAll('section button')).toHaveLength(1);
    expect(app.tela.querySelectorAll('[role=alert]')).toHaveLength(1);
  });

  it('carregando: mostra o esqueleto e anuncia, sem "Em breve", vazio nem erro', async () => {
    const { painelDe, mudar, outros } = await abrirHoje();

    await mudar('dinheiro', 'carregando');

    const painel = painelDe('dinheiro');
    expect(painel.querySelectorAll('app-esqueleto').length).toBeGreaterThan(0);
    expect(textoDe(painel)).toBe('Dinheiro Carregando Dinheiro');
    expect(textoDe(painel.querySelector('[role=status]'))).toBe('Carregando Dinheiro');
    expect(outros()).toEqual(INTACTOS);
  });

  it('erro: não mostra "nada por aqui" nem esqueleto', async () => {
    const { painelDe, mudar } = await abrirHoje();

    await mudar('dinheiro', 'erro');

    expect(textoDe(painelDe('dinheiro'))).not.toMatch(/Nada por aqui|nenhum/i);
    expect(painelDe('dinheiro').querySelector('app-estado-vazio, app-esqueleto')).toBeNull();
  });

  it('sucesso vazio: mostra o Estado vazio e anuncia, sem erro', async () => {
    const { painelDe, mudar, outros } = await abrirHoje();

    await mudar('dinheiro', 'vazio');

    const painel = painelDe('dinheiro');
    expect(textoDe(painel.querySelector('app-estado-vazio'))).toBe(
      'Nada por aqui Ainda não há o que mostrar neste painel.',
    );
    expect(textoDe(painel.querySelector('[role=status]'))).toBe('Dinheiro: nada por aqui');
    expect(painel.querySelector('[role=alert], button')).toBeNull();
    expect(outros()).toEqual(INTACTOS);
  });

  it('"Tentar de novo" age só no painel dele', async () => {
    const { paineis, painelDe, mudar } = await abrirHoje();
    const chamadas: string[] = [];
    for (const painel of paineis) {
      painel.recarregar = () => chamadas.push(painel.area);
    }
    await mudar('dinheiro', 'erro');
    await mudar('treino', 'erro');

    botaoDeRepetir(painelDe('dinheiro'))!.click();

    expect(chamadas).toEqual(['dinheiro']);
  });

  for (const [nome, fim] of [
    ['com sucesso', 'vazio'],
    ['com nova falha', 'erro'],
  ] as const) {
    it(`nova tentativa ${nome}: passa por carregando e o foco continua no painel`, async () => {
      const { paineis, painelDe, mudar, outros } = await abrirHoje();
      const dinheiro = paineis.find((painel) => painel.area === 'dinheiro')!;
      dinheiro.recarregar = () => dinheiro.estado.set('carregando');
      await mudar('dinheiro', 'erro');
      const painel = painelDe('dinheiro');

      botaoDeRepetir(painel)!.focus();
      botaoDeRepetir(painel)!.click();
      await mudar('dinheiro', 'carregando');

      expect(painel.querySelector('app-esqueleto')).not.toBeNull();
      expect(painel.contains(document.activeElement)).toBe(true);

      await mudar('dinheiro', fim);

      expect(painel.querySelector('[role=alert]') !== null).toBe(fim === 'erro');
      expect(botaoDeRepetir(painel) !== null).toBe(fim === 'erro');
      expect(painel.querySelector('app-estado-vazio') !== null).toBe(fim === 'vazio');
      expect(painel.contains(document.activeElement)).toBe(true);
      expect(outros()).toEqual(INTACTOS);
    });
  }
});
