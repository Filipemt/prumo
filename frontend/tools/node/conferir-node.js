// Carregado pelo node-options do .npmrc em todo processo Node que o npm abre nesta pasta,
// inclusive o `npx ng build` do runtime: fora do Node fixado em .nvmrc, o comando para.
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { aplicarConferenciaDoNode } = require('./versao-do-node');

aplicarConferenciaDoNode({
  comandoDoNpm: process.env.npm_command,
  versaoEmUso: process.versions.node,
  lerNvmrc: () => readFileSync(path.join(__dirname, '..', '..', '..', '.nvmrc'), 'utf-8'),
  encerrar: (erro) => {
    console.error(erro);
    process.exit(1);
  },
});
