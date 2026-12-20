# PRD: Prumo

Status: rascunho, 20/12/2026

Itens com **[decidir]** ainda não foram confirmados pelo dono. Agentes não implementam nada que dependa deles.

## 1. Problema

Finanças, treino, tarefas e compromissos ficam em lugares separados. As finanças, por exemplo, estão em uma planilha do Excel. Não existe um lugar único para ver o dia e registrar o que aconteceu.

## 2. Objetivo

Reunir em uma aplicação o que fazer hoje, o treino do dia, o que já foi gasto e o saldo da conta, permitindo consultar e inserir dados.

Objetivo secundário: ser o projeto real em que um workflow de desenvolvimento com agentes de IA é testado.

## 3. Usuário

Uso pessoal, um único usuário na primeira versão. Outras pessoas poderão usar no futuro; isso fica fora da primeira versão (seção 6).

## 4. Princípios

- Funciona no celular e no computador, com os mesmos dados.
- Toda área permite ler e inserir.
- Registrar algo no celular é rápido.
- Nenhum dado é acessível sem login.

## 5. Escopo

### Hoje (tela inicial)
- Mostra agenda, treino, tarefas e dinheiro do dia.
- Permite adicionar gasto, tarefa e evento sem sair da tela.

### Finanças
O resumo financeiro pessoal. Tudo vem dos lançamentos feitos no Prumo; não há conexão com banco.
- Lançar receitas, gastos e investimentos, com descrição, valor, categoria e data.
- Ver o saldo, o total gasto no mês, o gasto por categoria e os últimos lançamentos.
- Consultar meses anteriores.
- Ajustar o saldo manualmente.
- Começa do zero: o histórico da planilha não é importado.
- O investimento sai do saldo e passa a compor o saldo investido, mostrado à parte.

### Treino
- Ver o treino do dia, com exercícios, séries e carga.
- Marcar exercícios como feitos e registrar a carga.
- Cadastrar as fichas e definir o que se treina em cada dia da semana (por exemplo, toda segunda é o Treino A).
- Ver a carga da última vez em cada exercício.

### Tarefas
- Criar tarefas avulsas, com ou sem prazo, e marcar como concluídas.
- Criar tarefas diárias: repetem todo dia, com a conclusão registrada por dia.
- Consultar o histórico: o que foi feito em cada dia.
- Tarefa avulsa não feita no dia deixa de aparecer; não passa para o dia seguinte.

### Agenda
- Ver os eventos do dia do Google Agenda.
- Criar eventos pelo Prumo, que aparecem no Google Agenda.
- Editar e excluir eventos pelo Prumo, com a mudança refletida no Google Agenda.

## 6. Fora da primeira versão

- Conexão automática com bancos.
- Publicação em lojas de aplicativos.
- Uso por várias pessoas.
- Limite mensal de gastos.
- Tarefas com outras repetições além de diária, e lembretes.

## 7. Ordem de entrega

1. Esqueleto do projeto e login
2. Finanças
3. Tarefas (avulsas, diárias e histórico) e tela Hoje
4. Treino
5. Google Agenda

## 8. Como saber se deu certo (proposta)

- A planilha do Excel deixou de ser usada por um mês inteiro, com receitas, gastos e investimentos lançados no Prumo.
- Registrar um gasto no celular leva até 5 segundos.
- A tela Hoje é aberta na maioria dos dias.

## 9. Decisões abertas fora do produto

| Decisão | Necessária antes de |
|---|---|
| Visual final (verde, azul claro, escuro ou outro) | fechar o design |
| Como o QA entra no sistema sem usar a conta Google real (broker de login) | primeira história com tela autenticada |
| Onde hospedar backend e banco | usar no celular fora de casa |

## 10. Referências

- Design no Paper: [Prumo Design](https://app.paper.design/file/01MAAG0XTJGFSEBW5MMQQSP2QY/Pa1)
- Telas e design: `docs/design/README.md`
