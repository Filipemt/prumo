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
    `O Prumo exige Node ${majorFixado} (fixado em .nvmrc), mas o build está rodando no Node ` +
    `${versaoEmUso}. Rode "nvm use" na raiz do repositório.`
  );
}

module.exports = { conferirVersaoDoNode };
