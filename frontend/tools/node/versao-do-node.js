/**
 * Compara o major do Node em uso com o fixado em .nvmrc.
 * Retorna a mensagem de erro, ou null quando a versão é a exigida.
 */
function conferirVersaoDoNode(versaoEmUso, conteudoDoNvmrc) {
  const majorFixado = conteudoDoNvmrc.trim().replace(/^v/, '').split('.')[0];
  if (!/^\d+$/.test(majorFixado)) {
    return `Não foi possível ler a versão do Node em .nvmrc ("${conteudoDoNvmrc.trim()}").`;
  }
  const majorEmUso = versaoEmUso.replace(/^v/, '').split('.')[0];
  if (majorEmUso === majorFixado) {
    return null;
  }
  return (
    `O Prumo exige Node ${majorFixado} (fixado em .nvmrc), mas este comando está rodando no ` +
    `Node ${versaoEmUso}. Rode "nvm use" na raiz do repositório.`
  );
}

/** Chama `encerrar` com a mensagem quando o Node em uso não é o fixado em .nvmrc. */
function exigirVersaoDoNode(versaoEmUso, conteudoDoNvmrc, encerrar) {
  const erro = conferirVersaoDoNode(versaoEmUso, conteudoDoNvmrc);
  if (erro !== null) {
    encerrar(erro);
  }
}

/**
 * Instalação (npm ci, npm install) só avisa, pelo EBADENGINE do campo engines;
 * os demais comandos abertos pelo npm conferem a versão.
 */
function deveConferirNoComando(comandoDoNpm) {
  return comandoDoNpm !== 'ci' && comandoDoNpm !== 'install';
}

/**
 * Liga as regras acima ao processo: confere só fora da instalação e lê o .nvmrc só quando
 * vai conferir.
 */
function aplicarConferenciaDoNode({ comandoDoNpm, versaoEmUso, lerNvmrc, encerrar }) {
  if (deveConferirNoComando(comandoDoNpm)) {
    exigirVersaoDoNode(versaoEmUso, lerNvmrc(), encerrar);
  }
}

module.exports = {
  aplicarConferenciaDoNode,
  conferirVersaoDoNode,
  deveConferirNoComando,
  exigirVersaoDoNode,
};
