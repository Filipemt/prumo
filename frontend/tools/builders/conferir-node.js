const { readFileSync } = require('node:fs');
const path = require('node:path');
const { createBuilder, targetFromTargetString } = require('@angular-devkit/architect');
const { finalize, from, switchMap } = require('rxjs');
const { conferirVersaoDoNode } = require('./versao-do-node');

// O build roda no Node da máquina; sem esta conferência, outra versão compila em silêncio.
module.exports = createBuilder(({ buildTarget, ...overrides }, context) => {
  const nvmrc = readFileSync(path.join(context.workspaceRoot, '..', '.nvmrc'), 'utf-8');
  const erro = conferirVersaoDoNode(process.versions.node, nvmrc);
  if (erro) {
    return { success: false, error: erro };
  }

  const alvo = targetFromTargetString(buildTarget);
  const configuration = context.target?.configuration ?? alvo.configuration;
  let execucao;
  // Repassa cada resultado do alvo, inclusive no modo --watch, e encerra o alvo junto.
  return from(context.scheduleTarget({ ...alvo, configuration }, overrides)).pipe(
    switchMap((run) => {
      execucao = run;
      return run.output;
    }),
    finalize(() => execucao?.stop()),
  );
});
