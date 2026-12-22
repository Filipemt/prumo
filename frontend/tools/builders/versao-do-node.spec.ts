import { conferirVersaoDoNode } from './versao-do-node';

describe('conferirVersaoDoNode', () => {
  it('aceita o Node do mesmo major fixado em .nvmrc', () => {
    expect(conferirVersaoDoNode('26.15.1', '26\n')).toBeNull();
    expect(conferirVersaoDoNode('v26.0.0', 'v26')).toBeNull();
  });

  it.each(['24.22.0', '27.0.0', '2.6.0', '260.1.0'])(
    'recusa o Node %s quando .nvmrc fixa o 26',
    (versaoEmUso) => {
      expect(conferirVersaoDoNode(versaoEmUso, '26\n')).toBe(
        `O Prumo exige Node 26 (fixado em .nvmrc), mas o build está rodando no Node ` +
          `${versaoEmUso}. Rode "nvm use" na raiz do repositório.`,
      );
    },
  );

  it('recusa quando .nvmrc não tem uma versão legível', () => {
    expect(conferirVersaoDoNode('26.15.1', 'lts/*\n')).toBe(
      'Não foi possível ler a versão do Node em .nvmrc ("lts/*").',
    );
  });
});
