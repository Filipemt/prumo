# Arquitetura

> Rascunho anterior ao código. Atualizar quando a estrutura mudar.

## Visão geral

```text
Celular / computador
   Angular (PWA)
        |  HTTPS, JSON, cookie de sessão
   Spring Boot (API e regras)
        |                 |
   PostgreSQL        Google (login e Agenda)
```

O frontend só conversa com o backend. Banco e Google são acessados apenas pelo backend.

## Áreas do backend

| Área | Responsabilidade | Depende de |
|---|---|---|
| `financas` | lançamentos, categorias, saldo e resumo do mês | — |
| `treino` | fichas, exercícios e registro de carga | — |
| `tarefas` | tarefas e prazos | — |
| `agenda` | leitura e criação de eventos no Google Agenda | Google |
| `hoje` | junta o resumo do dia | as quatro anteriores |
| `conta` | login e conexão com o Google | Google |

Só `hoje` depende das outras áreas do produto. Elas não dependem entre si.

## Fluxo principal: lançar um gasto

1. A tela valida o básico e envia o gasto à API.
2. O backend confirma o usuário, valida e grava o lançamento.
3. O backend devolve o lançamento com saldo e total do mês atualizados.
4. A tela mostra os valores recebidos, sem recalcular.

## Dados

O modelo de dados será definido nas histórias, depois do design. Duas regras já valem: todo registro tem dono e todo valor em dinheiro é decimal exato.

## Integrações externas

**Google Agenda**: acessada pelo backend com a permissão dada pelo usuário. Se o Google falhar, a tela Hoje continua mostrando o resto e avisa que a agenda não carregou. Nos testes, é sempre simulada.
