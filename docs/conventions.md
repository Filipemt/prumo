# Convenções

Regras que valem para o projeto inteiro. As de cada parte ficam em `docs/rules/backend.md` e `docs/rules/frontend.md`.

## Idioma
- Termos do negócio em português, sem acento, como estão em `docs/glossary.md`: `Gasto`, `Saldo`, `Treino`.
- Termos técnicos em inglês: `GastoController`, `TreinoRepository`.
- Textos da tela, commits, PRs e documentos em português.

## Código
- Funções curtas, com uma responsabilidade.
- Arquivo escrito à mão tem menos de 300 linhas de código. Acima disso, justificar no PR.
- Comentário explica o porquê, não o que o código já diz.
- Sem código morto, log de depuração ou TODO sem história.
- Formatação automática: Spotless no backend, ESLint e Prettier no frontend.

## Configuração
- Valores que mudam por ambiente vêm de variáveis de ambiente.
- `.env.example` lista todas as variáveis, sem valores reais.

## Dependências
- Versões exatas ou travadas por lockfile.
- Dependência nova é justificada no PR.

## Branches, commits e PRs
- Branch: `feature/<chave do Jira>`. O PR vai para `develop`; a `main` recebe a `develop` e é a versão publicada.
- Commit: `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`, `refactor: ...` ou `chore: ...`, com uma mudança lógica cada.
- Um PR por história, com a chave do Jira no título.
