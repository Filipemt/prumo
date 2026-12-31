# Arquitetura

> Atualizar quando a estrutura mudar.

## Visão geral

```text
Celular / computador
   Angular (PWA)
        |  HTTPS, JSON, cookie de sessão
        |  /api na mesma origem (proxy)
   Spring Boot (API e regras)
        |                 |
   PostgreSQL        Google (login e Agenda)
```

O frontend só conversa com o backend. Banco e API do Google são acessados apenas pelo backend. Para o navegador, telas e API têm a mesma origem: em desenvolvimento pelo proxy do Angular (`frontend/proxy.conf.json`), em produção pela reescrita de `frontend/vercel.json`.

## Áreas do backend

Cada área é um pacote em `backend/src/main/java/dev/prumo/`.

| Área | Responsabilidade | Depende de |
|---|---|---|
| `financas` | lançamentos, categorias, saldo e resumo do mês | — |
| `treino` | fichas, plano da semana, sessões de treino e histórico | — |
| `tarefas` | tarefas, conclusões e histórico | — |
| `agenda` | leitura e escrita de eventos no Google Agenda | `conta`, Google |
| `conta` | login, sessão, conexão com o Google Agenda e as áreas que cada pessoa usa | Google |
| `comum` | calendário, erros de requisição e verificação de saúde | — |

As áreas de produto usam `comum`. Não há área `hoje` no backend: a tela Hoje é montada no frontend com as APIs das outras áreas.

## Frontend

Em `frontend/src/app/`: `areas/` (uma pasta por área), `componentes/` (reutilizáveis), `estrutura/` (navegação) e `nucleo/` (sessão, formatos e utilitários). As rotas estão em `app.routes.ts`. O service worker guarda só os arquivos da aplicação (`frontend/ngsw-config.json`).

## Fluxo principal: lançar um gasto

1. A tela valida o básico e envia o gasto à API.
2. O backend confirma o usuário, valida e grava o lançamento.
3. O backend devolve o lançamento com os saldos e o total do mês atualizados.
4. A tela mostra os valores recebidos, sem recalcular.

## Dados

O modelo está nas migrações Flyway, em `backend/src/main/resources/db/migration/`. Duas regras valem: todo registro do usuário tem dono e todo valor em dinheiro é decimal exato.

## Integrações externas

**Google Agenda**: acessada pelo backend com a permissão dada pelo usuário. Se o Google falhar, a tela Hoje continua mostrando o resto e avisa que a agenda não carregou. Nos testes, é sempre simulada.

## Publicação

| Parte | Onde | Configuração |
|---|---|---|
| Telas | Vercel | `frontend/vercel.json` |
| API | Render, em contêiner | `render.yaml`, `backend/Dockerfile` |
| Banco | Neon (PostgreSQL) | variáveis `PRUMO_DB_*`, digitadas no Render |

Só a `main` é publicada; o Render espera o CI passar. O plano gratuito e o banco que hiberna explicam os ajustes comentados em `render.yaml`.
