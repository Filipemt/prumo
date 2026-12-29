# Design

Arquivo no Penpot: [Prumo Design](https://design.penpot.app/#/workspace?team-id=e63fa8e9-7c86-81cf-8009-07ea7c6293db&file-id=f432ccc7-88a4-805f-8009-22d48aed0ade)

O visual é o Noturno, em tema claro e escuro: um só layout, com as áreas em painéis. O arquivo tem uma página para cada tema.

## Telas

Cada uma em 390 px (celular) e 1360 px (computador). Todas estão implementadas.

| Tela | O que precisa responder | Rota |
|---|---|---|
| Entrar | Como acesso? | `/entrar` |
| Hoje, com Adicionar | O que tenho para hoje? Consigo registrar em segundos? | `/` |
| Finanças | Para onde foi meu dinheiro este mês? | `/financas` |
| Lançamentos do mês | O que entrou e saiu? | `/financas/lancamentos` |
| Treino | O que faço hoje e quanto levantei da última vez? | `/treino` |
| Fichas e edição de ficha | Como monto a semana? | `/treino/fichas`, `/treino/fichas/nova`, `/treino/fichas/:id` |
| Histórico de treino | Quando treinei e como a carga evoluiu? | `/treino/historico` |
| Tarefas | O que está pendente? | `/tarefas` |
| Histórico de tarefas | O que fiz em cada dia? | `/tarefas/historico` |
| Agenda | Como está minha semana? | `/agenda` |

Para cada tela nova, desenhar também: vazio, carregando, erro e texto longo.

## Quando uma tela está aprovada

- O dono percorreu o fluxo no celular e no computador.
- Os itens **[decidir]** do PRD que a tela envolve foram respondidos.
- O link do board no Penpot está na história.

## Depois da aprovação

1. Atualizar `docs/product.md` e `docs/glossary.md`.
2. Levar cores e tipografia novas para `frontend/src/styles.css` e, se virar regra, registrar em `docs/rules/frontend.md`.
3. Só então escrever as histórias daquela tela.
