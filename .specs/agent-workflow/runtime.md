# Runtime local da esteira

Este arquivo descreve como a esteira roda neste projeto. Todos os valores
citados como `{{NOME}}` vêm de [`runtime.json`](runtime.json).

O Prumo usa somente o modo local: uma ferramenta de agentes (Claude Code, Codex,
Antigravity ou outra) aberta na raiz do repositório, na máquina do operador. O modo
Docker Sandboxes do AI Squad original foi removido.

## Modos de execução

### Modo local

- Os agentes usam os MCPs da sessão do operador: o do quadro
  (`{{TICKET_MCP_NAME}}`) e o do
  navegador usado pelo QA. Toda escrita sai na conta desse operador.
- Serviços, APIs, bancos e navegador são alcançados por `localhost`.
- Worktrees ficam fora da árvore principal, em diretório irmão do repositório
  (por exemplo `../{{PROJECT_SLUG}}-worktrees`).
- Capacidade e WIP são os de `runtime.json`. O modelo é escolhido na ferramenta.

## Login do QA

O Prumo entra com conta Google. Para o QA testar telas autenticadas sem usar a
conta do dono, o perfil `local` do backend tem um login de teste com um usuário
fictício criado por seed. A regra de segurança está em `docs/security.md`
("Usuário de teste").

- O QA entra com esse usuário pelo Playwright. A sessão gravada (por exemplo um
  `storageState`) fica em `.agent-runtime/auth/`, que o git ignora.
- Enquanto o login de teste não existir, critério que dependa de tela
  autenticada fica como `BLOCKED_TEST_IDENTITY`.
- Nunca use a conta Google do dono nem outra conta real.
