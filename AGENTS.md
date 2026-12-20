# Prumo

Aplicação pessoal que reúne finanças, treino, tarefas e agenda do dia. Funciona no celular e no computador, com leitura e inserção de dados. Detalhes em `docs/product.md`.

**Fase atual: design.** Ainda não há código. Não crie `backend/` nem `frontend/` sem uma história que peça isso.

## Stack

- Backend: Java 25 (LTS), Spring Boot 4.2, Maven, Flyway
- Frontend: Angular 22, instalável como PWA
- Banco: PostgreSQL
- Testes: JUnit, Testcontainers, Vitest, Playwright

## Pastas

- `backend/`: API e regras de negócio (a criar)
- `frontend/`: telas (a criar)
- `docs/`: produto e regras
- `.specs/agent-workflow/`: esteira de agentes; os comandos do projeto estão em `runtime.json`

## Regras que valem sempre

1. Item marcado com **[decidir]** em `docs/product.md` não é requisito. Pergunte antes de implementar algo que dependa dele.
2. Não invente requisito nem mude nada fora do escopo pedido.
3. Nunca enfraqueça um teste para fazê-lo passar.
4. Nunca coloque segredo ou dado real em código, log, commit, PR ou Jira. Não leia arquivos `.env`.
5. Nunca faça push na `main`, push forçado nem merge. O merge é do dono.
6. Não use `--no-verify`, `git reset --hard`, `git clean -fd`, `chmod 777` nem execute script baixado da internet. Não apague nada fora da sua tarefa.
7. Cada regra mora em um só arquivo. Aponte para ela em vez de copiar. Não crie instruções próprias de uma ferramenta (`CLAUDE.md`, `GEMINI.md`, `.claude/`, `.codex/`).

## Leia só quando a tarefa pedir

| Tarefa | Documento |
|---|---|
| Criar ou refinar história | `docs/product.md`, `docs/glossary.md`, `docs/specs/README.md` |
| Mudar estrutura ou integração | `docs/architecture.md` |
| Mexer em `backend/` | `docs/conventions.md` e `docs/rules/backend.md`, antes de editar |
| Mexer em `frontend/` | `docs/conventions.md` e `docs/rules/frontend.md`, antes de editar |
| Login, dados, API ou dependência | `docs/security.md` |
| Escrever ou avaliar testes | `docs/testing-guidelines.md` |
| Revisar | `docs/review-criteria.md`, `docs/security.md` |
| Criar ou mudar tela | `docs/design/README.md` |
| Operar a esteira | `.specs/agent-workflow/README.md` |
