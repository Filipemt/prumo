# Prumo

Um lugar só para ver e registrar o dia: finanças, treino, tarefas e agenda.

O projeto está na fase de documentação e design. Ainda não há código.

## Etapas

- [x] 1. Repositório, workflow e documentação
- [ ] 2. Design das telas no Penpot (`docs/design/README.md`)
- [ ] 3. Revisar PRD e regras com o que o design mostrar
- [ ] 4. Escrever as histórias no Jira
- [ ] 5. Criar o esqueleto do código (primeira história)
- [ ] 6. Implementar com a esteira de agentes

## Configuração inicial

1. Enviar os arquivos para o repositório `origin` (`Filipemt/prumo`, já criado
   no GitHub). No terminal, dentro desta pasta:

   ```sh
   git add .
   git commit -m "docs: estrutura inicial do projeto"
   git push -u origin main
   ```

2. Conectar o Jira e o Penpot em cada ferramenta que for usar. O acesso fica na
   sua máquina, não no repositório. Para o Jira:

   - **Claude Code**: `claude mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp`
   - **Codex**: `codex mcp add atlassian --url https://mcp.atlassian.com/v1/mcp/authv2`
   - **Antigravity**: nas configurações de MCP, com o mesmo endereço do Codex

   Para o Penpot: `claude mcp add --transport http penpot https://design.penpot.app/mcp/stream`,
   depois `/mcp` → Authenticate. No arquivo aberto no Penpot, use **MCP → Connect**.

Os campos do Jira em `.specs/agent-workflow/runtime.json` já estão preenchidos.
Itens marcados com `PENDENTE` esperam uma decisão e podem ficar como estão.

## Ferramentas de agentes

Claude Code, Codex e Antigravity leem o mesmo `AGENTS.md`. Não há pasta de
configuração por ferramenta. O Claude Code precisa da versão 2.1.281 ou mais
nova (`claude --version`). Não crie `CLAUDE.md`: com ele presente, o Claude Code
deixa de ler o `AGENTS.md`.

## Como usar a esteira (a partir da etapa 5)

Siga "Como iniciar em qualquer ferramenta" em `.specs/agent-workflow/README.md`.
A esteira termina em um PR pronto. Revisar e fazer o merge é sempre seu.

## Onde está cada coisa

| Caminho | O que é |
|---|---|
| `AGENTS.md` | resumo que todo agente lê em toda sessão, em qualquer ferramenta |
| `docs/product.md` | PRD: o que é o produto e o que fica fora |
| `docs/architecture.md` | como as partes se conectam |
| `docs/conventions.md` | nomes, commits e organização |
| `docs/security.md` | o que nunca pode acontecer |
| `docs/testing-guidelines.md` | o que testar e como |
| `docs/review-criteria.md` | o que reprova uma entrega |
| `docs/definition-of-done.md` | quando está pronto |
| `docs/glossary.md` | significado dos termos |
| `docs/design/` | telas e link do Penpot |
| `docs/specs/` | detalhe de histórias grandes |
| `docs/rules/` | regras de código do backend e do frontend |
| `.specs/agent-workflow/` | a esteira e os papéis dos agentes |

## Origem

A esteira vem do [AI Squad](https://github.com/lucasmarujo/ai-squad) e os
documentos de regras, do
[Agent Project Template](https://github.com/Filipemt/agent-project-template)
(commit `96b2e30`), com adaptações. Em 20/12/2026 nenhum dos dois tinha arquivo
de licença; confirmar com os autores antes de tornar este repositório público.
