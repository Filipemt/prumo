# Esteira multiagente do Prumo

Adaptação do [AI Squad](https://github.com/lucasmarujo/ai-squad) (commit
`0c7c928`). Leva uma história do Jira até um PR pronto para o dono avaliar.
Merge e deploy ficam fora da esteira.

```text
história refinada -> desenvolvimento -> Draft PR -> QA + review no mesmo commit
   -> reprovou: volta ao desenvolvimento
   -> aprovou: PR pronto para o dono
```

| Arquivo | Finalidade |
|---|---|
| `workflow.md` | estados, portões, mensagens e limites de autoridade |
| `roles/` | o que cada papel faz e o que lê ao iniciar |
| `runtime.json` | valores do projeto: comandos, Jira e capacidade |
| `runtime.md` | como a esteira roda nesta máquina e o login do QA |
| `guides/jira.md` | como operar o quadro |
| `guides/medicao-e-instrumentos.md` | como evitar medições erradas no QA |
| `guides/qa-produto-modelo.md` | modelo de guia de QA |
| `bootstrap.md` | instrução inicial do coordenador |

## O que mudou em relação ao original

- Só o modo local. Docker Sandboxes, Codex e Azure DevOps foram removidos.
- Um desenvolvimento, um QA e um review por vez.
- Só o coordenador lê o `workflow.md` inteiro. Os outros papéis leem as seções
  listadas no início do seu arquivo em `roles/`, para economizar contexto.
- Nada depende de uma ferramenta específica nem de pasta de configuração por
  agente.
- Regras de segurança, testes e revisão vêm de `docs/`. Em diferença entre
  elas e a esteira, vale a ordem do §2 do `workflow.md`.

## Como iniciar em qualquer ferramenta

Abra a ferramenta na raiz do repositório e envie:

```text
Leia .specs/agent-workflow/roles/coordinator.md e assuma esse papel.
O operador no Jira é <e-mail>. Trabalhe somente na história <chave>.
```

Para usar um papel sozinho, troque o arquivo por `developer.md`, `qa.md` ou
`reviewer.md` e informe a história, a branch e o SHA. Os papéis podem rodar em
ferramentas diferentes, por exemplo desenvolvimento em uma e review em outra:
o que passa de um para o outro fica no PR, no Jira e em `.agent-runtime/`.

Ao misturar ferramentas:

- um papel por sessão; quem escreveu o código não faz o QA nem o review dele;
- um só coordenador por vez;
- cada ferramenta precisa da própria conexão com o Jira e o Penpot.

## Placeholders e configuração

Todo `{{NOME}}` citado nesta pasta é um valor de `runtime.json`:

| Placeholder | Chave |
|---|---|
| `{{PROJECT_NAME}}`, `{{PROJECT_SLUG}}`, `{{BASE_BRANCH}}`, `{{BRANCH_PATTERN}}` | `project.name`, `.slug`, `.baseBranch`, `.branchPattern` |
| `{{LANGUAGES}}`, `{{FRAMEWORKS}}`, `{{PACKAGE_MANAGER}}` | `project.languages`, `.frameworks`, `.packageManager` |
| `{{INSTALL_COMMAND}}`, `{{BUILD_COMMAND}}`, `{{TEST_COMMAND}}`, `{{TEST_SINGLE_COMMAND}}`, `{{LINT_COMMAND}}`, `{{TYPECHECK_COMMAND}}`, `{{E2E_COMMAND}}`, `{{RUN_LOCAL_COMMAND}}` | `project.commands.*` |
| `{{TICKET_TOOL}}`, `{{TICKET_GUIDE}}`, `{{TICKET_WORKSPACE}}`, `{{TICKET_PROJECT}}`, `{{CARD_KEY_PATTERN}}` | `project.ticketTool.*` |
| `{{TICKET_MCP_NAME}}` | `mcp.requiredRemoteServers[0].name` |
| `{{SPEC_TOOL}}` | `project.specTool.name` |
| `{{CODE_HOST}}`, `{{CODE_HOST_CLI}}` | `project.codeHost.*` |
| `{{QA_PRODUCT_GUIDES}}` | `project.qaProductGuides` |
| `{{UI_AUTOMATION_TOOL}}` | `qaRuntime.uiAutomationTool` |

`PREENCHER` é valor que falta informar. `PENDENTE` é decisão ainda aberta.
Os comandos só funcionam depois da história que cria o esqueleto do código.
