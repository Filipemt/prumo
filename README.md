# Prumo

Um lugar só para ver e registrar o dia: finanças, treino, tarefas e agenda.

O Prumo é uma aplicação web pessoal, instalável no celular e no computador
(PWA), com tema claro e escuro que acompanha o sistema.

![Tela Hoje, com agenda, tarefas, treino do dia e dinheiro](docs/design/telas/hoje-desktop-dark.png)

## Sumário

- [Funcionalidades](#funcionalidades)
- [Telas](#telas)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Rodando na sua máquina](#rodando-na-sua-máquina)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Testes e qualidade](#testes-e-qualidade)
- [Publicação](#publicação)
- [Fluxo de desenvolvimento](#fluxo-de-desenvolvimento)
- [Documentação](#documentação)
- [Origem](#origem)

## Funcionalidades

| Área | O que dá para fazer |
|---|---|
| **Hoje** | Ver a agenda, as tarefas, o treino e o dinheiro do dia; adicionar gasto, tarefa ou evento sem sair da tela |
| **Finanças** | Lançar receitas, gastos, investimentos e resgates; ver saldo, saldo investido, gasto do mês e por categoria; consultar meses anteriores; ajustar o saldo |
| **Treino** | Montar fichas e a semana; iniciar e concluir o treino do dia marcando exercícios e cargas; ver a última carga e o histórico |
| **Tarefas** | Criar tarefas diárias e avulsas, com prazo opcional; concluir, editar e reordenar; consultar o histórico |
| **Agenda** | Conectar o Google Agenda; ver por dia, semana ou mês; criar, editar e excluir eventos, com repetição e cores |

Regras de produto e o que fica fora da primeira versão: [`docs/product.md`](docs/product.md).

## Telas

Todos os dados das imagens são fictícios.

### Entrar

![Tela de entrada com o botão Continuar com Google](docs/design/telas/entrar-desktop-dark.png)

### Finanças

![Finanças no tema claro, com saldo, gasto por categoria e últimos lançamentos](docs/design/telas/financas-desktop-light.png)

### Treino

![Treino do dia, com a lista de exercícios e a última carga](docs/design/telas/treino-desktop-dark.png)

### Agenda

![Agenda na visão de semana](docs/design/telas/agenda-desktop-light.png)

### No celular

| Hoje | Finanças | Treino | Tarefas |
|:---:|:---:|:---:|:---:|
| <img src="docs/design/telas/hoje-celular-dark.png" width="200" alt="Hoje no celular"> | <img src="docs/design/telas/financas-celular-light.png" width="200" alt="Finanças no celular"> | <img src="docs/design/telas/treino-celular-dark.png" width="200" alt="Treino no celular"> | <img src="docs/design/telas/tarefas-celular-light.png" width="200" alt="Tarefas no celular"> |

Arquivo de design: [Prumo Design no Penpot](https://design.penpot.app/#/workspace?team-id=e63fa8e9-7c86-81cf-8009-07ea7c6293db&file-id=f432ccc7-88a4-805f-8009-22d48aed0ade).

## Tecnologias

| Camada | Uso |
|---|---|
| Backend | Java 25, Spring Boot 4.2, Spring Security, Spring Session JDBC, Maven |
| Banco | PostgreSQL 18, migrações com Flyway |
| Frontend | Angular 22, TypeScript, PWA com service worker, fontes Geist |
| Testes | JUnit, Testcontainers, Vitest, Playwright |
| Qualidade | Spotless (google-java-format), ESLint, Prettier, GitHub Actions |
| Hospedagem | Vercel (telas), Render (API), Neon (banco) |

## Arquitetura

```text
Celular / computador
   Angular (PWA)
        |  HTTPS, JSON, cookie de sessão
   Spring Boot (API e regras)
        |                 |
   PostgreSQL        Google (login e Agenda)
```

O frontend só conversa com o backend; banco e Google são acessados apenas por
ele. Detalhes em [`docs/architecture.md`](docs/architecture.md).

```text
backend/src/main/java/dev/prumo/   agenda · conta · financas · tarefas · treino · comum
backend/src/main/resources/        configuração e migrações (db/migration)
frontend/src/app/areas/            uma pasta por área: telas, componentes e dados
frontend/src/app/componentes/      componentes reutilizáveis
frontend/src/app/estrutura/        menu lateral, barra inferior e conta
frontend/src/app/nucleo/           sessão, formatação e utilitários
frontend/e2e/                      testes de ponta a ponta
docs/                              produto, regras e design
.specs/agent-workflow/             esteira de agentes
```

### Segurança em resumo

- Login com conta Google; só entram os e-mails autorizados.
- Sessão em cookie `HttpOnly`, `Secure` e `SameSite`, com proteção CSRF e limite de tentativas de login.
- Cada registro tem dono, e toda consulta filtra por ele.
- Tokens do Google ficam só no backend, cifrados.

As regras completas estão em [`docs/security.md`](docs/security.md).

## Rodando na sua máquina

### Pré-requisitos

- JDK 25
- Node 26 (a versão está em `.nvmrc`) e npm
- Docker, para o PostgreSQL e para os testes do backend

### Passos

1. Clone o repositório e suba o banco:

   ```sh
   git clone https://github.com/Filipemt/prumo.git
   cd prumo
   docker compose up -d
   ```

2. Suba o backend (porta 8080), com o login de teste. Escolha um e-mail e uma
   senha fictícios, válidos só na sua máquina:

   ```sh
   cd backend
   export SPRING_PROFILES_ACTIVE=local
   export PRUMO_TEST_USER_EMAIL=teste@exemplo.com
   export PRUMO_TEST_USER_PASSWORD=escolha-uma-senha
   ./mvnw spring-boot:run
   ```

3. Em outro terminal, suba o frontend (porta 4200):

   ```sh
   cd frontend
   npm ci
   npm start
   ```

4. Abra <http://localhost:4200>.

### Como entrar

**Com o usuário de teste** (perfil `local`): a tela só tem o botão do Google,
então abra o console do navegador em `http://localhost:4200/entrar` e rode:

```js
await fetch('/api/auth/me'); // cria o cookie CSRF
const token = document.cookie.match(/XSRF-TOKEN=([^;]+)/)[1];
await fetch('/api/auth/test-login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token },
  body: JSON.stringify({ email: 'teste@exemplo.com', senha: 'escolha-uma-senha' }),
});
location.href = '/';
```

**Com o Google**: crie uma credencial OAuth no Google Cloud, cadastre a URI
`http://localhost:4200/api/auth/callback/google` e defina
`PRUMO_GOOGLE_CLIENT_ID`, `PRUMO_GOOGLE_CLIENT_SECRET` e
`PRUMO_ALLOWED_EMAILS`.

**Google Agenda** (opcional): ative a API do Google Calendar no mesmo projeto,
cadastre a URI `http://localhost:4200/api/conta/agenda/retorno` e gere
`PRUMO_TOKEN_KEY` com `openssl rand -base64 32`.

## Variáveis de ambiente

A lista completa, com explicações, está em [`.env.example`](.env.example).

| Variável | Para quê |
|---|---|
| `PRUMO_DB_NAME`, `PRUMO_DB_USER`, `PRUMO_DB_PASSWORD`, `PRUMO_DB_PORT`, `PRUMO_DB_URL` | Conexão com o PostgreSQL |
| `PRUMO_PUBLIC_URL` | Endereço em que o navegador abre o Prumo |
| `PRUMO_GOOGLE_CLIENT_ID`, `PRUMO_GOOGLE_CLIENT_SECRET` | Login com Google |
| `PRUMO_ALLOWED_EMAILS` | Quem pode entrar |
| `PRUMO_TOKEN_KEY` | Cifra os tokens do Google Agenda |
| `PRUMO_LOGIN_LIMIT_MAX`, `PRUMO_LOGIN_LIMIT_WINDOW` | Limite de tentativas de login |
| `SPRING_PROFILES_ACTIVE`, `PRUMO_TEST_USER_EMAIL`, `PRUMO_TEST_USER_PASSWORD` | Login de teste, só no desenvolvimento |

O `docker compose` lê o arquivo `.env` sozinho; o backend não, então exporte as
variáveis no terminal (ou na IDE). Nunca versione o `.env`.

## Testes e qualidade

| O quê | Backend (em `backend/`) | Frontend (em `frontend/`) |
|---|---|---|
| Testes | `./mvnw -B verify` | `npx ng test --watch=false` |
| Lint e formatação | `./mvnw -B spotless:check` | `npx ng lint` |
| Build | `./mvnw -B package -DskipTests` | `npx ng build` |
| Ponta a ponta | — | `npx playwright test` |

Na primeira vez, instale o navegador do Playwright com
`npx playwright install chromium`. O CI roda formatação, lint, testes e build em
todo PR para `develop` e `main`; os testes de ponta a ponta rodam localmente.
Critérios em [`docs/testing-guidelines.md`](docs/testing-guidelines.md).

## Publicação

A produção sai da branch `main`:

- **Vercel** publica o frontend e encaminha `/api` ao backend (`frontend/vercel.json`).
- **Render** constrói o backend pelo `backend/Dockerfile`, depois que o CI passa (`render.yaml`). Os valores secretos são digitados no painel.
- **Neon** hospeda o PostgreSQL.

No plano gratuito o backend e o banco hibernam, e o primeiro acesso depois de um
tempo parado demora mais. Para instalar no celular, abra o endereço publicado no
navegador e escolha "Adicionar à tela de início".

## Fluxo de desenvolvimento

- Branch `feature/<chave do Jira>` a partir de `develop`; um PR por história.
- Commits `feat:`, `fix:`, `test:`, `docs:`, `refactor:` ou `chore:`, em português.
- `develop` vai para `main` por PR. O merge é sempre do dono.

As histórias passam por uma esteira de agentes (desenvolvimento, QA e review),
descrita em [`.specs/agent-workflow/README.md`](.specs/agent-workflow/README.md).
Ela termina em um PR pronto.

### Ferramentas de agentes

Claude Code, Codex e Antigravity leem o mesmo [`AGENTS.md`](AGENTS.md). Não há
pasta de configuração por ferramenta, e não crie `CLAUDE.md`: com ele presente, o
Claude Code deixa de ler o `AGENTS.md`. O Claude Code precisa da versão 2.1.281
ou mais nova.

Conexões (o acesso fica na sua máquina, não no repositório):

- Jira no Claude Code: `claude mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp`
- Jira no Codex: `codex mcp add atlassian --url https://mcp.atlassian.com/v1/mcp/authv2`
- Jira no Antigravity: nas configurações de MCP, com o mesmo endereço do Codex
- Penpot: `claude mcp add --transport http penpot https://design.penpot.app/mcp/stream`, depois `/mcp` → Authenticate e, no arquivo aberto no Penpot, **MCP → Connect**

## Documentação

| Caminho | O que é |
|---|---|
| [`AGENTS.md`](AGENTS.md) | resumo que todo agente lê em toda sessão |
| [`docs/product.md`](docs/product.md) | o que é o produto e o que fica fora |
| [`docs/architecture.md`](docs/architecture.md) | como as partes se conectam |
| [`docs/conventions.md`](docs/conventions.md) | nomes, commits e organização |
| [`docs/rules/`](docs/rules/) | regras de código do backend e do frontend |
| [`docs/security.md`](docs/security.md) | o que nunca pode acontecer |
| [`docs/testing-guidelines.md`](docs/testing-guidelines.md) | o que testar e como |
| [`docs/review-criteria.md`](docs/review-criteria.md) | o que reprova uma entrega |
| [`docs/definition-of-done.md`](docs/definition-of-done.md) | quando está pronto |
| [`docs/glossary.md`](docs/glossary.md) | significado dos termos |
| [`docs/design/`](docs/design/) | telas e link do Penpot |
| [`docs/specs/`](docs/specs/) | detalhe de histórias grandes |

## Origem

A esteira vem do [AI Squad](https://github.com/lucasmarujo/ai-squad) e os
documentos de regras, do
[Agent Project Template](https://github.com/Filipemt/agent-project-template)
(commit `96b2e30`), com adaptações. Em 20/12/2026 nenhum dos dois tinha arquivo
de licença.
