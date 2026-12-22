import {
  aplicarConferenciaDoNode,
  conferirVersaoDoNode,
  deveConferirNoComando,
  exigirVersaoDoNode,
} from './versao-do-node';

const mensagemPara = (versaoEmUso: string) =>
  `O Prumo exige Node 26 (fixado em .nvmrc), mas este comando está rodando no ` +
  `Node ${versaoEmUso}. Rode "nvm use" na raiz do repositório.`;

describe('conferirVersaoDoNode', () => {
  it('aceita o Node do mesmo major fixado em .nvmrc', () => {
    expect(conferirVersaoDoNode('26.15.1', '26\n')).toBeNull();
    expect(conferirVersaoDoNode('v26.0.0', 'v26')).toBeNull();
  });

  it.each(['24.22.0', '27.0.0', '2.6.0', '260.1.0'])(
    'recusa o Node %s quando .nvmrc fixa o 26',
    (versaoEmUso) => {
      expect(conferirVersaoDoNode(versaoEmUso, '26\n')).toBe(mensagemPara(versaoEmUso));
    },
  );

  it.each([
    ['lts/*\n', 'lts/*'],
    ['', ''],
    ['  \n', ''],
  ])('recusa quando .nvmrc não tem uma versão legível (%j)', (nvmrc, lido) => {
    expect(conferirVersaoDoNode('26.15.1', nvmrc)).toBe(
      `Não foi possível ler a versão do Node em .nvmrc ("${lido}").`,
    );
  });
});

describe('exigirVersaoDoNode', () => {
  it('encerra com a mensagem quando o Node em uso não é o fixado', () => {
    const encerrar = vi.fn<(erro: string) => void>();

    exigirVersaoDoNode('24.22.0', '26\n', encerrar);

    expect(encerrar).toHaveBeenCalledExactlyOnceWith(mensagemPara('24.22.0'));
  });

  it('não encerra quando o Node em uso é o fixado', () => {
    const encerrar = vi.fn<(erro: string) => void>();

    exigirVersaoDoNode('26.15.1', '26\n', encerrar);

    expect(encerrar).not.toHaveBeenCalled();
  });
});

describe('deveConferirNoComando', () => {
  it.each(['ci', 'install'])('não confere durante npm %s, que só avisa pelo engines', (comando) => {
    expect(deveConferirNoComando(comando)).toBe(false);
  });

  it.each(['exec', 'run', 'run-script', 'start', 'test', undefined])(
    'confere no comando %s',
    (comando) => {
      expect(deveConferirNoComando(comando)).toBe(true);
    },
  );
});

describe('aplicarConferenciaDoNode', () => {
  const processo = (comandoDoNpm: string | undefined, versaoEmUso: string) => ({
    comandoDoNpm,
    versaoEmUso,
    lerNvmrc: vi.fn<() => string>(() => '26\n'),
    encerrar: vi.fn<(erro: string) => void>(),
  });

  it('encerra o npx com Node 24 lendo a versão do .nvmrc', () => {
    const npx = processo('exec', '24.22.0');

    aplicarConferenciaDoNode(npx);

    expect(npx.lerNvmrc).toHaveBeenCalledOnce();
    expect(npx.encerrar).toHaveBeenCalledExactlyOnceWith(mensagemPara('24.22.0'));
  });

  it('deixa o npx seguir com Node 26', () => {
    const npx = processo('exec', '26.15.1');

    aplicarConferenciaDoNode(npx);

    expect(npx.encerrar).not.toHaveBeenCalled();
  });

  it('não confere nem lê o .nvmrc durante npm ci', () => {
    const instalacao = processo('ci', '24.22.0');

    aplicarConferenciaDoNode(instalacao);

    expect(instalacao.lerNvmrc).not.toHaveBeenCalled();
    expect(instalacao.encerrar).not.toHaveBeenCalled();
  });
});
